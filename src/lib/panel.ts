import "server-only";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { plans, providers, type PlanFeatures } from "@/db/schema";
import { assertCanManage, requireProviderAccess } from "./auth";

export const PANEL_COOKIE = "mo_panel_p";

const NO_FEATURES: PlanFeatures = {
  booking: true,
  urgencias: true,
  whatsappReminders: false,
  reviews: false,
  stats: false,
  featured: false,
  multiLocation: false,
  clinic: false,
  integrations: false,
  maxLocations: 1,
};

/** Contexto del panel: usuario, perfil seleccionado, plan y funcionalidades. */
export async function panelContext() {
  const requested = Number((await cookies()).get(PANEL_COOKIE)?.value) || undefined;
  const { user, providerId, managed } = await requireProviderAccess(requested);
  const [row] = await db
    .select({ provider: providers, plan: plans })
    .from(providers)
    .leftJoin(plans, eq(plans.id, providers.planId))
    .where(eq(providers.id, providerId));
  return { user, provider: row.provider, plan: row.plan, features: row.plan?.features ?? NO_FEATURES, managed };
}

/** Para server actions: perfil seleccionado con verificación de permisos. */
export async function actionContext() {
  const ctx = await panelContext();
  await assertCanManage(ctx.provider.id);
  return ctx;
}
