import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { plans } from "@/db/schema";
import { getActiveSpecialties } from "@/lib/queries";
import { formatCop } from "@/lib/format";
import { PreRegForm } from "./Form";

export const metadata: Metadata = {
  title: "Registra tu consultorio odontológico",
  description: "Publica tu perfil, recibe reservas en línea y envía recordatorios por WhatsApp. Planes mensuales sin permanencia.",
};

export default async function Page() {
  const [specs, planRows] = await Promise.all([
    getActiveSpecialties(),
    db.select().from(plans).where(eq(plans.active, true)).orderBy(asc(plans.sort)),
  ]);
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <div>
        <h1 className="text-3xl font-bold">Recibe más pacientes con MiOdontólogo</h1>
        <p className="mt-2 text-slate-600">
          Perfil verificado, agenda en línea, urgencias y recordatorios por WhatsApp. Mensual sin permanencia, o anual pagando 10 meses.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {planRows.map((p) => (
          <div key={p.id} className="card p-5">
            <p className="text-lg font-semibold">{p.name}</p>
            <p className="mt-1 text-sm text-slate-600">{p.description}</p>
            {p.monthlyPriceCop > 0 && (
              <p className="mt-3 text-sm">
                <strong className="text-lg">{formatCop(p.monthlyPriceCop)}</strong> / mes
              </p>
            )}
          </div>
        ))}
      </div>
      <div>
        <h2 className="mb-3 text-xl font-semibold">Solicita tu registro</h2>
        <PreRegForm specialties={specs.map((s) => s.name)} />
      </div>
    </div>
  );
}
