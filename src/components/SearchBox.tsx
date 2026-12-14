"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Opt = { slug: string; name: string; department?: string };

/** Buscador principal: arma URLs limpias para SEO (/ortodoncista/funza). */
export function SearchBox({ cities, specialties }: { cities: Opt[]; specialties: Opt[] }) {
  const router = useRouter();
  const [spec, setSpec] = useState(specialties[0]?.slug ?? "odontologo");
  const [city, setCity] = useState("");
  return (
    <form
      className="card flex flex-col gap-3 p-3 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(city ? `/${spec}/${city}` : `/${spec}`);
      }}
    >
      <label className="flex-1">
        <span className="sr-only">Especialidad</span>
        <select className="input h-11" value={spec} onChange={(e) => setSpec(e.target.value)}>
          {specialties.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex-1">
        <span className="sr-only">Ciudad</span>
        <select className="input h-11" value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">Todas las ciudades</option>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
              {c.department ? `, ${c.department}` : ""}
            </option>
          ))}
        </select>
      </label>
      <button className="btn-primary h-11 px-6">Buscar</button>
    </form>
  );
}
