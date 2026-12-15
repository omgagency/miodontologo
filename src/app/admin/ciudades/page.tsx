import { asc } from "drizzle-orm";
import { db } from "@/db";
import { cities } from "@/db/schema";
import { saveCity } from "../actions";

export default async function Page() {
  const list = await db.select().from(cities).orderBy(asc(cities.name));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Ciudades</h1>
        <p className="text-sm text-slate-600">
          Al agregar una ciudad activa se crean automáticamente sus páginas (/odontologo/ciudad, /urgencias/ciudad, /ortodoncista/ciudad…) y entran
          al sitemap cuando tengan odontólogos.
        </p>
      </div>
      {[...list, null].map((c) => (
        <form key={c?.id ?? "new"} action={saveCity} className="card grid gap-2 p-3 text-sm sm:grid-cols-7">
          {c && <input type="hidden" name="id" value={c.id} />}
          <input name="name" className="input sm:col-span-2" placeholder="Nombre (ej. Facatativá)" defaultValue={c?.name} required />
          <input name="department" className="input" placeholder="Departamento" defaultValue={c?.department ?? "Cundinamarca"} />
          <input name="slug" className="input" placeholder="slug (auto)" defaultValue={c?.slug} />
          <input name="lat" type="number" step="any" className="input" placeholder="Latitud centro" defaultValue={c?.lat} required />
          <input name="lng" type="number" step="any" className="input" placeholder="Longitud centro" defaultValue={c?.lng} required />
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1">
              <input type="checkbox" name="active" defaultChecked={c?.active ?? true} /> Activa
            </label>
            <button className="btn-primary btn-sm">{c ? "Guardar" : "Agregar"}</button>
          </div>
        </form>
      ))}
    </div>
  );
}
