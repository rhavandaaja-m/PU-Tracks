-- =====================================================================
-- PUTrack - Final Project LAB Database (PostgreSQL)
-- Cara pakai: buat database kosong di pgAdmin, buka Query Tool,
-- buka file ini, lalu tekan Execute (F5).
-- Isi: A. tabel & data   B. tabel tambahan   C. function, view, trigger,
--      cursor, stored procedure   D. contoh query CRUD
-- Sandi akun dibuat oleh web: jalankan "npm run setup" (lihat README.md).
-- =====================================================================

BEGIN;

-- ############ A. TABEL UTAMA DAN DATA ############
-- Database asli tim PUTrack (dari backup pgAdmin 5 Des 2026).
-- Isinya sama. Yang dibuang hanya baris khusus pg_dump dan kata sandi asli.

CREATE PROCEDURE public.tambah_pembelian(IN p_supplier integer, IN p_user integer, IN p_bahan integer, IN p_jumlah numeric, IN p_harga numeric)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_id_pembelian INT;
BEGIN
    INSERT INTO pembelian (id_supplier, id_user, tanggal_pembelian)
    VALUES (p_supplier, p_user, CURRENT_DATE)
    RETURNING id_pembelian INTO v_id_pembelian;

    INSERT INTO detail_pembelian
    (id_pembelian, id_bahan, jumlah, harga_satuan, subtotal)
    VALUES
    (v_id_pembelian, p_bahan, p_jumlah, p_harga, p_jumlah * p_harga);
END;
$$;

CREATE PROCEDURE public.tambah_produksi(IN p_produksi integer, IN p_karyawan integer, IN p_produk integer, IN p_jumlah integer, IN p_upah numeric)
    LANGUAGE plpgsql
    AS $$
BEGIN
    INSERT INTO hasil_produksi
    (id_produksi, id_karyawan, id_produk,
     jumlah_hasil, upah_per_produk, total_upah)
    VALUES
    (p_produksi, p_karyawan, p_produk,
     p_jumlah, p_upah, p_jumlah * p_upah);
END;
$$;

CREATE TABLE public.app_user (
    id_user integer NOT NULL,
    id_karyawan integer,
    username character varying(50) NOT NULL,
    password character varying(100) NOT NULL,
    role character varying(20) NOT NULL
);

CREATE SEQUENCE public.app_user_id_user_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.app_user_id_user_seq OWNED BY public.app_user.id_user;

CREATE TABLE public.bahan_baku (
    id_bahan integer NOT NULL,
    nama_bahan character varying(100) NOT NULL,
    warna character varying(30),
    stok numeric(10,2) NOT NULL,
    satuan character varying(20) NOT NULL,
    harga numeric(15,2) NOT NULL,
    keterangan_harga character varying(50)
);

CREATE SEQUENCE public.bahan_baku_id_bahan_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.bahan_baku_id_bahan_seq OWNED BY public.bahan_baku.id_bahan;

CREATE TABLE public.detail_pembelian (
    id_detail integer NOT NULL,
    id_pembelian integer NOT NULL,
    id_bahan integer NOT NULL,
    jumlah numeric(10,2) NOT NULL,
    harga_satuan numeric(15,2) NOT NULL,
    subtotal numeric(15,2) NOT NULL
);

CREATE SEQUENCE public.detail_pembelian_id_detail_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.detail_pembelian_id_detail_seq OWNED BY public.detail_pembelian.id_detail;

CREATE TABLE public.hasil_produksi (
    id_hasil integer NOT NULL,
    id_produksi integer NOT NULL,
    id_karyawan integer NOT NULL,
    id_produk integer NOT NULL,
    jumlah_hasil integer NOT NULL,
    upah_per_produk numeric(15,2) NOT NULL,
    total_upah numeric(15,2) NOT NULL
);

CREATE SEQUENCE public.hasil_produksi_id_hasil_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.hasil_produksi_id_hasil_seq OWNED BY public.hasil_produksi.id_hasil;

CREATE TABLE public.karyawan (
    id_karyawan integer NOT NULL,
    nama_karyawan character varying(100) NOT NULL,
    alamat character varying(200),
    no_telepon character varying(20)
);

CREATE SEQUENCE public.karyawan_id_karyawan_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.karyawan_id_karyawan_seq OWNED BY public.karyawan.id_karyawan;

