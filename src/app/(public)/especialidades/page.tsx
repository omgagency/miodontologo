import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SpecialtyCard } from "@/components/SpecialtyCard";
import { getActiveSpecialties } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Especialidades odontológicas",
  description:
    "Encuentra odontólogos por especialidad en Madrid, Funza y Mosquera (Cundinamarca) y reserva tu cita en línea.",
  alternates: { canonical: "/especialidades" },
};

export default async function EspecialidadesPage() {
  const specs = await getActiveSpecialties();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Breadcrumbs
        items={[
          { name: "Inicio", href: "/" },
          { name: "Especialidades", href: "/especialidades" },
        ]}
      />
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Especialidades</h1>
      <p className="mt-1 text-lg text-slate-500">
        Elige la especialidad y encuentra al profesional indicado cerca de ti.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {specs.map((s) => (
          <SpecialtyCard
            key={s.id}
            slug={s.slug}
            name={s.name}
            description={s.description}
          />
        ))}
        <SpecialtyCard
          slug="urgencias"
          name="Urgencias"
          description={null}
          href="/urgencias"
        />
      </div>
    </div>
  );
}
