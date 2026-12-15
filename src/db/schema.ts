/**
 * Modelo de datos de MiOdontólogo (fase 1).
 *
 * Principios:
 * - Multi-tenant: un "provider" es un odontólogo independiente o una clínica.
 *   Los odontólogos de una clínica son providers con clinicId apuntando a ella.
 * - Ciudades, especialidades y planes son datos (se administran desde super admin).
 * - Pensado para crecer: pagos en línea (payments), integraciones (integrations),
 *   historia clínica (fase 2) se cuelga de patients/appointments sin reescribir.
 */
import {
  pgTable,
  pgEnum,
  serial,
  integer,
  text,
  varchar,
  boolean,
  timestamp,
  date,
  doublePrecision,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
  smallint,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["super_admin", "provider_admin"]);
export const providerTypeEnum = pgEnum("provider_type", ["dentist", "clinic"]);
export const providerStatusEnum = pgEnum("provider_status", [
  "pending",
  "active",
  "paused",
  "rejected",
]);
export const billingCycleEnum = pgEnum("billing_cycle", ["monthly", "annual"]);
export const scheduleKindEnum = pgEnum("schedule_kind", ["agenda", "urgencias"]);
export const appointmentStatusEnum = pgEnum("appointment_status", [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
  "no_show",
]);
export const appointmentSourceEnum = pgEnum("appointment_source", [
  "web",
  "panel",
  "external",
]);
export const preRegStatusEnum = pgEnum("prereg_status", [
  "pending",
  "approved",
  "rejected",
]);
export const reviewStatusEnum = pgEnum("review_status", ["published", "hidden"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};

// ---------------------------------------------------------------------------
// Catálogos configurables desde super admin
// ---------------------------------------------------------------------------

export const cities = pgTable("cities", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  department: varchar("department", { length: 120 }).notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  active: boolean("active").default(true).notNull(),
  ...timestamps,
});

export const specialties = pgTable("specialties", {
  id: serial("id").primaryKey(),
  /** Slug de la profesión en la URL: /ortodoncista/funza */
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  /** Nombre de la especialidad: "Ortodoncia" */
  name: varchar("name", { length: 120 }).notNull(),
  /** Título del profesional en singular y plural: "Ortodoncista" / "Ortodoncistas" */
  professional: varchar("professional", { length: 120 }).notNull(),
  professionalPlural: varchar("professional_plural", { length: 120 }).notNull(),
  description: text("description"),
  sort: integer("sort").default(0).notNull(),
  active: boolean("active").default(true).notNull(),
  ...timestamps,
});

/** Funcionalidades que habilita cada plan. Se edita desde super admin. */
export type PlanFeatures = {
  booking: boolean;
  urgencias: boolean;
  whatsappReminders: boolean;
  reviews: boolean;
  stats: boolean;
  featured: boolean;
  multiLocation: boolean;
  clinic: boolean;
  integrations: boolean;
  maxLocations: number;
};

