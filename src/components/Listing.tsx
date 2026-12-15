import Link from "next/link";
import { Suspense } from "react";
import type { cities as citiesT } from "@/db/schema";
import { searchProviders, nextSlots, type SearchFilters } from "@/lib/queries";
import { addDays, bogotaToDate, todayBogota } from "@/lib/time";
import { profilePath } from "@/lib/site";
import { displayName } from "@/lib/format";
import { ProviderCard } from "./ProviderCard";
import { LazyMap } from "./Map";
import { NearMeButton } from "./NearMeButton";
import { Select } from "@/components/ui/Select";

type City = typeof citiesT.$inferSelect;
export type RawSearch = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseFilters(sp: RawSearch) {
  const lat = Number(one(sp.lat));
  const lng = Number(one(sp.lng));
  const hasGeo =
    Number.isFinite(lat) && Number.isFinite(lng) && one(sp.lat) != null;
  const orden = one(sp.orden);
  return {
    lat: hasGeo ? lat : undefined,
    lng: hasGeo ? lng : undefined,
    minRating: Number(one(sp.calificacion)) || undefined,
    sort: (["relevancia", "distancia", "calificacion"].includes(orden ?? "")
      ? orden
      : undefined) as SearchFilters["sort"],
    type: (["dentist", "clinic"].includes(one(sp.tipo) ?? "")
      ? one(sp.tipo)
      : undefined) as SearchFilters["type"],
    disponible: one(sp.disponible) as "hoy" | "3dias" | "semana" | undefined,
    openNow: one(sp.ahora) === "1",
  };
}

export async function Listing({
  filters,
  sp,
  city,
  urgent = false,
  basePath,
}: {
  filters: SearchFilters;
  sp: RawSearch;
  city?: City | null;
  urgent?: boolean;
  basePath: string;
}) {
  const f = parseFilters(sp);
  let results = await searchProviders({
    ...filters,
    lat: f.lat,
    lng: f.lng,
    minRating: f.minRating,
    sort: f.sort ?? (urgent && f.lat != null ? "distancia" : undefined),
    type: f.type,
    openNow: urgent ? f.openNow || undefined : undefined,
    urgenciasOnly: urgent,
  });

  // En urgencias, primero quienes atienden ahora
  if (urgent)
    results = [...results].sort(
      (a, b) => Number(b.openNow) - Number(a.openNow),
    );

  const next = urgent
    ? new Map<number, Date>()
    : await nextSlots(results.map((r) => r.id));
  if (!urgent && f.disponible) {
    const limit = bogotaToDate(
      addDays(
        todayBogota(),
        f.disponible === "hoy" ? 1 : f.disponible === "3dias" ? 3 : 7,
      ),
      "00:00",
    );
    results = results.filter((r) => {
      const n = next.get(r.id);
      return n && n < limit;
    });
  }

  const points = results.flatMap((r) =>
    r.locations
      .filter((l) => l.loc.lat != null && l.loc.lng != null)
      .map((l) => ({
        id: `${r.id}-${l.loc.id}`,
        lat: l.loc.lat!,
        lng: l.loc.lng!,
        title: displayName(r),
        href: profilePath(r),
        subtitle: l.loc.address,
        urgent: r.openNow,
      })),
  );
  const center: [number, number] =
    f.lat != null
      ? [f.lat, f.lng!]
      : city
        ? [city.lat, city.lng]
        : points[0]
          ? [points[0].lat, points[0].lng]
          : [4.7163, -74.2116];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="order-2 space-y-4 lg:order-1">
        <form
          method="get"
          action={basePath}
          className="card flex flex-wrap items-end gap-3 p-3 text-sm"
        >
          {f.lat != null && (
            <>
              <input type="hidden" name="lat" value={f.lat} />
              <input type="hidden" name="lng" value={f.lng} />
            </>
          )}
          <label className="flex flex-col">
            <span className="label">Ordenar por</span>
            <Select name="orden" defaultValue={f.sort ?? ""} className="input">
              <option value="">Relevancia</option>
              <option value="distancia">Distancia</option>
              <option value="calificacion">Calificación</option>
            </Select>
          </label>
          <label className="flex flex-col">
            <span className="label">Calificación</span>
            <Select
              name="calificacion"
              defaultValue={String(f.minRating ?? "")}
              className="input"
            >
              <option value="">Cualquiera</option>
              <option value="4">4+ estrellas</option>
              <option value="4.5">4.5+ estrellas</option>
            </Select>
          </label>
          <label className="flex flex-col">
            <span className="label">Tipo</span>
            <Select name="tipo" defaultValue={f.type ?? ""} className="input">
              <option value="">Todos</option>
              <option value="dentist">Odontólogos</option>
              <option value="clinic">Clínicas</option>
            </Select>
          </label>
          {urgent ? (
            <label className="flex items-center gap-2 py-2">
              <input
                type="checkbox"
                name="ahora"
                value="1"
                defaultChecked={f.openNow}
              />{" "}
              Solo atienden ahora
            </label>
          ) : (
            <label className="flex flex-col">
              <span className="label">Disponibilidad</span>
              <Select
                name="disponible"
                defaultValue={f.disponible ?? ""}
                className="input"
              >
                <option value="">Cualquier fecha</option>
                <option value="hoy">Hoy</option>
                <option value="3dias">Próximos 3 días</option>
                <option value="semana">Esta semana</option>
              </Select>
            </label>
          )}
          <button className="btn-primary">Filtrar</button>
          <Suspense>
            <NearMeButton />
          </Suspense>
        </form>

        <p className="text-sm text-slate-600">
          {results.length === 0
            ? "No encontramos resultados con estos filtros."
            : `${results.length} resultado${results.length === 1 ? "" : "s"}`}
          {f.lat != null && " · ordenados por cercanía a tu ubicación"}
        </p>
        {results.length === 0 && (
          <div className="card p-6 text-sm text-slate-600">
            Prueba quitar filtros o{" "}
            <Link className="link" href={urgent ? "/urgencias" : "/buscar"}>
              buscar en todas las ciudades
            </Link>
            .
          </div>
        )}
        {results.map((p) => (
          <ProviderCard
            key={p.id}
            p={p}
            next={next.get(p.id)}
            urgentMode={urgent}
          />
        ))}
      </div>
      <aside className="order-1 lg:order-2">
        <div className="lg:sticky lg:top-20">
          <LazyMap
            points={points}
            center={center}
            user={f.lat != null ? [f.lat, f.lng!] : null}
            zoom={f.lat != null ? 13 : 14}
            className="h-64 w-full lg:h-[520px]"
          />
        </div>
      </aside>
    </div>
  );
}
