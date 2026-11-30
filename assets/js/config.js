// config.js — semua path data dan konstanta yang dipakai lebih dari satu halaman.
// Ubah di sini kalau nama file data atau batas kelas berubah.

export const PATHS = {
  kelurahanPriority: 'data/vector/kelurahan-priority.geojson',
  kelurahanAnalysis: 'data/vector/kelurahan-analysis.geojson',
  kecamatanAnalysis: 'data/vector/kecamatan-analysis.geojson',
  rth: 'data/vector/rth-public.geojson',
  analysisStats: 'data/stats/analysis-stats.json',
  rasterBounds: 'data/raster/raster-bounds.json',
  basemap: 'data/raster/basemap-osm.jpg',
  lst: 'data/raster/lst-2026-06-30.png',
  distance: 'data/raster/distance-to-rth.png',
};

// Batas kelas Jenks (3 kelas) hasil olahan QGIS; sama dengan peta cetak.
export const BREAKS = {
  kepadatan: [12025.0159, 27083.4091], // jiwa/km²
  lst: [36.4818, 38.4001],             // °C
  akses: [18.1864, 55.4154],           // % luas terjangkau RTH 700 m
};

// Satu gradien untuk semua tema peta (ColorBrewer YlOrRd): kuning = rendah → merah tua = tinggi.
// Sama dengan --ramp di base.css.
export const RAMP = ['#ffffb2', '#fecc5c', '#fd8d3c', '#f03b20', '#bd0026'];

// Tingkat layanan RTH publik dan radius layanannya (Permen ATR/BPN No. 14 Tahun 2022),
// dengan batas luas yang dipakai untuk mengelompokkan RTH di data ini.
export const PERMEN_RTH = [
  { tingkat: 'Kota', luas: '≥ 5 ha', radius: '5 km' },
  { tingkat: 'Kecamatan', luas: '1,5–5 ha', radius: '2,5 km' },
  { tingkat: 'Kelurahan', luas: '0,5–1,5 ha', radius: '700 m' },
  { tingkat: 'RW', luas: '0,1–0,5 ha', radius: '350 m' },
  { tingkat: 'RT', luas: '< 0,1 ha', radius: '100 m' },
];

export const COLORS = {
  rthStroke: '#0b4d1f',
  rthFill: '#2e9e4f',
  highlight: '#1d2419',
};

// Ukuran penanda RTH (px), seragam untuk semua tingkat layanan.
export const RTH_ICON_SIZE = 9;

export const MAP_OPTIONS = { zoomSnap: 0.25, minZoom: 10, maxZoom: 17 };
