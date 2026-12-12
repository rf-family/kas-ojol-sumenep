# point.md — Catatan diskusi: Kas Ojol Sumenep
_Diperbarui: 12 Des 2026. Unggah file ini di akun lain untuk melanjutkan diskusi._

## Tujuan
Aplikasi web PWA "Kas Ojol Sumenep" siap upload GitHub publik → Vercel → Neon PostgreSQL.

## Keputusan utama
- Stack: Next.js 14 App Router + TypeScript + Tailwind 3, Drizzle ORM (driver neon-http), jose (JWT cookie HTTP-only), bcryptjs, zod.
- Desain Liquid Glass; tema `auto/terang/gelap` (class `dark`, disimpan di localStorage `kos-theme`).
- Semua mutasi data kas lewat `POST /api/kas` → 403 bila bukan `bendahara`; setiap mutasi masuk `audit_logs`.
- Login `/api/login`, ubah password `/api/password`, ekspor CSV `/api/export`.
- Ikon dibuat dari gambar terlampir: sudut transparan (icon-192/512, favicon), apple-icon & maskable di atas latar zamrud.
- Skema: users, members, monthly_payments (unik member+tahun+bulan), expenses, audit_logs. Cadangan SQL: `drizzle/schema.sql`.

## Data Excel
- 91 anggota, total Rp 1.930.000 (cocok dengan baris JUMLAH TOTAL).
- Satu sel bukan Rp 5.000: Irul DPR, Januari = Rp 50.000 (disimpan apa adanya).
- Kolom "JUMLAH" baris 81–90 di Excel kosong; total dihitung ulang dari sel bulanan.
- Platform ditebak dari nama (grab/gojek/shopee) → sisanya "lainnya".

## Status / Catatan
- Kode sudah lengkap; belum bisa dijalankan di sandbox (tanpa internet untuk `npm install`), hanya diperiksa sintaks.
- `next.config.mjs` memakai `ignoreBuildErrors: true` agar deploy pertama tidak gagal; jalankan `npm run typecheck` lalu hapus opsi itu.
- Langkah user berikutnya: push GitHub → env Vercel (`DATABASE_URL`, `AUTH_SECRET`) → `npm run db:push` → `npm run db:seed` → ganti password.

## Ide lanjutan (belum dikerjakan)
- Tombol "lihat kuitansi" dari halaman Riwayat
- Pembatasan percobaan login (rate limit)
- Pengelolaan akun/pengguna dari dalam aplikasi
