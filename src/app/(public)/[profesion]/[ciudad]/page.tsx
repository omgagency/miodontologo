import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getActiveCities, getActiveSpecialties, getCityBySlug, getSpecialtyBySlug } from "@/lib/queries";
import { Listing } from "@/components/Listing";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { cityLabel } from "@/lib/format";

async function load(profesion: string, ciudad: string) {
  const [spec, city] = await Promise.all([getSpecialtyBySlug(profesion), getCityBySlug(ciudad)]);
  if (!spec || !city) notFound();
  return { spec, city };
}

export async function generateMetadata({ params }: PageProps<"/[profesion]/[ciudad]">): Promise<Metadata> {
  const { profesion, ciudad } = await params;
  const { spec, city } = await load(profesion, ciudad);
  const title = `${spec.professionalPlural} en ${cityLabel(city)}: opiniones y citas en línea`;
  return {
    title,
    description: `Encuentra ${spec.professionalPlural.toLowerCase()} en ${cityLabel(city)}. Compara opiniones verificadas y precios, y reserva tu cita en línea con confirmación por WhatsApp.`,
    alternates: { canonical: `/${spec.slug}/${city.slug}` },
  };
}

export default async function Page({ params, searchParams }: PageProps<"/[profesion]/[ciudad]">) {
  const { profesion, ciudad } = await params;
  const sp = await searchParams;
  const { spec, city } = await load(profesion, ciudad);
  const [specs, cities] = await Promise.all([getActiveSpecialties(), getActiveCities()]);
  const isGeneral = spec.slug === "odontologo";
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Breadcrumbs
        items={[
          { name: "Inicio", href: "/" },
          { name: spec.professionalPlural, href: `/${spec.slug}` },
          { name: city.name, href: `/${spec.slug}/${city.slug}` },
        ]}
      />
      <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
        {spec.professionalPlural} en {cityLabel(city)}
      </h1>
      <p className="mt-1 text-slate-600">
        {spec.description} Reserva en línea y confirma con tu celular.{" "}
        <Link href={`/urgencias/${city.slug}`} className="link text-urgent-600">
          ¿Es una urgencia?
        </Link>
      </p>
      <div className="mt-6">
        <Listing
          filters={{ cityId: city.id, specialtyId: spec.id, includeAllForGeneral: isGeneral }}
          sp={sp}
          city={city}
          basePath={`/${spec.slug}/${city.slug}`}
        />
      </div>
      <section className="mt-10 grid gap-6 text-sm sm:grid-cols-2">
        <div>
          <h2 className="font-semibold">Otras especialidades en {city.name}</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {specs
              .filter((s) => s.id !== spec.id)
              .map((s) => (
                <li key={s.id}>
                  <Link className="badge bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-brand-300" href={`/${s.slug}/${city.slug}`}>
                    {s.professionalPlural}
                  </Link>
                </li>
              ))}
          </ul>
        </div>
        <div>
          <h2 className="font-semibold">{spec.professionalPlural} en otras ciudades</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {cities
              .filter((c) => c.id !== city.id)
              .map((c) => (
                <li key={c.id}>
                  <Link className="badge bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-brand-300" href={`/${spec.slug}/${c.slug}`}>
                    {c.name}
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
