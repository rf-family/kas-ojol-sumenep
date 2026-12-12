import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { members, monthlyPayments, expenses, auditLogs } from "@/db/schema";

const int = (c: unknown) => sql<number>`coalesce(sum(${c}),0)::int`;

export async function getDashboard(year: number, month: number) {
  const [inc] = await db.select({ v: int(monthlyPayments.amount) }).from(monthlyPayments);
  const [incNow] = await db.select({ v: int(monthlyPayments.amount) }).from(monthlyPayments)
    .where(and(eq(monthlyPayments.year, year), eq(monthlyPayments.month, month)));
  const [exp] = await db.select({ v: int(expenses.amount) }).from(expenses);
  const [active] = await db.select({ v: sql<number>`count(*)::int` }).from(members).where(eq(members.isActive, true));
  const [paid] = await db.select({ v: sql<number>`count(distinct ${monthlyPayments.memberId})::int` })
    .from(monthlyPayments).innerJoin(members, eq(members.id, monthlyPayments.memberId))
    .where(and(eq(monthlyPayments.year, year), eq(monthlyPayments.month, month), eq(members.isActive, true)));
  const incByMonth = await db.select({ m: monthlyPayments.month, v: int(monthlyPayments.amount) })
    .from(monthlyPayments).where(eq(monthlyPayments.year, year)).groupBy(monthlyPayments.month);
  const mExpr = sql<number>`extract(month from ${expenses.expenseDate})::int`;
  const expByMonth = await db.select({ m: mExpr, v: int(expenses.amount) })
    .from(expenses).where(sql`extract(year from ${expenses.expenseDate}) = ${year}`)
    .groupBy(mExpr);
  const series = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    masuk: incByMonth.find((x) => x.m === i + 1)?.v ?? 0,
    keluar: expByMonth.find((x) => x.m === i + 1)?.v ?? 0,
  }));
  return {
    totalMasuk: inc.v, masukBulanIni: incNow.v, totalKeluar: exp.v, saldo: inc.v - exp.v,
    anggotaAktif: active.v, lunas: paid.v, menunggak: Math.max(0, active.v - paid.v), series,
  };
}

export type MatrixMember = {
  id: number; nomorUrut: number; nama: string; whatsapp: string | null; platform: string; isActive: boolean;
  payments: Record<number, { id: number; amount: number; trxCode: string; notes: string | null }>;
};

export async function getMatrix(year: number): Promise<MatrixMember[]> {
  const ms = await db.select().from(members).orderBy(asc(members.nomorUrut));
  const ps = await db.select().from(monthlyPayments).where(eq(monthlyPayments.year, year));
  const by = new Map<number, MatrixMember["payments"]>();
  for (const p of ps) {
    if (!by.has(p.memberId)) by.set(p.memberId, {});
    by.get(p.memberId)![p.month] = { id: p.id, amount: p.amount, trxCode: p.trxCode, notes: p.notes };
  }
  return ms.map((m) => ({
    id: m.id, nomorUrut: m.nomorUrut, nama: m.nama, whatsapp: m.whatsappNumber, platform: m.platform,
    isActive: m.isActive, payments: by.get(m.id) ?? {},
  }));
}

export async function getExpenses() {
  return db.select().from(expenses).orderBy(desc(expenses.expenseDate), desc(expenses.id));
}

export type Tx = {
  key: string; type: "masuk" | "keluar"; date: string; trxCode: string; title: string; detail: string; amount: number; sort: number;
};

export async function getTransactions(): Promise<Tx[]> {
  const ps = await db.select({
    id: monthlyPayments.id, trx: monthlyPayments.trxCode, month: monthlyPayments.month, year: monthlyPayments.year,
    amount: monthlyPayments.amount, paidAt: monthlyPayments.paidAt, nama: members.nama,
  }).from(monthlyPayments).innerJoin(members, eq(members.id, monthlyPayments.memberId))
    .orderBy(desc(monthlyPayments.paidAt), desc(monthlyPayments.id)).limit(1500);
  const groups = new Map<string, Tx & { months: string[] }>();
  const MS = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  for (const p of ps) {
    const k = p.trx + "|" + p.nama;
    const label = `${MS[p.month - 1]} ${p.year}`;
    const g = groups.get(k);
    if (g) { g.amount += p.amount; g.months.push(label); }
    else groups.set(k, {
      key: "m" + k, type: "masuk", date: p.paidAt.toISOString(), trxCode: p.trx, title: p.nama, detail: "", amount: p.amount,
      sort: p.paidAt.getTime(), months: [label],
    });
  }
  const masuk: Tx[] = [...groups.values()].map(({ months, ...g }) => ({ ...g, detail: "Iuran " + months.reverse().join(", ") }));
  const es = await getExpenses();
  const keluar: Tx[] = es.map((e) => ({
    key: "k" + e.id, type: "keluar", date: e.expenseDate, trxCode: e.trxCode, title: e.category,
    detail: e.description, amount: e.amount, sort: new Date(e.expenseDate + "T12:00:00+07:00").getTime(),
  }));
  return [...masuk, ...keluar].sort((a, b) => b.sort - a.sort);
}

export async function getAuditLogs(limit = 300) {
  return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt), desc(auditLogs.id)).limit(limit);
}

