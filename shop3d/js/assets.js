// Free glTF models layered on top of the procedural world: a detailed Ferrari, and people walking dogs.
// Credits and licenses: vendor/models/CREDITS.md
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from '../vendor/addons/loaders/DRACOLoader.js';
import { clone as skClone } from '../vendor/addons/utils/SkeletonUtils.js';
import { warm } from './warm.js';

const FERRARI_YAW = 0, PERSON_YAW = 0, DOG_YAW = 0;
const loader = new GLTFLoader();
const draco = new DRACOLoader(); draco.setDecoderPath('vendor/addons/libs/draco/gltf/'); loader.setDRACOLoader(draco);
const load = (f) => loader.loadAsync('vendor/models/' + f).catch((e) => { console.warn('model failed', f, e); return null; });
// Height-fit using skinned (posed) bounds; plain geometry bounds of rigged models ignore the bone scale.
const fit = (obj, size) => {
  obj.updateMatrixWorld(true); const box = new THREE.Box3();
  obj.traverse((c) => { if (c.isSkinnedMesh) { c.skeleton.update(); c.computeBoundingBox(); box.union(c.boundingBox.clone().applyMatrix4(c.matrixWorld)); } else if (c.isMesh) box.expandByObject(c); });
  obj.scale.multiplyScalar(size / box.getSize(new THREE.Vector3()).y); return obj;
};
const shadows = (o) => o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; c.frustumCulled = false; } });

// Re-express the soldier's Mixamo walk on Michelle's rig: per-bone world-space rotation deltas from each rig's T-pose.
function retarget(target, source, name = 'Walk', swing = 0.2) {
  const clip = (g, n) => g.animations.find((a) => a.name === n), src = clip(source, name);
  const sRoot = source.scene, mRoot = target.scene, bones = [];
  mRoot.traverse((o) => { if (o.isBone && sRoot.getObjectByName(o.name)) bones.push(o); });
  const sm = new THREE.AnimationMixer(sRoot), mm = new THREE.AnimationMixer(mRoot);
  const pose = (mixer, c, t) => { mixer.stopAllAction(); mixer.clipAction(c).reset().play(); mixer.setTime(t); };
  const wq = (o) => o.getWorldQuaternion(new THREE.Quaternion());
  const restPose = (root, g) => { const c = clip(g, 'TPose'); if (c) pose(root === sRoot ? sm : mm, c, 0); root.updateMatrixWorld(true); };
  restPose(sRoot, source); restPose(mRoot, target);
  // The rigs face opposite ways in their T-poses; replaying the soldier's world-space motion unrotated bends Michelle's knees backward.
  const facing = (root) => { const f = root.getObjectByName('mixamorigLeftFoot'), t = root.getObjectByName('mixamorigLeftToeBase'); if (!f || !t) return 0; const d = t.getWorldPosition(new THREE.Vector3()).sub(f.getWorldPosition(new THREE.Vector3())); return Math.atan2(d.x, d.z); };
  const yawFix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), facing(mRoot) - facing(sRoot)), yawInv = yawFix.clone().invert();
  const sT = new Map(), mT = new Map(), sB = new Map(bones.map((b) => [b.name, sRoot.getObjectByName(b.name)]));
  // Arms ignore the soldier's motion (it threw Michelle's arms up): they hang at her sides with a gentle swing.
  const arm = {};
  for (const side of ['Left', 'Right']) {
    const a = mRoot.getObjectByName(`mixamorig${side}Arm`), f = mRoot.getObjectByName(`mixamorig${side}ForeArm`);
    if (!a || !f) continue; const dir = f.getWorldPosition(new THREE.Vector3()).sub(a.getWorldPosition(new THREE.Vector3())).normalize(), out = new THREE.Vector3(dir.x, 0, dir.z).normalize();
    arm[side] = { down: new THREE.Quaternion().setFromUnitVectors(dir, new THREE.Vector3(out.x * 0.12, -1, out.z * 0.12).normalize()), axis: out, sign: side === 'Left' ? 1 : -1 };
  }
  for (const b of bones) { sT.set(b.name, wq(sB.get(b.name)).invert()); mT.set(b.name, wq(b)); }
  const fps = 30, n = Math.ceil(src.duration * fps) + 1, times = new Float32Array(n), vals = new Map(bones.map((b) => [b.name, new Float32Array(n * 4)]));
  for (let i = 0; i < n; i++) {
    const t = Math.min(src.duration - 1e-4, i / fps); times[i] = t; pose(sm, src, t); sRoot.updateMatrixWorld(true);
    const mW = new Map();
    for (const b of bones) {
      const side = /(Left|Right)(Arm|ForeArm|Hand)$/.exec(b.name)?.[1], A = side && arm[side];
      const w = A ? new THREE.Quaternion().setFromAxisAngle(A.axis, A.sign * swing * Math.sin(2 * Math.PI * t / src.duration)).multiply(A.down).multiply(mT.get(b.name)) : yawFix.clone().multiply(wq(sB.get(b.name)).multiply(sT.get(b.name))).multiply(yawInv).multiply(mT.get(b.name)); mW.set(b.name, w);
      const pw = mW.get(b.parent?.name) || wq(b.parent);
      pw.clone().invert().multiply(w).toArray(vals.get(b.name), i * 4);
    }
  }
  sm.stopAllAction(); mm.stopAllAction();
  return new THREE.AnimationClip(name, src.duration, bones.map((b) => new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, vals.get(b.name))));
}

