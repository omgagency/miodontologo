import Link from "next/link";
import { getActiveCities, getActiveSpecialties } from "@/lib/queries";
import { SITE_NAME } from "@/lib/site";

export async function Footer() {
  const [cities, specs] = await Promise.all([getActiveCities(), getActiveSpecialties()]);
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-3">
        <div>
          <p className="font-semibold text-slate-900">Odontólogos por ciudad</p>
          <ul className="mt-2 space-y-1">
            {cities.map((c) => (
              <li key={c.id}>
                <Link className="link text-slate-600" href={`/odontologo/${c.slug}`}>
                  Odontólogos en {c.name}, {c.department}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-semibold text-slate-900">Urgencias odontológicas</p>
          <ul className="mt-2 space-y-1">
            {cities.map((c) => (
              <li key={c.id}>
                <Link className="link text-slate-600" href={`/urgencias/${c.slug}`}>
                  Urgencias en {c.name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 font-semibold text-slate-900">Especialidades</p>
          <ul className="mt-2 space-y-1">
            {specs.slice(1).map((s) => (
              <li key={s.id}>
                <Link className="link text-slate-600" href={`/${s.slug}`}>
                  {s.professionalPlural}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-semibold text-slate-900">{SITE_NAME}</p>
          <ul className="mt-2 space-y-1">
            <li><Link className="link text-slate-600" href="/registro-odontologo">Registra tu consultorio</Link></li>
            <li><Link className="link text-slate-600" href="/mis-citas">Mis citas</Link></li>
            <li><Link className="link text-slate-600" href="/privacidad">Política de tratamiento de datos</Link></li>
            <li><Link className="link text-slate-600" href="/terminos">Términos y condiciones</Link></li>
            <li><Link className="link text-slate-600" href="/ingresar">Acceso odontólogos</Link></li>
          </ul>
          <p className="mt-4 text-xs text-slate-500">
            {SITE_NAME} no presta servicios de salud. La atención es responsabilidad de cada profesional.
          </p>
        </div>
      </div>
    </footer>
  );
}
