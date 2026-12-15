/**
 * Cálculo de horarios disponibles (lógica pura, sin base de datos, para poder probarla).
 */
import { addDays, bogotaToDate, timeToMinutes, weekdayOf, minutesToTime } from "./time";

export type WeeklyBlock = {
  weekday: number;
  startTime: string;
  endTime: string;
  slotMinutes: number;
  locationId: number | null;
};
export type Busy = { startsAt: Date; endsAt: Date };
export type Slot = { day: string; time: string; startsAt: Date; endsAt: Date; locationId: number | null };

export function computeSlots(opts: {
  fromDay: string;
  days: number;
  blocks: WeeklyBlock[];
  busy: Busy[];
  durationMin: number;
  now?: Date;
  /** Antelación mínima para reservar en línea */
  minLeadMinutes?: number;
  locationId?: number | null;
}): Slot[] {
  const now = opts.now ?? new Date();
  const lead = (opts.minLeadMinutes ?? 60) * 60_000;
  const out: Slot[] = [];
  for (let i = 0; i < opts.days; i++) {
    const day = addDays(opts.fromDay, i);
    const wd = weekdayOf(day);
    const blocks = opts.blocks.filter(
      (b) =>
        b.weekday === wd &&
        (opts.locationId == null || b.locationId == null || b.locationId === opts.locationId),
    );
    const seen = new Set<string>();
    for (const b of blocks) {
      const start = timeToMinutes(b.startTime);
      const end = timeToMinutes(b.endTime);
      const step = Math.max(5, b.slotMinutes);
      for (let m = start; m + opts.durationMin <= end; m += step) {
        const time = minutesToTime(m);
        if (seen.has(time)) continue;
        const startsAt = bogotaToDate(day, time);
        const endsAt = new Date(startsAt.getTime() + opts.durationMin * 60_000);
        if (startsAt.getTime() < now.getTime() + lead) continue;
        const clash = opts.busy.some((x) => startsAt < x.endsAt && endsAt > x.startsAt);
        if (clash) continue;
        seen.add(time);
        out.push({ day, time, startsAt, endsAt, locationId: b.locationId });
      }
    }
  }
  return out.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

/** ¿Está dentro de algún bloque de urgencias en este momento? */
export function isOpenNow(blocks: Pick<WeeklyBlock, "weekday" | "startTime" | "endTime">[], weekday: number, minutes: number): boolean {
  return blocks.some((b) => {
    if (b.weekday !== weekday) return false;
    const s = timeToMinutes(b.startTime);
    const e = timeToMinutes(b.endTime);
    // Soporta bloques que cruzan medianoche (ej. 20:00 - 02:00) y 24h (00:00 - 24:00)
    if (e > s) return minutes >= s && minutes < e;
    return minutes >= s || minutes < e;
  });
}
