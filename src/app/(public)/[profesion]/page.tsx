import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getActiveCities, getSpecialtyBySlug } from "@/lib/queries";
import { Listing } from "@/components/Listing";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export async function generateMetadata({ params }: PageProps<"/[profesion]">): Promise<Metadata> {
  const spec = await getSpecialtyBySlug((await params).profesion);
  if (!spec) notFound();
  return {
    title: `${spec.professionalPlural} en Cundinamarca: opiniones y citas en línea`,
    description: `${spec.professionalPlural} en Madrid, Funza y Mosquera (Cundinamarca). ${spec.description}`,
    alternates: { canonical: `/${spec.slug}` },
  };
}

export default async function Page({ params, searchParams }: PageProps<"/[profesion]">) {
  const spec = await getSpecialtyBySlug((await params).profesion);
  if (!spec) notFound();
  const sp = await searchParams;
  const cities = await getActiveCities();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Breadcrumbs items={[{ name: "Inicio", href: "/" }, { name: spec.professionalPlural, href: `/${spec.slug}` }]} />
      <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{spec.professionalPlural}</h1>
      <p className="mt-1 text-slate-600">{spec.description}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {cities.map((c) => (
          <Link key={c.id} href={`/${spec.slug}/${c.slug}`} className="btn-secondary btn-sm">
            {spec.professionalPlural} en {c.name}
          </Link>
        ))}
      </div>
      <div className="mt-6">
        <Listing filters={{ specialtyId: spec.id, includeAllForGeneral: spec.slug === "odontologo" }} sp={sp} basePath={`/${spec.slug}`} />
      </div>
    </div>
  );
}
