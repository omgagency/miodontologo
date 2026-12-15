"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  auditLog,
  cities,
  locations,
  payments,
  plans,
  preRegistrations,
  providerMembers,
  providers,
  reviews,
  specialties,
  users,
  type PlanFeatures,
} from "@/db/schema";
import { requireSuperAdmin } from "@/lib/auth";
import { hashPassword, tempPassword } from "@/lib/password";
import { slugify } from "@/lib/format";
import { refreshRating } from "@/lib/queries";
import { PANEL_COOKIE } from "@/lib/panel";
import { addDays, todayBogota } from "@/lib/time";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => (f.get(k) === "" || f.get(k) == null ? null : Number(f.get(k)));

async function uniqueSlug(base: string) {
  const root = slugify(base) || "perfil";
  for (let i = 0; i < 50; i++) {
    const s = i === 0 ? root : `${root}-${i + 1}`;
    const [x] = await db.select({ id: providers.id }).from(providers).where(eq(providers.slug, s));
    if (!x) return s;
  }
  return `${root}-${Date.now()}`;
}

/** Crea usuario administrador para un perfil (o lo vincula si ya existe). Devuelve contraseña temporal si se creó. */
async function ensureUserForProvider(email: string, name: string, providerId: number): Promise<string | null> {
  const e = email.toLowerCase();
  const [existing] = await db.select().from(users).where(eq(users.email, e));
  let pw: string | null = null;
  let userId = existing?.id;
  if (!existing) {
    pw = tempPassword();
    const [u] = await db.insert(users).values({ email: e, name, passwordHash: await hashPassword(pw), role: "provider_admin" }).returning();
    userId = u.id;
  }
  await db.insert(providerMembers).values({ userId: userId!, providerId }).onConflictDoNothing();
  return pw;
}

// ---------------------------------------------------------------- Perfiles

export type CreateResult = { ok: boolean; error?: string; providerId?: number; email?: string; password?: string | null } | null;

export async function createProvider(_: CreateResult, formData: FormData): Promise<CreateResult> {
  const admin = await requireSuperAdmin();
  const type = str(formData, "type") === "clinic" ? "clinic" : "dentist";
  const name = str(formData, "name");
  const email = str(formData, "email");
  if (name.length < 3) return { ok: false, error: "Falta el nombre" };
  const planId = num(formData, "planId");
  const months = Number(formData.get("months") ?? 1);
  const [p] = await db
    .insert(providers)
    .values({
      type,
      name,
      honorific: type === "dentist" ? str(formData, "honorific") || null : null,
      slug: await uniqueSlug(`${type === "dentist" ? str(formData, "honorific") : ""} ${name}`),
      phone: str(formData, "phone") || null,
      whatsapp: str(formData, "phone") || null,
      email: email || null,
      rethus: str(formData, "rethus") || null,
      verifiedAt: formData.get("verified") === "on" ? new Date() : null,
      status: "active",
      planId,
      billingCycle: months >= 12 ? "annual" : "monthly",
      paidUntil: months > 0 ? addDays(todayBogota(), months * 30) : null,
      clinicId: num(formData, "clinicId"),
      currentSoftware: str(formData, "currentSoftware") || null,
    })
    .returning();
  const cityId = num(formData, "cityId");
  const address = str(formData, "address");
  if (cityId && address) {
    const [c] = await db.select().from(cities).where(eq(cities.id, cityId));
    await db.insert(locations).values({ providerId: p.id, name: "Consultorio principal", address, cityId, lat: num(formData, "lat") ?? c?.lat, lng: num(formData, "lng") ?? c?.lng });
  }
  const preRegId = num(formData, "preRegId");
  if (preRegId) await db.update(preRegistrations).set({ status: "approved", providerId: p.id }).where(eq(preRegistrations.id, preRegId));
  let password: string | null = null;
  if (email) password = await ensureUserForProvider(email, name, p.id);
  await db.insert(auditLog).values({ userId: admin.id, action: "provider.created", entity: "provider", entityId: p.id });
  // Sin revalidatePath: así el formulario sigue visible y muestra la contraseña temporal una sola vez
  return { ok: true, providerId: p.id, email, password };
}

