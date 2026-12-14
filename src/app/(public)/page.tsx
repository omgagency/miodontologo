import Link from "next/link";
import { Suspense } from "react";
import { getActiveCities, getActiveSpecialties } from "@/lib/queries";
import { NearMeButton } from "@/components/NearMeButton";
import { SearchBox } from "@/components/SearchBox";
import { SpecialtyCard, TINTS } from "@/components/SpecialtyCard";

export default async function Home() {
  const [cities, specs] = await Promise.all([getActiveCities(), getActiveSpecialties()]);
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-sand-50 via-white to-brand-50">
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:py-16 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="badge border border-brand-200 bg-white px-3 py-1 text-brand-700">
              <span aria-hidden>♡</span> Salud oral cerca de ti
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.08] sm:text-6xl">
              Encuentra tu <span className="text-brand-600">odontólogo</span> y reserva tu cita en línea
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              Odontólogos y clínicas dentales verificados en {cities.map((c) => c.name).join(", ")} (Cundinamarca). Opiniones reales de pacientes y
              confirmación por WhatsApp.
            </p>
            <div className="mt-8 max-w-2xl text-slate-900">
              <SearchBox cities={cities} specialties={specs} />
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/urgencias" className="btn-urgent">
                Tengo una urgencia odontológica <span aria-hidden>→</span>
              </Link>
              <Suspense>
                <NearMeButton label="Odontólogos cerca de mí" target="/buscar" />
              </Suspense>
            </div>
          </div>
          <div className="relative mx-auto hidden w-full max-w-md lg:block">
            <div className="absolute inset-x-6 bottom-0 top-10 rounded-[3rem] bg-brand-100" aria-hidden />
            {/* Imagen temporal: reemplazar /public/hero-temporal.jpg por la foto definitiva */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hero-temporal.jpg" alt="" className="relative mx-auto h-[460px] w-auto rounded-[3rem] object-cover" />
            <div className="absolute -left-4 bottom-16 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-lg">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-white">✓</span>
              <span>
                <span className="block text-sm font-bold">Perfiles verificados</span>
                <span className="block text-xs text-slate-500">Registro profesional ReTHUS</span>
              </span>
            </div>
            <div className="absolute -right-2 top-16 rounded-2xl bg-white px-4 py-3 shadow-lg">
              <span className="block text-lg font-extrabold text-brand-800">24/7</span>
              <span className="block text-xs text-slate-500">Reservas en línea</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-2xl">Especialidades</h2>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {specs.map((s, i) => (
            <SpecialtyCard key={s.id} slug={s.slug} name={s.name} description={s.description} tint={TINTS[i % TINTS.length]} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6">
        <h2 className="text-xl font-semibold">Ciudades</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {cities.map((c) => (
            <div key={c.id} className="card p-4">
              <p className="font-semibold">
                {c.name}, {c.department}
              </p>
              <div className="mt-2 flex flex-wrap gap-2 text-sm">
                <Link className="link" href={`/odontologo/${c.slug}`}>
                  Odontólogos
                </Link>
                <span className="text-slate-300">·</span>
                <Link className="link text-urgent-600" href={`/urgencias/${c.slug}`}>
                  Urgencias
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["1. Busca", "Por especialidad, ciudad o cerca de ti. Compara opiniones verificadas y precios."],
            ["2. Reserva", "Elige el horario, el motivo de consulta y confirma con tu celular por WhatsApp."],
            ["3. Asiste", "Recibe recordatorio y, después de tu cita, deja tu opinión."],
          ].map(([t, d]) => (
            <div key={t} className="card p-5">
              <p className="text-lg font-bold text-brand-800">{t}</p>
              <p className="mt-1 text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
        <div className="card mt-8 flex flex-col items-start justify-between gap-4 border-0 bg-brand-800 p-8 text-white sm:flex-row sm:items-center">
          <div>
            <p className="text-2xl font-bold">¿Eres odontólogo o tienes una clínica?</p>
            <p className="text-sm text-brand-100">Recibe pacientes nuevos, administra tu agenda y envía recordatorios por WhatsApp.</p>
          </div>
          <Link href="/registro-odontologo" className="btn bg-white text-brand-900 hover:bg-brand-50">
            Registrar mi consultorio
          </Link>
        </div>
      </section>
    </>
  );
}
