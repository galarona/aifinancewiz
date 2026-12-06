// Golden-ticket hunt, prize spinner, puzzles, wishlist sharing and "share this spot" links.
// Everything is client-side (localStorage); see IDEAS.md for ways to enforce single winners with a tiny backend.
import * as THREE from 'three';
import { catalog, money } from './products.js';
import { WISH, XMAS } from './site.js';
import { makeBursts } from './fx.js';
import { logger } from './logger.js';

// Hunt settings. A visit's start time picks a 15-minute slot; the slot seeds which stores hide a ticket and where.
export const HUNT = {
  slotMinutes: 15, chance: 0.5, minCents: 500, maxCents: 2500,
  api: 'https://script.google.com/macros/s/AKfycbyo3jaUDtsaXz3_I_ciFQB77oKCdBKpyF_P3G6-x5OTlrlFkya00slDvClAuezzZTQi/exec', // Apps Script web-app URL (backend/golden-ticket/Code.gs). Blank = local-only hunt. One winner per store per day when set.
};
const LS = globalThis.localStorage, today = () => new Date().toISOString().slice(0, 10);
const get = (k, d) => { try { return JSON.parse(LS.getItem('shop3d.' + k)) ?? d; } catch { return d; } };
const set = (k, v) => LS.setItem('shop3d.' + k, JSON.stringify(v));
export const credit = () => get('credit', 0);
function addCredit(cents, why) { set('credit', credit() + cents); const h = get('creditLog', []); h.unshift({ cents, why, t: Date.now() }); set('creditLog', h.slice(0, 30)); }
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = (seed) => () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x6d2b79f5 >>> 0) / 4294967296);
export const wishlist = () => get('wish', []);
const daily = (k, max) => { const d = get('daily.' + k, {}); return d.day === today() ? d : { day: today(), n: 0, max }; };
const useDaily = (k, max) => { const d = daily(k, max); d.n++; set('daily.' + k, d); };

const css = `
.gbtn{position:fixed;z-index:6;top:calc(110px + env(safe-area-inset-top));width:44px;height:44px;border-radius:22px;border:0;display:flex;align-items:center;justify-content:center;color:#1d1d1f;cursor:pointer;padding:0}
#gm{position:fixed;inset:0;z-index:30;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center;font:14px -apple-system,system-ui,sans-serif}
#gm .box{background:#fff;border-radius:18px;width:min(420px,94vw);max-height:88vh;overflow:auto;padding:14px 16px 18px;box-shadow:0 10px 40px rgba(0,0,0,.35)}
#gm .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}#gm .tabs button,#gm .b{border:0;border-radius:10px;padding:8px 12px;background:#f0f0f3;font:600 14px inherit;cursor:pointer}
#gm .tabs button.on,#gm .b.p{background:#1d1d1f;color:#fff}#gm h3{margin:6px 0}#gm .m{color:#666;font-size:13px}#gm .gold{color:#a77b00;font-weight:700}
#gm ul{padding-left:18px;margin:6px 0}#gm li{margin:3px 0}#gm input{border:1px solid #ccc;border-radius:8px;padding:8px;font:inherit;width:100%;box-sizing:border-box;margin:6px 0}
#gm .x{float:right;border:0;background:none;font-size:22px;cursor:pointer}#wheelWrap{position:relative;width:260px;height:260px;margin:8px auto}
#wheel{width:260px;height:260px;transition:transform 4.2s cubic-bezier(.12,.7,.15,1)}#wheelWrap:after{content:'';position:absolute;left:50%;top:-6px;margin-left:-11px;border:11px solid transparent;border-top:20px solid #1d1d1f}
#gm .opts{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}#ticketFx{position:fixed;inset:0;z-index:31;display:none;align-items:center;justify-content:center;pointer-events:none}
#ticketFx>div{background:linear-gradient(135deg,#ffe27a,#d4a017 60%,#fff3b0);border-radius:14px;padding:22px 30px;font:800 22px -apple-system,system-ui,sans-serif;color:#5a3d00;box-shadow:0 10px 40px rgba(0,0,0,.4);text-align:center}
#ticketFx .tk3w{perspective:700px;width:170px;height:86px;margin:0 auto 14px}#ticketFx .tk3{width:100%;height:100%;position:relative;transform-style:preserve-3d;animation:tkspin 2.6s linear infinite}
#ticketFx .tk3 i{position:absolute;inset:0;border-radius:8px;background:linear-gradient(120deg,#fff6c2,#f1c232 35%,#b8860b 62%,#ffe27a);border:2px dashed #7a5300;outline:4px solid #f7d250;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;align-items:center;justify-content:center;font:900 16px/1.15 Georgia,serif;font-style:normal;color:#5a3d00;letter-spacing:1px;box-shadow:0 8px 18px rgba(0,0,0,.35)}#ticketFx .tk3 i+i{transform:rotateY(180deg)}
@keyframes tkspin{from{transform:rotateX(14deg) rotateY(0)}to{transform:rotateX(14deg) rotateY(360deg)}}`;
const TK3 = '<div class="tk3w"><div class="tk3"><i>GOLDEN<br>TICKET</i><i>&#9733; ADMIT ONE &#9733;</i></div></div>';

