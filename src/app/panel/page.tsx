import Link from "next/link";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  attentionRecords,
  locations,
  patients,
  services,
} from "@/db/schema";
import { panelContext } from "@/lib/panel";
import { formatCop, waLink } from "@/lib/format";
import {
  addDays,
  bogotaDay,
  bogotaTime,
  bogotaToDate,
  formatDayLong,
  formatDayShort,
  todayBogota,
  weekdayOf,
} from "@/lib/time";
import {
  createManualAppointment,
  moveAppointment,
  saveAttention,
  setAppointmentStatus,
} from "./actions";
import { Select } from "@/components/ui/Select";

const STATUS: Record<string, [string, string]> = {
  pending: ["Por confirmar", "bg-amber-50 text-amber-800 ring-amber-200"],
  confirmed: ["Confirmada", "bg-emerald-50 text-emerald-700 ring-emerald-200"],
  cancelled: ["Cancelada", "bg-slate-100 text-slate-500 ring-slate-200"],
  completed: ["Atendida", "bg-brand-50 text-brand-700 ring-sky-200"],
  no_show: ["No asistió", "bg-slate-100 text-slate-600 ring-slate-200"],
};

export default async function AgendaPage({
  searchParams,
}: PageProps<"/panel">) {
  const sp = await searchParams;
  const { provider } = await panelContext();
  const today = todayBogota();
  const view = sp.vista === "dia" ? "dia" : "semana";
  const day =
    typeof sp.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.dia)
      ? sp.dia
      : today;
  // La semana empieza el lunes
  const start =
    view === "dia" ? day : addDays(day, -((weekdayOf(day) + 6) % 7));
  const nDays = view === "dia" ? 1 : 7;
  const from = bogotaToDate(start, "00:00");
  const to = bogotaToDate(addDays(start, nDays), "00:00");

  const [rows, svcs, locs] = await Promise.all([
    db
      .select({
        a: appointments,
        pat: patients,
        s: services,
        rec: attentionRecords,
      })
      .from(appointments)
      .innerJoin(patients, eq(patients.id, appointments.patientId))
      .leftJoin(services, eq(services.id, appointments.serviceId))
      .leftJoin(
        attentionRecords,
        eq(attentionRecords.appointmentId, appointments.id),
      )
      .where(
        and(
          eq(appointments.providerId, provider.id),
          gte(appointments.startsAt, from),
          lt(appointments.startsAt, to),
        ),
      )
      .orderBy(asc(appointments.startsAt)),
    db
      .select()
      .from(services)
      .where(
        and(eq(services.providerId, provider.id), eq(services.active, true)),
      ),
    db
      .select()
      .from(locations)
      .where(
        and(eq(locations.providerId, provider.id), eq(locations.active, true)),
      ),
  ]);
  const pendingCount = rows.filter((r) => r.a.status === "pending").length;
  const days = Array.from({ length: nDays }, (_, i) => addDays(start, i));
  const step = view === "dia" ? 1 : 7;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Agenda</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            className="btn-secondary btn-sm"
            href={`/panel?vista=${view}&dia=${addDays(start, -step)}`}
          >
            ←
          </Link>
          <Link className="btn-secondary btn-sm" href={`/panel?vista=${view}`}>
            Hoy
          </Link>
          <Link
            className="btn-secondary btn-sm"
            href={`/panel?vista=${view}&dia=${addDays(start, step)}`}
          >
            →
          </Link>
          <Link
            className={`${view === "dia" ? "btn-primary" : "btn-secondary"} btn-sm`}
            href={`/panel?vista=dia&dia=${day}`}
          >
            Día
          </Link>
          <Link
            className={`${view === "semana" ? "btn-primary" : "btn-secondary"} btn-sm`}
            href={`/panel?vista=semana&dia=${day}`}
          >
            Semana
          </Link>
        </div>
      </div>
      <p className="text-sm text-slate-600 first-letter:uppercase">
        {view === "dia"
          ? formatDayLong(start)
          : `${formatDayShort(start)} – ${formatDayShort(addDays(start, 6))}`}
        {pendingCount > 0 && (
          <span className="badge ml-2 bg-amber-100 normal-case text-amber-800">
            {pendingCount} por confirmar
          </span>
        )}
      </p>
      {sp.error === "choque" && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Ese horario se cruza con otra cita o un bloqueo.
        </p>
      )}
      {sp.error === "datos" && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Revisa los datos: celular, nombre, fecha y hora.
        </p>
      )}

      <div className="space-y-4">
        {days.map((d) => {
          const list = rows.filter((r) => bogotaDay(r.a.startsAt) === d);
          return (
            <section key={d} className="card">
              <h2
                className={`border-b border-slate-100 px-4 py-2 text-sm font-semibold first-letter:uppercase ${d === today ? "text-brand-700" : ""}`}
              >
                {formatDayLong(d)} {d === today && "· hoy"}
                <span className="ml-2 font-normal text-slate-400">
                  {list.filter((r) => r.a.status !== "cancelled").length} citas
                </span>
              </h2>
              {list.length === 0 && (
                <p className="px-4 py-3 text-sm text-slate-400">Sin citas</p>
              )}
              <ul className="divide-y divide-slate-100">
                {list.map(({ a, pat, s, rec }) => {
                  const [label, cls] = STATUS[a.status];
                  return (
                    <li
                      key={a.id}
                      className={`px-4 py-3 ${a.status === "cancelled" ? "opacity-60" : ""}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">
                            {bogotaTime(a.startsAt)}–{bogotaTime(a.endsAt)} ·{" "}
                            {pat.name ?? "Sin nombre"}
                            <span className={`badge ml-2 ring-1 ${cls}`}>
                              {label}
                            </span>
                            {a.firstVisit && (
                              <span className="badge ml-1 bg-sand-200 text-brand-800">
                                Primera visita
                              </span>
                            )}
                            {a.source === "web" && (
                              <span className="badge ml-1 bg-slate-100 text-slate-600">
                                Web
                              </span>
                            )}
                          </p>
                          <p className="text-sm text-slate-600">
                            {s?.name ?? "Cita"} · {formatCop(a.priceCop)} ·{" "}
                            <a
                              className="link"
                              href={waLink(pat.phone)}
                              target="_blank"
                              rel="noopener"
                            >
                              {pat.phone}
                            </a>
                          </p>
                          {a.patientNote && (
                            <p className="text-sm text-slate-500">
                              Motivo: {a.patientNote}
                            </p>
                          )}
                          {a.cancelReason && a.status === "cancelled" && (
                            <p className="text-xs text-slate-500">
                              {a.cancelReason}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {a.status === "pending" && (
                            <StatusBtn
                              id={a.id}
                              status="confirmed"
                              label="Confirmar"
                              primary
                            />
                          )}
                          {["pending", "confirmed"].includes(a.status) && (
                            <>
                              <StatusBtn
                                id={a.id}
                                status="no_show"
                                label="No asistió"
                              />
                              <StatusBtn
                                id={a.id}
                                status="cancelled"
                                label="Cancelar"
                                danger
                              />
                            </>
                          )}
                        </div>
                      </div>
                      {["pending", "confirmed"].includes(a.status) && (
                        <details className="mt-2 text-sm">
                          <summary className="cursor-pointer text-brand-700">
                            Mover cita
                          </summary>
                          <form
                            action={moveAppointment}
                            className="mt-2 flex flex-wrap items-end gap-2"
                          >
                            <input type="hidden" name="id" value={a.id} />
                            <input
                              type="date"
                              name="day"
                              defaultValue={d}
                              className="input w-auto"
                              required
                            />
                            <input
                              type="time"
                              name="time"
                              defaultValue={bogotaTime(a.startsAt)}
                              step={300}
                              className="input w-auto"
                              required
                            />
                            <button className="btn-secondary btn-sm">
                              Mover
                            </button>
                          </form>
                        </details>
                      )}
                      {a.status !== "cancelled" && a.startsAt <= new Date() && (
                        <details
                          className="mt-2 text-sm"
                          open={a.status === "completed" && !rec}
                        >
                          <summary className="cursor-pointer text-brand-700">
                            {rec
                              ? "Registro de atención ✓"
                              : "Registrar atención"}
                          </summary>
                          <form
                            action={saveAttention}
                            className="mt-2 grid gap-2 sm:grid-cols-[1fr_140px]"
                          >
                            <input
                              type="hidden"
                              name="appointmentId"
                              value={a.id}
                            />
                            <input
                              name="serviceDone"
                              className="input"
                              placeholder="Servicio realizado"
                              defaultValue={rec?.serviceDone ?? s?.name ?? ""}
                              required
                            />
                            <input
                              name="amountCop"
                              type="number"
                              min={0}
                              step={1000}
                              className="input"
                              placeholder="Valor COP"
                              defaultValue={rec?.amountCop ?? a.priceCop ?? ""}
                            />
                            <textarea
                              name="note"
                              className="input sm:col-span-2"
                              rows={2}
                              placeholder="Nota corta (no es historia clínica)"
                              defaultValue={rec?.note ?? ""}
                            />
                            <div>
                              <button className="btn-primary btn-sm">
                                Guardar y marcar atendida
                              </button>
                            </div>
                          </form>
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <section className="card p-4">
        <h2 className="font-semibold">Agendar cita manual</h2>
        <p className="text-xs text-slate-500">
          Para pacientes que llaman o escriben. Queda confirmada y bloquea el
          horario en la agenda en línea.
        </p>
        <form
          action={createManualAppointment}
          className="mt-3 grid gap-2 sm:grid-cols-3"
        >
          <input
            name="name"
            className="input"
            placeholder="Nombre del paciente"
            required
          />
          <input
            name="phone"
            className="input"
            placeholder="Celular (3001234567)"
            inputMode="numeric"
            required
          />
          <Select name="serviceId" className="input">
            <option value="">Servicio…</option>
            {svcs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.durationMin} min)
              </option>
            ))}
          </Select>
          <input
            type="date"
            name="day"
            defaultValue={day}
            className="input"
            required
          />
          <input
            type="time"
            name="time"
            step={300}
            className="input"
            required
          />
          {locs.length > 1 ? (
            <Select name="locationId" className="input">
              {locs.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          ) : (
            <input
              type="number"
              name="duration"
              className="input"
              placeholder="Duración (min) si no hay servicio"
              min={10}
            />
          )}
          <input
            name="note"
            className="input sm:col-span-2"
            placeholder="Nota (opcional)"
          />
          <button className="btn-primary">Agendar</button>
        </form>
      </section>
    </div>
  );
}

function StatusBtn({
  id,
  status,
  label,
  primary,
  danger,
}: {
  id: number;
  status: string;
  label: string;
  primary?: boolean;
  danger?: boolean;
}) {
  return (
    <form action={setAppointmentStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button
        className={`${primary ? "btn-primary" : danger ? "btn-danger" : "btn-secondary"} btn-sm`}
      >
        {label}
      </button>
    </form>
  );
}
