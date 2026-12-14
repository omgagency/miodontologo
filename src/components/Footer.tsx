import Link from "next/link";
import { getActiveCities, getActiveSpecialties } from "@/lib/queries";
import { SITE_NAME } from "@/lib/site";

export async function Footer() {
  const [cities, specs] = await Promise.all([getActiveCities(), getActiveSpecialties()]);
  return (
    <footer className="mt-16 bg-brand-800 text-brand-100">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-3">
        <div>
          <p className="font-serif text-lg text-white">Odontólogos por ciudad</p>
          <ul className="mt-2 space-y-1">
            {cities.map((c) => (
              <li key={c.id}>
                <Link className="link text-brand-100" href={`/odontologo/${c.slug}`}>
                  Odontólogos en {c.name}, {c.department}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-serif text-lg text-white">Urgencias odontológicas</p>
          <ul className="mt-2 space-y-1">
            {cities.map((c) => (
              <li key={c.id}>
                <Link className="link text-brand-100" href={`/urgencias/${c.slug}`}>
                  Urgencias en {c.name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 font-semibold text-white">Especialidades</p>
          <ul className="mt-2 space-y-1">
            {specs.slice(1).map((s) => (
              <li key={s.id}>
                <Link className="link text-brand-100" href={`/${s.slug}`}>
                  {s.professionalPlural}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-serif text-lg text-white">{SITE_NAME}</p>
          <ul className="mt-2 space-y-1">
            <li><Link className="link text-brand-100" href="/registro-odontologo">Registra tu consultorio</Link></li>
            <li><Link className="link text-brand-100" href="/mis-citas">Mis citas</Link></li>
            <li><Link className="link text-brand-100" href="/privacidad">Política de tratamiento de datos</Link></li>
            <li><Link className="link text-brand-100" href="/terminos">Términos y condiciones</Link></li>
            <li><Link className="link text-brand-100" href="/ingresar">Acceso odontólogos</Link></li>
          </ul>
          <p className="mt-4 text-xs text-brand-300">
            {SITE_NAME} no presta servicios de salud. La atención es responsabilidad de cada profesional.
          </p>
        </div>
      </div>
    </footer>
  );
}
