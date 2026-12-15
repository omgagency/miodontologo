import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, providerMembers, providers, users } from "@/db/schema";
import { formOptions } from "@/lib/admin-data";
import { displayName, formatCop } from "@/lib/format";
import { profilePath } from "@/lib/site";
import { todayBogota } from "@/lib/time";
import {
  openPanelAs,
  recordPayment,
  unlinkUser,
  updateProviderAdmin,
} from "../../actions";
import { CreateUserForm, ResetPasswordButton } from "../../UserPasswordForms";
import { Select } from "@/components/ui/Select";

export default async function Page({
  params,
}: PageProps<"/admin/perfiles/[id]">) {
  const id = Number((await params).id);
  const [p] = await db.select().from(providers).where(eq(providers.id, id));
  if (!p) notFound();
  const [opts, pays, members] = await Promise.all([
    formOptions(),
    db
      .select()
      .from(payments)
      .where(eq(payments.providerId, id))
      .orderBy(desc(payments.createdAt)),
    db
      .select({ u: users })
      .from(providerMembers)
      .innerJoin(users, eq(users.id, providerMembers.userId))
      .where(eq(providerMembers.providerId, id)),
  ]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{displayName(p)}</h1>
        <div className="flex gap-2">
          <Link
            className="btn-secondary btn-sm"
            href={profilePath(p)}
            target="_blank"
          >
            Ver perfil público
          </Link>
          <form action={openPanelAs}>
            <input type="hidden" name="id" value={p.id} />
            <button className="btn-primary btn-sm">Abrir su panel</button>
          </form>
        </div>
      </div>

      <form
        action={updateProviderAdmin}
        className="card grid gap-3 p-4 text-sm sm:grid-cols-3"
      >
        <input type="hidden" name="id" value={p.id} />
        <label>
          <span className="label">Estado</span>
          <Select name="status" className="input" defaultValue={p.status}>
            <option value="active">Activo</option>
            <option value="paused">Pausado</option>
            <option value="pending">Pendiente</option>
            <option value="rejected">Rechazado</option>
          </Select>
        </label>
        <label>
          <span className="label">Plan</span>
          <Select name="planId" className="input" defaultValue={p.planId ?? ""}>
            {opts.plans.map((pl) => (
              <option key={pl.id} value={pl.id}>
                {pl.name}
              </option>
            ))}
          </Select>
        </label>
        <label>
          <span className="label">Ciclo de cobro</span>
          <Select
            name="billingCycle"
            className="input"
            defaultValue={p.billingCycle}
          >
            <option value="monthly">Mensual</option>
            <option value="annual">Anual (paga 10 meses)</option>
          </Select>
        </label>
        <label>
          <span className="label">Pagado hasta (vacío = sin vencimiento)</span>
          <input
            type="date"
            name="paidUntil"
            className="input"
            defaultValue={p.paidUntil ?? ""}
          />
        </label>
        <label>
          <span className="label">ReTHUS / tarjeta profesional</span>
          <input
            name="rethus"
            className="input"
            defaultValue={p.rethus ?? ""}
          />
        </label>
        <label>
          <span className="label">URL (slug)</span>
          <input name="slug" className="input" defaultValue={p.slug} />
        </label>
        {p.type === "dentist" && (
          <label className="sm:col-span-2">
            <span className="label">Clínica</span>
            <Select
              name="clinicId"
              className="input"
              defaultValue={p.clinicId ?? ""}
            >
              <option value="">Independiente</option>
              {opts.clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </label>
        )}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="verified"
            defaultChecked={!!p.verifiedAt}
          />{" "}
          Registro profesional verificado
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="featured" defaultChecked={p.featured} />{" "}
          Destacado (requiere plan con destacado)
        </label>
        <div className="sm:col-span-3">
          <button className="btn-primary">Guardar</button>
          {p.currentSoftware && (
            <span className="ml-3 text-xs text-slate-500">
              Software actual: {p.currentSoftware}
            </span>
          )}
        </div>
      </form>

      <section className="card p-4">
        <h2 className="font-semibold">Pagos</h2>
        <p className="text-xs text-slate-500">
          Registrar un pago extiende &quot;pagado hasta&quot; (30 días por mes)
          y reactiva el perfil si estaba pausado. Hoy: {todayBogota()}.
        </p>
        <form
          action={recordPayment}
          className="mt-3 flex flex-wrap items-end gap-2 text-sm"
        >
          <input type="hidden" name="providerId" value={p.id} />
          <label>
            <span className="label">Valor COP</span>
            <input
              name="amountCop"
              type="number"
              min={0}
              step={1000}
              className="input"
              required
            />
          </label>
          <label>
            <span className="label">Meses</span>
            <Select name="months" className="input">
              <option value="1">1 (mensual)</option>
              <option value="12">12 (anual)</option>
              <option value="3">3</option>
              <option value="6">6</option>
            </Select>
          </label>
          <label>
            <span className="label">Fecha de pago</span>
            <input
              name="paidAt"
              type="date"
              className="input"
              defaultValue={todayBogota()}
            />
          </label>
          <label>
            <span className="label">Medio</span>
            <Select name="method" className="input">
              <option value="transferencia">Transferencia</option>
              <option value="nequi">Nequi</option>
              <option value="daviplata">Daviplata</option>
              <option value="efectivo">Efectivo</option>
              <option value="cortesia">Cortesía</option>
            </Select>
          </label>
          <input name="notes" className="input w-48" placeholder="Nota" />
          <button className="btn-primary">Registrar pago</button>
        </form>
        <table className="table-base mt-3">
          <tbody>
            {pays.map((x) => (
              <tr key={x.id}>
                <td>{x.paidAt}</td>
                <td>{formatCop(x.amountCop)}</td>
                <td>{x.months} mes(es)</td>
                <td>{x.method}</td>
                <td>hasta {x.periodEnd}</td>
                <td>{x.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">Usuarios con acceso</h2>
        <ul className="space-y-2 text-sm">
          {members.map(({ u }) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3">
              <span>
                {u.name} · {u.email} {!u.active && "(inactivo)"}
              </span>
              <ResetPasswordButton id={u.id} />
              <form action={unlinkUser}>
                <input type="hidden" name="userId" value={u.id} />
                <input type="hidden" name="providerId" value={p.id} />
                <button className="link text-xs text-red-600">
                  Quitar acceso
                </button>
              </form>
            </li>
          ))}
          {members.length === 0 && (
            <li className="text-slate-400">Sin usuarios.</li>
          )}
        </ul>
        <CreateUserForm fixedProviderId={p.id} />
      </section>
    </div>
  );
}
