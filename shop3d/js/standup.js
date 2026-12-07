// Stand-up comedy night: a husky at the mic roasts Jensen Huang for asking AI before every decision.
// Separate page (standup.html), iPhone portrait. Options: &voice=0 (captions only), &auto (start without a tap).
import { FRAME } from './frame.js';
import * as THREE from 'three';
import { dot, makeBursts } from './fx.js';
import { makePuppy } from './assets.js';

const q = new URLSearchParams(location.search);
const W = () => innerWidth, H = () => innerHeight;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W(), H(), false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07060a); scene.fog = new THREE.Fog(0x07060a, 9, 22);
const camera = new THREE.PerspectiveCamera(50, W() / H(), 0.05, 80);
addEventListener('resize', () => { renderer.setSize(W(), H(), false); camera.aspect = W() / H(); camera.updateProjectionMatrix(); });
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (k) => k * k * (3 - 2 * k), rnd = (a, b) => a + Math.random() * (b - a);
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; };
const cyl = (r1, r2, h, m, x, y, z, s = 20) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, s), m); c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; scene.add(c); return c; };
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// ---------- the club ----------
const brick = tex(512, 512, (g, w, h) => { g.fillStyle = '#2a1712'; g.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 9; c++) { const x = c * 64 - (r % 2) * 32, y = r * 32; g.fillStyle = `hsl(${8 + Math.random() * 10},${38 + Math.random() * 15}%,${22 + Math.random() * 12}%)`; g.fillRect(x + 2, y + 2, 60, 28); } });
brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(4, 2);
box(14, 7, 0.3, M(0xffffff, { map: brick, roughness: 1 }), 0, 3.5, -4.2);
const wood = tex(256, 256, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = `hsl(28,${40 + Math.random() * 10}%,${18 + Math.random() * 8}%)`; g.fillRect(0, i * 16, w, 15); } });
wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(3, 2);
box(9, 0.6, 4.4, M(0xffffff, { map: wood, roughness: 0.6 }), 0, 0.3, -2);
box(9, 0.06, 0.06, M(0xd8b04a, { metalness: 0.8, roughness: 0.3 }), 0, 0.6, 0.2);
box(30, 0.05, 20, M(0x120d0d, { roughness: 0.95 }), 0, 0, 7);
// curtains: folded red velvet on both sides and a valance on top
const velvet = M(0x8e0e1c, { roughness: 0.9 });
for (const s of [-1, 1]) for (let i = 0; i < 9; i++) cyl(0.2, 0.2, 6.6, velvet, s * (3.3 + i * 0.3), 3.3, -3.7 + (i % 2) * 0.1, 10);
for (let i = 0; i < 30; i++) cyl(0.18, 0.18, 1.1, velvet, -6 + i * 0.42, 6.4, -3.4 + (i % 2) * 0.08, 10);
// neon sign
const neon = tex(1024, 256, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, w, h); g.font = '900 120px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#ff3aa8'; g.shadowBlur = 30; g.strokeStyle = '#ff7ac8'; g.lineWidth = 8; g.strokeText('COMEDY NIGHT', w / 2, h / 2); g.shadowBlur = 0; g.fillStyle = '#ffe2f2'; g.fillText('COMEDY NIGHT', w / 2, h / 2); });
const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: neon, transparent: true, toneMapped: false })); sign.position.set(0, 4.6, -4.03); scene.add(sign);
// stool, water glass, mic stand
const steel = M(0x222226, { metalness: 0.9, roughness: 0.3 });
cyl(0.24, 0.24, 0.06, M(0x6b1f1f), 1.15, 1.42, -1.7); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, l = cyl(0.018, 0.018, 0.85, steel, 1.15 + Math.cos(a) * 0.14, 1.0, -1.7 + Math.sin(a) * 0.14, 8); l.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); }
cyl(0.04, 0.035, 0.14, new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.45, roughness: 0.05 }), 1.15, 1.52, -1.7, 16);
cyl(0.18, 0.2, 0.03, steel, 0, 0.62, -0.25); cyl(0.014, 0.014, 0.75, steel, 0, 1.0, -0.25, 8);
const boom = new THREE.Group(); boom.position.set(0, 1.36, -0.25); boom.rotation.x = -0.75; scene.add(boom);
{ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), steel); p.position.y = 0.16; boom.add(p); const mic = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), M(0x9a9aa2, { metalness: 0.8, roughness: 0.45 })); mic.position.y = 0.34; boom.add(mic); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.14, 12), M(0x111111)); h.position.y = 0.26; boom.add(h); }
// lights
scene.add(new THREE.HemisphereLight(0x6a5a8a, 0x100808, 0.35));
const spot = new THREE.SpotLight(0xfff1d6, 0, 14, 0.32, 0.45, 1.2); spot.position.set(0, 7.5, 3.2); spot.target.position.set(0, 0.6, -1.0); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); scene.add(spot, spot.target);
const fill = new THREE.PointLight(0xff4a7a, 0, 9, 1.6); fill.position.set(-3, 3, -1); scene.add(fill);
const fill2 = new THREE.PointLight(0x4a7aff, 0, 9, 1.6); fill2.position.set(3, 3, -1); scene.add(fill2);
const beam = new THREE.Mesh(new THREE.ConeGeometry(1.25, 7, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
beam.position.set(0, 4.1, 1.1); beam.rotation.x = -0.6; scene.add(beam);
const pool = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), new THREE.MeshBasicMaterial({ map: dot(), color: 0xfff0c8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.61, -1.0); scene.add(pool);
// dust motes in the spotlight
const mp = new Float32Array(240 * 3); for (let i = 0; i < 240; i++) { mp[i * 3] = rnd(-1, 1); mp[i * 3 + 1] = rnd(0.7, 5); mp[i * 3 + 2] = rnd(-1.5, 2); }
const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(mp, 3)), new THREE.PointsMaterial({ map: dot(), size: 0.035, color: 0xfff2d0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(motes);

// ---------- audience: seated silhouettes at little candle-lit tables ----------
const crowd = [], skins = [0xf1c7a6, 0xd9a07a, 0xa86b45, 0x6e4426, 0xe8b894], tops = [0x2b3a55, 0x4a2330, 0x2f4a3a, 0x3a3a3a, 0x5a4a2a, 0x262640, 0x553040], hairs = [0x1a1210, 0x3b2516, 0x6b4a2a, 0xb08850, 0x222222];
const candles = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
  if (r === 0 && (c === 3)) continue;
  const x = (c - 3) * 1.05 + (r % 2) * 0.45 + rnd(-0.1, 0.1), z = 1.9 + r * 1.35 + rnd(-0.1, 0.1), g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 10), M(tops[(r * 7 + c) % tops.length])); body.position.y = 0.78; body.scale.z = 0.75; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), M(skins[(r * 3 + c) % skins.length], { roughness: 0.6 })); head.position.y = 1.3; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.137, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), M(hairs[(r + c * 2) % hairs.length], { roughness: 1 })); hair.rotation.x = 0.35; head.add(hair);
  const hands = []; for (const s of [-1, 1]) { const hnd = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M(skins[(r * 3 + c) % skins.length])); hnd.position.set(s * 0.12, 0.95, -0.2); g.add(hnd); hands.push(hnd); }
  crowd.push({ g, head, hands, ph: Math.random() * 6, k: 0 });
  if (c % 2 === 0) { cyl(0.32, 0.32, 0.04, M(0x1a1414, { roughness: 0.4 }), x + 0.5, 0.74, z - 0.35, 18); cyl(0.03, 0.05, 0.72, steel, x + 0.5, 0.36, z - 0.35, 8); candles.push(V(x + 0.5, 0.84, z - 0.35)); }
}
const cg = new THREE.Points(new THREE.BufferGeometry().setFromPoints(candles), new THREE.PointsMaterial({ map: dot(), size: 0.22, color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(cg);
for (const p of candles.filter((_, i) => i % 3 === 0)) { const l = new THREE.PointLight(0xff9a40, 0.6, 2.2, 2); l.position.copy(p).add(V(0, 0.1, 0)); scene.add(l); }

// ---------- the comedian ----------
const dog = await makePuppy('husky.glb', 0.95);
let head = null, neck = null, tail = null, bow = null;
if (dog) {
  dog.root.position.set(0, 0.6, -1.1); scene.add(dog.root);
  dog.model.traverse((o) => { if (o.isBone && o.name === 'Head') head = o; if (o.isBone && o.name === 'Neck3') neck = o; if (o.isBone && o.name === 'Tail2') tail = o; });
  const red = M(0xd4202c, { roughness: 0.5 }); bow = new THREE.Group(); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.09, 4), red); w.rotation.z = s * Math.PI / 2; w.position.x = s * 0.045; bow.add(w); } bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), red)); scene.add(bow);
}

