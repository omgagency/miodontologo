import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCityBySlug } from "@/lib/queries";
import { Listing } from "@/components/Listing";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { cityLabel } from "@/lib/format";
import { UrgencyIntro } from "../UrgencyIntro";

export async function generateMetadata({ params }: PageProps<"/urgencias/[ciudad]">): Promise<Metadata> {
  const city = await getCityBySlug((await params).ciudad);
  if (!city) notFound();
  return {
    title: `Odontólogo de urgencias en ${cityLabel(city)}: atención ahora`,
    description: `¿Dolor de muela, diente roto o inflamación? Encuentra odontólogos que atienden urgencias ahora en ${cityLabel(city)}. Llama o escribe por WhatsApp.`,
    alternates: { canonical: `/urgencias/${city.slug}` },
  };
}

export default async function Page({ params, searchParams }: PageProps<"/urgencias/[ciudad]">) {
  const city = await getCityBySlug((await params).ciudad);
  if (!city) notFound();
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Breadcrumbs items={[{ name: "Inicio", href: "/" }, { name: "Urgencias", href: "/urgencias" }, { name: city.name, href: `/urgencias/${city.slug}` }]} />
      <UrgencyIntro title={`Urgencias odontológicas en ${cityLabel(city)}`} />
      <div className="mt-6">
        <Listing filters={{ cityId: city.id }} sp={sp} city={city} urgent basePath={`/urgencias/${city.slug}`} />
      </div>
    </div>
  );
}
