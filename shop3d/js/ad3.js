// ?ad=3: TikTok-style looping "decorate my tree in 10 seconds" glow-up in front of the Christmas shop.
// Ornaments fly onto a bare tree on the beat, garland wraps, gifts drop, lights go dark, then the star lands and everything lights up.
// &dance adds a dancing person beside the tree; &dance=puppy a dancing puppy instead. &drone circles the camera at changing heights, up to overhead.
import * as THREE from 'three';
import { catalog, buildItem, money } from './products.js';
import { dot, makeSnow, makeSparkle, makeBursts } from './fx.js';

const CSS = `body.ad>*:not(#c):not(.ad-ui):not(script):not(#loader){display:none!important}
#c{transition:filter .35s}body.tk-dark #c{filter:brightness(.32) saturate(.6)}body.tk-glow #c{filter:brightness(1.1) saturate(1.3) contrast(1.05)}
.tk-cap{position:fixed;left:6vw;right:16vw;top:8vh;text-align:center;font:900 6.6vw/1.12 system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;letter-spacing:-.01em;text-shadow:0 0 .6vw #000,0 .3vw 0 #000,0 -.2vw 0 #000,.2vw 0 0 #000,-.2vw 0 0 #000;z-index:30;transform:scale(.6);opacity:0;transition:transform .25s cubic-bezier(.3,1.8,.5,1),opacity .15s;pointer-events:none}
.tk-cap.on{transform:scale(1);opacity:1}.tk-cap.big{font-size:13vw;color:#ffe27a}
.tk-timer{position:fixed;left:50%;top:25vh;transform:translateX(-58%);font:800 6vw/1 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.45);padding:1.4vw 3.4vw;border-radius:99px;z-index:30;opacity:0;transition:opacity .2s}
.tk-timer.on{opacity:1}.tk-timer.hot{color:#ff5a5a}
.tk-chip{position:fixed;font:800 5vw/1 system-ui,sans-serif;color:#111;background:#fff;border-radius:2vw;padding:1.6vw 3vw;z-index:31;box-shadow:0 1vw 3vw rgba(0,0,0,.35);transform:translate(-50%,-50%) scale(.2);opacity:0;transition:transform .3s cubic-bezier(.3,1.9,.5,1),opacity .2s;pointer-events:none}
.tk-chip.on{transform:translate(-50%,-50%) scale(1) rotate(-4deg);opacity:1}
.tk-flash{position:fixed;inset:0;background:#fff;opacity:0;z-index:40;pointer-events:none;transition:opacity .45s}
.tk-flash.on{opacity:.9;transition:none}
.tk-rcpt{position:fixed;left:7vw;width:66vw;bottom:19vh;background:#fffdf6;color:#222;border-radius:3vw;padding:4vw 4.5vw 3vw;font:600 3.8vw/1.5 ui-monospace,Menlo,monospace;z-index:32;box-shadow:0 2vw 6vw rgba(0,0,0,.45);transform:translateY(8vh) rotate(-3deg);opacity:0;transition:transform .4s cubic-bezier(.3,1.5,.5,1),opacity .3s}
.tk-rcpt.on{transform:translateY(0) rotate(-3deg);opacity:1}.tk-rcpt b{display:block;text-align:center;font:900 5vw/1.3 system-ui,sans-serif;margin-bottom:1vw}
.tk-rcpt div{display:flex;justify-content:space-between;gap:2vw;opacity:0;transform:translateX(-3vw);transition:all .25s}.tk-rcpt div.on{opacity:1;transform:none}
.tk-rcpt .tot{border-top:.4vw dashed #999;margin-top:1.4vw;padding-top:1.4vw;font-weight:900;font-size:4.6vw}
.tk-rcpt .url{justify-content:center;margin-top:2vw;font:900 4.6vw/1.3 system-ui,sans-serif;color:#fff;background:#d4202c;border-radius:99px;padding:1.6vw}
.tk-start{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);color:#fff;font:800 6vw system-ui,sans-serif;z-index:50;cursor:pointer}`;

