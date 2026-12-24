// ---------- alat bantu ----------
const $ = (s, el = document) => el.querySelector(s);
class Aman { constructor(s) { this.s = s; } toString() { return this.s; } }
const aman = v => v instanceof Aman ? v.s : Array.isArray(v) ? v.map(aman).join('') : v == null || v === false ? '' :
  String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// h`...` otomatis menetralkan teks dari pengguna, supaya tidak bisa menyisipkan kode
const h = (t, ...v) => new Aman(t.reduce((a, s, i) => a + aman(v[i - 1]) + s));
const num = (n, d = 2) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: d });
const rp = n => 'Rp ' + num(Math.trunc(n), 0);
const tgl = s => new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
const waktu = s => new Date(s).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
const hariIni = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
const inisial = n => n.split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const GAMBAR = {
  dash: '<rect x="4" y="4" width="6" height="8"/><rect x="14" y="4" width="6" height="4"/><rect x="4" y="16" width="6" height="4"/><rect x="14" y="12" width="6" height="8"/>',
  stok: '<path d="M4 4h16v5H4zM5 9v11h14V9M10 13h4"/>', prod: '<path d="M5 20h12M8 20l1-9M14 20l-3-9"/><circle cx="9" cy="8" r="3"/><path d="M12 7l5-3M17 4l3 1M17 4l1 4"/>',
  orang: '<circle cx="12" cy="8" r="4"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6z"/>', gembok: '<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  mata: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
  cari: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', tambah: '<path d="M12 5v14M5 12h14"/>', kiri: '<path d="M19 12H5M11 6l-6 6 6 6"/>', kanan: '<path d="M9 6l6 6-6 6"/>',
  panah: '<path d="M5 12h14M13 6l6 6-6 6"/>', uang: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M21 10h-5a2.5 2.5 0 0 0 0 5h5"/>', lapor: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  keluar: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>', silang: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const ikon = n => new Aman(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${GAMBAR[n]}</svg>`);
const logo = new Aman('<span class="logo" role="img" aria-label="PUTrack"><i></i>PUTrack</span>');
const lencana = (t, c = t) => h`<span class="lencana l-${c}">${t}</span>`;
const kosong = t => h`<div class="kartu kosong">${t}</div>`;
let jam;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('ada'); clearTimeout(jam); jam = setTimeout(() => e.classList.remove('ada'), 3500); }

async function api(jalur, isi, metode = isi ? 'POST' : 'GET') {
  let r;
  try { r = await fetch('/api' + jalur, { method: metode, ...(isi && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) }) }); }
  catch { throw new Error('Tidak ada koneksi internet.'); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && saya) { saya = null; tutup(); login(); }
  if (!r.ok) throw new Error(d.pesan || 'Terjadi kesalahan.');
  return d;
}

// ---------- keadaan ----------
let terakhir = '', saya = null, S = {}, saring = { cari: '', status: 'Semua', produk: '', tgl: '', periksa: '' }, urut = 0;
const admin = () => saya?.peran === 'Admin';
const dlg = $('#dialog');
const tutup = () => dlg.open && dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) tutup(); });

function dialog(judul, isi, simpan, { tombol = 'Simpan', warna = '' } = {}) {
  dlg.innerHTML = h`<form><h2>${judul}</h2>${isi}<p class="galat" role="alert"></p>
    <div class="dlg-aksi"><button type="button" class="tmb g" data-aksi="tutup">Batal</button><button class="tmb ${warna}">${tombol}</button></div></form>`;
  const f = $('form', dlg);
  f.onsubmit = async e => {
    e.preventDefault();
    const b = $('.dlg-aksi .tmb:last-child', f); b.disabled = true; $('.galat', f).textContent = '';
    try { const pesan = await simpan(Object.fromEntries(new FormData(f)), f); tutup(); toast(typeof pesan === 'string' ? pesan : 'Tersimpan.'); await tampil(); }
    catch (x) { $('.galat', f).textContent = x.message; } finally { b.disabled = false; }
  };
  if (!dlg.open) dlg.showModal();
  return f;
}
const isian = (label, nama, nilai = '', atr = '') => h`<label>${label}<input name="${nama}" value="${nilai ?? ''}" ${new Aman(atr)}></label>`;
const WAJIB = 'required', ANGKA = 'type="number" inputmode="decimal" step="any" min="0" required';

// ---------- login ----------
function login() {
  $('#app').innerHTML = h`<div class="masuk">${logo}
    <form class="kartu" id="flogin"><h1>Masuk ke Akun</h1><p class="kecil">Pantau stok bahan baku dan produksi harian.</p>
      <label for="u">Username</label><span class="ikon-isi">${ikon('orang')}<input id="u" name="nama" autocomplete="username" autocapitalize="none" required></span>
      <label for="p">Kata Sandi</label><span class="ikon-isi">${ikon('gembok')}<input id="p" name="sandi" type="password" autocomplete="current-password" required>
        <button type="button" class="mata" data-aksi="intip" aria-label="Tampilkan kata sandi">${ikon('mata')}</button></span>
      <div class="baris"><label class="cek"><input type="checkbox" name="ingat" checked>Ingat perangkat ini</label><button type="button" class="tautan" data-aksi="lupa">Lupa sandi?</button></div>
      <button class="tmb p">Masuk ke PUTrack ${ikon('panah')}</button><p class="galat" role="alert"></p></form>
    <div class="info">${ikon('info')}<p>Akses tersedia untuk <b>Admin</b> &amp; <b>Karyawan Produksi</b>. Tampilan menyesuaikan akun Anda.</p></div></div>`;
  $('#flogin').onsubmit = async e => {
    e.preventDefault(); const f = e.target, b = $('.tmb', f); b.disabled = true; $('.galat', f).textContent = '';
    try { await api('/login', { nama: f.nama.value, sandi: f.sandi.value, ingat: f.ingat.checked }); saya = await api('/saya'); location.hash = ''; await tampil(); }
    catch (x) { $('.galat', f).textContent = x.message; b.disabled = false; }
  };
}

