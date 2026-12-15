import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  appointments,
  cities,
  locations,
  plans,
  providers,
  reviews,
  services,
} from "@/db/schema";
import { getPatient } from "@/lib/auth";
import { cityLabel, displayName, formatCop } from "@/lib/format";
import { profilePath } from "@/lib/site";
import { formatDateTime } from "@/lib/time";
import { PatientLogin } from "./PatientLogin";
import { cancelMyAppointment, leaveReview, patientLogout } from "./actions";
import { Select } from "@/components/ui/Select";

export const metadata: Metadata = {
  title: "Mis citas",
  robots: { index: false },
};

const STATUS: Record<string, [string, string]> = {
  pending: ["Por confirmar", "bg-amber-50 text-amber-800"],
  confirmed: ["Confirmada", "bg-emerald-50 text-emerald-700"],
  cancelled: ["Cancelada", "bg-slate-100 text-slate-600"],
  completed: ["Atendida", "bg-brand-50 text-brand-700"],
  no_show: ["No asistió", "bg-slate-100 text-slate-600"],
};

export default async function Page({ searchParams }: PageProps<"/mis-citas">) {
  const me = await getPatient();
  if (!me)
    return (
      <div className="px-4 py-10">
        <PatientLogin />
      </div>
    );
  const sp = await searchParams;
  const nueva = Number(sp.nueva);
  const rows = await db
    .select({
      a: appointments,
      p: providers,
      s: services,
      loc: locations,
      city: cities,
      review: reviews,
      features: plans.features,
    })
    .from(appointments)
    .innerJoin(providers, eq(providers.id, appointments.providerId))
    .leftJoin(services, eq(services.id, appointments.serviceId))
    .leftJoin(locations, eq(locations.id, appointments.locationId))
    .leftJoin(cities, eq(cities.id, locations.cityId))
    .leftJoin(reviews, eq(reviews.appointmentId, appointments.id))
    .leftJoin(plans, eq(plans.id, providers.planId))
    .where(eq(appointments.patientId, me.id))
    .orderBy(desc(appointments.startsAt));
  const now = new Date();
  const created = rows.find((r) => r.a.id === nueva);
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Mis citas</h1>
        <form action={patientLogout}>
          <button className="link text-sm">Salir</button>
        </form>
      </div>
      <p className="text-sm text-slate-600">
        {me.name} · {me.phone}
      </p>
      {created && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="font-semibold text-emerald-900">
            {created.a.status === "confirmed"
              ? "¡Tu cita quedó confirmada!"
              : "¡Solicitud enviada! El consultorio confirmará tu cita."}
          </p>
          <p className="text-sm text-emerald-900/80">
            {displayName(created.p)} · {formatDateTime(created.a.startsAt)}. Te
            enviaremos un recordatorio por WhatsApp.
          </p>
        </div>
      )}
      {rows.length === 0 && (
        <p className="card p-6 text-sm text-slate-600">Aún no tienes citas.</p>
      )}
      {rows.map(({ a, p, s, loc, city, review, features }) => {
        const [label, cls] = STATUS[a.status];
        const upcoming =
          a.startsAt > now && ["pending", "confirmed"].includes(a.status);
        return (
          <article key={a.id} className="card space-y-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href={profilePath(p)}
                className="font-semibold hover:text-brand-700"
              >
                {displayName(p)}
              </Link>
              <span className={`badge ${cls}`}>{label}</span>
            </div>
            <p className="text-sm">🗓 {formatDateTime(a.startsAt)}</p>
            {s && (
              <p className="text-sm text-slate-600">
                {s.name} · {formatCop(a.priceCop)}
              </p>
            )}
            {loc && city && (
              <p className="text-sm text-slate-600">
                📍 {loc.address}, {cityLabel(city)}
              </p>
            )}
            {upcoming && (
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href={`/reservar/${p.slug}${s ? `?servicio=${s.id}` : ""}`}
                  className="btn-secondary btn-sm"
                >
                  Reservar otra cita
                </Link>
                <form action={cancelMyAppointment}>
                  <input type="hidden" name="id" value={a.id} />
                  <button className="btn-danger btn-sm">Cancelar cita</button>
                </form>
              </div>
            )}
            {a.status === "completed" &&
              !review &&
              features?.reviews !== false && (
                <form
                  action={leaveReview}
                  className="space-y-2 rounded-lg bg-slate-50 p-3"
                >
                  <input type="hidden" name="id" value={a.id} />
                  <p className="text-sm font-medium">
                    ¿Cómo te fue? Tu opinión ayuda a otros pacientes.
                  </p>
                  <Select
                    name="rating"
                    className="input w-auto"
                    defaultValue="5"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {"★".repeat(n)} ({n})
                      </option>
                    ))}
                  </Select>
                  <textarea
                    name="comment"
                    className="input"
                    rows={2}
                    maxLength={1000}
                    placeholder="Cuéntanos sobre la atención (opcional)"
                  />
                  <button className="btn-primary btn-sm">
                    Publicar opinión
                  </button>
                </form>
              )}
            {review && (
              <p className="text-xs text-slate-500">
                Tu opinión: {"★".repeat(review.rating)}
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