CREATE TABLE public.pembelian (
    id_pembelian integer NOT NULL,
    id_supplier integer NOT NULL,
    id_user integer,
    tanggal_pembelian date NOT NULL
);

CREATE SEQUENCE public.pembelian_id_pembelian_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.pembelian_id_pembelian_seq OWNED BY public.pembelian.id_pembelian;

CREATE TABLE public.penggajian (
    id_penggajian integer NOT NULL,
    id_karyawan integer NOT NULL,
    tanggal_penggajian date NOT NULL,
    total_gaji numeric(15,2) NOT NULL,
    status_pembayaran character varying(30) NOT NULL
);

CREATE SEQUENCE public.penggajian_id_penggajian_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.penggajian_id_penggajian_seq OWNED BY public.penggajian.id_penggajian;

CREATE TABLE public.produk (
    id_produk integer NOT NULL,
    nama_produk character varying(100) NOT NULL,
    satuan character varying(20) NOT NULL,
    harga_jual numeric(15,2) NOT NULL
);

CREATE SEQUENCE public.produk_id_produk_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.produk_id_produk_seq OWNED BY public.produk.id_produk;

CREATE TABLE public.produksi (
    id_produksi integer NOT NULL,
    tanggal_produksi date NOT NULL,
    id_user integer,
    keterangan character varying(200)
);

CREATE SEQUENCE public.produksi_id_produksi_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.produksi_id_produksi_seq OWNED BY public.produksi.id_produksi;

CREATE TABLE public.supplier (
    id_supplier integer NOT NULL,
    nama_supplier character varying(100) NOT NULL,
    alamat character varying(200),
    no_telepon character varying(20)
);

CREATE SEQUENCE public.supplier_id_supplier_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.supplier_id_supplier_seq OWNED BY public.supplier.id_supplier;

CREATE VIEW public.view_hasil_produksi AS
 SELECT karyawan.nama_karyawan,
    produk.nama_produk,
    hasil_produksi.jumlah_hasil,
    hasil_produksi.total_upah
   FROM ((public.hasil_produksi
     JOIN public.karyawan USING (id_karyawan))
     JOIN public.produk USING (id_produk));

CREATE VIEW public.view_penggajian AS
 SELECT karyawan.nama_karyawan,
    penggajian.tanggal_penggajian,
    penggajian.total_gaji,
    penggajian.status_pembayaran
   FROM (public.penggajian
     JOIN public.karyawan USING (id_karyawan));

CREATE VIEW public.view_stok_bahan AS
 SELECT nama_bahan,
    warna,
    stok,
    satuan
   FROM public.bahan_baku;

ALTER TABLE ONLY public.app_user ALTER COLUMN id_user SET DEFAULT nextval('public.app_user_id_user_seq'::regclass);

ALTER TABLE ONLY public.bahan_baku ALTER COLUMN id_bahan SET DEFAULT nextval('public.bahan_baku_id_bahan_seq'::regclass);

ALTER TABLE ONLY public.detail_pembelian ALTER COLUMN id_detail SET DEFAULT nextval('public.detail_pembelian_id_detail_seq'::regclass);

ALTER TABLE ONLY public.hasil_produksi ALTER COLUMN id_hasil SET DEFAULT nextval('public.hasil_produksi_id_hasil_seq'::regclass);

ALTER TABLE ONLY public.karyawan ALTER COLUMN id_karyawan SET DEFAULT nextval('public.karyawan_id_karyawan_seq'::regclass);

ALTER TABLE ONLY public.pembelian ALTER COLUMN id_pembelian SET DEFAULT nextval('public.pembelian_id_pembelian_seq'::regclass);

ALTER TABLE ONLY public.penggajian ALTER COLUMN id_penggajian SET DEFAULT nextval('public.penggajian_id_penggajian_seq'::regclass);

ALTER TABLE ONLY public.produk ALTER COLUMN id_produk SET DEFAULT nextval('public.produk_id_produk_seq'::regclass);

ALTER TABLE ONLY public.produksi ALTER COLUMN id_produksi SET DEFAULT nextval('public.produksi_id_produksi_seq'::regclass);

ALTER TABLE ONLY public.supplier ALTER COLUMN id_supplier SET DEFAULT nextval('public.supplier_id_supplier_seq'::regclass);