// ---------- kerangka ----------
const NAV = [['', 'Dashboard', 'dash'], ['stok', 'Stok', 'stok'], ['produksi', 'Produksi', 'prod'], ['profil', 'Profil', 'orang']];
const INDUK = { upah: 'profil', laporan: 'profil', master: 'profil', karyawan: 'profil' };
const kepala = (judul, sub, { kiri, kanan } = {}) => h`<div class="isi">${kiri}<div><h1>${judul}</h1><p>${sub}</p></div>${kanan}</div>`;
const tombolKembali = ke => h`<a class="kembali" href="#${ke}" aria-label="Kembali">${ikon('kiri')}</a>`;
const barisProduksi = r => h`<div class="baris"><div><h3>${admin() ? r.karyawan + ' • ' : ''}${r.produk} • ${num(r.jumlah)} ${r.satuan}</h3>
  <p class="kecil">${tgl(r.tanggal)}${admin() && ` • Upah ${rp(r.upah_per_unit)}/${r.satuan}`}${admin() && r.status !== 'Terverifikasi' ? ' • ' + r.status : ''}</p></div>${admin() ? h`<span class="uang ${r.status === 'Ditolak' ? 'coret' : ''}">${rp(r.total_upah)}</span>` : lencana(r.status)}</div>`;

