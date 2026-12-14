import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getAvailableSlots, getProviderProfile } from "@/lib/queries";
import { cityLabel, displayName, formatCop, telLink, waLink } from "@/lib/format";
import { profilePath, siteUrl } from "@/lib/site";
import { WEEKDAYS, formatDayShort, todayBogota } from "@/lib/time";
import { Avatar } from "./ProviderCard";
import { Stars } from "./Stars";
import { LazyMap } from "./Map";
import { Breadcrumbs } from "./Breadcrumbs";

export async function profileMetadata(slug: string): Promise<Metadata> {
  const data = await getProviderProfile(slug);
  if (!data) return {};
  const p = data.provider;
  const city = data.locations[0]?.city;
  const specs = data.specialties.map((s) => s.professional).join(", ");
  return {
    title: `${displayName(p)}${specs ? ` · ${specs}` : ""}${city ? ` en ${cityLabel(city)}` : ""}`,
    description: `${p.headline ?? ""} Reserva cita en línea con ${displayName(p)}. ${p.ratingCount ? `${p.ratingAvg.toFixed(1)}/5 en ${p.ratingCount} opiniones verificadas.` : ""}`.trim(),
    alternates: { canonical: profilePath(p) },
    openGraph: p.photoUrl ? { images: [p.photoUrl] } : undefined,
  };
}

