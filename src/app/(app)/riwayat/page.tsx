import Link from "next/link";
import { getTransactions } from "@/lib/queries";
import { formatDateID, rupiah } from "@/lib/utils";
import { PrintButton } from "@/components/SmallButtons";

export const metadata = { title: "Riwayat Transaksi" };

export default async function RiwayatPage({ searchParams }: { searchParams: { jenis?: string } }) {
  const jenis = searchParams.jenis === "masuk" || searchParams.jenis === "keluar" ? searchParams.jenis : "semua";
  const all = await getTransactions();
  const list = all.filter((t) => jenis === "semua" || t.type === jenis).slice(0, 400);
  const masuk = all.filter((t) => t.type === "masuk").reduce((a, t) => a + t.amount, 0);
  const keluar = all.filter((t) => t.type === "keluar").reduce((a, t) => a + t.amount, 0);
  const tabs = [["semua", "Semua"], ["masuk", "Masuk"], ["keluar", "Keluar"]] as const;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-xl font-extrabold">Riwayat Transaksi</h1>
        <div className="flex gap-2 no-print">
          <a className="btn" href="/api/export?type=kas-masuk">⬇ CSV</a>
          <PrintButton />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="glass p-2"><div className="text-[11px] muted">Masuk</div><div className="font-extrabold text-sm" style={{ color: "var(--good)" }}>{rupiah(masuk)}</div></div>
        <div className="glass p-2"><div className="text-[11px] muted">Keluar</div><div className="font-extrabold text-sm" style={{ color: "var(--bad)" }}>{rupiah(keluar)}</div></div>
        <div className="glass p-2"><div className="text-[11px] muted">Saldo</div><div className="font-extrabold text-sm">{rupiah(masuk - keluar)}</div></div>
      </div>
      <div className="flex gap-2 no-print">
        {tabs.map(([k, l]) => (
          <Link key={k} href={k === "semua" ? "/riwayat" : `/riwayat?jenis=${k}`} className={"btn !py-1.5 " + (jenis === k ? "btn-primary" : "")}>{l}</Link>
        ))}
      </div>
      <div className="space-y-2">
        {list.map((t) => (
          <div key={t.key} className="glass p-3 flex items-center gap-3">
            <div className="text-xl">{t.type === "masuk" ? "⬇️" : "⬆️"}</div>
            <div className="flex-1 min-w-0">
              <div className="font-bold truncate">{t.title}</div>
              <div className="text-sm muted truncate">{t.detail || "—"}</div>
              <div className="text-xs muted">{formatDateID(t.type === "masuk" ? new Date(t.date).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }) : t.date)} · {t.trxCode}</div>
            </div>
            <div className="font-extrabold whitespace-nowrap" style={{ color: t.type === "masuk" ? "var(--good)" : "var(--bad)" }}>
              {t.type === "masuk" ? "+" : "−"}{rupiah(t.amount)}
            </div>
          </div>
        ))}
        {!list.length && <p className="text-center muted py-8">Belum ada transaksi.</p>}
      </div>
    </div>
  );
}
