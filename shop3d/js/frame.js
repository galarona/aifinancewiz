// ?iphone: lay the page out at iPhone 17 Pro Max size (440 x 956 points, portrait), scaled to fit the window, for recording phone-shaped videos.
const q = new URLSearchParams(location.search);
export const FRAME = q.has('iphone') ? { w: 440, h: 956 } : null;
if (FRAME) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => FRAME.w });
  Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => FRAME.h });
  const root = document.documentElement; root.style.setProperty('--vw', FRAME.w / 100 + 'px'); root.style.setProperty('--vh', FRAME.h / 100 + 'px');
  const st = document.createElement('style');
  st.textContent = `html{background:#000;height:100%;overflow:hidden}body{position:fixed!important;left:50%;top:50%;margin:0;width:${FRAME.w}px!important;height:${FRAME.h}px!important;overflow:hidden;transform-origin:50% 50%;border-radius:28px}`;
  document.head.append(st);
  const fit = () => { FRAME.s = Math.min(root.clientWidth / FRAME.w, root.clientHeight / FRAME.h); document.body.style.transform = `translate(-50%,-50%) scale(${FRAME.s})`; };
  if (document.body) fit(); else addEventListener('DOMContentLoaded', fit); addEventListener('resize', fit);
  // taps arrive in window coordinates; map them into the scaled frame
  for (const k of ['clientX', 'clientY']) {
    const d = Object.getOwnPropertyDescriptor(MouseEvent.prototype, k);
    Object.defineProperty(MouseEvent.prototype, k, { configurable: true, get() { const v = d.get.call(this), r = document.body.getBoundingClientRect(); return k === 'clientX' ? (v - r.left) / FRAME.s : (v - r.top) / FRAME.s; } });
  }
}