// ---------- UI ----------
const st = document.createElement('style');
st.textContent = `.su{position:fixed;z-index:10;pointer-events:none;font-family:system-ui,-apple-system,sans-serif}
.su-sub{left:6vw;right:16vw;bottom:24vh;text-align:center;font:900 6.2vw/1.18 system-ui,sans-serif;color:#fff;text-shadow:0 0 .6vw #000,0 .3vw 0 #000,0 -.2vw 0 #000,.2vw 0 0 #000,-.2vw 0 0 #000;opacity:0;transition:opacity .15s}
.su-sub.on{opacity:1}.su-sub i{font-style:normal;color:#ffe27a}
.su-title{left:0;right:0;top:12vh;text-align:center;color:#fff;opacity:0;transform:scale(.8);transition:all .5s cubic-bezier(.3,1.6,.5,1)}
.su-title.on{opacity:1;transform:none}.su-title b{display:block;font:900 12vw/1 system-ui,sans-serif;color:#ff7ac8;text-shadow:0 0 3vw #ff3aa8}.su-title span{font:700 5vw/1.6 system-ui,sans-serif}
.su-tag{left:6vw;top:7vh;background:#fff;color:#111;font:800 4vw/1 system-ui,sans-serif;padding:1.6vw 3vw;border-radius:2vw;transform:rotate(-3deg);opacity:0;transition:opacity .3s}.su-tag.on{opacity:1}
.su-rim{left:50%;top:40vh;transform:translate(-50%,-50%) scale(.3) rotate(-8deg);font:900 9vw/1 system-ui,sans-serif;color:#ffe27a;text-shadow:0 .5vw 0 #000;opacity:0;transition:all .25s cubic-bezier(.3,1.9,.5,1)}.su-rim.on{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-8deg)}
.su-end{inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(0,0,0,.6);color:#fff;opacity:0;transition:opacity .6s;text-align:center}.su-end.on{opacity:1}
.su-end b{font:900 9vw/1.1 system-ui,sans-serif}.su-end span{margin-top:3vw;font:900 6vw/1 system-ui,sans-serif;background:#d4202c;padding:3vw 6vw;border-radius:99px}
.su-start{inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);color:#fff;font:800 6vw system-ui,sans-serif;pointer-events:auto;cursor:pointer}`.replace(/(\d*\.?\d+)v([wh])\b/g, 'calc($1 * var(--v$2, 1v$2))');
document.head.append(st);
const div = (cls, html = '') => { const d = document.createElement('div'); d.className = 'su ' + cls; d.innerHTML = html; document.body.append(d); return d; };
const sub = div('su-sub'), title = div('su-title', '<b>COMEDY NIGHT</b><span>Biscuit the Husky</span>'), tag = div('su-tag', 'Tonight: AI advice for CEOs'), rim = div('su-rim', 'ba-dum-tss!'), end = div('su-end', '<b>Biscuit, everybody!</b><span>waveshops.com</span>');

