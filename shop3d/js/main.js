import { FRAME } from './frame.js';
import * as THREE from 'three';
import { buildWorld, FRONT_Z, BACK_PATH_Z } from './world.js';
import { buildItem, money, amazonUrl, catalog, builders, modelOf, fetchModel, lazy, twinkleTime } from './products.js';
import { onProgress } from './progress.js';
import { modelViews } from './modelviews.js';
import { tourSteps, houseTours } from './tour.js';
import { XMAS } from './site.js';
import { makeSnow, makeSparkle } from './fx.js';
import { initGames, credit } from './games.js';
import { addModels } from './assets.js';
import { addFlora } from './flora.js';
import { setWarm } from './warm.js';
import { logger } from './logger.js';

const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture');

// ---------- renderer / scene ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: CAPTURE });
const PHONE = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(FRAME ? Math.max(1, Math.min(3, devicePixelRatio * (FRAME.s || 1))) : Math.min(devicePixelRatio, PHONE ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x8d7f9a, 55, 170);
const camera = new THREE.PerspectiveCamera(68, 1, 0.1, XMAS ? 2600 : 400); camera.rotation.order = 'YXZ';

const hemi = new THREE.HemisphereLight(0xfff6e8, 0x6b5a48, 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dd, 2.4); sun.castShadow = true; sun.shadow.mapSize.setScalar(PHONE ? 2048 : 4096);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
const roomLights = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffe8c8, 12, 13, 1.6); scene.add(l); return l; });

try { const f = new FontFace('Great Vibes', 'url(vendor/fonts/GreatVibes-Regular.ttf)'); await f.load(); document.fonts.add(f); } catch (e) { console.warn('sign font', e); }
let loading = !CAPTURE;
const world = buildWorld(scene);
let tickModels = () => {}, adCam = null;
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
let warmChain = Promise.resolve();
setWarm((obj) => (warmChain = warmChain.then(async () => {
  const texs = new Set();
  obj.traverse((o) => { for (const m of [].concat(o.material || [])) for (const v of Object.values(m)) if (v && v.isTexture) texs.add(v); });
  for (const t of texs) { renderer.initTexture(t); await nextFrame(); }
  await renderer.compileAsync(obj, camera, scene).catch(() => {});
  await nextFrame();
  return obj;
})));
addFlora(scene, world);
{
  let idle = null; const bar = document.querySelector('#ldBar i');
  const finish = () => { if (!loading) return; loading = false; logger.event('shop_loaded', { load_ms: Math.round(performance.now()) }); for (const t of $('shopGrid').children) t.style.display = ''; bar.style.width = '100%'; document.body.classList.remove('loading'); if (shopOpen) closeShop(); const el = document.getElementById('loader'); el.style.opacity = '0'; setTimeout(() => el.remove(), 600); };
  onProgress((d, t) => { bar.style.width = `${Math.round(100 * (t ? d / t : 0) * 0.95)}%`; clearTimeout(idle); if (t && d === t) idle = setTimeout(() => warmChain.then(finish), 800); });
  setTimeout(finish, 25000);
  if (!loading) { document.body.classList.remove('loading'); document.getElementById('loader').remove(); }
}
world.onCar = () => applySky(sky);
const modelsReady = addModels(scene, world, camera).then((t) => { tickModels = t; });
if (CAPTURE) await modelsReady;
const pmrem = new THREE.PMREMGenerator(renderer), envCache = new Map();
const { colliders, shoppables, blockers, houses } = world;

