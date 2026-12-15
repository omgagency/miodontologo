import "server-only";
import { and, asc, desc, eq, gte, inArray, isNull, lt, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  cities,
  locations,
  plans,
  providerSpecialties,
  providers,
  reviews,
  schedules,
  services,
  specialties,
  timeOff,
  type PlanFeatures,
} from "@/db/schema";
import { computeSlots, isOpenNow, type Slot } from "./availability";
import { distanceKm } from "./geo";
import { bogotaParts, todayBogota } from "./time";

/** Un perfil es visible si está activo y su pago no ha vencido (sin fecha = cortesía / piloto). */
export const visibleProvider = () =>
  and(eq(providers.status, "active"), or(isNull(providers.paidUntil), gte(providers.paidUntil, todayBogota())));

export async function getActiveCities() {
  return db.select().from(cities).where(eq(cities.active, true)).orderBy(asc(cities.name));
}
export async function getActiveSpecialties() {
  return db.select().from(specialties).where(eq(specialties.active, true)).orderBy(asc(specialties.sort));
}
export async function getCityBySlug(slug: string) {
  const [c] = await db.select().from(cities).where(and(eq(cities.slug, slug), eq(cities.active, true)));
  return c ?? null;
}
export async function getSpecialtyBySlug(slug: string) {
  const [s] = await db.select().from(specialties).where(and(eq(specialties.slug, slug), eq(specialties.active, true)));
  return s ?? null;
}

export type SearchFilters = {
  cityId?: number;
  specialtyId?: number;
  /** "General" (odontologo) muestra a todos */
  includeAllForGeneral?: boolean;
  lat?: number;
  lng?: number;
  minRating?: number;
  urgenciasOnly?: boolean;
  openNow?: boolean;
  sort?: "relevancia" | "distancia" | "calificacion";
  type?: "dentist" | "clinic";
};

export type SearchResult = Awaited<ReturnType<typeof searchProviders>>[number];

export async function searchProviders(f: SearchFilters) {
  const conds = [visibleProvider(), eq(locations.active, true)];
  if (f.cityId) conds.push(eq(locations.cityId, f.cityId));
  if (f.urgenciasOnly || f.openNow) conds.push(eq(providers.urgenciasEnabled, true));
  if (f.minRating) conds.push(gte(providers.ratingAvg, f.minRating));
  if (f.type) conds.push(eq(providers.type, f.type));
  if (f.specialtyId && !f.includeAllForGeneral) {
    conds.push(
      inArray(
        providers.id,
        db.select({ id: providerSpecialties.providerId }).from(providerSpecialties).where(eq(providerSpecialties.specialtyId, f.specialtyId)),
      ),
    );
  }

  const rows = await db
    .select({
      provider: providers,
      location: locations,
      city: cities,
      planFeatures: plans.features,
    })
    .from(providers)
    .innerJoin(locations, eq(locations.providerId, providers.id))
    .innerJoin(cities, eq(cities.id, locations.cityId))
    .leftJoin(plans, eq(plans.id, providers.planId))
    .where(and(...conds));

  // Agrupar sedes por perfil
  const map = new Map<number, { provider: typeof providers.$inferSelect; features: PlanFeatures | null; locations: { loc: typeof locations.$inferSelect; city: typeof cities.$inferSelect; km: number | null }[] }>();
  for (const r of rows) {
    const km =
      f.lat != null && f.lng != null && r.location.lat != null && r.location.lng != null
        ? distanceKm(f.lat, f.lng, r.location.lat, r.location.lng)
        : null;
    const entry = map.get(r.provider.id) ?? { provider: r.provider, features: r.planFeatures, locations: [] };
    entry.locations.push({ loc: r.location, city: r.city, km });
    map.set(r.provider.id, entry);
  }
  const ids = [...map.keys()];
  if (ids.length === 0) return [];

  const [specRows, urgRows, svcRows, clinicRows] = await Promise.all([
    db
      .select({ providerId: providerSpecialties.providerId, name: specialties.name, slug: specialties.slug })
      .from(providerSpecialties)
      .innerJoin(specialties, eq(specialties.id, providerSpecialties.specialtyId))
      .where(inArray(providerSpecialties.providerId, ids)),
    db.select().from(schedules).where(and(inArray(schedules.providerId, ids), eq(schedules.kind, "urgencias"))),
    db
      .select({ providerId: services.providerId, price: services.priceCop, name: services.name })
      .from(services)
      .where(and(inArray(services.providerId, ids), eq(services.active, true))),
    db
      .select({ id: providers.id, name: providers.name, slug: providers.slug })
      .from(providers)
      .where(inArray(providers.id, [...map.values()].map((m) => m.provider.clinicId).filter((x): x is number => x != null).concat(-1))),
  ]);

  const now = bogotaParts(new Date());
  const minutes = now.hours * 60 + now.minutes;

  let results = [...map.values()].map((m) => {
    const locs = m.locations.sort((a, b) => (a.km ?? 0) - (b.km ?? 0));
    const urg = urgRows.filter((u) => u.providerId === m.provider.id);
    const prices = svcRows.filter((s) => s.providerId === m.provider.id && s.price != null).map((s) => s.price!);
    const urgenciasActive = m.provider.urgenciasEnabled && (m.features?.urgencias ?? true);
    return {
      ...m.provider,
      featuredActive: m.provider.featured && (m.features?.featured ?? false),
      specialties: specRows.filter((s) => s.providerId === m.provider.id),
      locations: locs,
      distanceKm: locs[0]?.km ?? null,
      urgenciasActive,
      openNow: urgenciasActive && isOpenNow(urg, now.weekday, minutes),
      fromPrice: prices.length ? Math.min(...prices) : null,
      clinic: clinicRows.find((c) => c.id === m.provider.clinicId) ?? null,
    };
  });

  if (f.openNow) results = results.filter((r) => r.openNow);

  const sort = f.sort ?? (f.lat != null ? "distancia" : "relevancia");
  results.sort((a, b) => {
    if (sort === "distancia") return (a.distanceKm ?? 9e9) - (b.distanceKm ?? 9e9);
    if (sort === "calificacion") return b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount;
    // Relevancia: destacados (plan Full) primero, luego calificación y número de reseñas
    return Number(b.featuredActive) - Number(a.featuredActive) || b.ratingAvg * Math.log2(2 + b.ratingCount) - a.ratingAvg * Math.log2(2 + a.ratingCount);
  });
  return results;
}

