import Link from "next/link";
import type { SearchResult } from "@/lib/queries";
import { cityLabel, displayName, formatCop, telLink, waLink } from "@/lib/format";
import { formatKm } from "@/lib/geo";
import { profilePath } from "@/lib/site";
import { formatDayShort, formatTime } from "@/lib/time";
import { Stars } from "./Stars";

export function Avatar({ name, photoUrl, size = 64 }: { name: string; photoUrl: string | null; size?: number }) {
  const initials = name
    .replace(/\(.*\)/, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  if (photoUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photoUrl} alt={name} width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  return (
    <div className="grid shrink-0 place-items-center rounded-full bg-brand-100 font-semibold text-brand-800" style={{ width: size, height: size, fontSize: size / 3 }}>
      {initials}
    </div>
  );
}

export function ProviderCard({ p, next, urgentMode = false }: { p: SearchResult; next?: Date; urgentMode?: boolean }) {
  const loc = p.locations[0];
  const name = displayName(p);
  const href = profilePath(p);
  return (
    <article className={`card flex flex-col gap-4 p-4 sm:flex-row ${p.featuredActive ? "ring-2 ring-brand-200" : ""}`}>
      <Link href={href}>
        <Avatar name={p.name} photoUrl={p.photoUrl} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={href} className="text-lg font-semibold text-slate-900 hover:text-brand-700">
            {name}
          </Link>
          {p.type === "clinic" && <span className="badge bg-sand-200 text-brand-800">Clínica</span>}
          {p.featuredActive && <span className="badge bg-brand-50 text-brand-700">Destacado</span>}
          {p.verifiedAt && <span className="badge bg-brand-50 text-brand-700">✔ Verificado</span>}
          {p.openNow && <span className="badge bg-red-50 text-red-700">● Atiende urgencias ahora</span>}
        </div>
        <p className="text-sm text-slate-600">{p.specialties.map((s) => s.name).join(" · ") || p.headline}</p>
        {p.clinic && (
          <p className="text-xs text-slate-500">
            En <Link className="link" href={`/clinica/${p.clinic.slug}`}>{p.clinic.name}</Link>
          </p>
        )}
        <div className="mt-1">
          <Stars value={p.ratingAvg} count={p.ratingCount} />
        </div>
        {loc && (
          <p className="mt-1 text-sm text-slate-600">
            📍 {loc.loc.address}
            {loc.loc.neighborhood ? `, ${loc.loc.neighborhood}` : ""} · {cityLabel(loc.city)}
            {p.distanceKm != null && <strong className="ml-1 text-slate-800">· a {formatKm(p.distanceKm)}</strong>}
            {p.locations.length > 1 && <span className="text-slate-500"> (+{p.locations.length - 1} sedes)</span>}
          </p>
        )}
        {p.fromPrice != null && <p className="text-sm text-slate-600">Consulta desde {formatCop(p.fromPrice)}</p>}
      </div>
      <div className="flex shrink-0 flex-col gap-2 sm:w-48">
        {urgentMode ? (
          <>
            {p.phone && (
              <a href={telLink(p.phone)} className="btn-urgent">
                📞 Llamar ahora
              </a>
            )}
            {p.whatsapp && (
              <a href={waLink(p.whatsapp, `Hola, necesito una urgencia odontológica. Los encontré en MiOdontólogo.`)} target="_blank" rel="noopener" className="btn-secondary">
                WhatsApp
              </a>
            )}
          </>
        ) : (
          <>
            {next ? (
              <p className="text-xs text-slate-600">
                Próxima cita: <strong className="text-slate-900">{formatDayShort(next)}, {formatTime(next)}</strong>
              </p>
            ) : (
              <p className="text-xs text-slate-500">Sin agenda en línea próximamente</p>
            )}
            <Link href={p.acceptsOnlineBooking ? `/reservar/${p.slug}` : href} className="btn-primary">
              {p.acceptsOnlineBooking ? "Reservar cita" : "Ver perfil"}
            </Link>
          </>
        )}
      </div>
    </article>
  );
}