export const plans = pgTable("plans", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 40 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
  description: text("description"),
  /** Precio mensual en pesos colombianos. El anual se calcula como meses * annualMonths. */
  monthlyPriceCop: integer("monthly_price_cop").default(0).notNull(),
  /** Meses que se cobran en el plan anual (10 = 2 meses gratis). */
  annualMonths: smallint("annual_months").default(10).notNull(),
  features: jsonb("features").$type<PlanFeatures>().notNull(),
  sort: integer("sort").default(0).notNull(),
  active: boolean("active").default(true).notNull(),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// Usuarios internos (super admin y administradores de perfiles)
// ---------------------------------------------------------------------------

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 200 }).notNull().unique(),
  name: varchar("name", { length: 200 }).notNull(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  active: boolean("active").default(true).notNull(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// Odontólogos y clínicas
// ---------------------------------------------------------------------------

export const providers = pgTable(
  "providers",
  {
    id: serial("id").primaryKey(),
    type: providerTypeEnum("type").notNull(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    name: varchar("name", { length: 200 }).notNull(),
    /** "Dr." / "Dra." para odontólogos; vacío para clínicas */
    honorific: varchar("honorific", { length: 10 }),
    headline: varchar("headline", { length: 200 }),
    bio: text("bio"),
    photoUrl: text("photo_url"),
    gallery: jsonb("gallery").$type<string[]>().default([]).notNull(),
    phone: varchar("phone", { length: 30 }),
    whatsapp: varchar("whatsapp", { length: 30 }),
    email: varchar("email", { length: 200 }),
    website: text("website"),
    /** Registro profesional (ReTHUS / tarjeta profesional) validado manualmente */
    rethus: varchar("rethus", { length: 60 }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    /** Si pertenece a una clínica */
    clinicId: integer("clinic_id"),
    status: providerStatusEnum("status").default("pending").notNull(),
    planId: integer("plan_id").references(() => plans.id),
    billingCycle: billingCycleEnum("billing_cycle").default("monthly").notNull(),
    /** Pagado hasta (incluido). Si vence, el perfil deja de mostrarse. */
    paidUntil: date("paid_until"),
    featured: boolean("featured").default(false).notNull(),
    urgenciasEnabled: boolean("urgencias_enabled").default(false).notNull(),
    acceptsOnlineBooking: boolean("accepts_online_booking").default(true).notNull(),
    /** Si las reservas web quedan confirmadas de inmediato o requieren confirmación del consultorio */
    autoConfirm: boolean("auto_confirm").default(true).notNull(),
    /** Software o sistema que ya usa el odontólogo (levantamiento del piloto) */
    currentSoftware: varchar("current_software", { length: 120 }),
    ratingAvg: doublePrecision("rating_avg").default(0).notNull(),
    ratingCount: integer("rating_count").default(0).notNull(),
    isDemo: boolean("is_demo").default(false).notNull(),
    ...timestamps,
  },
  (t) => [index("providers_clinic_idx").on(t.clinicId), index("providers_status_idx").on(t.status)],
);

/** Qué usuarios administran qué perfiles (un usuario de clínica administra la clínica y sus odontólogos). */
export const providerMembers = pgTable(
  "provider_members",
  {
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    providerId: integer("provider_id")
      .references(() => providers.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.providerId] })],
);

export const providerSpecialties = pgTable(
  "provider_specialties",
  {
    providerId: integer("provider_id")
      .references(() => providers.id, { onDelete: "cascade" })
      .notNull(),
    specialtyId: integer("specialty_id")
      .references(() => specialties.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.providerId, t.specialtyId] })],
);

/** Sedes / consultorios. Un perfil puede tener varias (según plan). */
export const locations = pgTable(
  "locations",
  {
    id: serial("id").primaryKey(),
    providerId: integer("provider_id")
      .references(() => providers.id, { onDelete: "cascade" })
      .notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    address: varchar("address", { length: 240 }).notNull(),
    neighborhood: varchar("neighborhood", { length: 120 }),
    cityId: integer("city_id")
      .references(() => cities.id)
      .notNull(),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    phone: varchar("phone", { length: 30 }),
    active: boolean("active").default(true).notNull(),
    ...timestamps,
  },
  (t) => [index("locations_city_idx").on(t.cityId), index("locations_provider_idx").on(t.providerId)],
);

export const services = pgTable(
  "services",
  {
    id: serial("id").primaryKey(),
    providerId: integer("provider_id")
      .references(() => providers.id, { onDelete: "cascade" })
      .notNull(),
    specialtyId: integer("specialty_id").references(() => specialties.id),
    name: varchar("name", { length: 160 }).notNull(),
    description: text("description"),
    /** Precio en COP. null = "precio a convenir" */
    priceCop: integer("price_cop"),
    durationMin: integer("duration_min").default(30).notNull(),
    bookable: boolean("bookable").default(true).notNull(),
    active: boolean("active").default(true).notNull(),
    sort: integer("sort").default(0).notNull(),
    ...timestamps,
  },
  (t) => [index("services_provider_idx").on(t.providerId)],
);

