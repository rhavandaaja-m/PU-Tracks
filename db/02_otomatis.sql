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
