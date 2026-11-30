#!/usr/bin/env python3
"""Turn a real 360-degree video (or a folder of photos) of an object into a textured GLB product for the app.

    python3 tools/video_to_3d.py kettle.mp4 --key mykettle --title "Retro Electric Kettle" \
        --brand Smeg --price 199.95 --height-cm 25 --amazon

Output: models/scanned/<key>.glb plus an entry in models/scanned/index.json and js/scanned.js, so the
product loads with a real-size click target and a product card. Put '<key>' in an `items` list in
js/houses.js to place it on a table, shelf or counter.

Backends (free, no API keys):
  apple   macOS 12+ with Apple silicon or AMD GPU: RealityKit Object Capture via tools/photogrammetry.swift.
  colmap  Linux/Windows/macOS: COLMAP (camera poses) + OpenMVS (dense mesh + texture). Uses native binaries
          if on PATH, otherwise Docker images colmap/colmap and openmvs/openmvs-ubuntu. NVIDIA GPU speeds up
          COLMAP; CPU works but is slow.
  auto    apple on macOS, otherwise colmap.

Filming tips: walk slowly around the object twice (once at its height, once from above), keep it filling
most of the frame, use soft even light, avoid a busy background. Glossy and chrome surfaces reconstruct
poorly; dulling spray or a polarizer helps. Python deps: pip install trimesh pillow numpy  (optional:
"rembg[cpu]" to cut out the background, which usually gives a much cleaner model).
"""
import argparse, json, math, os, platform, re, shutil, subprocess, sys
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent
IMG_EXT = {'.jpg', '.jpeg', '.png', '.heic', '.heif', '.tif', '.tiff'}
QUALITY = {  # frame long side, OpenMVS densify resolution level, target faces, texture size
    'draft': dict(px=1280, level=2, faces=40000, tex=2048, apple='reduced'),
    'medium': dict(px=1920, level=1, faces=120000, tex=4096, apple='medium'),
    'high': dict(px=3200, level=0, faces=300000, tex=8192, apple='full'),
}


def log(*a):
    print('[video_to_3d]', *a, flush=True)


def run(cmd, **kw):
    log('$', ' '.join(str(c) for c in cmd))
    subprocess.run([str(c) for c in cmd], check=True, **kw)


# ---------------------------------------------------------------- frames
def sharpness(path, Image, np):
    g = np.asarray(Image.open(path).convert('L').resize((480, 360)), dtype=np.float32)
    lap = g[1:-1, 1:-1] * 4 - g[:-2, 1:-1] - g[2:, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:]
    return float(lap.var())


def extract_frames(src, out, n, px):
    from PIL import Image
    import numpy as np
    out.mkdir(parents=True, exist_ok=True)
    src = Path(src)
    if src.is_dir():
        from PIL import ImageOps
        files = sorted(p for p in src.iterdir() if p.suffix.lower() in IMG_EXT)
        step = max(1, len(files) / n)
        files = [files[int(i * step)] for i in range(min(n, len(files)))]
        if any(p.suffix.lower() in ('.heic', '.heif') for p in files):
            try:
                from pillow_heif import register_heif_opener
                register_heif_opener()
            except ImportError:
                sys.exit('HEIC photos need: pip install pillow-heif (or export them as JPEG)')
        for i, f in enumerate(files):
            im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')
            im.thumbnail((px, px)); im.save(out / f'f{i:04d}.jpg', quality=95)
        return
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                         '-of', 'csv=p=0', str(src)]).decode().strip())
    raw = out.parent / 'raw'; shutil.rmtree(raw, ignore_errors=True); raw.mkdir()
    over = 3  # take 3 candidates per kept frame and keep the sharpest (motion blur kills reconstruction)
    fps = n * over / dur
    run(['ffmpeg', '-v', 'error', '-i', src, '-vf', f"fps={fps:.4f},scale='if(gt(iw,ih),min({px},iw),-2)':'if(gt(iw,ih),-2,min({px},ih))'",
         '-q:v', '2', raw / 'c%05d.jpg'])
    cands = sorted(raw.glob('c*.jpg'))
    for i in range(0, len(cands), over):
        group = cands[i:i + over]
        best = max(group, key=lambda p: sharpness(p, Image, np))
        shutil.move(best, out / f'f{i // over:04d}.jpg')
    shutil.rmtree(raw)
    log(f'kept {len(list(out.glob("*.jpg")))} sharp frames from {dur:.1f}s of video')


