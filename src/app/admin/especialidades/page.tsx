import { asc } from "drizzle-orm";
import { db } from "@/db";
import { specialties } from "@/db/schema";
import { saveSpecialty } from "../actions";

export default async function Page() {
  const list = await db.select().from(specialties).orderBy(asc(specialties.sort));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Especialidades</h1>
        <p className="text-sm text-slate-600">El slug es la primera parte de la URL SEO: /slug/ciudad (ej. /ortodoncista/funza). Cambiarlo rompe enlaces ya indexados.</p>
      </div>
      {[...list, null].map((s) => (
        <form key={s?.id ?? "new"} action={saveSpecialty} className="card grid gap-2 p-3 text-sm sm:grid-cols-6">
          {s && <input type="hidden" name="id" value={s.id} />}
          <input name="name" className="input" placeholder="Especialidad (Ortodoncia)" defaultValue={s?.name} required />
          <input name="professional" className="input" placeholder="Profesional (Ortodoncista)" defaultValue={s?.professional} required />
          <input name="professionalPlural" className="input" placeholder="Plural (Ortodoncistas)" defaultValue={s?.professionalPlural} required />
          <input name="slug" className="input" placeholder="slug (ortodoncista)" defaultValue={s?.slug} />
          <input name="sort" type="number" className="input" placeholder="Orden" defaultValue={s?.sort ?? 0} />
          <label className="flex items-center gap-1">
            <input type="checkbox" name="active" defaultChecked={s?.active ?? true} /> Activa
          </label>
          <input name="description" className="input sm:col-span-5" placeholder="Descripción corta" defaultValue={s?.description ?? ""} />
          <button className="btn-primary btn-sm">{s ? "Guardar" : "Agregar"}</button>
        </form>
      ))}
    </div>
  );
}
