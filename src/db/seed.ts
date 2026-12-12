import "./env";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { db } from "./index";
import { users, members, monthlyPayments, auditLogs } from "./schema";
import data from "../../data/seed-data.json";

type Platform = "gojek" | "grab" | "shopeefood" | "lainnya";
// Excel tidak punya kolom platform; ditebak dari kata di nama (mis. "Yuli Grab"). Bisa diedit bendahara di aplikasi.
function detectPlatform(nama: string): Platform {
  const s = nama.toLowerCase();
  if (/grab/.test(s)) return "grab";
  if (/gojek|gopay/.test(s)) return "gojek";
  if (/shopee|spx/.test(s)) return "shopeefood";
  return "lainnya";
}

function randomPassword() {
  const abc = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 12; i++) out += abc[Math.floor(Math.random() * abc.length)];
  return out;
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diset.");

  // 1) Akun awal (tidak menimpa akun yang sudah ada)
  const accounts = [
    { username: "bendahara_sumenep", name: "Bendahara", role: "bendahara" as const, env: "SEED_BENDAHARA_PASSWORD" },
    { username: "ketua_sumenep", name: "Ketua", role: "ketua" as const, env: "SEED_KETUA_PASSWORD" },
    { username: "pengawas_sumenep", name: "Pengawas", role: "pengawas" as const, env: "SEED_PENGAWAS_PASSWORD" },
  ];
  for (const a of accounts) {
    const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.username, a.username)).limit(1);
    if (exists) { console.log(`= akun ${a.username} sudah ada (dilewati)`); continue; }
    const pw = process.env[a.env] || randomPassword();
    await db.insert(users).values({ name: a.name, username: a.username, role: a.role, passwordHash: bcrypt.hashSync(pw, 10) });
    console.log(`+ akun ${a.username} dibuat. Password: ${process.env[a.env] ? "(dari env " + a.env + ")" : pw}`);
  }
  const [bendahara] = await db.select().from(users).where(eq(users.username, "bendahara_sumenep")).limit(1);

  // 2) Anggota
  await db.insert(members)
    .values(data.members.map((m) => ({ nomorUrut: m.no, nama: m.nama, platform: detectPlatform(m.nama) })))
    .onConflictDoNothing();
  const all = await db.select({ id: members.id, no: members.nomorUrut }).from(members);
  const idByNo = new Map(all.map((m) => [m.no, m.id]));

  // 3) Iuran Jan–Des 2026 (idempoten lewat indeks unik member+tahun+bulan)
  const rows: (typeof monthlyPayments.$inferInsert)[] = [];
  for (const m of data.members) {
    const memberId = idByNo.get(m.no);
    if (!memberId) continue;
    for (const [bulan, amount] of Object.entries(m.bayar as Record<string, number>)) {
      const mm = String(bulan).padStart(2, "0");
      rows.push({
        memberId, year: data.year, month: Number(bulan), amount,
        trxCode: `IMP-${data.year}-${String(m.no).padStart(3, "0")}-${mm}`,
        notes: "Impor awal dari Excel",
        paidAt: new Date(`${data.year}-${mm}-01T05:00:00Z`),
        recordedByUserId: bendahara?.id ?? null,
      });
    }
  }
  for (let i = 0; i < rows.length; i += 150) {
    await db.insert(monthlyPayments).values(rows.slice(i, i + 150)).onConflictDoNothing();
  }

  // 4) Catatan audit impor (sekali saja)
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(auditLogs).where(eq(auditLogs.action, "seed.import"));
  if (!n && bendahara) {
    await db.insert(auditLogs).values({
      actorUserId: bendahara.id, actorUsername: bendahara.username, actorRole: bendahara.role,
      action: "seed.import", targetTable: "monthly_payments", targetId: null,
      summary: `Impor awal: ${data.members.length} anggota, ${rows.length} pembayaran iuran`,
    });
  }

  const [{ total }] = await db.select({ total: sql<number>`coalesce(sum(amount),0)::int` }).from(monthlyPayments);
  console.log(`Selesai. Anggota: ${all.length}. Total pemasukan iuran di database: Rp ${total}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
