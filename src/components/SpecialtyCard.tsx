import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { LogoMark } from "./Header";

export const TINTS = [
  "from-brand-50 to-white",
  "from-white to-brand-50/60",
  "from-sand-100 to-white",
];

/**
 * Imagen de la especialidad: si existe /public/especialidades/<slug>.(png|webp|jpg) se usa;
 * si no, se muestra el ícono de diente como marcador. Para cambiar una imagen basta con
 * copiar el archivo con el nombre del slug (ej. ortodoncista.png).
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
  return null;
}

export function SpecialtyCard({
  slug,
  name,
  description,
  tint,
}: {
  slug: string;
  name: string;
  description: string | null;
  tint: string;
}) {
  const img = specialtyImage(slug);
  return (
    <Link
      href={`/${slug}`}
      className={`group relative flex flex-col rounded-3xl border border-sand-200 bg-gradient-to-b ${tint} p-4 transition hover:-translate-y-1 hover:shadow-lg`}
    >
      <span
        className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-brand-300/60 text-white transition group-hover:bg-brand-600"
        aria-hidden
      >
        →
      </span>
      <div className="grid h-24 place-items-center">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" className="h-24 w-24 object-contain" />
        ) : (
          <LogoMark size={56} className="text-brand-500" />
        )}
      </div>
      <p className="mt-3 font-bold text-slate-900">{name}</p>
      <p className="mt-1 line-clamp-2 text-xs text-slate-500">{description}</p>
    </Link>
  );
}
