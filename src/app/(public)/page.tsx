import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { Suspense } from "react";
import { getActiveCities, getActiveSpecialties } from "@/lib/queries";
import { NearMeButton } from "@/components/NearMeButton";
import { SearchBox } from "@/components/SearchBox";
import { LogoMark } from "@/components/Header";
import { SpecialtyCard } from "@/components/SpecialtyCard";

const PASOS: [string, string, string, string, string][] = [
  [
    "paso-busca",
    "1. Busca",
    "Por especialidad, ciudad o cerca de ti. Compara opiniones verificadas y precios.",
    "Buscar odontólogo",
    "/buscar",
  ],
  [
    "paso-reserva",
    "2. Reserva",
    "Elige el horario, el motivo de consulta y confirma con tu celular por WhatsApp.",
    "Ver especialidades",
    "/especialidades",
  ],
  [
    "paso-asiste",
    "3. Asiste",
    "Recibe recordatorio y, después de tu cita, deja tu opinión.",
    "Mis citas",
    "/mis-citas",
  ],
];

const TRUST: [string, string][] = [
  [
    "Perfiles verificados",
    "M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Zm-3.5 9 2.5 2.5 4.5-5",
  ],
  [
    "Reserva en línea 24/7",
    "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11ZM4 9.5h16M8.5 2.5v3M15.5 2.5v3M9 14.5l2 2 4-4",
  ],
  [
    "Confirmación por WhatsApp",
    "M4 20l1.3-3.9A8 8 0 1 1 8 19l-4 1Zm5-11.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 1c-1.2-.5-2.5-1.8-3-3l1-1-1-2L9 8.5Z",
  ],
  [
    "Opiniones reales",
    "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z",
  ],
];