function makeAudio(on) {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC || !on) return null;
  const ac = new AC(), out = ac.createGain(); out.gain.value = 0.85; out.connect(ac.destination);
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const tone = (type, f, v, a, d, f2) => { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d); env(g, t, a, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.05); };
  const hiss = (v, a, d, type, f, f2) => { const t = ac.currentTime, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + a + d); env(g, t, a, v, d); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + a + d + 0.05); };
  const bell = (f, v) => { tone('sine', f, v, 0.004, 0.9); tone('sine', f * 2, v * 0.4, 0.004, 0.5); tone('sine', f * 3.01, v * 0.15, 0.003, 0.3); };
  return {
    resume() { ac.resume(); },
    kick(v = 0.7) { tone('sine', 150, v, 0.003, 0.32, 42); },
    clap() { hiss(0.22, 0.003, 0.14, 'bandpass', 1500); },
    hat(v = 0.06) { hiss(v, 0.002, 0.05, 'highpass', 8000); },
    bass(f) { tone('sawtooth', f, 0.07, 0.01, 0.38); tone('sine', f, 0.2, 0.01, 0.38); },
    bell,
    pop() { tone('sine', 900 + Math.random() * 500, 0.16, 0.002, 0.09, 1800); },
    thud() { tone('sine', 110, 0.5, 0.003, 0.25, 50); hiss(0.12, 0.003, 0.2, 'lowpass', 600); },
    riser(d) { hiss(0.2, d * 0.95, 0.08, 'bandpass', 300, 6000); tone('sawtooth', 110, 0.05, d * 0.95, 0.05, 880); },
    boom() { tone('sine', 90, 0.9, 0.003, 1.2, 30); hiss(0.35, 0.004, 1.4, 'lowpass', 400); },
    sparkle() { [1568, 2093, 2637, 3136].forEach((f, i) => setTimeout(() => bell(f, 0.06), i * 60)); },
    ching() { bell(2093, 0.1); setTimeout(() => bell(2637, 0.1), 70); hiss(0.05, 0.003, 0.3, 'highpass', 6000); },
  };
}

