import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { providers } from "@/db/schema";
import { whatsappConfigured } from "@/lib/whatsapp";
import { googleConfigured } from "@/lib/integrations/google-calendar";
import { deleteDemoData } from "../actions";

export default async function Page({ searchParams }: PageProps<"/admin/ajustes">) {
  const sp = await searchParams;
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(providers).where(eq(providers.isDemo, true));
  const checks: [string, boolean, string][] = [
    ["WhatsApp Business (códigos y recordatorios)", whatsappConfigured(), "WHATSAPP_TOKEN y WHATSAPP_PHONE_NUMBER_ID"],
    ["Google Calendar (sincronización directa)", googleConfigured(), "GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET"],
    ["Cron de recordatorios", Boolean(process.env.CRON_SECRET), "CRON_SECRET"],
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Ajustes</h1>
      <section className="card p-4">
        <h2 className="font-semibold">Conexiones</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {checks.map(([k, ok, env]) => (
            <li key={k}>
              {ok ? "✅" : "⚠️"} {k} {!ok && <span className="text-xs text-slate-500">· falta configurar {env}</span>}
            </li>
          ))}
        </ul>
      </section>
      <section className="card p-4">
        <h2 className="font-semibold">Datos de demostración</h2>
        {sp.ok === "demo" && <p className="mt-1 text-sm text-emerald-700">Datos demo eliminados.</p>}
        <p className="mt-1 text-sm text-slate-600">Hay {n} perfiles demo. Elimínalos antes de lanzar con odontólogos reales.</p>
        {n > 0 && (
          <form action={deleteDemoData} className="mt-2">
            <button className="btn-danger">Eliminar datos demo</button>
          </form>
        )}
      </section>
    </div>
  );
}
