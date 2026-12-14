export function Stars({ value, count, size = "sm" }: { value: number; count?: number; size?: "sm" | "md" }) {
  const full = Math.round(value);
  return (
    <span className={`inline-flex items-center gap-1 ${size === "md" ? "text-base" : "text-sm"}`} aria-label={`${value.toFixed(1)} de 5`}>
      <span className="text-amber-500" aria-hidden>
        {"★".repeat(full)}
        <span className="text-slate-300">{"★".repeat(5 - full)}</span>
      </span>
      {count != null && (
        <span className="text-slate-500">
          {value > 0 ? value.toFixed(1) : "Sin reseñas"}
          {count > 0 && ` (${count})`}
        </span>
      )}
    </span>
  );
}