// ---------- sound: rimshot, applause, room tone ----------
let ac = null, out = null, noise = null;
const audioInit = () => { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = 0.8; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ac.resume(); };
const hit = (t, v, a, d, type, f, qv = 1) => { if (!ac) return; const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = qv;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + a + d + 0.05); };
const tom = (t, f, v) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.25); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.35); };
const rimshot = () => { if (!ac) return; const t = ac.currentTime + 0.02; tom(t, 220, 0.5); hit(t, 0.35, 0.002, 0.12, 'bandpass', 1800); tom(t + 0.16, 160, 0.5); hit(t + 0.16, 0.35, 0.002, 0.12, 'bandpass', 1600); hit(t + 0.36, 0.3, 0.003, 1.4, 'highpass', 6000); };
const applause = (dur = 2.4, v = 0.12) => { if (!ac) return; const t0 = ac.currentTime; for (let i = 0; i < dur * 90; i++) { const t = t0 + Math.random() * dur, fade = 1 - (t - t0) / dur; hit(t, v * (0.4 + 0.6 * fade) * rnd(0.5, 1), 0.002, rnd(0.02, 0.05), 'bandpass', rnd(900, 2600), 1.2); } hit(t0, v * 0.6, 0.2, dur, 'bandpass', 1400, 0.4); };

