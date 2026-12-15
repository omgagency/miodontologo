import { and, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { appointments, cities, integrations, locations, patients, providers, services } from "@/db/schema";
import { buildIcs } from "@/lib/integrations/ical";
import { displayName } from "@/lib/format";

/** Agenda del odontólogo en formato .ics (URL secreta). */
export async function GET(_req: Request, ctx: RouteContext<"/api/ical/[token]">) {
  const { token } = await ctx.params;
  const clean = token.replace(/\.ics$/, "");
  const rows = await db.select().from(integrations).where(and(eq(integrations.kind, "ical_feed"), eq(integrations.enabled, true)));
  const integ = rows.find((r) => (r.config as { token?: string }).token === clean);
  if (!integ) return new Response("No encontrado", { status: 404 });
  const [prov] = await db.select().from(providers).where(eq(providers.id, integ.providerId));
  const since = new Date(Date.now() - 30 * 86400_000);
  const appts = await db
    .select({ a: appointments, pat: patients, s: services, loc: locations, city: cities })
    .from(appointments)
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .leftJoin(services, eq(services.id, appointments.serviceId))
    .leftJoin(locations, eq(locations.id, appointments.locationId))
    .leftJoin(cities, eq(cities.id, locations.cityId))
    .where(and(eq(appointments.providerId, integ.providerId), gte(appointments.startsAt, since)));
  const ics = buildIcs(
    `MiOdontólogo · ${displayName(prov)}`,
    appts.map(({ a, pat, s, loc, city }) => ({
      uid: `cita-${a.id}@miodontologo`,
      start: a.startsAt,
      end: a.endsAt,
      summary: `${s?.name ?? "Cita"} · ${pat.name ?? pat.phone}`,
      description: `Paciente: ${pat.name ?? ""} ${pat.phone}${a.firstVisit ? "\nPrimera visita" : ""}${a.patientNote ? `\nMotivo: ${a.patientNote}` : ""}`,
      location: loc ? `${loc.address}, ${city?.name ?? ""}` : "",
      cancelled: a.status === "cancelled",
    })),
  );
  await db.update(integrations).set({ lastSyncAt: new Date() }).where(eq(integrations.id, integ.id));
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" } });
}
