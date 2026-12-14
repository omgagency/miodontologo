import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { patients, providerMembers, providers, users } from "@/db/schema";
import {
  PATIENT_COOKIE,
  STAFF_COOKIE,
  signSession,
  verifySession,
  type PatientSession,
  type StaffSession,
} from "./session";

const secure = process.env.NODE_ENV === "production";

export async function startStaffSession(uid: number, role: StaffSession["role"]) {
  const token = await signSession({ kind: "staff", uid, role }, 7);
  (await cookies()).set(STAFF_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 7 * 86400 });
}

export async function startPatientSession(pid: number) {
  const token = await signSession({ kind: "patient", pid }, 90);
  (await cookies()).set(PATIENT_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 90 * 86400 });
}

export async function endSessions() {
  const c = await cookies();
  c.delete(STAFF_COOKIE);
  c.delete(PATIENT_COOKIE);
}

export async function getStaff() {
  const s = await verifySession<StaffSession>((await cookies()).get(STAFF_COOKIE)?.value);
  if (!s || s.kind !== "staff") return null;
  const [u] = await db.select().from(users).where(eq(users.id, s.uid));
  if (!u || !u.active) return null;
  return u;
}

export async function requireSuperAdmin() {
  const u = await getStaff();
  if (!u) redirect("/ingresar?next=/admin");
  if (u.role !== "super_admin") redirect("/panel");
  return u;
}

/**
 * Perfiles que puede administrar el usuario: los suyos y, si administra una clínica,
 * los odontólogos de esa clínica. El super admin puede administrar cualquiera.
 */
export async function managedProviderIds(userId: number): Promise<number[]> {
  const direct = await db
    .select({ id: providerMembers.providerId })
    .from(providerMembers)
    .where(eq(providerMembers.userId, userId));
  const ids = direct.map((d) => d.id);
  if (ids.length === 0) return [];
  const children = await db
    .select({ id: providers.id })
    .from(providers)
    .where(or(inArray(providers.id, ids), inArray(providers.clinicId, ids)));
  return [...new Set(children.map((c) => c.id))];
}

/** Para el panel: usuario + perfil activo (seleccionable vía ?p=). */
export async function requireProviderAccess(requestedId?: number) {
  const u = await getStaff();
  if (!u) redirect("/ingresar?next=/panel");
  let ids: number[];
  if (u.role === "super_admin") {
    ids = requestedId ? [requestedId] : [];
    if (!requestedId) redirect("/admin");
  } else {
    ids = await managedProviderIds(u.id);
  }
  if (ids.length === 0) redirect("/ingresar?error=sin-perfil");
  const providerId = requestedId && ids.includes(requestedId) ? requestedId : ids[0];
  const managed = await db
    .select({ id: providers.id, name: providers.name, type: providers.type, honorific: providers.honorific })
    .from(providers)
    .where(inArray(providers.id, ids));
  return { user: u, providerId, managed };
}

export async function assertCanManage(providerId: number) {
  const u = await getStaff();
  if (!u) throw new Error("No autorizado");
  if (u.role === "super_admin") return u;
  const ids = await managedProviderIds(u.id);
  if (!ids.includes(providerId)) throw new Error("No autorizado");
  return u;
}

export async function getPatient() {
  const s = await verifySession<PatientSession>((await cookies()).get(PATIENT_COOKIE)?.value);
  if (!s || s.kind !== "patient") return null;
  const [p] = await db.select().from(patients).where(and(eq(patients.id, s.pid)));
  return p ?? null;
}
