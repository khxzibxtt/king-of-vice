/* NPC AI chat — simple talk button + panel. Server: POST /api/npc-chat (npc.mjs). */
const NPCS = [
  { id: 'chacha-rafiq', name: 'Ustaad Karim', role: 'Garage ustaad', icon: '🔧', hello: 'Ao beta, baitho. Garage ka kaam seekhna hai ya sheher ki khabar chahiye?', off: 'Ustaad abhi engine ke neeche hai, thodi der mein baat karta hai.' },
  { id: 'baba-chai', name: 'Chai Wala Chacha', role: 'Chai stall · gossip', icon: '☕', hello: 'Garam chai piyo, phir batao — aaj sheher mein kya chal raha hai?', off: 'Chacha doodh lene gaya hai, chai thandi ho jayegi!' },
  { id: 'nitro-nadia', name: 'Zara Speed', role: 'Street racer', icon: '🏎️', hello: 'Yo! Race karni hai ya sirf baatein? Meri car hamesha ready hai.', off: 'Zara track par hai, signal nahi aa raha.' },
  { id: 'inspector-sana', name: 'Inspector Rana', role: 'Police officer', icon: '👮', hello: 'Ruko. License dikhao... mazak tha. Batao, kya masla hai?', off: 'Inspector duty par hai. Emergency ho to station aao.' },
  { id: 'haji-sahab', name: 'Bolt Bhai', role: 'Mechanic · tuning', icon: '🛠️', hello: 'Bhai car ki awaaz sun ke bata dun masla kya hai. Kya karwana hai?', off: 'Bolt Bhai lift ke neeche hai, haath kale hain abhi.' },
  { id: 'dr-ayesha', name: 'Lina', role: 'Beach lifeguard', icon: '🏖️', hello: 'Hey! Beach day hai. Swimming, volleyball, ya bas sunset?', off: 'Lina samandar mein rescue par hai, wapas aati hai.' },
  { id: 'zoya-taxi', name: 'Salim Taxi Wala', role: 'Taxi driver · guide', icon: '🚕', hello: 'Sahab kahan jana hai? Poora sheher meri ungliyon par hai.', off: 'Salim sawari le ke gaya hai, meter chal raha hai.' },
  { id: 'bhaijaan', name: 'Don Malik', role: 'Crime boss', icon: '🕶️', hello: 'Tum ne mujhe dhoonda hai, to kaam zaroor hoga. Bolo.', off: 'Don Malik kisi se nahi milta aaj. Kal aana.' },
];
const CHIPS = ['Assalamualaikum!', 'Koi kaam hai mere liye?', 'Sheher ki best jagah konsi hai?', 'Paise kaise kamaun?', 'Koi secret batao 👀'];

