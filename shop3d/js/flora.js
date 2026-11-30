// Photoreal Poly Haven (CC0) trees and potted plants. They replace the simple procedural ones once loaded.
// Trees are baked billboards (tools/bake_impostor.py); potted plants are shrunk meshes (tools/flora_lod.py).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { warm } from './warm.js';
import { fetchModel } from './products.js';
import { track } from './progress.js';

const BASE = 'models/flora/';

function impostorMesh(meta, tex, recs) {
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uImp = { value: new THREE.Vector3(meta.views, meta.w, meta.h) };
    s.vertexShader = 'uniform vec3 uImp;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec3 org = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      float sc = length(instanceMatrix[0].xyz);
      vec3 toCam = cameraPosition - org; toCam.y = 0.0; float camD = length(toCam); toCam = camD > 1e-4 ? toCam / camD : vec3(0.0, 0.0, 1.0);
      vec3 right = vec3(toCam.z, 0.0, -toCam.x);
      float yaw = atan(-instanceMatrix[0].z, instanceMatrix[0].x);
      float step = 6.2831853 / uImp.x;
      float frame = mod(floor((atan(toCam.x, toCam.z) - yaw) / step + 0.5), uImp.x);
      vMapUv.x = (frame + uv.x) / uImp.x;
      vec3 wp = org + right * position.x * uImp.y * sc + vec3(0.0, position.y * uImp.z * sc, 0.0);
      if (camD < 1.3) wp = org; // standing at the trunk: hide rather than fill the screen
      vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      vNormal = normalize((viewMatrix * vec4(normalize(toCam * 0.5 + vec3(0.0, 0.85, 0.0)), 0.0)).xyz);`);
  };
  const im = new THREE.InstancedMesh(geo, mat, recs.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  recs.forEach((r, i) => { const s = r.h / meta.h; im.setMatrixAt(i, m4.compose(new THREE.Vector3(r.x, r.y || 0, r.z), q.setFromAxisAngle(up, r.rot), new THREE.Vector3(s, s, s))); });
  im.frustumCulled = false;
  return im;
}

export async function addFlora(scene, world) {
  const recs = world.flora || [];
  if (!recs.length) return;
  const meta = await fetch(BASE + 'impostors.json').then((r) => r.json()).catch(() => ({}));
  const texLoader = new THREE.TextureLoader(), gl = new GLTFLoader();
  const byModel = new Map();
  for (const r of recs) { const k = r.model; if (!byModel.has(k)) byModel.set(k, []); byModel.get(k).push(r); }
  await Promise.all([...byModel].map(async ([name, list]) => {
    if (name.startsWith('p:')) {
      const g = await fetchModel('vendor/models/p/' + name.slice(2) + '.bin').catch((e) => { console.warn('flora model failed', name, e); return null; });
      if (!g) return;
      if (list[0].rx) g.scene.rotation.x = list[0].rx;
      g.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g.scene), h = box.max.y - box.min.y, base = new THREE.Matrix4().makeTranslation(0, -box.min.y, 0);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), meshes = [];
      g.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
      const chunks = new Map();
      for (const r of list) { const k = Math.floor(r.x / 30) + ':' + Math.floor(r.z / 30); if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(r); }
      for (const part of chunks.values()) for (const o of meshes) {
        const im = new THREE.InstancedMesh(o.geometry, o.material, part.length);
        part.forEach((r, i) => { const s = r.h / h; im.setMatrixAt(i, m4.compose(new THREE.Vector3(r.x, r.y || 0, r.z), q.setFromAxisAngle(up, r.rot), new THREE.Vector3(s, s, s)).multiply(base).multiply(o.matrixWorld)); });
        im.castShadow = name === 'p:envshrub' || (name === 'p:envpalm' && list.length < 60); im.receiveShadow = true; im.computeBoundingSphere();
        (world.plantChunks ||= []).push({ im, x: part.reduce((t, r) => t + r.x, 0) / part.length, z: part.reduce((t, r) => t + r.z, 0) / part.length });
        scene.add(await warm(im));
      }
    } else if (meta[name]) {
      const tex = await track(texLoader.loadAsync(BASE + meta[name].file)).catch(() => null);
      if (!tex) return;
      scene.add(await warm(impostorMesh(meta[name], tex, list)));
    } else {
      const g = await track(gl.loadAsync(BASE + name + '.glb')).catch(() => null);
      if (!g) return;
      const box = new THREE.Box3().setFromObject(g.scene), h = box.max.y - box.min.y;
      g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      await warm(g.scene);
      for (const r of list) {
        const c = g.scene.clone(true), s = r.h / h; c.scale.setScalar(s); c.rotation.y = r.rot; c.position.set(r.x, r.y || 0, r.z);
        (r.parent || scene).add(c);
      }
    }
    for (const r of list) { for (const o of r.objs || []) o.visible = false; if (r.cards) world.hideLeafCards(r.cards); }
  }));
}
