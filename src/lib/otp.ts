import "server-only";
import { createHash, randomInt } from "node:crypto";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { otpCodes } from "@/db/schema";
import { sendOtp, whatsappConfigured } from "./whatsapp";

const hash = (phone: string, code: string) =>
  createHash("sha256").update(`${phone}:${code}:${process.env.AUTH_SECRET}`).digest("hex");

export async function requestOtp(phone: string): Promise<{ ok: boolean; error?: string; devCode?: string }> {
  // Límite: máximo 5 códigos por número cada hora
  const since = new Date(Date.now() - 3600_000);
  const recent = await db
    .select({ id: otpCodes.id })
    .from(otpCodes)
    .where(and(eq(otpCodes.phone, phone), gt(otpCodes.createdAt, since)));
  if (recent.length >= 5) return { ok: false, error: "Demasiados intentos. Intenta de nuevo en una hora." };

  const code = String(randomInt(100000, 1000000));
  await db.insert(otpCodes).values({
    phone,
    codeHash: hash(phone, code),
    expiresAt: new Date(Date.now() + 10 * 60_000),
  });
  const sent = await sendOtp(phone, code);
  if (!sent.ok) return { ok: false, error: "No pudimos enviar el código por WhatsApp. Intenta de nuevo." };
  // En desarrollo (sin WhatsApp configurado) devolvemos el código para poder probar
  return { ok: true, devCode: !whatsappConfigured() && process.env.NODE_ENV !== "production" ? code : undefined };
}

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const [row] = await db
    .select()
    .from(otpCodes)
    .where(and(eq(otpCodes.phone, phone), isNull(otpCodes.consumedAt), gt(otpCodes.expiresAt, new Date())))
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);
  if (!row || row.attempts >= 5) return false;
  if (row.codeHash !== hash(phone, code.trim())) {
    await db.update(otpCodes).set({ attempts: row.attempts + 1 }).where(eq(otpCodes.id, row.id));
    return false;
  }
  await db.update(otpCodes).set({ consumedAt: new Date() }).where(eq(otpCodes.id, row.id));
  return true;
}