// ---------- time of day ----------
const skyTex = (stops) => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
// Sunset sky panorama (equirectangular): indigo zenith -> violet -> magenta -> coral -> gold horizon, sun glow + lit clouds.
function sunsetTex() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H / 2);
  [[0, '#0f1640'], [0.35, '#2c2a6e'], [0.58, '#6a3a8c'], [0.74, '#b2467f'], [0.85, '#e8616a'], [0.93, '#fb8f4f'], [1, '#ffc35c']].forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, W, H / 2); g.fillStyle = '#3b2a3e'; g.fillRect(0, H / 2, W, H / 2);
  const su = 0.893 * W, sv = H / 2 - 30;
  for (const dx of [-W, 0, W]) { const rg = g.createRadialGradient(su + dx, sv, 0, su + dx, sv, 700); rg.addColorStop(0, 'rgba(255,236,170,.95)'); rg.addColorStop(0.08, 'rgba(255,190,90,.75)'); rg.addColorStop(0.35, 'rgba(255,120,70,.35)'); rg.addColorStop(1, 'rgba(255,90,90,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H / 2); }
  g.fillStyle = '#fff4d6'; g.beginPath(); g.arc(su, sv, 26, 0, 7); g.fill();
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.filter = 'blur(5px)';
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W, y = H / 2 - 40 - Math.pow(rnd(), 1.6) * 300, w = 120 + rnd() * 420, h = 8 + rnd() * 22;
    const d = Math.min(Math.abs(x - su), W - Math.abs(x - su)) / (W / 2), warm = 1 - d;
    const top = `rgba(${Math.round(120 + 100 * warm)},${Math.round(60 + 50 * warm)},${Math.round(130 - 40 * warm)},.55)`;
    const bot = `rgba(255,${Math.round(120 + 90 * warm)},${Math.round(110 - 30 * warm)},.8)`;
    const cg = g.createLinearGradient(0, y - h, 0, y + h); cg.addColorStop(0, top); cg.addColorStop(1, bot); g.fillStyle = cg;
    for (const dx of [-W, 0, W]) { g.beginPath(); g.ellipse(x + dx, y, w / 2, h, 0, 0, 7); g.fill(); }
  }
  g.filter = 'none';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
const PRESETS = {
  dusk: { sky: sunsetTex(), fog: 0xa8708a, hemi: [0xa9bde6, 0x3a2e28, 0.95], sun: [0xffc394, 1.6], sunOff: [-30, 13, 24], exposure: 1.1, glows: true, glass: [0xffb25a, 0.65, 0.8], lamp: 1.8, room: 14 },
  day: { sky: skyTex([[0, '#3f7fcf'], [0.6, '#9ccbf2'], [1, '#e3f0fa']]), fog: 0xcfe3f2, hemi: [0xfff6e8, 0x6b5a48, 1.5], sun: [0xfff1dd, 2.4], sunOff: [14, 30, 10], exposure: 1.05, glows: false, glass: [0x9cc7ee, 0.12, 0.55], lamp: 0.25, room: 10 },
};
let sky = 'dusk';
function applySky(name) {
  sky = name; const p = PRESETS[name];
  if (!envCache.has(p)) envCache.set(p, pmrem.fromEquirectangular(p.sky).texture);
  for (const m of world.carMats) { m.envMap = envCache.get(p); m.envMapIntensity = 1.3 * (m.userData.envScale ?? 1); m.needsUpdate = true; }
  scene.background = p.sky; scene.fog.color.setHex(p.fog); hemi.color.setHex(p.hemi[0]); hemi.groundColor.setHex(p.hemi[1]); hemi.intensity = p.hemi[2];
  sun.color.setHex(p.sun[0]); sun.intensity = p.sun[1]; renderer.toneMappingExposure = p.exposure; world.glows.visible = p.glows;
  world.litGlass.emissive.setHex(p.glass[0]); world.litGlass.emissiveIntensity = p.glass[1]; world.litGlass.opacity = p.glass[2]; world.lampGlass.emissiveIntensity = p.lamp;
  roomLights.forEach((l) => { l.intensity = p.room; }); $('bSky').textContent = name === 'dusk' ? 'Day' : 'Dusk';
}
const shopMeshes = []; shoppables.forEach((g) => g.traverse((o) => o.isMesh && shopMeshes.push(o)));
const rayTargets = [...shopMeshes, ...blockers];

// ---------- state ----------
const player = { x: -56, z: 1, yaw: -Math.PI / 2, pitch: -0.05 };
loadNearby();
let mode = 'walk';                 // walk | aerial
const aerial = { angle: 0.3, dist: 50, t: 0 };
const keys = {};
const BUDGET = { monthly: 500, spentMonth: 310, cats: { Electronics: { limit: 150, spent: 60 }, 'Pet Supplies': { limit: 80, spent: 20 } } };
const cart = [];
let games = null;

// ---------- HUD ----------
const $ = (id) => document.getElementById(id);
const fmtBar = (spent, limit) => `<div class="bar ${spent > limit ? 'over' : ''}"><i style="width:${Math.min(100, spent / limit * 100)}%"></i></div>`;
function renderCart() {
  const total = cart.reduce((s, p) => s + p.cents, 0), month = BUDGET.spentMonth * 100 + total;
  $('cart').innerHTML = `<div class="icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L21 7H6"/></svg>${cart.length ? `<b>${cart.length}</b>` : ''}</div><div class="row1"><b>Cart</b><span>${cart.length} item${cart.length === 1 ? '' : 's'} · <b>${money(total)}</b></span></div>
    <div class="muted">This month ${money(month)} / $${BUDGET.monthly}</div>${fmtBar(month / 100, BUDGET.monthly)}
    ${month / 100 > BUDGET.monthly ? '<div class="warn">Over monthly budget</div>' : ''}
    ${cart.length ? `<ul class="lines">${cart.slice(-4).reverse().map((p) => `<li>${p.title}<span>${money(p.cents)}</span></li>`).join('')}</ul>` : ''}`;
  const cr = credit(); if (cr) $('cart').insertAdjacentHTML('beforeend', `<div class="muted">Shopping credit ${money(cr)} · you pay ${money(Math.max(0, total - cr))}</div>`);
  $('shopCart').textContent = cart.length ? `Cart: ${cart.length} · ${money(total)}` : '';
}
$('cart').onclick = () => $('cart').classList.toggle('open');
renderCart(); applySky(params.get('sky') === 'day' ? 'day' : 'dusk');
modelsReady.then(() => applySky(sky));
let toastT = 0; function toast(t) { $('toast').textContent = t; $('toast').style.display = 'block'; toastT = 2.2; }

// product card with a live 3D preview of the item
// Recordings run on a software GPU that breaks the main view once a second WebGL context starts drawing (scene goes
// black or blank after the first card opens), so capture mode draws the preview with the main renderer and copies it.
// It always draws with the main renderer into a render target: a second WebGL context re-uploads every texture it shows.
let PW = Math.round(272 * Math.min(devicePixelRatio, 1.5)), PH = Math.round(150 * Math.min(devicePixelRatio, 1.5)), PR = PW * 4; $('preview').width = PW; $('preview').height = PH;
const pRT = new THREE.WebGLRenderTarget(PW, PH, { samples: 4 }); let pPx = new Uint8Array(PW * PH * 4);
const p2d = $('preview').getContext('2d'); let pImg = p2d.createImageData(PW, PH);
pRT.texture.colorSpace = THREE.SRGBColorSpace;
function renderPreview() {
  const a = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(pRT); renderer.render(pScene, pCam);
  renderer.readRenderTargetPixels(pRT, 0, 0, PW, PH, pPx); renderer.setRenderTarget(null); renderer.setClearAlpha(a);
  for (let y = 0; y < PH; y++) pImg.data.set(pPx.subarray((PH - 1 - y) * PR, (PH - y) * PR), y * PR);
  p2d.putImageData(pImg, 0, 0);
}
const pScene = new THREE.Scene(); pScene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2.2)); const pl = new THREE.DirectionalLight(0xffffff, 2); pl.position.set(1, 2, 2); pScene.add(pl);
const pCam = new THREE.PerspectiveCamera(35, 272 / 150, 0.01, 50); let pItem = null; let openItem = null;
// card preview spins on its own; drag it to turn it (spin resumes on release)
let pDrag = null;
$('preview').addEventListener('pointerdown', (e) => { e.stopPropagation(); $('preview').setPointerCapture(e.pointerId); pDrag = { x: e.clientX, y: e.clientY }; });
$('preview').addEventListener('pointermove', (e) => {
  if (!pDrag || !pItem) return;
  pItem.rotation.y += (e.clientX - pDrag.x) * 0.012;
  pItem.rotation.x = Math.max(-0.8, Math.min(0.8, pItem.rotation.x + (e.clientY - pDrag.y) * 0.008));
  pDrag = { x: e.clientX, y: e.clientY };
});
for (const ev of ['pointerup', 'pointercancel']) $('preview').addEventListener(ev, () => { pDrag = null; });
const anims = (o) => { const a = []; o.traverse((q) => q.userData.anim && a.push(q.userData.anim)); return a; };
let pAnims = [], sAnims = [], animT = 0;
// Expand: the card preview fills the screen, re-rendered at screen size with the item framed as large as it fits.
let pR = 1, pFull = false;
function fitPreview() { const d = pR * Math.max(pFull ? 1.5 : 2.1, 0.6 / (0.315 * pCam.aspect)); pCam.position.set(0, d * 0.21, d); pCam.lookAt(0, 0, 0); }
function sizePreview(w, h) {
  const k = Math.min(devicePixelRatio, 1.5, 1920 / Math.max(w, h)); PW = Math.round(w * k); PH = Math.round(h * k); PR = PW * 4;
  $('preview').width = PW; $('preview').height = PH; pRT.setSize(PW, PH); pPx = new Uint8Array(PW * PH * 4); pImg = p2d.createImageData(PW, PH);
  pCam.aspect = w / h; pCam.updateProjectionMatrix(); fitPreview();
}
function setFull(on) {
  if (on === pFull && !on) return; pFull = on; $('preview').classList.toggle('full', on); $('panel').classList.toggle('full', on);
  if (on) sizePreview(innerWidth, innerHeight); else sizePreview(272, 150);
  if (openItem) renderPreview();
}
$('expand').onclick = () => setFull(true); $('unexpand').onclick = () => setFull(false);
addEventListener('resize', () => { if (pFull) setFull(true); });
function spinPreview(dt) { if (pItem && openItem && !pDrag) pItem.rotation.y += dt * 0.9; if (openItem && (pAnims.length || sAnims.length)) { animT += dt; for (const f of pAnims) f(animT); for (const f of sAnims) f(animT); } }
function openCard(item) {
  const p = item.userData.product; openItem = item; if (!touring()) logger.event('view_item', { item_id: item.userData.key, item_name: p.title, house: item.userData.house || '', store: p.etsy ? 'etsy' : 'amazon', price: p.cents / 100 });
  if (pItem) pScene.remove(pItem);
  pItem = buildItem(item.userData.key); const b = new THREE.Box3().setFromObject(pItem), size = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  pItem.position.sub(c); const holder = new THREE.Group(); holder.add(pItem); pScene.add(holder); pItem = holder; for (const f of sAnims) f(0); pAnims = anims(pItem); sAnims = anims(item); animT = 0;
  const r = Math.max(size.x, size.y, size.z); pR = r; fitPreview();
  const total = cart.reduce((s, q) => s + q.cents, 0), after = BUDGET.spentMonth * 100 + total + p.cents;
  const cb = BUDGET.cats[p.cat], catAfter = cb ? cb.spent * 100 + cart.filter((q) => q.cat === p.cat).reduce((s, q) => s + q.cents, 0) + p.cents : 0;
  const house = houses.find((h) => h.data.id === item.userData.house);
  $('info').innerHTML = `<div class="muted">${house ? house.data.name + ' · ' : ''}${p.cat}</div><h3>${p.title}</h3>
    <div class="muted">${p.brand} · ${p.reviews ? `★ ${p.stars} (${p.reviews.toLocaleString()})` : 'New on Etsy'}</div><div class="price">${money(p.cents)}</div>
    <ul>${p.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>
    <div class="muted">Month after purchase: ${money(after)} / $${BUDGET.monthly}</div>${fmtBar(after / 100, BUDGET.monthly)}
    ${cb ? `<div class="muted">${p.cat}: ${money(catAfter)} / $${cb.limit}</div>${fmtBar(catAfter / 100, cb.limit)}` : ''}`;
  $('panel').style.display = 'block'; $('add').classList.remove('pressed'); $('amz').style.display = p.amazon || p.etsy ? 'block' : 'none'; $('amz').textContent = p.etsy ? 'Buy on Etsy' : 'Buy on Amazon'; $('amzView').textContent = p.etsy ? 'View on Etsy' : 'View on Amazon'; $('amzLink').textContent = (p.etsy ? '' : 'As an Amazon Associate I earn from qualifying purchases. ') + amazonUrl(p); games?.onCard(item);
}
function closeCard() { setFull(false); $('panel').style.display = 'none'; openItem = null; for (const f of sAnims) f(0); sAnims = []; }
function addToCart() { if (!openItem) return; const p = openItem.userData.product; cart.push(p); renderCart(); toast('Added to cart: ' + p.title); closeCard(); }
$('add').onclick = addToCart; $('close').onclick = closeCard;
const logBuy = (action) => { const p = openItem.userData.product; logger.event('buy_click', { action, item_id: openItem.userData.key, item_name: p.title, house: openItem.userData.house || '', store: p.etsy ? 'etsy' : 'amazon', price: p.cents / 100 }); };
$('amz').onclick = () => { if (openItem) logBuy('buy'), window.open(amazonUrl(openItem.userData.product), '_blank', 'noopener'); };
$('amzView').onclick = () => { if (openItem) logBuy('view'), window.open(amazonUrl(openItem.userData.product), '_blank', 'noopener'); };

