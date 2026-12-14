"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { appointments, auditLog, patients, plans, providers, reviews } from "@/db/schema";
import { endSessions, getPatient, startPatientSession } from "@/lib/auth";
import { normalizePhone } from "@/lib/format";
import { requestOtp, verifyOtp } from "@/lib/otp";
import { refreshRating } from "@/lib/queries";
import { syncAppointment } from "@/lib/appointments";

export async function patientSendCode(phoneRaw: string) {
  const phone = normalizePhone(phoneRaw);
  if (!phone) return { ok: false, error: "Escribe un celular colombiano válido." };
  const [p] = await db.select({ id: patients.id }).from(patients).where(eq(patients.phone, phone));
  if (!p) return { ok: false, error: "No encontramos citas con ese celular." };
  return requestOtp(phone);
}

export async function patientLogin(phoneRaw: string, code: string) {
  const phone = normalizePhone(phoneRaw);
  if (!phone || !(await verifyOtp(phone, code))) return { ok: false, error: "Código incorrecto o vencido." };
  const [p] = await db.select().from(patients).where(eq(patients.phone, phone));
  if (!p) return { ok: false, error: "No encontramos tu cuenta." };
  await startPatientSession(p.id);
  return { ok: true };
}

export async function patientLogout() {
  await endSessions();
  redirect("/mis-citas");
}

export async function cancelMyAppointment(formData: FormData) {
  const me = await getPatient();
  if (!me) return;
  const id = Number(formData.get("id"));
  const [a] = await db.select().from(appointments).where(and(eq(appointments.id, id), eq(appointments.patientId, me.id)));
  if (!a || !["pending", "confirmed"].includes(a.status) || a.startsAt < new Date()) return;
  await db.update(appointments).set({ status: "cancelled", cancelReason: "Cancelada por el paciente" }).where(eq(appointments.id, id));
  await db.insert(auditLog).values({ patientId: me.id, action: "appointment.cancelled_by_patient", entity: "appointment", entityId: id });
  await syncAppointment(id, "cancelled");
  revalidatePath("/mis-citas");
}

export async function leaveReview(formData: FormData) {
  const me = await getPatient();
  if (!me) return;
  const id = Number(formData.get("id"));
  const rating = Math.round(Number(formData.get("rating")));
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 1000);
  if (!(rating >= 1 && rating <= 5)) return;
  const [row] = await db
    .select({ a: appointments, features: plans.features })
    .from(appointments)
    .innerJoin(providers, eq(providers.id, appointments.providerId))
    .leftJoin(plans, eq(plans.id, providers.planId))
    .where(and(eq(appointments.id, id), eq(appointments.patientId, me.id), eq(appointments.status, "completed")));
  if (!row || row.features?.reviews === false) return;
  await db
    .insert(reviews)
    .values({ appointmentId: id, providerId: row.a.providerId, patientId: me.id, rating, comment: comment || null })
    .onConflictDoNothing();
  await refreshRating(row.a.providerId);
  revalidatePath("/mis-citas");
}
