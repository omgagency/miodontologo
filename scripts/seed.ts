/**
 * Datos base: ciudades piloto, especialidades, planes y super admin.
 * Uso: npm run db:seed   (idempotente: se puede correr varias veces)
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { cities, plans, specialties, users, type PlanFeatures } from "../src/db/schema";
import { hashPassword } from "../src/lib/password";

const CITIES = [
  { slug: "madrid", name: "Madrid", department: "Cundinamarca", lat: 4.7325, lng: -74.2642 },
  { slug: "funza", name: "Funza", department: "Cundinamarca", lat: 4.7163, lng: -74.2116 },
  { slug: "mosquera", name: "Mosquera", department: "Cundinamarca", lat: 4.7059, lng: -74.2302 },
];

const SPECIALTIES = [
  ["odontologo", "Odontología general", "Odontólogo", "Odontólogos", "Consultas, limpiezas, resinas y tratamientos generales."],
  ["ortodoncista", "Ortodoncia", "Ortodoncista", "Ortodoncistas", "Brackets, alineadores y corrección de la mordida."],
  ["endodoncista", "Endodoncia", "Endodoncista", "Endodoncistas", "Tratamientos de conducto y dolor dental."],
  ["implantologo", "Implantes dentales", "Implantólogo", "Implantólogos", "Implantes y reemplazo de dientes perdidos."],
  ["odontopediatra", "Odontopediatría", "Odontopediatra", "Odontopediatras", "Odontología para bebés, niños y adolescentes."],
  ["periodoncista", "Periodoncia", "Periodoncista", "Periodoncistas", "Encías, sangrado y enfermedad periodontal."],
  ["rehabilitador-oral", "Rehabilitación oral", "Rehabilitador oral", "Rehabilitadores orales", "Coronas, prótesis y rehabilitación de la boca."],
  ["estetica-dental", "Estética dental", "Odontólogo estético", "Odontólogos estéticos", "Diseño de sonrisa, blanqueamiento y carillas."],
  ["cirujano-oral", "Cirugía oral", "Cirujano oral", "Cirujanos orales", "Extracciones, cordales y cirugía maxilofacial."],
  ["radiologo-oral", "Radiología oral", "Radiólogo oral", "Radiólogos orales", "Radiografías, tomografías y diagnóstico por imagen dental."],
] as const;

const base: PlanFeatures = {
  booking: true,
  urgencias: true, // Al inicio, urgencias para todos los planes
  whatsappReminders: false,
  reviews: false,
  stats: false,
  featured: false,
  multiLocation: false,
  clinic: false,
  integrations: false,
  maxLocations: 1,
};

const PLANS = [
  { code: "basico", name: "Básico", description: "Perfil, agenda y reservas en línea.", features: base, sort: 1 },
  {
    code: "intermedio",
    name: "Intermedio",
    description: "Todo lo del Básico + recordatorios por WhatsApp, reseñas y estadísticas.",
    features: { ...base, whatsappReminders: true, reviews: true, stats: true },
    sort: 2,
  },
  {
    code: "full",
    name: "Full",
    description: "Todo lo del Intermedio + perfil destacado, varias sedes, clínica e integraciones.",
    features: { ...base, whatsappReminders: true, reviews: true, stats: true, featured: true, multiLocation: true, clinic: true, integrations: true, maxLocations: 10 },
    sort: 3,
  },
];

async function main() {
  for (const c of CITIES) {
    await db.insert(cities).values(c).onConflictDoNothing({ target: cities.slug });
  }
  let i = 0;
  for (const [slug, name, professional, professionalPlural, description] of SPECIALTIES) {
    await db
      .insert(specialties)
      .values({ slug, name, professional, professionalPlural, description, sort: i++ })
      .onConflictDoNothing({ target: specialties.slug });
  }
  for (const p of PLANS) {
    // Precios pendientes de definir por Diego: quedan en 0 y se editan desde super admin
    await db.insert(plans).values({ ...p, monthlyPriceCop: 0 }).onConflictDoNothing({ target: plans.code });
  }

  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (email && password) {
    const [existing] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (!existing) {
      await db.insert(users).values({
        email: email.toLowerCase(),
        name: "Super admin",
        passwordHash: await hashPassword(password),
        role: "super_admin",
      });
      console.log(`Super admin creado: ${email}`);
    }
  } else {
    console.log("SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD vacíos: no se creó super admin.");
  }
  console.log("Datos base listos.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
