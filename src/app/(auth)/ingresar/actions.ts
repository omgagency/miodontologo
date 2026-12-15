"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { startStaffSession, endSessions } from "@/lib/auth";
import { checkPassword } from "@/lib/password";

export async function staffLogin(_: string | null, formData: FormData): Promise<string | null> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");
  const [u] = await db.select().from(users).where(eq(users.email, email));
  if (!u || !u.active || !(await checkPassword(password, u.passwordHash))) return "Correo o contraseña incorrectos.";
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, u.id));
  await startStaffSession(u.id, u.role);
  const safeNext = next.startsWith("/panel") || next.startsWith("/admin") ? next : null;
  redirect(safeNext ?? (u.role === "super_admin" ? "/admin" : "/panel"));
}

export async function staffLogout() {
  await endSessions();
  redirect("/ingresar");
}
