import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Header";
import { panelContext } from "@/lib/panel";
import { displayName } from "@/lib/format";
import { profilePath } from "@/lib/site";
import { staffLogout } from "../(auth)/ingresar/actions";
import { switchProvider } from "./actions";
import { PanelNav } from "./PanelNav";
import { Select } from "@/components/ui/Select";

export const metadata: Metadata = { title: "Panel", robots: { index: false } };

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, provider, plan, managed, features } = await panelContext();
  const expired =
    provider.paidUntil &&
    provider.paidUntil < new Date().toISOString().slice(0, 10);
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="border-b border-sand-200 bg-sand-50 lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between p-4">
          <Logo />
        </div>
        <div className="px-4 pb-3">
          {managed.length > 1 ? (
            <form action={switchProvider}>
              <label className="label text-xs" htmlFor="p">
                Perfil
              </label>
              <Select
                id="p"
                name="p"
                defaultValue={provider.id}
                className="input"
              >
                {managed.map((m) => (
                  <option key={m.id} value={m.id}>
                    {displayName(m)}
                    {m.type === "clinic" ? " (clínica)" : ""}
                  </option>
                ))}
              </Select>
              <button className="btn-secondary btn-sm mt-2 w-full">
                Cambiar
              </button>
            </form>
          ) : (
            <p className="text-sm font-semibold">{displayName(provider)}</p>
          )}
          <p className="mt-1 text-xs text-slate-500">
            Plan {plan?.name ?? "sin asignar"} ·{" "}
            <Link className="link" href={profilePath(provider)} target="_blank">
              Ver perfil público
            </Link>
          </p>
        </div>
        <PanelNav features={features} />
        <div className="border-t border-slate-100 p-4 text-xs text-slate-500">
          {user.email}
          {user.role === "super_admin" && (
            <Link href="/admin" className="link ml-2">
              Super admin
            </Link>
          )}
          <form action={staffLogout}>
            <button className="link mt-1">Cerrar sesión</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        {provider.status !== "active" && (
          <p className="bg-amber-100 px-4 py-2 text-sm text-amber-900">
            Tu perfil no está activo, por eso no aparece en el directorio.
          </p>
        )}
        {expired && (
          <p className="bg-red-100 px-4 py-2 text-sm text-red-900">
            Tu suscripción venció el {provider.paidUntil}. El perfil está
            pausado hasta registrar el pago.
          </p>
        )}
        <div className="mx-auto max-w-6xl p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
