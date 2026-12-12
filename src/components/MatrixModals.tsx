"use client";
import { useState } from "react";
import { callKas } from "@/lib/client";
import { DEFAULT_AMOUNT, MONTHS, MONTHS_SHORT, PLATFORMS, PLATFORM_LABEL, rupiah, type ReceiptData } from "@/lib/utils";
import type { MatrixMember } from "@/lib/queries";

const Err = ({ msg }: { msg: string }) => (msg ? <p className="text-sm font-semibold mt-2" style={{ color: "var(--bad)" }}>{msg}</p> : null);

export function PayForm({ member, year, due, initialMonth, onReceipt }: {
  member: MatrixMember; year: number; due: number; initialMonth?: number; onReceipt: (r: ReceiptData) => void;
}) {
  const [sel, setSel] = useState<number[]>(initialMonth ? [initialMonth] : []);
  const [amt, setAmt] = useState(DEFAULT_AMOUNT);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const unpaid = Array.from({ length: 12 }, (_, i) => i + 1).filter((i) => !member.payments[i]);
  const toggle = (i: number) => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));

  async function submit() {
    setBusy(true); setError("");
    const j = await callKas({ action: "payment.create", memberId: member.id, year, months: sel, amount: amt, notes: notes || null });
    setBusy(false);
    if (!j.ok) return setError(j.error || "Gagal menyimpan");
    onReceipt(j.receipt);
  }

  return (
    <div>
      <p className="text-sm muted mb-2">Pilih bulan iuran tahun {year}:</p>
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 12 }, (_, k) => k + 1).map((i) => {
          const paid = !!member.payments[i];
          const on = sel.includes(i);
          return (
            <button key={i} type="button" disabled={paid} onClick={() => toggle(i)} className={"btn !px-1 !py-2 " + (on ? "btn-primary" : "")} title={MONTHS[i - 1]}>
              {paid ? "✓ " : ""}{MONTHS_SHORT[i - 1]}
            </button>
          );
        })}
      </div>
      <div className="flex gap-2 mt-2">
        <button type="button" className="btn !py-1 !text-xs" onClick={() => setSel(unpaid.filter((i) => i <= due))}>Semua tunggakan</button>
        <button type="button" className="btn !py-1 !text-xs" onClick={() => setSel([])}>Kosongkan</button>
      </div>
      <div className="mt-3">
        <label className="label">Nominal per bulan (Rp)</label>
        <input className="input" type="number" inputMode="numeric" min={1000} step={1000} value={amt} onChange={(e) => setAmt(Number(e.target.value))} />
        <div className="flex gap-2 mt-2">
          {[5000, 10000, 20000].map((v) => <button key={v} type="button" className="btn !py-1 !text-xs" onClick={() => setAmt(v)}>{rupiah(v)}</button>)}
        </div>
      </div>
      <div className="mt-3">
        <label className="label">Catatan (opsional)</label>
        <input className="input" value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <div className="flex items-center justify-between mt-4">
        <div className="text-sm"><span className="muted">Total:</span> <b className="text-lg">{rupiah(amt * sel.length)}</b> <span className="muted">({sel.length} bln)</span></div>
        <button className="btn btn-primary" disabled={busy || !sel.length || !(amt >= 1000)} onClick={submit}>{busy ? "Menyimpan…" : "Simpan"}</button>
      </div>
      <Err msg={error} />
    </div>
  );
}

export function EditPayForm({ member, year, month, onDone, onClose }: {
  member: MatrixMember; year: number; month: number; onDone: () => void; onClose: () => void;
}) {
  const p = member.payments[month];
  const [amt, setAmt] = useState(p?.amount ?? DEFAULT_AMOUNT);
  const [notes, setNotes] = useState(p?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!p) return <p className="muted">Data tidak ditemukan.</p>;

  async function save() {
    setBusy(true); setError("");
    const j = await callKas({ action: "payment.update", id: p.id, amount: amt, notes: notes || null });
    setBusy(false);
    j.ok ? onDone() : setError(j.error || "Gagal menyimpan");
  }
  async function del() {
    if (!window.confirm(`Hapus iuran ${member.nama} bulan ${MONTHS[month - 1]} ${year}?`)) return;
    setBusy(true); setError("");
    const j = await callKas({ action: "payment.delete", id: p.id });
    setBusy(false);
    j.ok ? onDone() : setError(j.error || "Gagal menghapus");
  }
  return (
    <div>
      <p className="text-sm muted mb-3">{MONTHS[month - 1]} {year} · No. TRX {p.trxCode}</p>
      <label className="label">Nominal (Rp)</label>
      <input className="input" type="number" inputMode="numeric" min={1000} step={1000} value={amt} onChange={(e) => setAmt(Number(e.target.value))} />
      <label className="label mt-3">Catatan</label>
      <input className="input" value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} />
      <div className="grid grid-cols-2 gap-2 mt-4">
        <button className="btn btn-danger" disabled={busy} onClick={del}>🗑 Hapus</button>
        <button className="btn btn-primary" disabled={busy || !(amt >= 1000)} onClick={save}>Simpan</button>
      </div>
      <button className="btn w-full mt-2" onClick={onClose}>Batal</button>
      <Err msg={error} />
    </div>
  );
}

export function MemberForm({ member, onDone }: { member?: MatrixMember; onDone: () => void }) {
  const [nama, setNama] = useState(member?.nama ?? "");
  const [platform, setPlatform] = useState<string>(member?.platform ?? "lainnya");
  const [wa, setWa] = useState(member?.whatsapp ?? "");
  const [aktif, setAktif] = useState(member?.isActive ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setBusy(true); setError("");
    const base = { nama, platform, whatsapp: wa.trim() || null };
    const j = await callKas(member ? { action: "member.update", id: member.id, ...base, isActive: aktif } : { action: "member.create", ...base });
    setBusy(false);
    j.ok ? onDone() : setError(j.error || "Gagal menyimpan");
  }
  return (
    <div className="space-y-3">
      <div><label className="label">Nama</label><input className="input" value={nama} maxLength={100} onChange={(e) => setNama(e.target.value)} /></div>
      <div>
        <label className="label">Platform</label>
        <select className="input" value={platform} onChange={(e) => setPlatform(e.target.value)}>
          {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Nomor WhatsApp (opsional)</label>
        <input className="input" type="tel" inputMode="tel" placeholder="08xxxxxxxxxx" value={wa} onChange={(e) => setWa(e.target.value)} />
        <p className="text-xs muted mt-1">Otomatis diubah ke format 628… saat disimpan.</p>
      </div>
      {member && (
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={aktif} onChange={(e) => setAktif(e.target.checked)} /> Anggota aktif
        </label>
      )}
      <button className="btn btn-primary w-full" disabled={busy || !nama.trim()} onClick={save}>{busy ? "Menyimpan…" : member ? "Simpan Perubahan" : "Tambah Anggota"}</button>
      <Err msg={error} />
    </div>
  );
}
