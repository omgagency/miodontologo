import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { providerMembers, providers, users } from "@/db/schema";
import { toggleUser } from "../actions";
import { CreateUserForm, ResetPasswordButton } from "../UserPasswordForms";

export default async function Page() {
  const [list, links, provs] = await Promise.all([
    db.select().from(users).orderBy(asc(users.email)),
    db.select({ userId: providerMembers.userId, name: providers.name }).from(providerMembers).innerJoin(providers, eq(providers.id, providerMembers.providerId)),
    db.select({ id: providers.id, name: providers.name }).from(providers).orderBy(asc(providers.name)),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Usuarios</h1>
      <div className="card p-4">
        <h2 className="mb-2 font-semibold">Crear usuario</h2>
        <CreateUserForm providers={provs} />
      </div>
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Perfiles</th>
              <th>Último ingreso</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id} className={u.active ? "" : "opacity-50"}>
                <td>
                  <p className="font-medium">{u.name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td>{u.role === "super_admin" ? "Super admin" : "Perfil"}</td>
                <td className="text-xs">
                  {links
                    .filter((l) => l.userId === u.id)
                    .map((l) => l.name)
                    .join(", ") || "—"}
                </td>
                <td className="text-xs">{u.lastLoginAt?.toISOString().slice(0, 10) ?? "Nunca"}</td>
                <td className="space-y-1">
                  <ResetPasswordButton id={u.id} />
                  <form action={toggleUser}>
                    <input type="hidden" name="id" value={u.id} />
                    <button className="link text-xs">{u.active ? "Desactivar" : "Activar"}</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
