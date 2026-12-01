// Which page is running: index.html (Maple Street) or xmas.html (Holly & Pine Christmas shop).
export const XMAS = /xmas/i.test(globalThis.location?.pathname || '');