// Ferrari GLB paint: metallic red by default, glossy non-metallic for a custom colour. Returns the materials.
export function paintFerrari(car, color) {
  const body = new THREE.MeshPhysicalMaterial({ color: color ?? 0xd4141c, metalness: color == null ? 0.9 : 0.15, roughness: color == null ? 0.35 : 0.2, clearcoat: 1, clearcoatRoughness: 0.03 });
  if (color != null) body.userData.envScale = body.envMapIntensity = 0.3; // black paint otherwise mirrors the sunset sky as bronze
  const details = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.3 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x223040, metalness: 0.3, roughness: 0, transparent: true, opacity: 0.45 });
  const set = (n, m) => car.getObjectByName(n)?.traverse((c) => { if (c.isMesh) c.material = m; });
  set('body', body); ['rim_fl', 'rim_fr', 'rim_rr', 'rim_rl', 'trim'].forEach((n) => set(n, details)); set('glass', glass);
  return [body, details, glass];
}

// Imported vehicle GLBs (already black): scale to real size, wheels on the ground, nose toward +z. Returns { car, mats }.
export const GLB_CARS = { porsche: { scale: 1.03, y: 0.65, yaw: 0 }, honda: { scale: 1, y: 0, yaw: 0 },
  jaguar: { scale: 1, y: 0.01, yaw: 0 }, mustang: { scale: 0.0535, y: 0.003, yaw: 0 }, supra: { scale: 1, y: 0.015, yaw: 0 },
  bmw: { scale: 1, y: 0.005, yaw: -Math.PI / 2, normals: true }, gwagon: { scale: 1, y: -0.02, yaw: 0 },
  lambo: { scale: 1, fit: true, yaw: 0 } };
export function glbCar(kind, src) {
  const k = GLB_CARS[kind], car = new THREE.Group(), body = src.clone(true);
  body.scale.setScalar(k.scale); body.position.y = k.y ?? 0; body.rotation.y = k.yaw; car.add(body);
  if (k.normals) body.traverse((c) => { if (c.isMesh && !c.geometry.attributes.normal) c.geometry.computeVertexNormals(); });
  if (k.fit) body.position.y -= new THREE.Box3().setFromObject(body, true).min.y; // wheels on the ground
  const mats = new Set();
  body.traverse((c) => { if (c.isMesh && !c.material.transparent) { c.material.userData.envScale = c.material.envMapIntensity = 0.3; mats.add(c.material); } }); // black paint otherwise mirrors the sunset as bronze
  return { car, mats: [...mats] };
}

