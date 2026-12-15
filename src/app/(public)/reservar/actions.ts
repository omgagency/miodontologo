"use server";

import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { appointments, auditLog, patients, providers, services } from "@/db/schema";
import { getAvailableSlots, visibleProvider } from "@/lib/queries";
import { getPatient, startPatientSession } from "@/lib/auth";
import { requestOtp, verifyOtp } from "@/lib/otp";
import { normalizePhone } from "@/lib/format";
import { hasConflict, syncAppointment } from "@/lib/appointments";
import { PRIVACY_VERSION } from "@/lib/site";
import { todayBogota } from "@/lib/time";

export async function fetchSlots(providerId: number, durationMin: number, fromDay: string, days: number, locationId: number | null) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDay) || days > 31) return [];
  const from = fromDay < todayBogota() ? todayBogota() : fromDay;
  const slots = await getAvailableSlots(providerId, Math.max(10, Math.min(durationMin, 480)), from, days, locationId);
  return slots.map((s) => ({ day: s.day, time: s.time, startsAt: s.startsAt.toISOString(), locationId: s.locationId }));
}

export async function sendCode(phoneRaw: string) {
  const phone = normalizePhone(phoneRaw);
  if (!phone) return { ok: false, error: "Escribe un celular colombiano válido (10 dígitos, empieza por 3)." };
  return requestOtp(phone);
}

const BookingInput = z.object({
  providerId: z.number().int(),
  serviceId: z.number().int(),
  locationId: z.number().int().nullable(),
  startsAt: z.string(),
  firstVisit: z.boolean(),
  note: z.string().max(500).optional(),
  name: z.string().trim().min(3, "Escribe tu nombre completo").max(200),
  phone: z.string(),
  email: z.string().email().optional().or(z.literal("")),
  code: z.string().optional(),
  consent: z.literal(true, { message: "Debes autorizar el tratamiento de datos para reservar." }),
});

export async function confirmBooking(input: z.input<typeof BookingInput>): Promise<{ ok: true; id: number; status: string } | { ok: false; error: string }> {
  const parsed = BookingInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const d = parsed.data;
  const phone = normalizePhone(d.phone);
  if (!phone) return { ok: false, error: "Celular no válido." };

  // Identidad: sesión de paciente con el mismo celular, o código de WhatsApp correcto
  const current = await getPatient();
  const alreadyVerified = current?.phone === phone;
  if (!alreadyVerified) {
    if (!d.code || !(await verifyOtp(phone, d.code))) return { ok: false, error: "El código no es correcto o ya venció. Pide uno nuevo." };
  }

  const [prov] = await db.select().from(providers).where(and(eq(providers.id, d.providerId), visibleProvider()));
  if (!prov || !prov.acceptsOnlineBooking) return { ok: false, error: "Este profesional no recibe reservas en línea." };
  const [svc] = await db.select().from(services).where(and(eq(services.id, d.serviceId), eq(services.providerId, prov.id), eq(services.active, true)));
  if (!svc) return { ok: false, error: "Servicio no disponible." };

  const startsAt = new Date(d.startsAt);
  const endsAt = new Date(startsAt.getTime() + svc.durationMin * 60_000);
  // Validar que el horario siga existiendo en la agenda para la duración del servicio
  const slots = await getAvailableSlots(prov.id, svc.durationMin, todayBogota(), 62, d.locationId);
  if (!slots.some((s) => s.startsAt.getTime() === startsAt.getTime())) {
    return { ok: false, error: "Ese horario ya no está disponible para este servicio. Elige otro." };
  }

  const result = await db.transaction(async (tx) => {
    // Crear o actualizar paciente (cuenta automática por celular)
    const [pat] = await tx
      .insert(patients)
      .values({ phone, name: d.name, email: d.email || null, phoneVerifiedAt: new Date(), dataConsentAt: new Date(), dataConsentVersion: PRIVACY_VERSION })
      .onConflictDoUpdate({
        target: patients.phone,
        set: { name: d.name, ...(d.email ? { email: d.email } : {}), phoneVerifiedAt: new Date(), dataConsentAt: new Date(), dataConsentVersion: PRIVACY_VERSION },
      })
      .returning();
    // Bloqueo por perfil para evitar dobles reservas simultáneas
    await tx.execute(sql`select pg_advisory_xact_lock(${prov.id})`);
    if (await hasConflict(prov.id, startsAt, endsAt, undefined, tx)) return null;
    const [appt] = await tx
      .insert(appointments)
      .values({
        providerId: prov.id,
        serviceId: svc.id,
        locationId: d.locationId,
        patientId: pat.id,
        startsAt,
        endsAt,
        firstVisit: d.firstVisit,
        patientNote: d.note || null,
        priceCop: svc.priceCop,
        status: prov.autoConfirm ? "confirmed" : "pending",
        source: "web",
      })
      .returning();
    await tx.insert(auditLog).values({ patientId: pat.id, action: "appointment.created", entity: "appointment", entityId: appt.id });
    return { appt, pat };
  });
  if (!result) return { ok: false, error: "Alguien acaba de reservar ese horario. Elige otro." };

  await startPatientSession(result.pat.id);
  await syncAppointment(result.appt.id, "created");
  return { ok: true, id: result.appt.id, status: result.appt.status };
}
