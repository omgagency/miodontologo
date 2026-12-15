import { and, between, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { appointments, cities, locations, patients, plans, providers } from "@/db/schema";
import { sendReminder } from "@/lib/whatsapp";
import { displayName } from "@/lib/format";
import { formatDateTime } from "@/lib/time";

/**
 * Recordatorios por WhatsApp el día anterior a la cita (planes con recordatorios).
 * Vercel Cron lo llama a diario a las 8 a. m. de Colombia (ver vercel.json) con Authorization: Bearer CRON_SECRET.
 * Cubre citas entre 12 y 36 horas adelante; si se programa más seguido, reminderSentAt evita duplicados.
 */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("No autorizado", { status: 401 });
  }
  const from = new Date(Date.now() + 12 * 3600_000);
  const to = new Date(Date.now() + 36 * 3600_000);
  const rows = await db
    .select({ a: appointments, pat: patients, p: providers, features: plans.features, loc: locations, city: cities })
    .from(appointments)
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .innerJoin(providers, eq(providers.id, appointments.providerId))
    .leftJoin(plans, eq(plans.id, providers.planId))
    .leftJoin(locations, eq(locations.id, appointments.locationId))
    .leftJoin(cities, eq(cities.id, locations.cityId))
    .where(and(inArray(appointments.status, ["confirmed", "pending"]), isNull(appointments.reminderSentAt), between(appointments.startsAt, from, to)));
  let sent = 0;
  for (const r of rows) {
    if (!r.features?.whatsappReminders) continue;
    const res = await sendReminder(r.pat.phone, {
      patient: r.pat.name ?? "",
      provider: displayName(r.p),
      when: formatDateTime(r.a.startsAt),
      address: r.loc ? `${r.loc.address}, ${r.city?.name ?? ""}` : "",
    });
    if (res.ok) {
      await db.update(appointments).set({ reminderSentAt: new Date() }).where(eq(appointments.id, r.a.id));
      sent++;
    }
  }
  return Response.json({ revisadas: rows.length, enviadas: sent });
}
