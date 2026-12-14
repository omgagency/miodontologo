import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { LogoMark } from "./Header";

/** Frase corta por especialidad para las tarjetas; si no hay, se usa la descripción de la base de datos. */
const SHORT: Record<string, string> = {
  odontologo: "Limpiezas, revisiones y cuidado preventivo",
  ortodoncista: "Sonrisas alineadas con brackets o alineadores",
  endodoncista: "Tratamientos de conducto sin dolor",
  implantologo: "Una solución duradera para dientes perdidos",
  odontopediatra: "Cuidado amable para los más pequeños",
  periodoncista: "Encías sanas y fuertes",
  "rehabilitador-oral": "Coronas y prótesis para volver a sonreír",
  "estetica-dental": "Sonríe con confianza",
  "cirujano-oral": "Cordales, extracciones y cirugía oral",
  "radiologo-oral": "Diagnóstico preciso por imagen",
  urgencias: "Atención cuando más la necesitas",
};

/**
 * Imagen de la especialidad: si existe /public/especialidades/<slug>.(png|webp|jpg) se usa;
 * si no, se muestra el ícono de diente como marcador.
 */
function specialtyImage(slug: string): string | null {
  for (const ext of ["png", "webp", "jpg"]) {
    if (
      fs.existsSync(
        path.join(process.cwd(), "public", "especialidades", `${slug}.${ext}`),
      )
    )
      return `/especialidades/${slug}.${ext}`;
  }
  if (slug === "urgencias") return "/iconos/urgencias.png";
  return null;
}

export function SpecialtyCard({
  slug,
  name,
  description,
  href,
  className = "",
}: {
  slug: string;
  name: string;
  description: string | null;
  href?: string;
  className?: string;
}) {
  const img = specialtyImage(slug);
  return (
    <Link
      href={href ?? `/${slug}`}
      className={`group flex flex-col items-center rounded-3xl border border-sand-200/70 bg-gradient-to-b from-sand-100 to-sand-50 px-4 pb-6 pt-6 text-center transition hover:-translate-y-1 hover:bg-white hover:shadow-lg ${className}`}
    >
      <span className="grid h-24 w-24 place-items-center rounded-full bg-brand-100/60 transition group-hover:bg-brand-100">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" className="icono h-14 w-14 object-contain" />
        ) : (
          <LogoMark size={44} className="text-brand-700" />
        )}
      </span>
      <p className="mt-4 text-lg font-bold leading-snug text-slate-900">
        {name}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-slate-500">
        {SHORT[slug] ?? description}
      </p>
    </Link>
  );
}
