import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const err = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

// Ubah password milik akun yang sedang login (semua peran).
export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return err(401, "Belum login");
  try {
    const { oldPassword, newPassword } = await req.json();
    if (typeof newPassword !== "string" || newPassword.length < 8) return err(400, "Password baru minimal 8 karakter");
    if (newPassword.length > 72) return err(400, "Password baru maksimal 72 karakter");
    const [u] = await db.select().from(users).where(eq(users.id, s.id)).limit(1);
    if (!u || !(await bcrypt.compare(String(oldPassword ?? ""), u.passwordHash))) return err(400, "Password lama salah");
    await db.update(users).set({ passwordHash: await bcrypt.hash(newPassword, 10) }).where(eq(users.id, s.id));
    await logAudit(s, "user.password", "users", s.id, `${s.username} mengubah password`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return err(500, "Terjadi kesalahan server");
  }
}
