import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { services } from "@/db/schema";
import { panelContext } from "@/lib/panel";
import { getActiveSpecialties } from "@/lib/queries";
import { formatCop } from "@/lib/format";
import { deleteService, saveService } from "../actions";
import { Select } from "@/components/ui/Select";

export default async function Page() {
  const { provider } = await panelContext();
  const [list, specs] = await Promise.all([
    db
      .select()
      .from(services)
      .where(eq(services.providerId, provider.id))
      .orderBy(asc(services.sort), asc(services.id)),
    getActiveSpecialties(),
  ]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Servicios y precios</h1>
        <p className="text-sm text-slate-600">
          Son los motivos de consulta que el paciente elige al reservar. La
          duración define cuánto tiempo bloquea la cita en tu agenda.
        </p>
      </div>
      {list.map((s) => (
        <ServiceForm key={s.id} s={s} specs={specs} />
      ))}
      <div>
        <h2 className="mb-2 font-semibold">Nuevo servicio</h2>
        <ServiceForm specs={specs} />
      </div>
    </div>
  );
}

function ServiceForm({
  s,
  specs,
}: {
  s?: typeof services.$inferSelect;
  specs: { id: number; name: string }[];
}) {
  return (
    <div className={`card p-4 ${s && !s.active ? "opacity-60" : ""}`}>
      <form action={saveService} className="grid gap-2 sm:grid-cols-6">
        {s && <input type="hidden" name="id" value={s.id} />}
        <input
          name="name"
          className="input sm:col-span-2"
          placeholder="Nombre (ej. Limpieza)"
          defaultValue={s?.name}
          required
        />
        <input
          name="priceCop"
          type="number"
          min={0}
          step={1000}
          className="input"
          placeholder="Precio COP"
          defaultValue={s?.priceCop ?? ""}
        />
        <input
          name="durationMin"
          type="number"
          min={10}
          max={480}
          step={5}
          className="input"
          placeholder="Minutos"
          defaultValue={s?.durationMin ?? 30}
          required
        />
        <Select
          name="specialtyId"
          className="input sm:col-span-2"
          defaultValue={s?.specialtyId ?? ""}
        >
          <option value="">Especialidad…</option>
          {specs.map((sp) => (
            <option key={sp.id} value={sp.id}>
              {sp.name}
            </option>
          ))}
        </Select>
        <input
          name="description"
          className="input sm:col-span-4"
          placeholder="Descripción corta (opcional)"
          defaultValue={s?.description ?? ""}
        />
        <label className="flex items-center gap-1 text-sm">
          <input
            type="checkbox"
            name="bookable"
            defaultChecked={s?.bookable ?? true}
          />{" "}
          Reservable en línea
        </label>
        <label className="flex items-center gap-1 text-sm">
          <input
            type="checkbox"
            name="active"
            defaultChecked={s?.active ?? true}
          />{" "}
          Visible
        </label>
        <div className="flex items-center gap-2 sm:col-span-6">
          <button className="btn-primary btn-sm">
            {s ? "Guardar" : "Agregar servicio"}
          </button>
          {s && (
            <span className="text-xs text-slate-500">
              {formatCop(s.priceCop)} · {s.durationMin} min
            </span>
          )}
        </div>
      </form>
      {s?.active && (
        <form action={deleteService} className="mt-2">
          <input type="hidden" name="id" value={s.id} />
          <button className="link text-xs text-red-600">
            Ocultar servicio
          </button>
        </form>
      )}
    </div>
  );
}
