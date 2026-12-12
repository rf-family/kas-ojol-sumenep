"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { callKas } from "@/lib/client";
import { formatDateID, nowJakarta, rupiah } from "@/lib/utils";
import Modal from "./Modal";

export type ExpenseRow = { id: number; expenseDate: string; category: string; description: string; amount: number; trxCode: string };
const CATS = ["Santunan", "Sosial", "Konsumsi", "Operasional", "Perlengkapan", "Lainnya"];

function ExpenseForm({ item, onDone }: { item?: ExpenseRow; onDone: () => void }) {
  const [date, setDate] = useState(item?.expenseDate ?? nowJakarta().iso);
  const [cat, setCat] = useState(item?.category ?? CATS[0]);
  const [desc, setDesc] = useState(item?.description ?? "");
  const [amt, setAmt] = useState<number | "">(item?.amount ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setBusy(true); setError("");
    const body = { expenseDate: date, category: cat, description: desc, amount: Number(amt) };
    const j = await callKas(item ? { action: "expense.update", id: item.id, ...body } : { action: "expense.create", ...body });
    setBusy(false);
    j.ok ? onDone() : setError(j.error || "Gagal menyimpan");
  }
  async function del() {
    if (!item || !window.confirm("Hapus transaksi kas keluar ini?")) return;
    setBusy(true);
    const j = await callKas({ action: "expense.delete", id: item.id });
    setBusy(false);
    j.ok ? onDone() : setError(j.error || "Gagal menghapus");
  }
  return (
    <div className="space-y-3">
      <div><label className="label">Tanggal</label><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      <div>
        <label className="label">Kategori</label>
        <input className="input" list="kos-cats" value={cat} maxLength={50} onChange={(e) => setCat(e.target.value)} />
        <datalist id="kos-cats">{CATS.map((c) => <option key={c} value={c} />)}</datalist>
      </div>
      <div><label className="label">Keterangan</label><input className="input" value={desc} maxLength={300} onChange={(e) => setDesc(e.target.value)} /></div>
      <div><label className="label">Nominal (Rp)</label><input className="input" type="number" inputMode="numeric" min={1} value={amt} onChange={(e) => setAmt(e.target.value === "" ? "" : Number(e.target.value))} /></div>
      <div className="flex gap-2">
        {item && <button className="btn btn-danger" disabled={busy} onClick={del}>🗑 Hapus</button>}
        <button className="btn btn-primary flex-1" disabled={busy || !date || !cat.trim() || !(Number(amt) > 0)} onClick={save}>{busy ? "Menyimpan…" : "Simpan"}</button>
      </div>
      {error && <p className="text-sm font-semibold" style={{ color: "var(--bad)" }}>{error}</p>}
    </div>
  );
}

export default function ExpenseManager({ items, canEdit }: { items: ExpenseRow[]; canEdit: boolean }) {
  const router = useRouter();
  const [modal, setModal] = useState<null | { item?: ExpenseRow }>(null);
  const total = items.reduce((a, e) => a + e.amount, 0);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div><div className="text-xs muted font-semibold">Total Kas Keluar</div><div className="text-2xl font-extrabold">{rupiah(total)}</div></div>
        <div className="flex gap-2 no-print">
          <a className="btn" href="/api/export?type=kas-keluar">⬇ CSV</a>
          {canEdit && <button className="btn btn-primary" onClick={() => setModal({})}>＋ Kas Keluar</button>}
        </div>
      </div>
      {!canEdit && <p className="text-xs muted">Mode lihat saja — hanya bendahara yang dapat mencatat kas keluar.</p>}
      <div className="space-y-2">
        {items.map((e) => (
          <div key={e.id} className="glass p-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="font-bold">{e.category}</div>
              <div className="text-sm muted truncate">{e.description || "—"}</div>
              <div className="text-xs muted">{formatDateID(e.expenseDate)} · {e.trxCode}</div>
            </div>
            <div className="font-extrabold" style={{ color: "var(--bad)" }}>−{rupiah(e.amount)}</div>
            {canEdit && <button className="btn !px-3 !py-1 no-print" onClick={() => setModal({ item: e })} aria-label="Ubah">✎</button>}
          </div>
        ))}
        {!items.length && <p className="text-center muted py-8">Belum ada kas keluar.</p>}
      </div>
      {modal && (
        <Modal title={modal.item ? "Ubah Kas Keluar" : "Catat Kas Keluar"} onClose={() => setModal(null)}>
          <ExpenseForm item={modal.item} onDone={() => { setModal(null); router.refresh(); }} />
        </Modal>
      )}
    </div>
  );
}
