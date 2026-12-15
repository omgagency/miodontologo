import { asc } from "drizzle-orm";
import { db } from "@/db";
import { plans, type PlanFeatures } from "@/db/schema";
import { formatCop } from "@/lib/format";
import { savePlan } from "../actions";

const LABELS: [keyof PlanFeatures, string][] = [
  ["booking", "Reservas en línea"],
  ["urgencias", "Urgencias"],
  ["whatsappReminders", "Recordatorios WhatsApp"],
  ["reviews", "Reseñas"],
  ["stats", "Estadísticas"],
  ["featured", "Destacado"],
  ["multiLocation", "Varias sedes"],
  ["clinic", "Clínica"],
  ["integrations", "Integraciones"],
];

export default async function Page() {
  const list = await db.select().from(plans).orderBy(asc(plans.sort));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Planes</h1>
        <p className="text-sm text-slate-600">Los cambios aplican de inmediato a todos los perfiles del plan. Anual = precio mensual × meses cobrados (10 = 2 meses gratis).</p>
      </div>
      {[...list, null].map((p) => (
        <form key={p?.id ?? "new"} action={savePlan} className="card space-y-3 p-4 text-sm">
          {p && <input type="hidden" name="id" value={p.id} />}
          <div className="grid gap-2 sm:grid-cols-6">
            <input name="name" className="input" placeholder="Nombre" defaultValue={p?.name} required />
            <input name="code" className="input" placeholder="código" defaultValue={p?.code} />
            <label className="sm:col-span-2">
              <span className="label">Precio mensual (COP)</span>
              <input name="monthlyPriceCop" type="number" min={0} step={1000} className="input" defaultValue={p?.monthlyPriceCop ?? 0} />
            </label>
            <label>
              <span className="label">Meses cobrados en anual</span>
              <input name="annualMonths" type="number" min={1} max={12} className="input" defaultValue={p?.annualMonths ?? 10} />
            </label>
            <label>
              <span className="label">Orden</span>
              <input name="sort" type="number" className="input" defaultValue={p?.sort ?? 0} />
            </label>
            <input name="description" className="input sm:col-span-6" placeholder="Descripción" defaultValue={p?.description ?? ""} />
          </div>
          <div className="flex flex-wrap gap-4">
            {LABELS.map(([k, label]) => (
              <label key={k} className="flex items-center gap-1">
                <input type="checkbox" name={k} defaultChecked={Boolean(p?.features[k])} /> {label}
              </label>
            ))}
            <label className="flex items-center gap-1">
              Máx. sedes <input name="maxLocations" type="number" min={1} className="input w-20" defaultValue={p?.features.maxLocations ?? 1} />
            </label>
            <label className="flex items-center gap-1">
              <input type="checkbox" name="active" defaultChecked={p?.active ?? true} /> Activo
            </label>
          </div>
          <div className="flex items-center gap-3">
            <button className="btn-primary btn-sm">{p ? "Guardar plan" : "Crear plan"}</button>
            {p && p.monthlyPriceCop > 0 && (
              <span className="text-xs text-slate-500">
                Anual: {formatCop(p.monthlyPriceCop * p.annualMonths)}
              </span>
            )}
          </div>
        </form>
      ))}
    </div>
  );
}