export default async function Home() {
  const [cities, specs] = await Promise.all([
    getActiveCities(),
    getActiveSpecialties(),
  ]);
  return (
    <>
      <section className="relative overflow-hidden bg-white">
        {/* Foto del hero a todo el ancho: /public/hero.webp (escritorio) y /public/hero-movil.webp (celular) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero.webp"
          alt=""
          className="absolute inset-0 hidden h-full w-full object-cover object-[85%_20%] lg:block"
        />
        <div
          className="absolute inset-0 hidden bg-gradient-to-r from-white/95 from-30% via-white/70 via-50% to-transparent to-75% lg:block"
          aria-hidden
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-movil.webp"
          alt=""
          className="h-64 w-full object-cover object-[70%_30%] sm:h-80 lg:hidden"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:py-14 lg:py-16">
          <div className="max-w-xl">
            <p className="badge border border-brand-200 bg-white/80 px-3 py-1 text-brand-700">
              <span aria-hidden>♡</span> Salud oral cerca de ti
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-[3.5rem]">
              Encuentra tu <span className="text-brand-600">odontólogo</span> y
              reserva tu cita en línea
            </h1>
            <p className="mt-4 max-w-lg text-lg text-slate-600">
              Odontólogos y clínicas dentales verificados en{" "}
              {cities.map((c) => c.name).join(", ")} (Cundinamarca). Opiniones
              reales de pacientes y confirmación por WhatsApp.
            </p>
            <div className="mt-6 text-slate-900">
              <SearchBox cities={cities} specialties={specs} />
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/urgencias" className="btn-urgent">
                Tengo una urgencia odontológica <span aria-hidden>→</span>
              </Link>
              <Suspense>
                <NearMeButton
                  label="Odontólogos cerca de mí"
                  target="/buscar"
                />
              </Suspense>
            </div>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-3 rounded-2xl border border-white/70 bg-white/75 p-4 text-sm font-medium text-slate-700 shadow-lg shadow-brand-900/5 backdrop-blur-md lg:flex lg:w-fit lg:gap-0 lg:divide-x lg:divide-slate-200 lg:px-2">
            {TRUST.map(([label, d]) => (
              <li key={label} className="flex items-center gap-2 lg:px-5">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0 text-brand-600"
                  aria-hidden
                >
                  <path d={d} />
                </svg>
                {label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">Especialidades</h2>
            <p className="mt-1 text-lg text-slate-500">
              Cuidado profesional para cada sonrisa.
            </p>
          </div>
          <Link href="/especialidades" className="btn-secondary">
            Ver todas las especialidades <span aria-hidden>→</span>
          </Link>
        </div>
        <div className="-mx-4 mt-6 flex snap-x gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0">
          {featured(specs).map((s) => (
            <SpecialtyCard
              key={s.id}
              slug={s.slug}
              name={s.name}
              description={s.description}
              className="w-44 shrink-0 snap-start lg:w-auto"
            />
          ))}
          <SpecialtyCard
            slug="urgencias"
            name="Urgencias"
            description={null}
            href="/urgencias"
            className="w-44 shrink-0 snap-start lg:w-auto"
          />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <h2 className="text-3xl font-bold sm:text-4xl">Ciudades</h2>
        <p className="mt-1 text-lg text-slate-500">
          Odontólogos y urgencias en tu municipio.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {cities.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-4 rounded-3xl border border-sand-200 bg-white p-4 shadow-sm"
            >
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-brand-100/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cityIcon(c.slug)}
                  alt=""
                  className="icono h-11 w-11 object-contain"
                />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-bold text-slate-900">
                  {c.name}, {c.department}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Link
                    className="pill bg-brand-50 text-brand-800 hover:bg-brand-100"
                    href={`/odontologo/${c.slug}`}
                  >
                    <LogoMark size={16} className="text-brand-700" />{" "}
                    Odontólogos
                  </Link>
                  <Link
                    className="pill bg-red-50 text-urgent-600 hover:bg-red-100"
                    href={`/urgencias/${c.slug}`}
                  >
                    <BellIcon /> Urgencias
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-3xl font-bold sm:text-4xl">Cómo funciona</h2>
        <p className="mt-1 text-lg text-slate-500">
          Reserva tu cita en tres pasos, sin llamadas ni filas.
        </p>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {PASOS.map(([icon, t, d, cta, href]) => (
            <div
              key={t}
              className="flex flex-col items-center rounded-3xl border border-sand-200 bg-white px-6 py-8 text-center shadow-sm"
            >
              <span className="grid h-20 w-20 place-items-center rounded-full bg-brand-100/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/iconos/${icon}.png`}
                  alt=""
                  className="icono h-12 w-12 object-contain"
                />
              </span>
              <p className="mt-5 text-xl font-bold text-slate-900">{t}</p>
              <p className="mt-2 max-w-xs flex-1 text-sm leading-relaxed text-slate-500">
                {d}
              </p>
              <Link href={href} className="btn-primary mt-6">
                {cta} <span aria-hidden>→</span>
              </Link>
            </div>
          ))}
        </div>
        <div className="relative mt-10 overflow-hidden rounded-3xl bg-brand-800 p-6 text-white sm:p-8">
          <div
            className="absolute -bottom-16 -left-10 h-40 w-56 rounded-full bg-brand-700/70 blur-sm"
            aria-hidden
          />
          <div
            className="absolute -bottom-20 right-24 h-48 w-80 rounded-full bg-brand-700/60"
            aria-hidden
          />
          <div
            className="absolute -right-10 -top-16 h-40 w-48 rounded-full bg-brand-700/50"
            aria-hidden
          />
          <div className="relative flex flex-col items-start gap-5 md:flex-row md:items-center">
            <div className="flex items-center gap-6">
              <span className="relative hidden sm:block">
                <LogoMark size={72} className="text-white" />
                <span className="absolute -right-3 -top-2 text-lg" aria-hidden>
                  ✦
                </span>
              </span>
              <span
                className="hidden h-16 w-px bg-white/40 sm:block"
                aria-hidden
              />
            </div>
            <div className="flex-1">
              <p className="text-2xl font-bold sm:text-3xl">
                ¿Eres odontólogo o tienes una clínica?
              </p>
              <p className="mt-1 text-brand-100">
                Recibe pacientes nuevos, administra tu agenda y envía
                recordatorios por WhatsApp.
              </p>
            </div>
            <Link href="/registro-odontologo" className="btn-light">
              Registrar mi consultorio <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

/** Ícono por ciudad en /public/ciudades/<slug>.png; si no existe, se usa el genérico. */
function cityIcon(slug: string) {
  return fs.existsSync(
    path.join(process.cwd(), "public", "ciudades", `${slug}.png`),
  )
    ? `/ciudades/${slug}.png`
    : "/ciudades/_default.png";
}

function BellIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16ZM10 21h4" />
    </svg>
  );
}

/** Especialidades que se muestran en el inicio (el resto en /especialidades). */
const DESTACADAS = [
  "odontologo",
  "ortodoncista",
  "implantologo",
  "estetica-dental",
  "odontopediatra",
];
function featured<T extends { slug: string }>(specs: T[]) {
  const picked = DESTACADAS.map((slug) =>
    specs.find((s) => s.slug === slug),
  ).filter((s): s is T => !!s);
  return picked.length === DESTACADAS.length ? picked : specs.slice(0, 5);
}
