import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { members, monthlyPayments, expenses } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { normalizeWa, genTrxCode, nowJakarta, dueMonths, formatDateID, rupiah, monthsLabel, type ReceiptData } from "@/lib/utils";

const err = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

const platform = z.enum(["gojek", "grab", "shopeefood", "lainnya"]);
const nama = z.string().trim().min(1).max(100);
const wa = z.string().trim().max(25).optional().nullable();
const amount = z.number().int().min(1000).max(100_000_000);
const notes = z.string().trim().max(200).optional().nullable();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("member.create"), nama, platform, whatsapp: wa }),
  z.object({ action: z.literal("member.update"), id: z.number().int(), nama, platform, whatsapp: wa, isActive: z.boolean() }),
  z.object({
    action: z.literal("payment.create"), memberId: z.number().int(), year: z.number().int().min(2000).max(2100),
    months: z.array(z.number().int().min(1).max(12)).min(1).max(12), amount, notes,
  }),
  z.object({ action: z.literal("payment.update"), id: z.number().int(), amount, notes }),
  z.object({ action: z.literal("payment.delete"), id: z.number().int() }),
  z.object({
    action: z.literal("expense.create"), expenseDate: date, category: z.string().trim().min(1).max(50),
    description: z.string().trim().max(300).default(""), amount: z.number().int().min(1).max(1_000_000_000),
  }),
  z.object({
    action: z.literal("expense.update"), id: z.number().int(), expenseDate: date, category: z.string().trim().min(1).max(50),
    description: z.string().trim().max(300).default(""), amount: z.number().int().min(1).max(1_000_000_000),
  }),
  z.object({ action: z.literal("expense.delete"), id: z.number().int() }),
]);

