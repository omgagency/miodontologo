"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitPreRegistration } from "./actions";

export function PreRegForm({ specialties }: { specialties: string[] }) {
  const [state, action, pending] = useActionState(submitPreRegistration, null);
  if (state?.ok)
    return (
      <div className="card p-6">
        <p className="text-lg font-semibold text-emerald-800">¡Recibimos tu solicitud!</p>
        <p className="mt-1 text-sm text-slate-600">
          Validaremos tu registro profesional y te contactaremos para activar tu perfil y entregarte tus datos de acceso.
        </p>
      </div>
    );
  return (
    <form action={action} className="card grid gap-4 p-6 sm:grid-cols-2">
      {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{state.error}</p>}
      <fieldset className="sm:col-span-2">
        <legend className="label">Tipo de perfil</legend>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="type" value="dentist" defaultChecked /> Odontólogo independiente
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="type" value="clinic" /> Clínica / consultorio con varios odontólogos
          </label>
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="name">Nombre completo o de la clínica</label>
        <input id="name" name="name" className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="cityName">Ciudad o municipio</label>
        <input id="cityName" name="cityName" className="input" required placeholder="Ej: Funza" />
      </div>
      <div>
        <label className="label" htmlFor="email">Correo</label>
        <input id="email" name="email" type="email" className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="phone">Celular / WhatsApp</label>
        <input id="phone" name="phone" className="input" required inputMode="tel" />
      </div>
      <div>
        <label className="label" htmlFor="rethus">Registro profesional (ReTHUS / tarjeta profesional)</label>
        <input id="rethus" name="rethus" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="currentSoftware">¿Qué sistema usas hoy para tu agenda?</label>
        <input id="currentSoftware" name="currentSoftware" className="input" placeholder="Ej: Dentalink, Google Calendar, agenda de papel" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="specialtiesText">Especialidades</label>
        <input id="specialtiesText" name="specialtiesText" className="input" placeholder={specialties.slice(0, 4).join(", ")} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="message">Mensaje (opcional)</label>
        <textarea id="message" name="message" className="input" rows={3} />
      </div>
      <label className="flex items-start gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="consent" className="mt-1" required />
        <span>
          Autorizo el tratamiento de mis datos según la{" "}
          <Link className="link" href="/privacidad" target="_blank">
            Política de tratamiento de datos
          </Link>
          .
        </span>
      </label>
      <div className="sm:col-span-2">
        <button className="btn-primary" disabled={pending}>
          {pending ? "Enviando…" : "Enviar solicitud"}
        </button>
      </div>
    </form>
  );
}
