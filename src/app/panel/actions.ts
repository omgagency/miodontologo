"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  attentionRecords,
  auditLog,
  integrations,
  locations,
  patients,
  providerSpecialties,
  providers,
  reviews,
  schedules,
  services,
  timeOff,
} from "@/db/schema";
import { actionContext, PANEL_COOKIE } from "@/lib/panel";
import { assertCanManage } from "@/lib/auth";
import { hasConflict, syncAppointment } from "@/lib/appointments";
import { normalizePhone } from "@/lib/format";
import { bogotaToDate } from "@/lib/time";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => (f.get(k) === "" || f.get(k) == null ? null : Number(f.get(k)));
const TIME = /^([01]\d|2[0-4]):[0-5]\d$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export async function switchProvider(formData: FormData) {
  const id = Number(formData.get("p"));
  await assertCanManage(id);
  (await cookies()).set(PANEL_COOKIE, String(id), { httpOnly: true, sameSite: "lax", path: "/" });
  redirect("/panel");
}

// ---------------------------------------------------------------- Agenda

async function ownAppointment(id: number) {
  const { provider, user } = await actionContext();
  const [a] = await db.select().from(appointments).where(and(eq(appointments.id, id), eq(appointments.providerId, provider.id)));
  if (!a) throw new Error("Cita no encontrada");
  return { a, provider, user };
}

export async function setAppointmentStatus(formData: FormData) {
  const id = Number(formData.get("id"));
  const status = str(formData, "status") as "confirmed" | "cancelled" | "completed" | "no_show";
  if (!["confirmed", "cancelled", "completed", "no_show"].includes(status)) return;
  const { user } = await ownAppointment(id);
  await db
    .update(appointments)
    .set({ status, cancelReason: status === "cancelled" ? str(formData, "reason") || "Cancelada por el consultorio" : null })
    .where(eq(appointments.id, id));
  await db.insert(auditLog).values({ userId: user.id, action: `appointment.${status}`, entity: "appointment", entityId: id });
  await syncAppointment(id, status === "cancelled" ? "cancelled" : "updated");
  revalidatePath("/panel");
}

export async function moveAppointment(formData: FormData) {
  const id = Number(formData.get("id"));
  const day = str(formData, "day");
  const time = str(formData, "time");
  if (!DAY.test(day) || !TIME.test(time)) return;
  const { a, provider } = await ownAppointment(id);
  const startsAt = bogotaToDate(day, time);
  const endsAt = new Date(startsAt.getTime() + (a.endsAt.getTime() - a.startsAt.getTime()));
  if (await hasConflict(provider.id, startsAt, endsAt, id)) redirect(`/panel?dia=${day}&error=choque`);
  await db.update(appointments).set({ startsAt, endsAt, reminderSentAt: null }).where(eq(appointments.id, id));
  await syncAppointment(id, "updated");
  redirect(`/panel?dia=${day}`);
}

export async function createManualAppointment(formData: FormData) {
  const { provider, user } = await actionContext();
  const phone = normalizePhone(str(formData, "phone"));
  const name = str(formData, "name");
  const day = str(formData, "day");
  const time = str(formData, "time");
  const serviceId = num(formData, "serviceId");
  if (!phone || name.length < 2 || !DAY.test(day) || !TIME.test(time)) redirect(`/panel?dia=${day}&error=datos`);
  const [svc] = serviceId ? await db.select().from(services).where(and(eq(services.id, serviceId), eq(services.providerId, provider.id))) : [];
  const duration = svc?.durationMin ?? (Number(formData.get("duration")) || 30);
  const startsAt = bogotaToDate(day, time);
  const endsAt = new Date(startsAt.getTime() + duration * 60_000);
  if (await hasConflict(provider.id, startsAt, endsAt)) redirect(`/panel?dia=${day}&error=choque`);
  const [loc] = await db.select().from(locations).where(eq(locations.providerId, provider.id)).limit(1);
  const [pat] = await db
    .insert(patients)
    .values({ phone, name })
    .onConflictDoUpdate({ target: patients.phone, set: { name } })
    .returning();
  const [appt] = await db
    .insert(appointments)
    .values({
      providerId: provider.id,
      serviceId: svc?.id ?? null,
      locationId: num(formData, "locationId") ?? loc?.id ?? null,
      patientId: pat.id,
      startsAt,
      endsAt,
      status: "confirmed",
      source: "panel",
      priceCop: svc?.priceCop ?? null,
      patientNote: str(formData, "note") || null,
    })
    .returning();
  await db.insert(auditLog).values({ userId: user.id, action: "appointment.created_panel", entity: "appointment", entityId: appt.id });
  await syncAppointment(appt.id, "created");
  redirect(`/panel?dia=${day}`);
}