INSERT INTO public.app_user (id_user, id_karyawan, username, password, role) VALUES
  ('1', NULL, 'admin', 'diganti-saat-setup', 'admin'),
  ('2', '1', 'andi', 'diganti-saat-setup', 'karyawan'),
  ('3', '2', 'budi', 'diganti-saat-setup', 'karyawan'),
  ('4', '3', 'citra', 'diganti-saat-setup', 'karyawan');

INSERT INTO public.bahan_baku (id_bahan, nama_bahan, warna, stok, satuan, harga, keterangan_harga) VALUES
  ('1', 'PU C', NULL, '215.00', 'kg', '65500.00', 'per kg'),
  ('2', 'PU D', NULL, '130.00', 'kg', '65500.00', 'per kg'),
  ('3', 'Cat', 'Hitam', '5.00', 'kg', '650000.00', 'per warna (5 kg)'),
  ('4', 'Cat', 'Cream', '5.00', 'kg', '650000.00', 'per warna (5 kg)'),
  ('5', 'Cat', 'Abu', '5.00', 'kg', '650000.00', 'per warna (5 kg)'),
  ('6', 'Honeywax', NULL, '1.00', 'dus', '2700000.00', 'per dus (12 kaleng)'),
  ('7', 'Tinner', NULL, '5.00', 'liter', '225000.00', 'per 5 liter');

INSERT INTO public.detail_pembelian (id_detail, id_pembelian, id_bahan, jumlah, harga_satuan, subtotal) VALUES
  ('1', '1', '1', '20.00', '65500.00', '1310000.00'),
  ('2', '1', '2', '10.00', '65500.00', '655000.00'),
  ('3', '2', '3', '1.00', '650000.00', '650000.00'),
  ('4', '2', '4', '1.00', '650000.00', '650000.00'),
  ('5', '3', '6', '1.00', '2700000.00', '2700000.00'),
  ('6', '3', '7', '1.00', '225000.00', '225000.00'),
  ('7', '4', '1', '10.00', '65500.00', '655000.00');

INSERT INTO public.hasil_produksi (id_hasil, id_produksi, id_karyawan, id_produk, jumlah_hasil, upah_per_produk, total_upah) VALUES
  ('1', '1', '1', '1', '2', '200000.00', '400000.00'),
  ('2', '1', '2', '2', '10', '5000.00', '50000.00'),
  ('3', '2', '2', '3', '5', '20000.00', '100000.00'),
  ('4', '2', '3', '1', '1', '200000.00', '200000.00'),
  ('5', '1', '1', '1', '5', '200000.00', '1000000.00');

INSERT INTO public.karyawan (id_karyawan, nama_karyawan, alamat, no_telepon) VALUES
  ('1', 'Andi Saputra', 'Malang', '081234567801'),
  ('2', 'Budi Santoso', 'Malang', '081234567802'),
  ('3', 'Citra Lestari', 'Malang', '081234567803');

INSERT INTO public.pembelian (id_pembelian, id_supplier, id_user, tanggal_pembelian) VALUES
  ('1', '1', '1', '2026-11-20'),
  ('2', '2', '1', '2026-11-22'),
  ('3', '3', '1', '2026-11-25'),
  ('4', '1', '1', '2026-12-04');

INSERT INTO public.penggajian (id_penggajian, id_karyawan, tanggal_penggajian, total_gaji, status_pembayaran) VALUES
  ('1', '1', '2026-11-30', '400000.00', 'Dibayar'),
  ('2', '2', '2026-11-30', '150000.00', 'Belum Dibayar'),
  ('3', '3', '2026-11-30', '200000.00', 'Dibayar');

INSERT INTO public.produk (id_produk, nama_produk, satuan, harga_jual) VALUES
  ('1', 'Partisi', 'pcs', '2500000.00'),
  ('2', 'Pukis 3 Macam', 'pcs', '80000.00'),
  ('3', 'Integral', 'lonjor', '180000.00');

INSERT INTO public.produksi (id_produksi, tanggal_produksi, id_user, keterangan) VALUES
  ('1', '2026-11-26', '1', 'Produksi partisi dan pukis'),
  ('2', '2026-11-27', '1', 'Produksi integral dan partisi');

