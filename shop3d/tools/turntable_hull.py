"""3D model from a turntable / hand-spun video using only the object's outlines (no feature matching).

For shiny, glossy or plain objects that video_to_3d.py's COLMAP step can't place: the camera is treated as fixed and
far away, the object spins about its vertical axis, and each frame's spin angle is solved by matching outlines.

    python3 tools/turntable_hull.py WORK_DIR out.glb --height-cm 30 [--turns 1]
(WORK_DIR is the --work folder of a `video_to_3d.py --turntable` run: masks/ and masked/ from the cut-out step.)
"""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage


def load(work, scale):
    names = sorted(p.name for p in (work / 'masked').glob('*.jpg'))
    ms, ims = [], []
    for n in names:
        m = Image.open(work / 'masks' / (n + '.png')).convert('L'); W, H = m.size
        sz = (int(W * scale), int(H * scale))
        ms.append(np.asarray(m.resize(sz, Image.BILINEAR)) > 127)
        ims.append(np.asarray(Image.open(work / 'masked' / n).convert('RGB').resize(sz, Image.BILINEAR)))
    return names, ms, ims


def anchor(m):
    """Rotation axis foot in the image: bottom of the object, centred on its lowest fifth (the base / legs)."""
    ys, xs = np.nonzero(m)
    y0, y1 = ys.min(), ys.max()
    low = ys >= y1 - 0.2 * (y1 - y0)
    return np.median(xs[low]), y1


def proj(P, th, phi):
    c, s = np.cos(th), np.sin(th)
    x = P[:, 0] * c + P[:, 2] * s; z = -P[:, 0] * s + P[:, 2] * c
    return x, -(P[:, 1] * np.cos(phi) - z * np.sin(phi)), z * np.cos(phi) + P[:, 1] * np.sin(phi)  # u, v (down), depth to camera


def carve(G, ms, anc, th, phi, miss):
    bad = np.zeros(len(G), np.int16)
    for m, (ax, ay), t in zip(ms, anc, th):
        u, v, _ = proj(G, t, phi); ui, vi = np.round(u + ax).astype(int), np.round(v + ay).astype(int)
        H, W = m.shape; ok = (ui >= 0) & (ui < W) & (vi >= 0) & (vi < H)
        inside = np.zeros(len(G), bool); inside[ok] = m[vi[ok], ui[ok]]
        bad += ~inside
    return bad <= miss * len(ms)


