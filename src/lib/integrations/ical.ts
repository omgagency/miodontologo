import type { Connector } from "./types";

/**
 * Agenda en formato iCalendar (.ics). El odontólogo pega la URL secreta en
 * Google Calendar ("Agregar calendario > Desde URL"), Outlook o Apple Calendar.
 * No necesita credenciales: Google consulta la URL periódicamente.
 */
export const icalFeed: Connector = {
  kind: "ical_feed",
  name: "Calendario (iCal / Google Calendar por URL)",
  description: "Ve tus citas de MiOdontólogo en Google Calendar, Outlook o el calendario del celular.",
};

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function buildIcs(
  calName: string,
  events: { uid: string; start: Date; end: Date; summary: string; description: string; location: string; cancelled: boolean }[],
): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MiOdontologo//Agenda//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(calName)}`,
    "X-WR-TIMEZONE:America/Bogota",
  ];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(e.start)}`,
      `DTEND:${fmt(e.end)}`,
      `SUMMARY:${esc(e.summary)}`,
      `DESCRIPTION:${esc(e.description)}`,
      `LOCATION:${esc(e.location)}`,
      `STATUS:${e.cancelled ? "CANCELLED" : "CONFIRMED"}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
