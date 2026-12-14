import { cookies } from "next/headers";
import { decodeJwt } from "jose";
import { assertCanManage } from "@/lib/auth";
import { exchangeCode, saveGoogleIntegration } from "@/lib/integrations/google-calendar";
import { siteUrl } from "@/lib/site";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const state = url.searchParams.get("state") ?? "";
  const code = url.searchParams.get("code");
  const jar = await cookies();
  const expected = jar.get("mo_gstate")?.value;
  jar.delete("mo_gstate");
  if (!code || !expected || state !== expected) return new Response("Solicitud no válida", { status: 400 });
  const providerId = Number(state.split(".")[0]);
  await assertCanManage(providerId);
  const tokens = await exchangeCode(code);
  if (!tokens.refresh_token) return new Response("Google no devolvió permiso permanente. Intenta de nuevo.", { status: 400 });
  const email = tokens.id_token ? (decodeJwt(tokens.id_token).email as string | undefined) : undefined;
  await saveGoogleIntegration(providerId, tokens.refresh_token, email);
  return Response.redirect(`${siteUrl()}/panel/integraciones`);
}
