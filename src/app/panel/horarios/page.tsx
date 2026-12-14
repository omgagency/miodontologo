import { and, asc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { locations, schedules, timeOff } from "@/db/schema";
import { panelContext } from "@/lib/panel";
import { WEEKDAYS, bogotaDay, formatDayShort } from "@/lib/time";
import {
  addScheduleBlock,
  addTimeOff,
  deleteScheduleBlock,
  deleteTimeOff,
  setUrgencias,
} from "../actions";
import { Select } from "@/components/ui/Select";

export default async function Page() {
  const { provider, features } = await panelContext();
  const [blocks, offs, locs] = await Promise.all([
    db
      .select()
      .from(schedules)
      .where(eq(schedules.providerId, provider.id))
      .orderBy(asc(schedules.weekday), asc(schedules.startTime)),
    db
      .select()
      .from(timeOff)
      .where(
        and(
          eq(timeOff.providerId, provider.id),
          gte(timeOff.endsAt, new Date()),
        ),
      )
      .orderBy(asc(timeOff.startsAt)),
    db
      .select()
      .from(locations)
      .where(
        and(eq(locations.providerId, provider.id), eq(locations.active, true)),
      ),
  ]);
  const agenda = blocks.filter((b) => b.kind === "agenda");
  const urg = blocks.filter((b) => b.kind === "urgencias");
  const locName = (id: number | null) =>
    id ? locs.find((l) => l.id === id)?.name : null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Horarios y urgencias</h1>

      <section className="card p-4">
        <h2 className="font-semibold">Horario de atención (agenda en línea)</h2>
        <p className="text-xs text-slate-500">
          Los pacientes solo pueden reservar dentro de estos bloques. Puedes
          tener varios bloques por día (ej. mañana y tarde).
        </p>
        <table className="table-base mt-3">
          <thead>
            <tr>
              <th>Día</th>
              <th>Horario</th>
              <th>Turnos cada</th>
              {locs.length > 1 && <th>Sede</th>}
              <th />
            </tr>
          </thead>
          <tbody>
            {agenda.map((b) => (
              <tr key={b.id}>
                <td>{WEEKDAYS[b.weekday]}</td>
                <td>
                  {b.startTime} – {b.endTime}
                </td>
                <td>{b.slotMinutes} min</td>
                {locs.length > 1 && <td>{locName(b.locationId) ?? "Todas"}</td>}
                <td className="text-right">
                  <DeleteBlock id={b.id} />
                </td>
              </tr>
            ))}
            {agenda.length === 0 && (
              <tr>
                <td colSpan={5} className="text-slate-400">
                  Aún no hay horario: los pacientes no podrán reservar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <BlockForm kind="agenda" locs={locs} />
      </section>

      <section className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">Urgencias</h2>
            <p className="text-xs text-slate-500">
              Si está activo, apareces en las páginas de urgencias y como
              &quot;Atiende ahora&quot; dentro de tu horario de urgencias.
            </p>
          </div>
          <form action={setUrgencias}>
            <input
              type="hidden"
              name="on"
              value={provider.urgenciasEnabled ? "0" : "1"}
            />
            <button
              className={
                provider.urgenciasEnabled ? "btn-urgent" : "btn-secondary"
              }
              disabled={!features.urgencias}
            >
              {provider.urgenciasEnabled
                ? "Urgencias activas · Desactivar"
                : "Activar urgencias"}
            </button>
          </form>
        </div>
        <table className="table-base mt-3">
          <tbody>
            {urg.map((b) => (
              <tr key={b.id}>
                <td>{WEEKDAYS[b.weekday]}</td>
                <td>
                  {b.startTime === "00:00" && b.endTime === "24:00"
                    ? "24 horas"
                    : `${b.startTime} – ${b.endTime}`}
                </td>
                <td className="text-right">
                  <DeleteBlock id={b.id} />
                </td>
              </tr>
            ))}
            {urg.length === 0 && (
              <tr>
                <td className="text-slate-400">Sin horario de urgencias.</td>
              </tr>
            )}
          </tbody>
        </table>
        <BlockForm kind="urgencias" locs={[]} />
        <p className="mt-2 text-xs text-slate-500">
          Para 24 horas usa 00:00 a 24:00. Para horarios que pasan la medianoche
          (ej. 20:00 a 02:00) escribe el inicio y el fin tal cual.
        </p>
      </section>

      <section className="card p-4">
        <h2 className="font-semibold">Bloquear días (vacaciones, congresos)</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {offs.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-2">
              <span>
                {formatDayShort(bogotaDay(o.startsAt))} →{" "}
                {formatDayShort(bogotaDay(new Date(o.endsAt.getTime() - 1)))}{" "}
                {o.reason && `· ${o.reason}`}
              </span>
              <form action={deleteTimeOff}>
                <input type="hidden" name="id" value={o.id} />
                <button className="link text-xs text-red-600">Quitar</button>
              </form>
            </li>
          ))}
          {offs.length === 0 && (
            <li className="text-slate-400">Sin bloqueos próximos.</li>
          )}
        </ul>
        <form
          action={addTimeOff}
          className="mt-3 flex flex-wrap items-end gap-2"
        >
          <label>
            <span className="label">Desde</span>
            <input type="date" name="from" className="input" required />
          </label>
          <label>
            <span className="label">Hasta</span>
            <input type="date" name="to" className="input" />
          </label>
          <label className="flex-1">
            <span className="label">Motivo (opcional)</span>
            <input name="reason" className="input" />
          </label>
          <button className="btn-secondary">Bloquear</button>
        </form>
      </section>
    </div>
  );
}

function DeleteBlock({ id }: { id: number }) {
  return (
    <form action={deleteScheduleBlock}>
      <input type="hidden" name="id" value={id} />
      <button className="link text-xs text-red-600">Quitar</button>
    </form>
  );
}

function BlockForm({
  kind,
  locs,
}: {
  kind: "agenda" | "urgencias";
  locs: { id: number; name: string }[];
}) {
  return (
    <form
      action={addScheduleBlock}
      className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3"
    >
      <input type="hidden" name="kind" value={kind} />
      <div className="flex flex-wrap gap-3 text-sm">
        {WEEKDAYS.map((d, i) => (
          <label key={d} className="flex items-center gap-1">
            <input
              type="checkbox"
              name="weekday"
              value={i}
              defaultChecked={kind === "agenda" ? i >= 1 && i <= 5 : true}
            />{" "}
            {d.slice(0, 3)}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label>
          <span className="label">Desde</span>
          <input
            type="time"
            name="start"
            defaultValue={kind === "agenda" ? "08:00" : "00:00"}
            className="input"
            required
          />
        </label>
        <label>
          <span className="label">Hasta</span>
          <input
            type="text"
            name="end"
            defaultValue={kind === "agenda" ? "12:00" : "24:00"}
            pattern="([01]\d|2[0-4]):[0-5]\d"
            className="input w-24"
            required
          />
        </label>
        {kind === "agenda" && (
          <label>
            <span className="label">Turnos cada</span>
            <Select name="slot" className="input" defaultValue="30">
              {[15, 20, 30, 45, 60].map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </Select>
          </label>
        )}
        {locs.length > 1 && (
          <label>
            <span className="label">Sede</span>
            <Select name="locationId" className="input">
              <option value="">Todas</option>
              {locs.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </label>
        )}
        <button className="btn-primary">Agregar bloque</button>
      </div>
    </form>
  );
}
