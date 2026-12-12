"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function PrintButton() {
  return <button className="btn no-print" onClick={() => window.print()}>🖨 Cetak</button>;
}

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button className="btn btn-danger w-full" disabled={busy} onClick={async () => {
      setBusy(true);
      await fetch("/api/logout", { method: "POST" });
      router.replace("/login"); router.refresh();
    }}>Keluar</button>
  );
}

export function PasswordForm() {
  const [oldP, setOld] = useState("");
  const [newP, setNew] = useState("");
  const [rep, setRep] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (newP !== rep) return setMsg({ ok: false, text: "Konfirmasi password tidak sama" });
    setBusy(true); setMsg(null);
    try {
      const r = await fetch("/api/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ oldPassword: oldP, newPassword: newP }) });
      const j = await r.json();
      if (j.ok) { setMsg({ ok: true, text: "Password berhasil diubah" }); setOld(""); setNew(""); setRep(""); }
      else setMsg({ ok: false, text: j.error || "Gagal mengubah password" });
    } catch { setMsg({ ok: false, text: "Tidak bisa terhubung ke server" }); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <div><label className="label">Password lama</label><input className="input" type="password" autoComplete="current-password" value={oldP} onChange={(e) => setOld(e.target.value)} required /></div>
      <div><label className="label">Password baru (min. 8 karakter)</label><input className="input" type="password" autoComplete="new-password" minLength={8} value={newP} onChange={(e) => setNew(e.target.value)} required /></div>
      <div><label className="label">Ulangi password baru</label><input className="input" type="password" autoComplete="new-password" minLength={8} value={rep} onChange={(e) => setRep(e.target.value)} required /></div>
      {msg && <p className="text-sm font-semibold" style={{ color: msg.ok ? "var(--good)" : "var(--bad)" }}>{msg.text}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Menyimpan…" : "Ubah Password"}</button>
    </form>
  );
}
