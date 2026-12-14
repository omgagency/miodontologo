"use client";

import { useActionState } from "react";
import { createUser, resetPassword } from "./actions";
import { Select } from "@/components/ui/Select";

export function ResetPasswordButton({ id }: { id: number }) {
  const [state, action, pending] = useActionState(resetPassword, null);
  if (state?.password)
    return (
      <span className="text-xs">
        Nueva contraseña:{" "}
        <code className="rounded bg-amber-50 px-1">{state.password}</code>
      </span>
    );
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button className="link text-xs" disabled={pending}>
        Restablecer contraseña
      </button>
    </form>
  );
}

export function CreateUserForm({
  providers,
  fixedProviderId,
}: {
  providers?: { id: number; name: string }[];
  fixedProviderId?: number;
}) {
  const [state, action, pending] = useActionState(createUser, null);
  return (
    <form action={action} className="grid gap-2 text-sm sm:grid-cols-4">
      {state?.error && (
        <p className="text-red-600 sm:col-span-4">{state.error}</p>
      )}
      {state?.ok && (
        <p className="rounded bg-emerald-50 px-2 py-1 text-emerald-800 sm:col-span-4">
          Usuario {state.email} listo.
          {state.password && (
            <>
              {" "}
              Contraseña:{" "}
              <code className="rounded bg-white px-1">
                {state.password}
              </code>{" "}
              (cópiala ahora)
            </>
          )}
        </p>
      )}
      <input name="name" className="input" placeholder="Nombre" required />
      <input
        name="email"
        type="email"
        className="input"
        placeholder="Correo"
        required
      />
      <input
        name="password"
        className="input"
        placeholder="Contraseña (vacío = generar)"
      />
      {fixedProviderId ? (
        <>
          <input type="hidden" name="providerId" value={fixedProviderId} />
          <input type="hidden" name="role" value="provider_admin" />
        </>
      ) : (
        <Select name="role" className="input">
          <option value="provider_admin">Administra un perfil</option>
          <option value="super_admin">Super admin</option>
        </Select>
      )}
      {providers && !fixedProviderId && (
        <Select name="providerId" className="input sm:col-span-2">
          <option value="">Perfil que administra…</option>
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      )}
      <div>
        <button className="btn-primary btn-sm" disabled={pending}>
          Crear / vincular usuario
        </button>
      </div>
    </form>
  );
}