export function initNpcChat() {
  if (document.getElementById('npc-talk')) return;
  const st = document.createElement('style');
  st.textContent = `
#npc-talk{position:fixed;left:14px;bottom:110px;z-index:60;width:56px;height:56px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(10,16,32,.82);color:#fff;font-size:26px;cursor:pointer}
#npc-talk.near{border-color:#3cff7a;box-shadow:0 0 14px #3cff7a88}
#npc-panel{position:fixed;inset:auto 10px 10px 10px;z-index:61;max-width:520px;margin:auto;background:rgba(10,16,32,.96);border:1px solid rgba(255,255,255,.2);border-radius:18px;color:#f2f6ff;font-family:system-ui;padding:12px}
#npc-panel[hidden]{display:none}
#npc-head{display:flex;justify-content:space-between;align-items:center;font-weight:800}
#npc-head button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer}
#npc-list{display:flex;gap:6px;overflow-x:auto;padding:8px 0}
#npc-list button{flex:0 0 auto;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;border-radius:99px;padding:7px 11px;cursor:pointer;font-size:13px}
#npc-list button.on{background:#2563eb;border-color:#2563eb}
#npc-chat{height:min(38vh,300px);overflow-y:auto;display:flex;flex-direction:column;gap:7px;padding:6px 2px}
.npc-msg{max-width:85%;padding:9px 12px;border-radius:15px;font-size:14.5px;line-height:1.35;background:rgba(255,255,255,.1);align-self:flex-start}
.npc-msg.me{background:#2563eb;align-self:flex-end}
.npc-msg.sys{opacity:.65;font-size:12.5px;align-self:center}
#npc-chips{display:flex;gap:6px;overflow-x:auto;padding:6px 0}
#npc-chips button{flex:0 0 auto;border:1px solid rgba(255,255,255,.18);background:none;color:#cfe0ff;border-radius:99px;padding:6px 10px;cursor:pointer;font-size:12.5px}
#npc-row{display:flex;gap:8px}
#npc-in{flex:1;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#fff;padding:11px;font-size:15px}
#npc-send{border:0;border-radius:12px;background:#2563eb;color:#fff;padding:0 18px;font-weight:800;cursor:pointer}
#npc-send:disabled{opacity:.5}`;
  document.head.append(st);

  const btn = document.createElement('button');
  btn.id = 'npc-talk'; btn.type = 'button'; btn.textContent = '💬'; btn.title = 'NPC se baat karo';
  const panel = document.createElement('div');
  panel.id = 'npc-panel'; panel.hidden = true;
  panel.innerHTML = `<div id="npc-head"><span id="npc-title">💬 Baat karo</span><button type="button" id="npc-x">✕</button></div>
    <div id="npc-list"></div><div id="npc-chat"></div><div id="npc-chips"></div>
    <div id="npc-row"><input id="npc-in" placeholder="Message likho…" autocomplete="off"><button type="button" id="npc-send">Bhejo</button></div>`;
  document.body.append(btn, panel);

  const $ = (id) => document.getElementById(id);
  let cur = NPCS[0], busy = false;
  const hist = new Map();
  const sessionId = () => {
    try {
      let s = localStorage.getItem('kov-npc-session');
      if (!s) { s = 's' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem('kov-npc-session', s); }
      return s;
    } catch { return 'anon'; }
  };
  const bubble = (text, cls) => {
    const d = document.createElement('div'); d.className = 'npc-msg ' + cls; d.textContent = text;
    $('npc-chat').append(d); $('npc-chat').scrollTop = 1e6; return d;
  };
  const renderList = () => {
    $('npc-list').innerHTML = '';
    for (const n of NPCS) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = n.icon + ' ' + n.name; b.className = n === cur ? 'on' : '';
      b.onclick = () => { cur = n; renderList(); renderChat(); };
      $('npc-list').append(b);
    }
    $('npc-title').textContent = cur.icon + ' ' + cur.name + ' · ' + cur.role;
  };
  const renderChat = () => {
    $('npc-chat').innerHTML = '';
    const h = hist.get(cur.id) || [];
    if (!h.length) bubble(cur.hello, 'them');
    for (const m of h) bubble(m.text, m.me ? 'me' : 'them');
  };
  async function send(text) {
    text = (text || '').trim(); if (!text || busy) return;
    const npc = cur;
    const h = hist.get(npc.id) || []; hist.set(npc.id, h);
    if (!h.length) bubble(npc.hello, 'them');
    h.push({ me: true, text }); bubble(text, 'me');
    busy = true; $('npc-send').disabled = true;
    const wait = bubble(npc.name + ' likh raha hai…', 'sys');
    let reply = '';
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 25000);
      const r = await fetch('/api/npc-chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
        body: JSON.stringify({ npcId: npc.id, player: 'Player', message: text, sessionId: sessionId() }),
      });
      clearTimeout(to);
      const data = await r.json().catch(() => ({}));
      reply = data.reply || '';
      if (!r.ok || !reply) throw new Error('no reply');
    } catch { reply = npc.off + ' (connection nahi mila — dobara try karo)'; }
    wait.remove();
    h.push({ me: false, text: reply }); bubble(reply, 'them');
    busy = false; $('npc-send').disabled = false;
  }
  for (const c of CHIPS) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = c;
    b.onclick = () => send(c); $('npc-chips').append(b);
  }
  $('npc-send').onclick = () => { const v = $('npc-in').value; $('npc-in').value = ''; send(v); };
  $('npc-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('npc-send').click(); e.stopPropagation(); });
  btn.onclick = () => { panel.hidden = !panel.hidden; if (!panel.hidden) { renderList(); renderChat(); } };
  $('npc-x').onclick = () => { panel.hidden = true; };
  renderList();

  // Glow the talk button when a person is close by.
  setInterval(() => {
    try {
      const g = window.game; if (!g?.people?.list) return;
      const me = g.person?.walker || g.person || g.G?.car;
      if (!me || me.x === undefined) return;
      btn.classList.toggle('near', g.people.list.some((p) => Math.hypot(p.x - me.x, p.z - me.z) < 7));
    } catch { /* game not up yet */ }
  }, 700);
}