export async function updateProviderAdmin(formData: FormData) {
  const admin = await requireSuperAdmin();
  const id = Number(formData.get("id"));
  const [current] = await db.select().from(providers).where(eq(providers.id, id));
  const verified = formData.get("verified") === "on";
  await db
    .update(providers)
    .set({
      status: str(formData, "status") as "active" | "paused" | "pending" | "rejected",
      planId: num(formData, "planId"),
      billingCycle: str(formData, "billingCycle") === "annual" ? "annual" : "monthly",
      paidUntil: str(formData, "paidUntil") || null,
      featured: formData.get("featured") === "on",
      clinicId: num(formData, "clinicId"),
      rethus: str(formData, "rethus") || null,
      verifiedAt: verified ? (current.verifiedAt ?? new Date()) : null,
      slug: slugify(str(formData, "slug")) || current.slug,
    })
    .where(eq(providers.id, id));
  await db.insert(auditLog).values({ userId: admin.id, action: "provider.updated", entity: "provider", entityId: id });
  revalidatePath(`/admin/perfiles/${id}`);
}

export async function recordPayment(formData: FormData) {
  const admin = await requireSuperAdmin();
  const id = Number(formData.get("providerId"));
  const months = Math.max(1, Number(formData.get("months")) || 1);
  const amount = Number(formData.get("amountCop")) || 0;
  const paidAt = str(formData, "paidAt") || todayBogota();
  const [p] = await db.select().from(providers).where(eq(providers.id, id));
  // Extiende desde la fecha de vencimiento actual si aún está vigente, o desde hoy
  const base = p.paidUntil && p.paidUntil >= todayBogota() ? p.paidUntil : todayBogota();
  const periodEnd = addDays(base, months * 30);
  await db.insert(payments).values({ providerId: id, planId: p.planId, amountCop: amount, months, paidAt, periodEnd, method: str(formData, "method") || "manual", notes: str(formData, "notes") || null, recordedBy: admin.id });
  await db.update(providers).set({ paidUntil: periodEnd, status: p.status === "paused" ? "active" : p.status, billingCycle: months >= 12 ? "annual" : "monthly" }).where(eq(providers.id, id));
  revalidatePath(`/admin/perfiles/${id}`);
}

export async function openPanelAs(formData: FormData) {
  await requireSuperAdmin();
  (await cookies()).set(PANEL_COOKIE, String(Number(formData.get("id"))), { httpOnly: true, sameSite: "lax", path: "/" });
  redirect("/panel");
}

export async function rejectPreRegistration(formData: FormData) {
  await requireSuperAdmin();
  await db
    .update(preRegistrations)
    .set({ status: "rejected", adminNote: str(formData, "note") || null })
    .where(eq(preRegistrations.id, Number(formData.get("id"))));
  revalidatePath("/admin/preregistros");
}

// ---------------------------------------------------------------- Usuarios

export type UserResult = { ok: boolean; error?: string; password?: string; email?: string } | null;

export async function createUser(_: UserResult, formData: FormData): Promise<UserResult> {
  await requireSuperAdmin();
  const email = str(formData, "email").toLowerCase();
  const name = str(formData, "name");
  const role = str(formData, "role") === "super_admin" ? "super_admin" : "provider_admin";
  const providerId = num(formData, "providerId");
  if (!email.includes("@") || name.length < 2) return { ok: false, error: "Correo y nombre son obligatorios" };
  const [exists] = await db.select().from(users).where(eq(users.email, email));
  if (exists) {
    if (providerId) await db.insert(providerMembers).values({ userId: exists.id, providerId }).onConflictDoNothing();
    revalidatePath("/admin/usuarios");
    return { ok: true, email, password: undefined };
  }
  const password = str(formData, "password") || tempPassword();
  const [u] = await db.insert(users).values({ email, name, role, passwordHash: await hashPassword(password) }).returning();
  if (providerId) await db.insert(providerMembers).values({ userId: u.id, providerId });
  revalidatePath("/admin/usuarios");
  return { ok: true, email, password };
}

export async function resetPassword(_: UserResult, formData: FormData): Promise<UserResult> {
  await requireSuperAdmin();
  const id = Number(formData.get("id"));
  const password = tempPassword();
  const [u] = await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, id)).returning();
  return { ok: true, email: u.email, password };
}

export async function toggleUser(formData: FormData) {
  const admin = await requireSuperAdmin();
  const id = Number(formData.get("id"));
  if (id === admin.id) return;
  const [u] = await db.select().from(users).where(eq(users.id, id));
  await db.update(users).set({ active: !u.active }).where(eq(users.id, id));
  revalidatePath("/admin/usuarios");
}

