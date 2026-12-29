// The shared clock: which hour it is and whether it rains follows from the server time alone. No graphics, the server uses it too (fishing).
export const DAY = 24 * 60; // one day in the game takes 24 minutes
export const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const hourAt = (sec) => ((sec / DAY * 24) % 24 + 24) % 24;
export function skyFor(sec, mode) { // 0 clear, 1 rain, 2 storm. It changes every five minutes
  if (mode && mode !== 'auto') return ['clear', 'rain', 'storm'].indexOf(mode); const r = hash(Math.floor(sec / 300)); return r < .62 ? 0 : r < .84 ? 1 : 2;
}