export async function startAd3({ player, houses, scene, camera, setMode, setCam, params }) {
  const h = houses.find((x) => x.data?.id === 'xmas') || houses.find((x) => x.data?.id === 'market') || houses[0];
  const url = h.data?.id === 'xmas' ? 'waveshops.com' : 'waveshops.com/maple.html';
  const st = document.createElement('style'); st.textContent = CSS.replace(/(\d*\.?\d+)v([wh])\b/g, 'calc($1 * var(--v$2, 1v$2))'); document.head.append(st);
  const div = (cls, html = '') => { const d = document.createElement('div'); d.className = 'ad-ui ' + cls; d.innerHTML = html; document.body.append(d); return d; };
  document.body.classList.add('ad'); setMode('walk');
  const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (k) => k * k * (3 - 2 * k), rnd = (a, b) => a + Math.random() * (b - a);
  const back = (k) => { const c = 2.2; k -= 1; return 1 + (c + 1) * k * k * k + c * k * k; };
  const S = V(h.door.x, 0, h.door.z + 3.2), BEAT = 0.45, LOOP = 44, DROP = 24;
  // &median: the tree stands on the green median strip, between its palms and shrubs, with four copies of the dancer around it
  const med = params.has('median');
  if (med) { const c = [0, 1, -1, 2, -2, 3, -3].map((k) => Math.round((h.door.x - 2.5) / 3 + k) * 3 + 2.5).find((x) => [5.5, 8.5].includes(((x % 12) + 12) % 12)); S.set(c ?? h.door.x, 0.125, 9); }

  // the tree: product model with its ornaments, lights and star hidden until they land
  const tree = buildItem('xmastree'); tree.position.copy(S); scene.add(tree); tree.updateMatrixWorld(true);
  const inst = tree.children.filter((c) => c.isInstancedMesh), orns = inst.slice(0, 4), leds = inst[4];
  const star = tree.children.find((c) => c.geometry?.type === 'OctahedronGeometry');
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  const pops = [];
  orns.forEach((m) => { const base = []; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, m4); base.push(m4.clone()); } m.userData.base = base; m.userData.n = m.count; m.count = 0; });
  const WAVES = 8;
  orns.forEach((m) => m.userData.base.forEach((b, i) => { const w = Math.floor((i * WAVES) / m.userData.n); pops.push({ m, i, at: (2 + w) * BEAT, from: rnd(-1, 1) }); }));
  pops.sort((a, b) => a.at - b.at); orns.forEach((m) => { m.userData.at = pops.filter((p) => p.m === m).map((p) => p.at); });
  if (leds) leds.visible = false; if (star) star.visible = false;
  // glow halos on the lights
  const lp = []; if (leds) for (let i = 0; i < leds.count; i++) { leds.getMatrixAt(i, m4); m4.decompose(pv, q, sv); lp.push(tree.localToWorld(pv.clone())); }
  const gcol = []; lp.forEach((_, i) => gcol.push(...[[1, 0.8, 0.4], [1, 0.25, 0.25], [0.3, 1, 0.45], [0.4, 0.6, 1], [1, 0.5, 0.9]][i % 5]));
  const glow = new THREE.Points(new THREE.BufferGeometry().setFromPoints(lp).setAttribute('color', new THREE.Float32BufferAttribute(gcol, 3)), new THREE.PointsMaterial({ map: dot(), size: 0.3, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glow.visible = false; glow.frustumCulled = false; scene.add(glow);
  // sparkling dust swirling around the tree (&drone, or &dust on its own)
  const DN = params.has('drone') || params.has('dust') || med ? 1800 : 0, dA = new Float32Array(DN), dR = new Float32Array(DN), dY = new Float32Array(DN), dS = new Float32Array(DN), dP = new Float32Array(DN);
  const dpos = new Float32Array(DN * 3), dcol = new Float32Array(DN * 3), dbase = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) { dA[i] = Math.random() * 6.283; dR[i] = 0.5 + Math.pow(Math.random(), 0.7) * 2.2; dY[i] = Math.random() * 3.6; dS[i] = 0.25 + Math.random() * 0.6; dP[i] = Math.random() * 6.283;
    const c = [[1, 0.85, 0.45], [1, 0.95, 0.75], [1, 1, 1], [1, 0.7, 0.3]][i % 4]; dbase.set(c, i * 3); }
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dpos, 3)).setAttribute('color', new THREE.BufferAttribute(dcol, 3)), new THREE.PointsMaterial({ map: dot(), size: 0.06, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  dust.frustumCulled = false; dust.renderOrder = 6; dust.visible = DN > 0; scene.add(dust);
  // garland: red bead spiral that wraps on
  const gp = []; for (let i = 0; i < 260; i++) { const k = i / 259, y = 0.4 + k * 1.75, r = 0.9 * (1 - (y - 0.25) / 1.95 * 0.85) * 1.07 + 0.03; gp.push([Math.sin(k * Math.PI * 9) * r, y, Math.cos(k * Math.PI * 9) * r]); }
  const gar = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb3121c, roughness: 0.3 }), gp.length);
  gp.forEach(([x, y, z], i) => { m4.makeTranslation(x, y, z); gar.setMatrixAt(i, m4); }); gar.count = 0; tree.add(gar);
  // gifts and the flying star
  const gifts = [['giftbox', -0.62, 0.42, 0.3], ['ornbin', 0.6, 0.48, -0.4], ['giftbox', 0.05, 0.85, 1.9]].map(([k, x, z, ry], i) => { const g = buildItem(k); g.position.set(S.x + x, S.y, S.z + z); g.rotation.y = ry; g.visible = false; scene.add(g); return { g, at: (16 + i) * BEAT, y: 0 }; });
  const bigStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshStandardMaterial({ color: 0xe3c164, metalness: 0.9, roughness: 0.2, emissive: 0xffb23a, emissiveIntensity: 0 })); bigStar.scale.set(1, 1.4, 0.4); scene.add(bigStar);
  // flying ornaments
  const flyM = orns.map((m) => m.material), flyers = [], flyG = new THREE.SphereGeometry(0.06, 12, 8);
  // dancer
  const dmode = params.has('dance') ? (/mix|both|all/i.test(params.get('dance')) ? 'mix' : /pup|dog/i.test(params.get('dance')) ? 'puppy' : 'person') : null;
  const crew = [];
  if (dmode) {
    // &dance=mix alternates people and puppies, each a split second behind the dancer before it
    const A = await import('./assets.js'), mix = dmode === 'mix', isPup = (i) => mix ? i % 2 === 1 : dmode === 'puppy';
    const spots = med ? [0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + i * Math.PI / 2; return [Math.sin(a) * 1.3, Math.cos(a) * 1.3, a]; }) : mix ? [[-0.95, 1.0, 0.35], [0.95, 1.1, -0.25]] : [[-0.95, isPup(0) ? 1.1 : 1.0, isPup(0) ? 0.25 : 0.35]];
    const made = await Promise.all(spots.map((_, i) => isPup(i) ? A.makePuppy('shiba.glb', 0.8) : A.makeActors().then((r) => r?.[0])));
    made.forEach((d, i) => { if (!d) return; const [x, z, ry] = spots[i]; d.pup = isPup(i); d.lag = mix ? i * 0.16 : 0; if (!d.pup) { d.ai.weight = 0; d.aw.weight = 0; if (d.as) d.as.weight = 1; d.mixer.update(0.64 - d.lag); } d.root.position.set(S.x + x, S.y, S.z + z); d.root.rotation.y = d.ry = ry; scene.add(d.root); crew.push(d); });
  }

  const snow = makeSnow(scene, 1800), sparkle = makeSparkle(scene, 140), fxb = makeBursts(scene), PAL = [0xff3b3b, 0xffd34d, 0x3bff7a, 0x6fc3ff, 0xff7af5, 0xffffff];
  const audio = makeAudio(params.get('music') !== '0');
  const cap = div('tk-cap'), timer = div('tk-timer'), flash = div('tk-flash'), chip = div('tk-chip');
  const items = [['xmastree', 'tree'], ['ornbin', 'ornaments'], ['beadgarland', 'garland'], ['giftbox', 'gifts'], ['starlantern', 'stars']].filter(([k]) => catalog[k]);
  const sum = items.reduce((s, [k]) => s + catalog[k].cents, 0);
  const rc = div('tk-rcpt', `<b>Get the look</b>${items.map(([k, n]) => `<div><span>${n}</span><span>${money(catalog[k].cents)}</span></div>`).join('')}<div class="tot"><span>total</span><span>${money(sum)}</span></div><div class="url">Shop it in 3D at ${url}</div>`);
  const say = (t, big) => { cap.classList.remove('on'); setTimeout(() => { cap.textContent = t; cap.classList.toggle('big', !!big); cap.classList.add('on'); }, 90); };
  const chipAt = (t, x, y) => { chip.textContent = t; chip.style.left = x + '%'; chip.style.top = y + '%'; chip.classList.remove('on'); void chip.offsetWidth; chip.classList.add('on'); setTimeout(() => chip.classList.remove('on'), 900); };
  const flashIt = () => { flash.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => flash.classList.remove('on'))); };

  // events by beat; fired once per loop
  const EV = [
    [0, () => { say('POV: decorating my tree in 10 seconds'); timer.classList.add('on'); }],
    [2, () => chipAt('+ ornaments', 30, 62)], [10, () => chipAt('+ garland', 70, 55)], [16, () => chipAt('+ gifts', 34, 72)],
    [20, () => { say('wait for it…'); document.body.classList.add('tk-dark'); audio?.riser(4 * BEAT); }],
    [DROP, () => { say('GLOW UP', true); timer.classList.remove('on'); document.body.classList.remove('tk-dark'); document.body.classList.add('tk-glow'); flashIt(); audio?.boom(); audio?.sparkle();
      fxb.confetti(V(S.x, 2.6, S.z + 0.6)); fxb.confetti(V(S.x - 0.8, 2.2, S.z + 1)); fxb.confetti(V(S.x + 0.8, 2.2, S.z + 1)); sparkle.set(tree); }],
    [34, () => { say('shop my exact tree 👇'); rc.classList.add('on'); [...rc.querySelectorAll('div')].forEach((d, i) => setTimeout(() => { d.classList.add('on'); audio?.ching(); }, 250 + i * 260)); }],
    [43, () => { cap.classList.remove('on'); rc.classList.remove('on'); flashIt(); }],
  ];
  const reset = () => { document.body.classList.remove('tk-glow', 'tk-dark'); sparkle.set(null); rc.classList.remove('on'); rc.querySelectorAll('div').forEach((d) => d.classList.remove('on')); timer.classList.remove('hot'); };

  // camera
  const look = V(0, 0, 0), cp = V(0, 0, 0), pose = (a, d, y, ly) => { d += med ? 2.4 : dmode ? 1.3 : 0; cp.set(S.x + Math.sin(a) * d, y, S.z + Math.cos(a) * d); look.set(S.x - (dmode && !med ? 0.4 : 0), S.y + ly, S.z + (dmode && !med ? 0.4 : 0)); };
  const drone = params.has('drone') || med;
  const camAt = (b) => {
    if (drone) { const k = b / LOOP, hk = 0.5 - 0.5 * Math.cos(k * Math.PI * 6); pose(k * Math.PI * 4 - 0.3, 4.6 - 4.2 * hk, 1.2 + 5.6 * hk, 1.25 - 0.3 * hk); return; }
    const s = (a, z) => ease(clamp((b - a) / (z - a), 0, 1));
    if (b < 20) pose(-0.32 + 0.5 * s(0, 20), 4.7 - 0.6 * s(0, 20), 1.55, 1.2);
    else if (b < DROP) pose(0.18, 4.1 - 0.9 * s(20, DROP), 1.55 - 0.2 * s(20, DROP), 1.2 + 0.5 * s(20, DROP));
    else if (b < 26) { const k = back(clamp((b - DROP) / 2, 0, 1)); pose(0.18, 3.2 + 2.2 * k, 1.35 + 0.9 * k, 1.7 - 0.4 * k); }
    else if (b < 36) { const k = s(26, 36); pose(0.18 - 1.1 * Math.sin(k * Math.PI) * (1 - k * 0.3) + 0.0 * k, 5.4 - 0.4 * k, 2.25 - 0.5 * k, 1.3); }
    else pose(0.18 - 0.5 * s(36, 44), 5.0 - 0.3 * s(36, 44), 1.75 - 0.2 * s(36, 44), 1.25 - 0.05 * s(36, 44));
  };
  setCam((cam) => { cam.position.copy(cp); cam.lookAt(look); if (cam.fov !== 58) { cam.fov = 58; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); });

  let started = false, T = 0, loopN = -1, lastB = -1, lastE = -1, fwT = 0;
  const go = () => { started = true; audio?.resume(); T = (+params.get('t0') || 0) * BEAT; };
  if (params.has('auto')) go(); else { const s = div('tk-start', 'Tap to start'); s.onclick = () => { s.remove(); go(); }; }
  camAt(0);

  return (dt) => {
    if (started) T += dt;
    const lb = T / BEAT, n = Math.floor(lb / LOOP), b = lb - n * LOOP, t = b * BEAT;
    if (n !== loopN) { loopN = n; lastB = -1; lastE = -1; reset(); }
    camAt(b);
    player.x = cp.x; player.z = cp.z; player.yaw = Math.atan2(-(look.x - cp.x), -(look.z - cp.z));
    if (!started) return;
    // beat-driven sound and events
    const eb = Math.floor(b * 2);
    if (eb !== lastE) { lastE = eb; const bi = eb >> 1, half = eb & 1, drums = bi < 20 || (bi >= DROP && bi < 43);
      if (audio && drums) { if (!half) { audio.kick(bi === DROP ? 1 : 0.7); if (bi % 2) audio.clap(); audio.bass([130.81, 130.81, 174.61, 196][(bi >> 2) % 4] * (bi % 2 ? 1.5 : 1)); } audio.hat(half ? 0.08 : 0.04);
        const mel = [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659, 0, 0, 0]; const f = mel[eb % 16]; if (f && bi >= 2) audio.bell(f, bi >= DROP ? 0.13 : 0.09); }
      if (!half) { lastB = bi; for (const [eb2, fn] of EV) if (eb2 === bi) fn(); }
    }
    // timer: 10.0 to 0.0 between beat 2 and the drop
    if (b < DROP) { const left = clamp(10 - (b - 2) / (DROP - 2) * 10, 0, 10); timer.textContent = '0:' + left.toFixed(1).padStart(4, '0'); timer.classList.toggle('hot', left < 3); }
    // ornaments: pop in with a fly-in
    for (const m of orns) { const ats = m.userData.at; let c = 0; while (c < ats.length && ats[c] <= t) c++; m.count = c;
      for (let i = 0; i < c; i++) { const age = t - ats[i]; if (age > 0.4 && age < 0.6 + dt) { m.setMatrixAt(i, m.userData.base[i]); continue; } if (age >= 0.4) continue;
        m.userData.base[i].decompose(pv, q, sv); sv.multiplyScalar(Math.max(0.01, back(clamp(age / 0.3, 0, 1)))); m4.compose(pv, q, sv); m.setMatrixAt(i, m4); }
      m.instanceMatrix.needsUpdate = true; }
    // flyers: one per few ornaments per wave, landing at the pop time
    for (const p of pops) { if (p.fl || p.at - t > 0.38 || p.at < t || (p.i % 3)) continue; p.fl = true;
      p.m.userData.base[p.i].decompose(pv, q, sv); const to = tree.localToWorld(pv.clone()), fr = cp.clone().lerp(to, 0.45).add(V(p.from * 1.2, -1.4, 0));
      const f = new THREE.Mesh(flyG, flyM[orns.indexOf(p.m)]); scene.add(f); flyers.push({ f, fr, to, t0: p.at - 0.38 }); }
    if (b < 1) pops.forEach((p) => { p.fl = false; });
    for (let i = flyers.length; i--;) { const F = flyers[i], k = clamp((t - F.t0) / 0.38, 0, 1); F.f.position.lerpVectors(F.fr, F.to, k); F.f.position.y += Math.sin(k * Math.PI) * 0.6;
      if (k >= 1 || t < F.t0 - 0.1) { scene.remove(F.f); flyers.splice(i, 1); if (k >= 1) { audio?.pop(); fxb.burst(F.to, 14, 0.8, { size: 0.05, add: true, map: true, cols: [0xffe08a, 0xffffff], life: 0.5, g: 0, drag: 0.9 }); } } }
    // garland wraps beats 10-15
    gar.count = Math.floor(gp.length * clamp((b - 10) / 6, 0, 1));
    // gifts drop with a bounce and squash
    for (const G of gifts) { const a = t - G.at; G.g.visible = a > -0.4; if (!G.g.visible) continue;
      if (a < 0) { G.g.position.y = S.y + 3.2 * (a / -0.4) ** 2; G.g.scale.set(0.9, 1.15, 0.9); }
      else { const k = clamp(a / 0.35, 0, 1), sq = Math.sin(k * Math.PI) * (1 - k) * 0.35; G.g.position.y = S.y + Math.abs(Math.sin(k * Math.PI)) * 0.18 * (1 - k); G.g.scale.set(1 + sq, 1 - sq, 1 + sq);
        if (!G.hit) { G.hit = true; audio?.thud(); fxb.burst(V(G.g.position.x, 0.05, G.g.position.z), 60, 1.6, { size: 0.06, map: true, cols: [0xffffff, 0xe8f2ff], life: 0.9, g: 2, drag: 0.92, lift: 0.8 }); } } }
    if (b < 1) gifts.forEach((G) => { G.hit = false; });
    // star flies up and lands on the drop; lights snap on
    const sa = t - DROP * BEAT; bigStar.visible = sa > -1.6 && b < 43.5;
    if (bigStar.visible) { const k = ease(clamp((sa + 1.6) / 1.6, 0, 1)); bigStar.position.set(S.x + (1 - k) * 1.2, 0.6 + k * 1.78 + Math.sin(k * Math.PI) * 0.5, S.z + (1 - k) * 1.5); bigStar.rotation.y = (1 - k) * 18 + T * (sa > 0 ? 1.2 : 0);
      bigStar.material.emissiveIntensity = sa > 0 ? 1.4 + 0.5 * Math.sin(T * 6) : 0; }
    const lit = sa > 0 && b < 43.5; if (leds) leds.visible = lit; glow.visible = lit; if (lit) { glow.material.size = 0.26 + 0.06 * Math.sin(T * 7); glow.material.opacity = 0.75 + 0.25 * Math.sin(T * 3.3); }
    // fireworks behind the shop after the drop
    if (b >= DROP && b < 42 && (fwT -= dt) <= 0) { fwT = rnd(0.3, 0.7); fxb.burst(V(S.x + rnd(-9, 9), rnd(9, 15), S.z - rnd(10, 20)), 150, rnd(5, 8), { size: 0.7, add: true, map: true, cols: PAL, life: 2.2, g: 4, drag: 0.982, even: Math.random() < 0.5 }); }
    // dancer
    for (const dancer of crew) { dancer.mixer.update(dt);
      if (dancer.pup) { const pb = b - dancer.lag / BEAT, ph = (lb - dancer.lag / BEAT) * Math.PI, r = dancer.root, hop = Math.abs(Math.sin(ph)) * (pb >= DROP ? 0.32 : 0.16);
        r.position.y = S.y + hop; dancer.model.rotation.z = Math.sin(ph) * 0.22; dancer.model.rotation.x = -0.15 * Math.abs(Math.sin(ph));
        const spin = (pb % 8 > 6) ? ease((pb % 8) - 6) * Math.PI * 2 : 0; r.rotation.y = dancer.ry + spin + Math.sin(ph * 0.5) * 0.35;
        if (pb >= DROP && pb < 26) { r.position.y = S.y + Math.sin(clamp((pb - DROP) / 2, 0, 1) * Math.PI) * 0.9; dancer.model.rotation.x = -clamp((pb - DROP) / 2, 0, 1) * Math.PI * 2; } } }
    if (DN) { const boost = b >= DROP ? 1.6 : 1;
      for (let i = 0; i < DN; i++) { dA[i] += dt * dS[i] * boost / dR[i]; dY[i] += dt * 0.12 * boost; if (dY[i] > 3.6) dY[i] = 0; const j = i * 3, rr = dR[i] + Math.sin(T * 0.8 + dP[i]) * 0.12;
        dpos[j] = S.x + Math.cos(dA[i]) * rr; dpos[j + 1] = dY[i] + Math.sin(T * 1.3 + dP[i]) * 0.08; dpos[j + 2] = S.z + Math.sin(dA[i]) * rr;
        const tw = Math.max(0, Math.sin(T * (2 + dS[i] * 5) + dP[i])) ** 3 * boost; dcol[j] = dbase[j] * tw; dcol[j + 1] = dbase[j + 1] * tw; dcol[j + 2] = dbase[j + 2] * tw; }
      dust.geometry.attributes.position.needsUpdate = dust.geometry.attributes.color.needsUpdate = true; }
    snow.tick(dt, cp, true); sparkle.tick(dt); fxb.tick(dt);
  };
}
