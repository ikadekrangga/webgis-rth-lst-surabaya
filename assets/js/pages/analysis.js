// analysis.js — satu-satunya halaman peta: jarak ke RTH, LST, kepadatan, penduduk, dan prioritas RTH.
// Peta tematik memakai satu gradien warna (RAMP). Sidebar berisi pengaturan peta dan ringkasan
// tema aktif (jumlah per kelas, lima wilayah teratas). Navbar: judul dan pencarian kelurahan/kecamatan.
import { PATHS, BREAKS, COLORS, PERMEN_RTH } from '../config.js';
import { nf0, nf1, nf2, nfr, toTitle } from '../utils/format.js';
import { loadAll } from '../utils/data.js';
import { rampColor } from '../utils/color.js';
import { viewPadding, initDetailCard } from '../utils/view.js';
import { initRthPanel } from '../components/rth-panel.js';
import { createRthIcons } from '../components/rth-icons.js';

const [KEL, KEC, RTH, ST, BOUNDS] = await loadAll([
  PATHS.kelurahanAnalysis, PATHS.kecamatanAnalysis, PATHS.rth, PATHS.analysisStats, PATHS.rasterBounds,
]);
const $ = id => document.getElementById(id);

// ---------- definisi tema ----------
function tertil(vals) { const s = vals.slice().sort((a, b) => a - b); return [s[Math.floor(s.length / 3)], s[Math.floor(2 * s.length / 3)]]; }
const DEF = {
  jarak: { judul: 'Jarak rata-rata ke RTH', satuan: 'm', field: 'jarak_m', fmt: nf0, batas: () => ST.jenks_jarak, kelas: ['Dekat', 'Sedang', 'Jauh'], ket: 'Kelas Jenks', ujung: ['dekat RTH', 'jauh dari RTH'] },
  lst: { judul: 'Suhu permukaan rata-rata', satuan: '°C', field: 'lst_mean', fmt: nf1, batas: () => ST.jenks_lst, kelas: ['Sejuk', 'Sedang', 'Panas'], ket: 'Kelas Jenks', ujung: ['lebih sejuk', 'lebih panas'] },
  kepadatan: { judul: 'Kepadatan penduduk', satuan: 'jiwa/km²', field: 'kepadatan', fmt: nf0, batas: () => BREAKS.kepadatan, kelas: ['Rendah', 'Sedang', 'Tinggi'], ket: 'Kelas Jenks', ujung: ['renggang', 'padat'] },
  penduduk: { judul: 'Jumlah penduduk', satuan: 'jiwa', field: 'Total', fmt: nf0, batas: d => tertil(d.features.map(f => f.properties.Total)), kelas: ['Sedikit', 'Sedang', 'Banyak'], ket: 'Tertil (sepertiga data)', ujung: ['sedikit', 'banyak'] },
  // komponen indeks: akses dibalik (makin kecil cakupan, makin merah)
  akses: { judul: 'Akses RTH 700 m', satuan: '% luas', field: 'akses_pc', fmt: nf1, batas: () => BREAKS.akses, kelas: ['Kurang', 'Sedang', 'Baik'], ket: 'Kelas Jenks', ujung: ['akses baik', 'akses kurang'], balik: true, kelOnly: true },
  // hasil utama: satu-satunya jawaban untuk "butuh RTH atau tidak?"
  prioritas: { judul: 'Kebutuhan RTH (indeks prioritas)', satuan: '/ 9', field: 'indeks', fmt: nf0, batas: () => [5, 7], kelas: ['Rendah', 'Sedang', 'Tinggi'], ket: 'Indeks 3–9 (3–5, 6–7, 8–9)', ujung: ['kebutuhan rendah', 'paling perlu RTH'], domain: [3, 9], kelOnly: true },
};
let tema = 'prioritas', lvl = 'kel', pilih = null;

// skor 1–3 tiap komponen indeks (batas Jenks yang sama dengan pengolahan QGIS; jumlahnya = kolom indeks)
const kelas3 = (x, b) => (x <= b[0] ? 1 : x <= b[1] ? 2 : 3);
const skorKomponen = p => ({ kep: kelas3(p.kepadatan, BREAKS.kepadatan), lst: kelas3(p.lst_mean, BREAKS.lst), akses: 4 - kelas3(p.akses_pc, BREAKS.akses) });
const data = () => (lvl === 'kel' ? KEL : KEC);
const nama = p => (lvl === 'kel' ? toTitle(p.kel) : `Kec. ${toTitle(p.kec)}`);