// hover tag (one shared sprite)
const tagCanvas = document.createElement('canvas'); tagCanvas.width = 512; tagCanvas.height = 150;
const tagTex = new THREE.CanvasTexture(tagCanvas); tagTex.colorSpace = THREE.SRGBColorSpace;
const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: false })); tag.scale.set(0.62, 0.18, 1); tag.renderOrder = 99; tag.visible = false; scene.add(tag);
function drawTag(p) {
  const g = tagCanvas.getContext('2d'); g.clearRect(0, 0, 512, 150);
  g.fillStyle = 'rgba(255,255,255,.96)'; g.beginPath(); g.roundRect(4, 4, 504, 142, 26); g.fill(); g.fillStyle = '#ff9900'; g.beginPath(); g.roundRect(4, 116, 504, 30, [0, 0, 26, 26]); g.fill();
  g.fillStyle = '#111'; g.font = '600 32px -apple-system,system-ui,sans-serif'; let t = p.title; while (g.measureText(t).width > 470) t = t.slice(0, -2); if (t !== p.title) t += '…';
  g.fillText(t, 22, 50); g.font = '800 42px -apple-system,system-ui,sans-serif'; g.fillText(money(p.cents), 22, 100);
  g.font = '600 24px -apple-system,system-ui,sans-serif'; g.fillStyle = '#555'; g.fillText((p.stars ? '★ ' + p.stars : 'On Etsy') + '   tap to view', 250, 100); tagTex.needsUpdate = true;
}
let hovered = null;
const xfx = XMAS && !['2', '3'].includes(params.get('ad')) ? { snow: makeSnow(scene, 1800), sparkle: makeSparkle(scene) } : null;
function setGlow(item, on) {
  if (!item) return;
  item.traverse((o) => { if (o.isMesh && o.userData.e0) { o.material.emissive.setHex(on ? 0xff9900 : o.userData.e0.c); o.material.emissiveIntensity = on ? 0.45 : o.userData.e0.i; } });
}
function setHovered(item) {
  if (item === hovered) return; setGlow(hovered, false); hovered = item; setGlow(item, true);
  if (item) { drawTag(item.userData.product); const b = new THREE.Box3().setFromObject(item); tag.position.set((b.min.x + b.max.x) / 2, b.max.y + 0.16, (b.min.z + b.max.z) / 2); }
  tag.visible = !!item;
}

// ---------- picking ----------
const ray = new THREE.Raycaster(); ray.far = 6;
function itemAt(ndcX, ndcY) {
  ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
  const hit = ray.intersectObjects(rayTargets, false)[0];
  return hit && hit.object.userData.root ? hit.object.userData.root : null;
}

// ---------- input ----------
addEventListener('keydown', (e) => { keys[e.code] = true; if (tour && tour.done) stopTour(); if (e.code === 'Escape') { if (pFull) setFull(false); else closeCard(); } });
addEventListener('keyup', (e) => { keys[e.code] = false; });
const ptrs = new Map(); let joyId = null, joyStart = null, joy = { x: 0, y: 0 }; const joyEl = $('joy');
canvas.addEventListener('pointerdown', (e) => {
  stopTour(); canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
  if (e.pointerType === 'touch' && e.clientX < innerWidth / 2 && joyId === null && mode === 'walk') {
    joyId = e.pointerId; joyStart = { x: e.clientX, y: e.clientY }; joyEl.style.display = 'block'; joyEl.style.left = e.clientX - 55 + 'px'; joyEl.style.top = e.clientY - 55 + 'px';
  }
});
canvas.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse' && mode === 'walk') { const it = itemAt(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); mouseHover = it; } return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  const pinch = [...ptrs].filter(([id]) => id !== joyId && id !== e.pointerId).map(([, q]) => q)[0];
  if (pinch && e.pointerId !== joyId && mode === 'walk') { const d0 = Math.hypot(p.x - dx - pinch.x, p.y - dy - pinch.y), d1 = Math.hypot(p.x - pinch.x, p.y - pinch.y); if (d0 > 10) setZoom(zoom * d1 / d0); p.drag = pinch.drag = true; return; }
  if (e.pointerId === joyId) { let vx = e.clientX - joyStart.x, vy = e.clientY - joyStart.y; const l = Math.hypot(vx, vy), m = 45; if (l > m) { vx *= m / l; vy *= m / l; } joy = { x: vx / m, y: vy / m }; joyEl.firstElementChild.style.transform = `translate(${vx}px,${vy}px)`; return; }
  if (!p.drag) { if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 6) return; p.drag = true; }
  if (mode === 'walk') { player.yaw += dx * 0.004; player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch + dy * 0.004)); }
  else { aerial.angle -= dx * 0.005; aerial.dist = Math.max(20, Math.min(90, aerial.dist + dy * 0.1)); }
});
let mouseHover = null;
function endPtr(e) {
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
  if (e.pointerId === joyId) { joyId = null; joy = { x: 0, y: 0 }; joyEl.style.display = 'none'; joyEl.firstElementChild.style.transform = ''; return; }
  if (p && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 6 && performance.now() - p.t < 500 && mode === 'walk') {
    const nx = e.clientX / innerWidth * 2 - 1, ny = -(e.clientY / innerHeight) * 2 + 1, it = itemAt(nx, ny); if (it && itemDist(it) < 3) openCard(it); else navTap(nx, ny);
  } else if (p && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 6 && performance.now() - p.t < 500 && mode === 'aerial') aerialTap(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
}
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', (e) => { if (mode === 'walk') setZoom(zoom * Math.exp(-e.deltaY * 0.001)); else if (mode === 'aerial') aerial.dist = Math.max(20, Math.min(90, aerial.dist + e.deltaY * 0.03)); });

let zoom = 1;
function setMode(m) {
  // Aerial views sit 20-90 m away; a 0.1 m near plane leaves too little depth precision there and thin stacked layers (curbs, mulch, rugs) flicker.
  camera.near = m === 'aerial' ? 2 : 0.1; camera.fov = m === 'walk' ? 68 / zoom : 68; camera.updateProjectionMatrix();
  if (m === 'walk') $('bStart')?.remove();
  mode = m; $('bWalk').classList.toggle('on', m === 'walk'); $('bAerial').classList.toggle('on', m === 'aerial');
  houses.forEach((h) => { h.roofGroup.visible = m === 'walk'; h.ceiling.visible = m === 'walk'; });
  $('cross').style.display = m === 'walk' ? 'block' : 'none'; if (m !== 'walk') setHovered(null);
}
$('bWalk').onclick = () => { stopTour(); setMode('walk'); }; $('bAerial').onclick = () => { stopTour(); setMode('aerial'); };
let facingHouse = null;
const tourFor = (h) => houseTours[h.data.id] || [{ x: h.door.x, z: -0.3, yaw: 0 }, { caption: `${h.data.name}: ${h.data.blurb}`, go: [h.door.x, h.door.z + 1], speed: 1.6 }, { go: [h.door.x, h.door.z - 2.5], speed: 1.4 }, { turn: 1.1, rate: 0.9 }, { turn: -1.1, rate: 0.9 }, { turn: 0, rate: 1.2 }];
$('bTour').onclick = () => startTour(facingHouse ? tourFor(facingHouse) : tourSteps);
$('bStart').onclick = () => startTour();
for (const b of document.querySelectorAll('#dpad [data-k]')) { const k = b.dataset.k, on = (v) => (e) => { e.preventDefault(); if (v) { stopTour(); nav = null; if (mode !== 'walk') setMode('walk'); } keys[k] = v; }; b.addEventListener('pointerdown', on(true)); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, on(false)); }
$('dTap').onclick = () => { stopTour(); if (mode !== 'walk') setMode('walk'); const it = itemAt(0, 0); if (it && itemDist(it) < 3) openCard(it); else navTap(0, 0); };
setMode('aerial');
$('bSky').onclick = () => applySky(sky === 'dusk' ? 'day' : 'dusk');
// walking speed
const SPEEDS = [0.5, 0.75, 1, 1.5, 2, 3]; let speedIdx = 2;
const setSpeed = (i) => { speedIdx = Math.max(0, Math.min(SPEEDS.length - 1, i)); $('spVal').textContent = SPEEDS[speedIdx] + '×'; };
const setZoom = (z) => { zoom = Math.max(1, Math.min(3, z)); camera.fov = 68 / zoom; camera.updateProjectionMatrix(); };
$('zIn').onclick = () => setZoom(zoom * 1.25); $('zOut').onclick = () => setZoom(zoom / 1.25);
$('spUp').onclick = () => setSpeed(speedIdx + 1); $('spDn').onclick = () => setSpeed(speedIdx - 1); setSpeed(speedIdx);
addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === '+' || e.key === '=') setSpeed(speedIdx + 1); else if (e.key === '-' || e.key === '_') setSpeed(speedIdx - 1); });

