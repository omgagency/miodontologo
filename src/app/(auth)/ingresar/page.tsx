import type { Metadata } from "next";
import { Logo } from "@/components/Header";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Ingresar", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/ingresar">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const notice = sp.error === "sin-perfil" ? "Tu usuario no tiene un perfil asignado. Contacta al administrador." : undefined;
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 px-4">
      <Logo />
      <LoginForm next={next} notice={notice} />
    </div>
  );
}
