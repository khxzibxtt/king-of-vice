// Auto-update: poll server version, reload once when a new deploy lands. No manual refresh.
let seen = null, reloading = false;
async function check() {
  try {
    const r = await fetch('./api/version', { cache: 'no-store' });
    if (!r.ok) return;
    const { version } = await r.json();
    if (!seen) { seen = version; return; }
    if (version !== seen && !reloading) {
      reloading = true;
      try { sessionStorage.setItem('kov-updated', version); } catch {}
      const d = document.createElement('div');
      d.textContent = 'Update aa gaya — game reload ho raha hai…';
      d.style.cssText = 'position:fixed;inset:auto 12px 12px 12px;z-index:99999;background:#0a1f44;color:#fff;padding:12px 16px;border-radius:12px;font:700 15px system-ui;text-align:center';
      document.body.append(d);
      if ('serviceWorker' in navigator) { const reg = await navigator.serviceWorker.getRegistration(); await reg?.update().catch(() => {}); }
      setTimeout(() => location.reload(), 1200);
    }
  } catch {}
}
export function initAutoUpdate() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  check();
  setInterval(check, 30000);
  addEventListener('focus', check);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
}
