const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatCop(value: number | null | undefined): string {
  if (value == null) return "Precio a convenir";
  return cop.format(value);
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150);
}

/** Normaliza un celular colombiano a E.164 (+57XXXXXXXXXX). Devuelve null si no es válido. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (/^3\d{9}$/.test(digits)) return `+57${digits}`;
  if (/^573\d{9}$/.test(digits)) return `+${digits}`;
  return null;
}

export function waLink(phone: string, text?: string): string {
  const digits = phone.replace(/\D/g, "");
  const withCc = digits.length === 10 ? `57${digits}` : digits;
  return `https://wa.me/${withCc}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telLink(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function displayName(p: { type: string; honorific: string | null; name: string }): string {
  return p.type === "dentist" && p.honorific ? `${p.honorific} ${p.name}` : p.name;
}

/** Ciudad con departamento: "Madrid, Cundinamarca" (evita confusión con Madrid, España). */
export function cityLabel(c: { name: string; department: string }): string {
  return `${c.name}, ${c.department}`;
}