// ---------- the set ----------
const SET = [
  ['Hi everybody, I\'m Biscuit.', 'Yes, a dog doing comedy.', 'Relax, I\'m house-trained. Mostly.', 0],
  ['So, Jensen Huang. Runs NVIDIA.', 'He makes the chips that power every AI on the planet.', 'And every morning he asks that AI: what should I wear today?', 'And the AI says: Jensen. The leather jacket. It is always the leather jacket.', 1],
  ['Before every big decision, he asks his AI for the facts.', 'Should we build a bigger chip? Yes.', 'Should we build an even bigger chip? Yes.', 'Should I take a day off? Error. Question not found.', 1],
  ['His AI reads him the news every morning.', 'Good news, Jensen. NVIDIA stock is up.', 'Why? Because everybody is buying AI.', 'Who makes the AI chips? You do.', 'That is not news, buddy. That is a mirror.', 1],
  ['He asked his AI: what is the most important fact I need today?', 'It said: your GPUs are sold out.', 'He said: I MAKE the GPUs!', 'It said: then you should probably know they are sold out.', 1],
  ['He asked AI to cater a company party.', 'It ordered ten thousand chips.', 'Potato chips.', 'Honestly? Best party they ever had.', 1],
  ['I asked an AI for advice once.', 'It said: Biscuit, stop chasing your tail.', 'Jensen asked the same AI. It said: buy more tails. Demand is through the roof.', 1],
  ['But I get it, Jensen. I make decisions without AI.', 'Treat? Yes. Walk? Yes. Bath?', 'Let me check with my AI and get back to you.', 1],
  ['You have been a great crowd. I\'m Biscuit!', 'Tip your waiter, and give your human a treat.', 0],
];
const voiceOn = q.get('voice') !== '0' && 'speechSynthesis' in window;
let voice = null; const pickVoice = () => { const vs = speechSynthesis.getVoices(); voice = vs.find((v) => /en-US/.test(v.lang) && /Samantha|Aaron|Google US|Alex|Fred/i.test(v.name)) || vs.find((v) => /^en/.test(v.lang)) || null; };
if (voiceOn) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
let talking = false, punch = 0, cheer = 0;
const speak = (text) => new Promise((res) => {
  const words = text.split(' '); sub.innerHTML = words.map((w, i) => `<span data-i="${i}">${w}</span>`).join(' '); sub.classList.add('on'); talking = true;
  const done = () => { talking = false; res(); }, est = 0.45 + words.length * 0.33;
  if (!voiceOn) { let i = 0; const tm = setInterval(() => { sub.querySelectorAll('span').forEach((s) => { s.style.color = +s.dataset.i === i ? '#ffe27a' : ''; }); if (++i > words.length) clearInterval(tm); }, est * 1000 / words.length); return setTimeout(done, est * 1000); }
  const u = new SpeechSynthesisUtterance(text.replace(/MAKE/g, 'make')); if (voice) u.voice = voice; u.rate = 1.04; u.pitch = 1.35;
  let ci = 0; const starts = []; words.reduce((p, w) => { starts.push(p); return p + w.length + 1; }, 0);
  u.onboundary = (e) => { while (ci + 1 < starts.length && starts[ci + 1] <= e.charIndex) ci++; sub.querySelectorAll('span').forEach((s) => { s.style.color = +s.dataset.i === ci ? '#ffe27a' : ''; }); };
  let fin = false; const f = () => { if (!fin) { fin = true; done(); } }; u.onend = f; u.onerror = f; setTimeout(f, (est * 2 + 3) * 1000); speechSynthesis.speak(u);
});

// camera shots
let shotFn = null, shotT = 0, shotDur = 1;
const shot = (fn, dur = 6) => { shotFn = fn; shotT = 0; shotDur = dur; };
const look = V(0, 0, 0);
const SHOTS = {
  wide: (k) => [V(0.3 - 0.6 * k, 2.4 - 0.2 * k, 9.5 - 1.2 * k), V(0, 1.4, -1.6), 46],
  medium: (k) => [V(0.55 - 0.25 * k, 1.45, 2.6 - 0.4 * k), V(0, 1.2, -1.1), 46],
  close: (k) => [V(0.2, 1.35, 1.25 - 0.25 * k), V(0, 1.2, -1.1), 42],
  side: (k) => [V(-2.6 + 0.4 * k, 1.5, 0.9), V(0, 1.15, -1.1), 46],
  crowd: (k) => [V(0.8 - 1.6 * k, 1.9, -0.4), V(0, 1.1, 4.5), 55],
  over: (k) => [V(-0.4 + 0.3 * k, 1.25, 4.2 - 0.3 * k), V(0, 1.2, -1.1), 34],
};
shot(SHOTS.wide, 8);