// rentang gradien: persentil 2–98 supaya nilai ekstrem tidak membuat warna lain seragam
function rentang(d) {
  const t = DEF[tema]; if (t.domain) return t.domain;
  const v = d.features.map(f => f.properties[t.field] ?? 0).sort((a, b) => a - b);
  const q = p => v[Math.min(v.length - 1, Math.max(0, Math.round(p * (v.length - 1))))];
  return [q(0.02), q(0.98)];
}
let dom = rentang(KEL), bts = DEF[tema].batas(KEL);
const warna = p => { const x = p[DEF[tema].field] ?? 0, t = (x - dom[0]) / (dom[1] - dom[0] || 1); return rampColor(DEF[tema].balik ? 1 - t : t); };
// warna untuk kelas 0–2 tema aktif, mengikuti arah gradien
const warnaKelas = i => rampColor((DEF[tema].balik ? [0.95, 0.5, 0.1] : [0.1, 0.5, 0.95])[i]);
const kelasDari = x => (x <= bts[0] ? 0 : x <= bts[1] ? 1 : 2);

// ---------- peta ----------
const map = L.map('map', { zoomControl: false, zoomSnap: 0.1, minZoom: 10, maxZoom: 17, maxBounds: L.latLngBounds(BOUNDS.basemap).pad(0.3) });
// Leaflet bisa menulis position:relative inline; posisi peta diatur CSS (fixed di desktop, relative di layar sempit)
map.getContainer().style.position = '';
const bukaRTH = initRthPanel(map, KEL);
map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
const basemap = L.imageOverlay(PATHS.basemap, BOUNDS.basemap, { attribution: '© OpenStreetMap contributors', opacity: 0.9, className: 'basemap' });
const lstImg = L.imageOverlay(PATHS.lst, BOUNDS.lst, { opacity: 0.85, attribution: 'LST: USGS Landsat 8 C2 L2' });
const jarImg = L.imageOverlay(PATHS.distance, ST.jarak_bounds, { opacity: 0.85 });
map.createPane('rth'); map.getPane('rth').style.zIndex = 450;
map.createPane('ico'); map.getPane('ico').style.zIndex = 650;
const rthPoly = L.geoJSON(RTH, { pane: 'rth', style: { color: COLORS.rthStroke, weight: 1.2, fillColor: COLORS.rthFill, fillOpacity: 0.75 },
  onEachFeature: (f, l) => l.on('click', () => bukaRTH(f)) });
const rthIco = createRthIcons(RTH, bukaRTH).addTo(map);

const isiTip = p => `<b>${lvl === 'kel' ? `${toTitle(p.kel)} <span style="color:var(--muted)">· ${toTitle(p.kec)}</span>` : `Kecamatan ${toTitle(p.kec)}`}</b><br>${DEF[tema].judul}: <b>${DEF[tema].fmt.format(p[DEF[tema].field] ?? 0)} ${DEF[tema].satuan}</b>`;
const rasterAktif = () => lstImg._map || jarImg._map;
const gaya = f => ({ color: 'rgba(38,38,31,.55)', weight: lvl === 'kel' ? 0.6 : 1.2, fillColor: warna(f.properties), fillOpacity: rasterAktif() ? 0.12 : 0.88 });
function buatLayer(d) {
  return L.geoJSON(d, {
    style: gaya,
    onEachFeature: (f, l) => {
      l.bindTooltip(() => isiTip(f.properties), { sticky: true, direction: 'top' });
      l.on({ mouseover: e => { if (e.target !== pilih) e.target.setStyle({ weight: 2.2, color: COLORS.highlight }); },
             mouseout: e => { if (e.target !== pilih) wil.resetStyle(e.target); },
             // klik pertama: zoom ke wilayah; klik lagi pada wilayah yang sama: kembali ke seluruh kota
             click: e => (e.target === pilih ? lepas() : fokus(e.target, lvl === 'kel' ? 15 : 14)) });
    }
  }).addTo(map);
}
let wil = buatLayer(KEL);
// peta dibuat pas dengan ruang kosong di antara panel; ikut menyesuaikan saat ukuran jendela berubah
const KEL_BOUNDS = wil.getBounds();
const pasKota = () => map.fitBounds(KEL_BOUNDS, viewPadding(6));
pasKota();
let tunda; addEventListener('resize', () => { clearTimeout(tunda); tunda = setTimeout(() => { if (!pilih) pasKota(); }, 200); });
L.control.zoom({ position: 'bottomright' }).addTo(map);
L.control.scale({ imperial: false, position: 'bottomright' }).addTo(map);

