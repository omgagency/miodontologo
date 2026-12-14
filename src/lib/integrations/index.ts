import "server-only";
/**
 * Conectores con sistemas externos (calendarios, software odontológico).
 * Cada conector implementa la misma interfaz; agregar uno nuevo (ej. Dentalink)
 * es crear un archivo y registrarlo aquí, sin tocar el resto de la plataforma.
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { integrations } from "@/db/schema";
import { googleCalendar } from "./google-calendar";
import { icalFeed } from "./ical";
import type { AppointmentEvent, Connector } from "./types";

export const CONNECTORS: Record<string, Connector> = {
  [icalFeed.kind]: icalFeed,
  [googleCalendar.kind]: googleCalendar,
};

/** Se llama cada vez que una cita se crea, cambia o cancela. Nunca rompe el flujo principal. */
export async function notifyAppointmentChange(ev: AppointmentEvent) {
  const rows = await db
    .select()
    .from(integrations)
    .where(and(eq(integrations.providerId, ev.providerId), eq(integrations.enabled, true)));
  for (const row of rows) {
    const c = CONNECTORS[row.kind];
    if (!c?.onAppointmentChange) continue;
    try {
      await c.onAppointmentChange(row, ev);
      await db.update(integrations).set({ lastSyncAt: new Date(), lastError: null }).where(eq(integrations.id, row.id));
    } catch (e) {
      console.error(`[integración ${row.kind}]`, e);
      await db.update(integrations).set({ lastError: String(e).slice(0, 500) }).where(eq(integrations.id, row.id));
    }
  }
}