export async function getProviderProfile(slug: string) {
  const [row] = await db
    .select({ provider: providers, features: plans.features, planName: plans.name })
    .from(providers)
    .leftJoin(plans, eq(plans.id, providers.planId))
    .where(and(eq(providers.slug, slug), visibleProvider()));
  if (!row) return null;
  const p = row.provider;
  const [locs, svcs, specs, revs, urg, members, clinic] = await Promise.all([
    db
      .select({ loc: locations, city: cities })
      .from(locations)
      .innerJoin(cities, eq(cities.id, locations.cityId))
      .where(and(eq(locations.providerId, p.id), eq(locations.active, true))),
    db.select().from(services).where(and(eq(services.providerId, p.id), eq(services.active, true))).orderBy(asc(services.sort), asc(services.id)),
    db
      .select({ id: specialties.id, name: specialties.name, slug: specialties.slug, professional: specialties.professional, professionalPlural: specialties.professionalPlural })
      .from(providerSpecialties)
      .innerJoin(specialties, eq(specialties.id, providerSpecialties.specialtyId))
      .where(eq(providerSpecialties.providerId, p.id)),
    db
      .select()
      .from(reviews)
      .where(and(eq(reviews.providerId, p.id), eq(reviews.status, "published")))
      .orderBy(desc(reviews.createdAt))
      .limit(30),
    db.select().from(schedules).where(and(eq(schedules.providerId, p.id), eq(schedules.kind, "urgencias"))),
    p.type === "clinic"
      ? db.select().from(providers).where(and(eq(providers.clinicId, p.id), visibleProvider()))
      : Promise.resolve([]),
    p.clinicId
      ? db.select({ name: providers.name, slug: providers.slug }).from(providers).where(eq(providers.id, p.clinicId))
      : Promise.resolve([]),
  ]);
  const features = row.features;
  const now = bogotaParts(new Date());
  const urgenciasActive = p.urgenciasEnabled && (features?.urgencias ?? true);
  return {
    provider: p,
    features,
    locations: locs,
    services: svcs,
    specialties: specs,
    reviews: features?.reviews === false ? [] : revs,
    reviewsEnabled: features?.reviews ?? false,
    urgencySchedule: urg,
    urgenciasActive,
    openNow: urgenciasActive && isOpenNow(urg, now.weekday, now.hours * 60 + now.minutes),
    members,
    clinic: clinic[0] ?? null,
  };
}

/** Horarios disponibles para reservar (los próximos `days` días). */
export async function getAvailableSlots(providerId: number, durationMin: number, fromDay: string, days: number, locationId?: number | null): Promise<Slot[]> {
  const startRange = new Date(`${fromDay}T00:00:00-05:00`);
  const endRange = new Date(startRange.getTime() + (days + 1) * 86400_000);
  const [blocks, busyAppts, offs] = await Promise.all([
    db.select().from(schedules).where(and(eq(schedules.providerId, providerId), eq(schedules.kind, "agenda"))),
    db
      .select({ startsAt: appointments.startsAt, endsAt: appointments.endsAt })
      .from(appointments)
      .where(
        and(
          eq(appointments.providerId, providerId),
          ne(appointments.status, "cancelled"),
          lt(appointments.startsAt, endRange),
          gte(appointments.endsAt, startRange),
        ),
      ),
    db
      .select({ startsAt: timeOff.startsAt, endsAt: timeOff.endsAt })
      .from(timeOff)
      .where(and(eq(timeOff.providerId, providerId), lt(timeOff.startsAt, endRange), gte(timeOff.endsAt, startRange))),
  ]);
  return computeSlots({ fromDay, days, blocks, busy: [...busyAppts, ...offs], durationMin, locationId });
}

/** Recalcula promedio y número de reseñas publicadas. */
export async function refreshRating(providerId: number) {
  const [agg] = await db
    .select({ avg: sql<number>`coalesce(avg(${reviews.rating}), 0)::float`, n: sql<number>`count(*)::int` })
    .from(reviews)
    .where(and(eq(reviews.providerId, providerId), eq(reviews.status, "published")));
  await db.update(providers).set({ ratingAvg: agg.avg, ratingCount: agg.n }).where(eq(providers.id, providerId));
}

/** Próximo horario disponible para cada perfil (según su servicio más corto). */
export async function nextSlots(providerIds: number[], days = 14): Promise<Map<number, Date>> {
  const out = new Map<number, Date>();
  if (!providerIds.length) return out;
  const svc = await db
    .select({ providerId: services.providerId, d: sql<number>`min(${services.durationMin})::int` })
    .from(services)
    .where(and(inArray(services.providerId, providerIds), eq(services.active, true), eq(services.bookable, true)))
    .groupBy(services.providerId);
  const today = todayBogota();
  await Promise.all(
    svc.map(async (s) => {
      const slots = await getAvailableSlots(s.providerId, s.d, today, days);
      if (slots[0]) out.set(s.providerId, slots[0].startsAt);
    }),
  );
  return out;
}