// house picker
let pickedHouse = null;
$('housesList').innerHTML = houses.map((h, i) => `<button data-i="${i}"><b>${h.data.name}</b><span>${h.data.blurb} · ${new Set(shoppables.filter((s) => s.userData.house === h.data.id).map((s) => s.userData.key)).size} items</span></button>`).join('') + (XMAS || houses.length < 2 ? '' : '<a href="xmas.html" style="display:block;padding:8px 6px;color:#b3121c;font-weight:600;text-decoration:none">Holly &amp; Pine Christmas shop →</a>');
$('housesList').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const h = houses[+b.dataset.i]; pickedHouse = h; nav = null; stopTour(); setMode('walk'); Object.assign(player, { x: h.door.x + (h.data.yard.walk === 'curved' ? 2.4 : 0), z: 3, yaw: 0, pitch: -0.05 }); $('houses').classList.remove('open'); };
let thumbsDone = false;
$('bHouses').onclick = () => { $('houses').classList.toggle('open'); if (!thumbsDone) { thumbsDone = true; requestAnimationFrame(houseThumbs); } };
// Snapshot each house front into its Houses-list button (rendered once, the first time the list opens).
function houseThumbs() {
  const tw = 168, th = 96, c = document.createElement('canvas'), g = c.getContext('2d'), cam = new THREE.PerspectiveCamera(42, canvas.width / canvas.height, 0.1, XMAS ? 2600 : 400);
  c.width = tw; c.height = th;
  const sw = Math.min(canvas.width, canvas.height * tw / th), sh = sw * th / tw;
  houses.forEach((h, i) => {
    const b = h.bounds, cx = (b.x0 + b.x1) / 2, w = b.x1 - b.x0, top = XMAS ? 5.6 : 2.8;
    cam.position.set(cx, top * 0.75, FRONT_Z + w * 0.9 + 2); cam.lookAt(cx, top * 0.55, FRONT_Z);
    renderer.render(scene, cam); g.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 0, 0, tw, th);
    $('housesList').querySelector(`button[data-i="${i}"]`)?.insertAdjacentHTML('afterbegin', `<img src="${c.toDataURL('image/jpeg', 0.8)}" alt="">`);
  });
  render();
}

// "Products": every purchasable item as a scrolling grid of spinning previews; tap one for its product card.
let shopViews = null, shopOpen = false;
async function openShop() {
  stopTour(); $('houses').classList.remove('open'); $('shop').style.display = 'block'; shopOpen = true; if (!loading) logger.event('open_products');
  if (!shopViews) {
    const sv = shopViews = modelViews($('shopCanvas'), { root: $('shop'), renderer });
    const num = Object.fromEntries((await fetch('gallery.json').then((r) => r.json()).catch(() => [])).map((i) => [i.id, i.n]));
    const where = {}; for (const s of shoppables) where[s.userData.key] ||= s.userData.house;
    const tris = await fetch('models/tris.json').then((r) => r.json()).catch(() => ({})); if (sv !== shopViews) return;
    const procTris = (k) => { const g = new THREE.Group(); let t = 0; try { builders[k](g); } catch (e) { return 0; } g.traverse((o) => { if (o.isMesh) { t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; o.geometry.dispose(); } }); return t; };
    const keys = Object.keys(catalog).filter((k) => builders[k] && !(loading && catalog[k].cat === 'Cars') && (!XMAS || (where[k] === 'xmas' && catalog[k].cat === 'Holiday') || (loading && catalog[k].cat === 'Cards & Gifts'))).map((k) => ({ k, n: num['product:' + k] ?? num['glb:' + modelOf[k]] ?? num['car:' + k.slice(4) + ':None'], t: modelOf[k] ? tris[modelOf[k]] || 0 : procTris(k) }))
      .sort((a, b) => (loading ? a.t - b.t : b.t - a.t));
    $('shopN').textContent = `${keys.length} items`;
    for (const { k, n } of keys) {
      const p = catalog[k], el = document.createElement('div'); el.className = 'tile'; el.dataset.cat = p.cat; el.dataset.q = [p.title, p.brand, p.cat, ...(p.bullets || [])].join(' ').toLowerCase();
      el.innerHTML = `<div class="view"></div><div class="lbl">${n ? `<b>#${n}</b> ` : ''}${p.title}<div class="price">${money(p.cents)} ${p.stars ? `<span class="muted">★ ${p.stars}</span>` : '<span class="muted">Etsy</span>'}</div></div>`;
      $('shopGrid').append(el);
      shopViews?.add(el.querySelector('.view'), async () => ({ obj: buildItem(k) }));
      el.onclick = () => { if (shopQ.q) logger.event('search_click', { query: shopQ.q, where: shopQ.from, item: k }); const it = buildItem(k); it.userData.house = where[k]; openCard(it); };
    }
      const cats = [...new Set(keys.map(({ k }) => catalog[k].cat))].sort((a, b) => (a === 'Cars' ? -1 : b === 'Cars' ? 1 : a.localeCompare(b)));
      let cat = 'All';
      const apply = () => {
        const words = shopQ.q.toLowerCase().split(/\s+/).filter(Boolean);
        let n = 0; for (const t of $('shopGrid').children) { const on = (cat === 'All' || t.dataset.cat === cat) && words.every((w) => t.dataset.q.includes(w)); t.style.display = on ? '' : 'none'; n += on; }
        for (const b of $('shopCats').children) b.classList.toggle('on', b.textContent === cat);
        $('shopN').textContent = `${n} items`; $('shop').scrollTop = 0;
        $('shopNone').textContent = n ? '' : `No products match "${shopQ.q}"${cat === 'All' ? '' : ' in ' + cat} yet. We've noted your search.`;
        return n;
      };
      const pick = (c) => { cat = c; apply(); };
      $('shopQ').oninput = () => { shopQ.q = $('shopQ').value.trim(); const n = apply(); clearTimeout(shopQ.t); if (shopQ.q) shopQ.t = setTimeout(() => logSearch(n, cat), 1500); };
      $('shopQ').onkeydown = (e) => { if (e.key === 'Enter') { clearTimeout(shopQ.t); logSearch(apply(), cat); $('shopQ').blur(); } };
      for (const c of ['All', ...cats]) { const b = document.createElement('button'); b.textContent = c; b.onclick = () => pick(c); $('shopCats').append(b); }
      pick('All');
      if (loading) for (const t of $('shopGrid').children) if (t.dataset.cat !== 'Cards & Gifts') t.style.display = 'none'; // loading screen shows only the greeting cards
  }
  shopViews?.start();
}
const touches = (a, b) => { const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0); return (ox > 0.5 && oz > -0.05) || (oz > 0.5 && ox > -0.05); };
const shopQ = { q: '', from: 'products', t: 0, last: '' };
function logSearch(results, category) {
  if (!shopQ.q || shopQ.q === shopQ.last) return;
  shopQ.last = shopQ.q;
  logger.event(results ? 'search' : 'search_not_found', { query: shopQ.q, results, where: shopQ.from, category });
}
function closeShop() { clearTimeout(shopQ.t); Object.assign(shopQ, { q: '', from: 'products', last: '' }); $('shopQ').value = ''; $('shopNone').textContent = ''; $('shop').style.display = 'none'; shopOpen = false; shopViews?.dispose(); shopViews = null; $('shopGrid').innerHTML = ''; $('shopCats').innerHTML = ''; closeCard(); }
$('bShop').onclick = openShop;
$('bSearch').onclick = () => { openShop(); shopQ.from = 'scene'; $('shopQ').focus(); }; $('shopClose').onclick = closeShop;
addEventListener('keydown', (e) => { if (e.code === 'Escape' && shopOpen && !openItem) closeShop(); });