export async function unlinkUser(formData: FormData) {
  await requireSuperAdmin();
  await db
    .delete(providerMembers)
    .where(and(eq(providerMembers.userId, Number(formData.get("userId"))), eq(providerMembers.providerId, Number(formData.get("providerId")))));
  revalidatePath("/admin");
}

// ---------------------------------------------------------------- Catálogos

export async function saveCity(formData: FormData) {
  await requireSuperAdmin();
  const id = num(formData, "id");
  const name = str(formData, "name");
  const values = {
    name,
    slug: slugify(str(formData, "slug") || name),
    department: str(formData, "department") || "Cundinamarca",
    lat: Number(formData.get("lat")),
    lng: Number(formData.get("lng")),
    active: formData.get("active") === "on",
  };
  if (!name || !Number.isFinite(values.lat) || !Number.isFinite(values.lng)) return;
  if (id) await db.update(cities).set(values).where(eq(cities.id, id));
  else await db.insert(cities).values(values).onConflictDoNothing();
  revalidatePath("/admin/ciudades");
}

export async function saveSpecialty(formData: FormData) {
  await requireSuperAdmin();
  const id = num(formData, "id");
  const values = {
    name: str(formData, "name"),
    slug: slugify(str(formData, "slug") || str(formData, "professional")),
    professional: str(formData, "professional"),
    professionalPlural: str(formData, "professionalPlural"),
    description: str(formData, "description") || null,
    sort: Number(formData.get("sort")) || 0,
    active: formData.get("active") === "on",
  };
  if (!values.name || !values.professional || !values.professionalPlural) return;
  if (id) await db.update(specialties).set(values).where(eq(specialties.id, id));
  else await db.insert(specialties).values(values).onConflictDoNothing();
  revalidatePath("/admin/especialidades");
}

const FEATURE_KEYS: (keyof PlanFeatures)[] = ["booking", "urgencias", "whatsappReminders", "reviews", "stats", "featured", "multiLocation", "clinic", "integrations"];

export async function savePlan(formData: FormData) {
  await requireSuperAdmin();
  const id = num(formData, "id");
  const features = Object.fromEntries(FEATURE_KEYS.map((k) => [k, formData.get(k) === "on"])) as unknown as PlanFeatures;
  features.maxLocations = Math.max(1, Number(formData.get("maxLocations")) || 1);
  const values = {
    name: str(formData, "name"),
    code: slugify(str(formData, "code") || str(formData, "name")),
    description: str(formData, "description") || null,
    monthlyPriceCop: Number(formData.get("monthlyPriceCop")) || 0,
    annualMonths: Number(formData.get("annualMonths")) || 10,
    sort: Number(formData.get("sort")) || 0,
    active: formData.get("active") === "on",
    features,
  };
  if (!values.name) return;
  if (id) await db.update(plans).set(values).where(eq(plans.id, id));
  else await db.insert(plans).values(values).onConflictDoNothing();
  revalidatePath("/admin/planes");
}

export async function setReviewStatus(formData: FormData) {
  await requireSuperAdmin();
  const id = Number(formData.get("id"));
  const status = str(formData, "status") === "hidden" ? "hidden" : "published";
  const [r] = await db.update(reviews).set({ status }).where(eq(reviews.id, id)).returning();
  await refreshRating(r.providerId);
  revalidatePath("/admin/resenas");
}

export async function deleteDemoData() {
  await requireSuperAdmin();
  const demos = await db.select({ id: providers.id }).from(providers).where(eq(providers.isDemo, true));
  const ids = demos.map((d) => d.id);
  if (ids.length) {
    const members = await db.select().from(providerMembers).where(inArray(providerMembers.providerId, ids));
    await db.delete(appointments).where(inArray(appointments.providerId, ids));
    await db.delete(providers).where(inArray(providers.id, ids));
    const userIds = [...new Set(members.map((m) => m.userId))];
    for (const uid of userIds) {
      const left = await db.select().from(providerMembers).where(eq(providerMembers.userId, uid));
      const [u] = await db.select().from(users).where(eq(users.id, uid));
      if (left.length === 0 && u?.role === "provider_admin") await db.delete(users).where(eq(users.id, uid));
    }
  }
  // Pacientes de demostración que ya no tienen citas
  await db.execute(sql`delete from patients p where p.name like 'Paciente demo %' and not exists (select 1 from appointments a where a.patient_id = p.id)`);
  revalidatePath("/admin");
  redirect("/admin/ajustes?ok=demo");
}