def cut_out(frames, masks, masked, hands, max_hand=0.35):
    """Keep only the object: masks for COLMAP features, black-background copies for dense reconstruction.

    The background, the table and (with hands=True) any skin-colored hand touching the object are removed, so a
    static camera filming an object spun by hand works like walking around it. Frames where a hand covers more
    than max_hand of the object are dropped entirely."""
    try:
        from rembg import remove, new_session
    except ImportError:
        log('rembg not installed; skipping background removal (pip install "rembg[cpu]")')
        return False
    import numpy as np
    from PIL import Image, ImageOps
    from scipy import ndimage
    shutil.rmtree(masked.parent / 'features', ignore_errors=True)
    masks.mkdir(exist_ok=True); masked.mkdir(exist_ok=True)
    sess = new_session('isnet-general-use')
    hand_model = hand_detector() if hands else None
    files = sorted(frames.glob('*.jpg'))
    kept = dropped = 0
    for i, f in enumerate(files):
        im = Image.open(f).convert('RGB')
        obj = np.asarray(remove(im, session=sess, only_mask=True)) > 128
        r = max(2, round(max(im.size) / 400))
        if hands:
            if hand_model:  # landmark masks only: a skin-color rule also erases gold, wood and tan objects
                skin = hand_model(im)
            else:
                ycc = np.asarray(im.convert('YCbCr')).astype(np.int16)
                skin = (ycc[..., 2] >= 143) & (ycc[..., 2] <= 180) & (ycc[..., 1] >= 77) & (ycc[..., 1] <= 127)
                skin = ndimage.binary_opening(skin, iterations=r)  # ignore isolated warm pixels on the object
            skin = ndimage.binary_dilation(skin, iterations=4 * r)  # plus a margin for blurry fingers
            if (skin & obj).sum() > max_hand * max(1, obj.sum()):
                dropped += 1; continue
            obj &= ~skin
        lab, n = ndimage.label(obj)
        if n == 0:
            dropped += 1; continue
        sizes = ndimage.sum(obj, lab, range(1, n + 1))
        obj = np.isin(lab, 1 + np.flatnonzero(sizes >= 0.1 * sizes.max()))  # drop specks of table/background
        obj = ndimage.binary_erosion(obj, iterations=r)  # stay off the edge so no background leaks in
        m = Image.fromarray((obj * 255).astype(np.uint8))
        m.save(masks / (f.name + '.png'))
        Image.composite(im, Image.new('RGB', im.size), m).save(masked / f.name, quality=95)
        (masked.parent / 'features').mkdir(exist_ok=True)
        Image.composite(ImageOps.equalize(im, mask=m), Image.new('RGB', im.size), m).save(masked.parent / 'features' / f.name, quality=95)
        kept += 1
        if i % 10 == 0: log(f'cut out object {i + 1}/{len(files)}')
    log(f'object cut out in {kept} frames, {dropped} dropped (hand covering it or nothing found)')
    if kept < 20: sys.exit('Too few usable frames after background/hand removal.')
    return True


def hand_detector():
    """Optional MediaPipe hand landmarks (pip install mediapipe), unioned with the skin-color mask."""
    try:
        import numpy as np, mediapipe as mp, urllib.request
        from PIL import ImageDraw, Image
        from mediapipe.tasks.python import vision, BaseOptions
    except ImportError:
        return None
    path = Path.home() / '.cache' / 'video_to_3d' / 'hand_landmarker.task'
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve('https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task', path)
    det = vision.HandLandmarker.create_from_options(vision.HandLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=str(path)), num_hands=2,
        min_hand_detection_confidence=0.3, min_hand_presence_confidence=0.3))
    bones = vision.HandLandmarksConnections.HAND_CONNECTIONS

    def detect(im):
        W, H = im.size
        m = Image.new('L', im.size); d = ImageDraw.Draw(m)
        for lm in det.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(im))).hand_landmarks:
            P = [(p.x * W, p.y * H) for p in lm]
            w = int(0.45 * math.dist(P[0], P[9]))  # finger width from palm length
            d.polygon([P[i] for i in (0, 1, 5, 9, 13, 17)], fill=255)
            for b in bones: d.line([P[b.start], P[b.end]], fill=255, width=w)
            for x, y in P: d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255)
        return np.asarray(m) > 0
    return detect


