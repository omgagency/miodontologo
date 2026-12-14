import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { locations, providerSpecialties } from "@/db/schema";
import { panelContext } from "@/lib/panel";
import { getActiveCities, getActiveSpecialties } from "@/lib/queries";
import { deleteLocation, saveLocation, saveProfile } from "../actions";
import { Select } from "@/components/ui/Select";

export default async function Page({
  searchParams,
}: PageProps<"/panel/perfil">) {
  const sp = await searchParams;
  const { provider: p, features } = await panelContext();
  const [specs, mine, locs, cities] = await Promise.all([
    getActiveSpecialties(),
    db
      .select()
      .from(providerSpecialties)
      .where(eq(providerSpecialties.providerId, p.id)),
    db
      .select()
      .from(locations)
      .where(and(eq(locations.providerId, p.id), eq(locations.active, true))),
    getActiveCities(),
  ]);
  const has = new Set(mine.map((m) => m.specialtyId));
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Perfil y sedes</h1>
      <form action={saveProfile} className="card grid gap-3 p-4 sm:grid-cols-2">
        {p.type === "dentist" && (
          <label>
            <span className="label">Tratamiento</span>
            <Select
              name="honorific"
              className="input"
              defaultValue={p.honorific ?? ""}
            >
              <option value="Dr.">Dr.</option>
              <option value="Dra.">Dra.</option>
              <option value="">Ninguno</option>
            </Select>
          </label>
        )}
        <label className={p.type === "dentist" ? "" : "sm:col-span-2"}>
          <span className="label">Nombre</span>
          <input name="name" className="input" defaultValue={p.name} required />
        </label>
        <label className="sm:col-span-2">
          <span className="label">Titular (aparece bajo tu nombre)</span>
          <input
            name="headline"
            className="input"
            defaultValue={p.headline ?? ""}
            placeholder="Ej: Ortodoncista · Brackets y alineadores"
          />
        </label>
        <label className="sm:col-span-2">
          <span className="label">Presentación</span>
          <textarea
            name="bio"
            className="input"
            rows={4}
            defaultValue={p.bio ?? ""}
          />
        </label>
        <label className="sm:col-span-2">
          <span className="label">URL de la foto</span>
          <input
            name="photoUrl"
            className="input"
            defaultValue={p.photoUrl ?? ""}
            placeholder="https://…"
          />
        </label>
        <label>
          <span className="label">Teléfono</span>
          <input name="phone" className="input" defaultValue={p.phone ?? ""} />
        </label>
        <label>
          <span className="label">WhatsApp</span>
          <input
            name="whatsapp"
            className="input"
            defaultValue={p.whatsapp ?? ""}
          />
        </label>
        <label>
          <span className="label">Correo de contacto</span>
          <input
            name="email"
            type="email"
            className="input"
            defaultValue={p.email ?? ""}
          />
        </label>
        <label>
          <span className="label">Sitio web</span>
          <input
            name="website"
            className="input"
            defaultValue={p.website ?? ""}
          />
        </label>
        <label className="sm:col-span-2">
          <span className="label">
            Sistema que usas hoy para tu agenda o historias
          </span>
          <input
            name="currentSoftware"
            className="input"
            defaultValue={p.currentSoftware ?? ""}
            placeholder="Ej: Dentalink, Excel, papel"
          />
        </label>
        <fieldset className="sm:col-span-2">
          <legend className="label">Especialidades</legend>
          <div className="flex flex-wrap gap-3 text-sm">
            {specs.map((s) => (
              <label key={s.id} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  name="specialty"
                  value={s.id}
                  defaultChecked={has.has(s.id)}
                />{" "}
                {s.name}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="acceptsOnlineBooking"
            defaultChecked={p.acceptsOnlineBooking}
          />{" "}
          Recibir reservas en línea
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="autoConfirm"
            defaultChecked={p.autoConfirm}
          />{" "}
          Confirmar reservas automáticamente
        </label>
        <div className="sm:col-span-2">
          <button className="btn-primary">Guardar perfil</button>
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          Sedes{" "}
          <span className="text-sm font-normal text-slate-500">
            ({locs.length} de {features.maxLocations} en tu plan)
          </span>
        </h2>
        {sp.error === "sedes" && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Tu plan permite {features.maxLocations} sede(s). Para más sedes
            cambia al plan Full.
          </p>
        )}
        {locs.map((l) => (
          <LocationForm key={l.id} l={l} cities={cities} />
        ))}
        {locs.length < features.maxLocations && (
          <LocationForm cities={cities} />
        )}
        <p className="text-xs text-slate-500">
          Las coordenadas ubican tu consultorio en el mapa y en &quot;Cerca de
          mí&quot;. Puedes copiarlas desde Google Maps (clic derecho sobre el
          punto).
        </p>
      </section>
    </div>
  );
}

function LocationForm({
  l,
  cities,
}: {
  l?: typeof locations.$inferSelect;
  cities: { id: number; name: string; department: string }[];
}) {
  return (
    <div className="card p-4">
      <form action={saveLocation} className="grid gap-2 sm:grid-cols-4">
        {l && <input type="hidden" name="id" value={l.id} />}
        <input
          name="name"
          className="input"
          placeholder="Nombre de la sede"
          defaultValue={l?.name ?? "Consultorio principal"}
        />
        <input
          name="address"
          className="input sm:col-span-2"
          placeholder="Dirección"
          defaultValue={l?.address}
          required
        />
        <input
          name="neighborhood"
          className="input"
          placeholder="Barrio"
          defaultValue={l?.neighborhood ?? ""}
        />
        <Select
          name="cityId"
          className="input"
          defaultValue={l?.cityId}
          required
        >
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}, {c.department}
            </option>
          ))}
        </Select>
        <input
          name="lat"
          type="number"
          step="any"
          className="input"
          placeholder="Latitud"
          defaultValue={l?.lat ?? ""}
        />
        <input
          name="lng"
          type="number"
          step="any"
          className="input"
          placeholder="Longitud"
          defaultValue={l?.lng ?? ""}
        />
        <input
          name="phone"
          className="input"
          placeholder="Teléfono sede"
          defaultValue={l?.phone ?? ""}
        />
        <div className="flex gap-2 sm:col-span-4">
          <button className="btn-primary btn-sm">
            {l ? "Guardar sede" : "Agregar sede"}
          </button>
        </div>
      </form>
      {l && (
        <form action={deleteLocation} className="mt-2">
          <input type="hidden" name="id" value={l.id} />
          <button className="link text-xs text-red-600">Quitar sede</button>
        </form>
      )}
    </div>
  );
}
