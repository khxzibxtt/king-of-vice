// The game had another name before. This moves what a player's browser kept under the old name to the new one, once, and deletes the old copy only when the new one is safe.
const OLD = 'gta7', OLD_PHOTOS = 'gta7-photos', done = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export const KEY = 'kingsOfVice', PHOTOS = 'kings-of-vice-photos';

export function savedGame(store) { // name, account, car, money and settings
  const text = store[KEY] ?? store[OLD] ?? '{}'; try { if (store[KEY] === undefined && store[OLD] !== undefined) store[KEY] = text; if (store[KEY] !== undefined) delete store[OLD]; } catch { /* storage is full: the old one stays and is still used */ }
  return JSON.parse(text) || {};
}
export async function oldPhotos(db) { // db: the new photo store, already open
  const ask = indexedDB.open(OLD_PHOTOS, 1); let none = false; ask.onupgradeneeded = () => { none = true; ask.transaction.abort(); }; // it did not exist: do not make it
  let old; try { old = await done(ask); } catch (e) { if (none) return; throw e; }
  try {
    const all = await done(old.transaction('photos').objectStore('photos').getAll());
    await new Promise((ok, no) => { const t = db.transaction('photos', 'readwrite'), s = t.objectStore('photos'); for (const p of all) s.put(p); t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); });
    await done(old.transaction('photos', 'readwrite').objectStore('photos').clear());
  } finally { old.close(); } indexedDB.deleteDatabase(OLD_PHOTOS);
}