export async function saveAttention(formData: FormData) {
  const id = Number(formData.get("appointmentId"));
  const { a } = await ownAppointment(id);
  const values = {
    serviceDone: str(formData, "serviceDone").slice(0, 200) || "Atención",
    note: str(formData, "note").slice(0, 2000) || null,
    amountCop: num(formData, "amountCop"),
  };
  await db.insert(attentionRecords).values({ appointmentId: a.id, ...values }).onConflictDoUpdate({ target: attentionRecords.appointmentId, set: values });
  if (a.status !== "completed") await db.update(appointments).set({ status: "completed" }).where(eq(appointments.id, a.id));
  revalidatePath("/panel");
}

// ---------------------------------------------------------------- Horarios

export async function addScheduleBlock(formData: FormData) {
  const { provider } = await actionContext();
  const kind = str(formData, "kind") === "urgencias" ? "urgencias" : "agenda";
  const start = str(formData, "start");
  const end = str(formData, "end");
  if (!TIME.test(start) || !TIME.test(end)) return;
  if (kind === "agenda" && end <= start) return;
  const days = formData.getAll("weekday").map(Number).filter((d) => d >= 0 && d <= 6);
  const slot = Math.max(10, Math.min(Number(formData.get("slot")) || 30, 240));
  const locationId = num(formData, "locationId");
  if (locationId) {
    const [l] = await db.select().from(locations).where(and(eq(locations.id, locationId), eq(locations.providerId, provider.id)));
    if (!l) return;
  }
  if (days.length)
    await db.insert(schedules).values(days.map((weekday) => ({ providerId: provider.id, kind, weekday, startTime: start, endTime: end, slotMinutes: slot, locationId })) as (typeof schedules.$inferInsert)[]);
  revalidatePath("/panel/horarios");
}

export async function deleteScheduleBlock(formData: FormData) {
  const { provider } = await actionContext();
  await db.delete(schedules).where(and(eq(schedules.id, Number(formData.get("id"))), eq(schedules.providerId, provider.id)));
  revalidatePath("/panel/horarios");
}

export async function addTimeOff(formData: FormData) {
  const { provider } = await actionContext();
  const from = str(formData, "from");
  const to = str(formData, "to") || from;
  if (!DAY.test(from) || !DAY.test(to) || to < from) return;
  await db.insert(timeOff).values({ providerId: provider.id, startsAt: bogotaToDate(from, "00:00"), endsAt: bogotaToDate(to, "24:00"), reason: str(formData, "reason") || null });
  revalidatePath("/panel/horarios");
}

export async function deleteTimeOff(formData: FormData) {
  const { provider } = await actionContext();
  await db.delete(timeOff).where(and(eq(timeOff.id, Number(formData.get("id"))), eq(timeOff.providerId, provider.id)));
  revalidatePath("/panel/horarios");
}

export async function setUrgencias(formData: FormData) {
  const { provider, features } = await actionContext();
  const on = formData.get("on") === "1" && features.urgencias;
  await db.update(providers).set({ urgenciasEnabled: on }).where(eq(providers.id, provider.id));
  revalidatePath("/panel/horarios");
}

// ---------------------------------------------------------------- Servicios

export async function saveService(formData: FormData) {
  const { provider } = await actionContext();
  const id = num(formData, "id");
  const values = {
    name: str(formData, "name").slice(0, 160),
    description: str(formData, "description").slice(0, 500) || null,
    priceCop: num(formData, "priceCop"),
    durationMin: Math.max(10, Math.min(Number(formData.get("durationMin")) || 30, 480)),
    specialtyId: num(formData, "specialtyId"),
    bookable: formData.get("bookable") === "on",
    active: formData.get("active") === "on",
  };
  if (!values.name) return;
  if (id) await db.update(services).set(values).where(and(eq(services.id, id), eq(services.providerId, provider.id)));
  else await db.insert(services).values({ ...values, providerId: provider.id });
  revalidatePath("/panel/servicios");
}

