import type { Metadata } from "next";
import { Listing } from "@/components/Listing";

export const metadata: Metadata = {
  title: "Buscar odontólogos cerca de ti",
  robots: { index: false, follow: true },
};

export default async function Page({ searchParams }: PageProps<"/buscar">) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="text-2xl font-bold">Odontólogos cerca de ti</h1>
      <div className="mt-6">
        <Listing filters={{}} sp={sp} basePath="/buscar" />
      </div>
    </div>
  );
}