INSERT INTO public.supplier (id_supplier, nama_supplier, alamat, no_telepon) VALUES
  ('1', 'Supplier Bahan PU', 'Malang', '081300000001'),
  ('2', 'Supplier Cat Warna', 'Malang', '081300000002'),
  ('3', 'Supplier Bahan Pendukung', 'Malang', '081300000003');

SELECT pg_catalog.setval('public.app_user_id_user_seq', 4, true);

SELECT pg_catalog.setval('public.bahan_baku_id_bahan_seq', 7, true);

SELECT pg_catalog.setval('public.detail_pembelian_id_detail_seq', 7, true);

SELECT pg_catalog.setval('public.hasil_produksi_id_hasil_seq', 5, true);

SELECT pg_catalog.setval('public.karyawan_id_karyawan_seq', 3, true);

SELECT pg_catalog.setval('public.pembelian_id_pembelian_seq', 4, true);

SELECT pg_catalog.setval('public.penggajian_id_penggajian_seq', 3, true);

SELECT pg_catalog.setval('public.produk_id_produk_seq', 3, true);

SELECT pg_catalog.setval('public.produksi_id_produksi_seq', 2, true);

SELECT pg_catalog.setval('public.supplier_id_supplier_seq', 3, true);

ALTER TABLE ONLY public.app_user
    ADD CONSTRAINT app_user_pkey PRIMARY KEY (id_user);

ALTER TABLE ONLY public.app_user
    ADD CONSTRAINT app_user_username_key UNIQUE (username);

ALTER TABLE ONLY public.bahan_baku
    ADD CONSTRAINT bahan_baku_pkey PRIMARY KEY (id_bahan);

ALTER TABLE ONLY public.detail_pembelian
    ADD CONSTRAINT detail_pembelian_pkey PRIMARY KEY (id_detail);

ALTER TABLE ONLY public.hasil_produksi
    ADD CONSTRAINT hasil_produksi_pkey PRIMARY KEY (id_hasil);

ALTER TABLE ONLY public.karyawan
    ADD CONSTRAINT karyawan_pkey PRIMARY KEY (id_karyawan);

ALTER TABLE ONLY public.pembelian
    ADD CONSTRAINT pembelian_pkey PRIMARY KEY (id_pembelian);

ALTER TABLE ONLY public.penggajian
    ADD CONSTRAINT penggajian_pkey PRIMARY KEY (id_penggajian);

ALTER TABLE ONLY public.produk
    ADD CONSTRAINT produk_pkey PRIMARY KEY (id_produk);

ALTER TABLE ONLY public.produksi
    ADD CONSTRAINT produksi_pkey PRIMARY KEY (id_produksi);

ALTER TABLE ONLY public.supplier
    ADD CONSTRAINT supplier_pkey PRIMARY KEY (id_supplier);

ALTER TABLE ONLY public.app_user
    ADD CONSTRAINT app_user_id_karyawan_fkey FOREIGN KEY (id_karyawan) REFERENCES public.karyawan(id_karyawan);

ALTER TABLE ONLY public.detail_pembelian
    ADD CONSTRAINT detail_pembelian_id_bahan_fkey FOREIGN KEY (id_bahan) REFERENCES public.bahan_baku(id_bahan);

ALTER TABLE ONLY public.detail_pembelian
    ADD CONSTRAINT detail_pembelian_id_pembelian_fkey FOREIGN KEY (id_pembelian) REFERENCES public.pembelian(id_pembelian);

ALTER TABLE ONLY public.hasil_produksi
    ADD CONSTRAINT hasil_produksi_id_karyawan_fkey FOREIGN KEY (id_karyawan) REFERENCES public.karyawan(id_karyawan);

ALTER TABLE ONLY public.hasil_produksi
    ADD CONSTRAINT hasil_produksi_id_produk_fkey FOREIGN KEY (id_produk) REFERENCES public.produk(id_produk);

ALTER TABLE ONLY public.hasil_produksi
    ADD CONSTRAINT hasil_produksi_id_produksi_fkey FOREIGN KEY (id_produksi) REFERENCES public.produksi(id_produksi);

ALTER TABLE ONLY public.pembelian
    ADD CONSTRAINT pembelian_id_supplier_fkey FOREIGN KEY (id_supplier) REFERENCES public.supplier(id_supplier);