# ---------------------------------------------------------------- COLMAP + OpenMVS
def has_nvidia():
    return shutil.which('nvidia-smi') is not None and subprocess.run(['nvidia-smi'], capture_output=True).returncode == 0


class Tools:
    """Runs COLMAP/OpenMVS natively when installed, else in Docker with the work dir mounted at /w."""

    def __init__(self, work, force_docker=False):
        self.work = work
        self.gpu = has_nvidia()
        self.native_colmap = shutil.which('colmap') and not force_docker
        self.native_mvs = shutil.which('DensifyPointCloud') and not force_docker
        if not (self.native_colmap and self.native_mvs) and not shutil.which('docker'):
            sys.exit('Need COLMAP + OpenMVS on PATH, or Docker. See the README section "Real products from video".')

    def _docker(self, image, cmd):
        gpu = ['--gpus', 'all'] if self.gpu else []
        uid = ['-u', f'{os.getuid()}:{os.getgid()}'] if hasattr(os, 'getuid') else []
        return ['docker', 'run', '--rm', *gpu, *uid, '-v', f'{self.work}:/w', '-w', '/w', image, *cmd]

    def p(self, path, native):  # path as seen by the tool
        return str(path) if native else '/w/' + str(Path(path).relative_to(self.work)).replace('\\', '/')

    def colmap(self, *args):
        run(['colmap', *args] if self.native_colmap else self._docker('colmap/colmap:latest', ['colmap', *args]))

    def mvs(self, tool, *args):
        run([tool, *args] if self.native_mvs else self._docker('openmvs/openmvs-ubuntu:latest', [tool, *args]))


