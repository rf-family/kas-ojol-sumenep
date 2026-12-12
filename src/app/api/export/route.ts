import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getExpenses, getMatrix, getTransactions } from "@/lib/queries";
import { MONTHS_SHORT, PLATFORM_LABEL, nowJakarta } from "@/lib/utils";

const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const row = (a: unknown[]) => a.map(esc).join(",");

// Ekspor CSV (semua peran yang sudah login, read-only). ?type=matriks|kas-masuk|kas-keluar&tahun=2026
export async function GET(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ ok: false, error: "Belum login" }, { status: 401 });
  const u = new URL(req.url);
  const type = u.searchParams.get("type") ?? "matriks";
  const year = Number(u.searchParams.get("tahun")) || nowJakarta().year;
  const lines: string[] = [];
  if (type === "matriks") {
    lines.push(row(["No", "Nama", "Platform", "Aktif", ...MONTHS_SHORT.map((m) => `${m} ${year}`), "Jumlah"]));
    for (const m of await getMatrix(year)) {
      const vals = Array.from({ length: 12 }, (_, i) => m.payments[i + 1]?.amount ?? 0);
      lines.push(row([m.nomorUrut, m.nama, PLATFORM_LABEL[m.platform], m.isActive ? "Ya" : "Tidak", ...vals, vals.reduce((a, b) => a + b, 0)]));
    }
  } else if (type === "kas-keluar") {
    lines.push(row(["Tanggal", "Kategori", "Keterangan", "Nominal", "No. TRX"]));
    for (const e of await getExpenses()) lines.push(row([e.expenseDate, e.category, e.description, e.amount, e.trxCode]));
  } else {
    lines.push(row(["Waktu", "Jenis", "No. TRX", "Nama/Kategori", "Keterangan", "Nominal"]));
    for (const t of await getTransactions()) lines.push(row([t.date, t.type, t.trxCode, t.title, t.detail, t.type === "keluar" ? -t.amount : t.amount]));
  }
  return new NextResponse("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kas-ojol-${type}-${year}.csv"`,
    },
  });
}
