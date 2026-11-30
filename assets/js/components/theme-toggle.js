// theme-toggle.js — tombol tema terang/gelap. Pilihan disimpan di browser pengunjung.
// Dimuat di <head> (bukan module) supaya tema tersimpan dipasang sebelum halaman tergambar.
(function () {
  var KEY = 'webgis-theme', root = document.documentElement;
  try { var saved = localStorage.getItem(KEY); if (saved) root.dataset.theme = saved; } catch (e) {}
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
        root.dataset.theme = dark ? 'light' : 'dark';
        try { localStorage.setItem(KEY, root.dataset.theme); } catch (e) {}
      });
    });
  });
})();
