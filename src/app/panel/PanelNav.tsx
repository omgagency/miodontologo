"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { PlanFeatures } from "@/db/schema";

export function PanelNav({ features }: { features: PlanFeatures }) {
  const pathname = usePathname();
  const items: [string, string, boolean][] = [
    ["/panel", "Agenda", true],
    ["/panel/pacientes", "Pacientes", true],
    ["/panel/horarios", "Horarios y urgencias", true],
    ["/panel/servicios", "Servicios y precios", true],
    ["/panel/perfil", "Perfil y sedes", true],
    ["/panel/resenas", "Reseñas", features.reviews],
    ["/panel/estadisticas", "Estadísticas", features.stats],
    ["/panel/integraciones", "Integraciones", true],
  ];
  return (
    <nav className="flex gap-1 overflow-x-auto px-2 pb-3 lg:flex-col lg:overflow-visible">
      {items.map(([href, label, enabled]) => {
        const active = href === "/panel" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${active ? "bg-brand-50 font-semibold text-brand-800" : "text-slate-700 hover:bg-slate-100"}`}
          >
            {label}
            {!enabled && <span className="ml-1 text-xs text-slate-400">(plan superior)</span>}
          </Link>
        );
      })}
    </nav>
  );
}
