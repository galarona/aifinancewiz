// Shared Christmas effects: falling snow around the camera, and a sparkle ring around one product.
import * as THREE from 'three';

let dotTex = null;
export function dot() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  dotTex = new THREE.CanvasTexture(c); dotTex.colorSpace = THREE.SRGBColorSpace; return dotTex;
}

export function makeSnow(scene, n = 2600) {
  const sp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { sp[i * 3] = Math.random() * 50 - 25; sp[i * 3 + 1] = Math.random() * 30 - 15; sp[i * 3 + 2] = Math.random() * 50 - 25; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: dot(), size: 0.13, transparent: true, depthWrite: false, opacity: 0.9, fog: false }));
  pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts); let T = 0;
  return {
    pts,
    tick(dt, at, show) {
      pts.visible = show; if (!show) return; T += dt;
      for (let i = 0; i < n; i++) { const j = i * 3; sp[j + 1] -= dt * (0.7 + (i % 7) * 0.09); sp[j] += Math.sin(T * 0.8 + i) * dt * 0.3;
        if (sp[j] - at.x > 25) sp[j] -= 50; else if (sp[j] - at.x < -25) sp[j] += 50; if (sp[j + 2] - at.z > 25) sp[j + 2] -= 50; else if (sp[j + 2] - at.z < -25) sp[j + 2] += 50;
        if (sp[j + 1] - at.y < -15) sp[j + 1] += 30; else if (sp[j + 1] - at.y > 15) sp[j + 1] -= 30; }
      g.attributes.position.needsUpdate = true;
    },
  };
}

export function makeSparkle(scene, n = 90) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const c = g.attributes.color.array; for (let i = 0; i < n; i++) { c[i * 3] = 1; c[i * 3 + 1] = 0.82; c[i * 3 + 2] = 0.45; }
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.07, map: dot(), vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; pts.renderOrder = 6; pts.visible = false; scene.add(pts);
  let at = null, item = null, T = 0; const bx = new THREE.Box3();
  return {
    pts,
    set(obj) {
      if (obj === item) return; item = obj; pts.visible = !!obj; if (!obj) { at = null; return; }
      bx.setFromObject(obj); const s = bx.getSize(new THREE.Vector3());
      at = { c: bx.getCenter(new THREE.Vector3()), R: Math.max(0.22, Math.max(s.x, s.y, s.z) * 0.75), H: Math.max(0.2, s.y) };
    },
    tick(dt) {
      if (!at) return; T += dt; const a = g.attributes.position.array;
      for (let i = 0; i < n; i++) { const an = i * 2.4 + T * (0.6 + (i % 5) * 0.15), rr = at.R * (1 + 0.15 * Math.sin(T * 3 + i));
        a[i * 3] = at.c.x + Math.cos(an) * rr; a[i * 3 + 1] = at.c.y + ((i * 0.618) % 1 - 0.5) * at.H * 1.1 + Math.sin(T * 2 + i) * 0.03; a[i * 3 + 2] = at.c.z + Math.sin(an) * rr; }
      g.attributes.position.needsUpdate = true; pts.material.opacity = 0.65 + 0.35 * Math.sin(T * 6);
    },
  };
}
