import express from 'express';
import pg from 'pg';
import { randomBytes, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Q } from './query.js';
import { buatHash, cocok } from './sandi.js';
try { process.loadEnvFile(); } catch {}
if (!process.env.DATABASE_URL) { console.error('DATABASE_URL belum diisi. Lihat BACA-SAYA.md.'); process.exit(1); }

pg.types.setTypeParser(1700, Number);      // NUMERIC -> angka
pg.types.setTypeParser(20, Number);        // hasil SUM/COUNT -> angka
pg.types.setTypeParser(1082, t => t);      // DATE tetap teks YYYY-MM-DD
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
pool.on('error', e => console.error('Koneksi database terputus:', e.message));
const q = async (sql, isi = []) => (await pool.query(sql, isi)).rows;
async function transaksi(kerja) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const h = await kerja((s, i) => c.query(s, i).then(r => r.rows));
    await c.query('COMMIT');
    return h;
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

// ---------- pemeriksa isian ----------
class Salah extends Error { constructor(pesan, kode = 400) { super(pesan); this.kode = kode; } }
const teks = (v, nama, maks = 80, wajib = true) => {
  const t = typeof v === 'string' ? v.trim() : '';
  if (!t && wajib) throw new Salah(`${nama} wajib diisi.`);
  if (t.length > maks) throw new Salah(`${nama} maksimal ${maks} huruf.`);
  return t || null;
};
const angka = (v, nama, min = 0, maks = 1e9) => {
  const n = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() ? Number(v) : NaN);
  if (!Number.isFinite(n) || n < min || n > maks) throw new Salah(`${nama} tidak valid.`);
  return n;
};
const bulat = (v, nama, min = 1, maks = 2147483647) => {
  const n = angka(v, nama, min, maks);
  if (!Number.isInteger(n)) throw new Salah(`${nama} harus angka bulat.`);
  return n;
};
const tanggal = v => {
  if (!v) return null;
  if (!/^\d{4}-\d\d-\d\d$/.test(v) || new Date(v + 'T00:00:00Z').toJSON()?.slice(0, 10) !== v) throw new Salah('Tanggal tidak valid.');
  return v;
};
const sandiBaru = v => {
  if (typeof v !== 'string' || v.length < 8 || v.length > 200) throw new Salah('Kata sandi minimal 8 karakter.');
  return v;
};

const app = express();
const online = process.env.NODE_ENV === 'production';
app.disable('x-powered-by');
if (online) app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" });
  next();
});
app.use(express.static(fileURLToPath(new URL('./public', import.meta.url))));
app.use('/api', express.json({ limit: '50kb' }), (req, res, next) => {
  res.set('Cache-Control', 'no-store'); req.body ??= {}; next();
});

// ---------- login ----------
const hash = t => createHash('sha256').update(t).digest('hex');
const token = req => /(?:^|;\s*)putrack=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
const gagal = new Map(); // batas percobaan login: 8x per 10 menit
const HASH_KOSONG = await buatHash(randomBytes(8).toString('hex'));

app.post('/api/login', async (req, res) => {
  const nama = teks(req.body.nama, 'Username', 50), sandi = String(req.body.sandi ?? '').slice(0, 200);
  const kunci = req.ip + '|' + nama.toLowerCase(), kini = Date.now();
  for (const [k, v] of gagal) if (v.sampai < kini) gagal.delete(k);
  const coba = gagal.get(kunci) ?? { n: 0, sampai: kini + 6e5 };
  if (coba.n >= 8) throw new Salah('Terlalu banyak percobaan. Coba lagi 10 menit lagi.', 429);
  coba.n++; gagal.set(kunci, coba);
  const [u] = await q(Q.cariPengguna, [nama]);
  const benar = await cocok(sandi, u?.password ?? HASH_KOSONG);
  if (!u || !benar) throw new Salah('Username atau kata sandi salah.', 401);
  gagal.delete(kunci);
  const t = randomBytes(32).toString('base64url'), ingat = req.body.ingat === true;
  await q(Q.bersihkanSesi);
  await q(Q.buatSesi, [hash(t), u.id_user, ingat ? '30 days' : '12 hours']);
  res.cookie('putrack', t, { httpOnly: true, sameSite: 'lax', secure: online, ...(ingat && { maxAge: 30 * 864e5 }) });
  res.json({ ok: true });
});

