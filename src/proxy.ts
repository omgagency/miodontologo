import { NextResponse, type NextRequest } from "next/server";
import { STAFF_COOKIE } from "@/lib/session";

/** Redirige al login si no hay sesión en /panel o /admin (la verificación completa se hace en el servidor). */
export function proxy(req: NextRequest) {
  if (!req.cookies.get(STAFF_COOKIE)) {
    const url = new URL("/ingresar", req.url);
    url.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/panel/:path*", "/admin/:path*"] };
