import bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);
export const checkPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

/** Contraseña temporal legible (sin caracteres confusos). */
export function tempPassword(len = 10): string {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: len }, () => chars[randomInt(chars.length)]).join("");
}