// ---------- minimap ----------
const map = $('map'), mg = map.getContext('2d'), MX0 = -60, MX1 = 60, MZ0 = -28, MZ1 = 28;
const mx = (x) => (x - MX0) / (MX1 - MX0) * 200, mz = (z) => (z - MZ0) / (MZ1 - MZ0) * 84;
function drawMap() {
  mg.fillStyle = '#9cc47f'; mg.fillRect(0, 0, 200, 84); mg.fillStyle = '#5a5c60'; mg.fillRect(0, mz(2), 200, mz(18.6) - mz(2)); mg.fillStyle = '#7fae62'; mg.fillRect(0, mz(7.5), 200, mz(10.5) - mz(7.5));
  houses.forEach((h) => { const b = h.bounds; mg.fillStyle = '#f4efe6'; mg.fillRect(mx(b.x0), mz(b.z0), mx(b.x1) - mx(b.x0), mz(b.z1) - mz(b.z0)); mg.strokeStyle = '#333'; mg.strokeRect(mx(b.x0), mz(b.z0), mx(b.x1) - mx(b.x0), mz(b.z1) - mz(b.z0)); mg.fillStyle = '#ff9900'; mg.fillRect(mx(h.door.x) - 2, mz(h.door.z) - 1, 4, 3); });
  const px = mx(player.x), pz = mz(player.z); mg.fillStyle = '#007aff'; mg.beginPath(); mg.arc(px, pz, 3.5, 0, 7); mg.fill();
  mg.strokeStyle = '#007aff'; mg.lineWidth = 2; mg.beginPath(); mg.moveTo(px, pz); mg.lineTo(px - Math.sin(player.yaw) * 9, pz - Math.cos(player.yaw) * 9); mg.stroke(); mg.lineWidth = 1;
}

