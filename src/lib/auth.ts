import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type Role } from "@/db/schema";

export const COOKIE_NAME = "kos_session";
export type SessionUser = { id: number; name: string; username: string; role: Role };

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET belum diset (minimal 16 karakter).");
  return new TextEncoder().encode(s);
}

export async function createSession(uid: number) {
  const token = await new SignJWT({ uid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
  cookies().set(COOKIE_NAME, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7,
  });
}

export function destroySession() {
  cookies().delete(COOKIE_NAME);
}

/** Sesi selalu diverifikasi ulang ke database agar peran/status aktif selalu terbaru. */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const [u] = await db.select().from(users).where(eq(users.id, Number(payload.uid))).limit(1);
    if (!u || !u.isActive) return null;
    return { id: u.id, name: u.name, username: u.username, role: u.role };
  } catch {
    return null;
  }
});
