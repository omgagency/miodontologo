import { describe, expect, it } from "vitest";
import { computeSlots, isOpenNow } from "../src/lib/availability";
import { bogotaToDate, bogotaTime, bogotaDay } from "../src/lib/time";

describe("time", () => {
  it("convierte hora de Colombia a UTC (UTC-5)", () => {
    const d = bogotaToDate("2026-12-15", "08:00");
    expect(d.toISOString()).toBe("2026-12-15T13:00:00.000Z");
    expect(bogotaTime(d)).toBe("08:00");
    expect(bogotaDay(new Date("2026-12-15T03:00:00Z"))).toBe("2026-12-14");
  });
});

describe("computeSlots", () => {
  const blocks = [{ weekday: 2, startTime: "08:00", endTime: "10:00", slotMinutes: 30, locationId: null }];
  const now = new Date("2026-12-01T00:00:00Z");

  it("genera turnos dentro del horario", () => {
    // 2026-12-15 es martes (weekday 2)
    const slots = computeSlots({ fromDay: "2026-12-15", days: 1, blocks, busy: [], durationMin: 30, now });
    expect(slots.map((s) => s.time)).toEqual(["08:00", "08:30", "09:00", "09:30"]);
  });

  it("respeta la duración del servicio y citas ocupadas", () => {
    const busy = [{ startsAt: bogotaToDate("2026-12-15", "08:30"), endsAt: bogotaToDate("2026-12-15", "09:00") }];
    const slots = computeSlots({ fromDay: "2026-12-15", days: 1, blocks, busy, durationMin: 60, now });
    expect(slots.map((s) => s.time)).toEqual(["09:00"]);
  });

  it("no ofrece turnos en el pasado ni sin antelación", () => {
    const n = bogotaToDate("2026-12-15", "08:10");
    const slots = computeSlots({ fromDay: "2026-12-15", days: 1, blocks, busy: [], durationMin: 30, now: n, minLeadMinutes: 60 });
    expect(slots.map((s) => s.time)).toEqual(["09:30"]);
  });
});

describe("isOpenNow", () => {
  it("maneja bloques que cruzan medianoche", () => {
    const b = [{ weekday: 5, startTime: "20:00", endTime: "02:00" }];
    expect(isOpenNow(b, 5, 21 * 60)).toBe(true);
    expect(isOpenNow(b, 5, 19 * 60)).toBe(false);
  });
});