def colmap_openmvs(work, images, masks, q, force_docker, turntable=False):
    t = Tools(work, force_docker)
    C, M = (lambda p: t.p(p, t.native_colmap)), (lambda p: t.p(p, t.native_mvs))
    db, sparse, dense = work / 'colmap.db', work / 'sparse', work / 'dense'
    for p in (db,): p.unlink(missing_ok=True)
    shutil.rmtree(sparse, ignore_errors=True); shutil.rmtree(dense, ignore_errors=True); sparse.mkdir()
    n = len(list(images.glob('*.jpg')))
    gpu = '1' if t.gpu else '0'
    # plain, low-texture products need every feature they have: contrast-equalized copies (if any) for tracking,
    # more/denser SIFT, and a mapper that accepts fewer matches
    feat = images.parent / 'features' if (images.parent / 'features').is_dir() and masks else images
    from PIL import Image
    one_cam = len({Image.open(p).size for p in feat.glob('*.jpg')}) <= 1  # mixed portrait/landscape photos need one camera each
    ex = ['feature_extractor', '--database_path', C(db), '--image_path', C(feat),
          '--ImageReader.single_camera', '1' if one_cam else '0', '--ImageReader.camera_model', 'SIMPLE_RADIAL',
          '--SiftExtraction.use_gpu', gpu, '--SiftExtraction.max_image_size', str(q['px']),
          '--SiftExtraction.max_num_features', '16384', '--SiftExtraction.peak_threshold', '0.004']
    if not t.gpu: ex += ['--SiftExtraction.estimate_affine_shape', '1', '--SiftExtraction.domain_size_pooling', '1']
    if masks: ex += ['--ImageReader.mask_path', C(masks)]
    t.colmap(*ex)
    if turntable:  # only match frames close in time: a turned object often looks alike from opposite sides
        t.colmap('sequential_matcher', '--database_path', C(db), '--SiftMatching.use_gpu', gpu, '--SiftMatching.guided_matching', '1',
                 '--SequentialMatching.overlap', '20', '--SequentialMatching.quadratic_overlap', '0')
    elif n <= 200:
        t.colmap('exhaustive_matcher', '--database_path', C(db), '--SiftMatching.use_gpu', gpu, '--SiftMatching.guided_matching', '1')
    else:
        t.colmap('sequential_matcher', '--database_path', C(db), '--SiftMatching.use_gpu', gpu, '--SiftMatching.guided_matching', '1',
                 '--SequentialMatching.overlap', '20', '--SequentialMatching.quadratic_overlap', '1')
    t.colmap('mapper', '--database_path', C(db), '--image_path', C(feat), '--output_path', C(sparse),
             '--Mapper.init_min_num_inliers', '50', '--Mapper.init_min_tri_angle', '4', '--Mapper.abs_pose_min_num_inliers', '15',
             '--Mapper.min_num_matches', '10', '--Mapper.ba_refine_principal_point', '0')
    models = [d for d in sparse.iterdir() if (d / 'images.bin').exists()]
    if not models:
        sys.exit('COLMAP could not work out the camera positions. Film slower, closer, with more overlap and less shine.')
    best = max(models, key=lambda d: int.from_bytes((d / 'images.bin').read_bytes()[:8], 'little'))  # most registered frames
    txt = work / 'sparse_txt'; shutil.rmtree(txt, ignore_errors=True); txt.mkdir()
    t.colmap('model_converter', '--input_path', C(best), '--output_path', C(txt), '--output_type', 'TXT')
    registered = sum(1 for l in open(txt / 'images.txt') if l.strip() and not l.startswith('#')) // 2
    log(f'camera poses found for {registered}/{n} frames')
    if registered < max(8, n // 4):
        log('warning: few frames placed; the model may be partial. Film slower with more overlap, or add texture/light.')
    t.colmap('image_undistorter', '--image_path', C(images), '--input_path', C(best), '--output_path', C(dense),
             '--output_type', 'COLMAP', '--max_image_size', str(q['px']))
    t.colmap('model_converter', '--input_path', C(dense / 'sparse'), '--output_path', C(dense / 'sparse'), '--output_type', 'TXT')
    t.mvs('InterfaceCOLMAP', '-i', M(dense), '-o', M(dense / 'scene.mvs'), '--image-folder', M(dense / 'images'))
    t.mvs('DensifyPointCloud', '-i', M(dense / 'scene.mvs'), '--resolution-level', str(q['level']),
          '--max-resolution', str(q['px']), '-w', M(dense))
    # flags below work with both old (Docker image) and current OpenMVS builds
    t.mvs('ReconstructMesh', '-i', M(dense / 'scene_dense.mvs'), '-w', M(dense))
    faces = ply_faces(dense / 'scene_dense_mesh.ply')
    if faces > q['faces']:
        t.mvs('ReconstructMesh', '-i', M(dense / 'scene_dense.mvs'), '-w', M(dense), '--decimate', f"{q['faces'] / faces:.4f}")
    t.mvs('TextureMesh', '-i', M(dense / 'scene_dense_mesh.mvs'), '--export-type', 'obj',
          '-o', M(dense / 'textured.obj'), '-w', M(dense))
    return dense / 'textured.obj', camera_up(txt / 'images.txt')


def ply_faces(path):
    with open(path, 'rb') as f:
        for line in f:
            m = re.match(rb'element face (\d+)', line)
            if m: return int(m.group(1))
            if line.startswith(b'end_header'): break
    return 0


def camera_up(images_txt):
    """World 'up' = average of each camera's up direction (phones are held upright while filming)."""
    import numpy as np
    ups = []
    lines = [l for l in open(images_txt) if l.strip() and not l.startswith('#')]
    for l in lines[::2]:
        qw, qx, qy, qz = map(float, l.split()[1:5])
        R = np.array([[1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy - qz * qw), 2 * (qx * qz + qy * qw)],
                      [2 * (qx * qy + qz * qw), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz - qx * qw)],
                      [2 * (qx * qz - qy * qw), 2 * (qy * qz + qx * qw), 1 - 2 * (qx * qx + qy * qy)]])
        ups.append(-R.T @ np.array([0.0, 1.0, 0.0]))  # camera +y points down in the image
    u = np.mean(ups, axis=0)
    return u / np.linalg.norm(u)


