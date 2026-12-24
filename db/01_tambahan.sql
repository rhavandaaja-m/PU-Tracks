-- PUTrack: tambahan untuk database tim. Hanya MENAMBAH, tidak menghapus tabel atau kolom tim.

ALTER TABLE app_user ALTER COLUMN password TYPE TEXT;          -- sandi disimpan sebagai hash (lebih panjang)
ALTER TABLE app_user ADD COLUMN aktif BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE karyawan ADD COLUMN jabatan VARCHAR(80) NOT NULL DEFAULT 'Operator Cetak PU';

ALTER TABLE bahan_baku ADD COLUMN stok_minimum NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (stok_minimum >= 0);
UPDATE bahan_baku SET stok_minimum = round(stok * 0.2, 2);     -- batas awal 20% stok, silakan diubah lewat web
ALTER TABLE bahan_baku ADD CONSTRAINT stok_tidak_minus CHECK (stok >= 0);

-- Upah standar per produk, diambil dari upah terakhir yang pernah dicatat tim
ALTER TABLE produk ADD COLUMN upah_per_unit NUMERIC(15,2) NOT NULL DEFAULT 0 CHECK (upah_per_unit >= 0);
ALTER TABLE produk ADD COLUMN aktif BOOLEAN NOT NULL DEFAULT TRUE;
UPDATE produk p SET upah_per_unit = COALESCE(
  (SELECT upah_per_produk FROM hasil_produksi h WHERE h.id_produk = p.id_produk ORDER BY id_hasil DESC LIMIT 1), 0);

-- Data lama dianggap sudah diperiksa, laporan baru mulai dari 'Menunggu'
ALTER TABLE hasil_produksi
  ADD COLUMN status VARCHAR(15) NOT NULL DEFAULT 'Terverifikasi' CHECK (status IN ('Menunggu','Terverifikasi','Ditolak')),
  ADD COLUMN catatan VARCHAR(200),
  ADD COLUMN diperiksa_oleh INT REFERENCES app_user,
  ADD COLUMN id_penggajian INT REFERENCES penggajian,          -- terisi = upahnya sudah dibayar
  ADD CONSTRAINT jumlah_positif CHECK (jumlah_hasil > 0),
  ADD CONSTRAINT dibayar_harus_terverifikasi CHECK (id_penggajian IS NULL OR status = 'Terverifikasi');
ALTER TABLE hasil_produksi ALTER COLUMN status SET DEFAULT 'Menunggu';

-- Hubungkan gaji yang sudah dibayar dengan hasil produksi yang nilainya cocok
UPDATE hasil_produksi h SET id_penggajian = g.id_penggajian
FROM (SELECT id_hasil, id_karyawan, SUM(total_upah) OVER (PARTITION BY id_karyawan ORDER BY id_hasil) AS berjalan
      FROM hasil_produksi) x
JOIN penggajian g ON g.id_karyawan = x.id_karyawan AND g.status_pembayaran = 'Dibayar'
WHERE h.id_hasil = x.id_hasil AND x.berjalan <= g.total_gaji;

-- Resep: berapa bahan untuk membuat 1 unit produk
CREATE TABLE resep_bahan (
  id_produk       INT NOT NULL REFERENCES produk ON DELETE CASCADE,
  id_bahan        INT NOT NULL REFERENCES bahan_baku,
  jumlah_per_unit NUMERIC(12,4) NOT NULL CHECK (jumlah_per_unit > 0),
  PRIMARY KEY (id_produk, id_bahan)
);

-- Buku riwayat stok: setiap perubahan stok punya jejak
CREATE TABLE mutasi_stok (
  id_mutasi SERIAL PRIMARY KEY,
  id_bahan  INT NOT NULL REFERENCES bahan_baku,
  jenis     VARCHAR(12) NOT NULL CHECK (jenis IN ('Saldo awal','Pembelian','Produksi','Kembali','Koreksi')),
  jumlah    NUMERIC(10,2) NOT NULL,        -- plus = bertambah, minus = berkurang
  id_hasil  INT REFERENCES hasil_produksi,
  id_detail INT REFERENCES detail_pembelian,
  id_user   INT REFERENCES app_user,
  waktu     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_mutasi_bahan ON mutasi_stok (id_bahan, waktu);
INSERT INTO mutasi_stok (id_bahan, jenis, jumlah) SELECT id_bahan, 'Saldo awal', stok FROM bahan_baku WHERE stok > 0;

-- Sesi login (yang disimpan hanya hash token) dan pengaturan dashboard
CREATE TABLE sesi (
  token_hash  CHAR(64) PRIMARY KEY,
  id_user     INT NOT NULL REFERENCES app_user ON DELETE CASCADE,
  kedaluwarsa TIMESTAMPTZ NOT NULL
);
CREATE TABLE pengaturan (kunci VARCHAR(40) PRIMARY KEY, nilai TEXT NOT NULL, diubah DATE NOT NULL);
