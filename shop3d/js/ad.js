// Ad mode (?ad=1): two shoppers chat, joke and laugh their way into the shop while the camera films them.
// ?ad=1&voice=0 turns off the spoken lines; &auto starts without the tap screen (no voice: browsers need a tap to speak).
import * as THREE from 'three';
import { makeActors } from './assets.js';

const CSS = `body.ad>*:not(#c):not(.ad-ui):not(script):not(#loader){display:none!important}
.ad-b{position:fixed;left:0;top:0;transform:translate(-50%,-100%);background:#fff;color:#14161a;font:700 clamp(17px,2.6vw,28px)/1.25 -apple-system,system-ui,sans-serif;padding:12px 18px 14px;border-radius:20px;max-width:min(44vw,380px);box-shadow:0 8px 24px rgba(0,0,0,.35);opacity:0;transition:opacity .18s;pointer-events:none;text-align:center;z-index:80}
.ad-b:after{content:'';position:absolute;left:50%;bottom:-11px;margin-left:-11px;border:11px solid transparent;border-top-color:inherit;border-bottom:0}
.ad-b{border-color:#fff}.ad-b.on{opacity:1}.ad-b.laugh{background:#ffe27a;border-color:#ffe27a;font-style:italic}.ad-b small{display:block;font-size:.55em;font-weight:800;letter-spacing:.08em;color:#c0392b;text-transform:uppercase;margin-bottom:2px}
.ad-full{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff;font-family:-apple-system,system-ui,sans-serif;padding:24px}
.ad-start{background:rgba(10,14,22,.82);cursor:pointer}.ad-start b{font-size:clamp(28px,5vw,48px)}.ad-start p{opacity:.8;font-size:16px;max-width:520px}
.ad-end{background:radial-gradient(circle at 50% 40%,rgba(160,20,30,.92),rgba(20,10,12,.96));opacity:0;transition:opacity 1.2s;pointer-events:none}.ad-end.on{opacity:1}
.ad-end h1{font-size:clamp(34px,7vw,76px);margin:0 0 10px;font-family:Georgia,serif}.ad-end h2{font-size:clamp(18px,3vw,30px);margin:0 0 18px;font-weight:700}.ad-end p{font-size:clamp(14px,2vw,20px);opacity:.9;margin:4px 0}.ad-end .u{margin-top:22px;font-weight:800;background:#fff;color:#8a1c24;padding:10px 20px;border-radius:30px;font-size:clamp(14px,2.2vw,22px)}`;

