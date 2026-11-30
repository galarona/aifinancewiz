"""Stitch the frames a running tools/record_tour.py has rendered so far into a preview MP4.

Usage:
  python3 tools/preview_render.py [--frames /tmp/tour_xxxx] [--out preview.mp4] [--fps 30]
Without --frames it uses the newest tour_* frame folder in the temp directory. Needs ffmpeg on PATH.
"""
import argparse, glob, os, subprocess, tempfile


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--frames', help='frame folder printed by record_tour.py (default: newest tour_* in temp dir)')
    ap.add_argument('--out', default='tour_preview.mp4')
    ap.add_argument('--fps', type=int, default=30)
    a = ap.parse_args()
    folder = a.frames or max(glob.glob(os.path.join(tempfile.gettempdir(), 'tour_*')), key=os.path.getmtime, default=None)
    if not folder: raise SystemExit('no tour_* frame folder found; is record_tour.py running?')
    frames = sorted(f for f in os.listdir(folder) if f.endswith('.jpg'))[:-1]  # newest frame may still be writing
    if not frames: raise SystemExit(f'no finished frames in {folder} yet')
    with tempfile.NamedTemporaryFile('w', suffix='.txt', delete=False) as lst:
        for f in frames: lst.write(f"file '{os.path.join(folder, f)}'\nduration {1 / a.fps}\n")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst.name, '-r', str(a.fps),
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', a.out], check=True)
    os.unlink(lst.name)
    print(f'wrote {a.out}: {len(frames)} frames, {len(frames) / a.fps:.1f}s (from {folder})')


if __name__ == '__main__':
    main()
