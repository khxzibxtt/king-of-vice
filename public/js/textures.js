// The surfaces of the world (img/world.webp, img/mask.webp), neon signs and soft dots.
import * as THREE from 'three';

const N = 24, AVG = [[79, 79, 82], [84, 83, 83], [120, 119, 115], [168, 164, 156], [141, 85, 65], [227, 207, 161], [70, 105, 35], [78, 78, 80], [66, 84, 97], [132, 130, 125], [146, 142, 134], [140, 106, 94], [95, 86, 84], [131, 128, 123], [238, 237, 235], [133, 104, 27], [153, 114, 74], [166, 170, 169], [61, 76, 75], [79, 73, 88], [168, 150, 139], [190, 179, 168], [127, 127, 128], [125, 118, 107]];
export function makeSurfaces(S, aniso) { // plain colours at first, the real pictures as soon as they are here
  const t = new THREE.DataArrayTexture(new Uint8Array(AVG.flatMap((c) => [...c, 0])), 1, 1, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  const get = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `./img/${n}.webp`; });
  Promise.all([get('world'), get('mask')]).then(([rgb, mask]) => {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), data = new Uint8Array(S * S * 4 * N), row = S * 4;
    for (let k = 0; k < N; k++) { const cut = (i) => { g.drawImage(i, k % 4 * 512, (k >> 2) * 512, 512, 512, 0, 0, S, S); return g.getImageData(0, 0, S, S).data; }, a = cut(rgb), m = cut(mask), o = k * S * row; for (let q = 3; q < a.length; q += 4) a[q] = m[q - 1]; for (let y = 0; y < S; y++) data.set(a.subarray((S - 1 - y) * row, (S - y) * row), o + y * row); }
    t.dispose(); t.image = { data, width: S, height: S, depth: N }; t.needsUpdate = true;
  }).catch(() => {}); // without the pictures the world stays in plain colours
  return t;
}

export function makeSigns() { // glowing neon words, 2 columns by 4 rows
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = [['VICE CLUB', '#ff2fa8'], ['HOTEL', '#35e8ff'], ['CASINO', '#ffcf3a'], ['24/7', '#49ff7a'], ['ROOFTOP BAR', '#38b6ff'], ['KARAOKE', '#c45bff'], ['PIZZA', '#ff5a36'], ['AIRPORT', '#ffffff']];
  words.forEach(([w, col], i) => { const x = (i % 2) * 512 + 256, y = Math.floor(i / 2) * 256 + 128; let s = 120; do { g.font = `italic 900 ${s}px "Segoe Script","Brush Script MT","Trebuchet MS",sans-serif`; s -= 4; } while (g.measureText(w).width > 440); g.shadowColor = col; g.fillStyle = col; g.shadowBlur = 42; g.fillText(w, x, y); g.shadowBlur = 18; g.fillText(w, x, y); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.82)'; g.fillText(w, x, y); g.lineWidth = 5; g.strokeStyle = col; g.strokeText(w, x, y); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function softDot(size = 64, inner = 0) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), q = g.createRadialGradient(size / 2, size / 2, size * inner / 2, size / 2, size / 2, size / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.4, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, size, size); return new THREE.CanvasTexture(c); }
