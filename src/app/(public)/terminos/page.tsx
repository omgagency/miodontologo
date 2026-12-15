import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Términos y condiciones" };

/** BORRADOR: revisar con un abogado antes del lanzamiento. */
export default function Page() {
  return (
    <article className="mx-auto max-w-3xl space-y-4 px-4 py-8 text-sm leading-relaxed text-slate-700">
      <h1 className="text-2xl font-bold text-slate-900">Términos y condiciones</h1>
      <p>
        {SITE_NAME} es un directorio y sistema de reservas. No presta servicios de salud: la atención, el diagnóstico y los precios son
        responsabilidad de cada profesional o clínica. Las opiniones publicadas provienen de pacientes que asistieron a una cita reservada en la
        plataforma.
      </p>
      <p>
        Si no puedes asistir a tu cita, cancélala desde &quot;Mis citas&quot; con la mayor anticipación posible. En una emergencia que ponga en
        riesgo tu vida, acude a un servicio de urgencias o llama al 123.
      </p>
      <p className="text-xs text-slate-500">[Texto preliminar por completar.]</p>
    </article>
  );
}