ALTER TABLE ONLY public.pembelian
    ADD CONSTRAINT pembelian_id_user_fkey FOREIGN KEY (id_user) REFERENCES public.app_user(id_user);

ALTER TABLE ONLY public.penggajian
    ADD CONSTRAINT penggajian_id_karyawan_fkey FOREIGN KEY (id_karyawan) REFERENCES public.karyawan(id_karyawan);

ALTER TABLE ONLY public.produksi
    ADD CONSTRAINT produksi_id_user_fkey FOREIGN KEY (id_user) REFERENCES public.app_user(id_user);

-- ############ B. TABEL DAN KOLOM TAMBAHAN ############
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

-- ############ C. OTOMATISASI ############
-- PUTrack: otomatisasi di atas tabel tim. Aman dijalankan ulang (npm run perbarui).

-- FUNCTION: tanggal hari ini menurut jam WIB (server online biasanya memakai UTC)
CREATE OR REPLACE FUNCTION hari_ini() RETURNS DATE LANGUAGE sql STABLE AS
$$ SELECT (now() AT TIME ZONE 'Asia/Jakarta')::date $$;

-- FUNCTION: status stok
CREATE OR REPLACE FUNCTION fn_status_stok(p_stok NUMERIC, p_minimum NUMERIC) RETURNS TEXT
LANGUAGE sql IMMUTABLE AS
$$ SELECT CASE WHEN p_stok <= 0 THEN 'Habis'
               WHEN p_stok <= p_minimum THEN 'Menipis'
               ELSE 'Aman' END $$;

CREATE OR REPLACE VIEW v_stok_bahan AS
SELECT id_bahan, 'BB-' || lpad(id_bahan::text, 2, '0') AS kode, concat_ws(' ', nama_bahan, warna) AS nama,
       nama_bahan, warna, stok, satuan, harga, keterangan_harga, stok_minimum,
       fn_status_stok(stok, stok_minimum) AS status
FROM bahan_baku;

CREATE OR REPLACE VIEW v_hasil_produksi AS
SELECT h.id_hasil, h.id_karyawan, h.id_produk, x.tanggal_produksi AS tanggal, h.jumlah_hasil AS jumlah,
       h.upah_per_produk AS upah_per_unit, h.total_upah, h.status, h.catatan, h.id_penggajian,
       p.nama_produk AS produk, p.satuan, k.nama_karyawan AS karyawan,
       'EMP-' || lpad(k.id_karyawan::text, 3, '0') AS kode_karyawan
FROM hasil_produksi h JOIN produksi x USING (id_produksi)
JOIN produk p ON p.id_produk = h.id_produk JOIN karyawan k ON k.id_karyawan = h.id_karyawan;

-- TRIGGER 1: setiap mutasi otomatis mengubah stok
CREATE OR REPLACE FUNCTION trg_terapkan_mutasi() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  UPDATE bahan_baku SET stok = stok + NEW.jumlah WHERE id_bahan = NEW.id_bahan;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER terapkan_mutasi AFTER INSERT ON mutasi_stok
FOR EACH ROW EXECUTE FUNCTION trg_terapkan_mutasi();

-- TRIGGER 2: pembelian (termasuk lewat procedure tim tambah_pembelian) otomatis menambah stok
CREATE OR REPLACE FUNCTION trg_stok_masuk() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO mutasi_stok (id_bahan, jenis, jumlah, id_detail, id_user)
  VALUES (NEW.id_bahan, 'Pembelian', NEW.jumlah, NEW.id_detail,
          (SELECT id_user FROM pembelian WHERE id_pembelian = NEW.id_pembelian));
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER stok_masuk AFTER INSERT ON detail_pembelian
FOR EACH ROW EXECUTE FUNCTION trg_stok_masuk();

-- TRIGGER 3: upah dihitung otomatis dari tabel produk
CREATE OR REPLACE FUNCTION trg_hitung_upah() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.upah_per_produk IS NULL
     OR TG_OP = 'UPDATE' AND NEW.id_produk IS DISTINCT FROM OLD.id_produk THEN
    SELECT upah_per_unit INTO NEW.upah_per_produk FROM produk
    WHERE id_produk = NEW.id_produk AND (aktif OR TG_OP = 'UPDATE');
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk tidak ditemukan atau sudah nonaktif.' USING ERRCODE = 'P0001';
    END IF;
  END IF;
  NEW.total_upah := round(NEW.jumlah_hasil * NEW.upah_per_produk);
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER hitung_upah BEFORE INSERT OR UPDATE OF id_produk, jumlah_hasil ON hasil_produksi
FOR EACH ROW EXECUTE FUNCTION trg_hitung_upah();

