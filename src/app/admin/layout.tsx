import type { Metadata } from "next";
import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { preRegistrations } from "@/db/schema";
import { Logo } from "@/components/Header";
import { requireSuperAdmin } from "@/lib/auth";
import { staffLogout } from "../(auth)/ingresar/actions";

export const metadata: Metadata = { title: "Super admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireSuperAdmin();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(preRegistrations).where(eq(preRegistrations.status, "pending"));
  const nav: [string, string][] = [
    ["/admin", "Resumen"],
    ["/admin/preregistros", `Preregistros${n ? ` (${n})` : ""}`],
    ["/admin/perfiles", "Odontólogos y clínicas"],
    ["/admin/citas", "Citas"],
    ["/admin/resenas", "Reseñas"],
    ["/admin/usuarios", "Usuarios"],
    ["/admin/ciudades", "Ciudades"],
    ["/admin/especialidades", "Especialidades"],
    ["/admin/planes", "Planes"],
    ["/admin/ajustes", "Ajustes"],
  ];
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="border-b border-slate-200 bg-slate-900 text-slate-100 lg:w-60 lg:shrink-0 lg:border-0">
        <div className="p-4">
          <Logo className="[&>span:last-child]:text-white" />
          <p className="mt-1 text-xs text-slate-400">Super admin</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-3 lg:flex-col">
          {nav.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm hover:bg-slate-800">
              {label}
            </Link>
          ))}
        </nav>
        <div className="p-4 text-xs text-slate-400">
          {admin.email}
          <form action={staffLogout}>
            <button className="mt-1 underline">Cerrar sesión</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1 p-4 sm:p-6">{children}</div>
    </div>
  );
}