// ---------- tap-to-walk: white circles at houses, front doors, rooms and backyards ----------
const NAV = { x0: -70, z0: -40, cs: 0.25, nx: 560, nz: 240 }, navGrid = new Uint8Array(NAV.nx * NAV.nz);
for (const c of colliders) {
  const r = 0.2, i0 = Math.max(0, Math.floor((c.minX - r - NAV.x0) / NAV.cs)), i1 = Math.min(NAV.nx - 1, Math.floor((c.maxX + r - NAV.x0) / NAV.cs));
  const j0 = Math.max(0, Math.floor((c.minZ - r - NAV.z0) / NAV.cs)), j1 = Math.min(NAV.nz - 1, Math.floor((c.maxZ + r - NAV.z0) / NAV.cs));
  if (i0 <= i1) for (let j = j0; j <= j1; j++) navGrid.fill(1, j * NAV.nx + i0, j * NAV.nx + i1 + 1);
}
const navCell = (x, z) => { const i = Math.floor((x - NAV.x0) / NAV.cs), j = Math.floor((z - NAV.z0) / NAV.cs); return i < 0 || j < 0 || i >= NAV.nx || j >= NAV.nz ? -1 : j * NAV.nx + i; };
const navXZ = (k) => [NAV.x0 + (k % NAV.nx + 0.5) * NAV.cs, NAV.z0 + (Math.floor(k / NAV.nx) + 0.5) * NAV.cs];
const navFree = (k) => k >= 0 && !navGrid[k];
function navNearFree(k, maxR = 8) {
  if (k < 0 || navFree(k)) return k; const ci = k % NAV.nx, cj = Math.floor(k / NAV.nx);
  for (let r = 1; r <= maxR; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const i = ci + di, j = cj + dj;
    if (i >= 0 && j >= 0 && i < NAV.nx && j < NAV.nz && !navGrid[j * NAV.nx + i]) return j * NAV.nx + i;
  }
  return -1;
}
function navSight(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (NAV.cs * 0.5)); for (let s = 1; s < n; s++) if (!navFree(navCell(ax + (bx - ax) * s / n, az + (bz - az) * s / n))) return false; return true; }
function navPath(sx, sz, tx, tz) {
  const s = navNearFree(navCell(sx, sz)), t = navNearFree(navCell(tx, tz)); if (s < 0 || t < 0) return null;
  const N = NAV.nx * NAV.nz, g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const ti = t % NAV.nx, tj = Math.floor(t / NAV.nx), hq = (k) => { const dx = Math.abs(k % NAV.nx - ti), dz = Math.abs(Math.floor(k / NAV.nx) - tj); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
  const heap = [], push = (f, k) => { heap.push([f, k]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  g[s] = 0; push(hq(s), s);
  while (heap.length) {
    const [, k] = pop(); if (done[k]) continue; done[k] = 1; if (k === t) break;
    const i = k % NAV.nx, j = Math.floor(k / NAV.nx);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= NAV.nx || nj >= NAV.nz) continue;
      const nk = nj * NAV.nx + ni; if (navGrid[nk] || done[nk]) continue;
      if (di && dj && (navGrid[j * NAV.nx + ni] || navGrid[nj * NAV.nx + i])) continue; // no cutting corners
      const ng = g[k] + (di && dj ? 1.414 : 1); if (ng < g[nk]) { g[nk] = ng; from[nk] = k; push(ng + hq(nk), nk); }
    }
  }
  if (!done[t]) return null;
  const cells = []; for (let k = t; k !== -1; k = from[k]) cells.push(navXZ(k)); cells.reverse();
  if (navFree(navCell(tx, tz))) cells[cells.length - 1] = [tx, tz];
  const out = []; let a = [sx, sz];
  for (let i = 0; i < cells.length;) { let j = i; while (j + 1 < cells.length && navSight(a[0], a[1], cells[j + 1][0], cells[j + 1][1])) j++; a = cells[j]; out.push(a); i = j + 1; }
  return out;
}
const navPts = [], navHits = [], navGroup = new THREE.Group(); scene.add(navGroup);
const navRingGeo = new THREE.RingGeometry(0.17, 0.25, 32).rotateX(-Math.PI / 2), navDotGeo = new THREE.CircleGeometry(0.07, 20).rotateX(-Math.PI / 2), navHitGeo = new THREE.CircleGeometry(0.7, 12).rotateX(-Math.PI / 2);
const navMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }), navHitMat = new THREE.MeshBasicMaterial({ visible: false });
const navDown = new THREE.Raycaster(); navDown.far = 0.35; navDown.camera = camera; scene.updateMatrixWorld(true);
function addNavPoint(x, z) {
  const k = navNearFree(navCell(x, z), 6); if (k < 0) return; if (!navFree(navCell(x, z))) [x, z] = navXZ(k);
  navDown.set(new THREE.Vector3(x, 0.3, z), new THREE.Vector3(0, -1, 0)); const g = navDown.intersectObjects(scene.children, true).find((o) => o.object.isMesh && o.object.material.visible !== false && !navGroup.getObjectById(o.object.id));
  const m = new THREE.Group(); m.position.set(x, (g ? g.point.y : 0) + 0.04, z); navGroup.add(m);
  const ring = new THREE.Mesh(navRingGeo, navMat), dot = new THREE.Mesh(navDotGeo, navMat), hit = new THREE.Mesh(navHitGeo, navHitMat);
  ring.renderOrder = dot.renderOrder = 3; m.add(ring, dot, hit); const p = { x, z, m, ring }; hit.userData.nav = p; navHits.push(hit); navPts.push(p);
}
for (const h of houses) {
  addNavPoint(h.door.x + (h.data.yard.walk === 'curved' ? 2.4 : 0), -0.3);   // the house, from the sidewalk
  addNavPoint(h.door.x, FRONT_Z + 1.2);                                    // front door
  for (const r of h.rooms) addNavPoint((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
  if (h.data.backDoor != null) addNavPoint(h.data.cx + h.data.backDoor, h.bounds.z0 - 1.2);
  addNavPoint(h.data.cx, BACK_PATH_Z);                                     // backyard
}
let nav = null; const navRay = new THREE.Raycaster(); navRay.far = 45;
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const itemDist = (it) => { const c = new THREE.Box3().setFromObject(it).getCenter(new THREE.Vector3()); return Math.hypot(c.x - player.x, c.z - player.z); };
// Tap anywhere: walk to a white circle, to the tapped spot, or up to the tapped object (opening its card when it's for sale).
function navTap(nx, ny) {
  if (tour && !tour.done) return;
  navRay.setFromCamera(new THREE.Vector2(nx, ny), camera);
  const hit = navRay.intersectObjects(scene.children, true).find((o) => o.object.isMesh && (o.object.userData.nav ? navGroup.visible && shown(o.object) : o.object.material.visible !== false && shown(o.object)));
  if (!hit) return;
  const o = hit.object, item = o.userData.root || null, d = navRay.ray.direction;
  let gx = hit.point.x, gz = hit.point.z;
  if (o.userData.nav) [gx, gz] = [o.userData.nav.x, o.userData.nav.z];
  else if (item) { const c = new THREE.Box3().setFromObject(item).getCenter(new THREE.Vector3()), dx = player.x - c.x, dz = player.z - c.z, l = Math.hypot(dx, dz) || 1; [gx, gz] = [c.x + dx / l * 1.3, c.z + dz / l * 1.3]; }
  else if (!hit.face || hit.face.normal.clone().transformDirection(o.matrixWorld).y < 0.7) { const l = Math.hypot(d.x, d.z) || 1; gx -= d.x / l * 0.6; gz -= d.z / l * 0.6; }
  const path = navPath(player.x, player.z, gx, gz);
  nav = path && path.length ? { path, i: 0, item } : null;
  if (!nav && item) openCard(item);
}
// Aerial tap: drop back to walk view and walk to whatever was tapped.
let roomsFor = null, plantTick = 0;
let lazyTick = 0;
function touring() { try { return !!tour; } catch { return false; } }
function loadNearby() {
  const hid = currentPlace().house?.data.id, v = new THREE.Vector3();
  if (hid !== loadNearby.hid) { loadNearby.hid = hid; if (hid) logger.event('enter_house', { house: hid, tour: touring() }); }
  const near = (id) => { const h = houses.find((q) => q.data.id === id); return h && Math.hypot(h.door.x - player.x, h.door.z - player.z) < 16; };
  for (let i = lazy.length; i--;) { const e = lazy[i]; if (e.inside ? (e.house === hid || near(e.house)) : (e.g.getWorldPosition(v), Math.hypot(v.x - player.x, v.z - player.z) < 60)) { lazy.splice(i, 1); e.load(); } }
}
function roomButtons(h) {
  roomsFor = h; const el = $('rooms'); el.innerHTML = ''; el.style.display = h ? 'flex' : 'none'; if (!h) return;
  const b0 = h.bounds, dests = [...h.rooms.map((r) => [r.name, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]), ['Front yard', h.door.x, h.door.z + 4], ['Backyard', (b0.x0 + b0.x1) / 2, b0.z0 - 3]];
  for (const [n, x, z] of dests) {
    const b = document.createElement('button'); b.textContent = n;
    b.onclick = (e) => { e.stopPropagation(); stopTour(); const p = navPath(player.x, player.z, x, z); if (p && p.length) nav = { path: p, i: 0, item: null }; else { player.x = x; player.z = z; } };
    el.append(b);
  }
}
function aerialTap(nx, ny) {
  navRay.setFromCamera(new THREE.Vector2(nx, ny), camera);
  const hit = navRay.intersectObjects(scene.children, true).find((o) => o.object.isMesh && !o.object.userData.nav && o.object.material.visible !== false && shown(o.object));
  if (!hit) return;
  const item = hit.object.userData.root || null, c = item ? new THREE.Box3().setFromObject(item).getCenter(new THREE.Vector3()) : hit.point.clone();
  setMode('walk');
  const dx = player.x - c.x, dz = player.z - c.z, l = Math.hypot(dx, dz) || 1, gx = c.x + dx / l * 1.3, gz = c.z + dz / l * 1.3;
  const path = navPath(player.x, player.z, gx, gz);
  if (path && path.length) nav = { path, i: 0, item };
  else { player.x = gx; player.z = gz; player.yaw = Math.atan2(-(c.x - gx), -(c.z - gz)); if (item) openCard(item); }
}
function navStep(dt) {
  const [tx, tz] = nav.path[nav.i], dx = tx - player.x, dz = tz - player.z, dist = Math.hypot(dx, dz), sp = 3.2 * SPEEDS[speedIdx] * dt;
  const hd = Math.atan2(-dx, -dz); if (dist > 0.05) player.yaw = turnToward(player.yaw, hd, 4 * dt);
  if (dist > 0.3 && Math.abs(wrap(hd - player.yaw)) > 0.35) return;
  if (dist <= sp) { player.x = tx; player.z = tz; if (++nav.i >= nav.path.length) { const it = nav.item; nav = null; if (it) { const c = new THREE.Box3().setFromObject(it).getCenter(new THREE.Vector3()); player.yaw = Math.atan2(-(c.x - player.x), -(c.z - player.z)); openCard(it); } } } else { player.x += dx / dist * sp; player.z += dz / dist * sp; }
  bob += dt * 9;
}
function updateNavPoints(t) {
  navGroup.visible = mode === 'walk' && !(tour && !tour.done); if (!navGroup.visible) return;
  const s = 1 + Math.sin(t * 3) * 0.08;
  for (const p of navPts) { const d = Math.hypot(p.x - player.x, p.z - player.z); p.m.visible = d > 1.2 && d < 40; p.ring.scale.set(s, 1, s); }
}

// ---------- tour (scripted walk-through) ----------
let tour = null;
function startTour(steps = tourSteps) {
  logger.event('tour_start');
  nav = null;
  stopTour(); closeCard(); setMode('walk');
  const savedCart = cart.splice(0); renderCart();
  const s = steps[0]; Object.assign(player, { x: s.x, z: s.z, yaw: s.yaw, pitch: -0.05 });
  tour = { i: 1, t: 0, done: false, savedCart, steps }; $('caption').style.display = 'block'; $('dpad').style.visibility = 'hidden';
}
// The tour shops with its own cart; the shopper's cart comes back when it ends.
function stopTour() {
  if (!tour) return;
  if (tour.tk) games?.demoClear(tour.tk);
  closeCard(); cart.splice(0, cart.length, ...tour.savedCart); renderCart(); setHovered(null);
  tour = null; $('caption').style.display = 'none'; $('dpad').style.visibility = '';
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const turnToward = (cur, target, maxStep) => cur + Math.max(-maxStep, Math.min(maxStep, wrap(target - cur)));
const findItem = (house, key) => shoppables.find((s) => s.userData.house === house && s.userData.key === key);
const itemCenter = (item) => item.userData.c || (item.userData.c = new THREE.Box3().setFromObject(item).getCenter(new THREE.Vector3()));
const itemPitch = (item) => { const c = itemCenter(item); return Math.atan2(c.y - 1.62, Math.hypot(c.x - player.x, c.z - player.z)); };
function tourStep(dt) {
  if (!tour || tour.done) return;
  const s = tour.steps[tour.i]; if (!s) { tour.done = true; return; }
  if (s.caption !== undefined) $('caption').textContent = s.caption;
  tour.t += dt;
  const next = () => { tour.i++; tour.t = 0; };
  if (s.go) {
    const [tx, tz] = s.go, dx = tx - player.x, dz = tz - player.z, dist = Math.hypot(dx, dz);
    let sp = (s.speed || 1.7) * dt; const heading = Math.atan2(-dx, -dz);
    if (dist > 0.05) player.yaw = turnToward(player.yaw, heading, 4 * dt);
    if (dist > 0.3 && Math.abs(wrap(heading - player.yaw)) > 0.35) sp = 0;
    if (dist <= sp) { player.x = tx; player.z = tz; next(); } else { player.x += dx / dist * sp; player.z += dz / dist * sp; }
    player.pitch += ((s.pitch ?? -0.05) - player.pitch) * Math.min(1, dt * 3);
  } else if (s.turn !== undefined) {
    const nx = tour.steps[tour.i + 1], aim = s.pitch === undefined && nx && nx.buy ? itemPitch(findItem(nx.house, nx.buy)) : (s.pitch ?? -0.05);
    player.yaw = turnToward(player.yaw, s.turn, (s.rate || 1.2) * dt); player.pitch += (aim - player.pitch) * Math.min(1, dt * 2.5);
    if (Math.abs(wrap(s.turn - player.yaw)) < 0.01 && tour.t > (s.hold || 0)) next();
  } else if (s.wait) { if (tour.t >= s.wait) next(); }
  else if (s.buy) {
    const item = findItem(s.house, s.buy), wp = itemCenter(item), dx = wp.x - player.x, dz = wp.z - player.z;
    player.yaw = turnToward(player.yaw, Math.atan2(-dx, -dz), 2 * dt);
    player.pitch += (itemPitch(item) - player.pitch) * Math.min(1, dt * 2.5);
    if (tour.t > 0.9 && !tour.hoverShown) { setHovered(item); tour.hoverShown = true; }
    if (tour.t > 1.8 && !openItem) openCard(item);
    if (tour.t > 4.4) { closeCard(); setHovered(null); tour.hoverShown = tour.pressed = false; next(); }
  } else if (s.ticket) {
    if (!tour.tk) tour.tk = games?.demoTicket(findItem(s.house, s.ticket));
    const m = tour.tk; if (!m) { next(); return; }
    const dx = m.position.x - player.x, dz = m.position.z - player.z;
    player.yaw = turnToward(player.yaw, Math.atan2(-dx, -dz), 2 * dt);
    player.pitch += (Math.atan2(m.position.y - 1.62, Math.hypot(dx, dz)) - player.pitch) * Math.min(1, dt * 2.5);
    if (tour.t > 2.6 && !tour.tapped) { games.demoClaim(m); tour.tapped = true; }
    if (tour.t > 6) { tour.tk = null; tour.tapped = false; next(); }
  } else if (s.aerial) {
    if (mode !== 'aerial') { setMode('aerial'); aerial.t = 0; aerial.from = camera.position.clone(); aerial.fromQ = camera.quaternion.clone(); }
    if (tour.t >= s.aerial) next();
  } else next();
}

// ---------- main loop ----------
function collide(x, z) { const r = 0.28; for (const c of colliders) if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true; return false; }
function currentPlace() {
  for (const h of houses) { const b = h.bounds; if (player.x > b.x0 && player.x < b.x1 && player.z > b.z0 && player.z < b.z1) { const r = h.rooms.find((r) => player.x >= r.x0 && player.x < r.x1 && player.z >= r.z0 && player.z < r.z1); return { house: h, room: r }; } }
  return { house: null };
}
function nearestHouse() { let best = null, bd = Infinity; for (const h of houses) { const d = Math.hypot(h.door.x - player.x, h.door.z - player.z); if (d < bd) { bd = d; best = h; } } return { h: best, d: bd }; }
let lightHouse = null, bob = 0;
function update(dt) {
  world.tick(dt); tickModels(dt);
  if (tour && !tour.done) tourStep(dt);
  else if (mode === 'walk') {
    let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
    if (keys.ArrowLeft) player.yaw += 1.8 * dt; if (keys.ArrowRight) player.yaw -= 1.8 * dt;
    const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 8 : 4.5) * SPEEDS[speedIdx] * dt, sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
    const dx = (-sy * f + cy * s) * sp, dz = (-cy * f - sy * s) * sp;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.08)); // small sub-steps so fast walking can't skip a wall
    for (let i = 0; i < n; i++) {
      const stuck = collide(player.x, player.z); // e.g. left mid-tour inside furniture: let the player walk out
      if (stuck || !collide(player.x + dx / n, player.z)) player.x += dx / n; if (stuck || !collide(player.x, player.z + dz / n)) player.z += dz / n;
    }
    if (l > 0.05 || keys.ArrowLeft || keys.ArrowRight) nav = null; else if (nav) navStep(dt);
    if (l > 0.05) bob += dt * 9;
  }
  updateNavPoints(performance.now() / 1000);
  // doors
  for (const h of houses) { const d = Math.hypot(h.door.x - player.x, h.door.z - player.z), target = d < 3.2 ? 1 : 0; h.open += (target - h.open) * Math.min(1, dt * 3); h.pivots.forEach(({ p, dir }) => { p.rotation.y = dir * h.open * 1.75; }); }
  // lights follow the nearest house
  const { h: nh, d: nd } = nearestHouse();
  if (nh !== lightHouse) { lightHouse = nh; roomLights.forEach((l, i) => { const r = nh.rooms[i]; l.visible = !!r; if (r) l.position.set((r.x0 + r.x1) / 2, 2.45, (r.z0 + r.z1) / 2); }); }
  // camera
  if (mode === 'walk') { camera.position.set(player.x, 1.62 + Math.sin(bob) * 0.025, player.z); camera.rotation.set(player.pitch, player.yaw, 0); }
  else {
    aerial.t += dt; if (!tour || tour.done) aerial.angle += dt * 0.04;
    const target = new THREE.Vector3(Math.sin(aerial.angle) * aerial.dist * 0.6, aerial.dist * 0.95, -12 + Math.cos(aerial.angle) * aerial.dist * 0.6);
    const look = new THREE.Vector3(0, 0, -12);
    if (aerial.from && aerial.t < 3) { const k = aerial.t / 3, e = k * k * (3 - 2 * k); camera.position.lerpVectors(aerial.from, target, e); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(target, look, new THREE.Vector3(0, 1, 0))); camera.quaternion.slerpQuaternions(aerial.fromQ, q, e); }
    else { camera.position.copy(target); camera.lookAt(look); }
  }
  if (adCam) adCam(camera);
  const so = PRESETS[sky].sunOff; sun.position.set(player.x + so[0], so[1], player.z + so[2]); sun.target.position.set(player.x, 0, player.z);
  if (mode === 'aerial') { sun.position.set(so[0], so[1] + 10, so[2] - 8); sun.target.position.set(0, 0, -8); sun.shadow.camera.left = sun.shadow.camera.bottom = -60; sun.shadow.camera.right = sun.shadow.camera.top = 60; }
  else { sun.shadow.camera.left = sun.shadow.camera.bottom = -26; sun.shadow.camera.right = sun.shadow.camera.top = 26; }
  sun.shadow.camera.updateProjectionMatrix();
  // hover: center ray (walk), or mouse
  if (mode === 'walk' && !(tour && !tour.done)) setHovered(mouseHover || itemAt(0, 0));
  // HUD
  const place = currentPlace();
  if (xfx) { xfx.snow.tick(dt, camera.position, mode === 'aerial' || !place.house); xfx.sparkle.set(openItem || hovered); xfx.sparkle.tick(dt); }
  if (place.house) world.wasInside = true; else if (world.wasInside) world.leftHouse = true;
  { const rh = mode === 'walk' && !(tour && !tour.done) ? place.house : null; if (rh !== roomsFor) roomButtons(rh); if (rh) for (const b of $('rooms').children) b.classList.toggle('on', b.textContent === place.room?.name); }
  if (world.plantChunks && (plantTick = (plantTick + 1) % 12) === 0) { const cx = camera.position.x, cz = camera.position.z; for (const c of world.plantChunks) c.im.visible = Math.hypot(c.x - cx, c.z - cz) < 75; }
  for (const h of houses) { const v = place.house === h || Math.hypot(h.door.x - player.x, h.door.z - player.z) < 7; if (h.inner.visible !== v) h.inner.visible = v; }
  for (const h of houses) { const rs = h.rooms, cur = place.house === h && mode === 'walk' ? place.room : null; h.roomGroups.forEach((rg, i) => { const r = rs[i], v = !cur || r === cur || touches(r, cur); if (rg.visible !== v) rg.visible = v; }); }
  world.indoors = !!place.house && Math.hypot(place.house.door.x - player.x, place.house.door.z - player.z) > 3 && Math.abs(wrap(player.yaw - Math.PI)) > 1.3;
  facingHouse = mode === 'walk' && !place.house && !(tour && !tour.done) ? houses.find((h) => player.x > h.bounds.x0 - 2 && player.x < h.bounds.x1 + 2 && player.z > h.bounds.z1 - 0.5 && player.z < 9 && Math.abs(wrap(player.yaw)) < 0.7) || null : null;
  { const lbl = facingHouse ? 'Tour house' : 'Full tour'; if ($('bTour').textContent !== lbl) $('bTour').textContent = lbl; }
  const named = mode === 'walk' ? place.house || (pickedHouse && Math.hypot(player.x - pickedHouse.door.x, player.z - pickedHouse.door.z) < 14 ? pickedHouse : null) : null;
  const hn = named ? named.data.name : ''; if ($('hname').textContent !== hn) { $('hname').textContent = hn; $('hname').style.display = hn ? 'block' : 'none'; }
  $('room').textContent = place.house ? `${place.house.data.name}${place.room ? ' · ' + place.room.name : ''}` : XMAS ? 'Holly & Pine · Christmas Shop' : 'Maple Street';
  const prompt = !place.house && nd < 10 && mode === 'walk' ? `${nh.data.name} · ${nh.data.blurb} — walk through the front door to shop` : '';
  $('prompt').textContent = prompt; $('prompt').style.display = prompt ? 'block' : 'none';
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.display = 'none'; }
  updateSeen(dt, place);
}
// faint bottom-left list of the products in view in the current house
const seenEl = $('seen'), frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), seeRay = new THREE.Raycaster();
let seenT = 0, seenScroll = 0, seenKey = '';
function updateSeen(dt, place) {
  seenT -= dt;
  if (seenEl.scrollHeight > seenEl.clientHeight + 2) { seenScroll += dt * 10; const max = seenEl.scrollHeight - seenEl.clientHeight; seenEl.scrollTop = seenScroll % (max + 40) > max ? max : seenScroll % (max + 40); } else seenScroll = 0;
  if (seenT > 0) return; seenT = 0.4;
  const list = [];
  if (mode === 'walk' && place.house) {
    camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const seen = new Map();
    for (const s of shoppables) {
      if (s.userData.house !== place.house.data.id) continue;
      const c = itemCenter(s);
      const dd = c.distanceTo(camera.position); if (dd > 9 || !frustum.containsPoint(c)) continue;
      seeRay.set(camera.position, c.clone().sub(camera.position).normalize()); seeRay.far = dd + 0.05;
      const hit = seeRay.intersectObjects(rayTargets, false)[0]; if (hit && !hit.object.userData.root && hit.distance < dd - 0.15) continue; // hidden behind a wall or furniture
      const p = s.userData.product; if (!seen.has(p.title) || seen.get(p.title).dd > dd) seen.set(p.title, { p, dd });
    }
    list.push(...[...seen.values()].sort((a, b) => a.dd - b.dd));
  }
  const key = list.map((e) => e.p.title).join('|'); if (key === seenKey) return; seenKey = key;
  seenEl.innerHTML = list.map(({ p }) => `<div>${p.title} · ${money(p.cents)}</div>`).join(''); seenEl.style.display = list.length ? 'block' : 'none';
}
function render() { renderer.render(scene, camera); if (openItem) renderPreview(); drawMap(); }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

