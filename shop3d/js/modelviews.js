// Many spinning 3D previews drawn by ONE WebGL canvas laid over the page (scissor per tile), so a long scrolling
// list doesn't need a WebGL context per item. Used by gallery.html and the in-app "Products" view.
import * as THREE from 'three';

export function modelViews(canvas, { root = null, renderer: shared = null } = {}) {
  // Each tile gets its own 2D canvas that scrolls natively with the page; one hidden WebGL canvas renders a tile at a
  // time and is copied in. A single overlay canvas drifts out of place while iOS scrolls on the compositor thread.
  canvas.style.display = 'none';
  // shared: draw with the page's own renderer (in a corner of its canvas, under the opaque list) so every texture is
  // uploaded to the GPU once; a second context duplicated them and crashed iPhone Safari
  const renderer = shared || new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, alpha: true });
  if (!shared) { renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setClearColor(0, 0); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace; }
  // soft studio reflections so metal and car paint don't render black
  const env = (() => {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x777777, side: THREE.BackSide })));
    for (const [x, y, z, w, h, k] of [[0, 4.9, 0, 6, 6, 5], [-4.9, 1, 1, 4, 3, 3], [4.9, 1, -1, 4, 3, 2], [0, 0, 4.9, 5, 2, 1.5]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    }
    return new THREE.PMREMGenerator(renderer).fromScene(s, 0.04).texture;
  })();
  const views = [];
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { io.unobserve(e.target); load(views.find((v) => v.el === e.target)); }
  }), { root, rootMargin: '120px' });

  async function load(v) {
    let r;
    try { r = await v.make(); } catch (e) { console.warn('preview failed', e); v.onload?.(null); return; }
    if (r.image) { // baked billboard atlas: flip through its angles
      v.el.style.backgroundImage = `url(${r.image}), radial-gradient(circle at 50% 40%,#fff,#e4dfd4)`;
      v.el.style.backgroundSize = `${r.views * 100}% auto, cover`; v.el.style.backgroundPosition = '0% 100%, 0 0';
      v.atlas = r.views; v.onload?.(null); return;
    }
    const { obj, mixer } = r;
    obj.removeFromParent(); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0);
    const scene = new THREE.Scene(); scene.environment = env;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f70, 1.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, 3); scene.add(sun);
    const pivot = new THREE.Group(); pivot.add(obj); scene.add(pivot);
    obj.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    const cam = new THREE.PerspectiveCamera(30, 1);
    let lastRad = 0;
    const refit = () => {
      const ry = pivot.rotation.y, op = obj.position.clone(); pivot.rotation.y = 0; obj.position.set(0, 0, 0); pivot.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj, true); pivot.rotation.y = ry;
      const rad = box.isEmpty() ? 0 : box.getSize(new THREE.Vector3()).length() / 2;
      if (!rad || Math.abs(rad - lastRad) < lastRad * 0.03) { obj.position.copy(op); return; }
      lastRad = rad; obj.position.copy(box.getCenter(new THREE.Vector3())).negate();
      cam.position.set(0, rad * 0.45, rad / Math.sin(THREE.MathUtils.degToRad(15)) * 0.95); cam.near = rad / 50; cam.far = rad * 20;
      cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
    };
    refit(); Object.assign(v, { scene, pivot, mixer, cam, refit, rn: 0, rt: 0 });
    v.onload?.(obj);
    setTimeout(() => { refit(); v.onload?.(obj); }, 3000); // GLB-backed products fill in after their loader finishes
  }

  const clock = new THREE.Clock(), glc = renderer.domElement;
  function frame() {
    const dt = Math.min(0.05, clock.getDelta()), pr = renderer.getPixelRatio(), vh = innerHeight;
    const full = shared && renderer.getViewport(new THREE.Vector4()), cc = shared && renderer.getClearColor(new THREE.Color()), ca = shared && renderer.getClearAlpha();
    if (shared) { renderer.setClearColor(0xffffff, 1); renderer.setScissorTest(true); }
    for (const v of views) {
      const r = v.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh || r.width === 0) continue;
      if (v.spin) v.ang += dt * 0.6;
      if (v.atlas) { if (v.spin) v.el.style.backgroundPosition = `${(Math.floor(v.ang * 1.3) % v.atlas) / (v.atlas - 1) * 100}% 100%, 0 0`; continue; }
      if (!v.scene) continue;
      const w = Math.round(r.width * pr), h = Math.round(r.height * pr);
      if (shared) { renderer.setViewport(0, 0, r.width, r.height); renderer.setScissor(0, 0, r.width, r.height); } else if (glc.width !== w || glc.height !== h) renderer.setSize(r.width, r.height, false);
      if (v.c.width !== w || v.c.height !== h) { v.c.width = w; v.c.height = h; }
      if (Math.abs(v.cam.aspect - r.width / r.height) > 1e-3) { v.cam.aspect = r.width / r.height; v.cam.updateProjectionMatrix(); }
      if (v.rn < 12 && (v.rt += dt) > 1) { v.rt = 0; v.rn++; v.refit(); }
      v.pivot.rotation.y = v.ang; v.mixer?.update(v.spin ? dt : 0); if (!v.anims) { v.anims = []; v.scene.traverse((o) => o.userData.anim && v.anims.push(o.userData.anim)); } for (const f of v.anims) f(v.ang * 1.7);
      renderer.render(v.scene, v.cam);
      v.ctx.clearRect(0, 0, w, h); if (shared) v.ctx.drawImage(glc, 0, glc.height - h, w, h, 0, 0, w, h); else v.ctx.drawImage(glc, 0, 0);
    }
    if (shared) { renderer.setScissorTest(false); renderer.setViewport(full); renderer.setClearColor(cc, ca); }
  }
  return {
    // el: the tile's square area; make(): async → { obj, mixer? } or { image, views } for a billboard atlas
    add(el, make, onload) {
      const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.appendChild(c);
      const v = { el, make, onload, spin: true, ang: 0.6, c, ctx: c.getContext('2d') }; views.push(v); io.observe(el); return v;
    },
    start() { clock.getDelta(); if (!shared) renderer.setAnimationLoop(frame); },
    stop() { if (!shared) renderer.setAnimationLoop(null); },
    frame: () => frame(),
    // free the GPU copies of every preview (a second WebGL context duplicates the world's textures)
    dispose() { io.disconnect(); if (shared) { views.length = 0; env.dispose(); return; } renderer.setAnimationLoop(null); for (const v of views) v.scene?.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) m.dispose(); } }); views.length = 0; renderer.dispose(); renderer.forceContextLoss(); },
  };
}

// triangle count and largest texture width of a loaded model
export function modelStats(obj) {
  let tris = 0, tex = 0; const seen = new Set();
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
    for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) {
      const t = m?.[k]; if (!t || seen.has(t)) continue; seen.add(t); tex = Math.max(tex, t.image?.width || 0);
    }
  });
  return { tris: Math.round(tris), tex };
}
