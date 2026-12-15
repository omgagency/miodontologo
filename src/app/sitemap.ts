import type { MetadataRoute } from "next";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cities, locations, providerSpecialties, providers, specialties } from "@/db/schema";
import { visibleProvider, getActiveCities, getActiveSpecialties } from "@/lib/queries";
import { profilePath, siteUrl } from "@/lib/site";

/**
 * Sitemap automático: cada ciudad y especialidad activa genera sus páginas.
 * Al agregar una ciudad desde super admin aparece aquí sin tocar código.
 * Solo se incluyen combinaciones ciudad x especialidad con al menos un perfil (evita páginas vacías).
 */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [cityRows, specRows, provs, combos] = await Promise.all([
    getActiveCities(),
    getActiveSpecialties(),
    db.select({ type: providers.type, slug: providers.slug, updatedAt: providers.updatedAt }).from(providers).where(visibleProvider()),
    db
      .selectDistinct({ spec: specialties.slug, city: cities.slug })
      .from(providerSpecialties)
      .innerJoin(providers, eq(providers.id, providerSpecialties.providerId))
      .innerJoin(specialties, eq(specialties.id, providerSpecialties.specialtyId))
      .innerJoin(locations, and(eq(locations.providerId, providers.id), eq(locations.active, true)))
      .innerJoin(cities, eq(cities.id, locations.cityId))
      .where(visibleProvider()),
  ]);
  const urls: MetadataRoute.Sitemap = [{ url: base, changeFrequency: "daily", priority: 1 }, { url: `${base}/urgencias`, priority: 0.9 }, { url: `${base}/especialidades`, priority: 0.7 }];
  for (const c of cityRows) {
    urls.push({ url: `${base}/odontologo/${c.slug}`, priority: 0.9 });
    urls.push({ url: `${base}/urgencias/${c.slug}`, priority: 0.9 });
  }
  for (const s of specRows) urls.push({ url: `${base}/${s.slug}`, priority: 0.6 });
  for (const c of combos) if (c.spec !== "odontologo") urls.push({ url: `${base}/${c.spec}/${c.city}`, priority: 0.8 });
  for (const p of provs) urls.push({ url: `${base}${profilePath(p)}`, lastModified: p.updatedAt, priority: 0.7 });
  return urls;
}
