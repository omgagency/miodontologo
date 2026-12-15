import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { panelContext } from "@/lib/panel";
import { Stars } from "@/components/Stars";
import { Locked } from "@/components/Locked";
import { formatDayShort } from "@/lib/time";
import { replyReview } from "../actions";

export default async function Page() {
  const { provider, features } = await panelContext();
  if (!features.reviews) return <Locked feature="Reseñas" />;
  const list = await db.select().from(reviews).where(eq(reviews.providerId, provider.id)).orderBy(desc(reviews.createdAt));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Reseñas</h1>
      <p className="text-sm text-slate-600">
        Promedio <Stars value={provider.ratingAvg} count={provider.ratingCount} />. Solo pueden opinar pacientes con una cita atendida.
      </p>
      {list.map((r) => (
        <article key={r.id} className="card space-y-2 p-4">
          <div className="flex items-center gap-2">
            <Stars value={r.rating} />
            <span className="text-xs text-slate-500">{formatDayShort(r.createdAt)}</span>
            {r.status === "hidden" && <span className="badge bg-slate-100 text-slate-600">Oculta por moderación</span>}
          </div>
          {r.comment && <p className="text-sm">{r.comment}</p>}
          <form action={replyReview} className="space-y-2">
            <input type="hidden" name="id" value={r.id} />
            <textarea name="reply" className="input" rows={2} defaultValue={r.reply ?? ""} placeholder="Responder públicamente (opcional)" />
            <button className="btn-secondary btn-sm">{r.reply ? "Actualizar respuesta" : "Responder"}</button>
          </form>
        </article>
      ))}
      {list.length === 0 && <p className="card p-6 text-sm text-slate-500">Aún no tienes reseñas.</p>}
    </div>
  );
}