/**
 * Horario semanal. kind = agenda (citas) o urgencias (cuándo atiende urgencias).
 * weekday: 0 = domingo ... 6 = sábado. Horas en hora de Colombia "HH:MM".
 */
export const schedules = pgTable(
  "schedules",
  {
    id: serial("id").primaryKey(),
    providerId: integer("provider_id")
      .references(() => providers.id, { onDelete: "cascade" })
      .notNull(),
    locationId: integer("location_id").references(() => locations.id, { onDelete: "cascade" }),
    kind: scheduleKindEnum("kind").default("agenda").notNull(),
    weekday: smallint("weekday").notNull(),
    startTime: varchar("start_time", { length: 5 }).notNull(),
    endTime: varchar("end_time", { length: 5 }).notNull(),
    slotMinutes: smallint("slot_minutes").default(30).notNull(),
  },
  (t) => [index("schedules_provider_idx").on(t.providerId)],
);

/** Bloqueos de agenda (vacaciones, congresos, días no laborables). */
export const timeOff = pgTable(
  "time_off",
  {
    id: serial("id").primaryKey(),
    providerId: integer("provider_id")
      .references(() => providers.id, { onDelete: "cascade" })
      .notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    reason: varchar("reason", { length: 200 }),
    ...timestamps,
  },
  (t) => [index("time_off_provider_idx").on(t.providerId)],
);

// ---------------------------------------------------------------------------
// Pacientes, citas, atenciones y reseñas
// ---------------------------------------------------------------------------

export const patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  /** Celular en formato E.164 (+573001234567). Identidad principal del paciente. */
  phone: varchar("phone", { length: 20 }).notNull().unique(),
  name: varchar("name", { length: 200 }),
  email: varchar("email", { length: 200 }),
  phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true }),
  /** Autorización de tratamiento de datos (Ley 1581 de 2012) */
  dataConsentAt: timestamp("data_consent_at", { withTimezone: true }),
  dataConsentVersion: varchar("data_consent_version", { length: 20 }),
  ...timestamps,
});

export const appointments = pgTable(
  "appointments",
  {
    id: serial("id").primaryKey(),
    providerId: integer("provider_id")
      .references(() => providers.id, { onDelete: "cascade" })
      .notNull(),
    locationId: integer("location_id").references(() => locations.id),
    serviceId: integer("service_id").references(() => services.id),
    patientId: integer("patient_id")
      .references(() => patients.id)
      .notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: appointmentStatusEnum("status").default("pending").notNull(),
    source: appointmentSourceEnum("source").default("web").notNull(),
    firstVisit: boolean("first_visit").default(false).notNull(),
    /** Motivo que escribe el paciente */
    patientNote: text("patient_note"),
    priceCop: integer("price_cop"),
    cancelReason: varchar("cancel_reason", { length: 240 }),
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    /** Id del evento en un sistema externo (Google Calendar, etc.) */
    externalRef: varchar("external_ref", { length: 200 }),
    ...timestamps,
  },
  (t) => [
    index("appointments_provider_start_idx").on(t.providerId, t.startsAt),
    index("appointments_patient_idx").on(t.patientId),
  ],
);

/**
 * Registro de atenciones: nota liviana por cita (servicio realizado, nota, valor).
 * NO es historia clínica oficial (Res. 1995 de 1999). La HC con odontograma es fase 2.
 */
