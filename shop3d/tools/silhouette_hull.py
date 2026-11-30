"""Build a 3D model from object outlines (shape-from-silhouette) after video_to_3d.py has placed the cameras.

Shiny, glossy or plain objects confuse the surface-matching step, but their cut-out outlines stay clean. This carves
a voxel block with every outline, keeps what all views agree is object, and colors it from the frames.

    python3 tools/silhouette_hull.py WORK_DIR out.glb --height-cm 30
(WORK_DIR is the --work folder of a video_to_3d.py run: sparse_txt/, masks/, masked/.)
"""
import argparse, sys
from pathlib import Path
import numpy as np
from PIL import Image


def read_cams(txt):
    cams = {}
    for l in open(txt / 'cameras.txt'):
        if l.startswith('#') or not l.strip(): continue
        p = l.split(); cid, model, w, h = int(p[0]), p[1], int(p[2]), int(p[3]); par = list(map(float, p[4:]))
        f, cx, cy, k = (par + [0])[:4] if model in ('SIMPLE_RADIAL', 'SIMPLE_PINHOLE') else (par[0], par[2], par[3], 0)
        cams[cid] = (w, h, f, cx, cy, k if model == 'SIMPLE_RADIAL' else 0)
    views = []
    lines = [l for l in open(txt / 'images.txt') if l.strip() and not l.startswith('#')]
    for l in lines[::2]:
        p = l.split(); qw, qx, qy, qz, tx, ty, tz = map(float, p[1:8])
        R = np.array([[1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy - qz * qw), 2 * (qx * qz + qy * qw)],
                      [2 * (qx * qy + qz * qw), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz - qx * qw)],
                      [2 * (qx * qz - qy * qw), 2 * (qy * qz + qx * qw), 1 - 2 * (qx * qx + qy * qy)]])
        views.append(dict(name=p[9], R=R, t=np.array([tx, ty, tz]), cam=cams[int(p[8])]))
    return views


