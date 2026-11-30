"""Render the scripted tour frame by frame into an MP4.

Usage:
  cd web && python3 -m http.server 8765 &
  pip install playwright && playwright install chromium   # or pass --cdp to reuse a running Chrome
  python3 tools/record_tour.py --out tour.mp4 [--fps 30] [--size 1920x1080] [--cdp http://localhost:9222] [--speed 3] [--skip 20] [--max-seconds 10]
Needs ffmpeg on PATH.
"""
import argparse, asyncio, os, shutil, subprocess, tempfile
from playwright.async_api import async_playwright


async def main(a):
    w, h = map(int, a.size.split('x'))
    frames = tempfile.mkdtemp(prefix='tour_')
    print(f'frames in {frames} (preview so far: python3 tools/preview_render.py --frames {frames})', flush=True)
    async with async_playwright() as p:
        browser = await (p.chromium.connect_over_cdp(a.cdp) if a.cdp else p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']))
        ctx = browser.contexts[0] if a.cdp else await browser.new_context()
        page = await ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        await (await ctx.new_cdp_session(page)).send('Network.setCacheDisabled', {'cacheDisabled': True})
        await page.set_viewport_size({'width': w, 'height': h})
        await page.goto(f'{a.url}?capture=1')
        while not await page.evaluate('!!window.__advance'):
            await page.wait_for_timeout(300)
        await page.evaluate('__startTour()')
        dt, i = 1 / a.fps, 0
        if a.skip:
            await page.evaluate(f'__skip({dt}, {round(a.skip * a.fps * a.speed)})')
        while True:
            done = await page.evaluate(f'__advance({dt}, {a.speed})')
            await page.screenshot(path=os.path.join(frames, f'{i:05d}.jpg'), type='jpeg', quality=90, timeout=180000)
            i += 1
            if i % 150 == 0:
                print(f'{i} frames ({i / a.fps:.0f}s)', flush=True)
            if done or i >= a.fps * a.max_seconds:
                break
        await page.close()
    if errors:
        print('page errors:', errors, flush=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(a.fps), '-i', os.path.join(frames, '%05d.jpg'),
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', a.out], check=True)
    shutil.rmtree(frames)
    print(f'wrote {a.out}: {i} frames, {i / a.fps:.1f}s')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://localhost:8765/index.html')
    ap.add_argument('--out', default='tour.mp4')
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--size', default='1920x1080')
    ap.add_argument('--cdp', default=None)
    ap.add_argument('--speed', type=int, default=1, help='simulation steps per frame (3 = 3x speed video)')
    ap.add_argument('--skip', type=float, default=0, help='seconds of video to fast-forward (without frames) before recording; tour time is this times --speed')
    ap.add_argument('--max-seconds', type=float, default=240, help='stop after this many seconds of video')
    asyncio.run(main(ap.parse_args()))