export async function addModels(scene, world, camera) {
  const [ferrari, michelle, soldier, shiba, husky] = await Promise.all(['ferrari.glb', 'michelle.glb', 'soldier.glb', 'shiba.glb', 'husky.glb'].map(load));
  const tickers = [];
  const ao = ferrari ? await new THREE.TextureLoader().loadAsync('vendor/models/ferrari_ao.png').catch(() => null) : null;

  if (michelle && soldier) {
    const walk = retarget(michelle, soldier);
    const dogs = [shiba, husky].filter(Boolean);
    const routes = [{ z: 19.9, x0: -55, x1: 55, x: -30, dir: 1, dog: 0 }, { z: 19.6, x0: -55, x1: 55, x: 24, dir: -1, dog: 1 }, { z: 19.3, x0: -45, x1: 45, x: -4, dir: -1, dog: 0 }];
    for (const r of routes) {
      const root = new THREE.Group(); scene.add(root);
      const person = fit(skClone(michelle.scene), 1.68); person.rotation.y = PERSON_YAW; shadows(person); root.add(person);
      const pm = new THREE.AnimationMixer(person); pm.clipAction(walk).play(); pm.update((Math.abs(r.x) * 0.37) % walk.duration);
      const hand = person.getObjectByName('mixamorigRightHand');
      (window.__walkers ||= []).push({ root, person, hand: () => hand?.getWorldPosition(new THREE.Vector3()) });
      const dg = dogs[r.dog % Math.max(1, dogs.length)]; let dog = null, dm = null;
      if (dg) {
        dog = fit(skClone(dg.scene), 0.55); dog.rotation.y = DOG_YAW; dog.position.set(-0.65, 0, 0.6); shadows(dog); root.add(dog);
        dm = new THREE.AnimationMixer(dog); const clip = dg.animations.find((c) => c.name === 'Walk'); if (clip) dm.clipAction(clip).play();
      }
      const pts = Array.from({ length: 10 }, () => new THREE.Vector3());
      const leash = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x1a1a1a })); leash.frustumCulled = false; if (dog && hand) scene.add(leash);
      const hp = new THREE.Vector3(), dp = new THREE.Vector3();
      let x = r.x, dir = r.dir;
      tickers.push((dt) => {
        x += dir * 1.15 * dt; if (x > r.x1) { x = r.x1; dir = -1; } else if (x < r.x0) { x = r.x0; dir = 1; }
        root.position.set(x, 0, r.z); root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        pm.update(dt); dm?.update(dt);
        if (dog && hand) {
          root.updateMatrixWorld(true); hand.getWorldPosition(hp); dog.getWorldPosition(dp); dp.x += dir * 0.28; dp.y = 0.36;
          pts.forEach((p, i) => { const t = i / (pts.length - 1); p.lerpVectors(hp, dp, t); p.y -= Math.sin(t * Math.PI) * 0.22; });
          leash.geometry.setFromPoints(pts);
        }
      });
    }
  }
  // A second walker (Sketchfab "3D person", bones renamed to Mixamo names so the soldier's walk retargets onto it).
  const [person2, delivery, dachshund] = await Promise.all(['person2.glb', 'delivery.glb', 'dachshund.glb'].map(load));
  if (person2 && soldier) {
    try {
      person2.scene.traverse((o) => { if (o.isBone) o.name = 'mixamorig' + o.name.replace(/_\d+$/, ''); });
      const walk2 = retarget(person2, soldier), root = new THREE.Group(), p = fit(skClone(person2.scene), 1.75); scene.add(root);
      p.updateMatrixWorld(true); const f = p.getObjectByName('mixamorigLeftFoot'), t = p.getObjectByName('mixamorigLeftToeBase');
      if (f && t) { const d = t.getWorldPosition(new THREE.Vector3()).sub(f.getWorldPosition(new THREE.Vector3())); p.rotation.y = -Math.atan2(d.x, d.z); }
      shadows(p); root.add(p);
      const pm = new THREE.AnimationMixer(p); pm.clipAction(walk2).play();
      let x = 12, dir = 1;
      tickers.push((dt) => {
        x += dir * 1.2 * dt; if (x > 52) { x = 52; dir = -1; } else if (x < -52) { x = -52; dir = 1; }
        root.position.set(x, 0, 19.45); root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; pm.update(dt);
      });
    } catch (e) { console.warn('person2 walk', e); }
  }
  // Static delivery person and dachshund: each jumps to a new sidewalk spot only while out of the camera's view.
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), sph = new THREE.Sphere();
  for (const [g, h, z0, z1] of [[delivery, 1.75, 0.9, 1.9], [dachshund, 0.34, 18.7, 20.3]]) {
    if (!g || !camera) continue;
    const o = g.scene, box = new THREE.Box3().setFromObject(o); o.scale.multiplyScalar(h / box.getSize(new THREE.Vector3()).y);
    box.setFromObject(o); o.position.y -= box.min.y; o.position.x -= (box.min.x + box.max.x) / 2; o.position.z -= (box.min.z + box.max.z) / 2;
    const root = new THREE.Group(); root.add(o); shadows(o); scene.add(root);
    const spawn = () => { root.position.set(-48 + Math.random() * 96, 0, z0 + Math.random() * (z1 - z0)); root.rotation.y = Math.random() * Math.PI * 2; };
    spawn(); let t = 0;
    tickers.push((dt) => {
      if ((t += dt) < 4) return; t = 0;
      camera.updateMatrixWorld(); pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
      if (!frustum.intersectsSphere(sph.set(root.position, h + 0.5)) && camera.position.distanceTo(root.position) > 12) spawn();
    });
  }
  // Cars: only two in the whole scene, picked from ones not seen yet; every 7 s outdoors one leaves and another parks.
  // Moving cars stay in a travel lane (near side z=6 heading +x, far side z=13.4 heading -x) and only swing into a bay
  // with empty bays either side; a lane lock lets just one car move at a time, so no car ever passes through another.
  const carGroup = new THREE.Group(); scene.add(carGroup); tickers.push(() => { carGroup.visible = !world.indoors; });
  const NEAR = 3.4, FAR = 17.3, LANE_N = 6, LANE_F = 13.4, E = Math.PI / 2;
  const sleep = (sec) => new Promise((r) => { let t = 0; tickers.push((dt) => { if ((t += dt) >= sec) { r(); return true; } }); });
  const path = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const follow = (car, curve, ease, reverse = false) => new Promise((done) => {
    const T = Math.max(2.5, curve.getLength() / 7); let t = 0;
    tickers.push((dt) => {
      t = Math.min(T, t + dt); const s = t / T, u = ease === 'out' ? 1 - (1 - s) ** 2 : ease === 'in' ? s * s : s * s * (3 - 2 * s);
      curve.getPointAt(u, car.position); const tg = curve.getTangentAt(u), k = reverse ? -1 : 1;
      car.rotation.y = Math.atan2(k * tg.x, k * tg.z) + (car.userData.yaw || 0);
      if (t >= T) { done(); return true; }
    });
  });
  let laneLock = Promise.resolve();
  const inLane = (f) => (laneLock = laneLock.then(f).catch((e) => console.warn('car move', e)));
  const makeCar = async (kind, color) => {
    let car, mats;
    if (kind === 'ferrari') {
      if (!ferrari) return null;
      car = ferrari.scene.clone(true); mats = paintFerrari(car, color); car.userData.shared = true; car.userData.yaw = FERRARI_YAW;
      if (ao) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4), new THREE.MeshBasicMaterial({ map: ao, blending: THREE.MultiplyBlending, toneMapped: false, transparent: true })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; sh.renderOrder = 2; car.add(sh); }
    } else {
      if (!GLB_CARS[kind]) return null;
      const g = await load(kind + '.glb'); if (!g) return null;
      ({ car, mats } = glbCar(kind, g.scene));
      car.traverse((c) => { if (c.isMesh && /SHADE|^Plane_0/.test(c.name)) c.castShadow = false; });
    }
    shadows(car); car.userData.mats = mats; world.carMats.push(...mats); world.onCar?.();
    await warm(car); return car;
  };
  const unload = (car) => {
    carGroup.remove(car);
    const ms = new Set(car.userData.mats), keep = world.carMats.filter((m) => !ms.has(m)); world.carMats.length = 0; world.carMats.push(...keep);
    if (car.userData.shared) return;
    car.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [].concat(o.material)) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose(); } });
  };
  const block = (car) => { car.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(car); car.userData.box = { minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z }; world.colliders.push(car.userData.box); };
  const unblock = (car) => { const i = world.colliders.indexOf(car.userData.box); if (i >= 0) world.colliders.splice(i, 1); };
  const dropPlaceholder = (spot) => {
    if (!spot.group) return; scene.remove(spot.group); spot.group.visible = false;
    for (let i = world.colliders.length; i--;) { const c = world.colliders[i]; if (Math.abs((c.minX + c.maxX) / 2 - spot.x) < 1.5 && Math.abs((c.minZ + c.maxZ) / 2 - spot.z) < 1.5) world.colliders.splice(i, 1); }
  };

  const drives = world.carSpots.filter((s) => s.z < 0).map((spot) => ({ spot, car: null }));
  const slots = [];
  for (let k = -1; k <= 13; k++) {
    const x = -36.5 + 6 * k;
    if (drives.every((d) => Math.abs(d.spot.x - x) > 9)) slots.push({ x, z: NEAR, dir: 1 });
    slots.push({ x, z: FAR, dir: -1 });
  }
  const ALL = ['porsche', 'lambo', 'ferrari', 'bmw', 'mustang', 'supra', 'jaguar', 'honda', 'gwagon'], ferrariColor = world.carSpots.find((s) => s.kind === 'ferrari')?.color;
  const spots = [...drives.map((d) => ({ x: d.spot.x, z: d.spot.z, drive: true })), ...slots.filter((s) => Math.abs(s.x) < 50)], parked = [];
  let unseen = [];
  const pick = () => { const busy = new Set(parked.map((c) => c.kind)); if (!unseen.some((k) => !busy.has(k))) unseen = ALL.filter((k) => !busy.has(k)); const c = unseen.filter((k) => !busy.has(k)), k = c[Math.floor(Math.random() * c.length)]; unseen.splice(unseen.indexOf(k), 1); return k; };
  const open = (s) => parked.every((c) => c.spot !== s && (c.spot.drive || s.drive || c.spot.z !== s.z || Math.abs(c.spot.x - s.x) >= 12));
  const arrive = (kind, spot) => inLane(async () => {
    if (!spot || !open(spot)) return;
    const car = await makeCar(kind, kind === 'ferrari' ? ferrariColor : undefined); if (!car) return;
    const rec = { car, kind, spot }; parked.push(rec); const { x, z } = spot;
    if (spot.drive) {
      car.position.set(x - 70, 0, LANE_N); car.rotation.y = E + (car.userData.yaw || 0); carGroup.add(car);
      await follow(car, path([[x - 70, LANE_N], [x - 20, LANE_N], [x + 6, LANE_N]]), 'out');
      await follow(car, path([[x + 6, LANE_N], [x + 2.5, LANE_N - 1], [x, 0.5], [x, z]]), 'inout', true);
    } else {
      const { dir } = spot, lane = dir > 0 ? LANE_N : LANE_F, c = path([[x - dir * 70, lane], [x - dir * 12, lane], [x - dir * 6, (lane + z) / 2], [x - dir * 1.5, z], [x, z]]);
      c.getPointAt(0, car.position); car.rotation.y = dir * E + (car.userData.yaw || 0); carGroup.add(car);
      await follow(car, c, 'out');
    }
    block(car);
  });
  const leave = (rec) => inLane(async () => {
    unblock(rec.car); const { x, z } = rec.spot;
    if (rec.spot.drive) await follow(rec.car, path([[x, z], [x, 0.5], [x + 2.5, LANE_N - 1], [x + 8, LANE_N], [x + 70, LANE_N]]), 'in');
    else { const { dir } = rec.spot, lane = dir > 0 ? LANE_N : LANE_F; await follow(rec.car, path([[x, z], [x + dir * 1.5, z], [x + dir * 6, (lane + z) / 2], [x + dir * 12, lane], [x + dir * 70, lane]]), 'in'); }
    parked.splice(parked.indexOf(rec), 1); unload(rec.car);
  });
  const sleepOutside = (sec) => new Promise((r) => { let t = 0; tickers.push((dt) => { if (!world.indoors && (t += dt) >= sec) { r(); return true; } }); });
  const randomOpen = () => { const o = spots.filter(open); return o[Math.floor(Math.random() * o.length)]; };
  const placeCars = async () => {
    for (const d of drives) dropPlaceholder(d.spot);
    await arrive(pick(), randomOpen()); await arrive(pick(), randomOpen());
    for (;;) {
      await sleepOutside(7);
      const out = parked[Math.floor(Math.random() * parked.length)]; if (out) await leave(out);
      await arrive(pick(), randomOpen());
    }
  };
  placeCars();
  return (dt) => { for (let i = tickers.length; i--;) if (tickers[i](dt) === true) tickers.splice(i, 1); };
}