const tampilDetail = initDetailCard(lepas);
// lepas pilihan, tutup kartu detail, lalu zoom out ke seluruh kota
function lepas() {
  if (pilih) wil.resetStyle(pilih);
  pilih = null; $('detail-card').hidden = true;
  pasKota();
}
function tandai(l) {
  if (pilih) wil.resetStyle(pilih);
  pilih = l; l.setStyle({ weight: 3.5, color: COLORS.highlight }); l.bringToFront();
  isiDetail(l.feature.properties); tampilDetail();
}
function fokus(l, maxZoom = 15) { tandai(l); map.fitBounds(l.getBounds(), { maxZoom, ...viewPadding(30) }); }

// ---------- kartu detail ----------
const baris = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
function isiDetail(p) {
  const el = $('detail');
  if (lvl === 'kec') {
    el.innerHTML = `<h3>Kecamatan ${toTitle(p.kec)}</h3><div class="kec">${p.jml_kel} kelurahan</div><table>
      ${baris('Penduduk', nf0.format(p.Total) + ' jiwa')}${baris('Luas', nf2.format(p.luas_km2) + ' km²')}
      ${baris('Kepadatan', nf0.format(p.kepadatan) + ' jiwa/km²')}${baris('Jarak rata-rata ke RTH', nf0.format(p.jarak_m) + ' m')}
      ${baris('LST rata-rata', nf2.format(p.lst_mean) + ' °C')}${baris('Kelurahan jauh &amp; panas', p.terpapar_kel + ' (' + nf0.format(p.terpapar_pend) + ' jiwa)')}</table>
      <p class="sub" style="margin-top:10px">Kebutuhan RTH (indeks prioritas) dihitung per kelurahan. Pilih level Kelurahan untuk melihatnya.</p>`;
    return;
  }
  const sk = skorKomponen(p), t = DEF[tema];
  const komp = (label, n, nilai) => `<div class="score"><span>${label}<small>${nilai}</small></span><span class="track"><i style="width:${n / 3 * 100}%;background:${rampColor((n - 1) / 2)}"></i></span><b>${n}</b></div>`;
  const diPeta = tema === 'prioritas' ? '' : `<div class="on-map"><span class="sw" style="background:${warna(p)}"></span><span>Warna peta · ${t.judul}</span><b>${t.fmt.format(p[t.field] ?? 0)} ${t.satuan} · ${t.kelas[kelasDari(p[t.field] ?? 0)]}</b></div>`;
  el.innerHTML = `<h3>${toTitle(p.kel)}</h3>
    <div class="kec">Kecamatan ${toTitle(p.kec)}${p.terpapar ? ' <span class="pill" style="background:#bd0026;border-color:#bd0026;color:#fff">jauh &amp; panas</span>' : ''}</div>
    <div class="verdict" style="--c:${rampColor((p.indeks - 3) / 6)}"><span><span class="label">Kebutuhan RTH</span><b>${p.prioritas}</b></span><em>${p.indeks}<small> / 9</small></em></div>
    <div class="label" style="margin:10px 0 4px">Skor komponen (1 = rendah, 3 = mendesak)</div>
    ${komp('Kepadatan', sk.kep, nf0.format(p.kepadatan) + ' jiwa/km²')}
    ${komp('Suhu permukaan', sk.lst, nf1.format(p.lst_mean) + ' °C')}
    ${komp('Akses RTH 700 m', sk.akses, nf1.format(p.akses_pc) + '% luas terlayani')}
    ${diPeta}
    <h2>Data kelurahan</h2>
    <table>
      ${baris('Penduduk', nf0.format(p.Total) + ' jiwa')}
      ${baris('Luas', nf2.format(p.luas_km2) + ' km²')}
      ${baris('Kepadatan', nf0.format(p.kepadatan) + ' jiwa/km²')}
      ${baris('Jarak rata-rata ke RTH', nf0.format(p.jarak_m) + ' m')}
      ${baris('Luas ≤ 300 m dari RTH', nf1.format(p.dekat300_pc) + '%')}
      ${baris('Luas dalam radius 700 m', nf1.format(p.akses_pc) + '%')}
      ${baris('RTH terdekat', `${p.rth_terdekat || '-'}<br><span style="color:var(--muted)">${p.rth_tingkat || ''}, ${p.jarak_tepi_m ? nf0.format(p.jarak_tepi_m) + ' m dari batas' : 'berada di dalam kelurahan'}</span>`)}
      ${baris('LST rata-rata', nf1.format(p.lst_mean) + ' °C')}
      ${baris('NDVI rata-rata', nf2.format(p.ndvi))}
      ${baris('Lahan terbangun', nf1.format(p.terbangun_pc) + '%')}
    </table>`;
}

