"""3D model from ONE clean photo/video frame with TripoSR (open-source, MIT, runs on CPU in ~30 s-3 min).

Use when video_to_3d.py can't place the frames (shiny, plain or hand-held objects). The back side is AI-guessed.

Setup (once):
    git clone https://github.com/VAST-AI-Research/TripoSR ~/work/tsr/TripoSR
    pip install --index-url https://download.pytorch.org/whl/cpu torch
    pip install omegaconf==2.3.0 einops==0.7.0 transformers==4.35.0 huggingface_hub trimesh scikit-image fast_simplification
    (torchmcubes is optional: without it, edit tsr/models/isosurface.py to fall back to skimage.measure.marching_cubes)
Run:
    python tools/image_to_3d.py FRAME.jpg MASK.png out.glb --height-cm 30 [--tint 0.83,0.66,0.32] [--res 384]
MASK is the object's cut-out mask (e.g. video_to_3d.py's masks/ folder); white = object.
"""
import argparse, os, sys, types
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage


def prep(frame, mask, dark=45):
    im = np.asarray(Image.open(frame).convert('RGB')).astype(float)
    m = np.asarray(Image.open(mask).convert('L').resize(im.shape[1::-1])) > 127
    m &= im.mean(2) > dark  # drop black tags/strings the cut-out kept
    m = ndimage.binary_opening(m, iterations=3)
    lab, _ = ndimage.label(m); m = ndimage.binary_fill_holes(lab == np.bincount(lab.ravel())[1:].argmax() + 1)
    a = ndimage.gaussian_filter(m.astype(float), 1.0)[..., None]; im = im * a + 127 * (1 - a)
    ys, xs = np.nonzero(m); cy, cx = (ys.min() + ys.max()) // 2, (xs.min() + xs.max()) // 2
    s = int(max(np.ptp(ys), np.ptp(xs)) / 0.85) // 2
    pad = np.full((im.shape[0] + 2 * s, im.shape[1] + 2 * s, 3), 127.); pad[s:s + im.shape[0], s:s + im.shape[1]] = im
    return Image.fromarray(pad[cy:cy + 2 * s, cx:cx + 2 * s].clip(0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('frame'); ap.add_argument('mask'); ap.add_argument('out', type=Path)
    ap.add_argument('--height-cm', type=float, required=True)
    ap.add_argument('--res', type=int, default=384, help='marching-cubes resolution (256 fast, 384 detailed)')
    ap.add_argument('--tint', help='r,g,b 0-1: recolor with this base color, keeping shading (for metal/glossy objects)')
    ap.add_argument('--tsr', default=os.path.expanduser('~/work/tsr/TripoSR'))
    ap.add_argument('--weights', default='stabilityai/TripoSR')
    a = ap.parse_args()
    sys.modules.setdefault('rembg', types.ModuleType('rembg')); sys.path.insert(0, a.tsr)
    import torch, trimesh
    from tsr.system import TSR
    torch.set_num_threads(os.cpu_count())
    img = prep(a.frame, a.mask); img.save(a.out.with_suffix('.input.png'))
    model = TSR.from_pretrained(a.weights, config_name='config.yaml', weight_name='model.ckpt')
    model.renderer.set_chunk_size(8192)
    with torch.no_grad():
        mesh = model.extract_mesh(model([img], device='cpu'), True, resolution=a.res)[0]
    x, y, z = mesh.vertices.T; c = mesh.visual.vertex_colors[:, :3].astype(float) / 255
    m = trimesh.Trimesh(np.c_[-y, x, z], mesh.faces, process=False)  # TripoSR's up axis is x -> glTF y-up
    if m.volume < 0: m.invert()
    if a.tint:
        lum = c @ [0.299, 0.587, 0.114]; k = np.clip((lum - lum.min()) / (np.percentile(lum, 98) - lum.min()), 0, 1)
        c = np.array([float(t) for t in a.tint.split(',')]) * (0.55 + 0.6 * k)[:, None]
    v = m.vertices.copy(); v -= [(v[:, 0].min() + v[:, 0].max()) / 2, v[:, 1].min(), (v[:, 2].min() + v[:, 2].max()) / 2]
    m.vertices = v * (a.height_cm / 100 / np.ptp(v[:, 1]))
    m.visual = trimesh.visual.ColorVisuals(m, vertex_colors=np.c_[(c.clip(0, 1) * 255).astype(np.uint8), np.full(len(v), 255, np.uint8)])
    a.out.parent.mkdir(parents=True, exist_ok=True); m.export(a.out, include_normals=True)
    e = m.extents * 100
    print(f'wrote {a.out} ({a.out.stat().st_size / 1e6:.1f} MB, {len(m.faces)} faces, {e[0]:.0f} x {e[1]:.0f} x {e[2]:.0f} cm)')


if __name__ == '__main__':
    main()