app.use('/api', async (req, res, next) => {
  const t = token(req);
  req.saya = t && (await q(Q.ambilSesi, [hash(t)]))[0];
  if (!req.saya) throw new Salah('Silakan masuk dulu.', 401);
  req.admin = req.saya.peran === 'Admin';
  req.milik = req.admin ? null : req.saya.id_karyawan ?? -1; // karyawan hanya melihat datanya sendiri
  if (req.method !== 'GET') res.on('finish', () => { if (res.statusCode < 400) siarkan(); });
  next();
});

// ---------- real time: setiap ada perubahan, semua layar yang terbuka diberi tahu ----------
const pendengar = new Set();
const siarkan = () => { for (const r of pendengar) r.write('data: berubah\n\n'); };
setInterval(() => { for (const r of pendengar) r.write(': masih tersambung\n\n'); }, 25000).unref();
app.get('/api/langsung', (req, res) => {
  if (process.env.VERCEL) return res.status(204).end();  // server Vercel tidak menyala terus: web memeriksa tiap 5 detik

  res.set({ 'Content-Type': 'text/event-stream', 'X-Accel-Buffering': 'no' });
  res.write('retry: 3000\n\n');
  pendengar.add(res);
  res.on('close', () => pendengar.delete(res));
});
const hanyaAdmin = (req, res, next) => { if (!req.admin) throw new Salah('Hanya Admin yang boleh melakukan ini.', 403); next(); };
const ok = res => res.json({ ok: true });

// Upah dan harga tidak pernah dikirim ke akun Karyawan, dari alamat mana pun
const RAHASIA = new Set(['harga', 'harga_jual', 'keterangan_harga', 'upah', 'upah_per_unit', 'total_upah', 'upah_hari_ini', 'belum', 'belum_dibayar', 'id_pembayaran', 'jadwal_gaji']);
app.use('/api', (req, res, next) => {
  if (!req.admin) {
    const kirim = res.json.bind(res);
    res.json = isi => kirim(JSON.parse(JSON.stringify(isi, (k, v) => RAHASIA.has(k) ? undefined : v)));
  }
  next();
});

app.get('/api/saya', (req, res) => res.json(req.saya));
app.post('/api/logout', async (req, res) => { await q(Q.hapusSesi, [hash(token(req))]); res.clearCookie('putrack'); ok(res); });
app.post('/api/saya/sandi', async (req, res) => {
  const [u] = await q(Q.sandiSaya, [req.saya.id_pengguna]);
  if (!await cocok(String(req.body.lama ?? '').slice(0, 200), u.password)) throw new Salah('Kata sandi lama salah.');
  await q(Q.gantiSandi, [req.saya.id_pengguna, await buatHash(sandiBaru(req.body.baru))]);
  await q(Q.hapusSesiLain, [req.saya.id_pengguna, hash(token(req))]);
  ok(res);
});