// Semua mutasi data kas melewati satu pintu ini. Hanya `bendahara` yang diizinkan; peran lain -> 403.
export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return err(401, "Belum login");
  if (s.role !== "bendahara") return err(403, "Forbidden: hanya bendahara yang dapat mengubah data kas");

  let json: unknown;
  try { json = await req.json(); } catch { return err(400, "JSON tidak valid"); }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return err(400, "Data tidak valid: " + parsed.error.issues.map((i) => i.path.join(".")).join(", "));
  const d = parsed.data;

  try {
    switch (d.action) {
      case "member.create": {
        const w = d.whatsapp ? normalizeWa(d.whatsapp) : null;
        if (d.whatsapp && !w) return err(400, "Nomor WhatsApp tidak valid");
        const [{ next }] = await db.select({ next: sql<number>`coalesce(max(${members.nomorUrut}),0)+1` }).from(members);
        const [m] = await db.insert(members).values({ nomorUrut: Number(next), nama: d.nama, platform: d.platform, whatsappNumber: w }).returning();
        await logAudit(s, "member.create", "members", m.id, `Tambah anggota #${m.nomorUrut} ${m.nama} (${m.platform})`);
        return NextResponse.json({ ok: true, id: m.id });
      }
      case "member.update": {
        const w = d.whatsapp ? normalizeWa(d.whatsapp) : null;
        if (d.whatsapp && !w) return err(400, "Nomor WhatsApp tidak valid");
        const [m] = await db.update(members).set({ nama: d.nama, platform: d.platform, whatsappNumber: w, isActive: d.isActive })
          .where(eq(members.id, d.id)).returning();
        if (!m) return err(404, "Anggota tidak ditemukan");
        await logAudit(s, "member.update", "members", m.id, `Ubah anggota #${m.nomorUrut} ${m.nama} (${m.platform}, ${m.isActive ? "aktif" : "nonaktif"})`);
        return NextResponse.json({ ok: true });
      }
      case "payment.create": {
        const [m] = await db.select().from(members).where(eq(members.id, d.memberId)).limit(1);
        if (!m) return err(404, "Anggota tidak ditemukan");
        const existing = await db.select({ month: monthlyPayments.month }).from(monthlyPayments)
          .where(and(eq(monthlyPayments.memberId, m.id), eq(monthlyPayments.year, d.year)));
        const paid = new Set(existing.map((e) => e.month));
        const months = [...new Set(d.months)].filter((x) => !paid.has(x)).sort((a, b) => a - b);
        if (!months.length) return err(409, "Bulan yang dipilih sudah lunas");
        const trxCode = genTrxCode("KOS");
        const inserted = await db.insert(monthlyPayments)
          .values(months.map((month) => ({ memberId: m.id, year: d.year, month, amount: d.amount, trxCode, notes: d.notes || null, recordedByUserId: s.id })))
          .onConflictDoNothing().returning({ month: monthlyPayments.month });
        const done = inserted.map((x) => x.month).sort((a, b) => a - b);
        if (!done.length) return err(409, "Bulan yang dipilih sudah lunas");
        done.forEach((x) => paid.add(x));
        const now = nowJakarta();
        const due = dueMonths(d.year, now.year, now.month);
        let arrears = 0;
        for (let i = 1; i <= due; i++) if (!paid.has(i)) arrears++;
        const receipt: ReceiptData = {
          trxCode, nama: m.nama, platform: m.platform, whatsapp: m.whatsappNumber, year: d.year, months: done,
          total: d.amount * done.length, arrears, date: formatDateID(now.iso),
        };
        await logAudit(s, "payment.create", "monthly_payments", trxCode, `Catat iuran ${m.nama}: ${monthsLabel(done, d.year)} = ${rupiah(receipt.total)} (${trxCode})`);
        return NextResponse.json({ ok: true, receipt, skipped: months.length - done.length });
      }
      case "payment.update": {
        const [p] = await db.update(monthlyPayments).set({ amount: d.amount, notes: d.notes || null })
          .where(eq(monthlyPayments.id, d.id)).returning();
        if (!p) return err(404, "Pembayaran tidak ditemukan");
        const [m] = await db.select().from(members).where(eq(members.id, p.memberId)).limit(1);
        await logAudit(s, "payment.update", "monthly_payments", p.id, `Ubah iuran ${m?.nama} bulan ${p.month}/${p.year} menjadi ${rupiah(p.amount)} (${p.trxCode})`);
        return NextResponse.json({ ok: true });
      }
      case "payment.delete": {
        const [p] = await db.delete(monthlyPayments).where(eq(monthlyPayments.id, d.id)).returning();
        if (!p) return err(404, "Pembayaran tidak ditemukan");
        const [m] = await db.select().from(members).where(eq(members.id, p.memberId)).limit(1);
        await logAudit(s, "payment.delete", "monthly_payments", p.id, `Hapus iuran ${m?.nama} bulan ${p.month}/${p.year} ${rupiah(p.amount)} (${p.trxCode})`);
        return NextResponse.json({ ok: true });
      }
      case "expense.create": {
        const trxCode = genTrxCode("KK");
        const [e] = await db.insert(expenses).values({
          expenseDate: d.expenseDate, category: d.category, description: d.description, amount: d.amount, trxCode, recordedByUserId: s.id,
        }).returning();
        await logAudit(s, "expense.create", "expenses", e.id, `Kas keluar ${e.category} ${rupiah(e.amount)} tgl ${e.expenseDate} (${trxCode})`);
        return NextResponse.json({ ok: true });
      }
      case "expense.update": {
        const [e] = await db.update(expenses).set({ expenseDate: d.expenseDate, category: d.category, description: d.description, amount: d.amount })
          .where(eq(expenses.id, d.id)).returning();
        if (!e) return err(404, "Transaksi tidak ditemukan");
        await logAudit(s, "expense.update", "expenses", e.id, `Ubah kas keluar ${e.category} ${rupiah(e.amount)} tgl ${e.expenseDate} (${e.trxCode})`);
        return NextResponse.json({ ok: true });
      }
      case "expense.delete": {
        const [e] = await db.delete(expenses).where(eq(expenses.id, d.id)).returning();
        if (!e) return err(404, "Transaksi tidak ditemukan");
        await logAudit(s, "expense.delete", "expenses", e.id, `Hapus kas keluar ${e.category} ${rupiah(e.amount)} tgl ${e.expenseDate} (${e.trxCode})`);
        return NextResponse.json({ ok: true });
      }
    }
  } catch (e) {
    console.error(e);
    return err(500, "Terjadi kesalahan server");
  }
}
