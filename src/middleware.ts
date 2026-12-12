import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

// Gerbang sederhana: tanpa cookie sesi yang valid -> /login. Verifikasi peran dilakukan di server (getSession) & API.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/login") return NextResponse.next();
  const token = req.cookies.get("kos_session")?.value;
  const secret = process.env.AUTH_SECRET;
  if (token && secret) {
    try {
      await jwtVerify(token, new TextEncoder().encode(secret));
      return NextResponse.next();
    } catch {}
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next|api|.*\\..*).*)"] };
