import Link from "next/link";
import { ContinueBooking } from "./ContinueBooking";

/** Ícono de línea: muela de un solo trazo redondeado, con un pequeño brillo. */
export function LogoMark({ size = 36, className = "text-brand-700" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.5 5.5C7.2 5.5 5.5 8 5.5 11c0 2.8 1.5 4.6 2.1 7.6.7 3.6 1.3 7.9 3.6 7.9 2 0 2.4-4 3.2-6.1.4-1.1.9-1.6 1.6-1.6s1.2.5 1.6 1.6c.8 2.1 1.2 6.1 3.2 6.1 2.3 0 2.9-4.3 3.6-7.9.6-3 2.1-4.8 2.1-7.6 0-3-1.7-5.5-5-5.5-2.2 0-3.5 1.3-5.5 1.3s-3.3-1.3-5.5-1.3z" />
      <path d="M9.6 9.6c-.6.5-.9 1.3-.9 2.1" strokeWidth="1.8" />
    </svg>
  );
}

export function Logo({ className = "", dark = false }: { className?: string; dark?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-2 ${className}`}>
      <LogoMark className={dark ? "text-brand-300" : "text-brand-700"} />
      <span className={`text-xl font-semibold tracking-tight ${dark ? "text-white" : "text-slate-800"}`}>
        MiOdontólogo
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