-- FUNCTION + CURSOR: potong setiap bahan di resep untuk satu hasil produksi
CREATE OR REPLACE FUNCTION fn_potong_bahan(p_hasil INT, p_produk INT, p_jumlah INT, p_user INT) RETURNS VOID
LANGUAGE plpgsql AS $$
DECLARE
  cur_bahan CURSOR FOR
    SELECT b.id_bahan, concat_ws(' ', b.nama_bahan, b.warna) AS nama, b.stok, b.satuan,
           round(r.jumlah_per_unit * p_jumlah, 2) AS butuh
    FROM resep_bahan r JOIN bahan_baku b USING (id_bahan)
    WHERE r.id_produk = p_produk
    ORDER BY b.id_bahan
    FOR UPDATE OF b;               -- dikunci supaya dua laporan bersamaan tidak bentrok
  baris RECORD;
BEGIN
  OPEN cur_bahan;
  LOOP
    FETCH cur_bahan INTO baris;
    EXIT WHEN NOT FOUND;
    IF baris.stok < baris.butuh THEN
      RAISE EXCEPTION 'Stok % tidak cukup: butuh % %, tersisa % %.',
        baris.nama, trim_scale(baris.butuh), baris.satuan, trim_scale(baris.stok), baris.satuan
        USING ERRCODE = 'P0001';
    END IF;
    IF baris.butuh > 0 THEN
      INSERT INTO mutasi_stok (id_bahan, jenis, jumlah, id_hasil, id_user)
      VALUES (baris.id_bahan, 'Produksi', -baris.butuh, p_hasil, p_user);
    END IF;
  END LOOP;
  CLOSE cur_bahan;
END $$;

-- FUNCTION: kembalikan bahan yang masih terpotong untuk satu hasil produksi
CREATE OR REPLACE FUNCTION fn_kembalikan_bahan(p_hasil INT, p_user INT) RETURNS VOID LANGUAGE sql AS $$
  INSERT INTO mutasi_stok (id_bahan, jenis, jumlah, id_hasil, id_user)
  SELECT id_bahan, 'Kembali', -SUM(jumlah), p_hasil, p_user
  FROM mutasi_stok WHERE id_hasil = p_hasil
  GROUP BY id_bahan HAVING SUM(jumlah) <> 0 ORDER BY id_bahan $$;

-- TRIGGER 4: lapor = bahan dipotong, ditolak = bahan kembali, diedit = bahan disesuaikan
CREATE OR REPLACE FUNCTION trg_atur_bahan() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM fn_potong_bahan(NEW.id_hasil, NEW.id_produk, NEW.jumlah_hasil,
      COALESCE(NEW.diperiksa_oleh, (SELECT id_user FROM app_user WHERE id_karyawan = NEW.id_karyawan ORDER BY id_user LIMIT 1)));
  ELSIF NEW.status = 'Ditolak' THEN
    IF OLD.status <> 'Ditolak' THEN PERFORM fn_kembalikan_bahan(NEW.id_hasil, NEW.diperiksa_oleh); END IF;
  ELSIF OLD.id_produk <> NEW.id_produk OR OLD.jumlah_hasil <> NEW.jumlah_hasil THEN
    PERFORM fn_kembalikan_bahan(NEW.id_hasil, NEW.diperiksa_oleh);
    PERFORM fn_potong_bahan(NEW.id_hasil, NEW.id_produk, NEW.jumlah_hasil, NEW.diperiksa_oleh);
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER atur_bahan AFTER INSERT OR UPDATE OF status, id_produk, jumlah_hasil ON hasil_produksi
FOR EACH ROW EXECUTE FUNCTION trg_atur_bahan();

