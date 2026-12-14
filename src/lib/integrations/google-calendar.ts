import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appointments, integrations } from "@/db/schema";
import type { Connector, IntegrationRow } from "./types";

/**
 * Sincronización directa con Google Calendar (OAuth). Crea, actualiza y cancela
 * eventos en el calendario del odontólogo. Requiere GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET.
 */
type GoogleConfig = { refreshToken?: string; calendarId?: string; email?: string };

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function googleRedirectUri() {
  return `${(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "")}/api/integraciones/google/callback`;
}

export function googleAuthUrl(state: string) {
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: "https://www.googleapis.com/auth/calendar.events openid email",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

export async function exchangeCode(code: string) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error(`Google token: ${res.status} ${await res.text()}`);
  return (await res.json()) as { refresh_token?: string; access_token: string; id_token?: string };
}

async function accessToken(cfg: GoogleConfig) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: cfg.refreshToken!,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`Google refresh: ${res.status}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

export const googleCalendar: Connector = {
  kind: "google_calendar",
  name: "Google Calendar (sincronización directa)",
  description: "Cada cita nueva, movida o cancelada se refleja al instante en tu Google Calendar.",
  async onAppointmentChange(row: IntegrationRow, ev) {
    const cfg = row.config as GoogleConfig;
    if (!googleConfigured() || !cfg.refreshToken) return;
    const token = await accessToken(cfg);
    const cal = encodeURIComponent(cfg.calendarId || "primary");
    const base = `https://www.googleapis.com/calendar/v3/calendars/${cal}/events`;
    const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
    const ref = ev.externalRef?.startsWith("gcal:") ? ev.externalRef.slice(5) : null;
    if (ev.action === "cancelled") {
      if (ref) await fetch(`${base}/${ref}`, { method: "DELETE", headers });
      return;
    }
    const body = JSON.stringify({
      summary: ev.title,
      description: ev.description,
      location: ev.location,
      start: { dateTime: ev.startsAt.toISOString(), timeZone: "America/Bogota" },
      end: { dateTime: ev.endsAt.toISOString(), timeZone: "America/Bogota" },
    });
    const res = await fetch(ref ? `${base}/${ref}` : base, { method: ref ? "PATCH" : "POST", headers, body });
    if (!res.ok) throw new Error(`Google event: ${res.status} ${await res.text()}`);
    const created = (await res.json()) as { id: string };
    if (!ref) await db.update(appointments).set({ externalRef: `gcal:${created.id}` }).where(eq(appointments.id, ev.appointmentId));
  },
};

export async function saveGoogleIntegration(providerId: number, refreshToken: string, email?: string) {
  await db
    .insert(integrations)
    .values({ providerId, kind: "google_calendar", config: { refreshToken, calendarId: "primary", email } })
    .onConflictDoUpdate({ target: [integrations.providerId, integrations.kind], set: { config: { refreshToken, calendarId: "primary", email }, enabled: true, lastError: null } });
}