// ---------- legenda ----------
function legenda() {
  const t = DEF[tema], f = t.fmt.format;
  let lo = t.domain ? f(dom[0]) : '≤ ' + f(dom[0]), hi = t.domain ? f(dom[1]) : '≥ ' + f(dom[1]);
  if (t.balik) [lo, hi] = [hi, lo];   // kiri (kuning) = akses baik = nilai tinggi
  let h = `<h2>${t.judul} (${t.satuan})</h2><div class="sub" style="margin:0;font-size:11.5px">Level ${lvl === 'kel' ? 'kelurahan' : 'kecamatan'}</div>
    <div class="ramp"></div><div class="ramp-l"><span>${lo}</span><span>${f((dom[0] + dom[1]) / 2)}</span><span>${hi}</span></div>
    <p class="legend-note">Kuning = ${t.ujung[0]}, merah = ${t.ujung[1]}.</p>`;
  if ($('o-jr').checked) h += `<div class="label" style="margin:12px 0 2px">Raster jarak ke RTH (m)</div><div style="height:10px;border-radius:999px;background:linear-gradient(90deg,#1a9850,#a6d96a 17%,#fee08b 33%,#f46d43 67%,#a50026)"></div><div class="ramp-l"><span>0</span><span>500</span><span>1.000</span><span>≥ 1.500</span></div>`;
  if ($('o-lst').checked) h += `<div class="label" style="margin:12px 0 2px">Citra LST (°C)</div><div style="height:10px;border-radius:999px;background:linear-gradient(90deg,#313695,#74add1,#e0f3f8,#ffffbf,#fdae61,#d73027,#a50026)"></div><div class="ramp-l"><span>≤ 30,2</span><span>35,8</span><span>≥ 41,5</span></div>`;
  if ($('o-ico').checked) h += `<div class="legend-row" style="margin-top:8px"><span style="width:14px;display:grid;place-items:center"><span class="rth-pin" style="--s:9px"></span></span>RTH publik</div>`;
  if ($('o-rth').checked) h += `<div class="legend-row" style="margin-top:4px"><span class="sw" style="background:${COLORS.rthFill};border-color:${COLORS.rthStroke}"></span>Poligon RTH publik (OSM)</div>`;
  $('legend').innerHTML = h;
}

// ---------- sidebar: ringkasan tema aktif ----------
function ringkas() {
  const t = DEF[tema], P = data().features.map(f => f.properties);
  $('nav-tema').textContent = t.judul;
  $('hero-n').textContent = P.length;
  $('hero-s').innerHTML = `${lvl === 'kel' ? 'kelurahan' : 'kecamatan'}<br>${nf0.format(P.reduce((s, p) => s + p.Total, 0))} jiwa`;

  const n = [0, 0, 0]; P.forEach(p => n[kelasDari(p[t.field] ?? 0)]++);
  const cc = [0, 1, 2].map(warnaKelas);
  $('stats-title').textContent = `${t.judul} · ${t.ket}`;
  $('stats').innerHTML = [2, 1, 0].map(i => `<div class="stat" style="--c:${cc[i]}"><b>${n[i]}</b><span>${t.kelas[i]}</span></div>`).join('');
  $('dist').innerHTML = [0, 1, 2].map(i => n[i] ? `<i style="flex:${n[i]};background:${cc[i]}" title="${t.kelas[i]}: ${n[i]}"></i>` : '').join('');

  // lima wilayah paling mendesak menurut tema aktif (akses: cakupan terkecil)
  const arah = t.balik ? 1 : -1;
  const top = data().features.slice().sort((a, b) => arah * ((a.properties[t.field] ?? 0) - (b.properties[t.field] ?? 0)) || b.properties.Total - a.properties.Total).slice(0, 5);
  $('rank-title').textContent = tema === 'prioritas' ? 'Paling perlu RTH' : `${t.judul} · ${t.balik ? 'terendah' : 'tertinggi'}`;
  $('rank').innerHTML = top.map((f, i) => { const p = f.properties; return `<li><button type="button" data-i="${i}" style="--c:${warna(p)}"><span class="dot"></span><span><b>${nama(p)}</b><small>${lvl === 'kel' ? 'Kec. ' + toTitle(p.kec) + ' · ' : ''}${nf0.format(p.Total)} jiwa</small></span><em>${t.fmt.format(p[t.field] ?? 0)} ${t.satuan}</em></button></li>`; }).join('');
  $('rank').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    wil.eachLayer(l => { if (l.feature === top[+b.dataset.i]) fokus(l, lvl === 'kel' ? 15 : 14); });
  }));
}