-- TRIGGER 5: laporan dihapus -> bahan kembali ke stok. Yang sudah dibayar tidak boleh dihapus.
CREATE OR REPLACE FUNCTION trg_hapus_hasil() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.id_penggajian IS NOT NULL THEN
    RAISE EXCEPTION 'Laporan yang upahnya sudah dibayar tidak bisa dihapus.' USING ERRCODE = 'P0001';
  END IF;
  PERFORM fn_kembalikan_bahan(OLD.id_hasil, OLD.diperiksa_oleh);
  UPDATE mutasi_stok SET id_hasil = NULL WHERE id_hasil = OLD.id_hasil;   -- riwayat stok tetap disimpan
  RETURN OLD;
END $$;
CREATE OR REPLACE TRIGGER hapus_hasil BEFORE DELETE ON hasil_produksi
FOR EACH ROW EXECUTE FUNCTION trg_hapus_hasil();

-- FUNCTION: cari catatan produksi pada tanggal itu, atau buat baru
CREATE OR REPLACE FUNCTION fn_produksi_tanggal(p_tanggal DATE, p_user INT) RETURNS INT LANGUAGE plpgsql AS $$
DECLARE v_id INT;
BEGIN
  IF p_tanggal > hari_ini() THEN
    RAISE EXCEPTION 'Tanggal produksi tidak boleh di masa depan.' USING ERRCODE = 'P0001';
  END IF;
  PERFORM pg_advisory_xact_lock(2026, p_tanggal - DATE '2000-01-01');  -- cegah tanggal dobel
  SELECT MIN(id_produksi) INTO v_id FROM produksi WHERE tanggal_produksi = p_tanggal;
  IF v_id IS NULL THEN
    INSERT INTO produksi (tanggal_produksi, id_user, keterangan)
    VALUES (p_tanggal, p_user, 'Laporan dari web') RETURNING id_produksi INTO v_id;
  END IF;
  RETURN v_id;
END $$;

-- PROCEDURE: lapor produksi. Kalau yang menginput Admin, langsung terverifikasi.
CREATE OR REPLACE PROCEDURE sp_lapor_produksi(p_karyawan INT, p_produk INT, p_tanggal DATE, p_jumlah INT,
                                              p_catatan TEXT, p_user INT, p_admin BOOLEAN)
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO hasil_produksi (id_produksi, id_karyawan, id_produk, jumlah_hasil, catatan, status, diperiksa_oleh)
  VALUES (fn_produksi_tanggal(COALESCE(p_tanggal, hari_ini()), p_user), p_karyawan, p_produk, p_jumlah, p_catatan,
          CASE WHEN p_admin THEN 'Terverifikasi' ELSE 'Menunggu' END, CASE WHEN p_admin THEN p_user END);
END $$;

-- PROCEDURE: Admin mengedit laporan yang belum dibayar dan belum ditolak
CREATE OR REPLACE PROCEDURE sp_ubah_produksi(p_hasil INT, p_produk INT, p_tanggal DATE, p_jumlah INT, p_catatan TEXT, p_admin INT)
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE hasil_produksi
  SET id_produksi = CASE WHEN p_tanggal = (SELECT tanggal_produksi FROM produksi x WHERE x.id_produksi = hasil_produksi.id_produksi)
                         THEN id_produksi ELSE fn_produksi_tanggal(p_tanggal, p_admin) END,
      id_produk = p_produk, jumlah_hasil = p_jumlah, catatan = p_catatan, diperiksa_oleh = p_admin
  WHERE id_hasil = p_hasil AND id_penggajian IS NULL AND status <> 'Ditolak';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Laporan yang sudah dibayar atau ditolak tidak bisa diubah.' USING ERRCODE = 'P0001';
  END IF;
END $$;

-- PROCEDURE: Admin memeriksa laporan (yang sudah dibayar terkunci)
CREATE OR REPLACE PROCEDURE sp_verifikasi_produksi(p_hasil INT, p_status TEXT, p_admin INT)
LANGUAGE plpgsql AS $$
BEGIN
  IF p_status NOT IN ('Terverifikasi','Ditolak') THEN
    RAISE EXCEPTION 'Status tidak dikenal.' USING ERRCODE = 'P0001';
  END IF;
  UPDATE hasil_produksi SET status = p_status, diperiksa_oleh = p_admin
  WHERE id_hasil = p_hasil AND id_penggajian IS NULL
    AND (status = 'Menunggu' OR (status = 'Terverifikasi' AND p_status = 'Ditolak'));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Laporan ini sudah diperiksa, sudah dibayar, atau tidak ada.' USING ERRCODE = 'P0001';
  END IF;