# ---------------------------------------------------------------- Apple Object Capture
def apple(work, images, q):
    if platform.system() != 'Darwin': sys.exit('--backend apple needs macOS 12 or newer.')
    out = work / 'apple'; shutil.rmtree(out, ignore_errors=True); out.mkdir()
    run(['swift', WEB / 'tools' / 'photogrammetry.swift', images, out, q['apple']])
    objs = list(out.rglob('*.obj')) or list(out.rglob('*.usdz'))
    if not objs: sys.exit('Object Capture produced no model.')
    if objs[0].suffix == '.usdz':
        sys.exit(f'Got {objs[0]} (USDZ); convert it to GLB (e.g. Blender) and rerun with --mesh.')
    return objs[0], None  # Object Capture output is already Y-up


# ---------------------------------------------------------------- clean, orient, scale, export
def finish(mesh_path, up, height_m, tex_px, out_glb):
    import numpy as np, trimesh
    from PIL import Image
    scene = trimesh.load(mesh_path, process=False)
    mesh = scene.dump(concatenate=True) if isinstance(scene, trimesh.Scene) else scene
    # keep the object, drop floating specks and bits of floor/background. Components come from a vertex-merged copy:
    # textured OBJs duplicate vertices along UV seams, so splitting them directly shatters the mesh into single faces
    welded = mesh.copy(); welded.merge_vertices(merge_tex=True, merge_norm=True)
    labels = trimesh.graph.connected_component_labels(welded.face_adjacency, node_count=len(welded.faces))
    counts = np.bincount(labels)
    if len(counts) > 1:
        big = np.flatnonzero(counts >= 0.05 * counts.max())
        mesh.update_faces(np.isin(labels, big)); mesh.remove_unreferenced_vertices()
        log(f'kept {len(big)} of {len(counts)} mesh pieces')
    if up is not None:
        mesh.apply_transform(trimesh.geometry.align_vectors(up, [0, 1, 0]))
    v = mesh.vertices
    lo, hi = v[:, 1].min(), v[:, 1].max()
    mesh.apply_translation([-(v[:, 0].min() + v[:, 0].max()) / 2, -lo, -(v[:, 2].min() + v[:, 2].max()) / 2])
    mesh.apply_scale(height_m / (hi - lo))
    tex = getattr(mesh.visual, 'material', None)
    img = getattr(tex, 'image', None) or getattr(tex, 'baseColorTexture', None)
    if img is not None:
        img = img.convert('RGB')
        if max(img.size) > tex_px: img.thumbnail((tex_px, tex_px), Image.LANCZOS)
        mesh.visual.material = trimesh.visual.material.PBRMaterial(baseColorTexture=img, metallicFactor=0.0, roughnessFactor=0.75)
    out_glb.parent.mkdir(parents=True, exist_ok=True)
    mesh.export(out_glb)
    ext = mesh.extents
    log(f'wrote {out_glb} ({out_glb.stat().st_size / 1e6:.1f} MB, {len(mesh.faces)} faces, '
        f'{ext[0]*100:.0f} x {ext[1]*100:.0f} x {ext[2]*100:.0f} cm)')
    return [round(float(e), 3) for e in ext]


