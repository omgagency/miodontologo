export const SITE_NAME = "MiOdontólogo";
export const PRIVACY_VERSION = "2026-12";

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** URL pública del perfil según tipo. */
export function profilePath(p: { type: string; slug: string }) {
  return p.type === "clinic" ? `/clinica/${p.slug}` : `/dr/${p.slug}`;
}