END $$;

-- FUNCTION: upah yang sudah diverifikasi tapi belum dibayar
CREATE OR REPLACE FUNCTION fn_upah_belum_dibayar(p_karyawan INT) RETURNS NUMERIC LANGUAGE sql STABLE AS
$$ SELECT COALESCE(SUM(total_upah), 0) FROM hasil_produksi
   WHERE id_karyawan = p_karyawan AND status = 'Terverifikasi' AND id_penggajian IS NULL $$;

-- PROCEDURE: catat pembayaran ke tabel penggajian
CREATE OR REPLACE PROCEDURE sp_bayar_upah(p_karyawan INT, p_total NUMERIC)
LANGUAGE plpgsql AS $$
DECLARE v_total NUMERIC; v_gaji INT;
BEGIN
  PERFORM 1 FROM karyawan WHERE id_karyawan = p_karyawan FOR UPDATE;        -- cegah bayar dobel
  PERFORM 1 FROM hasil_produksi WHERE id_karyawan = p_karyawan FOR UPDATE;
  v_total := fn_upah_belum_dibayar(p_karyawan);
  IF v_total = 0 THEN
    RAISE EXCEPTION 'Tidak ada upah yang perlu dibayar.' USING ERRCODE = 'P0001';
  END IF;
  IF v_total <> p_total THEN
    RAISE EXCEPTION 'Total upah baru saja berubah. Cek lagi sebelum membayar.' USING ERRCODE = 'P0001';
  END IF;
  -- Kalau tim sudah membuat catatan 'Belum Dibayar', catatan itu yang dilunasi
  UPDATE penggajian SET total_gaji = v_total, tanggal_penggajian = hari_ini(), status_pembayaran = 'Dibayar'
  WHERE id_penggajian = (SELECT MIN(id_penggajian) FROM penggajian
                         WHERE id_karyawan = p_karyawan AND status_pembayaran = 'Belum Dibayar')
  RETURNING id_penggajian INTO v_gaji;
  IF v_gaji IS NULL THEN
    INSERT INTO penggajian (id_karyawan, tanggal_penggajian, total_gaji, status_pembayaran)
    VALUES (p_karyawan, hari_ini(), v_total, 'Dibayar') RETURNING id_penggajian INTO v_gaji;
  END IF;
  UPDATE hasil_produksi SET id_penggajian = v_gaji
  WHERE id_karyawan = p_karyawan AND status = 'Terverifikasi' AND id_penggajian IS NULL;
END $$;

COMMIT;

-- ############ D. CONTOH QUERY CRUD ############
-- Dibungkus BEGIN ... ROLLBACK supaya data asli tidak berubah saat dicoba.
BEGIN;

-- CREATE: tambah supplier, dan lapor produksi lewat stored procedure
INSERT INTO supplier (nama_supplier, alamat, no_telepon) VALUES ('Supplier Contoh', 'Malang', '081300000009');
CALL sp_lapor_produksi(1, 3, hari_ini(), 10, 'Contoh laporan', 1, FALSE);

-- READ: stok beserta statusnya, dan total upah per karyawan (JOIN + GROUP BY)
SELECT kode, nama, stok, satuan, status FROM v_stok_bahan ORDER BY id_bahan;
SELECT k.nama_karyawan, SUM(h.jumlah_hasil) AS total_unit, SUM(h.total_upah) AS total_upah
FROM karyawan k JOIN hasil_produksi h USING (id_karyawan)
WHERE h.status = 'Terverifikasi' GROUP BY k.id_karyawan ORDER BY total_upah DESC;

-- UPDATE: ubah batas stok minimum, dan verifikasi laporan lewat stored procedure
UPDATE bahan_baku SET stok_minimum = 50 WHERE id_bahan = 1;
DO $$
DECLARE v_id INT;
BEGIN
  SELECT MAX(id_hasil) INTO v_id FROM hasil_produksi;
  CALL sp_verifikasi_produksi(v_id, 'Terverifikasi', 1);
END $$;

-- DELETE: hapus supplier contoh dan laporan contoh
DELETE FROM supplier WHERE nama_supplier = 'Supplier Contoh';
DELETE FROM hasil_produksi WHERE id_hasil = (SELECT MAX(id_hasil) FROM hasil_produksi);

ROLLBACK;
