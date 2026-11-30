#!/usr/bin/env python3
"""Shrink a Poly Haven (or any glTF) plant/tree into a phone-friendly GLB for the app.

    python3 tools/flora_lod.py ~/.cache/polyhaven/shrub_02/shrub_02.gltf models/flora/shrub_02.glb --leaf-tris 4000 --wood-tris 800

Leaf meshes (alpha-masked or named *leaf*) are thinned by dropping whole leaf cards and enlarging the ones kept, which
keeps the silhouette far better than edge-collapse. Trunk/branch meshes are decimated (quadric) and keep their UVs.
Textures are downsized, blended leaves become alpha-tested, and the model is moved so its base sits at the origin.
Deps: pip install trimesh fast-simplification scipy pillow numpy"""
import argparse
import numpy as np, trimesh, fast_simplification
from scipy.spatial import cKDTree
from PIL import Image

TEX = ('baseColorTexture', 'normalTexture', 'metallicRoughnessTexture', 'occlusionTexture', 'emissiveTexture')


def is_leaf(g):
    m = getattr(g.visual, 'material', None)
    name = (getattr(m, 'name', '') or '').lower()
    return 'leaf' in name or 'leaves' in name or getattr(m, 'alphaMode', None) in ('MASK', 'BLEND')


def thin(g, keep, rng, grow_max):
    lab = trimesh.graph.connected_component_labels(g.face_adjacency, node_count=len(g.faces))
    n = lab.max() + 1
    if n < 60: return simplify(g, int(len(g.faces) * keep))
    chosen = rng.random(n) < keep
    fm = chosen[lab]
    v = g.vertices.copy()
    s = min(grow_max, keep ** -0.33)
    cen = np.zeros((n, 3)); cnt = np.bincount(lab, minlength=n)[:, None]
    np.add.at(cen, lab, g.triangles_center); cen /= np.maximum(cnt, 1)
    vl = np.full(len(v), -1); vl[g.faces.ravel()] = np.repeat(lab, 3)
    ok = vl >= 0
    v[ok] = cen[vl[ok]] + (v[ok] - cen[vl[ok]]) * s
    out = trimesh.Trimesh(v, g.faces[fm], visual=g.visual.copy(), process=False)
    out.remove_unreferenced_vertices()
    return out


def simplify(g, target):
    if target >= len(g.faces): return g
    pts, fcs = fast_simplification.simplify(np.asarray(g.vertices, np.float32), np.asarray(g.faces), target_reduction=1 - target / len(g.faces))
    uv = getattr(g.visual, 'uv', None)
    vis = trimesh.visual.TextureVisuals(uv=uv[cKDTree(g.vertices).query(pts)[1]], material=g.visual.material) if uv is not None else g.visual
    return trimesh.Trimesh(pts, fcs, visual=vis, process=False)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--leaf-tris', type=int, default=6000); ap.add_argument('--wood-tris', type=int, default=1500)
    ap.add_argument('--tex', type=int, default=512, help='max texture size')
    ap.add_argument('--grow-max', type=float, default=3.0, help='max enlargement of kept leaf cards')
    ap.add_argument('--seed', type=int, default=1)
    a = ap.parse_args()
    rng = np.random.default_rng(a.seed)
    sc = trimesh.load(a.src, force='scene', process=False)
    parts = []
    for node in sc.graph.nodes_geometry:
        T, gname = sc.graph[node]
        g = sc.geometry[gname].copy(); g.apply_transform(T); parts.append(g)
    leaf_n = sum(len(g.faces) for g in parts if is_leaf(g)) or 1
    wood_n = sum(len(g.faces) for g in parts if not is_leaf(g)) or 1
    out, seen = [], set()
    for g in parts:
        h = thin(g, min(1, a.leaf_tris / leaf_n), rng, a.grow_max) if is_leaf(g) else simplify(g, max(40, int(a.wood_tris * len(g.faces) / wood_n)))
        m = getattr(h.visual, 'material', None)
        if m is not None and id(m) not in seen:
            seen.add(id(m))
            for t in TEX:
                im = getattr(m, t, None)
                if isinstance(im, Image.Image) and max(im.size) > a.tex:
                    im = im.copy(); im.thumbnail((a.tex, a.tex), Image.LANCZOS); setattr(m, t, im)
            if is_leaf(g):
                m.alphaMode = 'MASK'; m.alphaCutoff = 0.5; m.doubleSided = True
        out.append(h)
    allv = np.vstack([g.vertices for g in out])
    y0, y1 = allv[:, 1].min(), allv[:, 1].max()
    base = allv[allv[:, 1] < y0 + 0.08 * (y1 - y0)]
    shift = -np.array([(base[:, 0].min() + base[:, 0].max()) / 2, y0, (base[:, 2].min() + base[:, 2].max()) / 2])
    res = trimesh.Scene()
    for i, g in enumerate(out):
        g.apply_translation(shift); res.add_geometry(g, geom_name=f'part{i}')
    res.export(a.out)
    ext = np.ptp(allv, axis=0)
    import os
    print(f'{a.out}: {sum(len(g.faces) for g in out)} tris, height {ext[1]:.2f} m, width {max(ext[0], ext[2]):.2f} m, {os.path.getsize(a.out) / 1e6:.2f} MB')


if __name__ == '__main__':
    main()
