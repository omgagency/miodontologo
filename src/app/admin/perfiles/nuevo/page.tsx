import { formOptions } from "@/lib/admin-data";
import { ProviderCreateForm } from "../../ProviderCreateForm";

export default async function Page() {
  const opts = await formOptions();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Crear perfil</h1>
      <p className="text-sm text-slate-600">Crea el perfil y su usuario de acceso. El odontólogo completa servicios, horarios y fotos desde su panel.</p>
      <div className="card p-4">
        <ProviderCreateForm {...opts} />
      </div>
    </div>
  );
}
