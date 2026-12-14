export function Locked({ feature }: { feature: string }) {
  return (
    <div className="card p-6 text-sm text-slate-600">
      <p className="font-semibold text-slate-900">{feature} no está incluido en tu plan.</p>
      <p className="mt-1">Escríbenos para cambiar de plan y activarlo.</p>
    </div>
  );
}