export async function startAd({ player, houses, scene, camera, setMode, params }) {
  const cast = await makeActors(); if (!cast) return () => {};
  const [A, B] = cast; A.name = 'Mia'; B.name = 'Sam';
  const h = houses.find((x) => x.data?.id === 'xmas') || houses.find((x) => x.data?.id === 'market') || houses[0];
  const dx = h.door.x, dz = h.door.z, shop = h.data?.name || 'the shop';
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const div = (cls, html = '') => { const d = document.createElement('div'); d.className = 'ad-ui ' + cls; d.innerHTML = html; document.body.append(d); return d; };
  document.body.classList.add('ad'); setMode('walk');
  for (const a of cast) { a.pos = new THREE.Vector3(); a.yaw = Math.PI / 2; a.goal = null; a.talk = 0; a.laugh = 0; a.bubble = div('ad-b'); a.ph = Math.random() * 9; scene.add(a.root); }
  A.pos.set(dx - 14, 0, -0.1); B.pos.set(dx - 14.6, 0, -0.95);

  // ---- clock-driven helpers (run inside the game loop, so pauses and slow frames stay in sync) ----
  let T = 0, started = false; const waits = [];
  const wait = (s) => new Promise((r) => waits.push({ at: T + s, r }));
  const go = (a, x, z, face) => new Promise((r) => { a.goal = { x, z, face, r }; });
  const voiceOn = params.get('voice') !== '0' && 'speechSynthesis' in window;
  const pickVoice = (re, not) => { const v = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang)); return v.find((x) => re.test(x.name)) || v.find((x) => !not.test(x.name)) || v[0]; };
  const speak = (a, text) => new Promise((r) => {
    if (!voiceOn) return r();
    const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ''));
    u.voice = a === A ? pickVoice(/Samantha|Ava|Allison|Zira|Jenny|Aria|Female|Google US English|Karen|Tessa/i, /Male|Daniel|Alex|Fred|David|Guy/i) : pickVoice(/Daniel|Alex|Aaron|Guy|David|Google UK English Male|Male|Fred/i, /Female|Samantha|Zira/i);
    u.pitch = a === A ? 1.15 : 0.9; u.rate = 1.04; u.onend = u.onerror = () => r(); speechSynthesis.speak(u); setTimeout(r, 2500 + text.length * 120);
  });
  async function say(a, text, laugh = false) {
    a.bubble.innerHTML = `<small>${a.name}</small>${text}`; a.bubble.classList.toggle('laugh', laugh); a.bubble.classList.add('on');
    if (laugh) a.laugh = 1.6; else a.talk = 1;
    await Promise.all([wait(laugh ? 1.5 : 1 + text.length * 0.062), speak(a, laugh ? 'Ha ha ha!' : text)]);
    a.talk = 0; a.bubble.classList.remove('on'); await wait(0.25);
  }
  async function bothLaugh(first = A) {
    const o = first === A ? B : A; first.laugh = o.laugh = 2;
    for (const a of [first, o]) { a.bubble.innerHTML = `<small>${a.name}</small>${a === A ? 'Hahaha!' : 'Ha ha!'}`; a.bubble.classList.add('laugh', 'on'); }
    await Promise.all([wait(1.9), speak(first, 'Ha ha ha!')]); for (const a of cast) a.bubble.classList.remove('on', 'laugh'); await wait(0.3);
  }

  // ---- camera shots ----
  const mid = () => A.pos.clone().add(B.pos).multiplyScalar(0.5);
  const shots = {
    walk: () => { const m = mid(); return [new THREE.Vector3(m.x + 3.4, 0, m.z + 2.1), new THREE.Vector3(m.x - 0.2, 1.3, m.z)]; },
    front: () => [new THREE.Vector3(dx + 0.9, 0, 1.6), new THREE.Vector3(dx, 1.35, -2.4)],
    enter: () => { const m = mid(); return [new THREE.Vector3(m.x + 0.35, 0, m.z + 2.7), new THREE.Vector3(m.x, 1.45, m.z - 2.5)]; },
    inside: () => [new THREE.Vector3(dx + 0.2, 0, dz - 0.9), new THREE.Vector3(dx, 1.3, dz - 4.3)],
  };
  let shot = 'walk'; const cam = shots.walk(); const cut = (s) => { shot = s; const [p, l] = shots[s](); cam[0].copy(p); cam[1].copy(l); };

  // ---- the script ----
  async function run() {
    started = true; cut('walk');
    const walk1 = Promise.all([go(A, dx - 2.2, -0.1), go(B, dx - 2.8, -0.95)]);
    await wait(0.8);
    await say(A, 'So we\'re Christmas shopping... from the couch?');
    await say(B, 'My legs are walking. My body is on the couch.');
    await say(A, 'No parking, no crowds...');
    await say(B, 'And nobody grabbing the last good mug before me.');
    await say(A, 'That was ONE time!');
    await bothLaugh(B);
    await walk1;
    cut('front');
    await Promise.all([go(A, dx - 0.75, -2.3, 1.2), go(B, dx + 0.75, -2.3, -1.2)]);
    await say(B, `${shop}. Two whole floors of Christmas.`);
    await say(A, 'With snowy mountains out back!');
    await say(B, 'Better view than my apartment.');
    await bothLaugh(A);
    await say(A, 'Come on, let\'s go in!');
    shot = 'enter';
    await Promise.all([go(A, dx - 0.45, dz + 0.6), go(B, dx + 0.45, dz + 0.6)]);
    await Promise.all([go(A, dx - 0.7, dz - 3.8, 1.2), go(B, dx + 0.7, dz - 3.8, -1.2), say(B, 'Whoa. Look at all these lights!')]);
    cut('inside');
    await wait(0.4);
    await say(A, 'Tap anything and it spins right in front of you, in 3D.');
    await say(B, 'I\'ve been spinning this mug for ten minutes.');
    await say(A, 'That\'s not shopping. That\'s hypnosis.');
    await bothLaugh(A);
    await say(B, 'Wait... is that a golden ticket behind the mugs?');
    if (A.as) A.dance = 4.2;
    await say(A, 'Free shopping credit?! Happy dance!');
    await wait(1.2); B.laugh = 1.8; await wait(1.8);
    await say(B, 'I\'m making my wishlist and sending it to everyone.');
    await say(A, 'Subtle. Very subtle.');
    await bothLaugh(B);
    await wait(0.6);
    end.classList.add('on');
  }
  const url = location.origin + location.pathname.replace(/[^/]*$/, '') + (h.data?.id === 'xmas' ? 'xmas.html' : '');
  const end = div('ad-full ad-end', `<h1>${shop}</h1><h2>Walk in. Tap anything. Shop in 3D.</h2><p>Spin every product &middot; Hunt golden tickets &middot; Share your wishlist</p><p>No app to install. Works on your phone.</p><div class="u">${url.replace(/^https?:\/\//, '')}</div>`);
  const ready = () => !document.body.classList.contains('loading');
  if (params.has('auto')) { const t = setInterval(() => { if (ready()) { clearInterval(t); setTimeout(run, 800); } }, 300); } else {
    const s = div('ad-full ad-start', '<b>Tap to start the ad</b><p>Start your screen recording first, then tap. The two shoppers talk for about a minute and it ends on a title card.</p>');
    s.onclick = () => { if (!ready()) return; s.remove(); if (voiceOn) speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); run(); };
  }

  const v = new THREE.Vector3(), cp = cam[0].clone(), cl = cam[1].clone();
  return (dt) => {
    T += dt; for (let i = waits.length; i--;) if (T >= waits[i].at) { waits[i].r(); waits.splice(i, 1); }
    for (const a of cast) {
      let moving = false;
      if (a.goal && started) {
        const g = a.goal, ddx = g.x - a.pos.x, ddz = g.z - a.pos.z, d = Math.hypot(ddx, ddz), step = 1.15 * dt;
        if (d <= step) { a.pos.x = g.x; a.pos.z = g.z; if (g.face !== undefined) a.yaw = g.face; a.goal = null; g.r(); } else { a.pos.x += ddx / d * step; a.pos.z += ddz / d * step; a.yaw = Math.atan2(ddx, ddz); moving = true; }
      }
      const kw = Math.min(1, dt * 5), dance = (a.dance = Math.max(0, (a.dance || 0) - dt)) > 0 && a.as;
      a.aw.weight += ((moving ? 1 : 0) - a.aw.weight) * kw;
      if (a.as) a.as.weight += ((dance ? 1 : 0) - a.as.weight) * kw;
      a.ai.weight = Math.max(0, 1 - a.aw.weight - (a.as ? a.as.weight : 0));
      a.mixer.update(dt);
      a.laugh = Math.max(0, a.laugh - dt); const tt = T + a.ph;
      if (a.talk && a.head) a.head.rotateX(Math.sin(tt * 7) * 0.07);
      let bob = 0;
      if (a.laugh > 0) { const k = Math.min(1, a.laugh) * Math.abs(Math.sin(tt * 13)); a.spine?.rotateX(-0.16 * k); a.head?.rotateX(-0.22 * k); bob = 0.025 * k; }
      a.root.position.set(a.pos.x, bob, a.pos.z);
      let dy = a.yaw - a.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.root.rotation.y += dy * Math.min(1, dt * 6);
      v.set(a.pos.x, a.h + 0.32, a.pos.z).project(camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
      a.bubble.style.visibility = vis ? 'visible' : 'hidden';
      a.bubble.style.left = `${(v.x + 1) / 2 * innerWidth}px`; a.bubble.style.top = `${Math.max(90, (1 - v.y) / 2 * innerHeight)}px`;
    }
    if (shot === 'walk' || shot === 'enter') { const [p, l] = shots[shot](); cam[0].copy(p); cam[1].copy(l); }
    const k = Math.min(1, dt * 2.2); cp.lerp(cam[0], k); cl.lerp(cam[1], k);
    if (cp.distanceTo(cam[0]) > 6) { cp.copy(cam[0]); cl.copy(cam[1]); }
    player.x = cp.x; player.z = cp.z; player.yaw = Math.atan2(-(cl.x - cp.x), -(cl.z - cp.z)); player.pitch = Math.atan2(cl.y - 1.62, Math.hypot(cl.x - cp.x, cl.z - cp.z));
  };
}
