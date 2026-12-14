import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { panelContext } from "@/lib/panel";
import { googleAuthUrl, googleConfigured } from "@/lib/integrations/google-calendar";

export async function GET() {
  const { provider, features } = await panelContext();
  if (!googleConfigured() || !features.integrations) return new Response("No disponible", { status: 400 });
  const state = `${provider.id}.${randomBytes(16).toString("hex")}`;
  (await cookies()).set("mo_gstate", state, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600 });
  return Response.redirect(googleAuthUrl(state));
}