if (CAPTURE) {
  window.__startTour = startTour;
  window.__advance = (dt, n = 1) => { for (let i = 0; i < n; i++) update(dt); render(); return !!(tour && tour.done); };
  window.__skip = (dt, n) => { for (let i = 0; i < n; i++) update(dt); return tour ? tour.i : -1; };
  update(0); render();
} else {
  if (loading) openShop();
  let last = performance.now();
  const frame = (now) => { const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)) || 0; last = now; twinkleTime.value = now / 1000; spinPreview(dt); if ((lazyTick = (lazyTick + 1) % 20) === 0 && lazy.length) loadNearby(); if (loading || shopOpen) { shopViews?.frame(); if (openItem) renderPreview(); } else { update(dt); games?.update(dt, now); render(); } requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  if (params.has('tour')) startTour();
}
games = initGames({ player, setMode, houses, shoppables, scene, camera, canvas, toast, renderCart, openItemRef: () => openItem });
if (params.has('ad')) modelsReady.then(() => import({ 2: './ad2.js', 3: './ad3.js' }[params.get('ad')] || './ad.js')).then((m) => (m.startAd3 || m.startAd2 || m.startAd)({ player, houses, shoppables, scene, camera, setMode, params, setCam: (f) => { adCam = f; } })).then((tick) => { const t0 = tickModels; tickModels = (dt) => { t0(dt); tick(dt); }; }).catch((e) => console.error('ad mode', e));
window.__debug = { player, setMode, houses, shoppables, openCard, FRONT_Z, world, scene, loadAll: () => Promise.all(lazy.splice(0).map((e) => e.load())) };