// ---------- dashboard ----------
app.get('/api/dashboard', async (req, res) => {
  const [r, belum, menunggu, atur, riwayat, bahan, tanpaResep] = await Promise.all([
    q(Q.ringkasBulan, [req.milik]), q(Q.belumDibayar, [req.milik]), q(Q.jumlahMenunggu, [req.milik]),
    q(Q.pengaturan), q(Q.daftarProduksi, [req.milik, null, null, null]), req.admin ? q(Q.daftarBahan) : [], req.admin ? q(Q.tanpaResep) : []]);
  res.json({ ...r[0], belum_dibayar: belum[0].n, menunggu: menunggu[0].n,
    atur: Object.fromEntries(atur.map(a => [a.kunci, a])), riwayat: riwayat.slice(0, 5),
    perlu_beli: bahan.filter(b => b.status !== 'Aman'), tanpa_resep: tanpaResep.map(p => p.nama) });
});
app.post('/api/pengaturan', hanyaAdmin, async (req, res) => {
  const info = teks(req.body.info_produksi, 'Informasi produksi', 300), jadwal = tanggal(req.body.jadwal_gaji);
  if (!jadwal) throw new Salah('Jadwal gaji wajib diisi.');
  await transaksi(async t => { await t(Q.simpanPengaturan, ['info_produksi', info]); await t(Q.simpanPengaturan, ['jadwal_gaji', jadwal]); });
  ok(res);
});

// ---------- stok bahan ----------
const isiBahan = b => [teks(b.nama, 'Nama bahan', 100), teks(b.warna, 'Warna', 30, false), teks(b.satuan, 'Satuan', 20),
  angka(b.harga, 'Harga'), teks(b.keterangan_harga, 'Keterangan harga', 50, false), angka(b.stok_minimum, 'Stok minimum', 0, 9e7)];
app.get('/api/bahan', async (req, res) => res.json(await q(Q.daftarBahan)));
app.post('/api/bahan', hanyaAdmin, async (req, res) => {
  const isi = isiBahan(req.body), awal = angka(req.body.stok || 0, 'Stok awal', 0, 9e7);
  await transaksi(async t => {
    const [b] = await t(Q.tambahBahan, isi);
    if (awal) await t(Q.mutasi, [b.id_bahan, 'Saldo awal', awal, req.saya.id_pengguna]);
  });
  ok(res);
});
app.put('/api/bahan/:id', hanyaAdmin, async (req, res) => { await q(Q.ubahBahan, [bulat(req.params.id, 'Bahan'), ...isiBahan(req.body)]); ok(res); });
app.get('/api/bahan/:id/riwayat', hanyaAdmin, async (req, res) => res.json(await q(Q.riwayatBahan, [bulat(req.params.id, 'Bahan')])));
app.post('/api/bahan/:id/stok', hanyaAdmin, async (req, res) => {
  const id = bulat(req.params.id, 'Bahan'), koreksi = req.body.jenis === 'Koreksi', n = angka(req.body.jumlah, 'Jumlah', koreksi ? -9e7 : 0.01, 9e7);
  if (Math.abs(n) < 0.01) throw new Salah('Jumlah tidak boleh nol.');
  if (koreksi) await q(Q.mutasi, [id, 'Koreksi', n, req.saya.id_pengguna]);
  else await q(Q.beli, [bulat(req.body.id_supplier, 'Supplier'), req.saya.id_pengguna, id, n, angka(req.body.total, 'Total harga', 0, 1e12) / n]);
  ok(res);
});

// ---------- supplier ----------
const isiSupplier = b => [teks(b.nama, 'Nama supplier', 100), teks(b.alamat, 'Alamat', 200, false), teks(b.no_telepon, 'No. telepon', 20, false)];
app.get('/api/supplier', hanyaAdmin, async (req, res) => res.json(await q(Q.daftarSupplier)));
app.post('/api/supplier', hanyaAdmin, async (req, res) => { await q(Q.tambahSupplier, isiSupplier(req.body)); ok(res); });
app.put('/api/supplier/:id', hanyaAdmin, async (req, res) => { await q(Q.ubahSupplier, [bulat(req.params.id, 'Supplier'), ...isiSupplier(req.body)]); ok(res); });

