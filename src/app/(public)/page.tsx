import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { Suspense } from "react";
import { getActiveCities, getActiveSpecialties } from "@/lib/queries";
import { NearMeButton } from "@/components/NearMeButton";
import { SearchBox } from "@/components/SearchBox";
import { LogoMark } from "@/components/Header";
import { SpecialtyCard, TINTS } from "@/components/SpecialtyCard";

export default async function Home() {
  const [cities, specs] = await Promise.all([
    getActiveCities(),
    getActiveSpecialties(),
  ]);
  return (
    <>
      <section className="relative overflow-hidden bg-white">
        {/* Foto del hero: /public/hero.webp (escritorio) y /public/hero-movil.webp (celular) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero.webp"
          alt=""
          className="absolute inset-y-0 right-0 hidden h-full w-[68%] object-cover object-[75%_center] lg:block"
        />
        <div
          className="absolute inset-y-0 left-0 hidden w-[75%] bg-gradient-to-r from-white from-45% via-white/80 to-transparent lg:block"
          aria-hidden
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-movil.webp"
          alt=""
          className="h-64 w-full object-cover object-[70%_30%] sm:h-80 lg:hidden"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div>
            <p className="badge border border-brand-200 bg-white px-3 py-1 text-brand-700">
              <span aria-hidden>♡</span> Salud oral cerca de ti
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.08] sm:text-6xl">
              Encuentra tu <span className="text-brand-600">odontólogo</span> y
              reserva tu cita en línea
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              Odontólogos y clínicas dentales verificados en{" "}
              {cities.map((c) => c.name).join(", ")} (Cundinamarca). Opiniones
              reales de pacientes y confirmación por WhatsApp.
            </p>
            <div className="mt-8 max-w-2xl text-slate-900">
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
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-2xl">Especialidades</h2>
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {specs.map((s, i) => (
            <SpecialtyCard
              key={s.id}
              slug={s.slug}
              name={s.name}
              description={s.description}
              tint={TINTS[i % TINTS.length]}
            />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <h2 className="text-2xl font-bold sm:text-3xl">Ciudades</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {cities.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-4 rounded-3xl border border-sand-200 bg-white p-4 shadow-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cityIcon(c.slug)}
                alt=""
                className="h-16 w-16 shrink-0 object-contain"
              />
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

      <section className="mx-auto max-w-6xl px-4 pb-10 pt-2">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [
              "paso-busca",
              "1. Busca",
              "Por especialidad, ciudad o cerca de ti. Compara opiniones verificadas y precios.",
            ],
            [
              "paso-reserva",
              "2. Reserva",
              "Elige el horario, el motivo de consulta y confirma con tu celular por WhatsApp.",
            ],
            [
              "paso-asiste",
              "3. Asiste",
              "Recibe recordatorio y, después de tu cita, deja tu opinión.",
            ],
          ].map(([icon, t, d]) => (
            <div
              key={t}
              className="flex items-center gap-4 rounded-3xl border border-sand-200 bg-white p-4 shadow-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/iconos/${icon}.png`}
                alt=""
                className="h-16 w-16 shrink-0 object-contain"
              />
              <div>
                <p className="text-lg font-bold text-slate-900">{t}</p>
                <p className="mt-1 text-sm text-slate-500">{d}</p>
              </div>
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
