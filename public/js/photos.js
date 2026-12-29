// The phone's camera and the photo gallery. A photo is what the 3D world looks like, so no button can ever be on it.
// Photos stay on this device (in the browser's own database); nothing is sent anywhere.
import { PHOTO } from './config.js';
import { PHOTOS, oldPhotos } from './moved.js';
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wish = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let db = null; const store = async (how) => { db ||= await new Promise((ok, no) => { const r = indexedDB.open(PHOTOS, 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); return db.transaction('photos', how).objectStore('photos'); };

export class Photos {
  constructor(on) { // on: {G, cams, input, say, sound, show(), picture(side) -> a canvas with the picture, closePhone()}
    Object.assign(this, on); this.list = []; this.on = false; this.kept = true; // kept: the browser lets us store photos
    $('tocamera').onclick = () => this.open(); $('camclose').onclick = () => this.open(false); $('shutter').onclick = () => this.take(); $('flip').onclick = () => this.flip(); $('lastshot').onclick = () => this.list[0] && this.view(this.list[0]);
    $('lens').oninput = () => { this.cams.lens = +$('lens').value; }; $('picclose').onclick = () => this.view(null); $('picsave').onclick = () => this.save(); $('picgone').onclick = () => this.remove();
    addEventListener('keydown', (e) => { // while the camera is open these keys belong to it
      const pic = !$('picture').hidden; if (!this.on && !pic) return; const act = e.code === 'Escape' ? () => (pic ? this.view(null) : this.open(false)) : pic ? null : { Space: () => this.take(), Enter: () => this.take(), KeyV: () => this.flip(), KeyP: () => this.open(false), Equal: () => this.zoom(1.25), Minus: () => this.zoom(.8) }[e.code];
      if (act) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) act(); } else if (!/^(Key[WASD]|Arrow|Shift|Tab)/.test(e.code)) e.stopImmediatePropagation(); }, true);
    this.load();
  }
  async load() { try { await store('readonly'); await oldPhotos(db); } catch { /* the old photos stay where they are: it tries again next time */ } try { this.list = (await wish((await store('readonly')).getAll())).sort((a, b) => b.t - a.t).map((p) => ({ ...p, url: URL.createObjectURL(p.blob) })); } catch { this.kept = false; } this.fill(); }
  open(on = true) {
    if (on === this.on) return; const { G, cams } = this; if (on && (G.menu || G.fight?.dead)) return this.say('Not now', 1500); this.on = on; this.closePhone(); this.input.clear(); this.input.unlock(); document.body.classList.toggle('snapping', on); $('camera').hidden = !on;
    if (on) { cams.lens = 1; cams.front = false; if (!G.seated) cams.fy = cams.walkYaw; cams.go('photo'); cams.k = 1; this.label(); $('shutter').focus({ preventScroll: true }); this.say(this.input.touch ? 'Drag to look around' : 'Drag to look, Space takes the photo, V turns the camera', 2600); } else { document.activeElement?.blur(); cams.home(G); } this.show();
  }
  flip() { const c = this.cams; c.front = !c.front; c.lens = 1; c.look.photo = { y: 0, p: 0 }; this.sound.click(); this.label(); }
  zoom(k) { this.cams.lens = clamp(this.cams.lens * k, 1, this.max); }
  get max() { return this.cams.front ? PHOTO.selfieZoom : PHOTO.zoom; }
  label() { $('lens').max = this.max; $('flip').textContent = this.cams.front ? 'Back camera' : 'Selfie'; $('flip').setAttribute('aria-pressed', this.cams.front); this.update(); }
  update() { this.G.selfie = this.on && this.cams.front; if (!this.on) return; if (this.G.menu || this.G.fight?.dead) return this.open(false); const n = this.cams.lens; if (n !== this.was) { this.was = n; $('lens').value = n; $('lensis').textContent = n.toFixed(1) + '×'; } }
  async take() {
    if (this.busy || !this.on) return; this.busy = true; try { this.shot?.(0); const c = this.picture(PHOTO.side); this.shot?.(1); this.sound.click(); $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go'); const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', PHOTO.quality)); if (!blob) throw 0;
      const t = Date.now(), p = { id: t + '-' + Math.random().toString(36).slice(2, 7), t, blob, w: c.width, h: c.height }; try { await wish((await store('readwrite')).put(p)); } catch { this.kept = false; } this.list.unshift({ ...p, url: URL.createObjectURL(blob) }); this.fill();
      if (!this.kept) this.say('Photo taken. This browser cannot keep it after you close the game, so download it', 4600); else if (this.list.length === PHOTO.max) this.say(`Your gallery is full now (${PHOTO.max}). The next photo replaces the oldest one`, 4600); while (this.list.length > PHOTO.max) await this.drop(this.list.at(-1)); } catch { this.say('That photo did not work. Try again', 2400); } this.busy = false;
  }
  async drop(p) { this.list = this.list.filter((q) => q !== p); URL.revokeObjectURL(p.url); try { await wish((await store('readwrite')).delete(p.id)); } catch { /* it was only in memory */ } this.fill(); }
  fill() { $('nophotos').hidden = this.list.length > 0; $('photohead').textContent = this.list.length ? `Photos (${this.list.length})` : 'Photos'; const last = this.list[0]; $('lastshot').style.backgroundImage = last ? `url(${last.url})` : ''; $('lastshot').disabled = !last;
    $('photos').replaceChildren(...this.list.map((p) => { const b = document.createElement('button'), i = document.createElement('img'); b.type = 'button'; i.src = p.url; i.alt = ''; i.loading = 'lazy'; b.setAttribute('aria-label', 'Photo from ' + new Date(p.t).toLocaleString()); b.append(i); b.onclick = () => this.view(p); return b; })); }
  view(p) { this.now = p; $('picture').hidden = !p; this.sure(false); if (!p) return; $('pic').src = p.url; $('pic').alt = 'Your photo from ' + new Date(p.t).toLocaleString(); $('picclose').focus({ preventScroll: true }); }
  save() { const p = this.now, a = document.createElement('a'), d = new Date(p.t), two = (n) => String(n).padStart(2, '0'); a.href = p.url; a.download = `kings-of-vice ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.jpg`; document.body.append(a); a.click(); a.remove(); }
  sure(on) { this.asked = on; $('picgone').textContent = on ? 'Tap again to delete' : 'Delete'; $('picgone').classList.toggle('sure', on); }
  async remove() { if (!this.asked) return this.sure(true); const p = this.now, k = this.list.indexOf(p); await this.drop(p); this.view(this.list[Math.min(k, this.list.length - 1)] || null); }
}
