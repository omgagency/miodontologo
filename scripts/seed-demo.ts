/**
 * Datos de demostración (perfiles ficticios marcados como demo) para ver la plataforma funcionando.
 * Se pueden borrar desde super admin > Ajustes > "Eliminar datos demo".
 * Uso: npm run db:seed:demo
 */
import "dotenv/config";
import { eq, inArray } from "drizzle-orm";
import { db } from "../src/db";
import {
  appointments,
  attentionRecords,
  cities,
  locations,
  patients,
  plans,
  providerMembers,
  providerSpecialties,
  providers,
  reviews,
  schedules,
  services,
  specialties,
  users,
} from "../src/db/schema";
import { hashPassword } from "../src/lib/password";
import { addDays, bogotaToDate, todayBogota } from "../src/lib/time";

type Demo = {
  slug: string;
  type: "dentist" | "clinic";
  honorific?: string;
  name: string;
  headline: string;
  city: string;
  address: string;
  neighborhood: string;
  lat: number;
  lng: number;
  specs: string[];
  plan: string;
  urgencias: boolean;
  clinic?: string;
  services: [string, number | null, number, string?][];
};

const DEMOS: Demo[] = [
  {
    slug: "clinica-sonrisa-sabana-demo",
    type: "clinic",
    name: "Clínica Sonrisa Sabana (demo)",
    headline: "Clínica odontológica integral con urgencias",
    city: "funza",
    address: "Calle 15 # 12-30",
    neighborhood: "Centro",
    lat: 4.7171,
    lng: -74.2099,
    specs: ["odontologo", "ortodoncista", "implantologo", "estetica-dental"],
    plan: "full",
    urgencias: true,
    services: [
      ["Consulta de valoración", 60000, 30, "odontologo"],
      ["Limpieza y profilaxis", 90000, 45, "odontologo"],
      ["Urgencia odontológica", 80000, 30, "odontologo"],
      ["Blanqueamiento dental", 650000, 60, "estetica-dental"],
    ],
  },
  {
    slug: "dra-laura-gomez-demo",
    type: "dentist",
    honorific: "Dra.",
    name: "Laura Gómez (demo)",
    headline: "Ortodoncista · Brackets y alineadores",
    city: "funza",
    address: "Calle 15 # 12-30, Cons. 201",
    neighborhood: "Centro",
    lat: 4.7171,
    lng: -74.2099,
    specs: ["ortodoncista"],
    plan: "full",
    urgencias: false,
    clinic: "clinica-sonrisa-sabana-demo",
    services: [
      ["Valoración de ortodoncia", 70000, 30, "ortodoncista"],
      ["Control de brackets", 120000, 30, "ortodoncista"],
    ],
  },
  {
    slug: "dr-andres-rojas-demo",
    type: "dentist",
    honorific: "Dr.",
    name: "Andrés Rojas (demo)",
    headline: "Implantólogo y rehabilitador oral",
    city: "funza",
    address: "Calle 15 # 12-30, Cons. 203",
    neighborhood: "Centro",
    lat: 4.7171,
    lng: -74.2099,
    specs: ["implantologo", "rehabilitador-oral"],
    plan: "full",
    urgencias: false,
    clinic: "clinica-sonrisa-sabana-demo",
    services: [
      ["Valoración de implantes", 80000, 30, "implantologo"],
      ["Corona en porcelana", 900000, 60, "rehabilitador-oral"],
    ],
  },
  {
    slug: "dr-camilo-herrera-demo",
    type: "dentist",
    honorific: "Dr.",
    name: "Camilo Herrera (demo)",
    headline: "Odontólogo general · Urgencias 24 horas",
    city: "madrid",
    address: "Carrera 5 # 8-42",
    neighborhood: "Centro",
    lat: 4.7331,
    lng: -74.2647,
    specs: ["odontologo", "endodoncista"],
    plan: "intermedio",
    urgencias: true,
    services: [
      ["Consulta general", 50000, 30, "odontologo"],
      ["Urgencia odontológica", 70000, 30, "odontologo"],
      ["Endodoncia unirradicular", 350000, 90, "endodoncista"],
      ["Resina", 120000, 45, "odontologo"],
    ],
  },
  {
    slug: "dra-valentina-cruz-demo",
    type: "dentist",
    honorific: "Dra.",
    name: "Valentina Cruz (demo)",
    headline: "Odontopediatra · Atención para niños",
    city: "mosquera",
    address: "Calle 3 # 2-15",
    neighborhood: "El Porvenir",
    lat: 4.7065,
    lng: -74.2315,
    specs: ["odontopediatra", "odontologo"],
    plan: "intermedio",
    urgencias: true,
    services: [
      ["Primera consulta infantil", 60000, 30, "odontopediatra"],
      ["Sellantes", 80000, 30, "odontopediatra"],
      ["Aplicación de flúor", 45000, 20, "odontopediatra"],
    ],
  },
  {
    slug: "dr-jorge-pinzon-demo",
    type: "dentist",
    honorific: "Dr.",
    name: "Jorge Pinzón (demo)",
    headline: "Periodoncista",
    city: "mosquera",
    address: "Carrera 4 # 6-20",
    neighborhood: "Centro",
    lat: 4.7052,
    lng: -74.2291,
    specs: ["periodoncista"],
    plan: "basico",
    urgencias: false,
    services: [
      ["Valoración periodontal", 70000, 30, "periodoncista"],
      ["Raspaje y alisado radicular", 250000, 60, "periodoncista"],
    ],
  },
];

const COMMENTS = [
  [5, "Excelente atención, muy puntual y amable."],
  [5, "Me explicaron todo el tratamiento con calma. Muy recomendado."],
  [4, "Buena atención, el consultorio es muy limpio."],
  [5, "Me atendieron una urgencia un domingo. ¡Gracias!"],
] as const;

