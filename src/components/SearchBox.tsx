"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Select } from "@/components/ui/Select";

type Opt = { slug: string; name: string; department?: string };

/** Buscador principal en tarjeta: arma URLs limpias para SEO (/ortodoncista/funza). */
export function SearchBox({
  cities,
  specialties,
}: {
  cities: Opt[];
  specialties: Opt[];
}) {
  const router = useRouter();
  const [spec, setSpec] = useState(specialties[0]?.slug ?? "odontologo");
  const [city, setCity] = useState("");
  return (
    <form
      className="rounded-3xl border border-white/70 bg-white/75 p-6 shadow-xl shadow-brand-900/10 backdrop-blur-md"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(city ? `/${spec}/${city}` : `/${spec}`);
      }}
    >
      <div className="flex items-start gap-3">
        <span
          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"
          aria-hidden
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4.5" width="18" height="16" rx="3" />
            <path d="M8 2.5v4M16 2.5v4M3 9.5h18M8.5 14l2 2 4-4" />
          </svg>
        </span>
        <div>
          <p className="text-xl font-bold leading-tight text-slate-900">
            Reserva tu cita
          </p>
          <p className="text-sm text-slate-500">
            Elige la especialidad y la ciudad.
          </p>
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <label className="block flex-1">
          <span className="sr-only">Especialidad</span>
          <Select
            className="input h-12 bg-white"
            value={spec}
            onChange={(e) => setSpec(e.target.value)}
          >
            {specialties.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </Select>
        </label>
        <label className="block flex-1">
          <span className="sr-only">Ciudad</span>
          <Select
            className="input h-12 bg-white"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          >
            <option value="">Todas las ciudades</option>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
                {c.department ? `, ${c.department}` : ""}
              </option>
            ))}
          </Select>
        </label>
        <button className="btn-primary h-12 w-full sm:w-auto sm:px-6">
          Buscar <span aria-hidden>→</span>
        </button>
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
        Confirmación segura por WhatsApp
      </p>
    </form>
  );
}