def project(v, X):
    w, h, f, cx, cy, k = v['cam']
    Xc = X @ v['R'].T + v['t']
    z = Xc[:, 2]; x, y = Xc[:, 0] / z, Xc[:, 1] / z
    d = 1 + k * (x * x + y * y)
    return f * x * d + cx, f * y * d + cy, z


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('work', type=Path); ap.add_argument('out', type=Path)
    ap.add_argument('--height-cm', type=float, required=True)
    ap.add_argument('--res', type=int, default=220, help='voxels along the longest side')
    ap.add_argument('--miss', type=float, default=0.08, help='fraction of views allowed to disagree (mask errors, hands)')
    ap.add_argument('--faces', type=int, default=60000)
    a = ap.parse_args()
    sys.path.insert(0, str(Path(__file__).parent))
    from video_to_3d import camera_up
    import trimesh
    from skimage import measure

    txt = a.work / 'sparse_txt'; views = read_cams(txt)
    masks = [np.asarray(Image.open(a.work / 'masks' / (v['name'] + '.png')).convert('L')) > 127 for v in views]
    imgs = [np.asarray(Image.open(a.work / 'masked' / v['name']).convert('RGB')) for v in views]
    print(f'{len(views)} placed views')

    # start from the sparse points (they lie on the object) and grow the box generously; carving trims it
    pts = np.array([list(map(float, l.split()[1:4])) for l in open(txt / 'points3D.txt') if l.strip() and not l.startswith('#')])
    lo, hi = np.percentile(pts, 3, axis=0), np.percentile(pts, 97, axis=0)
    c, half = (lo + hi) / 2, (hi - lo).max() * 0.9
    for it in range(2):  # second pass: shrink the box to the carved object for finer voxels
        n = a.res; step = 2 * half / n
        g = np.stack(np.meshgrid(*[c[i] - half + step * (np.arange(n) + 0.5) for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
        miss = np.zeros(len(g), np.int16); seen = np.zeros(len(g), np.int16)
        for v, m in zip(views, masks):
            u, vv, z = project(v, g); H, W = m.shape
            ok = (z > 0) & (u >= 0) & (u < W - 1) & (vv >= 0) & (vv < H - 1)
            inside = np.zeros(len(g), bool); inside[ok] = m[vv[ok].astype(int), u[ok].astype(int)]
            seen += ok; miss += ok & ~inside
        occ = (seen >= len(views) * 0.5) & (miss <= np.maximum(1, a.miss * seen))
        vol = occ.reshape(n, n, n)
        lab = measure.label(vol); big = np.bincount(lab.ravel())[1:].argmax() + 1 if lab.max() else 0
        vol = lab == big
        idx = np.argwhere(vol)
        print(f'pass {it + 1}: {vol.sum()} voxels')
        if it == 0:
            mn, mx = idx.min(0), idx.max(0)
            c = c - half + step * ((mn + mx) / 2 + 0.5); half = step * ((mx - mn).max() / 2 + 3)
    verts, faces, _, _ = measure.marching_cubes(np.pad(vol, 1).astype(np.float32), 0.5)
    verts = (verts - 1) * step + (c - half + step * 0.5)
    mesh = trimesh.Trimesh(verts, faces)
    trimesh.smoothing.filter_taubin(mesh, iterations=12)
    if len(mesh.faces) > a.faces:
        import fast_simplification
        vs, fs = fast_simplification.simplify(mesh.vertices, mesh.faces, 1 - a.faces / len(mesh.faces))
        mesh = trimesh.Trimesh(vs, fs)

    # color each vertex from the 3 views that look most directly at it (only where that view saw the object)
    V, N = mesh.vertices, mesh.vertex_normals
    score = np.full((len(views), len(V)), -1.0); cols = np.zeros((len(views), len(V), 3))
    for i, (v, m, im) in enumerate(zip(views, masks, imgs)):
        u, vv, z = project(v, V); H, W = m.shape
        ok = (z > 0) & (u >= 0) & (u < W - 1) & (vv >= 0) & (vv < H - 1)
        cc = -v['R'].T @ v['t']; d = cc - V; d /= np.linalg.norm(d, axis=1, keepdims=True)
        s = (N * d).sum(1); ui, vi = u[ok].astype(int), vv[ok].astype(int)
        good = np.zeros(len(V), bool); good[ok] = m[vi, ui] & (im[vi, ui].sum(1) > 30)
        score[i] = np.where(good, s, -1); cols[i][ok] = im[vi, ui]
    best = np.argsort(-score, axis=0)[:3]
    w = np.clip(np.take_along_axis(score, best, 0), 0, None)[..., None] ** 2
    rgb = (np.take_along_axis(cols, best[..., None].repeat(3, 2), 0) * w).sum(0) / np.maximum(w.sum(0), 1e-6)
    none = w.sum((0, 2)) == 0
    if none.any(): rgb[none] = np.median(rgb[~none], 0)
    mesh.visual = trimesh.visual.ColorVisuals(mesh, vertex_colors=np.c_[rgb.astype(np.uint8), np.full(len(V), 255, np.uint8)])

    mesh.apply_transform(trimesh.geometry.align_vectors(camera_up(txt / 'images.txt'), [0, 1, 0]))
    v = mesh.vertices; y0, y1 = v[:, 1].min(), v[:, 1].max()
    mesh.apply_translation([-(v[:, 0].min() + v[:, 0].max()) / 2, -y0, -(v[:, 2].min() + v[:, 2].max()) / 2])
    mesh.apply_scale(a.height_cm / 100 / (y1 - y0))
    a.out.parent.mkdir(parents=True, exist_ok=True); mesh.export(a.out)
    e = mesh.extents * 100
    print(f'wrote {a.out} ({a.out.stat().st_size / 1e6:.1f} MB, {len(mesh.faces)} faces, {e[0]:.0f} x {e[1]:.0f} x {e[2]:.0f} cm)')


if __name__ == '__main__':
    main()
