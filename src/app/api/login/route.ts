import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();
    const uname = String(username ?? "").trim().toLowerCase();
    const [u] = await db.select().from(users).where(eq(users.username, uname)).limit(1);
    // Hash tiruan agar waktu respons tidak membedakan "username salah" dan "password salah"
    const ok = await bcrypt.compare(String(password ?? ""), u?.passwordHash ?? "$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv");
    if (!u || !u.isActive || !ok) return NextResponse.json({ ok: false, error: "Username atau password salah" }, { status: 401 });
    await createSession(u.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server" }, { status: 500 });
  }
}
