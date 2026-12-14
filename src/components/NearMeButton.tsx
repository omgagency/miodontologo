"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

/** Pide la ubicación del navegador y la agrega a la URL (?lat=&lng=) para ordenar por cercanía. */
export function NearMeButton({ label = "Cerca de mí", className = "btn-secondary", target }: { label?: string; className?: string; target?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  function locate() {
    if (!navigator.geolocation) return setState("error");
    setState("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const q = new URLSearchParams(target ? "" : params.toString());
        q.set("lat", pos.coords.latitude.toFixed(5));
        q.set("lng", pos.coords.longitude.toFixed(5));
        q.set("orden", "distancia");
        router.push(`${target ?? pathname}?${q.toString()}`);
        setState("idle");
      },
      () => setState("error"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <span className="inline-flex flex-col">
      <button type="button" onClick={locate} className={className} disabled={state === "loading"}>
        📍 {state === "loading" ? "Ubicando…" : label}
      </button>
      {state === "error" && <span className="mt-1 text-xs text-red-600">No pudimos obtener tu ubicación. Revisa los permisos del navegador.</span>}
    </span>
  );
}