export function initGames({ player, setMode, houses, shoppables, scene, camera, canvas, toast, renderCart, openItemRef }) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };
  const icon = (p) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const bPlay = el(`<button class="card gbtn" aria-label="Games and credit" style="right:calc(64px + env(safe-area-inset-right))">${icon('<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1s4 1 6 1c2 0 6 2 6-1s-4-3-6 1"/>')}</button>`);
  const bSpot = el(`<button class="card gbtn" aria-label="Share this spot" style="right:calc(116px + env(safe-area-inset-right))">${icon('<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>')}</button>`);
  const gm = el(`<div id="gm"><div class="box"><button class="x" aria-label="Close">×</button><div class="tabs"></div><div class="body"></div></div></div>`);
  const fx = el(`<div id="ticketFx"><div></div></div>`);
  document.body.append(bPlay, bSpot, gm, fx);
  const body = gm.querySelector('.body'), tabsEl = gm.querySelector('.tabs');
  gm.querySelector('.x').onclick = () => { gm.style.display = 'none'; }; gm.onclick = (e) => { if (e.target === gm) gm.style.display = 'none'; };
  const refresh = () => { renderCart(); };

  // ---------- share links ----------
  async function shareUrl(url, title) {
    try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { prompt('Copy this link', url); }
  }
  const base = () => location.origin + location.pathname;
  bSpot.onclick = () => shareUrl(`${base()}${location.search}#at=${player.x.toFixed(2)},${player.z.toFixed(2)},${player.yaw.toFixed(3)},${player.pitch.toFixed(3)}`, 'Meet me here in the 3D shop');
  const at = /#at=([-\d.]+),([-\d.]+),([-\d.]+),([-\d.]+)/.exec(location.hash);
  if (at) { [player.x, player.z, player.yaw, player.pitch] = at.slice(1).map(Number); setMode('walk'); }

  // ---------- golden tickets ----------
  let start = +sessionStorage.getItem('shop3d.start'); if (!start) { start = Date.now(); sessionStorage.setItem('shop3d.start', start); }
  const slot = Math.floor(start / (HUNT.slotMinutes * 60000)), claimed = () => get('tickets', []);
  const tickets = [];
  const tGeo = new THREE.BoxGeometry(0.17, 0.09, 0.006), tMat = new THREE.MeshStandardMaterial({ color: 0xf2c94c, metalness: 0.85, roughness: 0.22, emissive: 0xb8860b, emissiveIntensity: 0.25 });
  // tucked upright behind the product, only its top edge and one corner peeking out
  const tuck = (m, it, b, dir, lift = 0) => {
    const fw = it.getWorldDirection(new THREE.Vector3()).setY(0); if (fw.lengthSq() < 1e-4) fw.set(0, 0, 1); fw.normalize();
    const c = b.getCenter(new THREE.Vector3()), back = Math.abs(fw.x) * (b.max.x - b.min.x) / 2 + Math.abs(fw.z) * (b.max.z - b.min.z) / 2 + 0.012, side = dir * Math.min(0.05, (b.max.x - b.min.x + b.max.z - b.min.z) / 8);
    m.position.set(c.x - fw.x * back + fw.z * side, Math.max(b.min.y + 0.045, b.max.y - 0.025) + lift, c.z - fw.z * back - fw.x * side);
    m.rotation.set(0, Math.atan2(fw.x, fw.z), side > 0 ? -0.18 : 0.18);
  };
  for (const h of houses) {
    const id = h.data.id, r = rng(hash(`${slot}:${id}`)), win = r() < HUNT.chance, k = `${slot}:${id}`;
    if (!win || claimed().includes(k)) { tickets.push({ id, name: h.data.name, has: win, found: win }); continue; }
    const pool = shoppables.filter((it) => it.userData.house === id).map((it) => ({ it, b: new THREE.Box3().setFromObject(it) })).filter(({ b }) => b.max.y < 2.1 && b.max.y > 0.3 && b.max.z < -8.3);
    if (!pool.length) continue;
    const { it, b } = pool[Math.floor(r() * pool.length)], m = new THREE.Mesh(tGeo, tMat);
    tuck(m, it, b, r() < 0.5 ? -1 : 1); m.userData.ticket = { k, id, item: it, cents: Math.round((HUNT.minCents + r() * (HUNT.maxCents - HUNT.minCents)) / 100) * 100, y: m.position.y };
    scene.add(m); tickets.push({ id, name: h.data.name, has: true, found: false, mesh: m });
  }
  let ready = !HUNT.api;
  if (HUNT.api) fetch(`${HUNT.api}?action=status`).then((r) => r.json()).then((s) => {
    const taken = new Set(s.claimed || []); if (s.scope === 'site' && taken.size) tickets.forEach((t) => taken.add(t.id));
    for (const t of tickets) if (taken.has(t.id) && t.has && !t.found) { if (t.mesh) scene.remove(t.mesh); t.mesh = null; t.taken = true; }
    ready = true;
  }).catch(() => { ready = true; });
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const fxb = XMAS ? makeBursts(scene) : null, fwd = new THREE.Vector3();
  const confetti = () => { if (!fxb) return; camera.getWorldDirection(fwd); fxb.confetti(camera.position.clone().addScaledVector(fwd, 0.9).add(new THREE.Vector3(0, 0.25, 0)), true); };
  const pop = (h) => { fx.firstChild.innerHTML = h; fx.style.display = 'flex'; setTimeout(() => { fx.style.display = 'none'; }, 3200); };
  async function claim(t) {
    const m = t.mesh, d = m.userData.ticket; scene.remove(m); t.mesh = null;
    const code = `GT-${slot.toString(36).toUpperCase()}-${hash(d.k + start).toString(36).slice(0, 5).toUpperCase()}`;
    if (HUNT.api) {
      let res; try { res = await (await fetch(`${HUNT.api}?action=claim&store=${d.id}&code=${code}&slot=${slot}`)).json(); } catch { res = null; }
      if (!res) { t.mesh = m; scene.add(m); toast("Couldn't reach the ticket desk. Try again in a moment."); return; }
      if (!res.ok) { t.taken = true; set('tickets', [...claimed(), d.k]); pop('So close!<div style="font-size:15px;font-weight:600;margin-top:6px">Someone already found today\'s ticket here.</div>'); return; }
    }
    t.found = true; set('tickets', [...claimed(), d.k]); logger.event('golden_ticket', { house: d.id, credit: d.cents / 100 }); addCredit(d.cents, `Golden ticket · ${t.name}`); refresh();
    confetti(); pop(`GOLDEN TICKET!<br>+${money(d.cents)} shopping credit<div style="font-size:13px;font-weight:600;margin-top:6px">Code ${code}</div>`);
  }
  const ray = new THREE.Raycaster();
  canvas.addEventListener('pointerup', (e) => {
    const live = tickets.filter((t) => t.mesh && t.mesh.visible); if (!live.length) return;
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
    const hit = ray.intersectObjects(live.map((t) => t.mesh), false)[0]; if (hit && hit.distance < 5) claim(live.find((t) => t.mesh === hit.object));
  });
  // ---------- ghosts: other live shoppers, shared through the Apps Script cache ----------
  const vid = sessionStorage.getItem('vid') || (() => { const v = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('vid', v); return v; })();
  const room = houses.map((h) => h.data?.id || h.id).join('-').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 60);
  const ghosts = new Map(); let gBusy = false, gNext = 0;
  const gMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9fb4d8, emissiveIntensity: 0.5, transparent: true, opacity: 0.42, depthWrite: false });
  const eMat = new THREE.MeshBasicMaterial({ color: 0x1d2633, transparent: true, opacity: 0.85 });
  const gBody = new THREE.CylinderGeometry(0.17, 0.3, 0.75, 18, 1, true), gHead = new THREE.SphereGeometry(0.19, 18, 12), gEye = new THREE.SphereGeometry(0.028, 8, 6);
  const noHit = () => {};
  function makeGhost() {
    const g = new THREE.Group(), b = new THREE.Mesh(gBody, gMat), h = new THREE.Mesh(gHead, gMat); b.position.y = 0.92; h.position.y = 1.36; g.add(b, h);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(gEye, eMat); e.position.set(sx * 0.07, 1.39, -0.17); g.add(e); }
    g.traverse((o) => { o.raycast = noHit; o.renderOrder = 5; }); g.userData.ph = Math.random() * 6; scene.add(g); return g;
  }
  async function pollGhosts() {
    gBusy = true;
    try {
      const r = await (await fetch(`${HUNT.api}?action=here&id=${vid}&room=${room}&x=${player.x.toFixed(2)}&z=${player.z.toFixed(2)}&r=${player.yaw.toFixed(2)}`)).json(), seen = new Set();
      if (!r.ghosts) gNext = Infinity;
      for (const [id, x, z, yaw] of r.ghosts || []) {
        seen.add(id); let g = ghosts.get(id);
        if (!g) { g = makeGhost(); g.position.set(x, 0, z); g.rotation.y = yaw; ghosts.set(id, g); }
        g.userData.to = [x, z, yaw];
      }
      for (const [id, g] of ghosts) if (!seen.has(id)) { scene.remove(g); ghosts.delete(id); }
    } catch { /* offline or quota: keep the last ghosts */ }
    gBusy = false;
  }
  function updateGhosts(dt, now) {
    if (HUNT.api && !gBusy && now > gNext && !document.hidden && !/capture|[?&]ad\b/.test(location.search)) { gNext = now + 4000; pollGhosts(); }
    const k = 1 - Math.exp(-1.5 * dt);
    for (const g of ghosts.values()) {
      const [x, z, yaw] = g.userData.to; g.position.x += (x - g.position.x) * k; g.position.z += (z - g.position.z) * k;
      g.position.y = 0.06 + Math.sin(now / 650 + g.userData.ph) * 0.06;
      g.rotation.y += Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y)) * k;
    }
  }
  function update(dt, now) {
    updateGhosts(dt, now); fxb?.tick(dt);
    for (const t of tickets) if (t.mesh) {
      const m = t.mesh, d = m.userData.ticket; m.visible = ready && shown(d.item); if (!m.visible) continue;
      if (Math.hypot(player.x - m.position.x, player.z - m.position.z) < 0.4) claim(t);
    }
  }

  // ---------- panel tabs ----------
  const tabs = { Hunt: hunt, Spin: spin, Puzzles: puzzles, Wishlist: wish, Credit: wallet };
  let cur = 'Hunt';
  function show(name) { cur = name; tabsEl.innerHTML = Object.keys(tabs).map((k) => `<button class="${k === name ? 'on' : ''}">${k}</button>`).join(''); [...tabsEl.children].forEach((b) => { b.onclick = () => show(b.textContent); }); body.innerHTML = ''; tabs[name](); gm.style.display = 'flex'; }
  bPlay.onclick = () => show(cur);
  function hunt() {
    const left = tickets.filter((t) => t.has && !t.found && !t.taken), mins = HUNT.slotMinutes, next = new Date((slot + 1) * mins * 60000);
    body.innerHTML = `<h3>Golden ticket hunt</h3><p class="m">You started shopping at ${new Date(start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. That time decides which stores hide a golden ticket this visit, and where.</p>
      <p><span class="gold">${left.length}</span> ticket${left.length === 1 ? '' : 's'} still hidden${left.length ? ' in: ' + left.map((t) => t.name).join(', ') : ''}. Each is worth ${money(HUNT.minCents)}–${money(HUNT.maxCents)} in shopping credit.${HUNT.api ? ' One ticket per store per day: the first shopper to find it wins, and it disappears for everyone else.' : ''}</p>
      <p class="m">Look closely behind products inside the stores for the edge of a gold ticket peeking out, then tap it. Open a new tab after ${next.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} for a new hunt.</p>`;
  }
  const SEG = [['$1', 100, 24], ['$5', 500, 10], ['Try again', 0, 18], ['$2', 200, 20], ['$10', 1000, 4], ['$3', 300, 16], ['Try again', 0, 18], ['$25', 2500, 1]];
  let wheelTurn = 0;
  function spin() {
    const d = daily('spin', 1), left = d.max - d.n;
    body.innerHTML = `<h3>Daily prize spinner</h3><p class="m">One free spin a day for shopping credit.</p><div id="wheelWrap"><canvas id="wheel" width="520" height="520"></canvas></div><div style="text-align:center"><button class="b p" id="spinGo" ${left > 0 ? '' : 'disabled'}>${left > 0 ? 'Spin' : 'Come back tomorrow'}</button><p id="spinRes" class="gold"></p></div>`;
    const c = body.querySelector('#wheel'), g = c.getContext('2d'), n = SEG.length, cols = ['#c8102e', '#f4efe4', '#1f5c3a', '#f2c94c'];
    SEG.forEach(([l], i) => { const a0 = -Math.PI / 2 + (i - 0.5) * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n; g.beginPath(); g.moveTo(260, 260); g.arc(260, 260, 250, a0, a1); g.fillStyle = cols[i % 4]; g.fill(); g.save(); g.translate(260, 260); g.rotate((a0 + a1) / 2); g.fillStyle = i % 4 === 1 || i % 4 === 3 ? '#1d1d1f' : '#fff'; g.font = '800 34px system-ui'; g.textAlign = 'right'; g.fillText(l, 232, 12); g.restore(); });
    g.beginPath(); g.arc(260, 260, 34, 0, 7); g.fillStyle = '#1d1d1f'; g.fill(); c.style.transform = `rotate(${wheelTurn}deg)`;
    body.querySelector('#spinGo').onclick = (e) => {
      e.target.disabled = true; useDaily('spin', 1); let w = Math.random() * SEG.reduce((s, x) => s + x[2], 0), i = 0; while ((w -= SEG[i][2]) > 0) i++;
      wheelTurn += 360 * 6 + ((360 - i * 360 / n) - (wheelTurn % 360) + 360) % 360; c.style.transform = `rotate(${wheelTurn}deg)`;
      setTimeout(() => { const [l, cents] = SEG[i]; if (cents) { addCredit(cents, 'Prize spinner'); refresh(); } body.querySelector('#spinRes').textContent = cents ? `You won ${l} in credit!` : 'No prize this time. Try again tomorrow.'; e.target.textContent = 'Come back tomorrow'; }, 4300);
    };
  }
  const WORDS = ['WREATH', 'ORNAMENT', 'GARLAND', 'LANTERN', 'ESPRESSO', 'CANDLE', 'PILLOW', 'BLANKET', 'REINDEER', 'NUTCRACKER', 'POINSETTIA', 'SNOWFLAKE', 'TUMBLER', 'BASKET', 'TEAPOT'];
  function puzzles() {
    const pq = daily('price', 3), wq = daily('word', 3), keys = Object.keys(catalog), r = Math.random;
    const p = catalog[keys[Math.floor(r() * keys.length)]], fake = (f) => Math.max(199, Math.round(p.cents * f / 100) * 100 - 1);
    const opts = [p.cents, fake(0.55 + r() * 0.2), fake(1.5 + r() * 0.5)].sort(() => r() - 0.5);
    const word = WORDS[Math.floor(r() * WORDS.length)]; let mix = word; while (mix === word) mix = [...word].sort(() => r() - 0.5).join('');
    body.innerHTML = `<h3>Guess the price</h3><p class="m">${pq.max - pq.n} of 3 left today · $1 credit each</p><p><b>${p.title}</b><br><span class="m">${p.brand}</span></p><div class="opts" id="pOpts">${opts.map((c) => `<button class="b" data-c="${c}">${money(c)}</button>`).join('')}</div><p id="pRes"></p>
      <h3>Unscramble the product</h3><p class="m">${wq.max - wq.n} of 3 left today · $1 credit each</p><p style="font:800 24px ui-monospace,monospace;letter-spacing:6px">${mix}</p><input id="wIn" placeholder="Your answer" autocomplete="off"><button class="b p" id="wGo">Check</button> <button class="b" id="pNext">New puzzles</button><p id="wRes"></p>`;
    body.querySelectorAll('#pOpts button').forEach((b) => { b.onclick = () => {
      if (daily('price', 3).n >= 3) { body.querySelector('#pRes').textContent = 'No price rounds left today.'; return; }
      useDaily('price', 3); body.querySelectorAll('#pOpts button').forEach((x) => { x.disabled = true; if (+x.dataset.c === p.cents) x.classList.add('p'); });
      const ok = +b.dataset.c === p.cents; if (ok) { addCredit(100, 'Price guess'); refresh(); } body.querySelector('#pRes').textContent = ok ? 'Correct! +$1.00 credit' : `It's ${money(p.cents)}.`;
    }; });
    body.querySelector('#wGo').onclick = () => {
      const res = body.querySelector('#wRes'); if (daily('word', 3).n >= 3) { res.textContent = 'No word rounds left today.'; return; }
      useDaily('word', 3); const ok = body.querySelector('#wIn').value.trim().toUpperCase() === word; if (ok) { addCredit(100, 'Word puzzle'); refresh(); }
      res.textContent = ok ? 'Correct! +$1.00 credit' : `It was ${word}.`; body.querySelector('#wGo').disabled = true;
    };
    body.querySelector('#pNext').onclick = puzzles;
  }
  function wish() {
    const w = wishlist().filter((k) => catalog[k]), name = get('wishName', '');
    body.innerHTML = `<h3>My wishlist</h3><p class="m">Tap the heart on any product card to add it. Share the link and friends walk through a wishlist house filled with your picks.</p>
      ${w.length ? `<ul>${w.map((k) => `<li>${catalog[k].title} · ${money(catalog[k].cents)} <button class="b" data-k="${k}" style="padding:2px 8px">Remove</button></li>`).join('')}</ul>` : '<p class="m">No items yet.</p>'}
      <input id="wName" placeholder="Your name (shown on the house)" value="${name.replace(/"/g, '')}"><div class="opts"><button class="b p" id="wShare" ${w.length ? '' : 'disabled'}>Share wishlist</button><button class="b" id="wOpen" ${w.length ? '' : 'disabled'}>Open my wishlist house</button></div>`;
    body.querySelectorAll('li button').forEach((b) => { b.onclick = () => { set('wish', wishlist().filter((k) => k !== b.dataset.k)); wish(); }; });
    const url = () => { const n = body.querySelector('#wName').value.trim(); set('wishName', n); return `${base()}?wish=${w.join('.')}${n ? '&for=' + encodeURIComponent(n) : ''}`; };
    body.querySelector('#wShare').onclick = () => shareUrl(url(), 'My wishlist house');
    body.querySelector('#wOpen').onclick = () => { location.href = url(); };
  }
  function wallet() {
    const log = get('creditLog', []);
    body.innerHTML = `<h3>Shopping credit: <span class="gold">${money(credit())}</span></h3><p class="m">Credit comes off your cart total in the app. It's stored on this device.</p>${log.length ? `<ul>${log.map((l) => `<li>+${money(l.cents)} · ${l.why} <span class="m">${new Date(l.t).toLocaleDateString()}</span></li>`).join('')}</ul>` : '<p class="m">Win credit from golden tickets, the spinner and puzzles.</p>'}`;
  }

  // ---------- wishlist heart on the product card ----------
  const row = document.querySelector('#panel .row'), heart = el('<button id="wishB" aria-label="Add to wishlist">♡ Wishlist</button>');
  row.insertBefore(heart, row.children[1]);
  const paint = (k) => { const on = wishlist().includes(k); heart.textContent = on ? '♥ On wishlist' : '♡ Wishlist'; heart.style.color = on ? '#c8102e' : ''; };
  heart.onclick = () => { const it = openItemRef(); if (!it) return; const k = it.userData.key, w = wishlist(); set('wish', w.includes(k) ? w.filter((x) => x !== k) : [...w, k]); paint(k); toast(w.includes(k) ? 'Removed from wishlist' : 'Added to wishlist'); };
  if (WISH) toast(`${WISH.who ? WISH.who + "'s" : 'A'} wishlist: tap any item to buy it as a gift`);
  // Tour preview: a ticket that only shows the win pop-up, labelled as a demo (no credit, no claim).
  const demoTicket = (it) => { if (!it) return null; const m = new THREE.Mesh(tGeo, tMat); tuck(m, it, new THREE.Box3().setFromObject(it), 1, 0.03); scene.add(m); return m; };
  const demoClear = (m) => m && scene.remove(m);
  const demoClaim = (m) => { demoClear(m); confetti(); pop(TK3 + 'GOLDEN TICKET!<br>+$10 shopping credit<div style="font-size:14px;font-weight:700;margin-top:8px">Just a demo: this tour ticket adds no credit.</div><div style="font-size:12px;font-weight:600;margin-top:4px">Real tickets hide behind products in each store.</div>'); };
  return { update, onCard: (it) => paint(it.userData.key), demoTicket, demoClaim, demoClear };
}
