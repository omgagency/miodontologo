import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { providers, reviews } from "@/db/schema";
import { displayName } from "@/lib/format";
import { Stars } from "@/components/Stars";
import { setReviewStatus } from "../actions";

export default async function Page() {
  const rows = await db.select({ r: reviews, p: providers }).from(reviews).innerJoin(providers, eq(providers.id, reviews.providerId)).orderBy(desc(reviews.createdAt)).limit(200);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Reseñas</h1>
      <p className="text-sm text-slate-600">Oculta reseñas ofensivas o con datos personales. Ocultar recalcula la calificación.</p>
      {rows.map(({ r, p }) => (
        <article key={r.id} className={`card flex flex-wrap items-start justify-between gap-2 p-3 ${r.status === "hidden" ? "opacity-60" : ""}`}>
          <div>
            <p className="text-sm font-medium">
              {displayName(p)} · <Stars value={r.rating} />
            </p>
            {r.comment && <p className="text-sm text-slate-700">{r.comment}</p>}
          </div>
          <form action={setReviewStatus}>
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="status" value={r.status === "hidden" ? "published" : "hidden"} />
            <button className="btn-secondary btn-sm">{r.status === "hidden" ? "Publicar" : "Ocultar"}</button>
          </form>
        </article>
      ))}
    </div>
  );
}
