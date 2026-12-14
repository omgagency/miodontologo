"use client";

import dynamic from "next/dynamic";

// Leaflet necesita el navegador (window), por eso se carga solo en el cliente.
export const LazyMap = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="h-80 w-full animate-pulse rounded-xl bg-slate-200" />,
});