def register(args, size):
    idx_path = WEB / 'models' / 'scanned' / 'index.json'
    items = json.loads(idx_path.read_text()) if idx_path.exists() else []
    items = [i for i in items if i['key'] != args.key]
    entry = dict(key=args.key, id='SCAN' + re.sub(r'[^A-Z0-9]', '', args.key.upper())[:10], title=args.title,
                 brand=args.brand, cents=round(args.price * 100), cat=args.category, stars=args.stars,
                 reviews=args.reviews, bullets=args.bullet or [], amazon=args.amazon,
                 model=f'models/scanned/{args.key}.glb', size=size)
    items.append(entry)
    idx_path.write_text(json.dumps(items, indent=2) + '\n')
    (WEB / 'js' / 'scanned.js').write_text(
        '// Products reconstructed from real 360° videos by tools/video_to_3d.py.\n'
        '// Generated from models/scanned/index.json; rerun the tool instead of editing by hand.\n'
        f'export const scanned = {json.dumps(items, indent=2)};\n')
    log(f"registered '{args.key}'. Add it to an items list in js/houses.js, e.g. items: ['{args.key}']")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('input', help='video file (mp4/mov) or folder of photos')
    ap.add_argument('--key', required=True, help='product id used in js/houses.js, e.g. smegkettle_real')
    ap.add_argument('--title', required=True); ap.add_argument('--brand', default='')
    ap.add_argument('--price', type=float, required=True, help='price in dollars')
    ap.add_argument('--height-cm', type=float, required=True, help='real height of the object; sets the scale')
    ap.add_argument('--category', default='Home & Kitchen')
    ap.add_argument('--stars', type=float, default=0); ap.add_argument('--reviews', type=int, default=0)
    ap.add_argument('--bullet', action='append', help='feature line for the product card (repeatable)')
    ap.add_argument('--amazon', action='store_true', help='show a Buy on Amazon button (searches the title)')
    ap.add_argument('--backend', choices=['auto', 'apple', 'colmap'], default='auto')
    ap.add_argument('--quality', choices=list(QUALITY), default='medium')
    ap.add_argument('--frames', type=int, default=0, help='frames to use (default 80 draft / 120 medium / 180 high)')
    ap.add_argument('--no-mask', action='store_true', help='skip background removal')
    ap.add_argument('--turntable', action='store_true',
                    help='camera stays still while the object is turned (by hand or turntable); implies --hands')
    ap.add_argument('--hands', action='store_true', help='erase hands touching the object, drop frames they mostly cover')
    ap.add_argument('--docker', action='store_true', help='use Docker even if COLMAP/OpenMVS are installed')
    ap.add_argument('--mesh', help='skip reconstruction: clean, scale and import this OBJ/PLY/GLB instead')
    ap.add_argument('--work', help='scratch folder (default ~/.cache/video_to_3d/<key>)')
    args = ap.parse_args()
    if not re.fullmatch(r'[a-z][a-z0-9_]*', args.key): sys.exit('--key must be lowercase letters, digits, _')
    q = QUALITY[args.quality]
    nframes = args.frames or {'draft': 80, 'medium': 120, 'high': 180}[args.quality]
    work = Path(args.work or Path.home() / '.cache' / 'video_to_3d' / args.key).resolve(); work.mkdir(parents=True, exist_ok=True)
    out_glb = WEB / 'models' / 'scanned' / f'{args.key}.glb'
    backend = args.backend if args.backend != 'auto' else ('apple' if platform.system() == 'Darwin' else 'colmap')

    if args.turntable and args.no_mask:
        sys.exit('--turntable needs background removal: the still background would otherwise fool the reconstruction')
    if args.mesh:
        mesh, up = Path(args.mesh), None
    else:
        frames = work / 'frames'; shutil.rmtree(frames, ignore_errors=True)
        extract_frames(args.input, frames, nframes, q['px'])
        masks, masked = work / 'masks', work / 'masked'
        shutil.rmtree(masks, ignore_errors=True); shutil.rmtree(masked, ignore_errors=True)
        hands = args.hands or args.turntable
        # Object Capture removes the background itself but not hands, so only pre-mask for it when hands appear.
        use_mask = not args.no_mask and (backend != 'apple' or hands) and cut_out(frames, masks, masked, hands)
        if args.turntable and not use_mask:
            sys.exit('--turntable needs background removal: pip install "rembg[cpu]" scipy')
        if backend == 'apple':
            mesh, up = apple(work, masked if use_mask else frames, q)
        else:
            mesh, up = colmap_openmvs(work, masked if use_mask else frames, masks if use_mask else None, q, args.docker,
                                      args.turntable)
    size = finish(mesh, up, args.height_cm / 100, q['tex'], out_glb)
    register(args, size)


if __name__ == '__main__':
    main()