export async function ProfileView({ slug, expectedType }: { slug: string; expectedType: "dentist" | "clinic" }) {
  const data = await getProviderProfile(slug);
  if (!data) notFound();
  const p = data.provider;
  if (p.type !== expectedType) redirect(profilePath(p));
  const name = displayName(p);
  const mainLoc = data.locations[0];

  const minDuration = Math.min(...data.services.filter((s) => s.bookable).map((s) => s.durationMin), 30);
  const slots = p.acceptsOnlineBooking ? await getAvailableSlots(p.id, minDuration, todayBogota(), 7) : [];
  const byDay = new Map<string, typeof slots>();
  for (const s of slots) byDay.set(s.day, [...(byDay.get(s.day) ?? []), s]);
  const days = [...byDay.entries()].slice(0, 5);

  const ld = {
    "@context": "https://schema.org",
    "@type": "Dentist",
    name,
    url: `${siteUrl()}${profilePath(p)}`,
    image: p.photoUrl ?? undefined,
    telephone: p.phone ?? undefined,
    medicalSpecialty: "Dentistry",
    address: data.locations.map((l) => ({
      "@type": "PostalAddress",
      streetAddress: l.loc.address,
      addressLocality: l.city.name,
      addressRegion: l.city.department,
      addressCountry: "CO",
    })),
    geo: mainLoc?.loc.lat ? { "@type": "GeoCoordinates", latitude: mainLoc.loc.lat, longitude: mainLoc.loc.lng } : undefined,
    aggregateRating: p.ratingCount > 0 ? { "@type": "AggregateRating", ratingValue: p.ratingAvg.toFixed(1), reviewCount: p.ratingCount } : undefined,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {mainLoc && data.specialties[0] && (
        <Breadcrumbs
          items={[
            { name: "Inicio", href: "/" },
            { name: `${data.specialties[0].professionalPlural} en ${mainLoc.city.name}`, href: `/${data.specialties[0].slug}/${mainLoc.city.slug}` },
            { name, href: profilePath(p) },
          ]}
        />
      )}
      {p.isDemo && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Perfil de demostración: los datos son ficticios.</p>
      )}

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card flex flex-col gap-4 p-5 sm:flex-row">
            <Avatar name={p.name} photoUrl={p.photoUrl} size={96} />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold">{name}</h1>
                {p.verifiedAt && <span className="badge bg-brand-50 text-brand-700">✔ Registro profesional verificado</span>}
              </div>
              {p.headline && <p className="text-slate-600">{p.headline}</p>}
              <p className="mt-1 text-sm text-slate-700">
                {data.specialties.map((s, i) => (
                  <span key={s.id}>
                    {i > 0 && " · "}
                    {mainLoc ? (
                      <Link className="link" href={`/${s.slug}/${mainLoc.city.slug}`}>
                        {s.name}
                      </Link>
                    ) : (
                      s.name
                    )}
                  </span>
                ))}
              </p>
              {data.clinic && (
                <p className="text-sm text-slate-600">
                  Atiende en{" "}
                  <Link className="link" href={`/clinica/${data.clinic.slug}`}>
                    {data.clinic.name}
                  </Link>
                </p>
              )}
              <div className="mt-2">
                <Stars value={p.ratingAvg} count={p.ratingCount} size="md" />
              </div>
            </div>
          </section>

          {data.urgenciasActive && (
            <section className={`card p-5 ${data.openNow ? "border-red-200 bg-red-50" : ""}`}>
              <h2 className="font-semibold">{data.openNow ? "🚨 Atiende urgencias ahora" : "Atiende urgencias"}</h2>
              <p className="mt-1 text-sm text-slate-600">
                Horario de urgencias:{" "}
                {data.urgencySchedule.length === 0
                  ? "consultar"
                  : data.urgencySchedule.length === 7 && data.urgencySchedule.every((u) => u.startTime === "00:00" && u.endTime === "24:00")
                    ? "24 horas, todos los días"
                    : data.urgencySchedule
                        .sort((a, b) => a.weekday - b.weekday)
                        .map((u) => `${WEEKDAYS[u.weekday]} ${u.startTime}–${u.endTime}`)
                        .join(" · ")}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {p.phone && (
                  <a className="btn-urgent" href={telLink(p.phone)}>
                    📞 Llamar
                  </a>
                )}
                {p.whatsapp && (
                  <a className="btn-secondary" target="_blank" rel="noopener" href={waLink(p.whatsapp, "Hola, necesito una urgencia odontológica. Los encontré en MiOdontólogo.")}>
                    WhatsApp
                  </a>
                )}
              </div>
            </section>
          )}

          {p.bio && (
            <section className="card p-5">
              <h2 className="font-semibold">Sobre {p.type === "clinic" ? "la clínica" : name}</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{p.bio}</p>
            </section>
          )}

          {data.members.length > 0 && (
            <section className="card p-5">
              <h2 className="font-semibold">Especialistas de la clínica</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {data.members.map((m) => (
                  <li key={m.id}>
                    <Link href={profilePath(m)} className="flex items-center gap-3 rounded-lg p-2 hover:bg-slate-50">
                      <Avatar name={m.name} photoUrl={m.photoUrl} size={44} />
                      <span>
                        <span className="block font-medium">{displayName(m)}</span>
                        <span className="block text-xs text-slate-500">{m.headline}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card p-5">
            <h2 className="font-semibold">Servicios y precios</h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {data.services.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium">{s.name}</p>
                    <p className="text-xs text-slate-500">
                      {s.durationMin} min{s.description ? ` · ${s.description}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold">{formatCop(s.priceCop)}</span>
                    {p.acceptsOnlineBooking && s.bookable && (
                      <Link className="btn-secondary btn-sm" href={`/reservar/${p.slug}?servicio=${s.id}`}>
                        Reservar
                      </Link>
                    )}
                  </div>
                </li>
              ))}
              {data.services.length === 0 && <li className="py-3 text-sm text-slate-500">Sin servicios publicados.</li>}
            </ul>
          </section>

          <section className="card p-5">
            <h2 className="font-semibold">Opiniones verificadas</h2>
            <p className="text-xs text-slate-500">Solo pueden opinar pacientes que asistieron a una cita reservada en MiOdontólogo.</p>
            <ul className="mt-3 space-y-4">
              {data.reviews.map((r) => (
                <li key={r.id} className="border-b border-slate-100 pb-4 last:border-0">
                  <div className="flex items-center gap-2">
                    <Stars value={r.rating} />
                    <span className="text-xs text-slate-500">{formatDayShort(r.createdAt)}</span>
                    <span className="badge bg-emerald-50 text-emerald-700">Cita verificada</span>
                  </div>
                  {r.comment && <p className="mt-1 text-sm text-slate-700">{r.comment}</p>}
                  {r.reply && (
                    <div className="mt-2 rounded-lg bg-slate-50 p-3 text-sm">
                      <p className="text-xs font-semibold text-slate-600">Respuesta de {name}</p>
                      <p className="text-slate-700">{r.reply}</p>
                    </div>
                  )}
                </li>
              ))}
              {data.reviews.length === 0 && <li className="text-sm text-slate-500">Aún no hay opiniones.</li>}
            </ul>
          </section>
        </div>

        <aside className="space-y-6">
          {p.acceptsOnlineBooking && (
            <section className="card p-5 lg:sticky lg:top-20">
              <h2 className="font-semibold">Reserva tu cita</h2>
              {days.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">No hay horarios disponibles en los próximos días.</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {days.map(([day, list]) => (
                    <div key={day}>
                      <p className="text-xs font-semibold uppercase text-slate-500">{formatDayShort(day)}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {list.slice(0, 6).map((s) => (
                          <Link key={s.time} href={`/reservar/${p.slug}?inicio=${encodeURIComponent(s.startsAt.toISOString())}`} className="rounded-md bg-brand-50 px-2 py-1 text-sm font-medium text-brand-800 hover:bg-brand-100">
                            {s.time}
                          </Link>
                        ))}
                        {list.length > 6 && (
                          <Link href={`/reservar/${p.slug}?dia=${day}`} className="rounded-md px-2 py-1 text-sm text-brand-700 hover:underline">
                            +{list.length - 6}
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Link href={`/reservar/${p.slug}`} className="btn-primary mt-4 w-full">
                Ver toda la agenda
              </Link>
            </section>
          )}

          <section className="card p-5">
            <h2 className="font-semibold">{data.locations.length > 1 ? "Sedes" : "Dirección"}</h2>
            <ul className="mt-2 space-y-2 text-sm">
              {data.locations.map(({ loc, city }) => (
                <li key={loc.id}>
                  <p className="font-medium">{loc.name}</p>
                  <p className="text-slate-600">
                    {loc.address}
                    {loc.neighborhood ? `, ${loc.neighborhood}` : ""} · {cityLabel(city)}
                  </p>
                </li>
              ))}
            </ul>
            {mainLoc?.loc.lat != null && (
              <div className="mt-3">
                <LazyMap
                  className="h-56 w-full"
                  center={[mainLoc.loc.lat, mainLoc.loc.lng!]}
                  zoom={15}
                  points={data.locations.filter((l) => l.loc.lat != null).map((l) => ({ id: l.loc.id, lat: l.loc.lat!, lng: l.loc.lng!, title: l.loc.name, subtitle: l.loc.address }))}
                />
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
