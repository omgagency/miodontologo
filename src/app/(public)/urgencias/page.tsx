import type { Metadata } from "next";
import Link from "next/link";
import { getActiveCities } from "@/lib/queries";
import { Listing } from "@/components/Listing";
import { UrgencyIntro } from "./UrgencyIntro";

export const metadata: Metadata = {
  title: "Urgencias odontológicas cerca de ti: quién atiende ahora",
  description: "Encuentra odontólogos que atienden urgencias ahora en Madrid, Funza y Mosquera (Cundinamarca). Ordenados por cercanía, con llamada y WhatsApp directo.",
  alternates: { canonical: "/urgencias" },
};

export default async function Page({ searchParams }: PageProps<"/urgencias">) {
  const sp = await searchParams;
  const cities = await getActiveCities();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <UrgencyIntro title="Urgencias odontológicas: ¿quién atiende ahora?" />
      <div className="mt-4 flex flex-wrap gap-2">
        {cities.map((c) => (
          <Link key={c.id} href={`/urgencias/${c.slug}`} className="btn-secondary btn-sm">
            Urgencias en {c.name}
          </Link>
        ))}
      </div>
      <div className="mt-6">
        <Listing filters={{}} sp={sp} urgent basePath="/urgencias" />
      </div>
    </div>
  );
}