let lights = 0, T = 0;
async function run() {
  shot(SHOTS.wide, 9); await wait(0.6); lights = 1; applause(3.2, 0.14); cheer = 3; title.classList.add('on'); await wait(2.6); title.classList.remove('on'); tag.classList.add('on');
  const cams = ['medium', 'side', 'over', 'medium', 'side', 'over', 'medium', 'side'];
  for (let j = 0; j < SET.length; j++) {
    const lines = SET[j].slice(0, -1), isJoke = SET[j][SET[j].length - 1];
    for (let i = 0; i < lines.length; i++) {
      const last = i === lines.length - 1;
      if (i === 0) shot(SHOTS[j === 0 ? 'medium' : cams[j % cams.length]], 9); else if (last && isJoke) shot(SHOTS.close, 4);
      await speak(lines[i]); await wait(last ? 0.15 : 0.12);
    }
    sub.classList.remove('on');
    if (isJoke) { punch = 1; rimshot(); rim.classList.add('on'); await wait(0.5); shot(SHOTS[j % 2 ? 'crowd' : 'wide'], 3); applause(2.2, 0.12); cheer = 2.2; await wait(0.9); rim.classList.remove('on'); await wait(1.2); }
    else await wait(0.4);
    if (j === 1) tag.classList.remove('on');
  }
  shot(SHOTS.wide, 6); applause(4, 0.16); cheer = 4; fx.confetti(V(0, 3.2, -0.6)); fx.confetti(V(-1.5, 3, -0.4)); fx.confetti(V(1.5, 3, -0.4)); await wait(1.4); end.classList.add('on');
}
const fx = makeBursts(scene);

const start = () => { audioInit(); run(); };
if (q.has('auto')) start(); else { const s = div('su-start', 'Tap to start the show'); s.onclick = () => { s.remove(); start(); }; }

// ---------- loop ----------
const clock = new THREE.Clock(), tmp = V(0, 0, 0);
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta()); T += dt;
  shotT += dt; const [p, l, fov] = shotFn(ease(clamp(shotT / shotDur, 0, 1)));
  camera.position.copy(p).add(tmp.set(Math.sin(T * 0.7) * 0.02, Math.sin(T * 0.9) * 0.015, 0)); look.copy(l); camera.lookAt(look); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const L = (lights += 0) ? clamp(spot.intensity / 260 + dt * 0.8, 0, 1) : 0;
  spot.intensity = 260 * L; fill.intensity = fill2.intensity = 6 * L; beam.material.opacity = 0.07 * L; pool.material.opacity = 0.55 * L; motes.material.opacity = 0.6 * L;
  for (let i = 0; i < mp.length; i += 3) { mp[i + 1] += dt * 0.05; if (mp[i + 1] > 5) mp[i + 1] = 0.7; mp[i] += Math.sin(T + i) * dt * 0.02; } motes.geometry.attributes.position.needsUpdate = true;
  sign.material.opacity = 0.85 + 0.15 * Math.sin(T * 23) * (Math.sin(T * 0.7) > 0.95 ? 1 : 0.1);
  cheer = Math.max(0, cheer - dt); punch = Math.max(0, punch - dt * 2);
  for (const C of crowd) { const on = cheer > 0 ? 1 : 0; C.k += (on - C.k) * Math.min(1, dt * 6);
    C.head.position.y = 1.3 + Math.abs(Math.sin(T * 9 + C.ph)) * 0.05 * C.k; C.head.rotation.z = Math.sin(T * 0.5 + C.ph) * 0.08;
    C.hands.forEach((hn, i) => { const clap = Math.sin(T * 16 + C.ph) * 0.5 + 0.5; hn.position.set((i ? 1 : -1) * (0.04 + 0.08 * clap * C.k + 0.08 * (1 - C.k)), 0.95 + 0.35 * C.k, -0.2 - 0.05 * C.k); }); }
  if (dog) { dog.mixer.update(dt);
    if (head) { head.rotation.x += talking ? Math.sin(T * 14) * 0.12 + 0.05 : 0; head.rotation.z += talking ? Math.sin(T * 3.1) * 0.12 : punch * 0.3; }
    if (tail) tail.rotation.y += Math.sin(T * (cheer > 0 ? 18 : 6)) * (cheer > 0 ? 0.6 : 0.25);
    dog.root.position.y = 0.6 + (cheer > 0 ? Math.abs(Math.sin(T * 8)) * 0.05 : 0);
    if (neck && bow) { dog.model.updateMatrixWorld(true); neck.getWorldPosition(bow.position); bow.position.z += 0.12; bow.position.y -= 0.08; } }
  fx.tick(dt);
  renderer.render(scene, camera);
});
if (FRAME) document.body.style.background = '#000';
