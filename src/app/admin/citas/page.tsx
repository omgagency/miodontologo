import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { appointments, patients, providers, services } from "@/db/schema";
import { displayName, formatCop } from "@/lib/format";
import { formatDateTime } from "@/lib/time";

export default async function Page() {
  const rows = await db
    .select({ a: appointments, p: providers, pat: patients, s: services })
    .from(appointments)
    .innerJoin(providers, eq(providers.id, appointments.providerId))
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .leftJoin(services, eq(services.id, appointments.serviceId))
    .orderBy(desc(appointments.createdAt))
    .limit(200);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Citas</h1>
      <p className="text-sm text-slate-600">Últimas 200 citas creadas.</p>
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Fecha cita</th>
              <th>Profesional</th>
              <th>Paciente</th>
              <th>Servicio</th>
              <th>Estado</th>
              <th>Origen</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ a, p, pat, s }) => (
              <tr key={a.id}>
                <td>{formatDateTime(a.startsAt)}</td>
                <td>{displayName(p)}</td>
                <td>
                  {pat.name} <span className="text-xs text-slate-500">{pat.phone}</span>
                </td>
                <td>
                  {s?.name ?? "—"} <span className="text-xs text-slate-500">{formatCop(a.priceCop)}</span>
                </td>
                <td>{a.status}</td>
                <td>{a.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
