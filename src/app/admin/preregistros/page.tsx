import { desc } from "drizzle-orm";
import { db } from "@/db";
import { preRegistrations } from "@/db/schema";
import { formOptions } from "@/lib/admin-data";
import { formatDayShort } from "@/lib/time";
import { ProviderCreateForm } from "../ProviderCreateForm";
import { rejectPreRegistration } from "../actions";

export default async function Page() {
  const [list, opts] = await Promise.all([db.select().from(preRegistrations).orderBy(desc(preRegistrations.createdAt)), formOptions()]);
  const pending = list.filter((p) => p.status === "pending");
  const done = list.filter((p) => p.status !== "pending");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Preregistros</h1>
        <p className="text-sm text-slate-600">
          Valida el registro profesional en{" "}
          <a className="link" href="https://web.sispro.gov.co/THS/Cliente/ConsultasPublicas/ConsultaPublicaDeTHxIdentificacion.aspx" target="_blank" rel="noopener">
            ReTHUS (SISPRO)
          </a>{" "}
          antes de aprobar.
        </p>
      </div>
      {pending.length === 0 && <p className="card p-6 text-sm text-slate-500">No hay solicitudes pendientes.</p>}
      {pending.map((p) => (
        <article key={p.id} className="card space-y-3 p-4">
          <div className="flex flex-wrap justify-between gap-2">
            <div>
              <p className="font-semibold">
                {p.name} <span className="badge bg-slate-100 text-slate-600">{p.type === "clinic" ? "Clínica" : "Odontólogo"}</span>
              </p>
              <p className="text-sm text-slate-600">
                {p.email} · {p.phone} · {p.cityName} · ReTHUS: {p.rethus || "—"}
              </p>
              <p className="text-sm text-slate-600">
                Especialidades: {p.specialtiesText || "—"} · Sistema actual: {p.currentSoftware || "—"}
              </p>
              {p.message && <p className="text-sm text-slate-500">“{p.message}”</p>}
            </div>
            <span className="text-xs text-slate-500">{formatDayShort(p.createdAt)}</span>
          </div>
          <details>
            <summary className="cursor-pointer text-sm font-medium text-brand-700">Aprobar y activar</summary>
            <div className="mt-3">
              <ProviderCreateForm {...opts} pre={{ preRegId: p.id, type: p.type, name: p.name, email: p.email, phone: p.phone, rethus: p.rethus, cityName: p.cityName, currentSoftware: p.currentSoftware }} />
            </div>
          </details>
          <form action={rejectPreRegistration} className="flex gap-2">
            <input type="hidden" name="id" value={p.id} />
            <input name="note" className="input" placeholder="Motivo del rechazo (interno)" />
            <button className="btn-danger btn-sm">Rechazar</button>
          </form>
        </article>
      ))}
      {done.length > 0 && (
        <section>
          <h2 className="mb-2 font-semibold">Procesados</h2>
          <table className="table-base card">
            <tbody>
              {done.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.email}</td>
                  <td>{p.status === "approved" ? "Aprobado" : "Rechazado"}</td>
                  <td>{p.adminNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
