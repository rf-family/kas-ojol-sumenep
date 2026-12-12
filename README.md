# Kas Ojol Sumenep

Aplikasi web PWA untuk mencatat kas iuran komunitas ojol Sumenep (Gojek, Grab, ShopeeFood).
Next.js (App Router) · TypeScript · Tailwind · Drizzle ORM · Neon PostgreSQL · Vercel.

## Fitur
- Dashboard saldo, pemasukan, kas keluar, lunas vs menunggak, grafik tren bulanan
- Matriks iuran Jan–Des (kolom nama menempel di kiri; di HP tampil sebagai kartu per anggota), cari & filter
- Catat iuran (multi-bulan / nominal kustom) → kuitansi digital + **Salin Bukti WA** / **Kirim WA**
- Kas keluar, riwayat transaksi, log audit, ekspor CSV, cetak
- Tema otomatis mengikuti HP (terang/gelap) + tombol Otomatis/Terang/Gelap
- Login username + password. **Hanya `bendahara` yang bisa mengubah data**; `ketua` & `pengawas` read-only
  (API `/api/kas` membalas **HTTP 403** untuk peran lain)

## Langkah deploy

### 1. Upload ke GitHub
```bash
git init && git add . && git commit -m "Kas Ojol Sumenep"
git branch -M main
git remote add origin https://github.com/USERNAME/kas-ojol-sumenep.git
git push -u origin main
```
`.env*` sudah diabaikan oleh `.gitignore` — jangan pernah meng-commit password/URL database.

### 2. Siapkan database Neon
Buat project di https://neon.tech, salin *connection string* (berakhiran `?sslmode=require`).

### 3. Set environment di Vercel
Import repositori di Vercel → *Settings → Environment Variables*:

| Nama | Isi |
|---|---|
| `DATABASE_URL` | connection string Neon |
| `AUTH_SECRET` | string acak ≥ 32 karakter (`openssl rand -base64 32`) |

Lalu **Deploy**.

### 4. Buat tabel & isi data awal (sekali, dari laptop)
```bash
npm install
cp .env.example .env.local      # isi DATABASE_URL, AUTH_SECRET, dan password seed
npm run db:push                 # membuat tabel di Neon
npm run db:seed                 # 3 akun + 91 anggota + iuran Jan–Des 2026
```
`db:seed` aman dijalankan berulang (idempoten). Hasil akhir menampilkan total pemasukan: **Rp 1.930.000**.
Bila `SEED_*_PASSWORD` kosong, password acak dicetak sekali di terminal — catat lalu segera ganti lewat menu **Akun → Ubah Password**.
(Alternatif tanpa terminal: tempel `drizzle/schema.sql` di Neon SQL Editor.)

### Akun awal
| Username | Peran | Hak |
|---|---|---|
| `bendahara_sumenep` | bendahara | lihat + ubah semua data |
| `ketua_sumenep` | ketua | lihat saja |
| `pengawas_sumenep` | pengawas | lihat saja |

## Pengembangan lokal
```bash
npm install && npm run dev      # http://localhost:3000
npm run typecheck
```

## Catatan data impor
- Sumber: `Kas Ojol Sumenep.xlsx` (sheet `Lembar1`) → disimpan di `data/seed-data.json`.
- Nominal iuran mengikuti isi sel Excel (semua Rp 5.000, kecuali *Irul DPR* Januari Rp 50.000). Total 91 anggota = Rp 1.930.000.
- Excel tidak punya kolom platform. Platform ditebak dari kata di nama (mis. "Yuli Grab"); sisanya "Lainnya". Bendahara bisa mengubahnya lewat tombol ✎ di halaman Anggota.

## Instal di HP (PWA)
Android/Chrome: menu ⋮ → *Install app*. iPhone/Safari: Bagikan → *Add to Home Screen*.

## Struktur
```
src/db/        schema.ts, index.ts, seed.ts
src/lib/       auth, audit, queries, utils
src/app/api/   kas (mutasi, khusus bendahara), login, logout, password, export
src/app/(app)/ dashboard, anggota, kas-keluar, riwayat, audit, pengaturan
public/        manifest.json, sw.js, ikon
```