export async function deleteService(formData: FormData) {
  const { provider } = await actionContext();
  // Se desactiva en vez de borrar para conservar el historial de citas
  await db.update(services).set({ active: false, bookable: false }).where(and(eq(services.id, Number(formData.get("id"))), eq(services.providerId, provider.id)));
  revalidatePath("/panel/servicios");
}

// ---------------------------------------------------------------- Perfil y sedes

export async function saveProfile(formData: FormData) {
  const { provider } = await actionContext();
  await db
    .update(providers)
    .set({
      name: str(formData, "name").slice(0, 200) || provider.name,
      honorific: provider.type === "dentist" ? str(formData, "honorific") || null : null,
      headline: str(formData, "headline").slice(0, 200) || null,
      bio: str(formData, "bio").slice(0, 4000) || null,
      photoUrl: str(formData, "photoUrl") || null,
      phone: str(formData, "phone") || null,
      whatsapp: str(formData, "whatsapp") || null,
      email: str(formData, "email") || null,
      website: str(formData, "website") || null,
      acceptsOnlineBooking: formData.get("acceptsOnlineBooking") === "on",
      autoConfirm: formData.get("autoConfirm") === "on",
      currentSoftware: str(formData, "currentSoftware") || null,
    })
    .where(eq(providers.id, provider.id));
  const specs = formData.getAll("specialty").map(Number).filter(Boolean);
  await db.delete(providerSpecialties).where(eq(providerSpecialties.providerId, provider.id));
  if (specs.length) await db.insert(providerSpecialties).values(specs.map((specialtyId) => ({ providerId: provider.id, specialtyId })));
  revalidatePath("/panel/perfil");
}

export async function saveLocation(formData: FormData) {
  const { provider, features } = await actionContext();
  const id = num(formData, "id");
  const values = {
    name: str(formData, "name") || "Consultorio",
    address: str(formData, "address"),
    neighborhood: str(formData, "neighborhood") || null,
    cityId: Number(formData.get("cityId")),
    lat: num(formData, "lat"),
    lng: num(formData, "lng"),
    phone: str(formData, "phone") || null,
  };
  if (!values.address || !values.cityId) return;
  if (id) {
    await db.update(locations).set(values).where(and(eq(locations.id, id), eq(locations.providerId, provider.id)));
  } else {
    const existing = await db.select({ id: locations.id }).from(locations).where(and(eq(locations.providerId, provider.id), eq(locations.active, true)));
    if (existing.length >= features.maxLocations) redirect("/panel/perfil?error=sedes");
    await db.insert(locations).values({ ...values, providerId: provider.id });
  }
  revalidatePath("/panel/perfil");
}

export async function deleteLocation(formData: FormData) {
  const { provider } = await actionContext();
  await db.update(locations).set({ active: false }).where(and(eq(locations.id, Number(formData.get("id"))), eq(locations.providerId, provider.id)));
  revalidatePath("/panel/perfil");
}

// ---------------------------------------------------------------- Reseñas

export async function replyReview(formData: FormData) {
  const { provider, features } = await actionContext();
  if (!features.reviews) return;
  const reply = str(formData, "reply").slice(0, 1000);
  await db
    .update(reviews)
    .set({ reply: reply || null, repliedAt: reply ? new Date() : null })
    .where(and(eq(reviews.id, Number(formData.get("id"))), eq(reviews.providerId, provider.id)));
  revalidatePath("/panel/resenas");
}

// ---------------------------------------------------------------- Integraciones

export async function enableIcal() {
  const { provider } = await actionContext();
  const token = randomBytes(20).toString("hex");
  await db
    .insert(integrations)
    .values({ providerId: provider.id, kind: "ical_feed", config: { token } })
    .onConflictDoUpdate({ target: [integrations.providerId, integrations.kind], set: { config: { token }, enabled: true } });
  revalidatePath("/panel/integraciones");
}

export async function disableIntegration(formData: FormData) {
  const { provider } = await actionContext();
  await db
    .update(integrations)
    .set({ enabled: false })
    .where(and(eq(integrations.providerId, provider.id), eq(integrations.kind, str(formData, "kind"))));
  revalidatePath("/panel/integraciones");
}