$('temuan').innerHTML = `RTH menurunkan suhu permukaan di sekitarnya (${nf1.format(ST.bins[1].lst - ST.bins[0].lst)} °C lebih sejuk di dalam RTH), tetapi hanya sampai ±250 m. Suhu kelurahan lebih erat kaitannya dengan vegetasi (ρ NDVI–LST = ${nfr.format(ST.spearman_ndvi_lst_kel)}) dan kepadatan penduduk (ρ = ${nfr.format(ST.spearman_kepadatan_lst_kel)}) daripada jarak ke RTH (ρ = ${nfr.format(ST.spearman_jarak_lst_kel)}). Hanya ${ST.terpapar.kel} kelurahan (${nf0.format(ST.terpapar.pend)} jiwa) yang jauh dari RTH sekaligus panas.`;

// ---------- gambar ulang saat tema/level berubah ----------
function gambarUlang() {
  dom = rentang(data()); bts = DEF[tema].batas(data());
  if (pilih) { pilih = null; $('detail-card').hidden = true; }
  map.removeLayer(wil); wil = buatLayer(data());
  legenda(); ringkas();
}
document.querySelectorAll('input[name=tema]').forEach(r => r.addEventListener('change', e => { tema = e.target.value; gambarUlang(); }));
document.querySelectorAll('input[name=lvl]').forEach(r => r.addEventListener('change', e => {
  lvl = e.target.value;
  // indeks prioritas dan akses 700 m hanya ada per kelurahan
  document.querySelectorAll('input[name=tema]').forEach(r => { r.disabled = lvl === 'kec' && DEF[r.value].kelOnly; });
  if (lvl === 'kec' && DEF[tema].kelOnly) { tema = 'kepadatan'; $('t-kep').checked = true; }
  gambarUlang();
}));
const tgl = (id, layer, restyle) => $(id).addEventListener('change', e => { e.target.checked ? layer.addTo(map) : layer.remove(); if (restyle) wil.setStyle(gaya); legenda(); });
tgl('o-ico', rthIco); tgl('o-rth', rthPoly); tgl('o-jr', jarImg, true); tgl('o-lst', lstImg, true); tgl('o-bm', basemap);
$('o-op').addEventListener('input', e => { const v = +e.target.value; lstImg.setOpacity(v); jarImg.setOpacity(v); $('o-op-v').textContent = Math.round(v * 100) + '%'; });

// ---------- pencarian kelurahan dan kecamatan ----------
const idx = {};
KEL.features.forEach(f => { idx[`${toTitle(f.properties.kel)} — Kec. ${toTitle(f.properties.kec)}`] = ['kel', f.properties.kel]; });
KEC.features.forEach(f => { idx[`Kecamatan ${toTitle(f.properties.kec)}`] = ['kec', f.properties.kec]; });
$('daftar').innerHTML = Object.keys(idx).sort().map(k => `<option value="${k}"></option>`).join('');
$('cari').addEventListener('submit', e => {
  e.preventDefault();
  const q = $('q').value.trim().toLowerCase(), msg = $('msg'), keys = Object.keys(idx);
  const key = keys.find(k => k.toLowerCase() === q) || keys.find(k => k.toLowerCase().startsWith(q)) || keys.find(k => k.toLowerCase().startsWith('kecamatan ' + q));
  if (!q || !key) { msg.textContent = 'Kelurahan atau kecamatan tidak ditemukan. Periksa ejaan atau pilih dari daftar.'; return; }
  msg.textContent = '';
  const [lv, nm] = idx[key];
  if (lvl !== lv) $(lv === 'kel' ? 'l-kel' : 'l-kec').click();
  wil.eachLayer(l => { if ((lv === 'kel' ? l.feature.properties.kel : l.feature.properties.kec) === nm) fokus(l, lv === 'kel' ? 15 : 14); });
});

// ---------- standar RTH Permen ATR/BPN 14/2022 ----------
const jmlRTH = {}; RTH.features.forEach(f => { jmlRTH[f.properties.tingkat] = (jmlRTH[f.properties.tingkat] || 0) + 1; });
$('permen').innerHTML = `<thead><tr><th>Tingkat</th><th>Luas</th><th>Radius</th><th>RTH</th></tr></thead><tbody>` +
  PERMEN_RTH.map(r => `<tr${r.tingkat === 'Kelurahan' ? ' class="hl"' : ''}><td>${r.tingkat}</td><td>${r.luas}</td><td>${r.radius}</td><td>${jmlRTH[r.tingkat] || 0}</td></tr>`).join('') +
  `</tbody><tfoot><tr><td>Total</td><td></td><td></td><td>${RTH.features.length}</td></tr></tfoot>`;

legenda(); ringkas();
