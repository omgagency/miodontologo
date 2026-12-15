"use client";

import { useActionState } from "react";
import { staffLogin } from "./actions";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [error, action, pending] = useActionState(staffLogin, null);
  return (
    <form action={action} className="card w-full max-w-sm space-y-3 p-6">
      <h1 className="text-xl font-bold">Acceso para odontólogos</h1>
      {notice && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="email">Correo</label>
        <input id="email" name="email" type="email" className="input" required autoComplete="username" />
      </div>
      <div>
        <label className="label" htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" className="input" required autoComplete="current-password" />
      </div>
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Ingresando…" : "Ingresar"}
      </button>
      <p className="text-xs text-slate-500">¿Olvidaste tu contraseña? Escríbenos y la restablecemos.</p>
    </form>
  );
}
