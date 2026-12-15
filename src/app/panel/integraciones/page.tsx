import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { integrations } from "@/db/schema";
import { panelContext } from "@/lib/panel";
import { siteUrl } from "@/lib/site";
import { googleConfigured } from "@/lib/integrations/google-calendar";
import { formatDateTime } from "@/lib/time";
import { disableIntegration, enableIcal } from "../actions";

export default async function Page() {
  const { provider, features } = await panelContext();
  const rows = await db.select().from(integrations).where(eq(integrations.providerId, provider.id));
  const ical = rows.find((r) => r.kind === "ical_feed" && r.enabled);
  const google = rows.find((r) => r.kind === "google_calendar" && r.enabled);
  const icalUrl = ical ? `${siteUrl()}/api/ical/${(ical.config as { token: string }).token}.ics` : null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Integraciones</h1>
        <p className="text-sm text-slate-600">Conecta MiOdontólogo con el calendario o el sistema que ya usas.</p>
      </div>

      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">Ver tus citas en Google Calendar, Outlook o el celular</h2>
        <p className="text-sm text-slate-600">
          Genera una dirección privada de tu agenda y agrégala en Google Calendar en <em>Otros calendarios › + › Desde URL</em>. Google la
          actualiza cada pocas horas.
        </p>
        {icalUrl ? (
          <>
            <input readOnly value={icalUrl} className="input font-mono text-xs" />
            <p className="text-xs text-slate-500">
              No compartas esta dirección: muestra nombres y celulares de pacientes.
              {ical?.lastSyncAt && ` Última consulta: ${formatDateTime(ical.lastSyncAt)}.`}
            </p>
            <div className="flex gap-2">
              <form action={enableIcal}>
                <button className="btn-secondary btn-sm">Generar nueva dirección</button>
              </form>
              <form action={disableIntegration}>
                <input type="hidden" name="kind" value="ical_feed" />
                <button className="btn-danger btn-sm">Desactivar</button>
              </form>
            </div>
          </>
        ) : (
          <form action={enableIcal}>
            <button className="btn-primary">Generar dirección de calendario</button>
          </form>
        )}
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">Sincronización directa con Google Calendar</h2>
        <p className="text-sm text-slate-600">Cada cita nueva, movida o cancelada aparece al instante en tu Google Calendar.</p>
        {!features.integrations ? (
          <p className="text-sm text-amber-700">Disponible en el plan Full.</p>
        ) : !googleConfigured() ? (
          <p className="text-sm text-slate-500">Muy pronto: estamos terminando la conexión con Google.</p>
        ) : google ? (
          <div className="space-y-2 text-sm">
            <p className="text-emerald-700">
              ✓ Conectado{(google.config as { email?: string }).email ? ` con ${(google.config as { email?: string }).email}` : ""}.
              {google.lastError && <span className="text-red-600"> Último error: {google.lastError}</span>}
            </p>
            <form action={disableIntegration}>
              <input type="hidden" name="kind" value="google_calendar" />
              <button className="btn-danger btn-sm">Desconectar</button>
            </form>
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-html-link-for-pages -- ruta de API que redirige a Google
          <a href="/api/integraciones/google/start" className="btn-primary">
            Conectar Google Calendar
          </a>
        )}
      </section>

      <section className="card p-4 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">¿Usas otro software (Dentalink, etc.)?</h2>
        <p className="mt-1">
          Cuéntanos cuál en <Link className="link" href="/panel/perfil">tu perfil</Link>. Estamos construyendo conectores uno a uno según lo que usan
          nuestros odontólogos.
        </p>
      </section>
    </div>
  );
}