def iou(P, m, a, t, phi):
    u, v, _ = proj(P, t, phi); H, W = m.shape
    ui, vi = np.round(u + a[0]).astype(int), np.round(v + a[1]).astype(int)
    ok = (ui >= 0) & (ui < W) & (vi >= 0) & (vi < H)
    img = np.zeros_like(m); img[vi[ok], ui[ok]] = True; img = ndimage.binary_closing(img, iterations=2)
    return (img & m).sum() / max(1, (img | m).sum())


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('work', type=Path); ap.add_argument('out', type=Path)
    ap.add_argument('--height-cm', type=float, required=True)
    ap.add_argument('--turns', type=float, default=1.0, help='approximate number of full spins in the video')
    ap.add_argument('--scale', type=float, default=0.25, help='image downscale for solving')
    ap.add_argument('--miss', type=float, default=0.1, help='fraction of frames allowed to disagree (hands, mask errors)')
    ap.add_argument('--iters', type=int, default=4)
    a = ap.parse_args()
    import trimesh
    from skimage import measure

    names, ms, ims = load(a.work, a.scale)
    keep = [i for i, m in enumerate(ms) if m.sum() > 200]
    names, ms, ims = [names[i] for i in keep], [ms[i] for i in keep], [ims[i] for i in keep]
    anc = [anchor(m) for m in ms]; n = len(ms)
    Hmax = max(ay - np.nonzero(m)[0].min() for m, (ax, ay) in zip(ms, anc))
    R = max(max(abs(np.nonzero(m)[1] - ax).max() for m, (ax, ay) in zip(ms, anc)), 1)
    step = max(Hmax, 2 * R) / 110
    xs = np.arange(-R, R, step); ys = np.arange(0, Hmax * 1.05, step)
    G = np.stack(np.meshgrid(xs, ys, xs, indexing='ij'), -1).reshape(-1, 3)
    print(f'{n} frames, grid {len(xs)}x{len(ys)}x{len(xs)}')

    best = None
    for phi in np.radians([5, 15, 25]):
        th = np.linspace(0, 2 * np.pi * a.turns, n, endpoint=False)
        for it in range(a.iters):
            occ = carve(G, ms, anc, th, phi, a.miss); P = G[occ]
            if len(P) > 60000: P = P[np.random.default_rng(0).choice(len(P), 60000, replace=False)]
            span = np.radians(40 / (it + 1)); cand = np.linspace(-span, span, 9)
            new = th.copy(); score = 0
            for i in range(n):
                s = [iou(P, ms[i], anc[i], th[i] + d, phi) for d in cand]; j = int(np.argmax(s))
                new[i] = th[i] + cand[j]; score += s[j]
            # spins only go one way and fairly smoothly
            new = ndimage.uniform_filter1d(np.maximum.accumulate(np.unwrap(new)), 3, mode='nearest')
            th = new; score /= n
            print(f'tilt {np.degrees(phi):.0f}°, pass {it + 1}: mean outline match {score:.3f}, total spin {np.degrees(th[-1] - th[0]):.0f}°')
        if best is None or score > best[0]: best = (score, phi, th)
    score, phi, th = best
    print(f'using tilt {np.degrees(phi):.0f}°, match {score:.3f}')

    occ = carve(G, ms, anc, th, phi, a.miss).reshape(len(xs), len(ys), len(xs))
    lab = measure.label(occ); occ = lab == (np.bincount(lab.ravel())[1:].argmax() + 1)
    verts, faces, _, _ = measure.marching_cubes(np.pad(occ, 1).astype(np.float32), 0.5)
    verts = (verts - 1) * step + np.array([xs[0], ys[0], xs[0]])
    mesh = trimesh.Trimesh(verts, faces)
    trimesh.smoothing.filter_taubin(mesh, iterations=10)

    V, N = mesh.vertices, mesh.vertex_normals
    sc = np.full((n, len(V)), -1.0); cols = np.zeros((n, len(V), 3))
    for i, (m, im, (ax, ay), t) in enumerate(zip(ms, ims, anc, th)):
        u, v, _ = proj(V, t, phi); H, W = m.shape
        ui, vi = np.round(u + ax).astype(int), np.round(v + ay).astype(int)
        ok = (ui >= 0) & (ui < W) & (vi >= 0) & (vi < H)
        d = np.array([np.sin(-t) * np.cos(phi), np.sin(phi), np.cos(t) * np.cos(phi)])  # camera direction in object space
        s = N @ d; good = np.zeros(len(V), bool); good[ok] = m[vi[ok], ui[ok]] & (im[vi[ok], ui[ok]].sum(1) > 40)
        sc[i] = np.where(good, s, -1); cols[i][ok] = im[vi[ok], ui[ok]]
    top = np.argsort(-sc, axis=0)[:3]
    w = np.clip(np.take_along_axis(sc, top, 0), 0, None)[..., None] ** 2
    rgb = (np.take_along_axis(cols, top[..., None].repeat(3, 2), 0) * w).sum(0) / np.maximum(w.sum(0), 1e-6)
    none = w.sum((0, 2)) == 0
    if none.any() and (~none).any(): rgb[none] = np.median(rgb[~none], 0)
    mesh.visual = trimesh.visual.ColorVisuals(mesh, vertex_colors=np.c_[rgb.clip(0, 255).astype(np.uint8), np.full(len(V), 255, np.uint8)])
    v = mesh.vertices; y0, y1 = v[:, 1].min(), v[:, 1].max()
    mesh.apply_translation([0, -y0, 0]); mesh.apply_scale(a.height_cm / 100 / (y1 - y0))
    a.out.parent.mkdir(parents=True, exist_ok=True); mesh.export(a.out)
    e = mesh.extents * 100
    print(f'wrote {a.out} ({a.out.stat().st_size / 1e6:.1f} MB, {len(mesh.faces)} faces, {e[0]:.0f} x {e[1]:.0f} x {e[2]:.0f} cm)')


if __name__ == '__main__':
    main()
