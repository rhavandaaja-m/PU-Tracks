// npm run perbarui -> memasang otomatisasi versi terbaru TANPA menghapus data
import { readFile } from 'node:fs/promises';
import pg from 'pg';
try { process.loadEnvFile(); } catch {}
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
try {
  await db.connect();
  await db.query('BEGIN');
  await db.query(await readFile(new URL('./db/02_otomatis.sql', import.meta.url), 'utf8'));
  await db.query('COMMIT');
  console.log('Otomatisasi database sudah versi terbaru. Data tetap aman.');
} catch (e) { console.error('Gagal memperbarui, tidak ada yang berubah:', e.message || e.code); process.exitCode = 1; }
finally { await db.end().catch(() => {}); }
