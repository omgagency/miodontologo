"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Aviso "Continúa tu reserva" si el visitante dejó una reserva a medias en este navegador. */
export function ContinueBooking() {
  const pathname = usePathname();
  const [draft, setDraft] = useState<{ slug: string; providerName: string } | null>(null);
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem("mo_reserva") ?? "null");
      setDraft(d && Date.now() - d.savedAt < 7 * 86400_000 ? d : null);
    } catch {
      setDraft(null);
    }
  }, [pathname]);
  if (!draft || pathname.startsWith("/reservar")) return null;
  return (
    <div className="bg-brand-700 text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-sm">
        <span>Tienes una reserva sin terminar con {draft.providerName}.</span>
        <span className="flex gap-3">
          <Link href={`/reservar/${draft.slug}`} className="font-semibold underline">
            Continúa tu reserva
          </Link>
          <button
            aria-label="Descartar"
            onClick={() => {
              localStorage.removeItem("mo_reserva");
              setDraft(null);
            }}
          >
            ✕
          </button>
        </span>
      </div>
    </div>
  );
}