export const attentionRecords = pgTable("attention_records", {
  id: serial("id").primaryKey(),
  appointmentId: integer("appointment_id")
    .references(() => appointments.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  serviceDone: varchar("service_done", { length: 200 }).notNull(),
  note: text("note"),
  amountCop: integer("amount_cop"),
  ...timestamps,
});

/** Reseñas: solo de citas completadas (verificadas). Una por cita. */
export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    appointmentId: integer("appointment_id")
      .references(() => appointments.id, { onDelete: "cascade" })
      .notNull()
      .unique(),
    providerId: integer("provider_id")
      .references(() => providers.id, { onDelete: "cascade" })
      .notNull(),
    patientId: integer("patient_id")
      .references(() => patients.id)
      .notNull(),
    rating: smallint("rating").notNull(),
    comment: text("comment"),
    reply: text("reply"),
    repliedAt: timestamp("replied_at", { withTimezone: true }),
    status: reviewStatusEnum("status").default("published").notNull(),
    ...timestamps,
  },
  (t) => [index("reviews_provider_idx").on(t.providerId)],
);

/** Códigos de verificación por WhatsApp (OTP). Se guarda solo el hash. */
export const otpCodes = pgTable(
  "otp_codes",
  {
    id: serial("id").primaryKey(),
    phone: varchar("phone", { length: 20 }).notNull(),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    attempts: smallint("attempts").default(0).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("otp_phone_idx").on(t.phone)],
);

// ---------------------------------------------------------------------------
// Operación del negocio (super admin)
// ---------------------------------------------------------------------------

/** Formulario público de preregistro. Validación manual antes de activar. */
export const preRegistrations = pgTable("pre_registrations", {
  id: serial("id").primaryKey(),
  type: providerTypeEnum("type").notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  email: varchar("email", { length: 200 }).notNull(),
  phone: varchar("phone", { length: 30 }).notNull(),
  cityName: varchar("city_name", { length: 120 }).notNull(),
  specialtiesText: text("specialties_text"),
  rethus: varchar("rethus", { length: 60 }),
  currentSoftware: varchar("current_software", { length: 120 }),
  message: text("message"),
  status: preRegStatusEnum("status").default("pending").notNull(),
  adminNote: text("admin_note"),
  providerId: integer("provider_id").references(() => providers.id),
  ...timestamps,
});

/** Pagos de suscripción. Fase 1: registro manual. Fase 2: pasarela de pagos. */
export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    providerId: integer("provider_id")
      .references(() => providers.id, { onDelete: "cascade" })
      .notNull(),
    planId: integer("plan_id").references(() => plans.id),
    amountCop: integer("amount_cop").notNull(),
    months: smallint("months").notNull(),
    paidAt: date("paid_at").notNull(),
    periodEnd: date("period_end").notNull(),
    method: varchar("method", { length: 40 }).default("manual").notNull(),
    notes: text("notes"),
    recordedBy: integer("recorded_by").references(() => users.id),
    ...timestamps,
  },
  (t) => [index("payments_provider_idx").on(t.providerId)],
);

/**
 * Integraciones con sistemas externos como conectores enchufables.
 * kind: "ical_feed" (exportar agenda), "google_calendar", luego "dentalink", etc.
 */
export const integrations = pgTable(
  "integrations",
  {
    id: serial("id").primaryKey(),
    providerId: integer("provider_id")
      .references(() => providers.id, { onDelete: "cascade" })
      .notNull(),
    kind: varchar("kind", { length: 40 }).notNull(),
    config: jsonb("config").$type<Record<string, unknown>>().default({}).notNull(),
    enabled: boolean("enabled").default(true).notNull(),
    lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
    lastError: text("last_error"),
    ...timestamps,
  },
  (t) => [uniqueIndex("integrations_provider_kind_idx").on(t.providerId, t.kind)],
);

/** Registro de accesos y cambios relevantes (trazabilidad, Ley 1581). */
export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  patientId: integer("patient_id"),
  action: varchar("action", { length: 80 }).notNull(),
  entity: varchar("entity", { length: 60 }),
  entityId: integer("entity_id"),
  meta: jsonb("meta").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
