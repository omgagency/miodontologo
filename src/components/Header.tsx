import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { ContinueBooking } from "./ContinueBooking";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2 font-bold text-brand-800 ${className}`}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white" aria-hidden>
        🦷
      </span>
      <span className="text-lg">{SITE_NAME}</span>
    </Link>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-[1000] border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Logo />
        <nav className="flex items-center gap-1 text-sm sm:gap-3">
          <Link href="/urgencias" className="rounded-lg px-2 py-1.5 font-semibold text-urgent-600 hover:bg-red-50">
            Urgencias
          </Link>
          <Link href="/mis-citas" className="hidden rounded-lg px-2 py-1.5 text-slate-700 hover:bg-slate-100 sm:block">
            Mis citas
          </Link>
          <Link href="/registro-odontologo" className="btn-secondary btn-sm hidden sm:inline-flex">
            ¿Eres odontólogo?
          </Link>
        </nav>
      </div>
      <ContinueBooking />
    </header>
  );
}
