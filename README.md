# Web-GIS Paparan Panas, Akses RTH, dan Kepadatan Penduduk Kota Surabaya

Web-GIS untuk UAS Sistem Informasi Spasial (Informatika, UPN "Veteran" Jawa Timur).
Dibangun dengan HTML, CSS, dan JavaScript (Leaflet 1.9.4), tanpa backend.

Satu halaman peta (`index.html`) dengan tema jarak ke RTH, suhu permukaan (LST), kepadatan, jumlah penduduk,
dan indeks prioritas RTH, pada level kelurahan dan kecamatan. Sidebar berisi pengaturan peta dan ringkasan tema aktif.

## Struktur folder

```
├── index.html                      halaman peta
├── assets/
│   ├── css/
│   │   ├── base.css                token warna, tema, aturan bersama
│   │   ├── components/rth-panel.css
│   │   └── pages/analysis.css      isi sidebar dan kartu detail
│   └── js/
│       ├── config.js               path data, batas kelas, warna
│       ├── utils/                  format.js (angka), data.js (fetch), color.js (gradien), view.js (padding peta)
│       ├── components/             rth-panel.js, rth-icons.js, theme-toggle.js
│       └── pages/analysis.js       entry point halaman peta
└── data/
    ├── vector/                     GeoJSON kelurahan, kecamatan, RTH
    ├── raster/                     basemap, LST, jarak ke RTH (+ raster-bounds.json)
    └── stats/                      analysis-stats.json
```

## Menjalankan di lokal

Halaman memuat data dengan `fetch()`, jadi **harus dibuka lewat server lokal**, bukan double-click.

- **npm**: jalankan `npm run dev` di folder ini, lalu buka `http://localhost:8010`. Tidak perlu `npm install`; perintah ini hanya menjalankan server statis (`serve`) dan tidak ada proses build.
- **VS Code / Antigravity**: pasang ekstensi *Live Server* (atau *Five Server*), klik kanan `index.html` lalu pilih *Open with Live Server*.
- **Terminal**: jalankan `python -m http.server 8000` di folder ini, lalu buka `http://localhost:8000`.

## Publikasi ke GitHub Pages

1. Unggah isi folder ini ke akar (root) sebuah repo publik.
2. Buka *Settings → Pages → Deploy from a branch*, pilih `main` dan `/ (root)`.
3. Halaman tersedia di `https://USERNAME.github.io/NAMA-REPO/`.

## Sumber data

Batas kelurahan: Badan Informasi Geospasial. Jumlah penduduk: Satu Data Kota Surabaya (diakses 16 Nov 2026).
RTH publik dan peta dasar: © OpenStreetMap contributors. LST dan NDVI: USGS Landsat 8 Collection 2 Level-2 (30 Juni 2026).
Radius layanan RTH: Permen ATR/BPN No. 14 Tahun 2022.

Dibuat oleh I Kadek Rangga Sandi Kusuma Wardana, 2026.