// Ad mode cast: Michelle and the "3D person", each with the soldier's walk and idle retargeted onto them.
export async function makeActors() {
  const [mi, p2, so] = await Promise.all(['michelle.glb', 'person2.glb', 'soldier.glb'].map(load));
  if (!mi || !p2 || !so) return null;
  p2.scene.traverse((o) => { if (o.isBone) o.name = 'mixamorig' + o.name.replace(/_\d+$/, ''); });
  const mk = (g, h, faceFix) => {
    const walk = retarget(g, so, 'Walk'), idle = retarget(g, so, 'Idle', 0.03), model = fit(skClone(g.scene), h), root = new THREE.Group();
    if (faceFix) { model.updateMatrixWorld(true); const f = model.getObjectByName('mixamorigLeftFoot'), t = model.getObjectByName('mixamorigLeftToeBase'); if (f && t) { const d = t.getWorldPosition(new THREE.Vector3()).sub(f.getWorldPosition(new THREE.Vector3())); model.rotation.y = -Math.atan2(d.x, d.z); } }
    shadows(model); root.add(model);
    const mixer = new THREE.AnimationMixer(model), aw = mixer.clipAction(walk), ai = mixer.clipAction(idle); aw.play(); ai.play(); aw.weight = 0; ai.weight = 1;
    const samba = g.animations.find((c) => c.name === 'SambaDance'), as = samba ? mixer.clipAction(samba) : null; if (as) { as.play(); as.weight = 0; }
    return { root, model, mixer, aw, ai, as, head: model.getObjectByName('mixamorigHead'), spine: model.getObjectByName('mixamorigSpine1') || model.getObjectByName('mixamorigSpine'), h };
  };
  return [mk(mi, 1.68, false), mk(p2, 1.8, true)];
}

// A dog (Shiba by default) for the ?ad=3&dance=puppy clip and the stand-up page; the caller animates the dance or talking.
export async function makePuppy(file = 'shiba.glb', size = 0.62) {
  const d = await load(file); if (!d) return null;
  const model = fit(skClone(d.scene), size), root = new THREE.Group(); model.rotation.y = DOG_YAW; shadows(model); root.add(model);
  const mixer = new THREE.AnimationMixer(model), clip = d.animations.find((c) => c.name === 'Idle_2') || d.animations.find((c) => c.name === 'Idle');
  if (clip) mixer.clipAction(clip).play();
  return { root, model, mixer, clips: d.animations };
}
