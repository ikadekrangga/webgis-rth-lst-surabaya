// color.js — warna dari gradien RAMP untuk nilai t antara 0 dan 1.
import { RAMP } from '../config.js';

const rgb = RAMP.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));

export function rampColor(t) {
  t = Math.min(1, Math.max(0, t)) * (rgb.length - 1);
  const i = Math.min(rgb.length - 2, Math.floor(t)), f = t - i;
  const c = rgb[i].map((v, k) => Math.round(v + (rgb[i + 1][k] - v) * f));
  return `rgb(${c.join(',')})`;
}
