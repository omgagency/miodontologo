import Link from "next/link";
import { and, asc, eq, ilike, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { plans, providers } from "@/db/schema";
import { displayName } from "@/lib/format";
import { todayBogota } from "@/lib/time";
import { Select } from "@/components/ui/Select";

const STATUS: Record<string, string> = {
  active: "Activo",
  paused: "Pausado",
  pending: "Pendiente",
  rejected: "Rechazado",
};

export default async function Page({
  searchParams,
}: PageProps<"/admin/perfiles">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const conds: SQL[] = [];
  if (q)
    conds.push(
      or(ilike(providers.name, `%${q}%`), ilike(providers.email, `%${q}%`))!,
    );
  if (typeof sp.estado === "string" && sp.estado)
    conds.push(eq(providers.status, sp.estado as "active"));
  const list = await db
    .select({ p: providers, plan: plans.name })
    .from(providers)
    .leftJoin(plans, eq(plans.id, providers.planId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(providers.name));
  const today = todayBogota();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Odontólogos y clínicas</h1>
        <Link href="/admin/perfiles/nuevo" className="btn-primary">
          + Crear perfil
        </Link>
      </div>
      <form className="flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={q}
          className="input w-64"
          placeholder="Buscar por nombre o correo"
        />
        <Select
          name="estado"
          defaultValue={(sp.estado as string) ?? ""}
          className="input w-auto"
        >
          <option value="">Todos</option>
          {Object.entries(STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        <button className="btn-secondary">Filtrar</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Tipo</th>
              <th>Estado</th>
              <th>Plan</th>
              <th>Pagado hasta</th>
              <th>Calificación</th>
            </tr>
          </thead>
          <tbody>
            {list.map(({ p, plan }) => (
              <tr key={p.id}>
                <td>
                  <Link
                    className="link font-medium"
                    href={`/admin/perfiles/${p.id}`}
                  >
                    {displayName(p)}
                  </Link>
                  {p.isDemo && (
                    <span className="badge ml-1 bg-amber-50 text-amber-700">
                      demo
                    </span>
                  )}
                </td>
                <td>{p.type === "clinic" ? "Clínica" : "Odontólogo"}</td>
                <td>{STATUS[p.status]}</td>
                <td>{plan ?? "—"}</td>
                <td
                  className={
                    p.paidUntil && p.paidUntil < today ? "text-red-600" : ""
                  }
                >
                  {p.paidUntil ?? "Sin vencimiento"}
                </td>
                <td>
                  {p.ratingCount
                    ? `${p.ratingAvg.toFixed(1)} (${p.ratingCount})`
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
