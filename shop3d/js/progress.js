// Counts model/texture loads so the loading screen can show progress.
let total = 0, done = 0;
const subs = [];
const emit = () => { for (const f of subs) f(done, total); };
export const track = (p) => { total++; emit(); const end = () => { done++; emit(); }; p.then(end, end); return p; };
export const onProgress = (f) => { subs.push(f); f(done, total); };
