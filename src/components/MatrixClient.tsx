"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { MatrixMember } from "@/lib/queries";
import { MONTHS_SHORT, PLATFORMS, PLATFORM_LABEL, DEFAULT_AMOUNT, dueMonths, rupiah, type ReceiptData } from "@/lib/utils";
import Modal from "./Modal";
import Receipt from "./Receipt";
import { EditPayForm, MemberForm, PayForm } from "./MatrixModals";

type ModalState =
  | null
  | { t: "pay"; memberId: number; month?: number }
  | { t: "edit"; memberId: number; month: number }
  | { t: "member"; memberId?: number }
  | { t: "receipt"; r: ReceiptData };

const short = (n: number) => (n >= 1000 && n % 1000 === 0 ? `${n / 1000}rb` : String(n));

export default function MatrixClient({ members, year, years, canEdit, nowYear, nowMonth }: {
  members: MatrixMember[]; year: number; years: number[]; canEdit: boolean; nowYear: number; nowMonth: number;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "lunas" | "tunggak">("all");
  const [plat, setPlat] = useState("all");
  const [inactive, setInactive] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const due = dueMonths(year, nowYear, nowMonth);

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return members
      .map((m) => {
        let arrears = 0;
        for (let i = 1; i <= due; i++) if (!m.payments[i]) arrears++;
        const total = Object.values(m.payments).reduce((a, p) => a + p.amount, 0);
        return { ...m, arrears, total };
      })
      .filter((m) => (inactive || m.isActive))
      .filter((m) => !ql || m.nama.toLowerCase().includes(ql))
      .filter((m) => plat === "all" || m.platform === plat)
      .filter((m) => status === "all" || (status === "lunas" ? m.arrears === 0 : m.arrears > 0));
  }, [members, q, status, plat, inactive, due]);

  const sums = Array.from({ length: 12 }, (_, i) => rows.reduce((a, m) => a + (m.payments[i + 1]?.amount ?? 0), 0));
  const grand = sums.reduce((a, b) => a + b, 0);
  const find = (id?: number) => members.find((m) => m.id === id);
  const close = () => setModal(null);
  const done = () => { setModal(null); router.refresh(); };

  const open = (m: MatrixMember, month: number) => {
    if (!canEdit) return;
    setModal(m.payments[month] ? { t: "edit", memberId: m.id, month } : { t: "pay", memberId: m.id, month });
  };
  const statusChip = (arrears: number) =>
    arrears === 0 ? <span className="chip chip-good">Lunas</span> : <span className="chip chip-bad">Nunggak {arrears}</span>;

  const target = modal && "memberId" in modal ? find(modal.memberId) : undefined;

  return (
    <div className="space-y-3">
      <div className="glass p-3 space-y-2 no-print">
        <div className="flex gap-2">
          <input className="input" placeholder="🔍 Cari nama anggota…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="input !w-28" value={year} onChange={(e) => router.push(`/anggota?tahun=${e.target.value}`)} aria-label="Tahun">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="all">Semua status</option><option value="lunas">Lunas</option><option value="tunggak">Menunggak</option>
          </select>
          <select className="input !w-auto" value={plat} onChange={(e) => setPlat(e.target.value)}>
            <option value="all">Semua platform</option>
            {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
          </select>
          <label className="text-xs font-semibold flex items-center gap-1"><input type="checkbox" checked={inactive} onChange={(e) => setInactive(e.target.checked)} /> nonaktif</label>
          <div className="flex-1" />
          <a className="btn !py-1.5" href={`/api/export?type=matriks&tahun=${year}`}>⬇ CSV</a>
          <button className="btn !py-1.5" onClick={() => window.print()}>🖨 Cetak</button>
          {canEdit && <button className="btn btn-primary !py-1.5" onClick={() => setModal({ t: "member" })}>＋ Anggota</button>}
        </div>
        <p className="text-xs muted">{rows.length} anggota · total ditampilkan <b>{rupiah(grand)}</b>{!canEdit && " · mode lihat saja"}</p>
      </div>

      {/* Tabel matriks (layar lebar) */}
      <div className="hidden md:block glass overflow-auto max-h-[70vh]">
        <table className="mx-table w-full border-collapse">
          <thead>
            <tr>
              <th className="sticky-col">Nama</th><th>Platform</th>
              {MONTHS_SHORT.map((m) => <th key={m}>{m}</th>)}
              <th>Jumlah</th><th>Status</th>{canEdit && <th className="no-print" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} style={m.isActive ? undefined : { opacity: 0.55 }}>
                <td className="sticky-col font-semibold" title={m.nama}>{m.nomorUrut}. {m.nama}</td>
                <td className="muted">{PLATFORM_LABEL[m.platform]}</td>
                {Array.from({ length: 12 }, (_, k) => k + 1).map((i) => {
                  const p = m.payments[i];
                  const cls = p ? "cell-paid" : i <= due ? "cell-due" : "cell-future";
                  return (
                    <td key={i}>
                      <button type="button" disabled={!canEdit} onClick={() => open(m, i)} className={cls + " w-full"}
                        title={p ? `${rupiah(p.amount)} · ${p.trxCode}` : i <= due ? "Belum bayar" : "Belum jatuh tempo"}>
                        {p ? (p.amount === DEFAULT_AMOUNT ? "✓" : short(p.amount)) : i <= due ? "•" : "·"}
                      </button>
                    </td>
                  );
                })}
                <td className="font-bold">{rupiah(m.total)}</td>
                <td>{statusChip(m.arrears)}</td>
                {canEdit && (
                  <td className="no-print">
                    <button className="btn !py-0.5 !px-2 !text-xs" onClick={() => setModal({ t: "pay", memberId: m.id })}>Catat</button>{" "}
                    <button className="btn !py-0.5 !px-2 !text-xs" onClick={() => setModal({ t: "member", memberId: m.id })} aria-label="Ubah anggota">✎</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: "2px solid var(--edge-soft)" }}>
              <td className="sticky-col font-extrabold">JUMLAH</td><td />
              {sums.map((s, i) => <td key={i} className="font-bold">{s ? short(s) : "-"}</td>)}
              <td className="font-extrabold">{rupiah(grand)}</td><td />{canEdit && <td className="no-print" />}
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Kartu per anggota (HP) */}
      <div className="md:hidden space-y-3">
        {rows.map((m) => (
          <div key={m.id} className="glass p-3" style={m.isActive ? undefined : { opacity: 0.6 }}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold truncate">{m.nomorUrut}. {m.nama}</div>
                <div className="text-xs muted">{PLATFORM_LABEL[m.platform]}{m.isActive ? "" : " · nonaktif"}</div>
              </div>
              {statusChip(m.arrears)}
            </div>
            <div className="grid grid-cols-6 gap-1.5 mt-2">
              {Array.from({ length: 12 }, (_, k) => k + 1).map((i) => {
                const p = m.payments[i];
                const color = p ? "var(--good)" : i <= due ? "var(--bad)" : "var(--muted)";
                return (
                  <button key={i} type="button" disabled={!canEdit} onClick={() => open(m, i)}
                    className="rounded-lg py-1 text-[11px] font-bold leading-tight"
                    style={{ color, border: `1px solid ${color}`, background: p ? "rgba(16,185,129,.14)" : "transparent", opacity: !p && i > due ? 0.5 : 1 }}>
                    {MONTHS_SHORT[i - 1]}<br />{p ? (p.amount === DEFAULT_AMOUNT ? "✓" : short(p.amount)) : "–"}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-sm">Total <b>{rupiah(m.total)}</b></span>
              {canEdit && (
                <span className="flex gap-2">
                  <button className="btn !py-1 !px-3 !text-xs" onClick={() => setModal({ t: "member", memberId: m.id })}>✎ Ubah</button>
                  <button className="btn btn-primary !py-1 !px-3 !text-xs" onClick={() => setModal({ t: "pay", memberId: m.id })}>＋ Catat Iuran</button>
                </span>
              )}
            </div>
          </div>
        ))}
        {!rows.length && <p className="text-center muted py-8">Tidak ada anggota yang cocok.</p>}
      </div>

      {modal?.t === "pay" && target && (
        <Modal title={`Catat Iuran · ${target.nama}`} onClose={close}>
          <PayForm member={target} year={year} due={due} initialMonth={modal.month}
            onReceipt={(r) => { setModal({ t: "receipt", r }); router.refresh(); }} />
        </Modal>
      )}
      {modal?.t === "edit" && target && (
        <Modal title={`Ubah Iuran · ${target.nama}`} onClose={close}>
          <EditPayForm member={target} year={year} month={modal.month} onDone={done} onClose={close} />
        </Modal>
      )}
      {modal?.t === "member" && (
        <Modal title={modal.memberId ? "Ubah Anggota" : "Tambah Anggota"} onClose={close}>
          <MemberForm member={find(modal.memberId)} onDone={done} />
        </Modal>
      )}
      {modal?.t === "receipt" && (
        <Modal title="Bukti Setoran" onClose={close}><Receipt r={modal.r} onClose={close} /></Modal>
      )}
    </div>
  );
}
