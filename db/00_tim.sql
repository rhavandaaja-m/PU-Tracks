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
