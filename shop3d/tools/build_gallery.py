"""Rebuild gallery.json, the list behind gallery.html: every 3D model the app uses except the houses.

Finds, without a hand-kept list:
  cars          CARS builders in js/world.js (+ the paint colours houses.js gives them); a car uses vendor/models/<kind>.glb when that file exists
  people/dogs   vendor/models/*.glb
  trees/plants  models/flora (baked tree atlases from impostors.json, plant GLBs)
  decor         GLB products in js/products.js (Poly Haven etc.) and any other GLB under models/
  products      every procedural builder in js/products.js
Numbers are kept from the previous gallery.json, so "#12" keeps meaning the same model; new models get new numbers.

Usage:
  python3 tools/build_gallery.py [WEB_DIR] [--extra "Gold reindeer=../reindeer3d/reindeer.glb"]...
"""
import argparse, json, os, re
from pathlib import Path

CAR_NAMES = {'ferrari': 'Ferrari 458 Italia', 'porsche': 'Porsche 911 Carrera 4S', 'honda': 'Honda NR750 motorcycle', 'jaguar': 'Jaguar XJ220', 'mustang': '1965 Ford Mustang convertible', 'supra': 'Toyota Supra Mk IV', 'bmw': 'BMW M4 CSL', 'lambo': 'Lamborghini Centenario LP-770', 'gwagon': 'Mercedes-Benz G63 AMG',
             'defender': 'Land Rover Defender (built in code)'}
COLOR_NAMES = {0xe0141f: 'red', 0xd4141c: 'red', 0x0b0b0d: 'black', 0x101012: 'black', 0xf4f3ef: 'white', 0x4a4d52: 'grey'}
VENDOR_NAMES = {'michelle': 'Michelle (dog walker)', 'soldier': 'Soldier (walk animation source, not shown)', 'shiba': 'Shiba Inu dog', 'husky': 'Husky dog'}
GROUPS = ['Cars', 'People & animals', 'Trees & plants', 'Decor', 'Shop products', 'Other']
STR = r"'((?:[^'\\]|\\.)*)'"


def pretty(s): return re.sub(r'[_-]+', ' ', s).strip().capitalize()


def size(web, p): return (web / p).stat().st_size if (web / p).exists() else None


def find(web):
    out = []
    world, houses, products = ((web / f'js/{f}.js').read_text() for f in ('world', 'houses', 'products'))
    # Cars: each builder with its default paint, plus every colour houses.js asks for.
    cars = re.search(r'const CARS = \{(.*?)\n  \};', world, re.S).group(1)
    for kind in re.findall(r'^    (\w+): \(', cars, re.M):
        colors = [None] + [int(c, 16) for c in re.findall(rf"car: '{kind}', carColor: (0x[0-9a-fA-F]+)", houses)]
        for c in dict.fromkeys(colors):
            name = CAR_NAMES.get(kind, pretty(kind)) + (f' ({COLOR_NAMES.get(c, hex(c))})' if c is not None else '')
            src = f'vendor/models/{kind}.glb' if (web / f'vendor/models/{kind}.glb').exists() else None
            out.append({'id': f'car:{kind}:{c}', 'group': 'Cars', 'type': 'car', 'kind': kind, 'color': c, 'name': name,
                        'src': src, 'bytes': size(web, src) if src else None})
    # Vehicles that exist only as GLBs (parked by assets.js), not as CARS builders.
    for kind in CAR_NAMES:
        src = f'vendor/models/{kind}.glb'
        if kind not in cars and (web / src).exists():
            out.append({'id': f'car:{kind}:None', 'group': 'Cars', 'type': 'car', 'kind': kind, 'color': None, 'name': CAR_NAMES[kind],
                        'src': src, 'bytes': size(web, src)})
    # Rigged people and dogs.
    for f in sorted((web / 'vendor/models').glob('*.glb')):
        if f.stem in CAR_NAMES: continue
        out.append({'id': f'glb:vendor/models/{f.name}', 'group': 'People & animals', 'type': 'glb', 'src': f'vendor/models/{f.name}',
                    'name': VENDOR_NAMES.get(f.stem, pretty(f.stem)), 'bytes': f.stat().st_size})
    # Trees baked to billboard atlases.
    imp = web / 'models/flora/impostors.json'
    for k, v in (json.loads(imp.read_text()) if imp.exists() else {}).items():
        src = f"models/flora/{v['file']}"
        out.append({'id': f'tree:{k}', 'group': 'Trees & plants', 'type': 'tree', 'src': src, 'views': v['views'],
                    'name': pretty(k) + ' (Poly Haven, billboard)', 'bytes': size(web, src)})
    # GLB products (title from the product list), then any other GLB under models/.
    titled = {m: t for m, t in re.findall(rf"model: {STR}.*?title: {STR}", products)}
    for f in sorted((web / 'models').rglob('*.glb')):
        rel = f.relative_to(web).as_posix()
        credits = (f.parent / 'CREDITS.md').read_text() if (f.parent / 'CREDITS.md').exists() else ''
        src_note = ' (Poly Haven)' if 'Poly Haven' in credits else ''
        group = 'Trees & plants' if 'flora' in f.parts else 'Decor'
        out.append({'id': f'glb:{rel}', 'group': group, 'type': 'glb', 'src': rel, 'bytes': f.stat().st_size,
                    'name': (titled[rel].replace("\\'", "'") if rel in titled else pretty(f.stem)) + src_note})
    # Procedural shop products.
    titles = {k: t for k, _, t in re.findall(r"^  (\w+): (?:\{ \.\.\.)?P\(\d+, (['\"])((?:(?!\2)[^\\]|\\.)*)\2", products, re.M)}
    body = products[products.index('export const builders = {'):]
    body = body[:body.index('\n};')]
    for k in re.findall(r'^  (\w+): \(', body, re.M):
        out.append({'id': f'product:{k}', 'group': 'Shop products', 'type': 'product', 'key': k,
                    'name': titles.get(k, pretty(k)).replace("\\'", "'") + ' (built in code)'})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('web', nargs='?', default=Path(__file__).resolve().parent.parent, type=Path)
    ap.add_argument('--extra', action='append', default=[], help='"Name=path/to/model.glb" (path relative to WEB_DIR)')
    a = ap.parse_args()
    web = a.web.resolve()
    items = find(web)
    for e in a.extra:
        name, src = e.split('=', 1)
        items.append({'id': f'glb:{src}', 'group': 'Other', 'type': 'glb', 'src': src, 'name': name, 'bytes': size(web, src)})
    items.sort(key=lambda it: GROUPS.index(it['group']))
    path = web / 'gallery.json'
    old = {it['id']: it['n'] for it in json.loads(path.read_text())} if path.exists() else {}
    nxt = max(old.values(), default=0) + 1
    for it in items:
        if it['id'] in old: it['n'] = old[it['id']]
        else: it['n'], nxt = nxt, nxt + 1
    items.sort(key=lambda it: it['n'])
    path.write_text(json.dumps(items, indent=1) + '\n')
    print(f'wrote {path}: {len(items)} models ({len(items) - len(set(old) & {i["id"] for i in items})} new)')


if __name__ == '__main__':
    main()
