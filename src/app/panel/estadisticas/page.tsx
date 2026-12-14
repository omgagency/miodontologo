import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { daysAgo } from "@/lib/time";
import { appointments, attentionRecords, services } from "@/db/schema";
import { panelContext } from "@/lib/panel";
import { Locked } from "@/components/Locked";
import { formatCop } from "@/lib/format";

export default async function Page() {
  const { provider, features } = await panelContext();
  if (!features.stats) return <Locked feature="Estadísticas" />;
  const since = daysAgo(30);
  const where = and(eq(appointments.providerId, provider.id), gte(appointments.startsAt, since));
  const [byStatus, bySource, [rev], [newPat], topSvc] = await Promise.all([
    db.select({ k: appointments.status, n: sql<number>`count(*)::int` }).from(appointments).where(where).groupBy(appointments.status),
    db.select({ k: appointments.source, n: sql<number>`count(*)::int` }).from(appointments).where(where).groupBy(appointments.source),
    db
      .select({ total: sql<number>`coalesce(sum(${attentionRecords.amountCop}),0)::int`, n: sql<number>`count(*)::int` })
      .from(attentionRecords)
      .innerJoin(appointments, eq(appointments.id, attentionRecords.appointmentId))
      .where(where),
    db.select({ n: sql<number>`count(*)::int` }).from(appointments).where(and(where, eq(appointments.firstVisit, true))),
    db
      .select({ name: services.name, n: sql<number>`count(*)::int` })
      .from(appointments)
      .innerJoin(services, eq(services.id, appointments.serviceId))
      .where(where)
      .groupBy(services.name)
      .orderBy(sql`count(*) desc`)
      .limit(5),
  ]);
  const count = (arr: { k: string; n: number }[], k: string) => arr.find((x) => x.k === k)?.n ?? 0;
  const total = byStatus.reduce((a, b) => a + b.n, 0);
  const tiles: [string, string][] = [
    ["Citas (30 días)", String(total)],
    ["Reservadas en la web", String(count(bySource, "web"))],
    ["Primeras visitas", String(newPat.n)],
    ["Atendidas", String(count(byStatus, "completed"))],
    ["Canceladas", String(count(byStatus, "cancelled"))],
    ["No asistieron", String(count(byStatus, "no_show"))],
    ["Ingresos registrados", formatCop(rev.total)],
    ["Calificación", provider.ratingCount ? `${provider.ratingAvg.toFixed(1)} (${provider.ratingCount})` : "—"],
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Estadísticas</h1>
      <p className="text-sm text-slate-600">Últimos 30 días.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(([k, v]) => (
          <div key={k} className="card p-4">
            <p className="text-xs text-slate-500">{k}</p>
            <p className="mt-1 text-2xl font-semibold">{v}</p>
          </div>
        ))}
      </div>
      <section className="card p-4">
        <h2 className="font-semibold">Servicios más reservados</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {topSvc.map((s) => (
            <li key={s.name} className="flex justify-between">
              <span>{s.name}</span>
              <span className="font-medium">{s.n}</span>
            </li>
          ))}
          {topSvc.length === 0 && <li className="text-slate-400">Sin datos aún.</li>}
        </ul>
      </section>
    </div>
  );
}
