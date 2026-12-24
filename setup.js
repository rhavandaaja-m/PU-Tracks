// npm run setup -> menyiapkan database PUTrack
//   database kosong          : memasang salinan database tim + tambahan web
//   database tim yang asli   : npm run setup -- --pakai-yang-ada  (hanya menambah, data tim tidak dihapus)
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { buatHash } from './sandi.js';
try { process.loadEnvFile(); } catch {}
if (!process.env.DATABASE_URL) { console.error('DATABASE_URL belum diisi. Salin .env.example menjadi .env dulu.'); process.exit(1); }

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const jalankan = async f => db.query(await readFile(new URL(`./db/${f}`, import.meta.url), 'utf8'));
try {
  await db.connect();
  const { rows } = await db.query("SELECT table_name n FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'");
  const ada = new Set(rows.map(r => r.n));
  const siap = ada.has('mutasi_stok') && ada.has('app_user');   // misalnya hasil import PUTrack.sql
  if (siap && !(await db.query("SELECT 1 FROM app_user WHERE password = 'diganti-saat-setup'")).rowCount) throw new Error('Database ini sudah siap dipakai. Langsung jalankan: npm start');
  const punyaTim = ['app_user', 'karyawan', 'hasil_produksi', 'penggajian', 'bahan_baku'].every(t => ada.has(t));
  if (ada.has('pengguna')) throw new Error('Ini database PUTrack versi lama. Buat database baru yang kosong, lalu ganti DATABASE_URL.');
  if (ada.size && !punyaTim) throw new Error(`Database ini berisi ${ada.size} tabel lain. Pakai database yang kosong.`);
  if (punyaTim && !siap && !process.argv.includes('--pakai-yang-ada'))
    throw new Error('Ini database asli tim. Untuk salinan yang aman, pakai database kosong.\nKalau memang mau memakai yang ini, Backup dulu di pgAdmin, lalu: npm run setup -- --pakai-yang-ada');
  await db.query('BEGIN');
  if (!siap) {
    if (!punyaTim) await jalankan('00_tim.sql');
    await jalankan('01_tambahan.sql');
    await jalankan('02_otomatis.sql');
  }
  const akun = (await db.query("SELECT u.id_user, u.username, u.role, k.nama_karyawan AS nama FROM app_user u LEFT JOIN karyawan k USING (id_karyawan) ORDER BY 1")).rows;
  const hasil = [];
  for (const a of akun) {  // sandi lama tersimpan apa adanya di backup, jadi semuanya diganti
    const sandi = randomBytes(6).toString('base64url');
    await db.query('UPDATE app_user SET password = $2 WHERE id_user = $1', [a.id_user, await buatHash(sandi)]);
    hasil.push({ username: a.username, sandi, peran: a.role, nama: a.nama ?? '-' });
  }
  await db.query('COMMIT');
  console.log('\nDatabase PUTrack siap. CATAT akun ini, hanya ditampilkan sekali:');
  console.table(hasil);
} catch (e) {
  await db.query('ROLLBACK').catch(() => {});
  console.error('\nSetup berhenti:', e.message || e.code);
  process.exitCode = 1;
} finally { await db.end().catch(() => {}); }
