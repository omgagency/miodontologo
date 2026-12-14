import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { appointments, attentionRecords, patients, services } from "@/db/schema";
import { panelContext } from "@/lib/panel";
import { formatCop, waLink } from "@/lib/format";
import { formatDayShort } from "@/lib/time";

/** Pacientes que han tenido citas con este perfil (solo ve los suyos: Ley 1581). */
export default async function Page({ searchParams }: PageProps<"/panel/pacientes">) {
  const sp = await searchParams;
  const { provider } = await panelContext();
  const selected = Number(sp.id) || null;
  const list = await db
    .select({
      id: patients.id,
      name: patients.name,
      phone: patients.phone,
      visits: sql<number>`count(${appointments.id})::int`,
      last: sql<Date>`max(${appointments.startsAt})`,
    })
    .from(appointments)
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .where(eq(appointments.providerId, provider.id))
    .groupBy(patients.id)
    .orderBy(desc(sql`max(${appointments.startsAt})`))
    .limit(500);
  const history = selected
    ? await db
        .select({ a: appointments, s: services, rec: attentionRecords })
        .from(appointments)
        .leftJoin(services, eq(services.id, appointments.serviceId))
        .leftJoin(attentionRecords, eq(attentionRecords.appointmentId, appointments.id))
        .where(sql`${appointments.providerId} = ${provider.id} and ${appointments.patientId} = ${selected}`)
        .orderBy(desc(appointments.startsAt))
    : [];
  const sel = list.find((p) => p.id === selected);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Pacientes</h1>
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Celular</th>
                <th>Citas</th>
                <th>Última</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className={p.id === selected ? "bg-brand-50" : ""}>
                  <td>
                    <a className="link" href={`/panel/pacientes?id=${p.id}`}>
                      {p.name ?? "Sin nombre"}
                    </a>
                  </td>
                  <td>
                    <a className="link" href={waLink(p.phone)} target="_blank" rel="noopener">
                      {p.phone}
                    </a>
                  </td>
                  <td>{p.visits}</td>
                  <td>{formatDayShort(new Date(p.last))}</td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-slate-400">
                    Aún no hay pacientes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {sel && (
          <div className="card p-4">
            <h2 className="font-semibold">Historial de {sel.name}</h2>
            <p className="text-xs text-slate-500">Registro de atenciones (no reemplaza la historia clínica oficial).</p>
            <ul className="mt-3 space-y-3 text-sm">
              {history.map(({ a, s, rec }) => (
                <li key={a.id} className="border-b border-slate-100 pb-2">
                  <p className="font-medium">
                    {formatDayShort(a.startsAt)} · {rec?.serviceDone ?? s?.name ?? "Cita"} <span className="text-xs text-slate-500">({a.status})</span>
                  </p>
                  {rec?.note && <p className="text-slate-600">{rec.note}</p>}
                  {rec?.amountCop != null && <p className="text-slate-600">{formatCop(rec.amountCop)}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
