"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { confirmBooking, fetchSlots, sendCode } from "../actions";
import { formatCop } from "@/lib/format";
import { addDays, bogotaDay, formatDayLong, formatDayShort, formatTime } from "@/lib/time";

type Service = { id: number; name: string; priceCop: number | null; durationMin: number; description: string | null };
type Loc = { id: number; name: string; address: string };
type SlotDTO = { day: string; time: string; startsAt: string; locationId: number | null };

export const DRAFT_KEY = "mo_reserva";
export type Draft = {
  slug: string;
  providerName: string;
  serviceId: number | null;
  startsAt: string | null;
  locationId: number | null;
  firstVisit: boolean | null;
  note: string;
  name: string;
  phone: string;
  savedAt: number;
};

export function BookingFlow(props: {
  provider: { id: number; slug: string; name: string; href: string; photoUrl: string | null; autoConfirm: boolean };
  services: Service[];
  locations: Loc[];
  today: string;
  initial: { serviceId: number | null; startsAt: string | null; day: string | null };
  patient: { name: string; phone: string } | null;
}) {
  const { provider, services, locations, today } = props;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [restored, setRestored] = useState(false);

  const [locationId, setLocationId] = useState<number | null>(locations.length === 1 ? locations[0].id : null);
  const [serviceId, setServiceId] = useState<number | null>(props.initial.serviceId);
  const [startsAt, setStartsAt] = useState<string | null>(props.initial.startsAt);
  const [firstVisit, setFirstVisit] = useState<boolean | null>(null);
  const [note, setNote] = useState("");
  const [name, setName] = useState(props.patient?.name ?? "");
  const [phone, setPhone] = useState(props.patient?.phone.replace("+57", "") ?? "");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [devCode, setDevCode] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  const [weekStart, setWeekStart] = useState(props.initial.day ?? today);
  const [loaded, setLoaded] = useState<{ key: string; slots: SlotDTO[] } | null>(null);

  const service = services.find((s) => s.id === serviceId) ?? null;
  const duration = service?.durationMin ?? Math.min(...services.map((s) => s.durationMin), 30);

  // "Continúa tu reserva": recuperar borrador guardado en este navegador
  useEffect(() => {
    if (props.initial.serviceId || props.initial.startsAt) return;
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
      if (d && d.slug === provider.slug && Date.now() - d.savedAt < 7 * 86400_000) {
        // Restaurar el borrador después de hidratar (localStorage no existe en el servidor)
        /* eslint-disable react-hooks/set-state-in-effect */
        setServiceId(d.serviceId);
        if (d.startsAt && new Date(d.startsAt) > new Date()) setStartsAt(d.startsAt);
        setLocationId(d.locationId ?? null);
        setFirstVisit(d.firstVisit);
        setNote(d.note);
        if (!props.patient) {
          setName(d.name);
          setPhone(d.phone);
        }
        setRestored(true);
        /* eslint-enable react-hooks/set-state-in-effect */
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!serviceId && !startsAt) return;
    const draft: Draft = { slug: provider.slug, providerName: provider.name, serviceId, startsAt, locationId, firstVisit, note, name, phone, savedAt: Date.now() };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    window.dispatchEvent(new Event("mo_reserva_change"));
  }, [provider.slug, provider.name, serviceId, startsAt, locationId, firstVisit, note, name, phone]);

  const slotsKey = `${duration}|${weekStart}|${locationId}`;
  const slots = loaded?.key === slotsKey ? loaded.slots : null;
  useEffect(() => {
    let cancel = false;
    fetchSlots(provider.id, duration, weekStart, 7, locationId).then((s) => {
      if (!cancel) setLoaded({ key: slotsKey, slots: s });
    });
    return () => {
      cancel = true;
    };
  }, [provider.id, duration, weekStart, locationId, slotsKey]);

  // Al elegir el servicio, verificar que su duración quepa en el horario elegido
  function chooseService(svc: Service) {
    setError(null);
    setServiceId(svc.id);
    if (!startsAt) return;
    const iso = new Date(startsAt).toISOString();
    fetchSlots(provider.id, svc.durationMin, bogotaDay(new Date(startsAt)), 1, locationId).then((list) => {
      if (!list.some((x) => x.startsAt === iso)) {
        setStartsAt(null);
        setError(`"${svc.name}" dura ${svc.durationMin} minutos y no cabe en el horario elegido. Elige otro horario.`);
      }
    });
  }

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const needsLocation = locations.length > 1 && locationId == null;
  const step = needsLocation ? 0 : !startsAt ? 1 : !service ? 2 : firstVisit == null ? 3 : 4;
  const sameAsSession = props.patient && `+57${phone.replace(/\D/g, "").replace(/^57/, "")}` === props.patient.phone;

  function requestCode() {
    setError(null);
    start(async () => {
      const r = await sendCode(phone);
      if (!r.ok) return setError(r.error ?? "No se pudo enviar el código.");
      setCodeSent(true);
      setDevCode(r.devCode);
    });
  }

  function submit() {
    setError(null);
    start(async () => {
      const r = await confirmBooking({
        providerId: provider.id,
        serviceId: serviceId!,
        locationId: locationId ?? locations[0]?.id ?? null,
        startsAt: startsAt!,
        firstVisit: !!firstVisit,
        note,
        name,
        phone,
        email,
        code,
        consent: consent as true,
      });
      if (!r.ok) {
        setError(r.error);
        if (r.error.includes("horario")) setStartsAt(null);
        return;
      }
      localStorage.removeItem(DRAFT_KEY);
      router.push(`/mis-citas?nueva=${r.id}`);
    });
  }

  const summary = (
    <div className="card space-y-1 p-4 text-sm">
      <p className="font-semibold">{provider.name}</p>
      {startsAt && (
        <p>
          🗓 {formatDayLong(new Date(startsAt))}, {formatTime(new Date(startsAt))}{" "}
          <button className="link text-xs" onClick={() => setStartsAt(null)}>
            Cambiar
          </button>
        </p>
      )}
      {service && (
        <p>
          🦷 {service.name} · {formatCop(service.priceCop)}{" "}
          <button className="link text-xs" onClick={() => setServiceId(null)}>
            Cambiar
          </button>
        </p>
      )}
      {locationId && locations.length > 1 && <p>📍 {locations.find((l) => l.id === locationId)?.address}</p>}
      {firstVisit != null && (
        <p>
          {firstVisit ? "Primera visita" : "Ya es paciente"}{" "}
          <button className="link text-xs" onClick={() => setFirstVisit(null)}>
            Cambiar
          </button>
        </p>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Reservar cita</h1>
        <Link href={provider.href} className="link text-sm">
          Volver al perfil
        </Link>
      </div>
      {restored && <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">Continuamos tu reserva donde la dejaste.</p>}
      {summary}
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {step === 0 && (
        <section className="card p-4">
          <h2 className="font-semibold">¿En qué sede?</h2>
          <div className="mt-3 grid gap-2">
            {locations.map((l) => (
              <button key={l.id} onClick={() => setLocationId(l.id)} className="rounded-lg border border-slate-200 p-3 text-left hover:border-brand-400">
                <span className="block font-medium">{l.name}</span>
                <span className="block text-sm text-slate-600">{l.address}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="card p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Elige el horario</h2>
            <div className="flex gap-2">
              <button className="btn-secondary btn-sm" disabled={weekStart <= today} onClick={() => setWeekStart(addDays(weekStart, -7) < today ? today : addDays(weekStart, -7))}>
                ←
              </button>
              <button className="btn-secondary btn-sm" onClick={() => setWeekStart(addDays(weekStart, 7))}>
                →
              </button>
            </div>
          </div>
          {!slots ? (
            <p className="mt-4 text-sm text-slate-500">Cargando horarios…</p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {days.map((d) => {
                const list = slots.filter((s) => s.day === d);
                return (
                  <div key={d}>
                    <p className="text-center text-xs font-semibold text-slate-600 first-letter:uppercase">{formatDayShort(d)}</p>
                    <div className="mt-1 flex flex-col gap-1">
                      {list.length === 0 && <span className="text-center text-xs text-slate-400">—</span>}
                      {list.map((s) => (
                        <button
                          key={s.startsAt}
                          onClick={() => {
                            setError(null);
                            setStartsAt(s.startsAt);
                            if (s.locationId && !locationId) setLocationId(s.locationId);
                          }}
                          className="rounded-md bg-brand-50 px-2 py-1 text-sm font-medium text-brand-800 hover:bg-brand-100"
                        >
                          {s.time}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {step === 2 && (
        <section className="card p-4">
          <h2 className="font-semibold">¿Cuál es el motivo de la consulta?</h2>
          <div className="mt-3 grid gap-2">
            {services.map((s) => (
              <button key={s.id} onClick={() => chooseService(s)} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-left hover:border-brand-400">
                <span>
                  <span className="block font-medium">{s.name}</span>
                  <span className="block text-xs text-slate-500">
                    {s.durationMin} min{s.description ? ` · ${s.description}` : ""}
                  </span>
                </span>
                <span className="text-sm font-semibold">{formatCop(s.priceCop)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="card p-4">
          <h2 className="font-semibold">¿Es tu primera visita con {provider.name}?</h2>
          <div className="mt-3 flex gap-2">
            <button className="btn-secondary flex-1" onClick={() => setFirstVisit(true)}>
              Sí, primera vez
            </button>
            <button className="btn-secondary flex-1" onClick={() => setFirstVisit(false)}>
              No, ya soy paciente
            </button>
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="card space-y-3 p-4">
          <h2 className="font-semibold">Tus datos</h2>
          <div>
            <label className="label" htmlFor="note">
              Cuéntale brevemente el motivo (opcional)
            </label>
            <textarea id="note" className="input" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej: me duele una muela desde hace 3 días" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="name">
                Nombre completo del paciente
              </label>
              <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </div>
            <div>
              <label className="label" htmlFor="phone">
                Celular (WhatsApp)
              </label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-lg border border-r-0 border-slate-300 bg-slate-50 px-2 text-sm">+57</span>
                <input
                  id="phone"
                  className="input rounded-l-none"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setCodeSent(false);
                  }}
                  placeholder="300 123 4567"
                  autoComplete="tel-national"
                />
              </div>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="email">
              Correo (opcional)
            </label>
            <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>
              Autorizo a MiOdontólogo y a {provider.name} a tratar mis datos personales para gestionar esta cita, según la{" "}
              <Link href="/privacidad" target="_blank" className="link">
                Política de tratamiento de datos
              </Link>{" "}
              (Ley 1581 de 2012).
            </span>
          </label>

          {sameAsSession ? (
            <button className="btn-primary w-full" disabled={pending || !consent || name.trim().length < 3} onClick={submit}>
              {pending ? "Reservando…" : "Confirmar reserva"}
            </button>
          ) : !codeSent ? (
            <button className="btn-primary w-full" disabled={pending || !consent || name.trim().length < 3 || phone.replace(/\D/g, "").length < 10} onClick={requestCode}>
              {pending ? "Enviando…" : "Enviar código por WhatsApp"}
            </button>
          ) : (
            <div className="space-y-2">
              <label className="label" htmlFor="code">
                Escribe el código de 6 dígitos que te enviamos por WhatsApp
              </label>
              <input id="code" className="input text-center text-lg tracking-[0.5em]" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoComplete="one-time-code" />
              {devCode && <p className="text-xs text-amber-700">Modo prueba (WhatsApp sin configurar): el código es {devCode}</p>}
              <button className="btn-primary w-full" disabled={pending || code.length !== 6} onClick={submit}>
                {pending ? "Reservando…" : "Confirmar reserva"}
              </button>
              <button className="link text-xs" onClick={requestCode} disabled={pending}>
                Reenviar código
              </button>
            </div>
          )}
          <p className="text-xs text-slate-500">
            Con tu celular verificado creamos tu cuenta automáticamente para que veas, canceles o reprogrames tus citas.
            {!provider.autoConfirm && " El consultorio confirmará tu cita."}
          </p>
        </section>
      )}
    </div>
  );
}