const HAL = {
  async ''() {
    const d = S.dash = await api('/dashboard'), info = d.atur.info_produksi, jadwal = d.atur.jadwal_gaji;
    const bulan = new Date(d.hari_ini + 'T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const kInfo = h`<section class="kartu"><div class="baris"><h2>Informasi Produksi Terbaru</h2>${info && lencana(info.diubah === d.hari_ini ? 'Hari ini' : tgl(info.diubah), 'kuning')}</div>
      <p style="margin-top:8px">${info?.nilai || 'Belum ada informasi.'}</p>${admin() && h`<button class="tautan" data-aksi="atur">Ubah info &amp; jadwal gaji</button>`}</section>`;
    const riwayat = h`<section><div class="baris"><h2>${admin() ? 'Produksi Terakhir' : 'Riwayat Produksi Saya'}</h2><a class="tautan" href="#produksi">Detail</a></div>
      ${d.riwayat.length ? h`<div class="kartu daftar">${d.riwayat.map(barisProduksi)}</div>` : kosong('Belum ada laporan produksi.')}</section>`;
    const atas = h`<div class="isi"><span class="inisial">${inisial(saya.nama)}</span><div><p>Selamat datang,</p><h1>${saya.nama}</h1></div>${lencana(saya.peran, 'kuning')}</div>`;
    if (admin()) return [atas, h`<div class="dua lebar">
        <div class="kartu"><p class="kecil">Total Produksi</p><p class="angka biru">${num(d.unit)} Unit</p><p class="kecil">${bulan}</p></div>
        <a class="kartu k" href="#upah" style="color:inherit;text-decoration:none"><p class="kecil">Upah Siap Dibayar</p><p class="angka">${rp(d.belum_dibayar)}</p><p class="kecil">${jadwal ? 'Jadwal ' + tgl(jadwal.nilai) : 'Lihat & bayar'}</p></a>
        <button class="kartu" data-aksi="ke-periksa" style="text-align:left"><p class="kecil">Menunggu Verifikasi</p><p class="angka biru">${d.menunggu} Laporan</p><p class="kecil">Periksa sekarang</p></button>
        <a class="kartu" href="#stok" style="color:inherit;text-decoration:none"><p class="kecil">Bahan Perlu Dibeli</p><p class="angka biru">${d.perlu_beli.length} Bahan</p><p class="kecil">Menipis atau habis</p></a></div>
      ${d.tanpa_resep.length > 0 && h`<div class="info">${ikon('info')}<p><b>Stok belum terpotong otomatis</b> untuk ${d.tanpa_resep.join(', ')}, karena resepnya belum diisi. <a href="#master">Isi resep</a></p></div>`}
      ${d.perlu_beli.length > 0 && h`<section><h2 style="margin-bottom:8px">Segera Beli</h2><div class="kartu daftar">${d.perlu_beli.map(b => h`<div class="baris"><div><h3>${b.nama}</h3><p class="kecil">Batas minimum ${num(b.stok_minimum)} ${b.satuan}</p></div><div class="kanan"><b>${num(b.stok)} ${b.satuan}</b><br>${lencana(b.status)}</div></div>`)}</div></section>`}
      ${kInfo}${riwayat}`];
    return [atas, h`<div class="dua"><div class="kartu"><p class="kecil">Total Produk Dihasilkan</p><p class="angka biru">${num(d.unit)} Unit</p><p class="kecil">Periode ${bulan}</p></div>
        <div class="kartu k"><p class="kecil">Menunggu Diperiksa</p><p class="angka">${d.menunggu} Laporan</p><p class="kecil">Oleh Admin</p></div></div>
      ${kInfo}${riwayat}<button class="tmb p" data-aksi="lapor">${ikon('tambah')} Lapor Hasil Produksi</button>`];
  },
  async stok() {
    S.bahan = await api('/bahan');
    return [kepala('Stok Bahan Baku', `${S.bahan.length} bahan terdaftar`, { kanan: admin() && h`<button class="tmb k s" data-aksi="bahan-baru">${ikon('tambah')} Tambah Bahan</button>` }),
      h`<span class="ikon-isi">${ikon('cari')}<input id="cari" type="search" placeholder="Cari PU C, Cat Hitam, Honeywax…" aria-label="Cari bahan" value="${saring.cari}"></span>
      <div class="pil">${['Semua', 'Aman', 'Menipis', 'Habis'].map(s => h`<button data-aksi="saring-stok" data-id="${s}" aria-pressed="${saring.status === s}">${s}</button>`)}</div>
      <div id="isi-stok">${isiStok()}</div>`];
  },
  async produksi() {
    const [d, produk] = await Promise.all([api('/produksi?' + new URLSearchParams({ produk: saring.produk, tgl: saring.tgl, status: saring.periksa })), api('/produk')]);
    S.produk = produk; S.produksi = d.data;
    const pilih = (id, label, isi) => h`<select data-saring="${id}" aria-label="${label}" style="background:#fff;margin:0"><option value="">${label}</option>${isi.map(([v, t]) => h`<option value="${v}" ${String(v) === saring[id] ? 'selected' : ''}>${t}</option>`)}</select>`;
    return [kepala(admin() ? 'Hasil Produksi' : 'Hasil Produksi Saya', admin() ? 'Periksa laporan karyawan' : `${saya.nama} • ${saya.jabatan}`, { kiri: tombolKembali(''), kanan: h`<button class="tmb k s" data-aksi="lapor">${ikon('tambah')} ${admin() ? 'Input' : 'Lapor'}</button>` }),
      h`<div class="kartu k"><p class="kecil">${admin() ? 'Estimasi upah hari ini' : 'Produksi hari ini'}</p><p class="angka">${admin() ? rp(d.upah_hari_ini) : num(d.unit_hari_ini) + ' Unit'}</p><p class="kecil">Termasuk laporan yang belum diverifikasi</p></div>
      <div class="dua">${pilih('produk', 'Semua Produk', produk.map(p => [p.id_produk, p.nama]))}${pilih('tgl', 'Semua Tanggal', d.tanggal.map(t => [t, tgl(t)]))}</div>
      ${admin() && h`<div class="pil">${[['', 'Semua'], ['Menunggu', 'Menunggu'], ['Terverifikasi', 'Terverifikasi'], ['Ditolak', 'Ditolak']].map(([v, t]) => h`<button data-aksi="saring-periksa" data-id="${v}" aria-pressed="${saring.periksa === v}">${t}</button>`)}</div>`}
      ${d.data.length ? h`<div class="grid">${d.data.map(r => h`<article class="kartu"><div class="baris"><div><p class="mono">${tgl(r.tanggal)}</p><h2>${r.produk}</h2>${admin() && h`<p class="kecil">${r.karyawan} (${r.kode_karyawan})</p>`}</div><div class="kanan">${lencana(r.status)}${r.id_pembayaran && h`<br>${lencana('Dibayar')}`}</div></div>
        ${r.catatan && h`<p class="kecil">Catatan: ${r.catatan}</p>`}
        <div class="baris garis"><span class="kecil">${admin() ? `${num(r.jumlah)} ${r.satuan} × ${rp(r.upah_per_unit)}` : 'Jumlah'}</span><span class="uang ${r.status === 'Ditolak' ? 'coret' : ''}">${admin() ? rp(r.total_upah) : `${num(r.jumlah)} ${r.satuan}`}</span></div>
        ${admin() && r.status === 'Menunggu' && h`<div class="aksi" style="margin-top:12px"><button class="tmb g s" data-aksi="tolak" data-id="${r.id_produksi}">Tolak</button><button class="tmb s" data-aksi="setuju" data-id="${r.id_produksi}">Verifikasi</button></div>`}
        ${admin() && !r.id_pembayaran && r.status !== 'Ditolak' && h`<div class="aksi" style="margin-top:8px"><button class="tmb g s" data-aksi="edit-produksi" data-id="${r.id_produksi}">Edit</button>${r.status === 'Terverifikasi' && h`<button class="tmb g s" data-aksi="tolak" data-id="${r.id_produksi}">Batalkan</button>`}<button type="button" class="tmb g s hapus" data-aksi="hapus" data-jalur="/produksi/${r.id_produksi}" data-nama="laporan ${r.produk} ${num(r.jumlah)} ${r.satuan}">Hapus</button></div>`}
        ${admin() && r.status === 'Ditolak' && h`<div class="aksi" style="margin-top:12px"><button type="button" class="tmb g s hapus" data-aksi="hapus" data-jalur="/produksi/${r.id_produksi}" data-nama="laporan ${r.produk} ${num(r.jumlah)} ${r.satuan}">Hapus</button></div>`}</article>`)}</div>`
        : kosong(saring.produk || saring.tgl || saring.periksa ? 'Tidak ada laporan yang cocok dengan saringan ini.' : 'Belum ada laporan produksi.')}`];
  },
  async profil() {
    const link = (ke, ik, t) => h`<a class="baris" href="#${ke}"><span style="display:flex;gap:12px;align-items:center;font-weight:600"><span class="biru" style="display:grid">${ikon(ik)}</span>${t}</span>${ikon('kanan')}</a>`;
    const info = (a, b) => h`<div class="baris"><span class="kecil">${a}</span><span style="overflow-wrap:anywhere;text-align:right">${b}</span></div>`;
    return [h`<div class="isi"><span class="inisial">${inisial(saya.nama)}</span><div><h1>${saya.nama}</h1>${lencana(saya.jabatan, 'kuning')}</div></div>`,
      h`<div class="kartu daftar">${info('Peran', saya.peran)}${info('Username', saya.username)}${info(admin() ? 'ID Admin' : 'ID Karyawan', saya.kode)}${saya.alamat && info('Alamat', saya.alamat)}${saya.no_telepon && info('No. Telepon', saya.no_telepon)}</div>
      <div class="kartu daftar">${admin() && [link('upah', 'uang', 'Pembayaran Upah'), link('laporan', 'lapor', 'Laporan Produksi & Stok'), link('master', 'stok', 'Produk, Resep & Supplier'), link('karyawan', 'orang', 'Data Karyawan')]}
        <button class="baris" data-aksi="ganti-sandi"><span style="display:flex;gap:12px;align-items:center;font-weight:600"><span class="biru" style="display:grid">${ikon('gembok')}</span>Ganti Kata Sandi</span>${ikon('kanan')}</button></div>
      <button class="tmb m p" data-aksi="keluar">${ikon('keluar')} Keluar dari Akun</button>`];
  },
  async upah() {
    const d = S.upah = await api('/upah');
    return [kepala('Pembayaran Upah', 'Hanya laporan terverifikasi yang bisa dibayar', { kiri: tombolKembali('profil') }),
      h`<div class="grid">${d.daftar.map(u => h`<div class="kartu"><div class="baris"><div><h2>${u.nama}</h2><p class="kecil">${u.kode}${u.menunggu > 0 ? ` • ${u.menunggu} laporan belum diperiksa` : ''}</p></div><span class="uang">${rp(u.belum)}</span></div>
        ${u.belum > 0 ? h`<button class="tmb k p" style="margin-top:12px" data-aksi="bayar" data-id="${u.id_karyawan}">Tandai Sudah Dibayar</button>` : h`<p class="kecil garis" style="margin-top:8px">Tidak ada upah tertunda.</p>`}</div>`)}</div>
      <section><h2 style="margin-bottom:8px">Riwayat Pembayaran</h2>${d.riwayat.length ? h`<div class="kartu daftar">${d.riwayat.map(r => h`<div class="baris"><div><h3>${r.nama}</h3><p class="kecil">${tgl(r.tanggal)}</p></div><span class="uang">${rp(r.total)}</span></div>`)}</div>` : kosong('Belum ada pembayaran.')}</section>`];
  },
  async laporan() {
    S.bulan ||= hariIni().slice(0, 7);
    const d = await api('/laporan?bulan=' + S.bulan), total = d.karyawan.reduce((a, r) => a + r.upah, 0);
    return [kepala('Laporan Produksi & Stok', 'Rekap per bulan', { kiri: tombolKembali('profil'), kanan: h`<button class="tmb k s" data-aksi="cetak">Cetak / PDF</button>` }),
      h`<label style="margin:0">Bulan<input type="month" id="bulan" value="${S.bulan}" style="background:#fff"></label>
      <section class="kartu"><h2>Produksi per Karyawan</h2><p class="kecil">Hanya yang sudah diverifikasi</p>${d.karyawan.length ? h`<div class="gulir"><table><tr><th>Karyawan<th>Produk<th class="n">Jumlah<th class="n">Upah</tr>${d.karyawan.map(r => h`<tr><td>${r.karyawan}<td>${r.produk}<td class="n">${num(r.jumlah)} ${r.satuan}<td class="n">${rp(r.upah)}</tr>`)}<tr><th colspan="3">Total<th class="n">${rp(total)}</tr></table></div>` : h`<p class="kosong">Tidak ada data bulan ini.</p>`}</section>
      <section class="kartu"><h2>Pergerakan Bahan Baku</h2><div class="gulir"><table><tr><th>Bahan<th class="n">Masuk<th class="n">Terpakai<th class="n">Koreksi<th class="n">Stok sekarang</tr>${d.bahan.map(b => h`<tr><td>${b.nama}<td class="n">${num(b.masuk)}<td class="n">${num(b.terpakai)}<td class="n">${num(b.koreksi)}<td class="n">${num(b.stok)} ${b.satuan}</tr>`)}</table></div></section>`];
  },
  async master() {
    [S.produk, S.bahan, S.supplier] = await Promise.all([api('/produk'), api('/bahan'), api('/supplier')]);
    return [kepala('Produk, Resep & Supplier', 'Upah, harga jual, dan resep bahan', { kiri: tombolKembali('profil'), kanan: h`<button class="tmb k s" data-aksi="produk">${ikon('tambah')} Produk</button>` }),
      h`<div class="info">${ikon('info')}<p>Resep menentukan berapa bahan yang otomatis terpotong untuk <b>setiap 1 unit</b> produk. Pastikan angkanya sesuai takaran asli.</p></div>
      <div class="grid">${S.produk.map(p => h`<article class="kartu"><div class="baris"><div><h2>${p.nama}</h2><p class="kecil">Upah ${rp(p.upah_per_unit)}/${p.satuan} • Jual ${rp(p.harga_jual)}${!p.aktif ? ' • Nonaktif' : ''}</p></div><button class="tmb g s" data-aksi="produk" data-id="${p.id_produk}">Ubah</button><button type="button" class="tmb g s hapus" data-aksi="hapus" data-jalur="/produk/${p.id_produk}" data-nama="produk ${p.nama}">Hapus</button></div>
        <div class="garis kecil">${p.resep.length ? p.resep.map(r => h`<div class="baris"><span>${r.nama}</span><span>${num(r.jumlah, 4)} ${r.satuan}</span></div>`) : 'Belum ada resep. Stok tidak akan terpotong.'}</div></article>`)}</div>
      <section><div class="baris"><h2>Supplier</h2><button class="tautan" data-aksi="supplier">+ Tambah</button></div>${S.supplier.length ? h`<div class="kartu daftar">${S.supplier.map(x => h`<button class="baris" data-aksi="supplier" data-id="${x.id_supplier}"><div><h3>${x.nama}</h3><p class="kecil">${[x.alamat, x.no_telepon].filter(Boolean).join(' • ')}</p></div>${ikon('kanan')}</button>`)}</div>` : kosong('Belum ada supplier.')}</section>`];
  },
  async karyawan() {
    S.karyawan = await api('/karyawan');
    return [kepala('Data Karyawan', `${S.karyawan.length} akun`, { kiri: tombolKembali('profil'), kanan: h`<button class="tmb k s" data-aksi="karyawan-baru">${ikon('tambah')} Karyawan</button>` }),
      h`<div class="grid">${S.karyawan.map(u => h`<article class="kartu"><div class="baris"><div><h2>${u.nama}</h2><p class="kecil">${u.kode} • ${u.username} • ${u.jabatan}</p></div>${lencana(u.aktif ? u.peran : 'Nonaktif', u.aktif ? 'kuning' : 'Habis')}</div>
        <div class="aksi" style="margin-top:12px"><button class="tmb g s" data-aksi="edit-orang" data-id="${u.id_pengguna}">Edit</button>${u.peran === 'Karyawan' && h`<button class="tmb g s" data-aksi="reset" data-id="${u.id_pengguna}">Reset Sandi</button><button class="tmb g s" data-aksi="aktif" data-id="${u.id_pengguna}">${u.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button><button type="button" class="tmb g s hapus" data-aksi="hapus" data-jalur="/karyawan/${u.id_pengguna}" data-nama="karyawan ${u.nama}">Hapus</button>`}</div></article>`)}</div>`];
  },
};
function isiStok() {
  const c = saring.cari.toLowerCase(), d = S.bahan.filter(b => (saring.status === 'Semua' || b.status === saring.status) && `${b.kode} ${b.nama} ${b.warna ?? ''}`.toLowerCase().includes(c));
  return d.length ? h`<div class="grid">${d.map(b => {
    const isi = h`<div class="baris" style="width:100%"><div><h3><span class="mono">${b.kode}</span>&ensp;${b.nama}</h3><p class="kecil">${[admin() && `${rp(b.harga)} ${b.keterangan_harga || '/' + b.satuan}`].filter(Boolean).join(' • ')}</p></div><div class="kanan"><b class="uang" style="color:inherit">${num(b.stok)} ${b.satuan}</b><br>${lencana(b.status)}</div></div>`;
    return admin() ? h`<button class="kartu" style="text-align:left" data-aksi="bahan" data-id="${b.id_bahan}">${isi}</button>` : h`<div class="kartu">${isi}</div>`;
  })}</div>` : kosong('Tidak ada bahan yang cocok.');
}

async function tampil() {
  sambung();
  if (!saya) return login();
  const n = ++urut; let hal = location.hash.slice(1);
  if (!Object.hasOwn(HAL, hal) || (!admin() && ['upah', 'laporan', 'master', 'karyawan'].includes(hal))) hal = '';
  let bagian;
  try { bagian = await HAL[hal](); }
  catch (e) { if (!saya) return; bagian = [kepala('Gagal memuat', ''), h`<div class="kartu kosong"><p>${e.message}</p><button class="tmb" style="margin-top:14px" data-aksi="muat">Coba lagi</button></div>`]; }
  if (n !== urut || !saya) return; // pengguna sudah pindah halaman
  const aktif = INDUK[hal] ?? hal;
  const baru = String(h`<div class="kerangka"><div><header class="atas ${hal === 'profil' ? 'tengah' : ''}">${bagian[0]}</header><main>${bagian[1]}</main></div>
    <nav aria-label="Menu utama">${logo}${NAV.map(([k, t, i]) => h`<a href="#${k}" ${k === aktif ? new Aman('aria-current="page"') : ''}><span>${ikon(i)}</span>${t}</a>`)}</nav></div>`);
  if (baru === terakhir && $('.kerangka')) return; // tidak ada yang berubah
  terakhir = baru; $('#app').innerHTML = baru;
}

// ---------- tombol ----------
const formBahan = b => h`${isian('Nama bahan', 'nama', b?.nama_bahan, WAJIB)}<div class="dua">${isian('Warna (boleh kosong)', 'warna', b?.warna)}${isian('Satuan stok', 'satuan', b?.satuan, WAJIB + ' placeholder="kg, liter, dus"')}</div>
  <div class="dua">${isian('Harga (Rp)', 'harga', b?.harga, ANGKA)}${isian('Keterangan harga', 'keterangan_harga', b?.keterangan_harga, 'placeholder="per kg"')}</div>
  <div>${isian('Batas stok minimum', 'stok_minimum', b?.stok_minimum, ANGKA)}</div>`;
const formOrang = u => h`${isian('Username', 'username', u?.username, WAJIB + ' maxlength="50" autocapitalize="none"')}${u?.peran !== 'Admin' && h`${isian('Nama lengkap', 'nama', u?.nama, WAJIB)}<div class="dua">${isian('No. telepon', 'no_telepon', u?.no_telepon, 'type="tel" maxlength="20"')}${isian('Jabatan', 'jabatan', u?.jabatan ?? 'Operator Cetak PU', WAJIB)}</div>${isian('Alamat', 'alamat', u?.alamat)}`}`;
const barisResep = r => h`<div class="resep"><select aria-label="Bahan">${S.bahan.map(b => h`<option value="${b.id_bahan}" ${b.id_bahan === r?.id_bahan ? 'selected' : ''}>${b.nama} (${b.satuan})</option>`)}</select><input aria-label="Jumlah per unit" type="number" inputmode="decimal" step="0.0001" min="0.0001" required value="${r?.jumlah ?? ''}"><button type="button" data-aksi="buang-resep" aria-label="Hapus bahan">${ikon('silang')}</button></div>`;
const cari = (d, k, id) => d.find(x => x[k] === Number(id));

const AKSI = {
  tutup, muat: () => tampil(), cetak: () => print(),
  intip(b) { const i = $('#p'), buka = i.type === 'password'; i.type = buka ? 'text' : 'password'; b.setAttribute('aria-label', buka ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'); },
  hapus(b) { const { jalur, nama } = b.dataset; dialog(`Hapus ${nama}?`, h`<p style="margin-top:8px">Data dihapus permanen dan tidak bisa dikembalikan.${jalur.startsWith('/produksi') ? ' Bahan yang terpotong akan kembali ke stok.' : ''}</p>`, async () => { await api(jalur, null, 'DELETE'); return 'Data dihapus.'; }, { tombol: 'Ya, Hapus', warna: 'm' }); },
  lupa: () => toast('Minta Admin mereset sandi di menu Data Karyawan.'),
  async keluar() { await api('/logout', {}); saya = null; sambung(); location.hash = ''; login(); },
  'saring-stok'(b) { saring.status = b.dataset.id; tampil(); },
  'saring-periksa'(b) { saring.periksa = b.dataset.id; tampil(); },
  'ke-periksa'() { saring = { ...saring, periksa: 'Menunggu', produk: '', tgl: '' }; location.hash = 'produksi'; },
  atur() {
    const a = S.dash.atur;
    dialog('Info Produksi & Jadwal Gaji', h`<label>Informasi untuk karyawan<textarea name="info_produksi" rows="3" maxlength="300" required>${a.info_produksi?.nilai}</textarea></label>${isian('Jadwal gaji cair', 'jadwal_gaji', a.jadwal_gaji?.nilai, 'type="date" required')}`, d => api('/pengaturan', d));
  },
  'bahan-baru'() { dialog('Tambah Bahan', h`${formBahan()}${isian('Stok awal', 'stok', 0, ANGKA)}`, d => api('/bahan', d)); },
  async bahan(b) {
    const x = cari(S.bahan, 'id_bahan', b.dataset.id), r = await api(`/bahan/${x.id_bahan}/riwayat`);
    dlg.innerHTML = h`<div class="dlg"><div class="baris"><h2>${x.nama}</h2>${lencana(x.status)}</div><p class="angka biru">${num(x.stok)} ${x.satuan}</p>
      <div class="aksi" style="margin:14px 0"><button class="tmb s" data-aksi="stok-masuk" data-id="${x.id_bahan}">Pembelian</button><button class="tmb g s" data-aksi="koreksi" data-id="${x.id_bahan}">Koreksi</button><button class="tmb g s" data-aksi="ubah-bahan" data-id="${x.id_bahan}">Ubah Data</button><button type="button" class="tmb g s hapus" data-aksi="hapus" data-jalur="/bahan/${x.id_bahan}" data-nama="bahan ${x.nama}">Hapus</button></div>
      <h3>Riwayat stok</h3>${r.length ? r.map(m => h`<div class="baris" style="padding:9px 0;border-bottom:1px solid var(--garis)"><div>${m.jenis}<p class="kecil">${waktu(m.waktu)}${m.oleh ? ' • ' + m.oleh : ''}</p></div><b>${m.jumlah > 0 ? '+' : ''}${num(m.jumlah)} ${x.satuan}</b></div>`) : h`<p class="kecil">Belum ada riwayat.</p>`}
      <div class="dlg-aksi"><button class="tmb g" data-aksi="tutup">Tutup</button></div></div>`;
    if (!dlg.open) dlg.showModal();
  },
  async 'stok-masuk'(b) {
    const x = cari(S.bahan, 'id_bahan', b.dataset.id), sup = await api('/supplier');
    if (!sup.length) { tutup(); return toast('Tambahkan supplier dulu di Profil > Produk, Resep & Supplier.'); }
    dialog(`Pembelian: ${x.nama}`, h`<label>Supplier<select name="id_supplier">${sup.map(s => h`<option value="${s.id_supplier}">${s.nama}</option>`)}</select></label>
      ${isian(`Jumlah masuk ke stok (dalam ${x.satuan})`, 'jumlah', '', 'type="number" inputmode="decimal" step="0.01" min="0.01" required')}${isian('Total harga beli (Rp)', 'total', '', ANGKA)}
      <p class="kecil" style="margin-top:12px">Harga tercatat: ${rp(x.harga)} ${x.keterangan_harga || '/' + x.satuan}</p>`, d => api(`/bahan/${x.id_bahan}/stok`, { ...d, jenis: 'Pembelian' }));
  },
  supplier(b) {
    const x = b.dataset.id && cari(S.supplier, 'id_supplier', b.dataset.id);
    dialog(x ? 'Ubah Supplier' : 'Tambah Supplier', h`${isian('Nama supplier', 'nama', x?.nama, WAJIB)}${isian('Alamat', 'alamat', x?.alamat)}${isian('No. telepon', 'no_telepon', x?.no_telepon, 'type="tel"')}${x && h`<div style="margin-top:16px"><button type="button" class="tmb g s hapus" data-aksi="hapus" data-jalur="/supplier/${x.id_supplier}" data-nama="supplier ${x.nama}">Hapus</button></div>`}`, d => api('/supplier' + (x ? '/' + x.id_supplier : ''), d, x ? 'PUT' : 'POST'));
  },
  koreksi(b) {
    const x = cari(S.bahan, 'id_bahan', b.dataset.id);
    dialog(`Koreksi Stok: ${x.nama}`, h`<p class="kecil">Tercatat ${num(x.stok)} ${x.satuan}. Isi hasil hitung di gudang, selisihnya dicatat otomatis.</p>${isian(`Stok asli (${x.satuan})`, 'asli', '', ANGKA)}`,
      d => { const s = Math.round((Number(d.asli) - x.stok) * 100) / 100; if (!s) throw new Error('Jumlahnya sudah sama, tidak perlu dikoreksi.'); return api(`/bahan/${x.id_bahan}/stok`, { jumlah: s, jenis: 'Koreksi' }); });
  },
  'ubah-bahan'(b) { const x = cari(S.bahan, 'id_bahan', b.dataset.id); dialog('Ubah Bahan', formBahan(x), d => api(`/bahan/${x.id_bahan}`, d, 'PUT')); },
  async 'edit-produksi'(b) { await AKSI.lapor(null, cari(S.produksi, 'id_produksi', b.dataset.id)); },
  'edit-orang'(b) { const u = cari(S.karyawan, 'id_pengguna', b.dataset.id); dialog(`Edit ${u.nama}`, formOrang(u), async d => { await api(`/karyawan/${u.id_pengguna}`, d, 'PUT'); saya = await api('/saya'); }); },
  async lapor(_, r) {
    S.produk = (await api('/produk')).filter(p => p.aktif || p.id_produk === r?.id_produk);
    const orang = admin() && !r && (await api('/karyawan')).filter(u => u.peran === 'Karyawan' && u.aktif);
    if (orang && !orang.length) return toast('Tambahkan akun karyawan dulu di Data Karyawan.');
    if (!S.produk.length) return toast('Belum ada produk aktif. Hubungi Admin.');
    const f = dialog(r ? `Edit Laporan ${r.karyawan}` : admin() ? 'Input Hasil Produksi' : 'Lapor Hasil Produksi', h`${orang && h`<label>Karyawan<select name="id_karyawan">${orang.map(u => h`<option value="${u.id_karyawan}">${u.nama}</option>`)}</select></label>`}<label>Produk<select name="id_produk">${S.produk.map(p => h`<option value="${p.id_produk}" ${p.id_produk === r?.id_produk ? 'selected' : ''}>${p.nama}</option>`)}</select></label>
      <div class="dua">${isian('Jumlah jadi', 'jumlah', r?.jumlah, 'type="number" inputmode="numeric" step="1" min="1" required')}${isian('Tanggal', 'tanggal', r?.tanggal ?? hariIni(), `type="date" max="${hariIni()}" required`)}</div>
      ${isian('Catatan (boleh kosong)', 'catatan', r?.catatan, 'maxlength="200"')}<div class="pratinjau" aria-live="polite"></div>`,
      async d => { await api('/produksi' + (r ? '/' + r.id_produksi : ''), d, r ? 'PUT' : 'POST'); return r ? 'Laporan diubah. Upah dan stok sudah disesuaikan.' : 'Laporan terkirim. Stok bahan sudah dipotong otomatis.'; }, { tombol: r ? 'Simpan' : 'Kirim Laporan' });
    f.oninput = () => {
      const p = cari(S.produk, 'id_produk', f.id_produk.value), n = Number(f.jumlah.value), sama = r?.id_produk === p.id_produk;
      $('.pratinjau', f).innerHTML = !(n > 0) ? '' : h`${admin() ? h`<div class="baris"><b>Upah</b><b>${rp(Math.round(n * (sama ? r.upah_per_unit : p.upah_per_unit)))}</b></div>` : p.resep.length > 0 && h`<b>Bahan yang terpakai</b>`}
        ${p.resep.map(x => { const k = n * x.jumlah, ada = x.stok + (sama ? r.jumlah * x.jumlah : 0); return h`<div class="baris ${k > ada ? 'kurang' : ''}"><span>${x.nama}</span><span>${num(k)} ${x.satuan}${k > ada ? ` (tersedia ${num(ada)})` : ''}</span></div>`; })}`;
    };
  },
  async setuju(b) { b.disabled = true; terakhir = ''; try { await api(`/produksi/${b.dataset.id}/verifikasi`, { status: 'Terverifikasi' }); toast('Laporan diverifikasi.'); } finally { await tampil(); } },
  tolak(b) { dialog('Tolak laporan ini?', h`<p style="margin-top:8px">Upahnya tidak dihitung, dan bahan yang terpotong dikembalikan ke stok. Keputusan ini tidak bisa diubah lagi.</p>`, async () => { await api(`/produksi/${b.dataset.id}/verifikasi`, { status: 'Ditolak' }); return 'Laporan ditolak, stok dikembalikan.'; }, { tombol: 'Tolak Laporan', warna: 'm' }); },
  bayar(b) { const u = cari(S.upah.daftar, 'id_karyawan', b.dataset.id); dialog('Catat pembayaran upah?', h`<p style="margin-top:8px">${u.nama} menerima <b>${rp(u.belum)}</b>. PUTrack hanya mencatat, uangnya tetap Anda serahkan atau transfer sendiri.</p>`, async () => { await api(`/upah/${u.id_karyawan}/bayar`, { total: u.belum }); return 'Pembayaran tercatat.'; }, { tombol: 'Sudah Dibayar', warna: 'k' }); },
  produk(b) {
    const p = b.dataset.id && cari(S.produk, 'id_produk', b.dataset.id);
    dialog(p ? 'Ubah Produk' : 'Tambah Produk', h`${isian('Nama produk', 'nama', p?.nama, WAJIB)}<div class="dua">${isian('Satuan', 'satuan', p?.satuan, WAJIB + ' placeholder="pcs, lonjor"')}${isian('Harga jual (Rp)', 'harga_jual', p?.harga_jual, ANGKA)}</div>${isian('Upah karyawan per unit (Rp)', 'upah_per_unit', p?.upah_per_unit, ANGKA)}
      <label class="cek"><input type="checkbox" name="aktif" ${!p || p.aktif ? 'checked' : ''}>Produk aktif</label><h3>Resep untuk 1 unit</h3><div id="resep">${(p?.resep ?? []).map(barisResep)}</div><button type="button" class="tautan" data-aksi="tambah-resep">+ Tambah bahan</button>`,
      (d, f) => { const resep = [...f.querySelectorAll('.resep')].map(r => ({ id_bahan: $('select', r).value, jumlah: $('input', r).value }));
        if (new Set(resep.map(r => r.id_bahan)).size < resep.length) throw new Error('Ada bahan yang dipilih dua kali.');
        return api('/produk' + (p ? '/' + p.id_produk : ''), { ...d, aktif: f.aktif.checked, resep }, p ? 'PUT' : 'POST'); });
  },
  'tambah-resep'() { S.bahan.length ? $('#resep').insertAdjacentHTML('beforeend', barisResep()) : toast('Tambahkan bahan baku dulu.'); },
  'buang-resep': b => b.closest('.resep').remove(),
  'karyawan-baru'() { dialog('Tambah Karyawan', h`${formOrang()}${isian('Kata sandi awal (min. 8)', 'sandi', '', 'type="password" autocomplete="new-password" minlength="8" required')}`, d => api('/karyawan', d)); },
  reset(b) { const u = cari(S.karyawan, 'id_pengguna', b.dataset.id); dialog(`Reset sandi ${u.nama}`, isian('Kata sandi baru (min. 8)', 'sandi', '', 'type="password" autocomplete="new-password" minlength="8" required'), d => api(`/karyawan/${u.id_pengguna}/sandi`, d)); },
  async aktif(b) { const u = cari(S.karyawan, 'id_pengguna', b.dataset.id); await api(`/karyawan/${u.id_pengguna}/aktif`, { aktif: !u.aktif }); toast(u.aktif ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.'); await tampil(); },
  'ganti-sandi'() { dialog('Ganti Kata Sandi', h`${isian('Kata sandi lama', 'lama', '', 'type="password" autocomplete="current-password" required')}${isian('Kata sandi baru (min. 8)', 'baru', '', 'type="password" autocomplete="new-password" minlength="8" required')}`, d => api('/saya/sandi', d)); },
};
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-aksi]'); if (!b) return;
  try { await AKSI[b.dataset.aksi](b); } catch (x) { toast(x.message); }
});
document.addEventListener('input', e => { if (e.target.id === 'cari') { saring.cari = e.target.value; $('#isi-stok').innerHTML = isiStok(); terakhir = ''; } });
document.addEventListener('change', e => {
  if (e.target.dataset.saring) { saring[e.target.dataset.saring] = e.target.value; tampil(); }
  if (e.target.id === 'bulan' && e.target.value) { S.bulan = e.target.value; tampil(); }
});
addEventListener('hashchange', () => { scrollTo(0, 0); tampil(); });
// Real time: server memberi tahu begitu ada perubahan. Kalau sedang mengisi form, tunggu sampai selesai.
let tunda = false, siaran, jeda, cepat;
function segarkan() {
  if (!saya) return;
  if (document.hidden || dlg.open || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) { tunda = true; return; }
  tunda = false; tampil();
}
const susul = () => { clearTimeout(jeda); jeda = setTimeout(() => tunda && segarkan(), 300); };
dlg.addEventListener('close', susul);
document.addEventListener('focusout', susul);
document.addEventListener('visibilitychange', susul);
function sambung() {
  if (!saya) { siaran?.close(); siaran = null; return; }
  if (cepat || (siaran && siaran.readyState !== EventSource.CLOSED)) return;
  siaran = new EventSource('/api/langsung');
  siaran.onmessage = segarkan;
  siaran.onerror = e => { if (e.target.readyState === EventSource.CLOSED && saya && !cepat) cepat = setInterval(segarkan, 5000); };
}
// Cadangan: tetap menyegarkan tiap 20 detik, termasuk bila data diubah langsung dari pgAdmin
setInterval(segarkan, 20000);

document.body.insertAdjacentHTML('beforeend', h`<div class="buka" aria-hidden="true">${logo}</div>`);
setTimeout(() => $('.buka')?.remove(), 1500);
try { saya = await api('/saya'); } catch { saya = null; }
tampil();
