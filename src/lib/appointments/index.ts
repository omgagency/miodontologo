import "server-only";
import { and, eq, gt, lt, ne } from "drizzle-orm";
import { db } from "@/db";
import { appointments, cities, locations, patients, providers, services, timeOff } from "@/db/schema";
import { notifyAppointmentChange } from "@/lib/integrations";
import { displayName } from "@/lib/format";

/** ¿El horario choca con otra cita o un bloqueo? */
type Exec = Pick<typeof db, "select">;

export async function hasConflict(providerId: number, startsAt: Date, endsAt: Date, ignoreId?: number, exec: Exec = db) {
  const appts = await exec
    .select({ id: appointments.id })
    .from(appointments)
    .where(
      and(
        eq(appointments.providerId, providerId),
        ne(appointments.status, "cancelled"),
        lt(appointments.startsAt, endsAt),
        gt(appointments.endsAt, startsAt),
        ignoreId ? ne(appointments.id, ignoreId) : undefined,
      ),
    );
  if (appts.length) return true;
  const offs = await exec
    .select({ id: timeOff.id })
    .from(timeOff)
    .where(and(eq(timeOff.providerId, providerId), lt(timeOff.startsAt, endsAt), gt(timeOff.endsAt, startsAt)));
  return offs.length > 0;
}

/** Envía el cambio de la cita a los conectores (Google Calendar, etc.). */
export async function syncAppointment(appointmentId: number, action: "created" | "updated" | "cancelled") {
  const [row] = await db
    .select({ a: appointments, p: providers, s: services, pat: patients, loc: locations, city: cities })
    .from(appointments)
    .innerJoin(providers, eq(providers.id, appointments.providerId))
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .leftJoin(services, eq(services.id, appointments.serviceId))
    .leftJoin(locations, eq(locations.id, appointments.locationId))
    .leftJoin(cities, eq(cities.id, locations.cityId))
    .where(eq(appointments.id, appointmentId));
  if (!row) return;
  await notifyAppointmentChange({
    appointmentId,
    providerId: row.a.providerId,
    action,
    startsAt: row.a.startsAt,
    endsAt: row.a.endsAt,
    title: `${row.s?.name ?? "Cita"} · ${row.pat.name ?? row.pat.phone}`,
    description: `Paciente: ${row.pat.name ?? ""} ${row.pat.phone}\nProfesional: ${displayName(row.p)}${row.a.firstVisit ? "\nPrimera visita" : ""}${row.a.patientNote ? `\nMotivo: ${row.a.patientNote}` : ""}\nReservada en MiOdontólogo`,
    location: row.loc ? `${row.loc.address}, ${row.city?.name ?? ""}` : "",
    externalRef: row.a.externalRef,
  }).catch((e) => console.error("[sync]", e));
}
