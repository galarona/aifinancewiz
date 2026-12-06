// Ad 2 (?ad=2): a cinematic trailer for the Christmas shop. Drone fly-in under the snowy peaks, vertigo shot,
// push through the doors, crane up to the ceiling, glowing product close-ups with price tags, a golden ticket
// with confetti, a whip-pan montage, a fireworks finale, falling snow, a synthesized jingle and a voiceover.
// &voice=0 no voiceover, &music=0 no music, &auto starts without the tap screen (browsers need a tap for sound).
import * as THREE from 'three';
import { money } from './products.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const smooth = (a, b, k) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const CSS = `body.ad>*:not(#c):not(.ad-ui):not(script):not(#loader){display:none!important}
#c{transition:filter .22s}body.ad2-whip #c{filter:blur(8px) brightness(1.3) saturate(1.4)}
.ad2-bar{position:fixed;left:0;right:0;height:0;background:#000;z-index:89;transition:height 1.6s cubic-bezier(.7,0,.2,1);pointer-events:none}.ad2-bar.t{top:0}.ad2-bar.b{bottom:0}body.ad2-on .ad2-bar{height:7vh}
.ad2-vig{position:fixed;inset:0;z-index:84;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,transparent 55%,rgba(0,0,0,.5) 100%)}
.ad2-grain{position:fixed;inset:-50%;z-index:84;pointer-events:none;opacity:.08;animation:ad2g .45s steps(3) infinite}
@keyframes ad2g{0%{transform:translate(0,0)}33%{transform:translate(-3%,2%)}66%{transform:translate(2%,-3%)}}
.ad2-flash{position:fixed;inset:0;z-index:86;background:#fff;opacity:0;pointer-events:none}.ad2-flash.go{animation:ad2f .6s ease-out}
.ad2-flash.gold{background:radial-gradient(circle,#fffbe0 0%,#f5c451 45%,rgba(245,196,81,0) 80%)}@keyframes ad2f{0%{opacity:.9}100%{opacity:0}}
.ad2-cap{position:fixed;left:0;right:0;top:36%;transform:translateY(-50%);z-index:87;text-align:center;pointer-events:none;font-family:Georgia,'Times New Roman',serif;filter:drop-shadow(0 4px 18px rgba(0,0,0,.7));transition:opacity .6s,transform .6s;padding:0 4vw}
.ad2-cap.out{opacity:0;transform:translateY(-64%) scale(1.06)}
.ad2-cap h1,.ad2-end h1{margin:0;font-size:clamp(34px,8vw,96px);font-weight:700;letter-spacing:.03em;line-height:1.05}
.ad2-cap h1 span,.ad2-end h1 span{display:inline-block;background:linear-gradient(100deg,#fff4c2 0%,#f5c451 35%,#fffbe8 50%,#d8952b 65%,#fff1b0 100%);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ad2in .9s cubic-bezier(.2,.9,.25,1.2) both,ad2shine 3s linear infinite}
.ad2-cap h1 .sp,.ad2-end h1 .sp{width:.28em}
.ad2-cap p{margin:12px 0 0;color:#fff;font:600 clamp(15px,2.6vw,28px)/1.3 -apple-system,system-ui,sans-serif;letter-spacing:.05em;animation:ad2up .8s .55s both}
@keyframes ad2in{from{opacity:0;transform:translateY(.5em) scale(1.7) rotate(-9deg);filter:blur(10px)}to{opacity:1;transform:none;filter:none}}
@keyframes ad2shine{from{background-position:100% 0}to{background-position:-200% 0}}
@keyframes ad2up{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.ad2-sub{position:fixed;left:50%;bottom:calc(7vh + 16px);transform:translateX(-50%);z-index:90;max-width:86vw;background:rgba(0,0,0,.55);color:#fff;font:600 clamp(14px,2.2vw,22px)/1.35 -apple-system,system-ui,sans-serif;padding:8px 16px;border-radius:12px;opacity:0;transition:opacity .25s;text-align:center}
.ad2-sub.on{opacity:1}
.ad2-tag{position:fixed;left:0;top:0;z-index:86;transform:translate(-50%,-100%) scale(.5);opacity:0;transition:opacity .35s,transform .55s cubic-bezier(.2,.9,.3,1.45);background:rgba(255,255,255,.96);color:#1a1a1a;border-radius:16px;padding:12px 16px;box-shadow:0 12px 40px rgba(0,0,0,.45);font-family:-apple-system,system-ui,sans-serif;width:max-content;max-width:min(300px,60vw);pointer-events:none;text-align:left}
.ad2-tag.on{opacity:1;transform:translate(-50%,-100%) scale(1)}
.ad2-tag b{display:block;font-size:15px;line-height:1.25}.ad2-tag .pr{font-size:26px;font-weight:800;color:#b3121f;margin:4px 0 2px}.ad2-tag .st{font-size:13px;color:#555}
.ad2-tag .tap{display:inline-block;margin-top:8px;background:#b3121f;color:#fff;border-radius:20px;padding:4px 12px;font-size:12px;font-weight:700;animation:ad2pulse .8s infinite alternate}
@keyframes ad2pulse{to{transform:scale(1.08)}}
.ad2-full{position:fixed;inset:0;z-index:91;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff;font-family:-apple-system,system-ui,sans-serif;padding:24px}
.ad2-start{background:rgba(10,14,22,.82);cursor:pointer}.ad2-start b{font-size:clamp(28px,5vw,48px)}.ad2-start p{opacity:.8;font-size:16px;max-width:540px}
.ad2-end{z-index:88;background:radial-gradient(ellipse at 50% 45%,rgba(70,8,16,.3),rgba(10,4,8,.86));opacity:0;transition:opacity 1.4s;pointer-events:none}
.ad2-end.on{opacity:1}.ad2-end>*{opacity:0}.ad2-end.on>*{animation:ad2up .9s both}
.ad2-end .k{letter-spacing:.4em;font-size:clamp(12px,1.8vw,18px);margin-bottom:10px}
.ad2-end h2{font-size:clamp(17px,3vw,30px);margin:14px 0 12px;font-weight:700}
.ad2-end .chips span{display:inline-block;margin:4px;padding:6px 14px;border:1px solid rgba(255,255,255,.45);border-radius:20px;font-size:clamp(12px,1.7vw,17px);background:rgba(255,255,255,.08)}
.ad2-end .u{margin-top:22px;font-weight:800;background:linear-gradient(#ffe48a,#e0a62c);color:#5a0b12;padding:14px 32px;border-radius:40px;font-size:clamp(20px,3.8vw,38px);box-shadow:0 0 44px rgba(255,210,90,.65)}
.ad2-end.on .u{animation:ad2up .9s 1.2s both,ad2pulse .9s 2.1s infinite alternate}
.ad2-end .d{margin-top:14px;font-size:clamp(13px,1.9vw,19px);opacity:.92}`;

function makeAudio(musicOn) {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const ac = new AC(), out = ac.createGain(), mus = ac.createGain(), fx = ac.createGain();
  out.gain.value = 0.9; out.connect(ac.destination); mus.gain.value = 0.0001; mus.connect(out); fx.gain.value = 0.8; fx.connect(out);
  const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain();
  dl.delayTime.value = 0.3; fb.gain.value = 0.3; lp.type = 'lowpass'; lp.frequency.value = 2600; wet.gain.value = 0.35;
  mus.connect(dl); fx.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(out);
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const tone = (dest, type, f, t, v, a, d) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; env(g, t, a, v, d); o.connect(g); g.connect(dest); o.start(t); o.stop(t + a + d + 0.05); return o; };
  const bell = (dest, f, t, v) => { tone(dest, 'sine', f, t, v, 0.004, 1.3); tone(dest, 'sine', f * 2, t, v * 0.4, 0.004, 0.7); tone(dest, 'sine', f * 3.01, t, v * 0.18, 0.003, 0.4); tone(dest, 'triangle', f * 4.2, t, v * 0.07, 0.002, 0.22); };
  const hiss = (dest, t, v, a, d, type, f, q = 1) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q; env(g, t, a, v, d); s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 0.4); s.stop(t + a + d + 0.05); return fl; };
  // Jingle Bells chorus (public domain), 64 beats
  const NF = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99 };
  const mel = []; let bt = 0;
  for (const s of 'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2 E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 G1 G1 F1 D1 C4'.split(' ')) { const d = +s.slice(1); mel.push([bt, NF[s[0]]]); bt += d; }
  const CH = { C: { pad: [261.63, 329.63, 392], bass: 130.81 }, F: { pad: [261.63, 349.23, 440], bass: 174.61 }, G: { pad: [246.94, 293.66, 392], bass: 98 } };
  const chords = 'CCCCFCGGCCCCFCGC', beat = 60 / 150;
  let t0 = 0, bar = 0, running = false, timer = 0;
  const schedule = () => {
    while (running && t0 + bar * 4 * beat < ac.currentTime + 0.5) {
      const tb = t0 + bar * 4 * beat, b = bar % 16, ch = CH[chords[b]];
      for (const [mb, f] of mel) if (mb >= b * 4 && mb < b * 4 + 4) bell(mus, f, tb + (mb - b * 4) * beat, 0.15);
      for (const f of ch.pad) tone(mus, 'triangle', f, tb, 0.03, 0.3, 4 * beat - 0.3);
      for (let i = 0; i < 4; i++) tone(mus, 'sine', ch.bass * (i % 2 ? 1.5 : 1), tb + i * beat, 0.2, 0.01, beat * 0.85);
      for (let i = 0; i < 8; i++) hiss(mus, tb + i * beat / 2, i % 2 ? 0.04 : 0.08, 0.003, 0.07, 'highpass', 7500);
      bar++;
    }
  };
  const vol = (v, s = 0.25) => mus.gain.setTargetAtTime(v, ac.currentTime, s);
  return {
    start() { ac.resume(); if (!musicOn) return; t0 = ac.currentTime + 0.15; running = true; vol(0.55, 0.6); schedule(); timer = setInterval(schedule, 120); },
    duck(on) { if (running) vol(on ? 0.24 : 0.55); },
    finale() { running = false; clearInterval(timer); if (!musicOn) return; const t = ac.currentTime + 0.1; vol(0.6, 0.1);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(mus, f, t + i * 0.09, 0.16)); for (const f of [130.81, 261.63, 329.63, 392, 523.25]) tone(mus, 'triangle', f, t, 0.05, 0.4, 5);
      for (let i = 0; i < 24; i++) hiss(mus, t + i * 0.12, 0.05 * (1 - i / 24), 0.003, 0.08, 'highpass', 7500); },
    whoosh(v = 0.22) { const t = ac.currentTime, fl = hiss(fx, t, v, 0.2, 0.35, 'bandpass', 350, 0.9); fl.frequency.exponentialRampToValueAtTime(5200, t + 0.45); },
    boom(v = 0.5) { const t = ac.currentTime; hiss(fx, t, v, 0.005, 1.3, 'lowpass', 260); for (let i = 0; i < 10; i++) hiss(fx, t + 0.25 + Math.random() * 0.8, 0.06, 0.002, 0.04, 'highpass', 4000); },
    chime() { const t = ac.currentTime; [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => bell(fx, f, t + i * 0.07, 0.11)); hiss(fx, t, 0.06, 0.05, 1.2, 'highpass', 9000); },
  };
}

export async function startAd2({ player, houses, shoppables, scene, camera, setMode, setCam, params }) {
  const h = houses.find((x) => x.data?.id === 'xmas') || houses.find((x) => x.data?.id === 'market') || houses[0];
  const shop = h.data?.name || 'our shop', dx = h.door.x, dz = h.door.z, bd = h.bounds, top = Math.max(2.8, h.data?.id === 'xmas' ? 5.6 : 2.8);
  const url = h.data?.id === 'xmas' ? 'is.gd/MoIYzq' : 'is.gd/warQBR';
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const div = (cls, html = '') => { const d = document.createElement('div'); d.className = 'ad-ui ' + cls; d.innerHTML = html; document.body.append(d); return d; };
  document.body.classList.add('ad'); setMode('walk');
  const inside = (p) => p.x > bd.x0 && p.x < bd.x1 && p.z > bd.z0 && p.z < bd.z1;

  // ---- overlays ----
  div('ad2-bar t'); div('ad2-bar b'); div('ad2-vig');
  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), im = g.createImageData(128, 128);
    for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
    div('ad2-grain').style.backgroundImage = `url(${c.toDataURL()})`; }
  const flash = div('ad2-flash'), sub = div('ad2-sub'), tag = div('ad2-tag');
  let cap = null;
  const letters = (s) => [...s].map((ch, i) => ch === ' ' ? '<span class="sp"> </span>' : `<span style="animation-delay:${(i * 0.045).toFixed(3)}s,0s">${esc(ch)}</span>`).join('');
  const capOff = () => { if (cap) { const c = cap; c.classList.add('out'); setTimeout(() => c.remove(), 700); cap = null; } };
  const caption = (title, line = '') => { capOff(); cap = div('ad2-cap', `<h1>${letters(title)}</h1>${line ? `<p>${esc(line)}</p>` : ''}`); };
  const days = (() => { const n = new Date(), y = n.getMonth() === 11 && n.getDate() > 25 ? n.getFullYear() + 1 : n.getFullYear(); return Math.ceil((new Date(y, 11, 25) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); })();
  const end = div('ad2-full ad2-end', `<div class="k">THIS CHRISTMAS</div><h1>${letters(shop)}</h1><h2>Walk in. Tap anything. Shop in 3D.</h2>
    <div class="chips"><span>Spin every gift in 3D</span><span>Hunt golden tickets</span><span>Daily prize wheel</span><span>Share your wishlist</span></div>
    <div class="u">${url}</div><div class="d">${days > 0 ? `Only ${days} day${days === 1 ? '' : 's'} until Christmas · ` : ''}No app to install · Works on any phone</div>`);
  [...end.children].forEach((c, i) => { c.style.animationDelay = `${0.2 + i * 0.25}s`; });

  // ---- sound + voice ----
  const audio = makeAudio(params.get('music') !== '0');
  const voiceOn = params.get('voice') !== '0' && 'speechSynthesis' in window;
  const pickVoice = () => { const v = speechSynthesis.getVoices().filter((x) => /^en/i.test(x.lang)); return v.find((x) => /Samantha|Ava|Allison|Jenny|Aria|Google US English|Zira|Karen|Moira|Tessa/i.test(x.name)) || v[0]; };
  const speak = (text) => new Promise((r) => {
    if (!voiceOn) return r();
    const u = new SpeechSynthesisUtterance(text.replace(/&/g, 'and')); u.voice = pickVoice(); u.rate = 0.98; u.pitch = 1.05;
    u.onend = u.onerror = () => r(); speechSynthesis.speak(u); setTimeout(r, 3000 + text.length * 110);
  });

  // ---- clock ----
  let T = 0, started = false; const waits = [];
  const wait = (s) => new Promise((r) => waits.push({ at: T + s, r }));
  const later = (s, f) => wait(s).then(f);
  const narrate = (text) => { sub.textContent = text; sub.classList.add('on'); audio?.duck(true);
    return Promise.all([wait(0.7 + text.length * 0.056), speak(text)]).then(() => { sub.classList.remove('on'); audio?.duck(false); return wait(0.15); }); };
  const cut = (gold = false) => { flash.classList.remove('go', 'gold'); void flash.offsetWidth; flash.classList.add('go'); if (gold) flash.classList.add('gold'); audio?.whoosh(gold ? 0.12 : 0.2); };
  const whip = () => { document.body.classList.add('ad2-whip'); audio?.whoosh(0.3); setTimeout(() => document.body.classList.remove('ad2-whip'), 260); };

  // ---- particles ----
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const SN = 2600, sp = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) { sp[i * 3] = rnd(-25, 25); sp[i * 3 + 1] = rnd(-15, 15); sp[i * 3 + 2] = rnd(-25, 25); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sg, new THREE.PointsMaterial({ map: dot, size: 0.13, transparent: true, depthWrite: false, opacity: 0.9, fog: false }));
  snow.frustumCulled = false; snow.renderOrder = 5; scene.add(snow);
  const bursts = [], rockets = [], PAL = [0xff3b3b, 0xffd34d, 0x3bff7a, 0x6fc3ff, 0xff7af5, 0xffffff, 0xffa040];
  const pts = (n, size, add, map) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map: map ? dot : null, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
    p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return p; };
  const burst = (at, n, speed, o) => { const p = pts(n, o.size, o.add, o.map), a = p.geometry.attributes.position.array, c = p.geometry.attributes.color.array, vel = new Float32Array(n * 3), cc = new THREE.Color();
    const c1 = o.cols[Math.floor(Math.random() * o.cols.length)], c2 = o.cols[Math.floor(Math.random() * o.cols.length)];
    for (let i = 0; i < n; i++) { const u = rnd(-1, 1), th = rnd(0, Math.PI * 2), r = Math.sqrt(1 - u * u), s = speed * (o.even ? rnd(0.9, 1) : rnd(0.3, 1));
      vel[i * 3] = r * Math.cos(th) * s; vel[i * 3 + 1] = u * s + (o.lift || 0); vel[i * 3 + 2] = r * Math.sin(th) * s; a[i * 3] = at.x; a[i * 3 + 1] = at.y; a[i * 3 + 2] = at.z;
      cc.setHex(o.mix ? o.cols[i % o.cols.length] : i % 3 ? c1 : c2); c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
    bursts.push({ p, vel, age: 0, life: o.life, g: o.g, drag: o.drag }); };
  const launch = () => { const p = pts(1, 0.7, true, true), c = p.geometry.attributes.color.array; c[0] = 1; c[1] = 0.85; c[2] = 0.5;
    rockets.push({ p, x: dx + rnd(-16, 16), y: top + 1, z: dz + rnd(-16, -3), y1: rnd(18, 30), vy: rnd(20, 26) }); };
  let fwOn = false, fwT = 0;
  const ring = pts(90, 0.07, true, true); ring.visible = false; { const c = ring.geometry.attributes.color.array; for (let i = 0; i < 90; i++) { c[i * 3] = 1; c[i * 3 + 1] = 0.82; c[i * 3 + 2] = 0.45; } }
  let ringAt = null;

  // ---- golden ticket ----
  const tex = (back) => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 512, 256);
    gr.addColorStop(0, '#fff2a8'); gr.addColorStop(0.45, '#f2b632'); gr.addColorStop(0.55, '#ffe58a'); gr.addColorStop(1, '#c98a1c'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.setLineDash([14, 10]); g.lineWidth = 6; g.strokeStyle = '#7a4a06'; g.strokeRect(16, 16, 480, 224); g.fillStyle = '#6b3d02'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 64px Georgia,serif'; g.fillText(back ? '★ ADMIT ONE ★' : 'GOLDEN TICKET', 256, 112); g.font = 'bold 28px sans-serif'; g.fillText(back ? 'FREE SHOPPING CREDIT' : shop.toUpperCase(), 256, 182);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const gm = (map) => new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : 0xe0a62c, metalness: 0.5, roughness: 0.32, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: map ? 0.5 : 0 });
  const edge = gm(null); edge.emissive.setHex(0x553300); edge.emissiveIntensity = 1;
  const ticket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.17, 0.005), [edge, edge, edge, edge, gm(tex(false)), gm(tex(true))]); ticket.visible = false; scene.add(ticket);
  let tk = null;

  // ---- what to film ----
  const info = (it) => { const bx = new THREE.Box3().setFromObject(it), c = bx.getCenter(new THREE.Vector3()), s = bx.getSize(new THREE.Vector3());
    const r = h.rooms.find((q) => c.x >= q.x0 && c.x <= q.x1 && c.z >= q.z0 && c.z <= q.z1) || h.rooms[0];
    const d = V((r.x0 + r.x1) / 2 - c.x, 0, (r.z0 + r.z1) / 2 - c.z); if (d.length() < 0.4) d.set(0, 0, 1); d.normalize();
    return { it, bx, c, d, r, R: Math.max(s.x, s.y, s.z), p: it.userData.product }; };
  const mine = shoppables.filter((s) => s.userData.house === h.data?.id && s.userData.product).map(info).filter((I) => inside(I.c) && I.R < 3 && I.c.y < 3.2);
  const pick = (keys) => { for (const k of keys) { const I = mine.find((m) => m.it.userData.key === k); if (I) return I; } return null; };
  const heroes = [];
  for (const keys of [['etsyjeepmug', 'etsybearmug', 'etsydogsmug'], ['xmastree', 'flockedtree'], ['etsypillow', 'etsyfirecat', 'etsyteddymug']]) { const I = pick(keys); if (I) heroes.push(I); }
  for (const I of mine) { if (heroes.length >= 3) break; if (!heroes.includes(I) && I.R > 0.15) heroes.push(I); }
  const tI = pick(['santamug', 'etsysiamesemug', 'etsyhanukkahmug']) || heroes[0];
  const rooms = ['Tree Room', 'Flocked Forest', 'Ornament Shop'].map((n) => h.rooms.find((r) => r.name === n)).filter(Boolean);
  while (rooms.length < 3 && h.rooms.length) rooms.push(h.rooms[rooms.length % h.rooms.length]);

  // ---- camera shots: each maps progress k (0..1) to { p, l, fov } ----
  const drone = (() => { const path = new THREE.CatmullRomCurve3([V(dx + 55, 72, 135), V(dx + 34, 42, 70), V(dx + 12, 16, 30), V(dx + 1.5, 4.2, 14)]);
    return (k) => { const e = ease(k), lk = smooth(0.2, 0.92, k); return { p: path.getPoint(e), l: V(dx, 120, -720).lerp(V(dx, 3.2, dz), lk), fov: 55 }; }; })();
  const vertigo = (k) => { const e = ease(k), z = dz + 28 - 16 * e; return { p: V(dx + 0.6 * (1 - e), 3.2 - 0.7 * e, z), l: V(dx, 3.1, dz), fov: THREE.MathUtils.radToDeg(2 * Math.atan(7.5 / (z - dz))) }; };
  const pushIn = (k) => { const e = 1 - Math.pow(1 - k, 2); return { p: V(dx, 1.75 - 0.1 * e, dz + 5.5 - 7.7 * e), l: V(dx, 1.7, dz - 12), fov: 60 }; };
  const crane = (k) => { const e = ease(k); return { p: V(dx + 0.4 * e, 1.65 + 2.75 * e, dz - 2.2 - 0.8 * e), l: V(dx, 1.7 + (top - 0.6) * smooth(0.15, 1, k), dz - 12 + 5 * e), fov: 62 }; };
  const orbit = (I, mul = 1, arc = 0.75) => (k) => { const e = ease(k), dist = Math.max(0.7, I.R * 1.8) * mul * (1.18 - 0.28 * e), dir = I.d.clone().applyAxisAngle(UP, (e - 0.5) * arc);
    const p = I.c.clone().addScaledVector(dir, dist); p.x = clamp(p.x, I.r.x0 + 0.3, I.r.x1 - 0.3); p.z = clamp(p.z, I.r.z0 + 0.3, I.r.z1 - 0.3); p.y = clamp(I.c.y + Math.min(0.55, dist * 0.22), 0.5, top - 0.4);
    return { p, l: I.c.clone(), fov: 50 }; };
  const roomShot = (r, flip) => (k) => { const e = ease(k), x = flip ? r.x1 - 0.7 - 0.9 * e : r.x0 + 0.7 + 0.9 * e;
    return { p: V(x, 2.4 - 0.6 * e, r.z1 - 0.6), l: V(flip ? r.x0 + 1.4 : r.x1 - 1.4, 1.3, r.z0 + 1.2), fov: 64 }; };
  const finale = (k) => { const e = ease(k); return { p: V(dx + 9 - 6 * e, 1.8 + 15 * e, 7 + 28 * e), l: V(dx, 3 + 8 * e, dz - 8 * e), fov: 58 }; };
  let shotFn = drone, shotT = 0, shotDur = 1, cs = drone(0);
  const shot = (fn, dur) => { shotFn = fn; shotT = 0; shotDur = dur; cs = fn(0); return wait(dur); };

  const showTag = (I) => { const p = I.p; tag.innerHTML = `<b>${esc(p.title.length > 54 ? p.title.slice(0, 52) + '…' : p.title)}</b><div class="pr">${money(p.cents)}</div><div class="st">${p.etsy ? 'Handmade · on Etsy' : p.stars ? `★ ${p.stars} · ${p.reviews.toLocaleString()} reviews` : ''}</div><span class="tap">Tap to spin in 3D ⟳</span>`;
    tag.anchor = V(I.c.x, I.bx.max.y + 0.04, I.c.z); later(0.5, () => { tag.classList.add('on'); audio?.chime(); }); ringAt = I; ring.visible = true; };
  const hideTag = () => { tag.classList.remove('on'); ring.visible = false; ringAt = null; };

  // ---- the trailer ----
  async function run() {
    started = true; document.body.classList.add('ad2-on'); audio?.start();
    const fog = scene.fog && [scene.fog.near, scene.fog.far]; if (fog) { scene.fog.near = 70; scene.fog.far = 260; }
    const d = shot(drone, 13);
    later(0.9, () => caption('This Christmas'));
    await wait(1.4);
    await narrate('This Christmas, skip the crowds, the parking, and the long lines.');
    caption('Skip the crowds', 'Shop Christmas in 3D, from anywhere');
    await narrate('And step into a Christmas shop you can actually walk into.');
    await d; capOff(); if (fog) { scene.fog.near = fog[0]; scene.fog.far = fog[1]; }
    cut(); launch(); later(0.8, launch); later(1.7, launch);
    caption(shop, 'A Christmas shop you can walk into');
    await Promise.all([shot(vertigo, 5), wait(0.6).then(() => narrate(`Welcome to ${shop}.`))]);
    capOff();
    await Promise.all([shot(pushIn, 3.4), wait(0.5).then(() => narrate('Come on in.'))]);
    later(0.9, () => caption('Two floors of twinkling lights'));
    await Promise.all([shot(crane, 6), narrate('Two whole floors of twinkling lights, trees, wreaths, and handmade gifts.')]);
    capOff();
    const lines = ['Tap anything, and it spins right in front of you, in 3D.', 'See the price and the reviews, then buy it in one tap.', 'Real handmade gifts, from real shops.'];
    for (let i = 0; i < heroes.length; i++) { cut(); showTag(heroes[i]); await Promise.all([shot(orbit(heroes[i]), 3.8), narrate(lines[i])]); hideTag(); }
    if (tI) {
      cut(); const s = shot(orbit(tI, 1.7, 0.25), 8.5);
      tk = { t: 0, from: tI.c.clone().addScaledVector(tI.d, -0.12).add(V(0, 0.04, 0)) }; ticket.visible = true;
      await narrate('And keep your eyes open. Golden tickets are hidden all over the shop.');
      await wait(0.2); caption('Golden ticket!', 'Find one and win free shopping credit');
      await narrate('Find one, and win free shopping credit!');
      await s; capOff(); tk.leave = T;
    }
    const chips = [['Spin the prize wheel', 'Win shopping credit every day'], ['Share your wishlist', 'Friends walk through your gift list'], ['Shop with friends', 'See other shoppers, live']];
    const montage = (async () => { for (let i = 0; i < rooms.length; i++) { whip(); const s = shot(roomShot(rooms[i], i % 2), 2.7); caption(chips[i][0], chips[i][1]); await s; } })();
    await Promise.all([montage, wait(0.3).then(() => narrate('Spin the prize wheel. Share your wishlist. And see other shoppers, live.'))]);
    capOff(); ticket.visible = false;
    cut(); fwOn = true; launch(); later(0.4, launch);
    await Promise.all([shot(finale, 7.5), wait(0.4).then(() => narrate(`${shop}. Open now, on any phone. No app to install.`))]);
    end.classList.add('on'); audio?.finale();
    await narrate('Walk in today.');
  }
  const ready = () => !document.body.classList.contains('loading');
  if (params.has('auto')) { const t = setInterval(() => { if (ready()) { clearInterval(t); setTimeout(run, 800); } }, 300); } else {
    const s = div('ad2-full ad2-start', '<b>Tap to start the trailer</b><p>Start your screen recording first, then tap. The trailer runs about 80 seconds, with music and a voiceover, and ends on the shop link.</p>');
    s.onclick = () => { if (!ready()) return; s.remove(); if (voiceOn) speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); run(); };
  }

  const v = new THREE.Vector3(), look = new THREE.Vector3(), fwd = new THREE.Vector3();
  setCam((cam) => {
    cam.position.copy(cs.p); cam.lookAt(look); if (Math.abs(cam.fov - cs.fov) > 0.01) { cam.fov = cs.fov; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
    if (tag.anchor) { v.copy(tag.anchor).project(cam); tag.style.left = `${clamp((v.x + 1) / 2 * innerWidth, 160, innerWidth - 160)}px`; tag.style.top = `${clamp((1 - v.y) / 2 * innerHeight, 170, innerHeight * 0.72)}px`; }
  });
  return (dt) => {
    T += dt; for (let i = waits.length; i--;) if (T >= waits[i].at) { waits[i].r(); waits.splice(i, 1); }
    if (started) { shotT += dt; cs = shotFn(Math.min(1, shotT / shotDur)); }
    const sh = started ? 0.01 : 0; look.copy(cs.l).add(v.set(Math.sin(T * 1.3) * sh * 2, Math.sin(T * 1.7 + 1) * sh, Math.sin(T * 1.1 + 2) * sh * 2));
    const fp = cs.p, high = smooth(8, 30, fp.y);
    player.x = fp.x + (dx - fp.x) * high; player.z = fp.z + (dz + 6 - fp.z) * high;
    player.yaw = Math.atan2(-(cs.l.x - fp.x), -(cs.l.z - fp.z)); player.pitch = Math.atan2(cs.l.y - fp.y, Math.hypot(cs.l.x - fp.x, cs.l.z - fp.z));
    // snow, outdoors only
    snow.visible = !inside(fp);
    if (snow.visible) { for (let i = 0; i < SN; i++) { const j = i * 3; sp[j + 1] -= dt * (0.7 + (i % 7) * 0.09); sp[j] += Math.sin(T * 0.8 + i) * dt * 0.3;
      if (sp[j] - fp.x > 25) sp[j] -= 50; else if (sp[j] - fp.x < -25) sp[j] += 50; if (sp[j + 2] - fp.z > 25) sp[j + 2] -= 50; else if (sp[j + 2] - fp.z < -25) sp[j + 2] += 50;
      if (sp[j + 1] - fp.y < -15) sp[j + 1] += 30; else if (sp[j + 1] - fp.y > 15) sp[j + 1] -= 30; } sg.attributes.position.needsUpdate = true; }
    // fireworks
    if (fwOn && (fwT -= dt) <= 0) { launch(); fwT = rnd(0.35, 0.8); }
    for (let i = rockets.length; i--;) { const r = rockets[i], a = r.p.geometry.attributes.position.array; r.y += r.vy * dt; a[0] = r.x; a[1] = r.y; a[2] = r.z; r.p.geometry.attributes.position.needsUpdate = true;
      if (r.y >= r.y1) { scene.remove(r.p); r.p.geometry.dispose(); r.p.material.dispose(); rockets.splice(i, 1); burst(V(r.x, r.y, r.z), 170, rnd(7, 10), { size: 0.9, add: true, map: true, cols: PAL, life: 2.4, g: 4.5, drag: 0.982, even: Math.random() < 0.5 }); audio?.boom(0.35); } }
    for (let i = bursts.length; i--;) { const B = bursts[i], a = B.p.geometry.attributes.position.array, w = B.vel, dr = Math.pow(B.drag, dt * 60); B.age += dt;
      for (let j = 0; j < w.length; j += 3) { w[j + 1] -= B.g * dt; w[j] *= dr; w[j + 1] *= dr; w[j + 2] *= dr; a[j] += w[j] * dt; a[j + 1] += w[j + 1] * dt; a[j + 2] += w[j + 2] * dt; }
      B.p.geometry.attributes.position.needsUpdate = true; const f = B.age / B.life; B.p.material.opacity = f < 0.65 ? 1 : Math.max(0, 1 - (f - 0.65) / 0.35);
      if (f >= 1) { scene.remove(B.p); B.p.geometry.dispose(); B.p.material.dispose(); bursts.splice(i, 1); } }
    // sparkle ring around the product on screen
    if (ringAt) { const a = ring.geometry.attributes.position.array, R = Math.max(0.22, ringAt.R * 0.75), H = Math.max(0.2, ringAt.bx.max.y - ringAt.bx.min.y);
      for (let i = 0; i < 90; i++) { const an = i * 2.4 + T * (0.6 + (i % 5) * 0.15), rr = R * (1 + 0.15 * Math.sin(T * 3 + i)); a[i * 3] = ringAt.c.x + Math.cos(an) * rr; a[i * 3 + 1] = ringAt.c.y + ((i * 0.618) % 1 - 0.5) * H * 1.1 + Math.sin(T * 2 + i) * 0.03; a[i * 3 + 2] = ringAt.c.z + Math.sin(an) * rr; }
      ring.geometry.attributes.position.needsUpdate = true; ring.material.opacity = 0.65 + 0.35 * Math.sin(T * 6); }
    // golden ticket: peeks out from behind the product, flies to the camera, confetti
    if (tk && ticket.visible) { tk.t += dt; const k1 = smooth(0, 0.8, tk.t), k2 = ease(clamp((tk.t - 0.8) / 1.6, 0, 1));
      fwd.copy(cs.l).sub(cs.p).normalize(); const tgt = cs.p.clone().addScaledVector(fwd, 0.62).add(V(0, -0.03, 0)), from = tk.from.clone().add(V(0, 0.16 * k1, 0));
      ticket.position.copy(from).lerp(tgt, k2); ticket.lookAt(cs.p); ticket.rotateY((1 - k2) * Math.PI * 6 + Math.sin(T * 2) * 0.22 * k2); ticket.rotateZ(Math.sin(T * 2.4) * 0.07 * k2);
      const out = tk.leave ? smooth(0, 0.6, T - tk.leave) : 0; ticket.scale.setScalar(Math.max(0.001, (0.5 + 0.5 * k1) * (1 - out)));
      if (tk.t > 2.4 && !tk.boom) { tk.boom = true; cut(true); audio?.chime(); burst(ticket.position, 450, 2.4, { size: 0.022, add: false, map: false, cols: [0xffd34d, 0xff3b3b, 0x2fbf62, 0xffffff, 0x6fc3ff, 0xff8ad8], mix: true, life: 3.4, g: 2.2, drag: 0.96, lift: 1 }); } }
  };
}
