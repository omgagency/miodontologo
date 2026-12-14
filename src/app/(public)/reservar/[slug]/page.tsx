import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPatient } from "@/lib/auth";
import { getProviderProfile } from "@/lib/queries";
import { cityLabel, displayName } from "@/lib/format";
import { profilePath } from "@/lib/site";
import { todayBogota } from "@/lib/time";
import { BookingFlow } from "./BookingFlow";

export const metadata: Metadata = { title: "Reservar cita", robots: { index: false } };

export default async function Page({ params, searchParams }: PageProps<"/reservar/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const data = await getProviderProfile(slug);
  if (!data || !data.provider.acceptsOnlineBooking) notFound();
  const patient = await getPatient();
  const p = data.provider;
  const services = data.services.filter((s) => s.bookable);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <BookingFlow
        provider={{ id: p.id, slug: p.slug, name: displayName(p), href: profilePath(p), photoUrl: p.photoUrl, autoConfirm: p.autoConfirm }}
        services={services.map((s) => ({ id: s.id, name: s.name, priceCop: s.priceCop, durationMin: s.durationMin, description: s.description }))}
        locations={data.locations.map((l) => ({ id: l.loc.id, name: l.loc.name, address: `${l.loc.address} · ${cityLabel(l.city)}` }))}
        today={todayBogota()}
        initial={{ serviceId: Number(one(sp.servicio)) || null, startsAt: one(sp.inicio) ?? null, day: one(sp.dia) ?? null }}
        patient={patient ? { name: patient.name ?? "", phone: patient.phone } : null}
      />
    </div>
  );
}
