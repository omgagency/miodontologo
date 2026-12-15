import Link from "next/link";
import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { daysAgo } from "@/lib/time";
import { appointments, cities, locations, patients, plans, preRegistrations, providers } from "@/db/schema";
import { addDays, todayBogota } from "@/lib/time";
import { displayName } from "@/lib/format";

export default async function AdminHome() {
  const since = daysAgo(30);
  const today = todayBogota();
  const [byStatus, byPlan, [appts], [webAppts], [pats], [pre], expiring, byCity] = await Promise.all([
    db.select({ k: providers.status, n: sql<number>`count(*)::int` }).from(providers).groupBy(providers.status),
    db
      .select({ k: plans.name, n: sql<number>`count(*)::int` })
      .from(providers)
      .leftJoin(plans, eq(plans.id, providers.planId))
      .where(eq(providers.status, "active"))
      .groupBy(plans.name),
    db.select({ n: sql<number>`count(*)::int` }).from(appointments).where(gte(appointments.createdAt, since)),
    db.select({ n: sql<number>`count(*)::int` }).from(appointments).where(and(gte(appointments.createdAt, since), eq(appointments.source, "web"))),
    db.select({ n: sql<number>`count(*)::int` }).from(patients).where(gte(patients.createdAt, since)),
    db.select({ n: sql<number>`count(*)::int` }).from(preRegistrations).where(eq(preRegistrations.status, "pending")),
    db
      .select()
      .from(providers)
      .where(and(eq(providers.status, "active"), lte(providers.paidUntil, addDays(today, 7))))
      .orderBy(asc(providers.paidUntil)),
    db
      .select({ k: cities.name, n: sql<number>`count(distinct ${providers.id})::int` })
      .from(cities)
      .leftJoin(locations, eq(locations.cityId, cities.id))
      .leftJoin(providers, and(eq(providers.id, locations.providerId), eq(providers.status, "active")))
      .groupBy(cities.name),
  ]);
  const tiles: [string, number | string, string?][] = [
    ["Perfiles activos", byStatus.find((s) => s.k === "active")?.n ?? 0, "/admin/perfiles"],
    ["Preregistros pendientes", pre.n, "/admin/preregistros"],
    ["Citas creadas (30 días)", appts.n, "/admin/citas"],
    ["Reservas web (30 días)", webAppts.n],
    ["Pacientes nuevos (30 días)", pats.n],
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Resumen</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {tiles.map(([k, v, href]) => (
          <div key={k} className="card p-4">
            <p className="text-xs text-slate-500">{k}</p>
            <p className="mt-1 text-2xl font-semibold">{href ? <Link href={href}>{v}</Link> : v}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-4">
          <h2 className="font-semibold">Activos por plan</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {byPlan.map((p) => (
              <li key={p.k ?? "none"} className="flex justify-between">
                <span>{p.k ?? "Sin plan"}</span>
                <span>{p.n}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-4">
          <h2 className="font-semibold">Activos por ciudad</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {byCity.map((c) => (
              <li key={c.k} className="flex justify-between">
                <span>{c.k}</span>
                <span>{c.n}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-4">
          <h2 className="font-semibold">Pagos vencidos o por vencer (7 días)</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {expiring.map((p) => (
              <li key={p.id} className="flex justify-between gap-2">
                <Link className="link" href={`/admin/perfiles/${p.id}`}>
                  {displayName(p)}
                </Link>
                <span className={p.paidUntil! < today ? "text-red-600" : "text-amber-700"}>{p.paidUntil}</span>
              </li>
            ))}
            {expiring.length === 0 && <li className="text-slate-400">Nada pendiente.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
