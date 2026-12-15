"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

const KEY = "mo_reserva";
const EVENT = "mo_reserva_change";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

const isFresh = (savedAt: number) => Date.now() - savedAt < 7 * 86400_000;

/** Aviso "Continúa tu reserva" si el visitante dejó una reserva a medias en este navegador. */
export function ContinueBooking() {
  const pathname = usePathname();
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY),
    () => null,
  );
  let draft: { slug: string; providerName: string; savedAt: number } | null = null;
  try {
    draft = raw ? JSON.parse(raw) : null;
  } catch {}
  if (!draft || !isFresh(draft.savedAt) || pathname.startsWith("/reservar")) return null;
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
              localStorage.removeItem(KEY);
              window.dispatchEvent(new Event(EVENT));
            }}
          >
            ✕
          </button>
        </span>
      </div>
    </div>
  );
}
