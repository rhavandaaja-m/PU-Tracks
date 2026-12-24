# PUTrack

Aplikasi web untuk mencatat stok bahan baku, hasil produksi, dan upah karyawan pada usaha produksi PU.

**Teknologi:** PostgreSQL, Node.js, Express, HTML/CSS/JavaScript.
**Database:** 14 tabel, dengan view, function, trigger, cursor, dan stored procedure.

**Web online:** https://putrack.vercel.app

**Video demo:** https://drive.google.com/drive/folders/1avj4rm6I8N9gRyLvk1BZiclaBX9DLN_U?usp=sharing

![ERD PUTrack](ERD-PUTrack.png)

## Langkah menjalankan project

**Yang dibutuhkan:** [Node.js](https://nodejs.org) versi 20.12 atau lebih baru, dan PostgreSQL 14 atau lebih baru (dengan pgAdmin).

1. Unduh project ini (**Code > Download ZIP**, lalu ekstrak), atau `git clone`.
2. Di pgAdmin, buat database **kosong** bernama `putrack_web`.
3. Buka terminal di folder project, lalu salin file pengaturan:

   ```
   cp .env.example .env
   ```

   Di Windows (cmd): `copy .env.example .env`

4. Buka `.env`, ganti `SANDI_POSTGRES` dengan kata sandi PostgreSQL di komputer Anda.
   Simbol pada sandi ditulis dalam bentuk kode, misalnya `@` menjadi `%40` dan `#` menjadi `%23`.
5. Jalankan satu per satu:

   ```
   npm install
   npm run setup
   npm start
   ```

   `npm run setup` membuat semua tabel beserta isinya, lalu **menampilkan username dan sandi** akun Admin dan Karyawan. Catat, karena hanya tampil sekali.

6. Buka http://localhost:3000 dan masuk dengan akun tadi.

Tabel juga bisa dibuat manual dengan menjalankan `PUTrack.sql` di Query Tool pgAdmin. Setelah itu tetap jalankan `npm run setup` untuk membuat sandi akun.

## CRUD

| Data | Create | Read | Update | Delete |
|---|---|---|---|---|
| Hasil produksi | Lapor / Input | Halaman Produksi | Edit, Verifikasi | Hapus |
| Bahan baku | Tambah Bahan, Pembelian | Halaman Stok | Ubah Data, Koreksi | Hapus |
| Produk & resep | Tambah Produk | Produk, Resep & Supplier | Ubah | Hapus |
| Supplier | Tambah | Produk, Resep & Supplier | Klik supplier | Hapus |
| Karyawan | Tambah Karyawan | Data Karyawan | Edit | Hapus |

Data yang sudah dipakai di tabel lain tidak bisa dihapus (dijaga oleh foreign key).

## Hak akses

- **Admin:** semua halaman, edit, hapus, verifikasi, dan pembayaran upah.
- **Karyawan:** hanya menginput hasil produksinya sendiri. Upah dan harga tidak ditampilkan.

## Otomatisasi database

| Kejadian | Yang terjadi | Objek |
|---|---|---|
| Pembelian dicatat (`tambah_pembelian`) | Stok bertambah | trigger `stok_masuk` |
| Karyawan lapor produksi | Upah dihitung | trigger `hitung_upah` |
| Karyawan lapor produksi | Bahan dipotong sesuai resep | trigger `atur_bahan` + cursor di `fn_potong_bahan` |
| Laporan ditolak, diedit, atau dihapus | Stok disesuaikan | trigger `atur_bahan`, `hapus_hasil` |
| Stok berubah | Status Aman, Menipis, atau Habis | function `fn_status_stok` |
| Admin membayar upah | Masuk tabel `penggajian` | procedure `sp_bayar_upah` |

## Isi folder

| File | Isi |
|---|---|
| `PUTrack.sql` | Seluruh query dalam satu file |
| `db/` | Query yang sama, dipecah per bagian, dipakai oleh `npm run setup` |
| `query.js` | Semua SQL yang dipakai web |
| `server.js` | Login, hak akses, dan API |
| `public/` | Tampilan web |

## Memasang online (opsional)

Buat database di Neon, isi `DATABASE_URL` di `.env` dengan alamatnya, lalu jalankan `npm run setup`.
Setelah itu hubungkan repository ini ke Vercel atau Render dengan environment variable `DATABASE_URL` (untuk Render, tambahkan `NODE_ENV=production`).
