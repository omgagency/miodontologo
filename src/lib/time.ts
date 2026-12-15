/**
 * Utilidades de fecha/hora en hora de Colombia.
 * Colombia (America/Bogota) es UTC-5 todo el año (sin horario de verano),
 * por eso usamos un desfase fijo y evitamos depender de la zona del servidor.
 */
export const TZ = "America/Bogota";
const OFFSET_MIN = -5 * 60;

/** Fecha local "YYYY-MM-DD" + "HH:MM" en Colombia -> Date (UTC). */
export function bogotaToDate(day: string, time: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - OFFSET_MIN * 60_000);
}

/** Partes de la fecha en hora de Colombia. */
export function bogotaParts(date: Date) {
  const local = new Date(date.getTime() + OFFSET_MIN * 60_000);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth() + 1,
    day: local.getUTCDate(),
    weekday: local.getUTCDay(),
    hours: local.getUTCHours(),
    minutes: local.getUTCMinutes(),
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" de una fecha en Colombia. */
export function bogotaDay(date: Date): string {
  const p = bogotaParts(date);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** "HH:MM" de una fecha en Colombia. */
export function bogotaTime(date: Date): string {
  const p = bogotaParts(date);
  return `${pad(p.hours)}:${pad(p.minutes)}`;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function weekdayOf(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(min: number): string {
  return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
}

export function todayBogota(): string {
  return bogotaDay(new Date());
}

const dayFmt = new Intl.DateTimeFormat("es-CO", {
  timeZone: TZ,
  weekday: "long",
  day: "numeric",
  month: "long",
});
const shortDayFmt = new Intl.DateTimeFormat("es-CO", {
  timeZone: TZ,
  weekday: "short",
  day: "numeric",
  month: "short",
});
const timeFmt = new Intl.DateTimeFormat("es-CO", {
  timeZone: TZ,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function formatDayLong(date: Date | string): string {
  const d = typeof date === "string" ? bogotaToDate(date, "12:00") : date;
  return dayFmt.format(d);
}
export function formatDayShort(date: Date | string): string {
  const d = typeof date === "string" ? bogotaToDate(date, "12:00") : date;
  return shortDayFmt.format(d);
}
export function formatTime(date: Date): string {
  return timeFmt.format(date);
}
export function formatDateTime(date: Date): string {
  return `${formatDayLong(date)}, ${formatTime(date)}`;
}

export const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 86400_000);
}
