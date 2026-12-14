import type { Metadata } from "next";
import { PRIVACY_VERSION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Política de tratamiento de datos personales" };

/**
 * BORRADOR: debe revisarlo un abogado antes del lanzamiento y completarse con
 * razón social, NIT, dirección y correo de contacto del responsable.
 */
export default function Page() {
  return (
    <article className="prose mx-auto max-w-3xl space-y-4 px-4 py-8 text-sm leading-relaxed text-slate-700">
      <h1 className="text-2xl font-bold text-slate-900">Política de tratamiento de datos personales</h1>
      <p className="text-xs text-slate-500">Versión {PRIVACY_VERSION}. Ley 1581 de 2012 y Decreto 1377 de 2013 (compilado en el Decreto 1074 de 2015).</p>
      <h2 className="font-semibold text-slate-900">1. Responsable</h2>
      <p>
        {SITE_NAME} [razón social, NIT, dirección y correo de contacto por completar] es responsable del tratamiento de los datos que se recogen en
        esta plataforma. Cada odontólogo o clínica es responsable de los datos de sus pacientes que trata en su consultorio.
      </p>
      <h2 className="font-semibold text-slate-900">2. Datos que recogemos</h2>
      <p>
        Nombre, número de celular, correo (opcional), citas reservadas, motivo de consulta que escribas y opiniones que publiques. El motivo de
        consulta puede contener datos de salud (datos sensibles): no estás obligado a darlos.
      </p>
      <h2 className="font-semibold text-slate-900">3. Finalidades</h2>
      <ul className="list-disc pl-5">
        <li>Gestionar tus reservas, confirmaciones, cambios y cancelaciones.</li>
        <li>Enviarte códigos de verificación y recordatorios de citas por WhatsApp.</li>
        <li>Compartir con el odontólogo o clínica que elegiste los datos necesarios para atenderte.</li>
        <li>Publicar tu opinión sobre la atención, de forma anónima (sin tu nombre completo ni tu celular).</li>
      </ul>
      <h2 className="font-semibold text-slate-900">4. Acceso a tus datos</h2>
      <p>Solo el odontólogo o la clínica con quien reservas puede ver tus datos de contacto y tus citas con ellos. No vendemos tus datos.</p>
      <h2 className="font-semibold text-slate-900">5. Tus derechos</h2>
      <p>
        Puedes conocer, actualizar, rectificar y suprimir tus datos, y revocar esta autorización, escribiendo a [correo por completar]. Responderemos
        en los plazos de la Ley 1581 de 2012. También puedes acudir a la Superintendencia de Industria y Comercio.
      </p>
    </article>
  );
}
