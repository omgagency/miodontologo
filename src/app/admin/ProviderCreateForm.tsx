"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createProvider } from "./actions";
import { Select } from "@/components/ui/Select";

type Opt = { id: number; name: string };
export type PreFill = {
  preRegId?: number;
  type?: "dentist" | "clinic";
  name?: string;
  email?: string;
  phone?: string;
  rethus?: string | null;
  cityName?: string;
  currentSoftware?: string | null;
};

export function ProviderCreateForm({
  plans,
  cities,
  clinics,
  pre,
}: {
  plans: Opt[];
  cities: Opt[];
  clinics: Opt[];
  pre?: PreFill;
}) {
  const [state, action, pending] = useActionState(createProvider, null);
  if (state?.ok)
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
        <p className="font-semibold text-emerald-900">
          Perfil creado y activado.
        </p>
        {state.password ? (
          <p className="mt-1">
            Acceso para el odontólogo: <strong>{state.email}</strong> ·
            contraseña temporal{" "}
            <code className="rounded bg-white px-1">{state.password}</code>
            <br />
            <span className="text-xs text-slate-600">
              Cópiala ahora: no se vuelve a mostrar. Puedes restablecerla en
              Usuarios.
            </span>
          </p>
        ) : state.email ? (
          <p className="mt-1">
            El usuario {state.email} ya existía y quedó vinculado al perfil.
          </p>
        ) : (
          <p className="mt-1">Sin usuario (no se indicó correo).</p>
        )}
        <Link
          className="link mt-2 inline-block"
          href={`/admin/perfiles/${state.providerId}`}
        >
          Ver perfil en admin
        </Link>
      </div>
    );
  const cityGuess = cities.find(
    (c) =>
      pre?.cityName &&
      c.name.toLowerCase() === pre.cityName.trim().toLowerCase(),
  );
  return (
    <form action={action} className="grid gap-2 text-sm sm:grid-cols-4">
      {state?.error && (
        <p className="rounded bg-red-50 px-2 py-1 text-red-700 sm:col-span-4">
          {state.error}
        </p>
      )}
      {pre?.preRegId && (
        <input type="hidden" name="preRegId" value={pre.preRegId} />
      )}
      <Select
        name="type"
        className="input"
        defaultValue={pre?.type ?? "dentist"}
      >
        <option value="dentist">Odontólogo</option>
        <option value="clinic">Clínica</option>
      </Select>
      <Select name="honorific" className="input" defaultValue="Dr.">
        <option value="Dr.">Dr.</option>
        <option value="Dra.">Dra.</option>
        <option value="">(clínica / ninguno)</option>
      </Select>
      <input
        name="name"
        className="input sm:col-span-2"
        placeholder="Nombre"
        defaultValue={pre?.name}
        required
      />
      <input
        name="email"
        type="email"
        className="input"
        placeholder="Correo de acceso"
        defaultValue={pre?.email}
      />
      <input
        name="phone"
        className="input"
        placeholder="Celular / WhatsApp"
        defaultValue={pre?.phone}
      />
      <input
        name="rethus"
        className="input"
        placeholder="ReTHUS / tarjeta prof."
        defaultValue={pre?.rethus ?? ""}
      />
      <label className="flex items-center gap-1">
        <input type="checkbox" name="verified" /> Registro verificado
      </label>
      <Select name="planId" className="input" required>
        {plans.map((p) => (
          <option key={p.id} value={p.id}>
            Plan {p.name}
          </option>
        ))}
      </Select>
      <Select name="months" className="input" defaultValue="1">
        <option value="0">Sin vencimiento (cortesía / piloto)</option>
        <option value="1">Mensual (1 mes pagado)</option>
        <option value="12">Anual (12 meses)</option>
      </Select>
      <Select name="clinicId" className="input sm:col-span-2" defaultValue="">
        <option value="">No pertenece a una clínica</option>
        {clinics.map((c) => (
          <option key={c.id} value={c.id}>
            Pertenece a: {c.name}
          </option>
        ))}
      </Select>
      <Select
        name="cityId"
        className="input"
        defaultValue={cityGuess?.id ?? ""}
      >
        <option value="">Ciudad de la sede…</option>
        {cities.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
      <input
        name="address"
        className="input sm:col-span-3"
        placeholder="Dirección del consultorio (opcional, el odontólogo la puede completar)"
      />
      <input
        name="lat"
        type="number"
        step="any"
        className="input"
        placeholder="Latitud"
      />
      <input
        name="lng"
        type="number"
        step="any"
        className="input"
        placeholder="Longitud"
      />
      <input
        name="currentSoftware"
        className="input sm:col-span-2"
        placeholder="Software que usa hoy"
        defaultValue={pre?.currentSoftware ?? ""}
      />
      <div className="sm:col-span-4">
        <button className="btn-primary" disabled={pending}>
          {pending
            ? "Creando…"
            : pre?.preRegId
              ? "Aprobar y crear perfil"
              : "Crear perfil"}
        </button>
      </div>
    </form>
  );
}