// ---------- produk & resep ----------
app.get('/api/produk', async (req, res) => res.json(await q(Q.daftarProduk)));
async function simpanProduk(req, res) {
  const b = req.body, isi = [teks(b.nama, 'Nama produk'), teks(b.satuan, 'Satuan', 20), angka(b.upah_per_unit, 'Upah per unit'), angka(b.harga_jual, 'Harga jual'), b.aktif !== false];
  const resep = (Array.isArray(b.resep) ? b.resep : []).map(r => [bulat(r.id_bahan, 'Bahan'), angka(r.jumlah, 'Jumlah bahan', 0.0001, 1e6)]);
  await transaksi(async t => {
    let id = req.params.id && bulat(req.params.id, 'Produk');
    if (id) { await t(Q.ubahProduk, [id, ...isi]); await t(Q.hapusResep, [id]); }
    else id = (await t(Q.tambahProduk, isi))[0].id_produk;
    for (const r of resep) await t(Q.tambahResep, [id, ...r]);
  });
  ok(res);
}
app.post('/api/produk', hanyaAdmin, simpanProduk);
app.put('/api/produk/:id', hanyaAdmin, simpanProduk);

// ---------- hasil produksi ----------
const isiProduksi = b => [bulat(b.id_produk, 'Produk'), tanggal(b.tanggal), bulat(b.jumlah, 'Jumlah', 1, 100000), teks(b.catatan, 'Catatan', 200, false)];
app.get('/api/produksi', async (req, res) => {
  const { produk, tgl, status } = req.query;
  const [data, tanggal2, hari] = await Promise.all([
    q(Q.daftarProduksi, [req.milik, produk ? bulat(produk, 'Produk') : null, tanggal(tgl), typeof status === 'string' && status ? status : null]),
    q(Q.daftarTanggal, [req.milik]), q(Q.upahHariIni, [req.milik])]);
  res.json({ data, tanggal: tanggal2.map(t => t.tanggal), upah_hari_ini: hari[0].n, unit_hari_ini: hari[0].unit });
});
app.post('/api/produksi', async (req, res) => {
  const isi = isiProduksi(req.body);
  await q(Q.lapor, [req.admin ? bulat(req.body.id_karyawan, 'Karyawan') : req.milik, ...isi, req.saya.id_pengguna, req.admin]);
  ok(res);
});
app.put('/api/produksi/:id', hanyaAdmin, async (req, res) => {
  if (!req.body.tanggal) throw new Salah('Tanggal wajib diisi.');
  await q(Q.ubahProduksi, [bulat(req.params.id, 'Laporan'), ...isiProduksi(req.body), req.saya.id_pengguna]); ok(res);
});
app.post('/api/produksi/:id/verifikasi', hanyaAdmin, async (req, res) => {
  await q(Q.verifikasi, [bulat(req.params.id, 'Laporan'), teks(req.body.status, 'Status', 20), req.saya.id_pengguna]); ok(res);
});