async function main() {
  const cityRows = await db.select().from(cities);
  const specRows = await db.select().from(specialties);
  const planRows = await db.select().from(plans);
  if (!cityRows.length) throw new Error("Primero corre npm run db:seed");

  const slugToId = new Map<string, number>();
  const today = todayBogota();
  const paidUntil = addDays(today, 30);

  for (const d of DEMOS) {
    const [exists] = await db.select().from(providers).where(eq(providers.slug, d.slug));
    if (exists) {
      slugToId.set(d.slug, exists.id);
      continue;
    }
    const [p] = await db
      .insert(providers)
      .values({
        type: d.type,
        slug: d.slug,
        name: d.name,
        honorific: d.honorific ?? null,
        headline: d.headline,
        bio: `${d.headline}. Perfil de demostración: los datos son ficticios.`,
        phone: "6015550000",
        whatsapp: "3001234567",
        status: "active",
        planId: planRows.find((x) => x.code === d.plan)!.id,
        paidUntil,
        featured: d.plan === "full",
        urgenciasEnabled: d.urgencias,
        clinicId: d.clinic ? slugToId.get(d.clinic) : null,
        rethus: "DEMO",
        verifiedAt: new Date(),
        isDemo: true,
      })
      .returning();
    slugToId.set(d.slug, p.id);
    const city = cityRows.find((c) => c.slug === d.city)!;
    const [loc] = await db
      .insert(locations)
      .values({ providerId: p.id, name: "Consultorio principal", address: d.address, neighborhood: d.neighborhood, cityId: city.id, lat: d.lat, lng: d.lng })
      .returning();
    for (const s of d.specs) {
      await db.insert(providerSpecialties).values({ providerId: p.id, specialtyId: specRows.find((x) => x.slug === s)!.id });
    }
    let sort = 0;
    for (const [name, price, dur, spec] of d.services) {
      await db.insert(services).values({ providerId: p.id, name, priceCop: price, durationMin: dur, specialtyId: specRows.find((x) => x.slug === spec)?.id, sort: sort++ });
    }
    // Lunes a viernes 8-12 y 14-18, sábados 8-12
    for (const wd of [1, 2, 3, 4, 5]) {
      await db.insert(schedules).values([
        { providerId: p.id, locationId: loc.id, weekday: wd, startTime: "08:00", endTime: "12:00", slotMinutes: 30 },
        { providerId: p.id, locationId: loc.id, weekday: wd, startTime: "14:00", endTime: "18:00", slotMinutes: 30 },
      ]);
    }
    await db.insert(schedules).values({ providerId: p.id, locationId: loc.id, weekday: 6, startTime: "08:00", endTime: "12:00", slotMinutes: 30 });
    if (d.urgencias) {
      for (const wd of [0, 1, 2, 3, 4, 5, 6]) {
        await db.insert(schedules).values({ providerId: p.id, kind: "urgencias", weekday: wd, startTime: "00:00", endTime: "24:00" });
      }
    }
  }

  // Usuario demo para el panel del odontólogo (administra la clínica y sus especialistas)
  const demoEmail = "demo@miodontologo.co";
  const [u0] = await db.select().from(users).where(eq(users.email, demoEmail));
  if (!u0) {
    const [u] = await db.insert(users).values({ email: demoEmail, name: "Usuario demo", passwordHash: await hashPassword("demo1234"), role: "provider_admin" }).returning();
    await db.insert(providerMembers).values({ userId: u.id, providerId: slugToId.get("clinica-sonrisa-sabana-demo")! });
    const [u2] = await db.insert(users).values({ email: "camilo.demo@miodontologo.co", name: "Camilo demo", passwordHash: await hashPassword("demo1234"), role: "provider_admin" }).returning();
    await db.insert(providerMembers).values({ userId: u2.id, providerId: slugToId.get("dr-camilo-herrera-demo")! });
  }

  // Citas pasadas completadas con reseñas verificadas
  const ids = [...slugToId.values()];
  const existingReviews = await db.select({ id: reviews.id }).from(reviews).where(inArray(reviews.providerId, ids));
  if (existingReviews.length === 0) {
    let n = 0;
    for (const id of ids) {
      const [svc] = await db.select().from(services).where(eq(services.providerId, id)).limit(1);
      for (const [rating, comment] of COMMENTS.slice(0, 2 + (id % 3))) {
        n++;
        const phone = `+57300000${String(1000 + n).slice(-4)}`;
        const [pat] = await db
          .insert(patients)
          .values({ phone, name: `Paciente demo ${n}`, phoneVerifiedAt: new Date(), dataConsentAt: new Date(), dataConsentVersion: "2026-12" })
          .onConflictDoNothing()
          .returning();
        if (!pat) continue;
        const day = addDays(today, -n);
        const [appt] = await db
          .insert(appointments)
          .values({ providerId: id, serviceId: svc.id, patientId: pat.id, startsAt: bogotaToDate(day, "09:00"), endsAt: bogotaToDate(day, "09:30"), status: "completed", priceCop: svc.priceCop })
          .returning();
        await db.insert(attentionRecords).values({ appointmentId: appt.id, serviceDone: svc.name, note: "Atención de demostración", amountCop: svc.priceCop });
        await db.insert(reviews).values({ appointmentId: appt.id, providerId: id, patientId: pat.id, rating, comment });
      }
      const agg = await db.select().from(reviews).where(eq(reviews.providerId, id));
      await db
        .update(providers)
        .set({ ratingAvg: agg.reduce((a, r) => a + r.rating, 0) / agg.length, ratingCount: agg.length })
        .where(eq(providers.id, id));
    }
  }
  console.log("Datos demo listos. Panel demo: demo@miodontologo.co / demo1234");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
