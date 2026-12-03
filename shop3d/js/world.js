import * as THREE from 'three';
import { houses, decorHouses } from './houses.js';
import { XMAS } from './site.js';
import { buildItem, catalog, moldingGeometry, trimMaterial, fetchModel, setDefer, twinkle } from './products.js';
import { warm } from './warm.js';
import { RoundedBoxGeometry } from '../vendor/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from '../vendor/addons/utils/BufferGeometryUtils.js';

export const BACK_PATH_Z = -21.6; // garden walk joining the backyards, through gaps in the side hedges
export const FRONT_Z = -8;      // z of every enterable house's front wall
const H = XMAS ? 5.6 : 2.8, T = 0.2;         // wall height and thickness

const M = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...opts });
const matCache = new Map();
const mat = (c) => { if (typeof c !== 'number') return c; if (!matCache.has(c)) matCache.set(c, M(c)); return matCache.get(c); };

const TEX_K = matchMedia('(pointer: coarse)').matches ? 1 : 2;
function canvasTex(size, draw, rep) {
  const k = TEX_K, c = document.createElement('canvas'); c.width = c.height = size * k; const g = c.getContext('2d'); g.scale(k, k); draw(g, size); // drawn at 2x for crisp textures
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  if (rep) t.repeat.set(rep[0], rep[1]); return t;
}
const textures = {
  wood: () => canvasTex(256, (g, s) => { for (let i = 0; i < 8; i++) { const y = i * 32; g.fillStyle = `hsl(30,${35 + (i * 7) % 15}%,${48 + (i * 13) % 12}%)`; g.fillRect(0, y, s, 32); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, s, 1.5); g.fillRect((i * 97) % s, y, 1.5, 32); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(60,30,10,.08)'; g.fillRect(0, y + 4 + k * 5, s, 1); } } }),
  tile: () => canvasTex(128, (g, s) => { g.fillStyle = '#f2efe9'; g.fillRect(0, 0, s, s); g.fillStyle = '#d9d4cb'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); g.strokeStyle = '#bbb'; g.lineWidth = 2; for (const [x, y] of [[0, 0], [64, 0], [0, 64], [64, 64]]) g.strokeRect(x, y, 64, 64); }),
  carpet: () => canvasTex(64, (g, s) => { g.fillStyle = '#a7aec0'; g.fillRect(0, 0, s, s); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`; g.fillRect(Math.random() * s, Math.random() * s, 1, 1); } }),
  rubber: () => canvasTex(64, (g, s) => { g.fillStyle = '#3a3d42'; g.fillRect(0, 0, s, s); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`; g.fillRect(Math.random() * s, Math.random() * s, 1, 1); } g.strokeStyle = '#2a2c30'; g.strokeRect(0, 0, s, s); }),
  grass: () => canvasTex(256, (g, s) => { for (let b = 0; b < 2; b++) { g.fillStyle = b ? '#4f8a2e' : '#6eab45'; g.fillRect(b * s / 2, 0, s / 2, s); } for (let i = 0; i < 9000; i++) { const x = Math.random() * s, lit = x < s / 2; g.fillStyle = `hsla(${88 + Math.random() * 18},${50 + Math.random() * 15}%,${(lit ? 38 : 28) + Math.random() * 18}%,.55)`; g.fillRect(x, Math.random() * s, 1, 2 + Math.random() * 2); } }, [110, 110]),
  asphalt: () => canvasTex(128, (g, s) => { g.fillStyle = '#4a4c50'; g.fillRect(0, 0, s, s); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`; g.fillRect(Math.random() * s, Math.random() * s, 1, 1); } }, [60, 3]),
  concrete: () => canvasTex(128, (g, s) => { g.fillStyle = '#cfccc6'; g.fillRect(0, 0, s, s); g.fillStyle = '#b5b2ac'; g.fillRect(0, 0, s, 2); g.fillRect(0, 0, 2, s); }),
  stone: () => canvasTex(256, (g, s) => { g.fillStyle = '#4a4642'; g.fillRect(0, 0, s, s); let y = 0, k = 0; while (y < s) { const hh = 14 + (k * 7) % 12; let x = -((k * 37) % 40); while (x < s) { const ww = 40 + (x * 13 + k * 29) % 50; g.fillStyle = `hsl(${28 + (x + k * 11) % 14},${8 + (x * 3) % 10}%,${38 + ((x * 7 + k * 13) % 30)}%)`; g.fillRect(x + 1, y + 1, ww - 2, hh - 2); x += ww; } y += hh; k++; } }),
  board: () => canvasTex(128, (g, s) => { g.fillStyle = '#1d1e21'; g.fillRect(0, 0, s, s); for (let x = 0; x < s; x += 32) { g.fillStyle = '#2a2b2f'; g.fillRect(x, 0, 5, s); g.fillStyle = '#121315'; g.fillRect(x + 5, 0, 2, s); } for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`; g.fillRect(Math.random() * s, Math.random() * s, 1, 6); } }),
  cedar: () => canvasTex(256, (g, s) => { for (let i = 0; i < 10; i++) { const y = i * 25.6; g.fillStyle = `hsl(${24 + (i * 5) % 8},${52 + (i * 11) % 14}%,${38 + (i * 7) % 12}%)`; g.fillRect(0, y, s, 25.6); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(90,40,10,${0.05 + Math.random() * 0.08})`; g.fillRect(0, y + 2 + k * 1.7, s, 0.8); } g.fillStyle = 'rgba(30,12,4,.55)'; g.fillRect(0, y + 24, s, 1.6); g.fillRect((i * 83) % s, y, 1.5, 25.6); } }),
  stucco: () => canvasTex(128, (g, s) => { g.fillStyle = '#efede8'; g.fillRect(0, 0, s, s); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.05})`; g.fillRect(Math.random() * s, Math.random() * s, 2, 2); } }),
  lap: () => canvasTex(128, (g, s) => { for (let i = 0; i < 8; i++) { const y = i * 16; g.fillStyle = i % 2 ? '#2c2a29' : '#302e2c'; g.fillRect(0, y, s, 16); g.fillStyle = '#17161565'; g.fillRect(0, y + 13, s, 3); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, y, s, 1); } }),
  pavers: () => canvasTex(256, (g, s) => { g.fillStyle = '#6c6e72'; g.fillRect(0, 0, s, s); let y = 0, k = 0; while (y < s) { const hh = [42, 64, 54][k % 3]; let x = (k * 41) % 50 - 50; while (x < s) { const ww = [64, 86, 54, 100][(k + Math.abs(x)) % 4]; g.fillStyle = `hsl(215,${3 + (x + k) % 5}%,${50 + ((x * 3 + k * 17) % 22)}%)`; g.fillRect(x + 2, y + 2, ww - 4, hh - 4); x += ww; } y += hh; k++; } }),
  gravel: () => canvasTex(128, (g, s) => { g.fillStyle = '#b9b7b2'; g.fillRect(0, 0, s, s); for (let i = 0; i < 1800; i++) { const v = 140 + Math.random() * 100; g.fillStyle = `rgb(${v},${v},${v - 6})`; g.beginPath(); g.arc(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 0, 7); g.fill(); } }),
  mulch: () => canvasTex(128, (g, s) => { g.fillStyle = '#2a1d15'; g.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { g.fillStyle = `hsl(20,${30 + Math.random() * 20}%,${8 + Math.random() * 14}%)`; g.fillRect(Math.random() * s, Math.random() * s, 4, 1.5); } }),
  plank: () => canvasTex(512, (g, s) => { const rows = 8, rh = s / rows; for (let r = 0; r < rows; r++) { let x = -((r * 173) % 300); while (x < s) { const len = 180 + ((r * 97 + x) % 160), l = 30 + Math.random() * 18; g.fillStyle = `hsl(${26 + Math.random() * 8},${40 + Math.random() * 15}%,${l}%)`; g.fillRect(x, r * rh, len, rh); for (let k = 0; k < 14; k++) { g.strokeStyle = `hsla(25,40%,${l - 10 - Math.random() * 8}%,.35)`; g.lineWidth = 1 + Math.random(); g.beginPath(); const yy = r * rh + Math.random() * rh; g.moveTo(x, yy); g.bezierCurveTo(x + len / 3, yy + (Math.random() - .5) * 8, x + 2 * len / 3, yy + (Math.random() - .5) * 8, x + len, yy); g.stroke(); } g.fillStyle = 'rgba(20,10,5,.7)'; g.fillRect(x, r * rh, 2, rh); x += len; } g.fillStyle = 'rgba(20,10,5,.75)'; g.fillRect(0, r * rh, s, 2); } }),
  herringbone: () => canvasTex(512, (g, s) => { const cw = 64, ph = 32; g.fillStyle = '#5a3a22'; g.fillRect(0, 0, s, s); for (let c = 0; c < s / cw; c++) { const up = c % 2 ? -1 : 1, x0 = c * cw; for (let k = -3; k < s / ph + 3; k++) { const y0 = k * ph, l = 38 + Math.random() * 16; g.fillStyle = `hsl(${28 + Math.random() * 6},${45 + Math.random() * 12}%,${l}%)`; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + cw, y0 + up * cw); g.lineTo(x0 + cw, y0 + up * cw + ph); g.lineTo(x0, y0 + ph); g.closePath(); g.fill(); g.strokeStyle = 'rgba(30,15,5,.55)'; g.lineWidth = 1.5; g.stroke(); for (let q = 0; q < 4; q++) { g.strokeStyle = `hsla(25,40%,${l - 12}%,.3)`; g.beginPath(); const o = 4 + Math.random() * (ph - 8); g.moveTo(x0, y0 + o); g.lineTo(x0 + cw, y0 + up * cw + o); g.stroke(); } } } }),
  marble: () => canvasTex(512, (g, s) => { g.fillStyle = '#f1f0ec'; g.fillRect(0, 0, s, s); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${120 + Math.random() * 40},${120 + Math.random() * 40},${125 + Math.random() * 40},${0.12 + Math.random() * 0.25})`; g.lineWidth = 0.6 + Math.random() * 2.4; g.beginPath(); let x = Math.random() * s, y = Math.random() * s; g.moveTo(x, y); for (let k = 0; k < 4; k++) { const nx = x + 60 + Math.random() * 90, ny = y + (Math.random() - .3) * 110; g.quadraticCurveTo((x + nx) / 2 + (Math.random() - .5) * 60, (y + ny) / 2 + (Math.random() - .5) * 60, nx, ny); x = nx; y = ny; } g.stroke(); } g.fillStyle = 'rgba(160,155,148,.8)'; for (let r = 0; r < 4; r++) { g.fillRect(0, r * 128, s, 2); const off = r % 2 ? 128 : 0; for (let x = off; x < s; x += 256) g.fillRect(x, r * 128, 2, 128); } }),
  marbleslab: () => canvasTex(512, (g, s) => { g.fillStyle = '#f1f0ec'; g.fillRect(0, 0, s, s); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${120 + Math.random() * 40},${120 + Math.random() * 40},${125 + Math.random() * 40},${0.12 + Math.random() * 0.25})`; g.lineWidth = 0.6 + Math.random() * 2.4; g.beginPath(); let x = Math.random() * s, y = Math.random() * s; g.moveTo(x, y); for (let k = 0; k < 4; k++) { const nx = x + 60 + Math.random() * 90, ny = y + (Math.random() - .3) * 110; g.quadraticCurveTo((x + nx) / 2 + (Math.random() - .5) * 60, (y + ny) / 2 + (Math.random() - .5) * 60, nx, ny); x = nx; y = ny; } g.stroke(); } }),
  graystone: () => canvasTex(512, (g, s) => { g.fillStyle = '#5d5c5a'; g.fillRect(0, 0, s, s); for (let i = 0; i < 60; i++) { const v = Math.random() > .5 ? 200 : 40; g.strokeStyle = `rgba(${v},${v},${v - 5},${0.05 + Math.random() * 0.18})`; g.lineWidth = 1 + Math.random() * 6; g.beginPath(); let x = -20, y = Math.random() * s; g.moveTo(x, y); while (x < s + 20) { const nx = x + 40 + Math.random() * 80, ny = y + (Math.random() - .5) * 60; g.quadraticCurveTo(x + 20, y + (Math.random() - .5) * 50, nx, ny); x = nx; y = ny; } g.stroke(); } }),
  slat: () => canvasTex(256, (g, s) => { g.fillStyle = '#0d0b0a'; g.fillRect(0, 0, s, s); const n = 8, sw = s / n; for (let i = 0; i < n; i++) { const l = 17 + Math.random() * 7; g.fillStyle = `hsl(24,30%,${l}%)`; g.fillRect(i * sw + 3, 0, sw - 6, s); for (let k = 0; k < 6; k++) { g.fillStyle = `hsla(24,30%,${l - 7}%,.5)`; g.fillRect(i * sw + 4 + Math.random() * (sw - 10), 0, 1, s); } g.fillStyle = 'rgba(255,220,180,.06)'; g.fillRect(i * sw + 3, 0, 2, s); } }),
  wainscot: () => canvasTex(256, (g, s) => { g.fillStyle = '#2d3c58'; g.fillRect(0, 0, s, s); const m = 34; g.fillStyle = '#34456a'; g.fillRect(m, m, s - 2 * m, s - 2 * m); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(m, m, s - 2 * m, 4); g.fillRect(m, m, 4, s - 2 * m); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(m, s - m - 4, s - 2 * m, 4); g.fillRect(s - m - 4, m, 4, s - 2 * m); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 0, 3, s); }),
  moulding: () => canvasTex(512, (g, s) => { g.fillStyle = '#ece8e1'; g.fillRect(0, 0, s, s); const frame = (x, y, w, h) => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; g.strokeRect(x, y, w, h); g.strokeStyle = 'rgba(120,110,100,.45)'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, w - 6, h - 6); }; frame(60, 40, s - 120, 250); frame(60, 340, s - 120, 120); g.fillStyle = '#f7f5f1'; g.fillRect(0, 312, s, 10); g.fillStyle = 'rgba(120,110,100,.4)'; g.fillRect(0, 322, s, 3); g.fillStyle = '#f7f5f1'; g.fillRect(0, s - 26, s, 26); g.fillStyle = 'rgba(120,110,100,.4)'; g.fillRect(0, s - 28, s, 3); }),
  plush: () => canvasTex(128, (g, s) => { g.fillStyle = '#d8cfc2'; g.fillRect(0, 0, s, s); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${Math.random() > .5 ? '255,250,240' : '150,135,120'},.25)`; g.fillRect(Math.random() * s, Math.random() * s, 1, 1); } }),
  limewash: () => canvasTex(256, (g, s) => { g.fillStyle = '#efe9df'; g.fillRect(0, 0, s, s); for (let i = 0; i < 120; i++) { const x = Math.random() * s, y = Math.random() * s, r = 25 + Math.random() * 55, gr = g.createRadialGradient(x, y, 0, x, y, r), l = Math.random() > 0.45; gr.addColorStop(0, l ? 'rgba(255,253,248,.12)' : 'rgba(205,195,180,.035)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }),
  travertine: () => canvasTex(512, (g, s) => { const n = 2, ts = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const l = 80 + Math.random() * 5; g.fillStyle = `hsl(38,28%,${l}%)`; g.fillRect(i * ts, j * ts, ts, ts); for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(${Math.random() > .5 ? '255,250,240' : '160,140,110'},.18)`; g.fillRect(i * ts + Math.random() * ts, j * ts + Math.random() * ts, 10 + Math.random() * 60, 1 + Math.random() * 2); } } g.fillStyle = '#efe9de'; for (let i = 0; i <= n; i++) { g.fillRect(i * ts - 1, 0, 2, s); g.fillRect(0, i * ts - 1, s, 2); } }),
  darkmarble: () => canvasTex(512, (g, s) => { g.fillStyle = '#2b2622'; g.fillRect(0, 0, s, s); for (let i = 0; i < 22; i++) { g.strokeStyle = `rgba(${200 + Math.random() * 40},${170 + Math.random() * 40},${130 + Math.random() * 30},${0.15 + Math.random() * 0.35})`; g.lineWidth = 0.6 + Math.random() * 2.2; g.beginPath(); let x = Math.random() * s, y = 0; g.moveTo(x, y); while (y < s) { x += (Math.random() - 0.4) * 50; y += 20 + Math.random() * 30; g.lineTo(x, y); } g.stroke(); } }),
  fieldstone: () => canvasTex(512, (g, s) => { g.fillStyle = '#3a3b3c'; g.fillRect(0, 0, s, s); let y = 0, k = 0; while (y < s) { const hh = 18 + (k * 13) % 22; let x = -((k * 47) % 60); while (x < s) { const md = (v, m) => ((Math.round(v) % m) + m) % m, len = 40 + md(x * 7 + k * 31, 90), hue = [210, 205, 30, 200][md(x + k, 4)], l = 38 + md(x * 3 + k * 17, 26); g.fillStyle = `hsl(${hue},${hue < 100 ? 18 : 6}%,${l}%)`; g.beginPath(); g.roundRect(x + 2, y + 2, len - 4, hh - 4, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 4, y + 3, len - 8, 2); x += len; } y += hh; k++; } }),
  hedge: () => canvasTex(256, (g, s) => { g.fillStyle = '#1f3d1a'; g.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { const x = Math.random() * s, y = Math.random() * s; g.fillStyle = `hsl(${88 + Math.random() * 24},${45 + Math.random() * 20}%,${18 + Math.random() * 26}%)`; g.beginPath(); g.ellipse(x, y, 2 + Math.random() * 2.5, 1.2 + Math.random(), Math.random() * 3, 0, 7); g.fill(); } }),
  flagstone: () => canvasTex(512, (g, s) => { g.fillStyle = '#8d8f91'; g.fillRect(0, 0, s, s); let y = 0, k = 0; while (y < s) { const hh = [96, 128, 112][k % 3]; let x = -((k * 77) % 140); while (x < s) { const ww = [150, 190, 120, 170][(x + k * 3 + 400) % 4 | 0] || 160; const v = 150 + ((x * 7 + k * 13) % 36), b = v + ((k + x) % 3) * 4; g.fillStyle = `rgb(${v - 6},${v},${b + 6})`; g.fillRect(x + 3, y + 3, ww - 6, hh - 6); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(x + 3 + Math.random() * (ww - 8), y + 3 + Math.random() * (hh - 8), 4, 3); } x += ww; } y += hh; k++; } }),
  water: () => canvasTex(256, (g, s) => { g.fillStyle = '#9fdcf2'; g.fillRect(0, 0, s, s); g.strokeStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 70; i++) { g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const x = Math.random() * s, y = Math.random() * s; g.moveTo(x, y); g.bezierCurveTo(x + 30 * Math.random() - 15, y + 30, x + 40, y + 30 * Math.random() - 15, x + 50 * Math.random(), y + 50 * Math.random()); g.stroke(); } }),
};
for (const k in textures) { const make = textures[k]; let base = null; textures[k] = () => { base = base || make(); return base.clone(); }; }
const floorMat = {};
function textTex(text, { w = 512, h = 128, font = '700 90px Georgia, serif', color = '#d4af37', bg = null, glow = null, vertical = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color;
  if (glow) { g.shadowColor = glow; g.shadowBlur = 18; }
  if (vertical) [...text].forEach((ch, i, a) => g.fillText(ch, w / 2, h * (i + 0.5) / a.length)); else g.fillText(text, w / 2, h / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function signTex(name, sub) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 300; const g = c.getContext('2d');
  g.fillStyle = '#1c1c1e'; g.fillRect(0, 0, 1024, 300);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(Math.random() * 1024, Math.random() * 300, 3, 2); }
  const wood = g.createLinearGradient(0, 0, 1024, 300); wood.addColorStop(0, '#dcaa6c'); wood.addColorStop(0.5, '#b47c43'); wood.addColorStop(1, '#d6a062');
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const cut = (t, y) => { g.fillStyle = '#070707'; g.fillText(t, 517, y + 5); g.fillStyle = wood; g.fillText(t, 512, y); };
  let fs = 170; const font = () => `${fs}px "Great Vibes", "Brush Script MT", cursive`; g.font = font(); while (g.measureText(name).width > 920 && fs > 60) { fs -= 6; g.font = font(); }
  cut(name, sub ? 180 : 205);
  if (sub) { g.font = '700 36px Georgia, serif'; g.letterSpacing = '12px'; const t = sub.toUpperCase(), tw = g.measureText(t).width; cut(t, 262); g.fillStyle = wood; for (const sgn of [-1, 1]) g.fillRect(512 + sgn * (tw / 2 + 30) - (sgn < 0 ? 170 : 0), 248, 170, 4); }
  g.fillStyle = '#a3a3a8'; for (const [x, y] of [[32, 32], [992, 32], [32, 268], [992, 268]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const imgLoader = new THREE.TextureLoader(), imgTexs = new Map(), imgMats = new Map();
function imgTex(url, rx, ry) {
  let e = imgTexs.get(url); if (!e) { e = { done: false, list: [] }; e.base = imgLoader.load(url, () => { e.done = true; e.list.forEach((t) => (t.needsUpdate = true)); e.list = []; }); imgTexs.set(url, e); }
  const t = e.base.clone(); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(rx, ry);
  if (e.done) t.needsUpdate = true; else e.list.push(t); return t;
}
function imgMat(url, rx, ry, roughness) { const k = `${url}:${rx.toFixed(1)}:${ry.toFixed(1)}`; if (!imgMats.has(k)) imgMats.set(k, new THREE.MeshStandardMaterial({ map: imgTex(url, rx, ry), roughness })); return imgMats.get(k); }
const woodMats = new Map(); function woodM(tint = 0xffffff, roughness = 0.6) { const k = tint + ':' + roughness; if (!woodMats.has(k)) woodMats.set(k, new THREE.MeshStandardMaterial({ map: imgTex('textures/stoolwood.jpg', 1, 1), color: tint, roughness })); return woodMats.get(k); }
const IMG_FLOOR = { wood: ['textures/wood.jpg', 1.6, 1, 0.55], concrete: ['textures/concrete.jpg', 2.4, 653 / 1024, 0.7], granite: ['textures/granite.jpg', 1.6, 1, 0.35], granitewhite: ['textures/granite_white.jpg', 1.6, 1, 0.3] };
const FLOOR = { wood: [2, 0.85], tile: [1, 0.35], carpet: [0.5, 1], rubber: [0.5, 0.9], plank: [2.4, 0.55], herringbone: [1.6, 0.5], marble: [1.2, 0.18], plush: [0.6, 1], travertine: [1.8, 0.3] };
function floorMaterial(kind, w, d) {
  const im = IMG_FLOOR[kind]; if (im) return imgMat(im[0], w / im[1], d / (im[1] * im[2]), im[3]);
  const [sc, rough] = FLOOR[kind], t = textures[kind](); t.repeat.set(w / sc, d / sc);
  return new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: kind === 'marble' ? 0.05 : 0 });
}

export function buildWorld(scene) {
  setDefer({ inside: false });
  const colliders = [], shoppables = [], blockers = [], runtime = [], tickers = [], carSpots = [], carMats = [];
  const addCollider = (obj) => { obj.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(obj); colliders.push({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z }); };

  function box(parent, w, h, d, c, x, y, z, { collide = false, shadow = true, block = true } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
    m.position.set(x, y + h / 2, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m);
    if (block) blockers.push(m); if (collide) addCollider(m); return m;
  }
  function rbox(parent, w, h, d, c, x, y, z, r = 0.08) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), mat(c)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; parent.add(m); blockers.push(m); return m; }
  function cyl(parent, rt, rb, h, c, x, y, z, seg = 16) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c));
    m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); blockers.push(m); return m;
  }
  function plane(parent, w, d, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
  }
  function label(text, sub, scale = 1) {
    const c = document.createElement('canvas'); c.width = 768; c.height = 200; const g = c.getContext('2d');
    g.fillStyle = 'rgba(18,18,20,.82)'; g.beginPath(); g.roundRect(6, 6, 756, 188, 40); g.fill();
    g.fillStyle = '#ff9900'; g.fillRect(304, 128, 160, 4);
    g.fillStyle = '#fff'; g.font = '600 66px -apple-system,system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(text, 384, 96);
    g.fillStyle = '#d8d8d8'; g.font = '500 30px -apple-system,system-ui,sans-serif'; g.fillText(sub, 384, 172);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); s.scale.set(3 * scale, 0.78 * scale, 1); return s;
  }

  // ---------- glow / light helpers (visible at dusk) ----------
  const glows = new THREE.Group(); scene.add(glows);
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,225,170,1)'); gr.addColorStop(0.22, 'rgba(255,190,110,.5)'); gr.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glowMat = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const poolMat = new THREE.MeshBasicMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 });
  const glow = (x, y, z, s = 0.8) => { const sp = new THREE.Sprite(glowMat); sp.position.set(x, y, z); sp.scale.set(s, s, 1); glows.add(sp); };
  const pool = (x, z, r = 1.2) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), poolMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.035, z); glows.add(m); };
  const wash = (x, y, z, rotY, w = 1, h = 2.4) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), poolMat); m.position.set(x, y, z); m.rotation.y = rotY; glows.add(m); };
  const lampGlass = M(0xffe2b0, { emissive: 0xffc070, emissiveIntensity: 1.8 });
  const BLACK = 0x1c1c1e, blackM = M(BLACK, { roughness: 0.45, metalness: 0.25 });
  const panel = (kind, l, hh, y0, a0) => { const k = `p:${kind}:${l.toFixed(2)}:${hh.toFixed(2)}:${y0.toFixed(2)}:${a0.toFixed(2)}`; if (!matCache.has(k)) { const t = textures[kind](); t.repeat.set(Math.max(l, 0.05) / 1.2, hh / H); t.offset.set(a0 / 1.2, y0 / H); matCache.set(k, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); } return matCache.get(k); };
  const surf = (kind, sx, sy) => { const k = `${kind}:${sx.toFixed(1)}:${sy.toFixed(1)}`; if (!matCache.has(k)) { const t = textures[kind](); t.repeat.set(Math.max(sx, 0.2), Math.max(sy, 0.2)); matCache.set(k, new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'stucco' ? 0.95 : 0.8 })); } return matCache.get(k); };
  const scale = { hedge: 0.8, fieldstone: 1, board: 1, cedar: 1, stucco: 2, lap: 1, stone: 1, pavers: 1.2, gravel: 1, mulch: 1.5 };
  const S = (kind, w, h) => surf(kind, w / scale[kind], h / scale[kind]);
  const navyM = M(0x26344d, { roughness: 0.55 }), fireboxM = M(0x0b0b0b, { roughness: 0.9 }), flameM = M(0xff8a2a, { emissive: 0xff6a10, emissiveIntensity: 1.8 });

  // ---------- planting ----------
  const leafMats = [M(0x2c5a28, { roughness: 1, emissive: 0x0e1c0b }), M(0x3b7533, { roughness: 1, emissive: 0x0e1c0b }), M(0x5a8f3e, { roughness: 1, emissive: 0x0e1c0b })];
  const flowerSpots = { white: [], pink: [], red: [], yellow: [], purple: [] };
  const ico = (() => { const g0 = new THREE.IcosahedronGeometry(1, 4); g0.deleteAttribute('normal'); g0.deleteAttribute('uv'); const g = mergeVertices(g0), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.08 * Math.sin(v.x * 9 + v.y * 7) * Math.cos(v.z * 8 - v.y * 5) + 0.05 * Math.sin(v.x * 23 + v.z * 19)); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g; })();
  // foliage: each leafy blob gets a slightly shrunken core plus instanced alpha-tested leaf-sprig cards over its surface
  const flora = []; let leafIM = null;
  const leafCards = [], cardQ = new THREE.Quaternion(), twistQ = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1), cardN = new THREE.Vector3(), cardP = new THREE.Vector3();
  let seed = 1234567; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const addMesh = (geo, m, x, y, z, sx, sy, sz) => {
    const leafy = geo === ico, k = leafy ? 0.84 : 1;
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx * k, sy * k, sz * k); o.castShadow = true; o.receiveShadow = true; scene.add(o);
    if (leafy) {
      const avg = (sx + sy + sz) / 3, size = Math.min(0.62, Math.max(0.13, 0.26 * avg + 0.1)), n = Math.min(150, Math.max(8, Math.round(4 * Math.PI * avg * avg / (size * size) * 1.1)));
      const c = m.color.clone().multiplyScalar(1.25);
      for (let i = 0; i < n; i++) {
        const u = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); if (u.lengthSq() < 0.01) continue; u.normalize(); if (u.y < -0.55) continue;
        const r = 0.86 + rnd() * 0.18; cardP.set(x + u.x * sx * r, y + u.y * sy * r, z + u.z * sz * r);
        cardN.set(u.x / sx, u.y / sy + 0.35, u.z / sz).normalize(); cardQ.setFromUnitVectors(zAxis, cardN); twistQ.setFromAxisAngle(cardN, rnd() * Math.PI * 2); cardQ.premultiply(twistQ);
        const sc = size * (0.75 + rnd() * 0.5), shade = 0.8 + rnd() * 0.4;
        leafCards.push([cardP.clone(), cardQ.clone(), sc, c.clone().multiplyScalar(shade)]);
      }
    }
    return o;
  };
  const plant3d = (model, x, z, h) => { flora.push({ model, x, z, h, rot: Math.abs(Math.sin(x * 12.9898 + z * 78.233)) * 6.283, objs: [] }); };
  const shrub = (x, z, r = 0.45) => plant3d('p:envbush_lo', x, z, r * 1.7);
  const flowerBush = (x, z, color = 'white', r = 0.5) => flora.push({ model: 'p:envroses_lo', x, z, h: r * 1.5, rot: Math.abs(Math.sin(x * 12.9898 + z * 78.233)) * 6.283, objs: [], rx: -Math.PI / 2 });
  const grass = (x, z) => plant3d('p:envbush_lo', x, z, 0.55);
  const cypress = (x, z, h = 3.2) => { flora.push({ model: 'tree_small_02', x, z, h, rot: Math.abs(Math.sin(x * 12.9898 + z * 78.233)) * 6.283, objs: [] }); colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3 }); pool(x, z + 0.3, 0.9); };
  const planter = (x, z) => { plant3d('p:envbush_lo', x, z, 1.0); colliders.push({ minX: x - 0.28, maxX: x + 0.28, minZ: z - 0.28, maxZ: z + 0.28 }); };
  const lantern = (x, z) => {
    box(scene, 0.22, 0.04, 0.22, blackM, x, 0, z, { block: false }); box(scene, 0.15, 0.24, 0.15, lampGlass, x, 0.04, z, { shadow: false, block: false });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(scene, 0.025, 0.26, 0.025, blackM, x + a * 0.085, 0.04, z + b * 0.085, { shadow: false, block: false });
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.1, 4), blackM); top.rotation.y = Math.PI / 4; top.position.set(x, 0.35, z); scene.add(top);
    glow(x, 0.18, z, 0.9); pool(x, z, 0.8);
  };
  const bollard = (x, z) => { cyl(scene, 0.07, 0.07, 0.55, blackM, x, 0, z); cyl(scene, 0.06, 0.06, 0.03, lampGlass, x, 0.5, z); glow(x, 0.52, z, 0.55); pool(x, z, 1.0); };
  const sconce = (x, y, z, rotY) => { const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.y = rotY; scene.add(s); box(s, 0.12, 0.32, 0.1, blackM, 0, -0.16, 0.05, { block: false }); box(s, 0.08, 0.02, 0.08, lampGlass, 0, 0.16, 0.05, { shadow: false, block: false }); box(s, 0.08, 0.02, 0.08, lampGlass, 0, -0.18, 0.05, { shadow: false, block: false }); const p = new THREE.Vector3(0, 0, 0.03).applyEuler(s.rotation).add(s.position); wash(p.x, y, p.z, rotY, 0.9, 1.8); glow(p.x, y, p.z, 0.5); };
  const orchard = (x, z) => { flora.push({ model: 'jacaranda_tree', x, z, h: 4.2, rot: Math.abs(Math.sin(x * 12.9898 + z * 78.233)) * 6.283, objs: [] }); colliders.push({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.2, maxZ: z + 0.3 }); pool(x, z, 1.4); };
  const bed = (x0, x1, z0, z1) => { const m = plane(scene, x1 - x0, z1 - z0, S('mulch', x1 - x0, z1 - z0), (x0 + x1) / 2, 0.02, (z0 + z1) / 2); m.receiveShadow = true; };

  // ---------- street furniture: hydrants, mailboxes, bins, speed bumps ----------
  const hydM = M(0x141517, { roughness: 0.42, metalness: 0.45 }), brassM = M(0xc9a13b, { roughness: 0.3, metalness: 0.9 });
  const decal = (parent, w, h, tex, x, y, z, { ry = 0, rx = 0, emissive = false } = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, metalness: emissive ? 0 : 0.6, ...(emissive ? { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.6 } : {}) }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); parent.add(m); return m;
  };
  const hydrant = (x, z, rot = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    const prof = [[0.17, 0], [0.17, 0.05], [0.125, 0.07], [0.125, 0.1], [0.105, 0.13], [0.1, 0.5], [0.13, 0.52], [0.13, 0.575], [0.115, 0.6], [0.1, 0.66], [0.075, 0.71], [0.035, 0.74], [0.001, 0.745]];
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 48), hydM); body.castShadow = body.receiveShadow = true; g.add(body); blockers.push(body);
    cyl(g, 0.035, 0.04, 0.06, hydM, 0, 0.735, 0, 5);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cyl(g, 0.013, 0.013, 0.035, hydM, Math.cos(a) * 0.148, 0.05, Math.sin(a) * 0.148, 6); cyl(g, 0.011, 0.011, 0.03, hydM, Math.cos(a) * 0.118, 0.575, Math.sin(a) * 0.118, 6); }
    const nozzle = (r, len, y, ax, az) => { const c = cyl(g, r, r, len, hydM, 0, 0, 0, 24); c.rotation.set(az ? Math.PI / 2 : 0, 0, ax ? Math.PI / 2 : 0); c.position.set(ax * (0.1 + len / 2), y, az * (0.1 + len / 2));
      const cap = cyl(g, r * 1.12, r * 1.12, 0.03, hydM, 0, 0, 0, 24); cap.rotation.copy(c.rotation); cap.position.set(ax * (0.11 + len), y, az * (0.11 + len));
      const nut = cyl(g, r * 0.45, r * 0.45, 0.035, hydM, 0, 0, 0, 5); nut.rotation.copy(c.rotation); nut.position.set(ax * (0.135 + len), y, az * (0.135 + len));
      const ch = new THREE.Mesh(new THREE.TorusGeometry(r * 0.6, 0.004, 6, 12), hydM); ch.position.set(ax * (0.12 + len) + az * r, y - r * 0.9, az * (0.12 + len) + ax * r); g.add(ch); };
    nozzle(0.042, 0.06, 0.4, -1, 0); nozzle(0.042, 0.06, 0.4, 1, 0); nozzle(0.065, 0.07, 0.34, 0, 1);
    colliders.push({ minX: x - 0.24, maxX: x + 0.24, minZ: z - 0.24, maxZ: z + 0.24 });
  };
  const mailbox = (kind, x, z, num) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    if (kind === 'pillar') {
      box(g, 0.72, 1.3, 0.72, S('fieldstone', 0.72, 1.3), 0, 0, 0); box(g, 0.86, 0.08, 0.86, capM, 0, 1.3, 0); box(g, 0.78, 0.06, 0.78, capM, 0, 1.38, 0);
      box(g, 0.4, 0.3, 0.03, blackM, 0, 0.78, 0.36); box(g, 0.3, 0.06, 0.012, brassM, 0, 0.98, 0.38);
      decal(g, 0.28, 0.07, textTex('MAIL', { font: '700 80px Georgia, serif', color: '#e2bf5a' }), 0, 0.88, 0.378);
      cyl(g, 0.012, 0.012, 0.04, brassM, 0.15, 0.82, 0.37); decal(g, 0.4, 0.12, textTex(num, { color: '#e2bf5a' }), 0, 0.46, 0.362);
      for (const s of [-1, 1]) { box(g, 0.14, 0.2, 0.14, blackM, s * 0.25, 1.44, 0); box(g, 0.1, 0.14, 0.1, lampGlass, s * 0.25, 1.47, 0, { shadow: false }); glow(x + s * 0.25, 1.55, z, 0.7); }
      colliders.push({ minX: x - 0.45, maxX: x + 0.45, minZ: z - 0.45, maxZ: z + 0.45 });
    } else if (kind === 'modern') {
      box(g, 0.62, 0.32, 0.5, S('cedar', 0.62, 0.32), 0, 0, 0);
      for (let i = 0; i < 14; i++) cyl(g, 0.03, 0.03, 0.03, 0x2a2a2c, -0.26 + (i % 7) * 0.085, 0.32, i < 7 ? -0.12 : 0.12, 8);
      box(g, 0.32, 1.32, 0.28, blackM, 0, 0.32, 0);
      for (let i = 0; i < 6; i++) box(g, 0.035, 1.18, 0.02, M(0x0d0d0e, { roughness: 0.35, metalness: 0.5 }), -0.125 + i * 0.05, 0.39, 0.15);
      box(g, 0.36, 0.06, 0.32, blackM, 0, 1.64, 0); box(g, 0.24, 0.05, 0.02, M(0x0d0d0e), 0, 1.5, 0.155);
      decal(g, 0.09, 0.62, textTex(num, { w: 96, h: 512, font: '600 100px "Helvetica Neue", Arial, sans-serif', color: '#fff3d0', glow: '#ffc070', vertical: true }), 0, 0.98, 0.172, { emissive: true });
      glow(x, 0.95, z + 0.25, 0.6);
      colliders.push({ minX: x - 0.34, maxX: x + 0.34, minZ: z - 0.28, maxZ: z + 0.28 });
    } else {
      box(g, 0.32, 0.06, 0.32, blackM, 0, 0, 0); box(g, 0.11, 1.12, 0.11, blackM, 0, 0.06, 0);
      for (const s of [-1, 1]) box(g, 0.14, 0.03, 0.03, blackM, 0, 0.3 + s * 0.02, 0.06).rotation.z = s * 0.6;
      const arm = box(g, 0.08, 0.06, 0.62, blackM, 0, 1.08, 0.18); const brace = box(g, 0.035, 0.035, 0.42, blackM, 0, 0.88, 0.12); brace.rotation.x = 0.75;
      for (let i = 0; i < 3; i++) { const sc = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.009, 8, 20, Math.PI * 1.5), blackM); sc.rotation.y = Math.PI / 2; sc.position.set(0, 0.98, 0.05 + i * 0.13); g.add(sc); }
      box(g, 0.24, 0.16, 0.5, blackM, 0, 1.14, 0.2); const top = cyl(g, 0.12, 0.12, 0.5, blackM, 0, 0, 0, 28); top.rotation.x = Math.PI / 2; top.position.set(0, 1.3, 0.2);
      for (const zz of [-0.04, 0.45]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 8, 28, Math.PI), brassM); rim.position.set(0, 1.3, zz); g.add(rim); }
      box(g, 0.012, 0.22, 0.04, brassM, 0.125, 1.24, 0.32); box(g, 0.012, 0.07, 0.12, M(0xb8322a, { metalness: 0.4, roughness: 0.4 }), 0.13, 1.38, 0.32);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), brassM); knob.position.set(0, 1.3, 0.47); g.add(knob);
      box(g, 0.012, 0.09, 0.3, blackM, -0.125, 1.16, 0.2); for (const s of [-1, 1]) decal(g, 0.28, 0.08, textTex(num), s * 0.127, 1.2, 0.2, { ry: s * Math.PI / 2 });
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 10), brassM); fin.position.set(0, 1.2, 0); g.add(fin);
      colliders.push({ minX: x - 0.18, maxX: x + 0.18, minZ: z - 0.18, maxZ: z + 0.5 });
    }
  };
  const binM = M(0x161718, { roughness: 0.5, metalness: 0.15 });
  const trashBin = (x, z, rot = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    box(g, 0.56, 0.08, 0.56, binM, 0, 0, 0); rbox(g, 0.5, 0.82, 0.5, binM, 0, 0.08, 0, 0.03);
    for (const [sx, sz, ry] of [[0, 0.255, 0], [0, -0.255, 0], [0.255, 0, Math.PI / 2], [-0.255, 0, Math.PI / 2]]) { const p = box(g, 0.38, 0.6, 0.015, binM, sx, 0.18, sz); p.rotation.y = ry; }
    box(g, 0.58, 0.04, 0.58, binM, 0, 0.9, 0);
    const lid = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.2, 4), binM); lid.rotation.y = Math.PI / 4; lid.position.y = 1.04; lid.castShadow = true; g.add(lid); blockers.push(lid);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), binM); fin.position.y = 1.17; g.add(fin);
    addCollider(g);
  };
  const bumpTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const q = c.getContext('2d'); q.fillStyle = '#141414'; q.fillRect(0, 0, 128, 512); q.fillStyle = '#f2c014';
    for (let y = -64; y < 512; y += 96) { q.beginPath(); q.moveTo(20, y); q.lineTo(64, y + 36); q.lineTo(108, y); q.lineTo(108, y + 28); q.lineTo(64, y + 64); q.lineTo(20, y + 28); q.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t; })();
  const slowTex = textTex('SLOW', { w: 512, h: 160, font: '800 150px "Arial Narrow", Arial, sans-serif', color: '#f4f4f0' });
  const speedBump = (x) => {
    for (const [z0, z1] of [[2.3, 7.1], [10.9, 15.7]]) { const d = z1 - z0, zc = (z0 + z1) / 2;
      const m = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.1, d, 3, 0.04), M(0x141414, { roughness: 0.85 })); m.position.set(x, 0.02, zc); m.receiveShadow = m.castShadow = true; scene.add(m);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(0.62, d - 0.1), M(0xffffff, { map: bumpTex, roughness: 0.8 })); top.rotation.x = -Math.PI / 2; top.position.set(x, 0.072, zc); scene.add(top);
      for (const bz of [z0 + 0.2, zc, z1 - 0.2]) { const b = cyl(scene, 0.03, 0.03, 0.02, 0x8a8a8a, x, 0.065, bz, 10); b.receiveShadow = true; } }
    for (const [dx, zc, rz] of [[-3.2, 4.75, -Math.PI / 2], [3.2, 13.25, Math.PI / 2]]) decal(scene, 2.4, 0.75, slowTex, x + dx, 0.012, zc, { rx: -Math.PI / 2 }).rotation.z = rz;
  };
  // ---------- neighborhood ----------
  const SL = 520; // street length: runs into the fog in both directions
  const groundTex = textures.grass(); groundTex.repeat.set(140, 140);
  plane(scene, 1400, 1400, new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }), 0, -0.01, 0).renderOrder = -2; // drawn first and pushed back so the road and floors never flicker to grass
  const asph = textures.asphalt(); asph.repeat.set(SL / 8, 16.6 / 8);
  plane(scene, SL, 16.6, new THREE.MeshStandardMaterial({ map: asph, roughness: 0.7, metalness: 0.05 }), 0, 0.005, 10.3);
  for (let x = -SL / 2 + 2; x < SL / 2; x += 4) for (const lz of [13.25]) box(scene, 2, 0.01, 0.12, 0xf2f2ee, x, 0.006, lz, { shadow: false, block: false });
  for (const lz of [7.3, 10.7]) box(scene, SL, 0.01, 0.1, 0xf4d03f, 0, 0.006, lz, { shadow: false, block: false });
  // Parking lanes on both curbs (z 2-4.75 and 16-18.6): solid edge line plus a painted divider every 6 m.
  for (const lz of [4.75, 16]) box(scene, SL, 0.01, 0.12, 0xf2f2ee, 0, 0.006, lz, { shadow: false, block: false });
  {
    const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.01, 2.6), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.6 }), 200), m4 = new THREE.Matrix4(); let n = 0;
    const dwx = houses.map((h) => h.cx + h.w / 2 + 2.2); for (let x = -39.5 - 6 * 37; x < SL / 2 - 2 && n < 198; x += 6) for (const zc of [3.4, 17.3]) { if (zc < 10 && dwx.some((d) => Math.abs(d - x) <= 6)) continue; ticks.setMatrixAt(n++, m4.makeTranslation(x, 0.012, zc)); }
    ticks.count = n; ticks.receiveShadow = true; scene.add(ticks);
  }
  const conc = (w, d) => { const t = textures.concrete(); t.repeat.set(w / 1.5, d / 1.5); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); };
  const flag = (w, d) => { const t = textures.flagstone(); t.repeat.set(w / 2.4, d / 2.4); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 }); };
  box(scene, SL, 0.06, 4, flag(SL, 4), 0, 0, 0, { shadow: false, block: false });
  box(scene, SL, 0.06, 4, flag(SL, 4), 0, 0, 20.6, { shadow: false, block: false });
  // Each procedural tree is swapped for a photoreal Poly Haven billboard (js/flora.js) once its atlas loads.
  const realTree = (model, x, z, h, build) => { const c0 = leafCards.length, objs = build(); flora.push({ model, x, z, h, rot: Math.abs(Math.sin(x * 12.9898 + z * 78.233)) * 6.283, objs, cards: [c0, leafCards.length] }); };
  const treeSpots = [];
  const tree = (x, z, s = 1) => {
    realTree('jacaranda_tree', x, z, 4.6 * s, () => [cyl(scene, 0.12 * s, 0.18 * s, 2 * s, 0x5b4330, x, 0, z),
      addMesh(ico, leafMats[1], x, 2.6 * s, z, 1.4 * s, 1.2 * s, 1.4 * s), addMesh(ico, leafMats[2], x + 0.5 * s, 3.4 * s, z - 0.3 * s, 1.0 * s, 0.9 * s, 1.0 * s)]);
    colliders.push({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25 }); treeSpots.push([x, z, s]);
  };
  const lamp = (x, z, dir) => {
    cyl(scene, 0.05, 0.07, 4.4, blackM, x, 0, z); box(scene, 0.06, 0.06, 0.9, blackM, x, 4.34, z + dir * 0.42, { block: false });
    box(scene, 0.22, 0.05, 0.5, blackM, x, 4.3, z + dir * 0.8, { block: false }); box(scene, 0.18, 0.02, 0.44, lampGlass, x, 4.28, z + dir * 0.8, { shadow: false, block: false });
    glow(x, 4.2, z + dir * 0.8, 1.6); pool(x, z + dir * 0.9, 3.2); colliders.push({ minX: x - 0.1, maxX: x + 0.1, minZ: z - 0.1, maxZ: z + 0.1 });
  };
  for (let x = -250; x <= 250; x += 20) { lamp(x, 1.9, 1); lamp(x + 10, 16.1, -1); }
  for (const x of [-60, -17, 17]) { tree(x, -4, 1.1); tree(x + (x > 0 ? 2 : -2), -20, 1.3); }
  for (let x = -247; x <= 250; x += 26) tree(x, 19.5, 0.9);
  // black horizontal-slat back fence
  for (let i = 0; i < 6; i++) box(scene, SL, 0.12, 0.04, BLACK, 0, 0.15 + i * 0.25, -36, { collide: i === 0, block: false });
  for (let x = -SL / 2; x <= SL / 2; x += 2.5) box(scene, 0.1, 1.6, 0.1, BLACK, x, 0, -36.05, { block: false });
  // ---------- luxury cars (front faces +z before rotation) ----------
  const tireM = M(0x121212, { roughness: 0.9 }), rimM = M(0xc9ccd1, { metalness: 0.9, roughness: 0.25 }), darkRimM = M(0x2a2b2e, { metalness: 0.7, roughness: 0.35 });
  const carGlassM = M(0x10141a, { metalness: 0.4, roughness: 0.08 }), tailM = M(0x8a0d16, { emissive: 0xff2030, emissiveIntensity: 1.1 }), headM = M(0xffffff, { emissive: 0xfff3d8, emissiveIntensity: 1.4 }), chromeM = M(0xd8d8dc, { metalness: 1, roughness: 0.15 });
  const wheel = (g, x, z, r, wdt, rim) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, wdt, 48), tireM); t.rotation.z = Math.PI / 2; t.position.set(x, r, z); t.castShadow = true; g.add(t);
    const rm = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.66, r * 0.66, wdt + 0.02, 18), rim); rm.rotation.z = Math.PI / 2; rm.position.set(x, r, z); g.add(rm);
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(wdt + 0.03, r * 1.2, 0.04), i % 2 ? darkRimM : rim); s.rotation.x = i * Math.PI / 5; s.position.set(x, r, z); g.add(s); }
  };
  const carGroup = (x, z, rot) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g); return g; };
  // Low convertible sports car from an extruded side profile ([z, y] points, front at +z).
  function sportsCar(x, z, rot, { color, seat, profile, quadTail, spoiler, roundLights }) {
    const g = carGroup(x, z, rot), paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.6, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.03 });
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(new THREE.CatmullRomCurve3(profile.map(([a, b]) => new THREE.Vector3(a, b, 0)), true, 'centripetal').getPoints(120).map((p) => new THREE.Vector2(p.x, p.y))), { depth: 1.72, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 4 }), paint);
    body.rotation.y = -Math.PI / 2; body.position.x = 0.86; body.castShadow = true; g.add(body);
    box(g, 1.5, 0.06, 1.5, M(0x141414), 0, 0.82, -0.45); for (const sx of [-0.38, 0.38]) { box(g, 0.5, 0.12, 0.5, M(seat), sx, 0.86, -0.55); const b = box(g, 0.5, 0.55, 0.12, M(seat), sx, 0.86, -0.85); b.rotation.x = -0.25; }
    const ws = box(g, 1.55, 0.5, 0.04, carGlassM, 0, 0.82, 0.35); ws.rotation.x = -0.85; const wf = box(g, 1.6, 0.05, 0.08, blackM, 0, 1.17, 0.07); wf.rotation.x = -0.85;
    box(g, 0.06, 0.05, 1.6, M(0x141414), 0, 0.83, 0.9, { shadow: false });
    if (spoiler) box(g, 1.7, 0.04, 0.3, blackM, 0, 0.96, -2.15);
    for (const s of [-1, 1]) {
      box(g, 0.18, 0.08, 0.08, blackM, s * 0.95, 0.86, 0.15); // mirrors
      if (roundLights) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), headM); l.scale.set(1, 0.75, 0.5); l.position.set(s * 0.62, 0.62, 2.12); g.add(l); }
      else box(g, 0.42, 0.06, 0.05, headM, s * 0.6, 0.5, 2.32, { shadow: false });
      for (const k of quadTail ? [0.3, 0.62] : [0.45]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16), tailM); t.rotation.x = Math.PI / 2; t.position.set(s * k, 0.62, -2.36); g.add(t); }
    }
    box(g, 1.2, 0.12, 0.05, M(0x0c0c0c), 0, 0.22, 2.32, { shadow: false }); box(g, 0.5, 0.12, 0.04, M(0xf2f2f2), 0, 0.3, -2.37, { shadow: false });
    for (const [a, b] of [[-0.9, 1.4], [0.9, 1.4], [-0.9, -1.38], [0.9, -1.38]]) wheel(g, a, b, 0.34, 0.27, rimM);
    addCollider(g); carMats.push(paint, carGlassM); return g;
  }
  // Boxy luxury SUV (G-Wagon / Defender style).
  function suv(x, z, rot, { color, matte, gwagon }) {
    const g = carGroup(x, z, rot), paint = new THREE.MeshPhysicalMaterial({ color, ...(matte ? { roughness: 0.6, metalness: 0.3, clearcoat: 0.25 } : { metalness: 0.5, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03 }) }), trimM = M(0x161616, { roughness: 0.6 });
    const L = gwagon ? 4.6 : 4.8, cab = gwagon ? 2.75 : 3.1, cz = gwagon ? -0.55 : -0.45;
    rbox(g, 1.96, 0.82, L, paint, 0, 0.42, 0, 0.12);
    rbox(g, 1.9, 0.72, cab, paint, 0, 1.24, cz, 0.1); box(g, 1.93, 0.46, cab - 0.25, carGlassM, 0, 1.38, cz);
    box(g, 1.78, 0.46, 0.05, carGlassM, 0, 1.38, cz + cab / 2 + 0.005);
    box(g, 1.92, 0.08, cab + 0.04, gwagon ? paint : trimM, 0, 1.96, cz);
    if (!gwagon) { box(g, 1.7, 0.05, 1.4, trimM, 0, 2.04, cz - 0.5); box(g, 0.08, 0.6, 1.0, trimM, -1.0, 1.0, -1.4); } // roof rack + side gear case
    for (const zz of [1.35, -1.45]) for (const s of [-1, 1]) box(g, 0.12, 0.2, 1.0, gwagon ? paint : trimM, s * 0.98, 0.95, zz); // fender flares
    for (const s of [-1, 1]) { box(g, 0.25, 0.05, 2.0, trimM, s * 0.98, 0.42, 0); if (gwagon) box(g, 0.02, 0.05, L - 0.4, trimM, s * 0.99, 0.98, 0); box(g, 0.16, 0.1, 0.1, trimM, s * 1.02, 1.35, cz + cab / 2 - 0.15); }
    box(g, 1.2, 0.36, 0.05, trimM, 0, 0.82, L / 2 + 0.005); if (gwagon) for (let i = -5; i <= 5; i++) box(g, 0.03, 0.32, 0.03, chromeM, i * 0.1, 0.84, L / 2 + 0.03, { shadow: false });
    for (const s of [-1, 1]) {
      if (gwagon) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 20), headM); l.rotation.x = Math.PI / 2; l.position.set(s * 0.8, 1.0, L / 2 + 0.01); g.add(l); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.025, 8, 24), chromeM); ring.position.set(s * 0.8, 1.0, L / 2 + 0.04); g.add(ring); }
      else box(g, 0.32, 0.18, 0.05, headM, s * 0.76, 0.98, L / 2 + 0.01, { shadow: false });
      box(g, 0.1, 0.35, 0.04, tailM, s * 0.88, 0.85, -L / 2 - 0.01, { shadow: false });
    }
    box(g, 2.0, 0.22, 0.18, trimM, 0, 0.3, L / 2 + 0.05); box(g, 2.0, 0.22, 0.18, trimM, 0, 0.3, -L / 2 - 0.05);
    if (gwagon) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 22), tireM); sp.rotation.x = Math.PI / 2; sp.position.set(0, 1.15, -L / 2 - 0.15); g.add(sp); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.28, 22), paint); c.rotation.x = Math.PI / 2; c.position.copy(sp.position); g.add(c); }
    for (const [a, b] of [[-0.88, 1.4], [0.88, 1.4], [-0.88, -1.5], [0.88, -1.5]]) wheel(g, a, b, 0.42, 0.3, gwagon ? rimM : darkRimM);
    addCollider(g); carMats.push(paint, carGlassM); return g;
  }
  const CARS = {
    ferrari: (x, z, r, color = 0xe0141f) => sportsCar(x, z, r, { color, seat: 0x1a1a1a, quadTail: true, spoiler: true, profile: [[-2.25, 0.28], [2.2, 0.22], [2.32, 0.4], [1.3, 0.64], [0.5, 0.76], [-0.9, 0.78], [-1.6, 0.9], [-2.3, 0.82]] }),
    porsche: (x, z, r) => sportsCar(x, z, r, { color: 0x101012, seat: 0xa3262a, roundLights: true, profile: [[-2.2, 0.3], [2.2, 0.28], [2.3, 0.46], [1.7, 0.66], [0.6, 0.76], [-0.5, 0.8], [-1.5, 0.78], [-2.15, 0.6]] }),
    gwagon: (x, z, r) => suv(x, z, r, { color: 0xf4f3ef, gwagon: true }),
  };

  // ---------- shared house pieces ----------
  const litGlass = new THREE.MeshStandardMaterial({ color: 0xffd9a8, emissive: 0xffb25a, emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.8, depthWrite: false });
  const clearGlass = new THREE.MeshStandardMaterial({ color: 0xc9dce6, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.15, depthWrite: false });
  // Shed / split / flat / gable / hip roofs; fills between wall tops and sloped roofs use the wall material.
  function roof(g, spec, w, d, wallKind, eaveLights) {
    const rg = new THREE.Group(); g.add(rg); const oh = spec.overhang ?? 0.5, rm = M(spec.color ?? 0x232427, { roughness: 0.6 });
    const fill = (shape, z, kind = wallKind) => { const geo = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false }); const m = new THREE.Mesh(geo, S(kind, w, 2)); m.position.z = z - T / 2; m.castShadow = true; rg.add(m); return m; };
    if (spec.kind === 'shed') {
      const r = spec.rise, a = Math.atan(r / d), L = (d + 2 * oh) / Math.cos(a);
      const s = new THREE.Mesh(new THREE.BoxGeometry(w + 2 * oh, 0.16, L), rm); s.rotation.x = -a; s.position.set(0, H + r / 2 + 0.08, -d / 2); s.castShadow = true; rg.add(s);
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + 2 * oh + 0.02, 0.3, 0.06), blackM); fascia.position.set(0, H + r + oh * Math.tan(a) - 0.02, oh); rg.add(fascia);
      const tri = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(d, 0), new THREE.Vector2(0, r)]);
      for (const sx of [-w / 2, w / 2]) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: T, bevelEnabled: false }), S(wallKind, d, r)); m.rotation.y = Math.PI / 2; m.position.set(sx - T / 2, H, 0); m.castShadow = true; rg.add(m); }
      // clerestory glass band across the front
      box(rg, w, r - 0.05, 0.04, litGlass, 0, H, 0.02, { shadow: false, block: false }); box(rg, w, r - 0.05, 0.02, clearGlass, 0, H, -0.04, { shadow: false, block: false });
      for (let x = -w / 2; x <= w / 2 + 0.01; x += w / Math.round(w / 1.6)) box(rg, 0.08, r, T + 0.06, blackM, x, H, 0, { block: false });
      box(rg, w + 0.1, 0.08, T + 0.08, blackM, 0, H - 0.04, 0, { block: false });
      if (eaveLights) for (let x = -w / 2 + 0.8; x < w / 2; x += 1.8) { eaveLights.push([x, H + r - 0.05, oh * 0.6]); }
    } else if (spec.kind === 'split') {
      const sx = spec.split, parts = [[-w / 2, H, sx, H + spec.riseL], [sx, H + spec.riseR, w / 2, H]];
      for (const [xa, ya, xb, yb] of parts) {
        const dx = xb - xa, dy = yb - ya, a = Math.atan2(dy, dx), len = Math.hypot(dx, dy) + 2 * oh;
        const s = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, d + 2 * oh), rm); s.rotation.z = a; s.position.set((xa + xb) / 2, (ya + yb) / 2 + 0.08, -d / 2); s.castShadow = true; rg.add(s);
        const f = new THREE.Mesh(new THREE.BoxGeometry(len, 0.3, 0.06), blackM); f.rotation.z = a; f.position.set((xa + xb) / 2, (ya + yb) / 2 + 0.02, oh); rg.add(f);
        const shape = new THREE.Shape([new THREE.Vector2(xa, 0), new THREE.Vector2(xb, 0), new THREE.Vector2(xb, yb - H), new THREE.Vector2(xa, ya - H)]);
        for (const z of [0, -d]) { const m = fill(shape, z); m.position.y = H; }
      }
    } else if (spec.kind === 'flat') {
      const s = new THREE.Mesh(new THREE.BoxGeometry(w + 2 * oh, 0.32, d + 2 * oh), blackM); s.position.set(0, H + 0.16, -d / 2); s.castShadow = true; rg.add(s);
      const soffit = new THREE.Mesh(new THREE.PlaneGeometry(w + 2 * oh, oh), S('cedar', w + 2 * oh, oh)); soffit.rotation.x = Math.PI / 2; soffit.position.set(0, H - 0.005, oh / 2); rg.add(soffit);
      if (eaveLights) for (let x = -w / 2 + 0.8; x < w / 2; x += 1.8) eaveLights.push([x, H - 0.02, oh * 0.55]);
      if (spec.upper) {
        const u = spec.upper, uw = u.x1 - u.x0, ud = u.z1 - u.z0, cx = (u.x0 + u.x1) / 2, cz = (u.z0 + u.z1) / 2;
        box(rg, uw, u.h, ud, S(u.kind || wallKind, uw, u.h), cx, H + 0.32, cz);
        box(rg, uw - 1.4, u.h - 0.7, 0.04, litGlass, cx, H + 0.62, u.z1 + 0.01, { shadow: false, block: false });
        for (let x = u.x0 + 0.7; x <= u.x1 - 0.69; x += (uw - 1.4) / 3) box(rg, 0.07, u.h - 0.7, 0.08, blackM, x, H + 0.62, u.z1 + 0.02, { block: false });
        const top = new THREE.Mesh(new THREE.BoxGeometry(uw + 1.2, 0.26, ud + 1.2), blackM); top.position.set(cx, H + 0.32 + u.h + 0.13, cz); top.castShadow = true; rg.add(top);
      }
    } else if (spec.kind === 'gable') {
      const rise = d * 0.28, a = Math.atan(rise / (d / 2)), L = (d / 2 + oh) / Math.cos(a);
      for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w + oh * 2, 0.14, L), rm); m.castShadow = true; m.rotation.x = s * a; m.position.set(0, H + (rise - oh * Math.tan(a)) / 2 + 0.07, s > 0 ? (oh - d / 2) / 2 : (-d / 2 - d - oh) / 2); rg.add(m); }
      const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(d, 0), new THREE.Vector2(d / 2, rise)]);
      for (const sx of [-w / 2, w / 2]) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false }), S(wallKind, d, rise)); m.rotation.y = Math.PI / 2; m.position.set(sx - T / 2, H, 0); m.castShadow = true; rg.add(m); }
    }
    return rg;
  }
  // Glass + black frame in a wall opening. Outer pane glows warm at dusk, inner pane stays clear so you can see out.
  function glazing(parent, horiz, cx, cz, a0, a1, y0, y1, outward) {
    const wdt = a1 - a0, mid = (a0 + a1) / 2, hh = y1 - y0;
    const at = (o) => horiz ? [mid, cz + outward * o] : [cx + outward * o, mid];
    const pane = (m, o) => { const [x, z] = at(o); const p = new THREE.Mesh(new THREE.PlaneGeometry(wdt, hh), m); p.position.set(x, y0 + hh / 2, z); p.rotation.y = horiz ? (outward > 0 ? 0 : Math.PI) : (outward > 0 ? Math.PI / 2 : -Math.PI / 2); if (o < 0) p.rotation.y += Math.PI; parent.add(p); };
    pane(litGlass, 0.02); pane(clearGlass, -0.02);
    const fr = (len, hgt, along, y) => { const [x, z] = at(0); box(parent, horiz ? len : T + 0.06, hgt, horiz ? T + 0.06 : len, blackM, horiz ? along : x, y, horiz ? z : along, { shadow: false }); };
    fr(wdt + 0.1, 0.07, mid, y0 - 0.035); fr(wdt + 0.1, 0.07, mid, y1 - 0.035);
    for (const e of [a0, a1]) fr(0.07, hh, e, y0);
    const n = Math.max(1, Math.round(wdt / 0.9)); for (let i = 1; i < n; i++) fr(0.045, hh, a0 + i * wdt / n, y0);
    if (hh < 1.5) fr(wdt, 0.04, mid, y0 + hh * 0.55);
  }

  // ---------- luxe interior materials + helpers ----------
  const shelfWhiteM = M(0xf5f3ee, { roughness: 0.55 }), walnutM = woodM(0xffffff, 0.55), walnutDarkM = woodM(0x9a8a80, 0.5), oakM = woodM(0xffffff, 0.7), tealWoodM = woodM(0xffffff, 0.45);
  const liveEdgeM = woodM(0xffffff, 0.5), ebonyM = M(0x161617, { roughness: 0.55 }), creamM = M(0xf2eee6, { roughness: 0.9 }), whitePotM = M(0xf3f1ec, { roughness: 0.45 });
  const marbleM = new THREE.MeshStandardMaterial({ map: textures.marbleslab(), roughness: 0.2 }), darkMarbleM = new THREE.MeshStandardMaterial({ map: textures.darkmarble(), roughness: 0.25 });
  const trunkM = M(0x5a4232, { roughness: 0.95 }), metalPotM = M(0x8f8a82, { metalness: 0.85, roughness: 0.32, flatShading: true }), stonePotM = M(0x2f3033, { roughness: 0.85, flatShading: true });
  const leafM = (c) => M(c, { roughness: 1 });
  const pinkMs = [leafM(0xf3a6bf), leafM(0xe77f9f), leafM(0xf8c4d4)], redMs = [leafM(0x9d1420), leafM(0xc22a2d), leafM(0x7e0f18)], palmM = M(0x3d7c38, { roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const tube = (g, pts, r, m) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 28, r, 7, false), m); o.castShadow = true; g.add(o); blockers.push(o); return o; };
  const puff = (g, m, x, y, z, sx, sy = sx * 0.7, sz = sx) => { const o = new THREE.Mesh(ico, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); blockers.push(o); return o; };
  function roundRing(w, h, r, t) {
    const rr = (p, x, y, w2, h2, r2) => { p.moveTo(x + r2, y); p.lineTo(x + w2 - r2, y); p.quadraticCurveTo(x + w2, y, x + w2, y + r2); p.lineTo(x + w2, y + h2 - r2); p.quadraticCurveTo(x + w2, y + h2, x + w2 - r2, y + h2); p.lineTo(x + r2, y + h2); p.quadraticCurveTo(x, y + h2, x, y + h2 - r2); p.lineTo(x, y + r2); p.quadraticCurveTo(x, y, x + r2, y); };
    const s = new THREE.Shape(); rr(s, -w / 2, 0, w, h, r); const hole = new THREE.Path(); rr(hole, -w / 2 + t, t, w - 2 * t, h - 2 * t, r - t); s.holes.push(hole); return s;
  }
  function blobShape(rx, ry) { const s = new THREE.Shape(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, k = 1 + 0.12 * Math.sin(a * 3) + 0.06 * Math.cos(a * 5); const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; i ? s.lineTo(x, y) : s.moveTo(x, y); } return s; }
  const hammeredPot = (g, r, h) => { const p = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), metalPotM); p.rotation.x = Math.PI; p.scale.y = h / r; p.position.y = h * 0.82; p.castShadow = true; g.add(p); return h * 0.82; };
  // Indoor plants (each builds into a furniture group at the floor origin)
  const PLANTS = {
    blossom: (g) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), whitePotM); p.position.y = 0.4; p.scale.y = 0.95; p.castShadow = true; g.add(p);
      tube(g, [[0, 0.7, 0], [0.12, 1.2, 0.05], [-0.05, 1.65, 0], [0.18, 2.05, 0.1]], 0.06, M(0xa08562, { roughness: 0.9 }));
      tube(g, [[-0.05, 1.6, 0], [-0.4, 1.95, -0.05], [-0.5, 2.15, 0]], 0.03, M(0xa08562, { roughness: 0.9 }));
      for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = 0.25 + (i % 4) * 0.12; puff(g, pinkMs[i % 3], 0.05 + Math.cos(a) * rr, 2.0 + Math.sin(i * 1.3) * 0.25, Math.sin(a) * rr * 0.7, 0.28, 0.24, 0.26); }
    },
    maple: (g) => {
      const top = hammeredPot(g, 0.34, 0.5); puff(g, M(0x3a2a20), 0, top - 0.02, 0, 0.3, 0.03, 0.3);
      tube(g, [[0, top, 0], [0.15, 0.9, 0.05], [-0.1, 1.3, 0], [0.1, 1.75, 0.05]], 0.08, trunkM);
      tube(g, [[-0.1, 1.3, 0], [-0.55, 1.6, 0.1], [-0.85, 1.75, 0.05]], 0.04, trunkM); tube(g, [[0.1, 1.6, 0.05], [0.55, 1.85, -0.05], [0.85, 1.9, 0]], 0.04, trunkM);
      for (let i = 0; i < 16; i++) { const a = i * 2.4, rr = 0.2 + (i % 5) * 0.17; puff(g, redMs[i % 3], Math.cos(a) * rr, 1.85 + (i % 3) * 0.14 - rr * 0.15, Math.sin(a) * rr * 0.6, 0.32, 0.16, 0.3); }
    },
    bonsai: (g) => {
      box(g, 0.42, 0.75, 0.42, stonePotM, 0, 0, 0); box(g, 0.62, 0.05, 0.42, M(0xc9c1b4, { roughness: 0.9 }), 0, 0.75, 0);
      box(g, 0.5, 0.12, 0.3, M(0x6d5a4c, { roughness: 0.8 }), 0, 0.8, 0); puff(g, M(0x2f3a22), 0, 0.92, 0, 0.22, 0.02, 0.12);
      tube(g, [[0.05, 0.9, 0], [-0.08, 1.05, 0], [0.12, 1.2, 0.02], [-0.1, 1.35, 0], [0.05, 1.5, 0]], 0.035, M(0x4a3b30, { roughness: 0.9 }));
      for (const [x, y, s] of [[-0.2, 1.12, 0.17], [0.22, 1.25, 0.16], [-0.18, 1.38, 0.15], [0.05, 1.52, 0.17]]) puff(g, leafMats[2], x, y, 0, s, s * 0.35, s * 0.8);
    },
    weeping: (g) => {
      box(g, 0.46, 0.05, 0.46, woodM(0xffffff, 0.5), 0, 0.7, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.04, 0.7, 0.04, woodM(), a * 0.2, 0, b * 0.2);
      box(g, 0.46, 0.14, 0.34, M(0x4f5a4a, { roughness: 0.7 }), 0, 0.75, 0); puff(g, leafMats[2], 0, 0.9, 0, 0.2, 0.03, 0.14);
      tube(g, [[0, 0.88, 0], [0.08, 1.05, 0], [-0.06, 1.22, 0], [0.04, 1.4, 0]], 0.03, M(0x3e4a2e));
      for (let i = 0; i < 12; i++) { const a = i * 0.52; puff(g, leafMats[i % 2 + 1], Math.cos(a) * 0.3, 1.18, Math.sin(a) * 0.22, 0.09, 0.3, 0.09); }
      puff(g, leafMats[2], 0, 1.42, 0, 0.3, 0.12, 0.25);
    },
    palm: (g) => {
      const top = hammeredPot(g, 0.3, 0.5); tube(g, [[0, top, 0], [0.03, 1.0, 0], [-0.02, 1.5, 0], [0.04, 1.85, 0]], 0.035, M(0x8a7a5c, { roughness: 0.9 }));
      for (let i = 0; i < 10; i++) { const a = i * 0.63, l = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.8, 3), palmM); l.scale.set(1, 1, 0.15); l.position.set(Math.cos(a) * 0.32, 1.95, Math.sin(a) * 0.32); l.rotation.set(Math.sin(a) * 1.1, -a, -Math.cos(a) * 1.1); l.castShadow = true; g.add(l); }
    },
    bird: (g) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.62, 20), whitePotM); p.position.y = 0.31; p.castShadow = true; g.add(p);
      for (let i = 0; i < 7; i++) { const a = i * 0.9, h = 1.0 + (i % 3) * 0.3, lean = 0.12 + (i % 2) * 0.1, tx = Math.cos(a) * lean * h, tz = Math.sin(a) * lean * h;
        tube(g, [[0, 0.6, 0], [tx * 0.5, 0.6 + h * 0.5, tz * 0.5], [tx, 0.6 + h, tz]], 0.012, palmM);
        const lf = new THREE.Mesh(ico, palmM); lf.scale.set(0.1, 0.32, 0.02); lf.position.set(tx * 1.15, 0.6 + h + 0.25, tz * 1.15); lf.rotation.set(Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5); lf.castShadow = true; g.add(lf); }
    },
  };
  // ---------- furniture ----------
  const register = (item, house) => { item.userData.house = house.id; shoppables.push(item); item.traverse((o) => { if (o.isMesh) o.userData.root = item; }); };
  function place(g, keys, w, y, z, house) {
    keys.forEach((k, i) => { const it = buildItem(k); it.position.set(-w / 2 + (i + 0.5) * w / keys.length, y, z); g.add(it); register(it, house); });
  }
  const F = {
    rug: (g, f) => { const m = plane(g, f.w, f.d, M(f.color, { roughness: 1 }), 0, 0.008, 0); return { noCollide: true, m }; },
    plant: (g, f) => { (PLANTS[f.kind] || PLANTS.palm)(g); const tall = ['palm', 'maple', 'blossom'].includes(f.kind); flora.push({ model: tall ? 'potted_plant_01' : 'potted_plant_02', x: 0, z: 0, h: { palm: 1.9, maple: 1.7, blossom: 1.5, bird: 1.4, weeping: 1.2, bonsai: 0.8 }[f.kind] || 1.4, rot: f.x * 7 % 6.283, parent: g, objs: [...g.children] }); const wx = f.house.cx + f.x, wz = FRONT_Z + f.z, r = f.kind === 'maple' || f.kind === 'blossom' ? 0.5 : 0.35; colliders.push({ minX: wx - r, maxX: wx + r, minZ: wz - r, maxZ: wz + r }); return { noCollide: true }; },
    tvstand: (g, f) => {
      const w = f.w || 2; box(g, w, 0.55, 0.45, ebonyM, 0, 0, 0); box(g, w + 0.04, 0.03, 0.47, ebonyM, 0, 0.55, 0);
      for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, w - 0.08, 8), ebonyM); r.rotation.z = Math.PI / 2; r.position.set(0, 0.06 + i * 0.046, 0.225); g.add(r); }
      for (const x of [-w / 6, w / 6]) box(g, 0.006, 0.2, 0.006, 0x0c0c0d, x, 0.33, 0.226, { shadow: false });
      if (!(f.items || []).includes('tv')) { box(g, w * 0.82, 1.0, 0.06, M(0x0a0a0c, { roughness: 0.2, emissive: 0x1a2a44, emissiveIntensity: 0.6 }), 0, 0.68, -0.16); box(g, 0.3, 0.1, 0.2, 0x222222, 0, 0.58, -0.16); }
      return { surface: () => place(g, f.items, w, 0.58, 0.1, f.house) };
    },
    sofa: (g, f) => { const c = f.color, w = f.w || 2; box(g, w, 0.45, 0.9, c, 0, 0, 0); box(g, w, 0.5, 0.2, c, 0, 0.45, -0.35); box(g, 0.2, 0.25, 0.9, c, -w / 2 + 0.1, 0.45, 0); box(g, 0.2, 0.25, 0.9, c, w / 2 - 0.1, 0.45, 0); return { surface: () => place(g, f.items, w * 0.6, 0.45, -0.1, f.house) }; },
    table: (g, f) => { const { w, d, h } = f; box(g, w, 0.05, d, woodM(), 0, h - 0.05, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.05, h - 0.05, 0.05, woodM(0x9a8a80), a * (w / 2 - 0.06), 0, b * (d / 2 - 0.06)); return { surface: () => place(g, f.items, w * 0.9, h, 0, f.house) }; },
    dining: (g, f) => {
      const { w, d } = f, h = 0.76; box(g, w, 0.05, d, woodM(), 0, h - 0.05, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.06, h - 0.05, 0.06, woodM(0x9a8a80), a * (w / 2 - 0.08), 0, b * (d / 2 - 0.08));
      for (const [x, z, r] of [[-w / 4, d / 2 + 0.35, 0], [w / 4, d / 2 + 0.35, 0], [-w / 4, -d / 2 - 0.35, Math.PI], [w / 4, -d / 2 - 0.35, Math.PI]]) { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = r; g.add(c); box(c, 0.42, 0.04, 0.42, woodM(), 0, 0.45, 0); box(c, 0.42, 0.45, 0.04, woodM(), 0, 0.49, 0.19); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(c, 0.03, 0.45, 0.03, woodM(0x9a8a80), a * 0.18, 0, b * 0.18); }
      return { surface: () => place(g, f.items, w * 0.9, h, 0, f.house) };
    },
    // walnut bookcase with fluted pilasters
    shelf: (g, f) => {
      const w = f.w || 1.4, levels = [0.08, 0.62, 1.16]; box(g, w, 1.75, 0.04, walnutM, 0, 0, -0.18);
      for (const s of [-1, 1]) { box(g, 0.06, 1.75, 0.4, walnutM, s * (w / 2 - 0.03), 0, 0); for (let i = 0; i < 4; i++) cyl(g, 0.014, 0.014, 1.75, walnutM, s * (w / 2 - 0.012), 0, 0.2 - i * 0.03 - 0.005, 6); }
      for (const y of [...levels, 1.71]) box(g, w, 0.04, 0.4, walnutM, 0, y - 0.04, 0);
      return { surface: () => f.items.forEach((keys, i) => keys.length && place(g, keys, w - 0.16, levels[i], 0.02, f.house)) };
    },
    // walnut wall unit: closed cabinets below, LED-lit open shelves with dark marble backs above
    wallunit: (g, f) => {
      const w = f.w || 2.4, levels = [0.78, 1.3, 1.82], top = 2.34;
      box(g, w, 0.74, 0.45, walnutM, 0, 0, 0); for (let x = -w / 2 + w / 4; x < w / 2 - 0.01; x += w / 4) box(g, 0.006, 0.66, 0.005, 0x241912, x, 0.04, 0.226, { shadow: false });
      box(g, w, top - 0.74, 0.03, walnutM, 0, 0.74, -0.2, { shadow: false });
      for (const s of [-1, 1]) box(g, 0.06, top, 0.42, walnutM, s * (w / 2 - 0.03), 0, -0.01);
      box(g, 0.05, top - 0.74, 0.4, walnutM, 0, 0.74, -0.01);
      for (const y of [...levels, top]) { box(g, w, 0.04, 0.42, walnutM, 0, y - 0.04, -0.01); if (y > 0.8) box(g, w - 0.14, 0.012, 0.02, lampGlass, 0, y - 0.052, 0.16, { shadow: false, block: false }); }
      return { surface: () => f.items.forEach((keys, i) => keys.length && place(g, keys, w - 0.2, levels[i], 0.0, f.house)) };
    },
    // open staggered shelving: long slabs with alternating uprights
    staggered: (g, f) => {
      const w = f.w || 1.6, ys = [0.05, 0.6, 1.15, 1.7]; box(g, w, 1.75, 0.03, oakM, 0, 0, -0.195, { shadow: false });
      ys.forEach((y, i) => { box(g, w, 0.05, 0.36, oakM, 0, y, 0); if (i < ys.length - 1) for (const x of i % 2 ? [-w * 0.32, w * 0.32] : [-w * 0.12, w * 0.4]) box(g, 0.14, 0.5, 0.34, oakM, x, y + 0.05, 0); });
      return { surface: () => f.items.forEach((keys, i) => keys.length && place(g, keys, w * 0.5, ys[i] + 0.05, 0.02, f.house)) };
    },
    // café bistro set: round black top with gold rim and pedestal, two black chairs with gold frames
    bistro: (g, f) => {
      cyl(g, 0.36, 0.36, 0.03, blackM, 0, 0.72, 0); cyl(g, 0.375, 0.375, 0.02, brassM, 0, 0.715, 0, 32); cyl(g, 0.03, 0.03, 0.7, brassM, 0, 0.02, 0); cyl(g, 0.22, 0.24, 0.02, brassM, 0, 0, 0, 24);
      for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(s * 0.68, 0, 0); c.rotation.y = s * Math.PI / 2; g.add(c);
        cyl(c, 0.2, 0.2, 0.05, blackM, 0, 0.44, 0, 24); cyl(c, 0.21, 0.21, 0.015, brassM, 0, 0.43, 0, 24);
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(c, 0.025, 0.44, 0.025, brassM, a * 0.13, 0, b * 0.13);
        for (const a of [-1, 1]) box(c, 0.025, 0.42, 0.025, brassM, a * 0.15, 0.48, 0.17); box(c, 0.34, 0.14, 0.03, blackM, 0, 0.74, 0.17); box(c, 0.36, 0.02, 0.035, brassM, 0, 0.89, 0.17); }
      return { surface: () => f.items && place(g, f.items, 0.5, 0.75, 0, f.house) };
    },
    // café card rack: black back and tiers, brass posts and lips
    cardrack: (g, f) => {
      const w = f.w || 0.9, tiers = [0.55, 0.9, 1.25, 1.6];
      box(g, w, 0.06, 0.36, blackM, 0, 0, 0); box(g, w, 1.84, 0.02, blackM, 0, 0.06, -0.16, { shadow: false }); box(g, w, 0.05, 0.36, brassM, 0, 1.9, 0);
      for (const s of [-1, 1]) for (const z of [-0.15, 0.15]) box(g, 0.03, 1.9, 0.03, brassM, s * (w / 2 - 0.015), 0, z);
      for (const y of tiers) { box(g, w - 0.04, 0.02, 0.2, blackM, 0, y, 0.0); box(g, w - 0.04, 0.035, 0.012, brassM, 0, y, 0.1); }
      return { surface: () => f.items.forEach((keys, i) => keys.length && place(g, keys, w - 0.12, tiers[i] + 0.02, 0.0, f.house)) };
    },
    // store wall bay: walnut plinth, marble back, brass frame, LED-lit walnut shelves
    boutique: (g, f) => {
      const pm = f.paint && M(f.paint, { roughness: 0.5 }), bm = f.white ? shelfWhiteM : pm || walnutM, bm2 = f.white ? shelfWhiteM : pm || walnutDarkM, bb = f.white ? shelfWhiteM : pm ? brassM : brassM;
      const w = f.w || 4, levels = [0.16, 0.66, 1.16, 1.66], top = 2.3, bays = Math.max(1, Math.round(w / 1.25));
      box(g, w, 0.12, 0.44, bm2, 0, 0, 0); box(g, w, top, 0.03, bm, 0, 0, -0.21, { shadow: false }); for (const s of [-1, 1]) box(g, 0.04, top, 0.44, bm, s * (w / 2 + 0.02), 0, 0);
      for (let i = 0; i <= bays; i++) box(g, 0.035, top, 0.035, bb, -w / 2 + i * w / bays, 0, 0.2);
      for (const y of levels) { box(g, w, 0.035, 0.42, bm, 0, y - 0.035, -0.01); box(g, w, 0.012, 0.02, bb, 0, y - 0.035, 0.205, { shadow: false }); if (y > 0.5) box(g, w - 0.1, 0.01, 0.02, lampGlass, 0, y - 0.047, 0.15, { shadow: false, block: false }); }
      box(g, w + 0.06, 0.08, 0.46, bb, 0, top, 0); box(g, w - 0.1, 0.012, 0.02, lampGlass, 0, top - 0.012, 0.15, { shadow: false, block: false });
      return { surface: () => f.items.forEach((keys, i) => keys.length && place(g, keys, w - 0.3, levels[i], 0.0, f.house)) };
    },
    // wishlist plinth: small items sit on a white pedestal, large ones on a low platform
    wishspot: (g, f) => ({ surface: () => {
      if (!catalog[f.key]) return;
      const it = buildItem(f.key), b = new THREE.Box3().setFromObject(it), s = b.getSize(new THREE.Vector3()), big = s.y > 1.1 || Math.max(s.x, s.z) > 1.1;
      const ph = big ? 0.06 : 0.72, pw = big ? Math.max(s.x, s.z, 0.8) + 0.3 : 0.75;
      box(g, pw, ph, pw, shelfWhiteM, 0, 0, 0); it.position.set(-(b.min.x + b.max.x) / 2, ph - b.min.y, -(b.min.z + b.max.z) / 2); g.add(it); register(it, f.house);
    } }),
    roundtable: (g, f) => {
      const r = f.rad || 0.75, h = f.h || 0.78, wm = woodM(), add = (geo, y) => { const o = new THREE.Mesh(geo, wm); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      add(new THREE.CylinderGeometry(r, r, 0.05, 40), h - 0.025); add(new THREE.CylinderGeometry(0.09, 0.13, h - 0.1, 16), h / 2); add(new THREE.CylinderGeometry(0.42, 0.46, 0.05, 28), 0.025);
      return { surface: () => place(g, f.items, r * 1.4, h, 0, f.house) };
    },
    // freestanding white diamond-lattice display wall
    lattice: (g, f) => {
      const w = f.w || 2.8, h = f.h || 2.7, fm = M(0xfaf8f4, { roughness: 0.45 });
      const tex = canvasTex(128, (c, s) => { c.fillStyle = '#d3cfc6'; c.fillRect(0, 0, s, s); for (const [col, lw, off] of [['#b3ada2', 15, 3], ['#fbfaf7', 11, 0]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let k = -1; k <= 1; k++) { c.moveTo(k * s + off, off); c.lineTo(k * s + s + off, s + off); c.moveTo(k * s + s + off, off); c.lineTo(k * s + off, s + off); } c.stroke(); } }, [(w - 0.16) / 0.5, (h - 0.16) / 0.5]);
      box(g, w, h, 0.08, M(0xf2f0eb, { roughness: 0.6 }), 0, 0, 0);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.16, h - 0.16), M(0xffffff, { map: tex, roughness: 0.7 })); face.position.set(0, h / 2, 0.043); face.receiveShadow = true; g.add(face);
      for (const [bw, bh, x, y] of [[w, 0.09, 0, h - 0.09], [w, 0.12, 0, 0], [0.09, h, -w / 2 + 0.045, 0], [0.09, h, w / 2 - 0.045, 0]]) box(g, bw, bh, 0.12, fm, x, y, 0);
    },
    // sculpted wavy bookcase made of rounded loops
    wavy: (g, f) => {
      const w = f.w || 1.4, lw = w * 0.72, lh = 0.52, n = 3;
      box(g, w, 0.06 + n * (lh - 0.02), 0.02, tealWoodM, 0, 0, -0.2, { shadow: false });
      for (let i = 0; i < n; i++) {
        const ox = (i % 2 ? 1 : -1) * (w - lw) / 2, y = 0.04 + i * (lh - 0.02);
        const m = new THREE.Mesh(new THREE.ExtrudeGeometry(roundRing(lw, lh, 0.22, 0.05), { depth: 0.38, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), tealWoodM);
        m.position.set(ox, y, -0.19); m.castShadow = true; m.receiveShadow = true; g.add(m); blockers.push(m);
      }
      return { surface: () => f.items.forEach((keys, i) => { if (!keys.length) return; const s = new THREE.Group(); s.position.x = (i % 2 ? 1 : -1) * (w - lw) / 2; g.add(s); place(s, keys, lw - 0.3, 0.09 + i * (lh - 0.02), 0, f.house); }) };
    },
    // tree-trunk bookshelf with round wooden shelves on the branches
    treeshelf: (g, f) => {
      tube(g, [[0, 0, -0.05], [0.1, 0.5, -0.05], [-0.12, 1.0, -0.05], [0.05, 1.5, -0.05], [-0.05, 2.05, -0.05]], 0.09, trunkM);
      tube(g, [[0.05, 1.5, -0.05], [0.4, 1.85, -0.05], [0.6, 2.1, -0.05]], 0.035, trunkM); tube(g, [[-0.1, 1.05, -0.05], [-0.45, 1.4, -0.05], [-0.62, 1.75, -0.05]], 0.035, trunkM);
      for (const [x, z] of [[0.25, 0.15], [-0.25, 0.2], [0.18, -0.25]]) tube(g, [[0, 0.12, -0.05], [x, 0.03, z]], 0.06, trunkM);
      const discs = [[-0.32, 0.4], [0.32, 0.9], [-0.3, 1.4]];
      for (const [x, y] of discs) cyl(g, 0.3, 0.3, 0.05, walnutM, x, y - 0.05, 0, 24);
      return { surface: () => f.items.forEach((keys, i) => { if (!keys.length || !discs[i]) return; const s = new THREE.Group(); s.position.x = discs[i][0]; g.add(s); place(s, keys, 0.36, discs[i][1], 0, f.house); }) };
    },
    // live-edge walnut floating shelves
    floating: (g, f) => {
      const w = f.w || 1.8, ys = [0.95, 1.45];
      for (const y of ys) { box(g, w, 0.07, 0.3, liveEdgeM, 0, y - 0.07, 0); for (let i = 0; i < 6; i++) box(g, w / 6 + 0.02, 0.06, 0.03, i % 2 ? liveEdgeM : woodM(), -w / 2 + (i + 0.5) * w / 6, y - 0.065, 0.15 + ((i * 37) % 5) * 0.006, { shadow: false }); }
      return { noCollide: true, surface: () => f.items.forEach((keys, i) => keys.length && place(g, keys, w * 0.8, ys[i], 0, f.house)) };
    },
    // backlit stone wall art with a little tree on a black shelf
    artpanel: (g) => {
      box(g, 1.1, 2.0, 0.08, surf('graystone', 1, 1.8), 0, 0.45, 0);
      const blob = new THREE.Mesh(new THREE.ShapeGeometry(blobShape(0.36, 0.62)), M(0xd8c6a6, { emissive: 0xffc078, emissiveIntensity: 0.35, roughness: 0.9 })); blob.position.set(0.08, 1.45, 0.045); g.add(blob);
      const rim = new THREE.Mesh(new THREE.ShapeGeometry(blobShape(0.4, 0.67)), lampGlass); rim.position.set(0.08, 1.45, 0.042); g.add(rim);
      box(g, 0.56, 0.025, 0.12, blackM, 0.08, 1.12, 0.1, { block: false });
      cyl(g, 0.035, 0.035, 0.16, clearGlass, 0.0, 1.145, 0.1, 10, false);
      tube(g, [[0, 1.15, 0.1], [0.02, 1.45, 0.1], [-0.03, 1.75, 0.1]], 0.008, trunkM);
      for (let i = 0; i < 6; i++) puff(g, leafMats[2], Math.cos(i * 1.9) * 0.12, 1.55 + i * 0.05, 0.12, 0.09, 0.05, 0.04);
      puff(g, whitePotM, 0.22, 1.2, 0.1, 0.04, 0.07, 0.04);
      return { noCollide: true };
    },
    counter: (g, f) => {
      const w = f.w; box(g, w, 0.88, 0.6, walnutDarkM, 0, 0, 0); box(g, w + 0.04, 0.04, 0.64, marbleM, 0, 0.88, 0); box(g, w, 0.7, 0.35, walnutDarkM, 0, 1.55, -0.12); box(g, w - 0.02, 0.5, 0.02, darkMarbleM, 0, 0.921, -0.265, { shadow: false });
      if (f.stove !== undefined) { box(g, 0.7, 0.02, 0.5, 0x111111, f.stove, 0.922, 0); for (const a of [-0.17, 0.17]) for (const b of [-0.12, 0.12]) cyl(g, 0.08, 0.08, 0.01, 0x555555, f.stove + a, 0.94, b); }
      const n = f.items.length, slots = Array.from({ length: n + 1 }, (_, i) => -w / 2 + (i + 0.5) * w / (n + 1));
      if (f.stove !== undefined) { let bi = 0; slots.forEach((s, i) => { if (Math.abs(s - f.stove) < Math.abs(slots[bi] - f.stove)) bi = i; }); slots.splice(bi, 1); } else slots.pop();
      return { surface: () => f.items.forEach((k, i) => { const it = buildItem(k); it.position.set(slots[i], 0.92, 0.05); g.add(it); register(it, f.house); }) };
    },
    fridge: (g, f) => { const it = buildItem(f.key || 'smegfridge'); g.add(it); register(it, f.house); },
    // waterfall marble island with stools and a stick pendant above
    island: (g, f) => {
      const { w, d } = f; box(g, w - 0.04, 0.86, d - 0.04, walnutDarkM, 0, 0.02, 0); box(g, w + 0.1, 0.06, d + 0.1, marbleM, 0, 0.86, 0);
      for (const s of [-1, 1]) box(g, 0.06, 0.92, d + 0.1, marbleM, s * (w / 2 + 0.05), 0, 0);
      const n = Math.max(2, Math.round(w / 0.62));
      for (let i = 0; i < n; i++) {
        const sx = -w / 2 + (i + 0.5) * w / n, sz = d / 2 + 0.42;
        box(g, 0.42, 0.08, 0.38, creamM, sx, 0.64, sz, { block: false });
        for (const a of [-1, 1]) { box(g, 0.025, 0.64, 0.025, blackM, sx + a * 0.19, 0, sz - 0.17, { block: false }); box(g, 0.025, 0.64, 0.025, blackM, sx + a * 0.19, 0, sz + 0.17, { block: false }); box(g, 0.025, 0.025, 0.36, blackM, sx + a * 0.19, 0, sz, { block: false }); }
        box(g, 0.38, 0.02, 0.02, blackM, sx, 0.22, sz + 0.17, { block: false });
      }
      // pendant: black canopy bar with dangling glowing sticks
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, 0.05, 0.28), blackM); bar.position.set(0, H - 0.1, 0); g.add(bar);
      const rodGeo = new THREE.CylinderGeometry(0.012, 0.004, 1, 6), tipGeo = new THREE.SphereGeometry(0.022, 8, 6);
      for (let i = 0; i < 16; i++) {
        const x = -w * 0.4 + (i / 15) * w * 0.8, z = (i % 2 ? 0.07 : -0.07), len = 0.55 + ((i * 7) % 5) * 0.08;
        const r = new THREE.Mesh(rodGeo, blackM); r.scale.y = len; r.position.set(x, H - 0.12 - len / 2, z); g.add(r);
        const tip = new THREE.Mesh(tipGeo, lampGlass); tip.position.set(x, H - 0.12 - len, z); g.add(tip);
      }
      return { surface: () => place(g, f.items, w * 0.85, 0.92, 0, f.house) };
    },
    bed: (g, f) => { box(g, 1.7, 0.42, 2.1, woodM(), 0, 0, 0); box(g, 1.6, 0.16, 2.0, 0xffffff, 0, 0.42, 0); box(g, 1.7, 1.05, 0.1, woodM(), 0, 0, -1.02); for (const a of [-0.4, 0.4]) box(g, 0.6, 0.12, 0.35, 0xf5f5f5, a, 0.58, -0.72); box(g, 1.62, 0.05, 1.2, 0x6a7fb5, 0, 0.58, 0.35);
      return { surface: () => place(g, f.items, 1.2, 0.63, 0.25, f.house) }; },
    dresser: (g, f) => { box(g, 1.4, 0.9, 0.5, woodM(), 0, 0, 0); for (const y of [0.15, 0.45]) box(g, 1.3, 0.25, 0.01, woodM(), 0, y, 0.255, { shadow: false }); box(g, 0.9, 0.7, 0.03, M(0xdfe9f2, { metalness: 0.9, roughness: 0.05 }), 0, 1.15, -0.22);
      return { surface: () => place(g, f.items, 1.2, 0.9, 0.05, f.house) }; },
    desk: (g, f) => { const w = f.w || 1.6; box(g, w, 0.04, 0.7, woodM(), 0, 0.73, 0); for (const a of [-1, 1]) box(g, 0.05, 0.73, 0.65, 0x333333, a * (w / 2 - 0.05), 0, 0); box(g, 0.6, 0.36, 0.03, M(0x111111, { emissive: 0x335577, emissiveIntensity: 0.8 }), 0, 0.98, -0.25); box(g, 0.05, 0.22, 0.05, 0x333333, 0, 0.77, -0.25);
      return { surface: () => place(g, f.items, w * 0.9, 0.77, 0.12, f.house) }; },
    rack: (g, f) => { box(g, 1.4, 0.04, 0.04, 0x999999, 0, 1.6, 0); for (const a of [-0.68, 0.68]) box(g, 0.04, 1.6, 0.04, 0x999999, a, 0, 0); box(g, 1.4, 0.04, 0.5, 0x999999, 0, 0, 0);
      return { surface: () => { place(g, f.items, 0.9, 0.92, 0, f.house); if (f.floor) place(g, f.floor, 0.9, 0.04, 0.05, f.house); } }; },
    bench: (g, f) => { box(g, 1.2, 0.08, 0.4, 0x2b2b2b, 0, 0.37, 0); for (const a of [-0.5, 0.5]) box(g, 0.08, 0.37, 0.36, 0x555555, a, 0, 0); return { surface: () => place(g, f.items, 1.0, 0.45, 0, f.house) }; },
    item: (g, f) => { const it = buildItem(f.key); it.position.y = f.y || 0; g.add(it); register(it, f.house); return { noCollide: !f.collide }; },
  };

  const runs = (x0, x1, holes) => { let segs = [[x0, x1]]; for (const [a, b] of holes) segs = segs.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([u, v]) => v - u > 0.3))); return segs; };
  const capM = M(0xb8b3a9, { roughness: 0.9 });
  const stoneWall = (x0, x1, z, h = 0.6, pal = null) => { const w = x1 - x0, cx = (x0 + x1) / 2; box(scene, w, h, 0.4, pal ? pal.face(w, h) : S('fieldstone', w, h), cx, 0, z, { collide: true }); box(scene, w + 0.04, 0.06, 0.48, pal ? pal.cap : capM, cx, h, z, { block: false }); };
  const hedgeRow = (x0, x1, z, h = 0.75, d = 0.5) => { for (let x = x0 + 0.5; x <= x1 - 0.4; x += 1.4) plant3d('p:envbush_lo', x, z, h * 1.3); colliders.push({ minX: x0, maxX: x1, minZ: z - d / 2, maxZ: z + d / 2 }); };
  // ---------- enterable houses ----------
  const plantAt = (kind, x, z) => { if (kind === 'shrub') shrub(x, z, 0.42, 1); else if (kind === 'grass') grass(x, z); else if (kind === 'box') shrub(x, z, 0.32, 0); else flowerBush(x, z, kind, 0.45); };
  // ---------- entrance: stone pillars, lanterns, iron gate and arch ----------
  const ironM = M(0x121214, { roughness: 0.4, metalness: 0.7 });
  function entryGate(ex, half, pal = {}, house = null) {
    const gate = new THREE.Group(); scene.add(gate);
    const z = -2.3, F = (ww, hh) => pal.face ? pal.face(ww, hh) : capM, capT = pal.cap || capM;
    for (const s of [-1, 1]) {
      const px = ex + s * (half + 0.3);
      box(scene, 0.62, 1.9, 0.62, F(0.62, 1.9), px, 0, z, { collide: true }); box(scene, 0.74, 0.1, 0.74, capT, px, 1.9, z); box(scene, 0.5, 0.16, 0.5, capT, px, 2.0, z);
      box(scene, 0.16, 0.26, 0.14, ironM, px, 1.28, z + 0.37); box(scene, 0.11, 0.18, 0.1, lampGlass, px, 1.32, z + 0.38, { shadow: false }); glow(px, 1.42, z + 0.42, 0.9);
      const leaf = new THREE.Group(); leaf.position.set(ex + s * half, 0, z); leaf.rotation.y = -s * 1.35; gate.add(leaf);
      const lw = half - 0.02;
      for (let i = 0; i <= 8; i++) { const lx = -s * (0.03 + i * (lw - 0.06) / 8), hh = 1.35 + Math.sin(i / 8 * Math.PI / 2) * 0.35; cyl(leaf, 0.012, 0.012, hh, ironM, lx, 0.05, 0); const sp = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 6), ironM); sp.position.set(lx, 0.09 + hh, 0); leaf.add(sp); }
      for (const yy of [0.12, 0.5, 1.2]) box(leaf, lw, 0.035, 0.03, ironM, -s * lw / 2, yy, 0, { block: false });
      for (let i = 0; i < 4; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(lw / 9, 0.008, 6, 18), ironM); ring.position.set(-s * (lw * (i + 0.5) / 4), 0.85, 0); leaf.add(ring); }
      addCollider(leaf);
    }
    if (house) { // the gate itself is shoppable
      const gm = ironM.clone(); gate.traverse((o) => { if (o.isMesh) { o.material = gm; o.userData.e0 = { c: gm.emissive.getHex(), i: gm.emissiveIntensity }; } });
      gate.userData = { key: 'irongate', product: catalog.irongate }; register(gate, house);
    }
    const arch = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = Math.PI * t; arch.push([ex - Math.cos(a) * (half + 0.3), 2.1 + Math.sin(a) * 0.55, z]); }
    tube(scene, arch, 0.025, ironM);
  }
  // pull plain furniture finishes toward the room's accent color; products, plants, lights, metal and glass keep their own look
  const themeCache = new Map(), hsl = {};
  const themeTint = (root, hex, k = 0.45) => {
    const target = new THREE.Color(hex);
    root.traverse((o) => {
      if (!o.isMesh || o.userData.root || Array.isArray(o.material)) return;
      const m = o.material; if (!m.color || m.map || m.transparent || m.metalness > 0.3 || (m.emissive && m.emissive.getHex() > 0x202020)) return;
      m.color.getHSL(hsl); if (hsl.h > 0.17 && hsl.h < 0.47 && hsl.s > 0.18) return;
      const key = m.uuid + hex; if (!themeCache.has(key)) { const c = m.clone(); c.color.lerp(target, k); themeCache.set(key, c); }
      o.material = themeCache.get(key);
    });
  };
  const trimM = M(0xf6f3ec, { roughness: 0.45 });
  for (const h of houses) {
    const g = new THREE.Group(); g.position.set(h.cx, 0, FRONT_Z); scene.add(g);
    const { w, d } = h, interior = new THREE.MeshStandardMaterial({ map: textures.limewash(), roughness: 0.95 }), kind = h.siding;
    const W = (x, z) => [h.cx + x, FRONT_Z + z];
    const ext = h.exterior || {}, pal = { face: (ww, hh) => S(ext.wall || 'fieldstone', ww, hh), cap: M(ext.cap ?? 0xb8b3a9, { roughness: 0.6 }) };
    if (h.interiorWall) interior.color.setHex(h.interiorWall);
    const [iu, isx, isy] = Array.isArray(h.interiorTex) ? h.interiorTex : [h.interiorTex, 2.4, 1.53], IW = (l, hh, y0 = 0, a0 = 0) => h.interiorPanel ? panel(h.interiorPanel, l, hh, y0, a0) : iu ? imgMat(iu, Math.max(l, 0.2) / isx, hh / isy, 0.9) : interior;
    for (const r of h.rooms) plane(g, r.x1 - r.x0, r.z1 - r.z0, floorMaterial(r.floor, r.x1 - r.x0, r.z1 - r.z0), (r.x0 + r.x1) / 2, 0.01, (r.z0 + r.z1) / 2);
    // interior feature walls: navy wainscoting, picture-frame moulding, dark wood slats, stone fireplace
    for (const a of h.accents || []) {
      const alongX = a.z !== undefined, e0 = alongX ? a.x0 : a.z0, e1 = alongX ? a.x1 : a.z1, len = e1 - e0, mid = (e0 + e1) / 2, base = alongX ? a.z : a.x;
      const at = (hh, y0, th, m, off = 0, l = len, opts = {}) => { const o = base + a.f * (0.12 + off + th / 2); return alongX ? box(g, l, hh, th, m, mid, y0, o, { shadow: false, ...opts }) : box(g, th, hh, l, m, o, y0, mid, { shadow: false, ...opts }); };
      const wp = (along, off) => alongX ? W(along, base + a.f * off) : W(base + a.f * off, along);
      if (a.s === 'navy') { at(1.15, 0, 0.03, surf('wainscot', len / 0.6, 1)); at(0.06, 1.13, 0.06, navyM); at(0.13, 0, 0.05, navyM); }
      else if (a.s === 'moulding') at(H - 0.02, 0, 0.02, surf('moulding', len / 1.2, 1));
      else if (a.s === 'slat') { at(H - 0.02, 0, 0.03, surf('slat', len / 0.8, 1)); for (const e of [e0 + 0.35, e1 - 0.35]) { const [x, z] = wp(e, 0.2); glow(x, 2.35, z, 0.6); } }
      else if (/^stone\d$/.test(a.s)) at(H - 0.02, 0, 0.03, imgMat(`textures/${a.s}.jpg`, len / 1.4, H / (1.4 * 717 / 1024), 0.9));
      else if (a.s === 'stone') {
        const fw = a.w ?? 2.4; at(H - 0.02, 0, 0.35, surf('graystone', 1, 1), 0, fw, { collide: true });
        at(0.62, 0.3, 0.02, fireboxM, 0.35, 1.3); at(0.2, 0.32, 0.03, flameM, 0.35, 1.0); at(0.08, 1.15, 0.14, woodM(), 0.35, fw + 0.3);
        const [x, z] = wp(mid, 0.6); glow(x, 0.5, z, 1.3);
      }
    }
    // exterior walls with door/window openings
    const doorW = h.door.double ? 1.8 : 1.1;
    const ops = { front: [{ a0: h.doorX - doorW / 2, a1: h.doorX + doorW / 2, y0: 0, y1: 2.3, door: true }], back: [], left: [], right: [] };
    if (h.backDoor != null) ops.back.push({ a0: h.backDoor - 0.55, a1: h.backDoor + 0.55, y0: 0, y1: 2.3, door: true });
    for (const [side, at, ww, wk = 'std'] of h.windows) { const [y0, y1] = wk === 'tall' ? [0.06, 2.45] : wk === 'wide' ? [0.55, 2.4] : [0.9, 2.2]; ops[side].push({ a0: at - ww / 2, a1: at + ww / 2, y0, y1 }); }
    const sides = { front: [true, 0, -w / 2, w / 2, 1], back: [true, -d, -w / 2, w / 2, -1], left: [false, -w / 2, -d, 0, -1], right: [false, w / 2, -d, 0, 1] };
    for (const [side, [horiz, c, A0, A1, out]] of Object.entries(sides)) {
      const piece = (a, b, y0, y1, collide) => {
        if (b - a < 0.001 || y1 - y0 < 0.001) return;
        let ea = a, eb = b; if (horiz) { if (a <= A0 + 1e-6) ea -= T / 2; if (b >= A1 - 1e-6) eb += T / 2; }
        const len = eb - ea, mid = (ea + eb) / 2, hh = y1 - y0, lmid = (a + b) / 2, li = -out * (T / 2 + 0.011);
        if (horiz) { box(g, len, hh, T, S(kind, len, hh), mid, y0, c, { collide }); box(g, b - a, hh, 0.02, IW(b - a, hh, y0, a), lmid, y0, c + li, { shadow: false }); }
        else { box(g, T, hh, len, S(kind, len, hh), c, y0, mid, { collide }); box(g, 0.02, hh, b - a, IW(b - a, hh, y0, a), c + li, y0, lmid, { shadow: false }); }
      };
      let cur = A0;
      for (const o of ops[side].sort((p, q) => p.a0 - q.a0)) {
        piece(cur, o.a0, 0, H, true); piece(o.a0, o.a1, 0, o.y0, true); piece(o.a0, o.a1, o.y1, H, false); cur = o.a1;
        if (!o.door) {
          glazing(g, horiz, c, c, o.a0, o.a1, o.y0, o.y1, out);
          const [x0, z0] = horiz ? W(o.a0, c - T / 2) : W(c - T / 2, o.a0), [x1, z1] = horiz ? W(o.a1, c + T / 2) : W(c + T / 2, o.a1);
          colliders.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1 });
        }
      }
      piece(cur, A1, 0, H, true);
    }
    for (const [x1, z1, x2, z2, gaps] of h.walls) {
      const horiz = z1 === z2; let cur = horiz ? Math.min(x1, x2) : Math.min(z1, z2); const end = horiz ? Math.max(x1, x2) : Math.max(z1, z2);
      const piece = (a, b, y0, collide) => { const len = b - a, mid = (a + b) / 2; if (len <= 0) return; if (horiz) box(g, len, H - y0, 0.14, IW(len, H - y0, y0, a), mid, y0, z1, { collide }); else box(g, 0.14, H - y0, len, IW(len, H - y0, y0, a), x1, y0, mid, { collide }); };
      const trim = (l, hh, th, along, y0, off) => { const o = { shadow: false, block: false }; if (horiz) box(g, l, hh, th, trimM, along, y0, z1 + off, o); else box(g, th, hh, l, trimM, x1 + off, y0, along, o); };
      const casing = (a, b) => { const mid = (a + b) / 2, w = b - a; for (const s of [-1, 1]) { const f = s * 0.085; trim(0.09, 2.15, 0.03, a - 0.045, 0, f); trim(0.09, 2.15, 0.03, b + 0.045, 0, f); trim(w + 0.18, 0.12, 0.03, mid, 2.15, f); trim(w + 0.26, 0.04, 0.05, mid, 2.27, s * 0.095); trim(w + 0.32, 0.03, 0.07, mid, 2.31, s * 0.105); } };
      for (const [a, b] of gaps.slice().sort((p, q) => p[0] - q[0])) { piece(cur, a, 0, true); piece(a, b, 2.15, false); casing(a, b); cur = b; }
      piece(cur, end, 0, true);
    }
    // shoppable baseboards and crown molding around every room, broken at doorways
    const extSide = (r, e) => e === 'z1' && r.z1 === 0 ? 'front' : e === 'z0' && r.z0 === -d ? 'back' : e === 'x0' && r.x0 === -w / 2 ? 'left' : e === 'x1' && r.x1 === w / 2 ? 'right' : null;
    const trim = (key, a0, a1, line, horiz, n, inset) => {
      const len = a1 - a0; if (len < 0.05) return;
      const it = new THREE.Group(), m = new THREE.Mesh(moldingGeometry(key === 'crown' ? 'crown' : 'base', len), trimMaterial());
      const th = Math.atan2(-(horiz ? n : 0), horiz ? 0 : n), zx = Math.sin(th), zz = Math.cos(th), along = horiz ? zx : zz;
      const start = along > 0 ? a0 : a1, off = line + n * inset;
      m.rotation.y = th; m.position.set(horiz ? start : off, key === 'crown' ? H : 0.005, horiz ? off : start); m.castShadow = key !== 'crown';
      m.userData.e0 = { c: 0, i: 1 }; it.add(m); it.userData = { key, product: catalog[key] }; g.add(it); register(it, h);
    };
    for (const r of h.rooms) for (const [e, line, horiz, n, a0, a1] of [['z0', r.z0, true, 1, r.x0, r.x1], ['z1', r.z1, true, -1, r.x0, r.x1], ['x0', r.x0, false, 1, r.z0, r.z1], ['x1', r.x1, false, -1, r.z0, r.z1]]) {
      const side = extSide(r, e), inset = side ? T / 2 + 0.012 : 0.072;
      if (!side && !h.walls.some(([x1, z1, x2, z2]) => horiz ? z1 === z2 && z1 === line && Math.min(x1, x2) <= a0 + 1e-6 && Math.max(x1, x2) >= a1 - 1e-6 : x1 === x2 && x1 === line && Math.min(z1, z2) <= a0 + 1e-6 && Math.max(z1, z2) >= a1 - 1e-6)) continue;
      const gaps = side ? ops[side].filter((o) => o.y0 < 0.15).map((o) => [o.a0, o.a1]) : h.walls.filter(([x1, z1, x2, z2]) => horiz ? z1 === z2 && z1 === line : x1 === x2 && x1 === line).flatMap((wl) => wl[4]);
      const runs = []; let cur = a0;
      for (const [g0, g1] of gaps.slice().sort((p, q) => p[0] - q[0])) { if (g1 <= a0 || g0 >= a1) continue; runs.push([cur, Math.max(cur, g0)]); cur = Math.max(cur, g1); }
      runs.push([cur, a1]);
      for (const [s0, s1] of runs) trim('baseboard', s0, s1, line, horiz, n, inset);
      trim('crown', a0, a1, line, horiz, n, inset);
    }
    // front door: wood, solid black, or black-framed glass; single or double
    const pivots = [];
    const leaf = (hingeX, dir, lw) => {
      const p = new THREE.Group(); p.position.set(hingeX, 0, -0.02); g.add(p); pivots.push({ p, dir });
      const cx = dir * lw / 2;
      if (h.door.style === 'glass') {
        box(p, lw, 0.08, 0.06, blackM, cx, 0, 0); box(p, lw, 0.08, 0.06, blackM, cx, 2.18, 0); box(p, 0.08, 2.26, 0.06, blackM, cx - dir * (lw / 2 - 0.04), 0, 0); box(p, 0.08, 2.26, 0.06, blackM, cx + dir * (lw / 2 - 0.04), 0, 0);
        box(p, lw - 0.16, 2.1, 0.02, clearGlass, cx, 0.08, 0, { shadow: false });
        box(p, 0.03, 0.7, 0.05, M(0xb8b8b8, { metalness: 0.9, roughness: 0.2 }), cx + dir * (lw / 2 - 0.16), 0.8, 0.06);
      } else {
        box(p, lw, 2.26, 0.06, h.door.style === 'wood' ? S('cedar', lw, 2.26) : blackM, cx, 0, 0);
        box(p, 0.03, 0.9, 0.05, blackM, cx + dir * (lw / 2 - 0.14), 0.7, 0.06);
      }
    };
    if (h.door.double) { leaf(h.doorX - doorW / 2, 1, doorW / 2 - 0.01); leaf(h.doorX + doorW / 2, -1, doorW / 2 - 0.01); } else leaf(h.doorX - doorW / 2, 1, doorW - 0.02);
    for (const s of [-1, 1]) box(g, 0.08, 2.34, T + 0.08, blackM, h.doorX + s * (doorW / 2 + 0.02), 0, 0); box(g, doorW + 0.2, 0.08, T + 0.08, blackM, h.doorX, 2.3, 0);
    // facade details
    const eave = [];
    for (const f of h.facade || []) {
      if (f.t === 'panel') { const y0 = f.y0 ?? 0, y1 = f.y1 ?? H; box(g, f.a1 - f.a0, y1 - y0, 0.05, S(f.mat, f.a1 - f.a0, y1 - y0), (f.a0 + f.a1) / 2, y0, T / 2 + 0.026); }
      else if (f.t === 'post') box(g, f.w, f.h, f.d, S(f.mat, f.w, f.h), f.x, 0, f.z, { collide: true });
      else if (f.t === 'beam') box(g, f.x1 - f.x0, f.h ?? 0.3, f.d ?? 0.35, S(f.mat, f.x1 - f.x0, 0.3), (f.x0 + f.x1) / 2, f.y, f.z);
      else if (f.t === 'canopy') { box(g, f.x1 - f.x0, 0.16, f.z1 + 0.1, blackM, (f.x0 + f.x1) / 2, f.y, f.z1 / 2 - 0.05); for (let x = f.x0 + 0.6; x < f.x1 - 0.3; x += 1.3) { const [wx, wz] = W(x, f.z1 * 0.55); glow(wx, f.y - 0.05, wz, 0.45); pool(wx, wz, 0.9); } }
      else if (f.t === 'sconce') { const [wx, wz] = W(f.x, T / 2 + 0.02); sconce(wx, f.y, wz, 0); }
    }
    // porch step
    box(g, doorW + 1.8, 0.14, 1.3, S('stone', doorW + 1.8, 1.3), h.doorX, 0, 0.75, { shadow: false, block: false });
    // ceiling + roof
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(0xffffff, { roughness: 1 })); ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0, H - 0.01, -d / 2); g.add(ceiling);
    const roofGroup = roof(g, h.roof, w, d, kind, eave);
    for (const [x, y, z] of eave) { const [wx, wz] = W(x, z); glow(wx, y, wz, 0.4); const [lx, lz] = W(x, T / 2 + 0.03); wash(lx, H - 1.0, lz, 0, 0.9, 2.0); }

    // ---------- front yard ----------
    const y = h.yard, [dwx] = W(h.doorX, 0), walkW = y.walkW ?? 1.4;
    const stepHalf = doorW / 2 + 0.95;
    bed(h.cx - w / 2 + 0.15, dwx - stepHalf, FRONT_Z + 0.15, FRONT_Z + 1.45); bed(dwx + stepHalf, h.cx + w / 2 - 0.15, FRONT_Z + 0.15, FRONT_Z + 1.45);
    let pi = 0; for (let x = -w / 2 + 0.7; x < w / 2 - 0.4; x += 1.05) { if (Math.abs(x - h.doorX) < stepHalf + 0.2) continue; if ((y.cypress || []).some((c) => Math.abs(c - x) < 0.6)) continue; const [wx, wz] = W(x, 0.8); plantAt(y.plants[pi++ % y.plants.length], wx, wz); }
    for (const c of y.cypress || []) { const [wx, wz] = W(c, 0.8); cypress(wx, wz, 3.4); }
    if (y.planters) for (const s of [-1, 1]) { const [wx, wz] = W(h.doorX + s * (doorW / 2 + 0.45), 0.45); planter(wx, wz); }
    if (y.tree) { const [wx, wz] = W(y.tree[0], y.tree[1]); bed(wx - 1.3, wx + 1.3, wz - 1.1, wz + 1.1); orchard(wx, wz); for (let i = 0; i < 5; i++) { const a = i * 1.26; plantAt(i % 2 ? 'box' : (y.accent || 'white'), wx + Math.cos(a) * 0.95, wz + Math.sin(a) * 0.75); } }
    if (y.walk === 'curved') {
      const P0 = new THREE.Vector2(dwx + 2.4, -2), P1 = new THREE.Vector2(dwx + 2.4, -5.2), P2 = new THREE.Vector2(dwx, FRONT_Z + 1.4);
      const curve = new THREE.QuadraticBezierCurve(P0, P1, P2), N = 22, pts = curve.getPoints(N);
      for (let i = 0; i < N; i++) {
        const a = pts[i], b = pts[i + 1], len = a.distanceTo(b) + 0.06, rot = Math.atan2(b.x - a.x, b.y - a.y), mx = (a.x + b.x) / 2, mz = (a.y + b.y) / 2;
        const seg = box(scene, 1.5, 0.04, len, S('pavers', 1.5, len), mx, 0, mz, { shadow: false, block: false }); seg.rotation.y = rot;
        for (const s of [-1, 1]) { const e = box(scene, 0.14, 0.05, len, M(0x6f6f72), mx + Math.cos(rot) * s * 0.8, 0, mz - Math.sin(rot) * s * 0.8, { shadow: false, block: false }); e.rotation.y = rot; }
      }
      [0.12, 0.32, 0.52, 0.72, 0.9].forEach((t, i) => { const p = curve.getPoint(t), tg = curve.getTangent(t), s = i % 2 ? 1 : -1; lantern(p.x + tg.y * s * 1.05, p.y - tg.x * s * 1.05); });
      for (const t of [0.25, 0.6]) { const p = curve.getPoint(t); flowerBush(p.x - 1.9, p.y, 'white', 0.55); flowerBush(p.x + 1.9, p.y + 0.4, 'white', 0.5); shrub(p.x - 2.7, p.y - 0.6, 0.5, 1); }
      if (y.stoneWall) { const sw = box(scene, 0.4, 0.6, 3.6, pal.face(3.6, 0.6), dwx - 2.2, 0, FRONT_Z + 3.5); sw.rotation.y = 0.18; addCollider(sw); bed(dwx - 4.2, dwx - 2.4, FRONT_Z + 2.2, FRONT_Z + 5.2); for (let z = 2.6; z < 5; z += 0.9) flowerBush(dwx - 3.1, FRONT_Z + z, 'white', 0.45); }
    } else {
      const len = -FRONT_Z - 1.4, cz = FRONT_Z + 1.4 + len / 2;
      if (y.walk === 'gravel') { box(scene, walkW, 0.04, len, conc(walkW, len), dwx, 0, cz, { shadow: false, block: false }); for (const s of [-1, 1]) box(scene, 0.32, 0.03, len, S('gravel', 0.32, len), dwx + s * (walkW / 2 + 0.16), 0, cz, { shadow: false, block: false }); }
      else box(scene, walkW, 0.04, len, S('pavers', walkW, len), dwx, 0, cz, { shadow: false, block: false });
      if (y.flowerBeds) for (const s of [1, -1]) { const bx = dwx + s * (walkW / 2 + 0.85); bed(bx - 0.45, bx + 0.45, FRONT_Z + 1.8, FRONT_Z + 4.8); ['red', 'yellow', 'pink', 'purple', 'red', 'yellow'].forEach((c, i) => flowerBush(bx + (i % 2 ? 0.12 : -0.12), FRONT_Z + 2.1 + i * 0.5, c, 0.32));
        const fb = new THREE.Group(), hit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 3.0), new THREE.MeshStandardMaterial({ visible: false })); // flowers are instanced, so tap an invisible box over the bed
        hit.position.y = 0.28; hit.userData.e0 = { c: 0, i: 1 }; fb.add(hit); fb.position.set(bx, 0, FRONT_Z + 3.3); fb.userData = { key: 'flowers', product: catalog.flowers }; scene.add(fb); register(fb, h); }
      for (let z = FRONT_Z + 2.2, i = 0; z < -2.9; z += 2.1, i++) {
        const off = walkW / 2 + (y.flowerBeds ? 0.2 : 0.45);
        if (y.lights === 'lanterns') { const lx = dwx + (i % 2 ? off : -off), fb = new THREE.Group(), hit = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.34), new THREE.MeshStandardMaterial({ visible: false })); lantern(lx, z); hit.position.y = 0.25; hit.userData.e0 = { c: 0, i: 1 }; fb.add(hit); fb.position.set(lx, 0, z); fb.userData = { key: 'lantern', product: catalog.lantern }; scene.add(fb); register(fb, h); } else { bollard(dwx - off, z); bollard(dwx + off, z); }
      }
    }
    // driveway + mailbox + sign
    box(scene, 3, 0.03, -FRONT_Z + 2, conc(3, 10), h.cx + w / 2 + 2.2, 0, FRONT_Z / 2 + 1, { shadow: false, block: false });
    if (h.car) carSpots.push({ kind: h.car, x: h.cx + w / 2 + 2.2, z: -3.4, rot: 0, color: h.carColor });
    for (let z = FRONT_Z + 0.5; z < -2.5; z += 2.4) bollard(h.cx + w / 2 + 0.55, z);
    const mbx = dwx + (y.walk === 'curved' ? 4.0 : 1.6);
    mailbox(h.mailbox || 'classic', mbx, -3.0, h.num || '');
    const bnx = h.cx + w / 2 + 4.2; trashBin(bnx, -2.75); trashBin(bnx + 0.68, -2.75, 0.15);
    const sign = label(h.name, h.blurb); sign.position.set(dwx, H + 1.1, 0.4); scene.add(sign);
    const sgx = dwx - 2.7, sgz = -3.0;
    for (const sx of [-0.78, 0.78]) box(scene, 0.15, 1.3, 0.15, S('cedar', 0.15, 1.3), sgx + sx, 0, sgz, { collide: true });
    box(scene, 1.95, 0.64, 0.08, S('cedar', 1.95, 0.64), sgx, 0.64, sgz);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.5), new THREE.MeshStandardMaterial({ map: signTex(h.name, h.signSub), roughness: 0.45, metalness: 0.35 }));
    plate.position.set(sgx, 0.96, sgz + 0.045); scene.add(plate); pool(sgx, sgz + 0.5, 0.9);
    { const ex = y.walk === 'curved' ? dwx + 2.4 : dwx, half = (y.walk === 'curved' ? 0.9 : walkW / 2) + 0.25, x0 = h.cx - w / 2 - 1.2, x1 = h.cx + w / 2 + 0.3;
      for (const [a, b] of runs(x0, x1, [[ex - half, ex + half]])) stoneWall(a, b, -2.3, 0.6, pal);
      for (const [a, b] of runs(x0, x1, [[ex - half - 0.5, ex + half + 0.5], [sgx - 1.15, sgx + 1.15], [mbx - 0.6, mbx + 0.6]])) hedgeRow(a, b, -3.0);
      entryGate(ex, half, pal, h); }
    // furniture + items
    const inner = new THREE.Group(), roomGroups = h.rooms.map(() => inner.add(new THREE.Group()).children.at(-1)); g.add(inner);
    for (const f of h.furniture) {
      const room = h.rooms.find((r) => f.x >= r.x0 && f.x <= r.x1 && f.z >= r.z0 && f.z <= r.z1);
      const fg = new THREE.Group(); fg.position.set(f.x, 0, f.z); fg.rotation.y = THREE.MathUtils.degToRad(f.r || 0); (f.z > 0 ? g : room ? roomGroups[h.rooms.indexOf(room)] : inner).add(fg);
      setDefer({ house: h.id, inside: f.z <= 0 });
      const res = F[f.t](fg, { ...f, house: h }) || {};
      setDefer({ inside: false });
      if (!res.noCollide) addCollider(fg);
      if (room?.theme) themeTint(fg, room.theme);
      if (res.surface) res.surface();
    }
    runtime.push({ data: h, pivots, inner, roomGroups, door: { x: dwx, z: FRONT_Z }, roofGroup, ceiling, sign, open: 0,
      bounds: { x0: h.cx - w / 2, x1: h.cx + w / 2, z0: FRONT_Z - d, z1: FRONT_Z },
      rooms: h.rooms.map((r) => ({ name: r.name, x0: h.cx + r.x0, x1: h.cx + r.x1, z0: FRONT_Z + r.z0, z1: FRONT_Z + r.z1 })) });
  }

  // ---------- golf resort behind the houses: rolling hills, fairways, greens, flags, bunkers, cart path, moving carts ----------
  function golfCourse() {
    const Z0 = -37, D = 240, GW = SL, cz = Z0 - D / 2;
    const hgt = (x, z) => { if (z >= Z0) return 0; const t = Math.min(1, (Z0 - z) / 16), r = t * t * (3 - 2 * t); return r * (4.6 + 2.6 * Math.sin(x * 0.031 + 1) * Math.cos(z * 0.027) + 1.5 * Math.sin(x * 0.013 - z * 0.019 + 2) + 0.5 * Math.cos(x * 0.05 + z * 0.04)); };
    const holes = [
      [[-200, -58], [-150, -82], [-110, -70]], [[-90, -60], [-40, -78], [0, -64]], [[22, -58], [70, -82], [120, -66]],
      [[150, -72], [200, -110], [208, -160]], [[172, -186], [95, -150], [32, -172]], [[0, -205], [-80, -172], [-150, -192]],
    ];
    const cartLoop = [[-215, -46], [-105, -49], [5, -47], [125, -49], [228, -82], [230, -172], [110, -198], [-40, -214], [-195, -208], [-232, -125]];
    const PX = 4, cv = document.createElement('canvas'); cv.width = GW * PX / 2; cv.height = D * PX / 2; const g = cv.getContext('2d'), k = PX / 2;
    const cx = (x) => (x + GW / 2) * k, cy = (z) => (z - (Z0 - D)) * k;
    const rough = g.createLinearGradient(0, 0, 0, cv.height); rough.addColorStop(0, '#3b6f2a'); rough.addColorStop(1, '#447a2e'); g.fillStyle = rough; g.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,200' : '0,30,0'},${0.05 + rnd() * 0.06})`; g.fillRect(rnd() * cv.width, rnd() * cv.height, 2, 2); }
    const fw = document.createElement('canvas'); fw.width = cv.width; fw.height = cv.height; const f = fw.getContext('2d');
    f.lineCap = f.lineJoin = 'round'; f.strokeStyle = '#62ad3e';
    for (const [t, m, gr] of holes) { f.lineWidth = 30 * k; f.beginPath(); f.moveTo(cx(t[0]), cy(t[1])); f.quadraticCurveTo(cx(m[0]), cy(m[1]), cx(gr[0]), cy(gr[1])); f.stroke(); }
    f.globalCompositeOperation = 'source-atop'; for (let i = -cv.height; i < cv.width; i += 8 * k) { f.fillStyle = (i / (8 * k)) % 2 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.06)'; f.beginPath(); f.moveTo(i, 0); f.lineTo(i + 4 * k, 0); f.lineTo(i + 4 * k + cv.height, cv.height); f.lineTo(i + cv.height, cv.height); f.fill(); }
    g.drawImage(fw, 0, 0);
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#c9c3b6'; g.lineWidth = 2.6 * k; g.beginPath();
    const path = new THREE.CatmullRomCurve3(cartLoop.map(([x, z]) => new THREE.Vector3(x, 0, z)), true); path.getSpacedPoints(400).forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, cx(p.x), cy(p.z))); g.closePath(); g.stroke();
    const sand = (x, z, rx, rz, a) => { g.save(); g.translate(cx(x), cy(z)); g.rotate(a); g.fillStyle = '#e6d6a6'; g.strokeStyle = '#cdb985'; g.lineWidth = 0.6 * k; g.beginPath(); g.ellipse(0, 0, rx * k, rz * k, 0, 0, 7); g.fill(); g.stroke(); g.restore(); };
    for (const [t, , gr] of holes) {
      g.fillStyle = '#6dbd47'; g.beginPath(); g.arc(cx(gr[0]), cy(gr[1]), 12 * k, 0, 7); g.fill(); g.fillStyle = '#86d65a'; g.beginPath(); g.arc(cx(gr[0]), cy(gr[1]), 9.5 * k, 0, 7); g.fill();
      sand(gr[0] + 11, gr[1] + 7, 5, 2.6, 0.6); sand(gr[0] - 12, gr[1] - 4, 4.4, 2.2, -0.4);
      g.fillStyle = '#7cc952'; g.fillRect(cx(t[0]) - 5 * k, cy(t[1]) - 3 * k, 10 * k, 6 * k);
    }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
    const geo = new THREE.PlaneGeometry(GW, D, 260, 120); geo.rotateX(-Math.PI / 2); const pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, hgt(pa.getX(i), cz + pa.getZ(i)) - 0.02);
    geo.computeVertexNormals();
    const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); land.renderOrder = -1; land.position.set(0, 0, cz); land.receiveShadow = true; scene.add(land);
    // flags
    const poleM = M(0xf4f4f0, { roughness: 0.4 }), flagM = M(0xd8282f, { roughness: 0.7, side: THREE.DoubleSide, emissive: 0x300508 }), cupM = M(0x111111);
    holes.forEach(([, , [x, z]], i) => {
      const y = hgt(x, z); cyl(scene, 0.025, 0.025, 2.3, poleM, x, y, z, 8); cyl(scene, 0.12, 0.12, 0.02, cupM, x + 0.3, y, z, 12);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.36, 6, 1), flagM); fl.position.set(x + 0.28, y + 2.1, z); scene.add(fl);
      const fp = fl.geometry.attributes.position, base = Float32Array.from(fp.array);
      let t = i;
      tickers.push((dt) => { t += dt; for (let j = 0; j < fp.count; j++) { const u = base[j * 3] + 0.275; fp.setZ(j, Math.sin(t * 5 - u * 9) * 0.06 * u * 2); } fp.needsUpdate = true; });
    });
    // tree clusters in the rough
    const nearHole = (x, z) => holes.some(([t, m, gr]) => [t, m, gr].some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 24));
    for (let i = 0, placed = 0; i < 900 && placed < 150; i++) {
      const x = (rnd() - 0.5) * (GW - 20), z = Z0 - 12 - rnd() * (D - 20); if (nearHole(x, z)) continue; placed++;
      const y = hgt(x, z), sc = 1 + rnd() * 0.6, mi = 1 + (i % 2);
      if (i % 3) { cyl(scene, 0.14 * sc, 0.2 * sc, 2.2 * sc, 0x5b4330, x, y, z); addMesh(ico, leafMats[mi], x, y + 2.8 * sc, z, 1.6 * sc, 1.3 * sc, 1.6 * sc); addMesh(ico, leafMats[3 - mi], x + 0.6 * sc, y + 3.6 * sc, z - 0.3 * sc, 1.1 * sc, 0.9 * sc, 1.1 * sc); }
      else { cyl(scene, 0.1, 0.14, 0.8, 0x4a3524, x, y, z); addMesh(ico, leafMats[0], x, y + 3.4 * sc, z, 0.9 * sc, 3.0 * sc, 0.9 * sc); }
    }
    // golf carts driving the cart path
    const cartWhite = M(0xf3f2ee, { roughness: 0.35 }), seatM = M(0x8a6a4a, { roughness: 0.7 }), cartBlack = M(0x1a1a1a, { roughness: 0.6 }), bagM = M(0x1d3557, { roughness: 0.6 });
    const len = path.getLength(), tmp = new THREE.Vector3();
    for (let c = 0; c < 5; c++) {
      const cg = new THREE.Group(); scene.add(cg);
      rbox(cg, 1.2, 0.45, 2.3, cartWhite, 0, 0.3, 0, 0.12); rbox(cg, 1.1, 0.18, 0.6, seatM, 0, 0.75, -0.15, 0.06); rbox(cg, 1.1, 0.55, 0.12, seatM, 0, 0.9, -0.48, 0.05);
      box(cg, 1.25, 0.06, 1.7, cartWhite, 0, 1.95, -0.1, { block: false }); for (const sx of [-0.56, 0.56]) for (const sz of [-0.85, 0.65]) box(cg, 0.05, 1.2, 0.05, cartBlack, sx, 0.75, sz, { block: false });
      box(cg, 1.1, 0.5, 0.04, M(0x9fb4c4, { transparent: true, opacity: 0.4, roughness: 0.05 }), 0, 1.35, 0.68, { block: false });
      cyl(cg, 0.16, 0.16, 0.9, bagM, -0.25, 0.75, -0.95, 10); cyl(cg, 0.16, 0.16, 0.9, M(0x7a1f2b), 0.25, 0.75, -0.95, 10);
      for (const sx of [-0.55, 0.55]) for (const sz of [-0.75, 0.75]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 16), cartBlack); w.rotation.z = Math.PI / 2; w.position.set(sx, 0.22, sz); cg.add(w); }
      let u = c / 5, speed = (4.5 + c * 0.6) / len;
      const place = () => { path.getPointAt(u, tmp); const x = tmp.x, z = tmp.z; path.getTangentAt(u, tmp); cg.position.set(x, hgt(x, z), z); cg.rotation.y = Math.atan2(tmp.x, tmp.z); };
      place(); tickers.push((dt) => { u = (u + speed * Math.max(0, dt || 0)) % 1; place(); });
    }
  }
  // ---------- decorative houses across the street (closed, facing the street) ----------
  const decorAll = [];
  for (let k = -2; k <= 2; k++) for (const dh of decorHouses) { const hx = dh.cx + k * 104; decorAll.push([dh, hx, false]); if (k && houses.every((h) => Math.abs(hx - h.cx) > h.w / 2 + dh.w / 2 + 5)) decorAll.push([dh, hx, true]); }
  for (const [dh, hx, near] of decorAll) {
    const sg = near ? 1 : -1, zf = near ? FRONT_Z : 26;
    const g = new THREE.Group(); g.position.set(hx, 0, zf); g.rotation.y = near ? 0 : Math.PI; scene.add(g);
    const W = (x, z) => [hx + sg * x, zf + sg * z];
    box(g, dh.w, H, dh.d, S(dh.siding, dh.w, H), 0, 0, -dh.d / 2, { collide: true });
    roof(g, dh.roof, dh.w, dh.d, dh.siding, null);
    box(g, 1.1, 2.3, 0.08, dh.door === 'glass' ? litGlass : S('cedar', 1.1, 2.3), 0, 0, 0.03);
    for (const s of [-1, 1]) box(g, 0.08, 2.38, 0.12, blackM, s * 0.59, 0, 0.03);
    for (const [x, ww, tall] of dh.windows) {
      const [y0, y1] = tall ? [0.1, 2.45] : [0.8, 2.25]; const p = new THREE.Mesh(new THREE.PlaneGeometry(ww, y1 - y0), litGlass); p.position.set(x, (y0 + y1) / 2, 0.012); g.add(p);
      for (const yy of [y0 - 0.04, y1 - 0.04]) box(g, ww + 0.1, 0.08, 0.06, blackM, x, yy, 0.03, { shadow: false }); for (const e of [-ww / 2, 0, ww / 2]) box(g, 0.06, y1 - y0, 0.06, blackM, x + e, y0, 0.03, { shadow: false });
    }
    if (dh.accent) box(g, dh.accent[1] - dh.accent[0], H, 0.05, S('cedar', dh.accent[1] - dh.accent[0], H), (dh.accent[0] + dh.accent[1]) / 2, 0, 0.03);
    { const [x, z] = W(0, 4); box(scene, 1.4, 0.03, 8, S('pavers', 1.4, 8), x, 0, z, { shadow: false, block: false }); }
    { const [x0] = W(dh.w / 2 - 0.2, 0), [x1, z0] = W(0.9, 0.2), [, z1] = W(0, 1.4); bed(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)); }
    { const [x0] = W(-0.9, 0), [x1, z0] = W(-dh.w / 2 + 0.2, 0.2), [, z1] = W(0, 1.4); bed(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)); }
    let i = 0; for (let x = -dh.w / 2 + 0.6; x < dh.w / 2 - 0.4; x += 1.1) { if (Math.abs(x) < 1.2) continue; const [wx, wz] = W(x, 0.8); plantAt(['shrub', 'white', 'grass', 'box', 'pink'][i++ % 5], wx, wz); }
    for (const z of [2.5, 5]) for (const s of [-1, 1]) { const [wx, wz] = W(s * 1.1, z); bollard(wx, wz); }
    for (const s of [-1, 1]) { const [wx, wz] = W(s * 0.9, 0.08); sconce(wx, 1.9, wz, near ? 0 : Math.PI); }
  }

  // ---------- side arborvitae, backyard pools and gardens ----------
  const arborM = M(0x2d5a2a, { roughness: 1, emissive: 0x0c180a });
  const arbor = (x, z, h = 3.4) => { addMesh(ico, arborM, x, h / 2, z, 0.5, h / 2, 0.5); colliders.push({ minX: x - 0.4, maxX: x + 0.4, minZ: z - 0.4, maxZ: z + 0.4 }); };
  for (const x of [-17, 17, -51, 51]) for (let z = -9.5, i = 0; z > -35.5; z -= 0.95, i++) { if (Math.abs(x) === 17 && Math.abs(z - BACK_PATH_Z) < 1.4) continue; arbor(x, z, 3.1 + (i % 3) * 0.25); }
  const waterTex = textures.water(); waterTex.repeat.set(0.3, 0.3);
  const waterM = new THREE.MeshStandardMaterial({ color: 0x35bdf0, map: waterTex, emissive: 0x0a7fb8, emissiveIntensity: 0.55, roughness: 0.04, metalness: 0.1 });
  const copingM = M(0xe8dfcf, { roughness: 0.8 }), cushionM = M(0xf6f3ec, { roughness: 0.9 });
  tickers.push((dt) => { waterTex.offset.x += dt * 0.02; waterTex.offset.y += dt * 0.012; });
  const POOLS = {
    kidney: (t) => [4.2 * Math.cos(t), 2.1 * Math.sin(t) + 0.7 * Math.cos(2 * t) - 0.2],
    lagoon: (t) => [4.3 * Math.cos(t) + 0.6 * Math.cos(2 * t), 2.2 * Math.sin(t) + 0.45 * Math.sin(3 * t)],
    rect: (t) => { const c = Math.cos(t), s = Math.sin(t); return [4.8 * Math.sign(c) * Math.abs(c) ** 0.25, 1.9 * Math.sign(s) * Math.abs(s) ** 0.25]; },
    spa: (t) => [1.05 * Math.cos(t), 1.05 * Math.sin(t)],
  };
  const outline = (f, grow = 0, ox = 0, oy = 0) => Array.from({ length: 120 }, (_, i) => { const [x, y] = f(i / 120 * Math.PI * 2), l = Math.hypot(x, y) || 1; return new THREE.Vector2(ox + x + x / l * grow, oy + y + y / l * grow); });
  const basin = (gp, f, ox = 0, oy = 0, h = 0.12) => {
    const ring = new THREE.Shape(outline(f, 0.38, ox, oy)); ring.holes.push(new THREE.Path(outline(f, 0, ox, oy)));
    const cop = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: h, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), copingM); cop.rotation.x = -Math.PI / 2; cop.castShadow = cop.receiveShadow = true; gp.add(cop);
    const water = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(outline(f, 0, ox, oy))), waterM); water.rotation.x = -Math.PI / 2; water.position.y = h * 0.55; gp.add(water);
  };
  const palmTree = (x, z, h = 5.2) => { plant3d('p:envpalm', x, z, h * 1.15); colliders.push({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25 }); };
  const lounger = (gp, x, z) => {
    rbox(gp, 0.72, 0.14, 1.3, cushionM, x, 0.3, z + 0.3, 0.05); const back = rbox(gp, 0.72, 0.12, 0.75, cushionM, x, 0.45, z - 0.55, 0.05); back.rotation.x = 0.7;
    for (const a of [-0.3, 0.3]) for (const b of [-0.5, 0.8]) box(gp, 0.04, 0.3, 0.04, blackM, x + a, 0, z + b, { block: false });
    const tw = rbox(gp, 0.5, 0.03, 0.22, M(0xd9473e, { roughness: 0.9 }), x, 0.45, z + 0.65, 0.01); tw.rotation.y = 0.3;
  };
  function swimPool(cx, cz, kind) {
    const gp = new THREE.Group(); gp.position.set(cx, 0, cz); scene.add(gp);
    plane(gp, 15, 10, floorMaterial('travertine', 15, 10), 0, 0.016, 0.2);
    basin(gp, POOLS[kind]);
    for (const x of [-2.2, 2.2]) { glow(cx + x, 0.1, cz, 2.2); }
    colliders.push({ minX: cx - 4.9, maxX: cx + 4.9, minZ: cz - 2.7, maxZ: cz + 2.7 });
    [-3.2, -1.9, -0.6].forEach((x) => lounger(gp, x, 3.4));
    cyl(gp, 0.03, 0.03, 2.3, blackM, 1.6, 0, 3.6); const um = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.45, 24, 1, true), M(0xf1ebdf, { roughness: 0.9, side: THREE.DoubleSide })); um.position.set(cx + 1.6, 2.35, cz + 3.6); um.castShadow = true; scene.add(um);
    cyl(gp, 0.55, 0.45, 0.45, S('fieldstone', 2, 0.5), 4.6, 0, 3.4, 24); box(gp, 0.5, 0.05, 0.5, flameM, 4.6, 0.44, 3.4, { block: false }); glow(cx + 4.6, 0.7, cz + 3.4, 1.4);
    colliders.push({ minX: cx + 4.0, maxX: cx + 5.2, minZ: cz + 2.8, maxZ: cz + 4.0 });
    palmTree(cx - 6.4, cz - 3.8, 5.4, 0.6); palmTree(cx + 6.4, cz - 3.6, 4.8, -0.5); palmTree(cx - 6.8, cz + 3.2, 4.4, 0.4);
    bed(cx - 7, cx + 7, cz - 5.6, cz - 4.6); for (let x = -6.3; x <= 6.3; x += 0.9) flowerBush(cx + x, cz - 5.1, ['white', 'pink', 'white', 'purple'][Math.round(x / 0.9 + 7) % 4], 0.42);
    hedgeRow(cx - 7.4, cx + 7.4, cz - 6.1, 0.9, 0.6);
    for (const [x, z] of [[-7.1, 4.9], [7.1, 4.9], [-7.1, -4.4], [7.1, -4.4]]) lantern(cx + x, cz + z);
    if (kind === 'lagoon') {
      for (let i = 0; i < 7; i++) { const w = 0.8 + (i % 3) * 0.3, h = 0.5 + ((i * 5) % 4) * 0.25; rbox(gp, w, h, 0.8, S('fieldstone', w, h), -2.2 + i * 0.75, 0, -2.75 - (i % 2) * 0.2, 0.15); }
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), M(0xd8f4ff, { emissive: 0x7fd8ff, emissiveIntensity: 0.9, transparent: true, opacity: 0.75 })); fall.position.set(cx + 0.1, 0.62, cz - 2.3); scene.add(fall);
      basin(gp, POOLS.spa, 4.6, 1.9, 0.38); glow(cx + 4.6, 0.3, cz - 1.9, 1.4);
      colliders.push({ minX: cx + 3.15, maxX: cx + 6.05, minZ: cz - 3.35, maxZ: cz - 0.45 });
    }
    if (kind === 'rect') { for (const x of [-4, 4]) box(gp, 0.9, 0.08, 0.5, copingM, x * 0.6, 0, 2.55, { block: false }); }
  }
  swimPool(houses[0].cx, -27.5, 'kidney'); if (houses[1]) swimPool(houses[1].cx, -28, 'rect'); if (houses[2]) swimPool(houses[2].cx, -27, 'lagoon');

  for (const hx of [-48, -12.5, 22.5, 52]) hydrant(hx, 1.7);
  for (const hx of [-27, 27]) hydrant(hx, 16.3, Math.PI);
  streetscape();
  for (const bx of [-17, 17]) speedBump(bx);
  for (const [dh, hx, near] of decorAll) {
    const x0 = hx - dh.w / 2 - 1, x1 = hx + dh.w / 2 + 1;
    if (!near) { trashBin(hx + 2.2, 18.0, Math.PI); trashBin(hx + 2.9, 18.0, Math.PI + 0.1); }
    for (const [a, b] of runs(x0, x1, [[hx - 1.0, hx + 1.0]])) stoneWall(a, b, near ? -2.3 : 22.9);
    for (const [a, b] of runs(x0, x1, [[hx - 1.5, hx + 1.5]])) hedgeRow(a, b, near ? -3.0 : 23.5);
  }
  golfCourse();
  // flowers: one instanced mesh per color
  const flowerGeo = new THREE.IcosahedronGeometry(1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const blossomGeo = new THREE.PlaneGeometry(1, 1), blossomTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 3 + k * Math.PI / 6); const r = k ? 30 : 40, gr = g.createRadialGradient(0, -r * 0.6, 2, 0, -r * 0.6, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, k ? '#e9e4e6' : '#d9d2d6'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -r * 0.55, r * 0.34, r * 0.6, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(120,110,115,.25)'; g.lineWidth = 1; g.stroke(); g.restore(); }
    g.fillStyle = '#c9a23a'; g.beginPath(); g.arc(64, 64, 8, 0, 7); g.fill(); g.fillStyle = '#8a6a20'; for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(64 + Math.cos(i) * 5, 64 + Math.sin(i * 1.7) * 5, 1.4, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const flowerColors = { white: 0xf7f6ef, pink: 0xf2a7c3, red: 0xd1373f, yellow: 0xf2c94c, purple: 0x8e6bbf };
  for (const [c, spots] of Object.entries(flowerSpots)) {
    if (!spots.length) continue;
    const im = new THREE.InstancedMesh(blossomGeo, new THREE.MeshStandardMaterial({ color: flowerColors[c], map: blossomTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, emissive: c === 'white' ? 0x2a2a26 : 0x000000 }), spots.length * 2);
    const e = new THREE.Euler(), sv = new THREE.Vector3();
    spots.forEach(([x, yy, z, s], i) => { for (let j = 0; j < 2; j++) { e.set(-Math.PI / 2 + (rnd() - 0.5) * 1.1, rnd() * 6.28, (rnd() - 0.5) * 0.9, 'YXZ'); q.setFromEuler(e); const sc = s * (2.4 + rnd() * 0.8); im.setMatrixAt(i * 2 + j, m4.compose(sv.set(x + (rnd() - 0.5) * s, yy + j * s * 0.3, z + (rnd() - 0.5) * s), q, new THREE.Vector3(sc, sc, sc))); } });
    im.castShadow = true; im.frustumCulled = false; scene.add(im);
  }

  function streetscape() {
    const curbM = M(0xc9c4ba, { roughness: 0.85 }), soilM = M(0x3a2a1e, { roughness: 1 }), grateM = M(0x1b1b1c, { roughness: 0.5, metalness: 0.6 });
    box(scene, SL - 4, 0.12, 3.0, curbM, 0, 0, 9, { shadow: false, block: false }); plane(scene, SL - 4.4, 2.6, S('mulch', SL - 4.4, 2.6), 0, 0.125, 9);
    for (const e of [-1, 1]) { const m = plane(scene, SL - 4.4, 0.5, new THREE.MeshStandardMaterial({ map: textures.grass(), roughness: 1 }), 0, 0.13, 9 + e * 1.0); m.receiveShadow = true; }
    const kinds = ['shrub', 'white', 'grass', 'box', 'pink', 'shrub', 'purple', 'grass', 'red', 'box'];
    for (let x = -SL / 2 + 4, i = 0; x <= SL / 2 - 4; x += 3.0, i++) { const k = kinds[i % kinds.length]; plantAt(k === 'purple' || k === 'red' ? (k === 'red' ? 'red' : 'pink') : k, x + 0.5, 9 + ((i * 7) % 5 - 2) * 0.32, 0.2); }
    { const px = []; for (let x = -252; x <= 252; x += 12) { if (Math.abs(x - 17) < 2 || Math.abs(x + 17) < 2) continue; px.push(x); colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: 8.7, maxZ: 9.3 }); }
      fetchModel('vendor/models/p/envpalm.bin').then(({ scene: src }) => { src.updateMatrixWorld(true); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), parts = []; src.traverse((o) => { if (o.isMesh) parts.push(o); });
        return Promise.all(parts.map((o) => { const im = new THREE.InstancedMesh(o.geometry, o.material, px.length); px.forEach((x, k) => { const s = 0.46 * (0.92 + ((k * 7) % 5) * 0.04); m4.compose(new THREE.Vector3(x, 0.12, 9), q.setFromAxisAngle(up, (k * 2.39996) % 6.283), new THREE.Vector3(s, s, s)).multiply(o.matrixWorld); im.setMatrixAt(k, m4); }); im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); return warm(im).then(() => scene.add(im)); })); }).catch((e) => console.warn('median palms failed', e)); }
    const pit = (x, z, palm) => {
      box(scene, 1.0, 0.12, 1.0, curbM, x, 0, z, { block: false }); box(scene, 0.86, 0.02, 0.86, soilM, x, 0.112, z, { shadow: false, block: false });
      
      if (palm) palmTree(x, z, 4.6); else { realTree('jacaranda_tree', x, z, 4.8, () => []); colliders.push({ minX: x - 0.2, maxX: x + 0.2, minZ: z - 0.2, maxZ: z + 0.2 }); }
    };
    const doorXs = houses.map((h) => h.cx + h.doorX);
    for (let x = -255, i = 0; x <= 255; x += 10, i++) { if (doorXs.every((d) => Math.abs(d - x) > 2.6)) pit(x, 1.55, i % 2 === 1); pit(x + 5, 19.05, i % 2 === 0); }
  }
  if (leafCards.length) {
    const lc = document.createElement('canvas'); lc.width = lc.height = 256; const lg = lc.getContext('2d');
    const leaf = (x, y, a, l, w2) => { lg.save(); lg.translate(x, y); lg.rotate(a); const gr = lg.createLinearGradient(0, -w2, 0, w2); gr.addColorStop(0, '#9fbf86'); gr.addColorStop(0.5, '#d7ecc4'); gr.addColorStop(1, '#7ea566'); lg.fillStyle = gr; lg.beginPath(); lg.moveTo(0, 0); lg.quadraticCurveTo(l * 0.45, -w2, l, 0); lg.quadraticCurveTo(l * 0.45, w2, 0, 0); lg.fill(); lg.strokeStyle = 'rgba(70,100,50,.55)'; lg.lineWidth = 1.6; lg.beginPath(); lg.moveTo(2, 0); lg.lineTo(l * 0.92, 0); lg.stroke(); lg.restore(); };
    lg.strokeStyle = '#5b6b3f'; lg.lineWidth = 3; lg.beginPath(); lg.moveTo(128, 250); lg.quadraticCurveTo(120, 140, 132, 30); lg.stroke();
    for (let i = 0; i < 11; i++) { const t = i / 10, yy = 236 - t * 200, side = i % 2 ? 1 : -1; leaf(128 + side * 2, yy, side > 0 ? -0.55 - t * 0.3 : Math.PI + 0.55 + t * 0.3, 92 - t * 38, 22 - t * 6); }
    leaf(132, 40, -Math.PI / 2, 46, 15);
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 8;
    const cardM = new THREE.MeshStandardMaterial({ map: lt, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, emissive: 0x0b160a });
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), cardM, leafCards.length), one = new THREE.Vector3(); leafIM = im;
    leafCards.forEach(([pp, qq, sc, col], i) => { im.setMatrixAt(i, m4.compose(pp, qq, one.set(sc, sc, sc))); im.setColorAt(i, col); });
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }
  const hideLeafCards = ([a, b]) => { if (!leafIM || a >= b) return; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = a; i < b; i++) leafIM.setMatrixAt(i, z); leafIM.instanceMatrix.needsUpdate = true; };
  setDefer(null);
  // robot vacuum roaming Maple Market's café and store: drives straight, turns away from walls and furniture
  {
    const mh = houses.find((h) => h.id === 'market');
    if (mh) {
      const rb = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 32), M(0x2a2b2e, { roughness: 0.35, metalness: 0.2 })); body.position.y = 0.05; body.castShadow = true; rb.add(body);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 32), M(0x111214, { roughness: 0.15, metalness: 0.4 })); lid.position.y = 0.096; rb.add(lid);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.006, 6, 24), M(0x9fd8ff, { emissive: 0x4aa8ff, emissiveIntensity: 1.2 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.103; rb.add(ring);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), M(0x6cff8a, { emissive: 0x3cff6a, emissiveIntensity: 1.5 })); led.position.set(0, 0.1, 0.12); rb.add(led);
      const bumper = new THREE.Mesh(new THREE.CylinderGeometry(0.173, 0.173, 0.035, 32, 1, true, -Math.PI / 2.6, Math.PI / 1.3), M(0x4a4b4f, { roughness: 0.5, side: THREE.DoubleSide })); bumper.position.y = 0.04; rb.add(bumper);
      const X0 = mh.cx - 11.6, X1 = mh.cx + 11.6, Z0 = FRONT_Z - 12.1, Z1 = FRONT_Z - 0.35, R = 0.2;
      let x = mh.cx + 1.5, z = FRONT_Z - 2.8, a = Math.random() * 6.283, near = [], since = 99, turn = 0;
      const hit = (px, pz) => px < X0 || px > X1 || pz < Z0 || pz > Z1 || near.some((c) => px > c.minX - R && px < c.maxX + R && pz > c.minZ - R && pz < c.maxZ + R);
      rb.position.set(x, 0.012, z); rb.rotation.y = a; scene.add(rb);
      tickers.push((dt) => {
        if ((since += dt) > 3) { since = 0; near = colliders.filter((c) => c.maxX > X0 - 1 && c.minX < X1 + 1 && c.maxZ > Z0 - 1 && c.minZ < Z1 + 1); }
        if (turn > 0) { const s = Math.min(turn, dt * 2.2); a += s; turn -= s; rb.rotation.y = a; return; }
        const nx = x + Math.sin(a) * 0.32 * dt, nz = z + Math.cos(a) * 0.32 * dt;
        if (hit(nx, nz) && !hit(x, z)) { turn = 1 + Math.random() * 2.6; return; }
        x = nx; z = nz; rb.position.x = x; rb.position.z = z;
      });
    }
  }
  // Christmas page: strings of multicolour lights wound around every tree near the shop
  if (XMAS) {
    const near = treeSpots.filter(([x, z]) => Math.abs(x) < 45 && z > -30 && z < 25), per = 420, cols = [0xffd27a, 0xff3b30, 0x34c759, 0x0a84ff, 0xffcc00, 0xff9ff3];
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), twinkle(new THREE.MeshBasicMaterial({ toneMapped: false })), near.length * per + near.length * 60);
    const m4 = new THREE.Matrix4(), c = new THREE.Color(); let n = 0;
    for (const [x, z, s] of near) {
      for (let i = 0; i < per; i++) { // spiral over the canopy dome (both billboard and fallback canopy span ~1.8–4.6 m)
        const u = i / per, y = (1.7 + u * 2.7) * s, a = u * 6.283 * 9 + (i % 3) * 2.1, r = (1.75 - Math.pow(u - 0.35, 2) * 2.4) * s * (0.85 + (i % 5) * 0.05);
        m4.makeTranslation(x + Math.cos(a) * Math.max(0.3, r), y, z + Math.sin(a) * Math.max(0.3, r)); bulbs.setMatrixAt(n, m4); bulbs.setColorAt(n++, c.setHex(cols[i % cols.length]).multiplyScalar(1.6));
      }
      for (let i = 0; i < 60; i++) { const a = i * 0.9, y = 0.2 + i * 0.028 * s; m4.makeTranslation(x + Math.cos(a) * 0.2 * s, y, z + Math.sin(a) * 0.2 * s); bulbs.setMatrixAt(n, m4); bulbs.setColorAt(n++, c.setHex(0xffd27a).multiplyScalar(1.6)); }
    }
    bulbs.count = n; bulbs.frustumCulled = false; scene.add(bulbs);
    for (const [x, z, s] of near) glow(x, 3 * s, z, 2.4 * s);
  }
  // Christmas page: huge snow-capped ranges on the horizon, like the Wasatch above Salt Lake City (no fog so they stay crisp)
  if (XMAS) {
    const ridge = (zc, depth, span, peak, seed, snow, cols) => {
      const geo = new THREE.PlaneGeometry(span, depth, 260, 40); geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i), u = Math.max(0, 1 - Math.abs(z) / (depth / 2));
        const base = Math.sin(x * 0.004 + seed) * 0.3 + Math.sin(x * 0.011 + seed * 2) * 0.22 + Math.sin(x * 0.029 + seed * 3) * 0.12 + Math.abs(Math.sin(x * 0.067 + seed)) * 0.1;
        const n = Math.sin(x * 0.21 + z * 0.17 + seed) * Math.sin(x * 0.13 - z * 0.29) * 0.05, ht = peak * Math.pow(u, 1.25) * Math.max(0.18, 0.72 + base + n);
        pos.setY(i, ht - 6); const f = ht / peak; c.setHex(f > snow + n * 3 ? cols[0] : f > snow * 0.55 ? cols[1] : cols[2]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false })); m.position.z = zc; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
    };
    ridge(-760, 320, 2600, 330, 4.1, 0.42, [0xe9eff7, 0x8d9bb0, 0x7a8aa0]);
    ridge(-470, 280, 2000, 220, 1.3, 0.5, [0xf6f9fc, 0x6c7c93, 0x4b5868]);
    ridge(430, 240, 2000, 110, 2.7, 0.62, [0xeef3f8, 0x7c8798, 0x5d6878]);
  }
  return { flora, hideLeafCards, colliders, shoppables, blockers, houses: runtime, glows, litGlass, lampGlass, carSpots, carMats, cars: CARS, tick: (dt) => { for (const t of tickers) t(dt); } };
}
