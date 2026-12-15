import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { cities, plans, providers } from "@/db/schema";

export async function formOptions() {
  const [p, c, cl] = await Promise.all([
    db.select({ id: plans.id, name: plans.name }).from(plans).orderBy(asc(plans.sort)),
    db.select({ id: cities.id, name: cities.name }).from(cities).orderBy(asc(cities.name)),
    db.select({ id: providers.id, name: providers.name }).from(providers).where(eq(providers.type, "clinic")).orderBy(asc(providers.name)),
  ]);
  return { plans: p, cities: c, clinics: cl };
}
