"""Shrink GLB downloads: re-encode embedded opaque PNG textures as JPEG (alpha textures stay PNG).

    python3 tools/glb_jpeg.py models/decor/*.glb
"""
import io, json, struct, sys
from PIL import Image


def shrink(path, quality=85):
    data = open(path, 'rb').read()
    jl = struct.unpack_from('<I', data, 12)[0]
    gj = json.loads(data[20:20 + jl])
    bin_ = data[20 + jl + 8:]
    views = gj['bufferViews']
    blobs = [bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in views]
    for img in gj.get('images', []):
        if img.get('mimeType') != 'image/png' or 'bufferView' not in img: continue
        im = Image.open(io.BytesIO(blobs[img['bufferView']]))
        if im.mode in ('RGBA', 'LA') and im.getchannel('A').getextrema()[0] < 255: continue
        out = io.BytesIO(); im.convert('RGB').save(out, 'JPEG', quality=quality)
        blobs[img['bufferView']] = out.getvalue(); img['mimeType'] = 'image/jpeg'
    buf = bytearray()
    for v, b in zip(views, blobs):
        buf += b'\0' * (-len(buf) % 4); v['byteOffset'] = len(buf); v['byteLength'] = len(b); buf += b
    buf += b'\0' * (-len(buf) % 4)
    gj['buffers'][0]['byteLength'] = len(buf)
    js = json.dumps(gj, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    total = 12 + 8 + len(js) + 8 + len(buf)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, total) + struct.pack('<II', len(js), 0x4E4F534A) + js +
                           struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
    print(f'{path}: {len(data) / 1e6:.2f} -> {total / 1e6:.2f} MB')


if __name__ == '__main__':
    for p in sys.argv[1:]: shrink(p)
