// SEMUA perintah SQL aplikasi ada di file ini, memakai tabel tim PUTrack.
// Catatan: "AS nama_lain" dipakai supaya nama kolom di web tetap pendek dan seragam.
const ORANG = `u.id_user AS id_pengguna, u.id_karyawan, u.username, u.aktif,
  COALESCE(k.nama_karyawan, initcap(u.username)) AS nama, k.alamat, k.no_telepon,
  COALESCE(k.jabatan, 'Admin') AS jabatan, CASE WHEN lower(u.role) = 'admin' THEN 'Admin' ELSE 'Karyawan' END AS peran,
  CASE WHEN k.id_karyawan IS NULL THEN 'ADM-' || lpad(u.id_user::text, 3, '0') ELSE 'EMP-' || lpad(k.id_karyawan::text, 3, '0') END AS kode`;
const PRODUKSI = `id_hasil AS id_produksi, id_karyawan, id_produk, tanggal, jumlah, upah_per_unit, total_upah, status, catatan,
  id_penggajian AS id_pembayaran, produk, satuan, karyawan, kode_karyawan`;

export const Q = {
  // --- akun: app_user + karyawan ---
  cariPengguna: `SELECT id_user, password FROM app_user WHERE lower(username) = lower($1) AND aktif`,
  buatSesi: `INSERT INTO sesi VALUES ($1, $2, now() + $3::interval)`,
  bersihkanSesi: `DELETE FROM sesi WHERE kedaluwarsa < now()`,
  ambilSesi: `SELECT ${ORANG} FROM sesi s JOIN app_user u USING (id_user) LEFT JOIN karyawan k USING (id_karyawan)
              WHERE s.token_hash = $1 AND s.kedaluwarsa > now() AND u.aktif`,
  hapusSesi: `DELETE FROM sesi WHERE token_hash = $1`,
  hapusSesiLain: `DELETE FROM sesi WHERE id_user = $1 AND token_hash <> $2`,
  sandiSaya: `SELECT password FROM app_user WHERE id_user = $1`,
  gantiSandi: `UPDATE app_user SET password = $2 WHERE id_user = $1`,
  daftarPengguna: `SELECT ${ORANG} FROM app_user u LEFT JOIN karyawan k USING (id_karyawan) ORDER BY u.aktif DESC, peran, nama`,
  tambahKaryawan: `INSERT INTO karyawan (nama_karyawan, alamat, no_telepon, jabatan) VALUES ($1,$2,$3,$4) RETURNING id_karyawan`,
  tambahAkun: `INSERT INTO app_user (id_karyawan, username, password, role) VALUES ($1,$2,$3,'karyawan')`,
  ubahKaryawan: `UPDATE karyawan SET nama_karyawan=$2, alamat=$3, no_telepon=$4, jabatan=$5
                 WHERE id_karyawan = (SELECT id_karyawan FROM app_user WHERE id_user = $1)`,
  ubahUsername: `UPDATE app_user SET username = $2 WHERE id_user = $1`,
  aturAktif: `UPDATE app_user SET aktif = $2 WHERE id_user = $1 AND lower(role) <> 'admin'`,

  // --- stok: bahan_baku, pembelian, supplier ---
  daftarBahan: `SELECT * FROM v_stok_bahan ORDER BY id_bahan`,
  tambahBahan: `INSERT INTO bahan_baku (nama_bahan, warna, satuan, harga, keterangan_harga, stok_minimum, stok)
                VALUES ($1,$2,$3,$4,$5,$6,0) RETURNING id_bahan`,
  ubahBahan: `UPDATE bahan_baku SET nama_bahan=$2, warna=$3, satuan=$4, harga=$5, keterangan_harga=$6, stok_minimum=$7 WHERE id_bahan=$1`,
  mutasi: `INSERT INTO mutasi_stok (id_bahan, jenis, jumlah, id_user) VALUES ($1,$2,$3,$4)`,
  beli: `CALL tambah_pembelian($1::int, $2::int, $3::int, $4::numeric, $5::numeric)`,   // procedure buatan tim
  riwayatBahan: `SELECT m.jenis, m.jumlah, m.waktu, COALESCE(k.nama_karyawan, initcap(u.username)) AS oleh
                 FROM mutasi_stok m LEFT JOIN app_user u USING (id_user) LEFT JOIN karyawan k USING (id_karyawan)
                 WHERE m.id_bahan = $1 ORDER BY m.id_mutasi DESC LIMIT 15`,
  daftarSupplier: `SELECT id_supplier, nama_supplier AS nama, alamat, no_telepon FROM supplier ORDER BY nama_supplier`,
  tambahSupplier: `INSERT INTO supplier (nama_supplier, alamat, no_telepon) VALUES ($1,$2,$3)`,
  ubahSupplier: `UPDATE supplier SET nama_supplier=$2, alamat=$3, no_telepon=$4 WHERE id_supplier=$1`,

  // --- hapus (Delete). Data yang sudah dipakai di tabel lain otomatis ditolak oleh foreign key ---
  hapusProduksi: `DELETE FROM hasil_produksi WHERE id_hasil = $1 RETURNING id_hasil`,
  hapusProduk: `DELETE FROM produk WHERE id_produk = $1 RETURNING id_produk`,
  hapusSupplier: `DELETE FROM supplier WHERE id_supplier = $1 RETURNING id_supplier`,
  hapusSaldoAwal: `DELETE FROM mutasi_stok WHERE id_bahan = $1 AND jenis IN ('Saldo awal','Koreksi')`,
  hapusBahan: `DELETE FROM bahan_baku WHERE id_bahan = $1 RETURNING id_bahan`,
  hapusAkun: `DELETE FROM app_user WHERE id_user = $1 AND lower(role) <> 'admin' RETURNING id_karyawan`,
  hapusKaryawan: `DELETE FROM karyawan WHERE id_karyawan = $1`,

  // --- produk & resep ---
  daftarProduk: `SELECT p.id_produk, p.nama_produk AS nama, p.satuan, p.harga_jual, p.upah_per_unit, p.aktif,
                   COALESCE((SELECT json_agg(json_build_object('id_bahan', b.id_bahan, 'nama', b.nama,
                   'satuan', b.satuan, 'stok', b.stok, 'jumlah', r.jumlah_per_unit) ORDER BY b.id_bahan)
                   FROM resep_bahan r JOIN v_stok_bahan b USING (id_bahan) WHERE r.id_produk = p.id_produk), '[]') AS resep
                 FROM produk p ORDER BY p.aktif DESC, p.nama_produk`,
  tambahProduk: `INSERT INTO produk (nama_produk, satuan, upah_per_unit, harga_jual, aktif) VALUES ($1,$2,$3,$4,$5) RETURNING id_produk`,
  ubahProduk: `UPDATE produk SET nama_produk=$2, satuan=$3, upah_per_unit=$4, harga_jual=$5, aktif=$6 WHERE id_produk=$1`,
  hapusResep: `DELETE FROM resep_bahan WHERE id_produk = $1`,
  tambahResep: `INSERT INTO resep_bahan VALUES ($1,$2,$3)`,
  tanpaResep: `SELECT nama_produk AS nama FROM produk p WHERE aktif AND NOT EXISTS (SELECT 1 FROM resep_bahan r WHERE r.id_produk = p.id_produk) ORDER BY 1`,

  // --- hasil_produksi (parameter 1 = id karyawan, NULL artinya semua) ---
  daftarProduksi: `SELECT ${PRODUKSI} FROM v_hasil_produksi
                   WHERE ($1::int IS NULL OR id_karyawan = $1) AND ($2::int IS NULL OR id_produk = $2)
                     AND ($3::date IS NULL OR tanggal = $3) AND ($4::text IS NULL OR status = $4)
                   ORDER BY tanggal DESC, id_hasil DESC LIMIT 200`,
  daftarTanggal: `SELECT DISTINCT tanggal FROM v_hasil_produksi WHERE ($1::int IS NULL OR id_karyawan = $1) ORDER BY 1 DESC LIMIT 60`,
  upahHariIni: `SELECT COALESCE(SUM(total_upah),0) AS n, COALESCE(SUM(jumlah),0) AS unit FROM v_hasil_produksi
                WHERE ($1::int IS NULL OR id_karyawan = $1) AND tanggal = hari_ini() AND status <> 'Ditolak'`,
  lapor: `CALL sp_lapor_produksi($1::int, $2::int, $3::date, $4::int, $5::text, $6::int, $7::boolean)`,
  ubahProduksi: `CALL sp_ubah_produksi($1::int, $2::int, $3::date, $4::int, $5::text, $6::int)`,
  verifikasi: `CALL sp_verifikasi_produksi($1::int, $2::text, $3::int)`,

  // --- dashboard, penggajian, laporan ---
  ringkasBulan: `SELECT COALESCE(SUM(jumlah),0) AS unit, hari_ini() AS hari_ini FROM v_hasil_produksi
                 WHERE ($1::int IS NULL OR id_karyawan = $1) AND status <> 'Ditolak'
                   AND date_trunc('month', tanggal) = date_trunc('month', hari_ini())`,
  belumDibayar: `SELECT COALESCE(SUM(total_upah),0) AS n FROM hasil_produksi
                 WHERE ($1::int IS NULL OR id_karyawan = $1) AND status = 'Terverifikasi' AND id_penggajian IS NULL`,
  jumlahMenunggu: `SELECT count(*)::int AS n FROM hasil_produksi WHERE status = 'Menunggu' AND ($1::int IS NULL OR id_karyawan = $1)`,
  pengaturan: `SELECT kunci, nilai, diubah FROM pengaturan`,
  simpanPengaturan: `INSERT INTO pengaturan VALUES ($1,$2,hari_ini())
                     ON CONFLICT (kunci) DO UPDATE SET nilai = excluded.nilai, diubah = excluded.diubah`,
  daftarUpah: `SELECT k.id_karyawan, k.nama_karyawan AS nama, 'EMP-' || lpad(k.id_karyawan::text, 3, '0') AS kode,
                 fn_upah_belum_dibayar(k.id_karyawan) AS belum,
                 (SELECT count(*)::int FROM hasil_produksi h WHERE h.id_karyawan = k.id_karyawan AND h.status = 'Menunggu') AS menunggu
               FROM karyawan k ORDER BY belum DESC, nama`,
  bayar: `CALL sp_bayar_upah($1::int, $2::numeric)`,
  riwayatBayar: `SELECT g.id_penggajian, k.nama_karyawan AS nama, g.total_gaji AS total, g.tanggal_penggajian AS tanggal
                 FROM penggajian g JOIN karyawan k USING (id_karyawan)
                 WHERE g.status_pembayaran = 'Dibayar' ORDER BY g.tanggal_penggajian DESC, g.id_penggajian DESC LIMIT 20`,
  laporanKaryawan: `SELECT karyawan, produk, satuan, SUM(jumlah)::int AS jumlah, SUM(total_upah) AS upah
                    FROM v_hasil_produksi WHERE status = 'Terverifikasi' AND to_char(tanggal,'YYYY-MM') = $1
                    GROUP BY id_karyawan, 1, 2, 3 ORDER BY 1, 2`,
  laporanBahan: `SELECT b.kode, b.nama, b.satuan,
                   COALESCE(SUM(m.jumlah) FILTER (WHERE m.jenis = 'Pembelian'),0) AS masuk,
                   COALESCE(-SUM(m.jumlah) FILTER (WHERE m.jenis IN ('Produksi','Kembali')),0) AS terpakai,
                   COALESCE(SUM(m.jumlah) FILTER (WHERE m.jenis = 'Koreksi'),0) AS koreksi, b.stok
                 FROM v_stok_bahan b LEFT JOIN mutasi_stok m ON m.id_bahan = b.id_bahan
                   AND to_char(m.waktu AT TIME ZONE 'Asia/Jakarta','YYYY-MM') = $1
                 GROUP BY b.id_bahan, b.kode, b.nama, b.satuan, b.stok ORDER BY b.id_bahan`,
};
