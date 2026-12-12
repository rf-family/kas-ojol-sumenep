import Link from "next/link";
import { getDashboard } from "@/lib/queries";
import { MONTHS, nowJakarta, rupiah } from "@/lib/utils";
import BarChart from "@/components/BarChart";

export const metadata = { title: "Dashboard" };

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="glass p-4">
      <div className="text-xs font-semibold muted">{label}</div>
      <div className="text-xl font-extrabold mt-1">{value}</div>
      {sub && <div className="text-xs muted mt-0.5">{sub}</div>}
    </div>
  );
}

export default async function Dashboard() {
  const now = nowJakarta();
  const d = await getDashboard(now.year, now.month);
  const pct = d.anggotaAktif ? Math.round((d.lunas / d.anggotaAktif) * 100) : 0;
  return (
    <div className="space-y-4">
      <section className="glass-strong p-5 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full opacity-40" style={{ background: "radial-gradient(circle,#fbbf24,transparent 70%)" }} />
        <div className="text-sm font-semibold muted">Saldo Kas Bersih</div>
        <div className="text-4xl font-extrabold mt-1" style={{ color: d.saldo < 0 ? "var(--bad)" : "var(--fg)" }}>{rupiah(d.saldo)}</div>
        <div className="text-xs muted mt-1">Pemasukan iuran − kas keluar · per {now.day} {MONTHS[now.month - 1]} {now.year}</div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Total Pemasukan Iuran" value={rupiah(d.totalMasuk)} />
        <Stat label={`Pemasukan ${MONTHS[now.month - 1]}`} value={rupiah(d.masukBulanIni)} sub="iuran untuk bulan berjalan" />
        <Stat label="Total Kas Keluar" value={rupiah(d.totalKeluar)} />
        <Link href="/anggota" className="glass p-4 block">
          <div className="text-xs font-semibold muted">Bulan Ini</div>
          <div className="text-xl font-extrabold mt-1"><span style={{ color: "var(--good)" }}>{d.lunas} lunas</span> · <span style={{ color: "var(--bad)" }}>{d.menunggak} nunggak</span></div>
          <div className="h-2 rounded-full mt-2 overflow-hidden" style={{ background: "var(--edge-soft)" }}>
            <div className="h-full rounded-full" style={{ width: pct + "%", background: "linear-gradient(90deg,#10b981,#0f766e)" }} />
          </div>
          <div className="text-xs muted mt-1">{pct}% dari {d.anggotaAktif} anggota aktif</div>
        </Link>
      </section>

      <section className="glass p-4">
        <h2 className="font-bold mb-2">Tren Bulanan {now.year}</h2>
        <BarChart data={d.series} />
      </section>
    </div>
  );
}
