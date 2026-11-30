#!/usr/bin/env python3
"""Bake a heavy photoreal tree/plant (glTF/GLB) into a light billboard atlas for the app.

    python3 tools/bake_impostor.py ~/.cache/polyhaven/jacaranda_tree/jacaranda_tree.gltf jacaranda --views 8 --size 512

Renders the full-detail model from N directions in headless Chromium (three.js, so materials match the app), saves
models/flora/<name>.webp and records its size in models/flora/impostors.json. js/flora.js draws each tree as one
camera-facing quad that shows the view matching the camera's angle: millions of triangles become 2 per tree.
Deps: pip install playwright pillow && playwright install chromium"""
import argparse, asyncio, base64, io, json, os, shutil, subprocess, tempfile, time, urllib.request
from pathlib import Path
from PIL import Image

WEB = Path(__file__).resolve().parent.parent


async def bake(url, timeout):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(url)
        t0 = time.time()
        while not await pg.evaluate('!!window.__atlas'):
            if errs or time.time() - t0 > timeout: raise SystemExit(f'bake failed: {errs or "timeout"}')
            await asyncio.sleep(2)
        meta, data = await pg.evaluate('[window.__meta, window.__atlas]')
        await b.close()
        return meta, base64.b64decode(data.split(',', 1)[1])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('model'); ap.add_argument('name')
    ap.add_argument('--views', type=int, default=8); ap.add_argument('--size', type=int, default=512)
    ap.add_argument('--quality', type=int, default=88); ap.add_argument('--timeout', type=int, default=1800)
    a = ap.parse_args()
    out = WEB / 'models' / 'flora'; out.mkdir(parents=True, exist_ok=True)
    src = Path(a.model).expanduser().resolve()
    with tempfile.TemporaryDirectory() as tmp:  # serve the web root plus the model folder together
        root = Path(tmp); os.symlink(WEB / 'vendor', root / 'vendor'); os.symlink(WEB / 'tools', root / 'tools'); os.symlink(src.parent, root / 'model')
        port = 8790 + os.getpid() % 100
        srv = subprocess.Popen(['python3', '-m', 'http.server', str(port)], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            for _ in range(50):
                try: urllib.request.urlopen(f'http://localhost:{port}/tools/impostor.html'); break
                except Exception: time.sleep(0.2)
            meta, png = asyncio.run(bake(f'http://localhost:{port}/tools/impostor.html?m=../model/{src.name}&n={a.views}&size={a.size}', a.timeout))
        finally:
            srv.terminate()
    im = Image.open(io.BytesIO(png)).convert('RGBA')
    im.save(out / f'{a.name}.webp', quality=a.quality, method=6)
    idx = out / 'impostors.json'
    data = json.loads(idx.read_text()) if idx.exists() else {}
    data[a.name] = {'file': f'{a.name}.webp', 'views': meta['n'], 'w': round(meta['w'], 3), 'h': round(meta['h'], 3)}
    idx.write_text(json.dumps(data, indent=1) + '\n')
    print(f"{a.name}: {meta['n']} views, {meta['w']:.2f} x {meta['h']:.2f} m, {(out / f'{a.name}.webp').stat().st_size / 1e6:.2f} MB")


if __name__ == '__main__':
    main()
