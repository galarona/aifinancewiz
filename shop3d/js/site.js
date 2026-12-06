// Which page is running: index.html (Maple Street) or xmas.html (Holly & Pine Christmas shop).
export const XMAS = /xmas/i.test(globalThis.location?.pathname || '') || globalThis.document?.documentElement.dataset.site === 'xmas';
// Wishlist links (?wish=key1.key2&for=Name) turn the page into a single generated wishlist house.
const q = new URLSearchParams(globalThis.location?.search || '');
export const WISH = q.get('wish') ? { keys: q.get('wish').split('.').filter((k) => /^[a-z0-9_]+$/i.test(k)).slice(0, 48), who: (q.get('for') || '').replace(/[<>"&]/g, '').slice(0, 24) } : null;
