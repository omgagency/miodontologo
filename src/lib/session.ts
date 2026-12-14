/**
 * Sesiones firmadas (JWT en cookie httpOnly). Dos tipos:
 * - staff: super admin y administradores de perfiles (email + contraseña)
 * - patient: pacientes (celular verificado por código de WhatsApp)
 * Este archivo no importa la base de datos para poder usarse en proxy.ts.
 */
import { SignJWT, jwtVerify } from "jose";

export const STAFF_COOKIE = "mo_staff";
export const PATIENT_COOKIE = "mo_patient";

export type StaffSession = { kind: "staff"; uid: number; role: "super_admin" | "provider_admin" };
export type PatientSession = { kind: "patient"; pid: number };

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET debe tener al menos 32 caracteres");
  return new TextEncoder().encode(s);
}

export async function signSession(payload: StaffSession | PatientSession, maxAgeDays: number) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAgeDays}d`)
    .sign(key());
}

export async function verifySession<T extends StaffSession | PatientSession>(token: string | undefined): Promise<T | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return payload as unknown as T;
  } catch {
    return null;
  }
}