// ---------- upah, laporan, karyawan ----------
app.get('/api/upah', hanyaAdmin, async (req, res) => {
  const [daftar, riwayat] = await Promise.all([q(Q.daftarUpah), q(Q.riwayatBayar)]);
  res.json({ daftar, riwayat });
});
app.post('/api/upah/:id/bayar', hanyaAdmin, async (req, res) => {
  await q(Q.bayar, [bulat(req.params.id, 'Karyawan'), angka(req.body.total, 'Total', 0, 1e12)]); ok(res);
});
app.get('/api/laporan', hanyaAdmin, async (req, res) => {
  const bulan = String(req.query.bulan || '');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan)) throw new Salah('Bulan tidak valid.');
  const [karyawan, bahan] = await Promise.all([q(Q.laporanKaryawan, [bulan]), q(Q.laporanBahan, [bulan])]);
  res.json({ karyawan, bahan });
});
const isiOrang = b => [teks(b.nama, 'Nama', 100), teks(b.alamat, 'Alamat', 200, false), teks(b.no_telepon, 'No. telepon', 20, false), teks(b.jabatan, 'Jabatan')];
app.get('/api/karyawan', hanyaAdmin, async (req, res) => res.json(await q(Q.daftarPengguna)));
app.post('/api/karyawan', hanyaAdmin, async (req, res) => {
  const isi = isiOrang(req.body), nama = teks(req.body.username, 'Username', 50), sandi = await buatHash(sandiBaru(req.body.sandi));
  await transaksi(async t => t(Q.tambahAkun, [(await t(Q.tambahKaryawan, isi))[0].id_karyawan, nama, sandi]));
  ok(res);
});
app.put('/api/karyawan/:id', hanyaAdmin, async (req, res) => {
  const id = bulat(req.params.id, 'Karyawan'), nama = teks(req.body.username, 'Username', 50);
  const u = (await q(Q.daftarPengguna)).find(x => x.id_pengguna === id);
  if (!u) throw new Salah('Akun tidak ditemukan.', 404);
  const isi = u.id_karyawan && isiOrang(req.body);          // akun Admin hanya punya username
  await transaksi(async t => { await t(Q.ubahUsername, [id, nama]); if (isi) await t(Q.ubahKaryawan, [id, ...isi]); });
  ok(res);
});
app.post('/api/karyawan/:id/aktif', hanyaAdmin, async (req, res) => { await q(Q.aturAktif, [bulat(req.params.id, 'Karyawan'), req.body.aktif === true]); ok(res); });
app.post('/api/karyawan/:id/sandi', hanyaAdmin, async (req, res) => {
  const id = bulat(req.params.id, 'Karyawan');
  if (!(await q(Q.daftarPengguna)).some(u => u.id_pengguna === id && u.peran === 'Karyawan')) throw new Salah('Karyawan tidak ditemukan.', 404);
  await q(Q.gantiSandi, [id, await buatHash(sandiBaru(req.body.sandi))]);
  await q(Q.hapusSesiLain, [id, '']);
  ok(res);
});

// ---------- hapus ----------
const HAPUS = {
  produksi: (t, id) => t(Q.hapusProduksi, [id]),
  produk: (t, id) => t(Q.hapusProduk, [id]),
  supplier: (t, id) => t(Q.hapusSupplier, [id]),
  bahan: async (t, id) => { await t(Q.hapusSaldoAwal, [id]); return t(Q.hapusBahan, [id]); },
  karyawan: async (t, id) => { const r = await t(Q.hapusAkun, [id]); if (r[0]?.id_karyawan) await t(Q.hapusKaryawan, [r[0].id_karyawan]); return r; },
};
for (const [nama, kerja] of Object.entries(HAPUS)) app.delete(`/api/${nama}/:id`, hanyaAdmin, async (req, res) => {
  const id = bulat(req.params.id, 'Data');
  await transaksi(async t => { if (!(await kerja(t, id)).length) throw new Salah('Data tidak ditemukan.', 404); });
  ok(res);
});

app.use('/api', () => { throw new Salah('Alamat tidak ditemukan.', 404); });
app.use((e, req, res, next) => {
  if (e instanceof Salah) return res.status(e.kode).json({ pesan: e.message });
  if (e.code === 'P0001') return res.status(400).json({ pesan: e.message });          // pesan dari trigger/procedure
  if (e.code === '23505') return res.status(400).json({ pesan: 'Data itu sudah ada (misalnya username dobel).' });
  if (e.code === '23514' || e.code === '22003') return res.status(400).json({ pesan: 'Ditolak database: angkanya di luar batas (misalnya stok jadi minus).' });
  if (e.code === '23503') return res.status(400).json({ pesan: req.method === 'DELETE' ? 'Tidak bisa dihapus karena sudah dipakai di data lain (riwayat produksi, pembelian, resep, atau gaji).' : 'Data terkait tidak ditemukan.' });
  if (e.type?.startsWith('entity.')) return res.status(400).json({ pesan: 'Isian tidak terbaca.' });
  console.error(e);
  res.status(500).json({ pesan: 'Server atau database sedang bermasalah. Coba lagi sebentar.' });
});
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`PUTrack berjalan di http://localhost:${port}`));
