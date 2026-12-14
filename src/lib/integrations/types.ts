import type { integrations } from "@/db/schema";

export type IntegrationRow = typeof integrations.$inferSelect;

export type AppointmentEvent = {
  appointmentId: number;
  providerId: number;
  action: "created" | "updated" | "cancelled";
  startsAt: Date;
  endsAt: Date;
  title: string;
  description: string;
  location: string;
  externalRef: string | null;
};

export type Connector = {
  kind: string;
  name: string;
  description: string;
  /** Reaccionar a cambios de citas (empujar al sistema externo). */
  onAppointmentChange?: (row: IntegrationRow, ev: AppointmentEvent) => Promise<void>;
};
