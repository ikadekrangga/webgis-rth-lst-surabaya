// view.js — padding untuk fitBounds supaya wilayah tidak tertutup panel yang melayang di atas peta.
export function viewPadding(extra = 16) {
  if (matchMedia('(max-width: 900px)').matches) return { padding: [extra, extra] };
  const top = document.querySelector('.navbar').getBoundingClientRect().bottom;
  const left = document.querySelector('.side').getBoundingClientRect().right;
  const card = document.getElementById('detail-card');
  const right = card && !card.hidden ? innerWidth - card.getBoundingClientRect().left : 0;
  return { paddingTopLeft: [left + extra, top + extra], paddingBottomRight: [right + extra, extra] };
}

// tombol × pada kartu detail; kartu muncul lagi saat wilayah dipilih
export function initDetailCard(onClose) {
  const card = document.getElementById('detail-card');
  document.getElementById('detail-x').addEventListener('click', () => { card.hidden = true; if (onClose) onClose(); });
  return () => { card.hidden = false; };
}
