"use client";
import { useState } from "react";
import { buildReceiptText, waLink, type ReceiptData } from "@/lib/utils";

export default function Receipt({ r, onClose }: { r: ReceiptData; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const text = buildReceiptText(r);
  async function copy() {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); document.body.removeChild(ta);
    }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div>
      <p className="text-sm font-semibold mb-2" style={{ color: "var(--good)" }}>✅ Pembayaran tersimpan</p>
      <pre className="glass p-3 text-[13px] leading-relaxed whitespace-pre-wrap font-mono">{text}</pre>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <button className="btn" onClick={copy}>{copied ? "✓ Tersalin" : "📋 Salin Bukti WA"}</button>
        <a className="btn btn-primary" href={waLink(r)} target="_blank" rel="noopener noreferrer">💬 Kirim WA</a>
      </div>
      {!r.whatsapp && <p className="text-xs muted mt-2">Nomor WA anggota belum diisi — Anda akan diminta memilih kontak di WhatsApp.</p>}
      <button className="btn w-full mt-2" onClick={onClose}>Selesai</button>
    </div>
  );
}
