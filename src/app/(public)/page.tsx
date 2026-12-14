import Link from "next/link";
import { Suspense } from "react";
import { getActiveCities, getActiveSpecialties } from "@/lib/queries";
import { NearMeButton } from "@/components/NearMeButton";
import { SearchBox } from "@/components/SearchBox";

export default async function Home() {
  const [cities, specs] = await Promise.all([getActiveCities(), getActiveSpecialties()]);
  return (
    <>
      <section className="relative overflow-hidden bg-sand-50">
        <div className="pointer-events-none absolute -right-24 -top-24 h-[28rem] w-[28rem] rounded-full bg-brand-100/70 blur-3xl" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:py-20">
          <h1 className="max-w-3xl text-4xl leading-tight sm:text-6xl">
            Encuentra tu odontólogo y reserva tu cita en línea
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-600">
            Odontólogos y clínicas dentales verificados en {cities.map((c) => c.name).join(", ")} (Cundinamarca). Opiniones reales de pacientes y
            confirmación por WhatsApp.
          </p>
          <div className="mt-8 max-w-3xl text-slate-900">
            <SearchBox cities={cities} specialties={specs} />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/urgencias" className="btn-urgent">
              Tengo una urgencia odontológica
            </Link>
            <Suspense>
              <NearMeButton label="Odontólogos cerca de mí" target="/buscar" />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-xl font-semibold">Especialidades</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {specs.map((s) => (
            <Link key={s.id} href={`/${s.slug}`} className="card p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
              <p className="font-serif text-lg text-brand-900">{s.name}</p>
              <p className="mt-1 line-clamp-2 text-xs text-slate-500">{s.description}</p>
            </Link>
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
              <p className="font-serif text-lg text-brand-800">{t}</p>
              <p className="mt-1 text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
        <div className="card mt-8 flex flex-col items-start justify-between gap-4 border-0 bg-brand-800 p-8 text-white sm:flex-row sm:items-center">
          <div>
            <p className="font-serif text-2xl">¿Eres odontólogo o tienes una clínica?</p>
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
