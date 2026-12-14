import Link from "next/link";
import { ContinueBooking } from "./ContinueBooking";

/** Ícono de línea: silueta de diente con un brillo, en trazo fino. */
export function LogoMark({ size = 30, className = "text-brand-800" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 6.5c-1.9 0-2.9 1-4.3 1S9.4 6.4 7.8 6.9C5.5 7.6 5 10.1 5.5 12.2c.4 1.7 1 2.9 1.3 4.8.4 2.4.8 6.6 2.5 6.6 1.6 0 1.8-3.2 2.4-4.8.5-1.1.9-1.6 4.3-1.6s3.8.5 4.3 1.6c.6 1.6.8 4.8 2.4 4.8 1.7 0 2.1-4.2 2.5-6.6.3-1.9.9-3.1 1.3-4.8.5-2.1 0-4.6-2.3-5.3-1.6-.5-2.5.6-3.9.6s-2.4-1-4.3-1z" />
      <path d="M10.2 10.2c.6-.9 1.6-1.3 2.6-1.1" />
    </svg>
  );
}

export function Logo({ className = "", dark = false }: { className?: string; dark?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-2 ${className}`}>
      <LogoMark className={dark ? "text-brand-300" : "text-brand-600"} />
      <span className={`text-xl font-bold tracking-tight ${dark ? "text-white" : "text-slate-900"}`}>
        Mi<span className={dark ? "text-brand-300" : "text-brand-600"}>Odontólogo</span>
      </span>
    </Link>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-[1000] border-b border-sand-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Logo />
        <nav className="flex items-center gap-1 text-sm sm:gap-3">
          <Link href="/urgencias" className="rounded-lg px-2 py-1.5 font-semibold text-urgent-600 hover:bg-red-50">
            Urgencias
          </Link>
          <Link href="/mis-citas" className="hidden rounded-lg px-2 py-1.5 text-slate-700 hover:bg-slate-100 sm:block">
            Mis citas
          </Link>
          <Link href="/registro-odontologo" className="btn-primary btn-sm hidden sm:inline-flex">
            ¿Eres odontólogo? <span aria-hidden>→</span>
          </Link>
        </nav>
      </div>
      <ContinueBooking />
    </header>
  );
}
