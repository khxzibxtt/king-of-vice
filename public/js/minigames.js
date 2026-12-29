// KINGS OF VICE minigames: NPC chat, 3D 8-ball pool, 3D demolition derby, 3D car football.
// Rules/physics live here in tabletop coordinates; minigames3d.js renders them in
// real 3D (Three.js, existing GLB cars). Hook: initMinigames() from main.js.
import { Pool3D, Derby3D, Football3D } from './minigames3d.js';
let pool3d = null, derby3d = null, foot3d = null;
// Pool online rides the existing server 'e' relay (numeric events only, see net.js/server.mjs):
// window.game.net.event('pool', code, ...integers). Incoming events are chained off net.on.event.
// Fallbacks: BroadcastChannel (other tabs) + copy/paste state code. Solo vs AI and
// same-device 2-player always work with no connection at all.

const NPCS = [
  { id: 'chacha-rafiq',   name: 'Ustaad Karim',     role: 'Garage ustaad · mentor',   icon: '🔧', color: '#ffb02e', hello: 'Ao beta, baitho. Garage ka kaam seekhna hai ya sheher ki khabar chahiye?', off: 'Ustaad abhi engine ke neeche hai, thodi der mein baat karta hai.' },
  { id: 'baba-chai',     name: 'Chai Wala Chacha', role: 'Chai stall · gossip hub',  icon: '☕', color: '#ff8a5c', hello: 'Garam chai piyo, phir batao — aaj sheher mein kya chal raha hai?', off: 'Chacha doodh lene gaya hai, chai thandi ho jayegi!' },
  { id: 'nitro-nadia',    name: 'Zara Speed',       role: 'Street racer',             icon: '🏎️', color: '#ff3d8b', hello: 'Yo! Race karni hai ya sirf baatein? Meri car hamesha ready hai.', off: 'Zara track par hai, signal nahi aa raha.' },
  { id: 'inspector-sana',      name: 'Inspector Rana',   role: 'Police officer',           icon: '👮', color: '#36e6ff', hello: 'Ruko. License dikhao... mazak tha. Batao, kya masla hai?', off: 'Inspector duty par hai. Emergency ho to station aao.' },
  { id: 'haji-sahab', name: 'Bolt Bhai',        role: 'Mechanic · tuning',        icon: '🛠️', color: '#3cff7a', hello: 'Bhai car ki awaaz sun ke bata dun masla kya hai. Kya karwana hai?', off: 'Bolt Bhai lift ke neeche hai, haath kale hain abhi.' },
  { id: 'dr-ayesha',    name: 'Lina',             role: 'Beach lifeguard',          icon: '🏖️', color: '#ffe45c', hello: 'Hey! Beach day hai. Swimming, volleyball, ya bas sunset?', off: 'Lina samandar mein rescue par hai, wapas aati hai.' },
  { id: 'zoya-taxi',     name: 'Salim Taxi Wala',  role: 'Taxi driver · city guide', icon: '🚕', color: '#ffd23a', hello: 'Sahab kahan jana hai? Poora sheher meri ungliyon par hai.', off: 'Salim sawari le ke gaya hai, meter chal raha hai.' },
  { id: 'bhaijaan',      name: 'Don Malik',        role: 'Crime boss · handle with care', icon: '🕶️', color: '#c792ff', hello: 'Tum ne mujhe dhoonda hai, to kaam zaroor hoga. Bolo.', off: 'Don Malik kisi se nahi milta aaj. Kal aana.' },
];
const CHIPS = ['Assalamualaikum!', 'Koi kaam hai mere liye?', 'Sheher ki best jagah konsi hai?', 'Paise kaise kamaun?', 'Koi secret batao 👀'];

const CSS = `
#kov-btn{position:fixed;left:calc(var(--l,10px));bottom:calc(var(--b,10px) + var(--u,64px)*3.55);z-index:29;width:56px;height:56px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:linear-gradient(165deg,rgba(255,255,255,.22),rgba(255,255,255,.04)),rgba(12,17,30,.78);box-shadow:0 6px 20px rgba(0,0,0,.45);font-size:27px;cursor:pointer;display:grid;place-items:center;padding:0}
#kov-btn:hover{border-color:#36e6ff;transform:scale(1.06)}
#kov-toast{position:fixed;left:calc(var(--l,10px));bottom:calc(var(--b,10px) + var(--u,64px)*3.55 + 64px);z-index:29;border:1px solid #36e6ff;background:rgba(10,20,34,.94);color:#f2f6ff;border-radius:16px;padding:12px 16px;font:700 15px var(--font,system-ui);cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.5);max-width:min(320px,80vw);text-align:left}
#kov-toast[hidden]{display:none}
#kov-wrap{position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:rgba(4,7,14,.55);padding:10px;box-sizing:border-box}
#kov-wrap[hidden]{display:none}
#kov-panel{width:min(980px,100%);max-height:94dvh;overflow:auto;background:linear-gradient(165deg,rgba(255,255,255,.10),rgba(255,255,255,.02) 46%),rgba(10,14,26,.96);border:1px solid rgba(255,255,255,.22);border-radius:22px;box-shadow:0 24px 60px rgba(0,0,0,.6);color:#f2f6ff;font-family:var(--font,system-ui);box-sizing:border-box}
#kov-panel *{box-sizing:border-box}
#kov-head{display:flex;align-items:center;gap:8px;padding:12px 14px 8px;flex-wrap:wrap;position:sticky;top:0;background:rgba(10,14,26,.96);z-index:2;border-radius:22px 22px 0 0}
#kov-head h2{margin:0 8px 0 0;font-size:20px}
.kov-tab{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.07);color:#f2f6ff;border-radius:999px;padding:9px 14px;font-weight:700;cursor:pointer;font-size:14px}
.kov-tab.on{background:#36e6ff;color:#04121a;border-color:transparent}
#kov-close{margin-left:auto;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:18px;cursor:pointer}
.kov-view{padding:6px 14px 16px}
.kov-view[hidden]{display:none}
.kov-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.kov-card{text-align:left;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);border-radius:18px;padding:18px;color:#f2f6ff;cursor:pointer}
.kov-card:hover{border-color:#36e6ff}
.kov-card .ic{font-size:38px;display:block;margin-bottom:8px}
.kov-card b{font-size:18px;display:block;margin-bottom:4px}
.kov-card span{color:#aeb9cd;font-size:14px;line-height:1.45;display:block}
.kov-note{color:#aeb9cd;font-size:13.5px;line-height:1.55}
.kov-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}
.kov-bar button,.kov-bar select{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#f2f6ff;border-radius:999px;padding:9px 14px;font-weight:700;cursor:pointer;font-size:14px}
.kov-bar button.on{background:#ff3d8b;border-color:transparent}
.kov-bar button:disabled{opacity:.45;cursor:default}
.kov-status{font-weight:800;font-size:16px;margin:6px 0;min-height:22px}
.kov-status small{color:#aeb9cd;font-weight:600}
.kov-game{width:100%;aspect-ratio:880/500;display:block;border-radius:16px;border:1px solid rgba(255,255,255,.2);touch-action:none;background:#0a2e1c;overflow:hidden;position:relative}
#kov-npc-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:10px}
.kov-npc{display:flex;gap:9px;align-items:center;text-align:left;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);color:#f2f6ff;border-radius:14px;padding:9px 11px;cursor:pointer}
.kov-npc.on{border-color:var(--c);background:rgba(255,255,255,.12)}
.kov-npc .ic{font-size:24px}
.kov-npc b{display:block;font-size:14.5px}
.kov-npc span{display:block;color:#aeb9cd;font-size:11.5px;line-height:1.3}
#kov-chat{height:min(300px,38dvh);overflow:auto;display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid rgba(255,255,255,.15);border-radius:16px;background:rgba(0,0,0,.25)}
.kov-msg{max-width:82%;padding:9px 13px;border-radius:16px;line-height:1.45;font-size:15px;white-space:pre-wrap;word-break:break-word}
.kov-msg.me{align-self:flex-end;background:#1f7cf0;color:#fff;border-bottom-right-radius:4px}
.kov-msg.them{align-self:flex-start;background:rgba(255,255,255,.12);border-bottom-left-radius:4px}
.kov-msg.sys{align-self:center;color:#aeb9cd;font-size:13px;background:none}
#kov-chips{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}
#kov-chips button{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.07);color:#f2f6ff;border-radius:999px;padding:8px 13px;cursor:pointer;font-size:13.5px}
#kov-form{display:flex;gap:8px}
#kov-input{flex:1;min-width:0;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.35);color:#fff;border-radius:999px;padding:13px 17px;font-size:16px}
#kov-send{border:0;background:#36e6ff;color:#04121a;font-weight:800;border-radius:999px;padding:0 22px;cursor:pointer;font-size:15px}
#kov-send:disabled{opacity:.5}
.kov-power{display:flex;align-items:center;gap:10px;flex:1;min-width:180px}
.kov-power input{flex:1;accent-color:#ff3d8b;height:34px}
#kov-shoot{background:#ff3d8b!important;border-color:transparent!important;font-size:16px!important;padding:11px 24px!important}
#kov-code{width:100%;min-height:52px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.35);color:#cfe8ff;padding:9px;font-size:12px;word-break:break-all}
.kov-stage{position:relative}
.kov-ov{position:absolute;inset:0;pointer-events:none;z-index:3;display:none}
.kov-ov>*{pointer-events:auto}
body.kov-touchdev .kov-ov{display:block}
@media (pointer:coarse),(max-width:760px),(max-height:520px){.kov-ov{display:block}}
.kov-tbtn{position:absolute;width:72px;height:72px;border-radius:50%;border:2px solid rgba(255,255,255,.45);background:rgba(8,12,24,.55);color:#fff;font-size:26px;font-weight:800;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;display:grid;place-items:center;padding:0;backdrop-filter:blur(2px)}
.kov-tbtn small{font-size:10px;letter-spacing:.08em;display:block;line-height:1}
.kov-tbtn.on{background:#36e6ff;color:#04121a;border-color:#fff}
.kov-tbtn.steer-l{left:12px;bottom:14px}
.kov-tbtn.steer-r{left:96px;bottom:14px}
.kov-tbtn.pedal{width:76px;height:104px;border-radius:20px;font-size:14px;flex-direction:column;gap:2px}
.kov-tbtn.pedal .ic{font-size:24px;line-height:1}
.kov-hint.car{bottom:auto;top:58px}
.kov-tbtn.gas{right:12px;bottom:14px;background:rgba(20,120,60,.55)}
.kov-tbtn.gas.on{background:#3cff7a}
.kov-tbtn.brake{right:100px;bottom:14px;background:rgba(150,30,40,.55)}
.kov-tbtn.brake.on{background:#ff5252;color:#fff}
.kov-tbtn.boost{right:100px;bottom:130px;width:76px;height:64px;border-radius:18px;font-size:13px;background:rgba(160,90,0,.55)}
.kov-tbtn.boost.on{background:#ffb020;color:#241300}
.kov-tbtn.cam{right:12px;top:12px;width:56px;height:56px;font-size:22px}
.kov-tbtn.shoot{right:12px;bottom:14px;width:84px;height:84px;background:rgba(255,61,139,.75);border-color:#fff;font-size:15px}
.kov-tbtn.shoot:active{background:#ff3d8b;transform:scale(.94)}
.kov-joy{position:absolute;left:14px;bottom:14px;width:118px;height:118px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(8,12,24,.45);touch-action:none;user-select:none;-webkit-user-select:none}
.kov-joy .knob{position:absolute;left:50%;top:50%;width:52px;height:52px;border-radius:50%;background:rgba(54,230,255,.85);transform:translate(-50%,-50%);display:grid;place-items:center;font-size:20px;color:#04121a;pointer-events:none}
.kov-joy .lbl{position:absolute;left:0;right:0;bottom:-20px;text-align:center;font-size:11px;font-weight:800;letter-spacing:.1em;color:#cfe8ff;text-shadow:0 1px 4px #000}
.kov-vpower{position:absolute;right:26px;top:72px;width:44px;height:min(34%,120px);display:flex;flex-direction:column;align-items:center;gap:6px}
.kov-vpower span{font-size:10px;font-weight:800;letter-spacing:.1em;color:#fff;text-shadow:0 1px 4px #000}
.kov-vpower input{writing-mode:vertical-lr;direction:rtl;width:36px;flex:1;accent-color:#ff3d8b;touch-action:none;-webkit-appearance:none;appearance:none;background:rgba(255,255,255,.25);border-radius:99px;outline:none}
.kov-vpower input::-webkit-slider-thumb{-webkit-appearance:none;width:34px;height:34px;border-radius:50%;background:#ff3d8b;border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.5)}
.kov-vpower input::-moz-range-thumb{width:30px;height:30px;border-radius:50%;background:#ff3d8b;border:3px solid #fff}
@media (max-width:760px),(max-height:520px){
 #kov-wrap{padding:0}
 #kov-panel{width:100%;max-height:100dvh;height:100dvh;border-radius:0}
 #kov-head{padding:8px 10px 6px;gap:6px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
 #kov-head h2{font-size:16px;white-space:nowrap}
 .kov-tab{padding:8px 11px;font-size:13px;white-space:nowrap}
 #kov-close{width:44px;height:44px;flex:none}
 .kov-view{padding:4px 8px 10px}
 .kov-bar{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:6px 0}
 .kov-bar button,.kov-bar select{padding:10px 13px;white-space:nowrap;min-height:44px}
 .kov-status{font-size:14px;margin:4px 0}
 .kov-game{aspect-ratio:auto;height:min(64dvh,calc(100vw*.62));border-radius:12px}
 .kov-note{font-size:12.5px}
}
@media (max-height:520px){.kov-game{height:calc(100dvh - 118px);min-height:230px}#kov-head h2{display:none}.kov-status{margin:2px 0}}
@media (pointer:coarse),(max-width:760px),(max-height:520px){
 /* SIMPLE like 8 Ball Pool mobile: game + controls only, no window clutter */
 #kov-v-pool .kov-bar,#kov-v-pool .kov-note,#kov-v-pool #kov-code,
 #kov-v-derby .kov-bar,#kov-v-derby .kov-note,
 #kov-v-football .kov-bar,#kov-v-football .kov-note{display:none}
 .kov-status{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .kov-status small{display:none}
 #kov-head .kov-tab[data-v=menu],#kov-head .kov-tab[data-v=npc]{display:none}
}
.kov-tbtn.restart{left:12px;top:12px;width:52px;height:52px;font-size:22px}
/* ===== SIMPLE fullscreen games (8 Ball Pool reference) ===== */
#kov-wrap.playing{padding:0}
#kov-panel.playing{width:100%;height:100dvh;max-height:100dvh;border-radius:0;border:0}
#kov-panel.playing #kov-head{display:none}
.kov-view.game{padding:0}
.kov-view.game .kov-bar,.kov-view.game .kov-note,.kov-view.game #kov-code{display:none!important}
.kov-view.game .kov-stage{height:100dvh}
.kov-view.game .kov-game{height:100%;aspect-ratio:auto;border:0;border-radius:0}
.kov-ov{display:block!important}
.kov-top{position:absolute;top:0;left:0;right:0;height:52px;display:flex;align-items:center;gap:8px;padding:6px 10px;background:linear-gradient(180deg,rgba(0,0,0,.72),rgba(0,0,0,.25) 78%,transparent);z-index:5;pointer-events:none}
.kov-top>*{pointer-events:auto}
.kov-icobtn{width:40px;height:40px;flex:none;border-radius:12px;border:1px solid rgba(255,255,255,.35);background:rgba(10,14,24,.72);color:#fff;font-size:19px;cursor:pointer;display:grid;place-items:center;padding:0}
.kov-top .kov-status{flex:1;text-align:center;margin:0;font-size:15px;color:#fff;text-shadow:0 1px 5px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kov-top .kov-status small{display:none}
.kov-hint{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:rgba(0,0,0,.62);color:#fff;font:700 13.5px var(--font,system-ui);padding:9px 16px;border-radius:999px;white-space:nowrap;pointer-events:none;z-index:4;transition:opacity .5s}
.kov-hint.gone{opacity:0}
.kov-dragvis{position:absolute;width:104px;height:104px;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(0,0,0,.25);pointer-events:none;z-index:4;display:none;transform:translate(-50%,-50%)}
.kov-dragvis .knob{position:absolute;left:50%;top:50%;width:46px;height:46px;border-radius:50%;background:rgba(54,230,255,.9);transform:translate(-50%,-50%)}
/* per-game menu */
.kov-gmenu{position:absolute;inset:0;z-index:8;display:grid;place-items:center;background:rgba(3,6,12,.66);backdrop-filter:blur(3px);padding:14px}
.kov-gmenu[hidden]{display:none}
.kov-gcard{width:min(430px,94vw);background:linear-gradient(170deg,#16233d,#0a1122);border:1px solid rgba(255,255,255,.25);border-radius:22px;padding:20px;color:#fff;box-shadow:0 24px 60px rgba(0,0,0,.65);text-align:center}
.kov-gcard h3{margin:0 0 2px;font-size:27px}
.kov-gcard .sub{color:#aeb9cd;font-size:13.5px;margin:0 0 14px}
.kov-opt{text-align:left;margin:12px 0}
.kov-opt label{display:block;font-size:12px;font-weight:800;letter-spacing:.1em;color:#8fd8ff;margin-bottom:6px}
.kov-seg{display:flex;gap:6px}
.kov-seg button{flex:1;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.07);color:#fff;border-radius:12px;padding:12px 4px;font-weight:800;font-size:14px;cursor:pointer;min-height:48px}
.kov-seg button.on{background:#22c55e;border-color:#fff;color:#04150a}
.kov-start{width:100%;border:0;background:linear-gradient(180deg,#4ade80,#16a34a);color:#04150a;font-size:21px;font-weight:900;border-radius:16px;padding:16px;cursor:pointer;margin-top:16px;box-shadow:0 8px 24px rgba(34,197,94,.4)}
.kov-back{width:100%;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;font-size:15px;font-weight:700;border-radius:14px;padding:12px;cursor:pointer;margin-top:9px}
/* pool power pull (right side, like reference) */
.kov-pull{position:absolute;right:14px;top:50%;transform:translateY(-42%);width:52px;height:min(52%,300px);z-index:5;touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer}
.kov-pull .track{position:absolute;left:50%;top:0;bottom:0;width:16px;transform:translateX(-50%);border-radius:99px;background:linear-gradient(180deg,#ef4444,#f59e0b 45%,#22c55e);border:2px solid rgba(255,255,255,.65);overflow:hidden}
.kov-pull .fill{position:absolute;left:0;right:0;bottom:0;height:55%;background:rgba(0,0,0,.45)}
.kov-pull .knob{position:absolute;left:50%;width:42px;height:42px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#cfd6e4);border:2px solid #94a3b8;transform:translate(-50%,50%);display:grid;place-items:center;font-size:17px;box-shadow:0 3px 10px rgba(0,0,0,.55)}
@media (max-height:520px){.kov-gcard{padding:12px 16px}.kov-gcard h3{font-size:21px}.kov-gcard .sub{margin-bottom:6px;font-size:12px}.kov-opt{margin:7px 0}.kov-seg button{min-height:38px;padding:7px 4px}.kov-start{padding:11px;margin-top:10px;font-size:18px}.kov-back{padding:8px;margin-top:7px}}
.kov-pull .lbl{position:absolute;left:50%;bottom:-24px;transform:translateX(-50%);font:800 10px var(--font,system-ui);letter-spacing:.12em;color:#fff;text-shadow:0 1px 4px #000;white-space:nowrap}
`;

let root, panel, view = 'menu', built = false;
const $k = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

function ensureStage(name) { // lazy: only build a WebGL context when its tab opens
  try {
    if (name === 'pool' && !pool3d) { pool3d = new Pool3D($k('kov-pool-cv'), { PW, PH, RAIL, BR, POCKETS }, BCOLOR); wireCam('kov-pool-cam', pool3d, ['Table cam', 'Cue cam', 'Orbit cam']); wireCam('kov-pool-cam2', pool3d, ['📷', '📷', '📷']); }
    if (name === 'derby' && !derby3d) { derby3d = new Derby3D($k('kov-derby-cv'), { PW, PH }); wireCam('kov-derby-cam', derby3d, ['Chase cam', 'Arena cam', 'Orbit cam']); wireCam('kov-derby-cam2', derby3d, ['📷', '📷', '📷']); }
    if (name === 'football' && !foot3d) { foot3d = new Football3D($k('kov-foot-cv'), { PW, PH }, GOAL_H); wireCam('kov-foot-cam', foot3d, ['Broadcast cam', 'Chase cam', 'Orbit cam']); wireCam('kov-foot-cam2', foot3d, ['📷', '📷', '📷']); }
  } catch (e) { console.error('3D minigame unavailable', e); }
}
function wireCam(id, stage, names) { const b = $k(id); if (b && stage) b.onclick = () => { b.textContent = (names[0].length > 2 ? '📷 ' : '') + names[stage.cycleMode()]; }; }
const started = { pool: false, derby: false, football: false };
function show(name) {
  view = name;
  ensureStage(name);
  const playing = ['pool', 'derby', 'football'].includes(name);
  panel.classList.toggle('playing', playing);
  root.classList.toggle('playing', playing);
  if (playing) { const m = $k('kov-' + name + '-menu'); if (m) m.hidden = started[name]; }
  for (const v of ['menu', 'npc', 'pool', 'derby', 'football']) $k('kov-v-' + v).hidden = v !== name;
  for (const t of panel.querySelectorAll('.kov-tab')) t.classList.toggle('on', t.dataset.v === name);
  if (name === 'pool') drawPool();
  if (name === 'derby') { if (!D.cars.length) newDerby(); drawDerby(); }
  if (name === 'football') { if (!F.cars.length) newFootball(); drawFootball(); }
}
function openPanel(name = 'menu') {
  root.hidden = false; show(name);
  try { window.game?.input?.clear?.(); } catch { /* game not up yet */ }
}
function closePanel() { root.hidden = true; keys.clear(); drag.active = false; resetBtns(); }

/* ---------------- NPC chat ---------------- */
const npcState = { cur: NPCS[0], hist: new Map(), busy: false };
function sessionId() {
  try {
    let s = localStorage.getItem('kov-npc-session');
    if (!s) { s = 's' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem('kov-npc-session', s); }
    return s;
  } catch { return 'anon'; }
}
function renderNpcList() {
  const box = $k('kov-npc-list'); box.innerHTML = '';
  for (const n of NPCS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'kov-npc' + (n === npcState.cur ? ' on' : '');
    b.style.setProperty('--c', n.color);
    const ic = document.createElement('span'); ic.className = 'ic'; ic.textContent = n.icon;
    const tx = document.createElement('span');
    const nm = document.createElement('b'); nm.textContent = n.name;
    const rl = document.createElement('span'); rl.textContent = n.role;
    tx.append(nm, rl); b.append(ic, tx);
    b.onclick = () => { npcState.cur = n; renderNpcList(); renderChat(); };
    box.append(b);
  }
}
function bubble(text, cls) {
  const d = document.createElement('div'); d.className = 'kov-msg ' + cls; d.textContent = text;
  const box = $k('kov-chat'); box.append(d); box.scrollTop = 1e6; return d;
}
function renderChat() {
  const box = $k('kov-chat'); box.innerHTML = '';
  const h = npcState.hist.get(npcState.cur.id) || [];
  if (!h.length) bubble(npcState.cur.icon + ' ' + npcState.cur.hello, 'them');
  for (const m of h) bubble(m.text, m.me ? 'me' : 'them');
}
async function sendNpc(text) {
  text = (text || '').trim(); if (!text || npcState.busy) return;
  const npc = npcState.cur;
  const h = npcState.hist.get(npc.id) || []; npcState.hist.set(npc.id, h);
  if (!h.length) bubble(npc.icon + ' ' + npc.hello, 'them');
  h.push({ me: true, text }); bubble(text, 'me');
  npcState.busy = true; $k('kov-send').disabled = true;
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
    reply = data.reply || data.message || data.text || data.response || '';
    if (!r.ok || !reply) throw new Error('no reply');
  } catch { reply = npc.off + ' (connection nahi mila — dobara try karo)'; }
  wait.remove();
  h.push({ me: false, text: reply }); bubble(reply, 'them');
  npcState.busy = false; $k('kov-send').disabled = false;
}

/* ---------------- 8-ball pool ---------------- */
const PW = 880, PH = 500, RAIL = 38, BR = 11;
const POCKETS = [[RAIL, RAIL, 21], [PW / 2, RAIL - 4, 18], [PW - RAIL, RAIL, 21], [RAIL, PH - RAIL, 21], [PW / 2, PH - RAIL + 4, 18], [PW - RAIL, PH - RAIL, 21]];
const BCOLOR = { 1: '#f7c948', 2: '#2456d6', 3: '#d92b2b', 4: '#6d28a8', 5: '#f07d18', 6: '#1e8a4c', 7: '#8a2b23', 8: '#151515', 9: '#f7c948', 10: '#2456d6', 11: '#d92b2b', 12: '#6d28a8', 13: '#f07d18', 14: '#1e8a4c', 15: '#8a2b23' };
const btype = (n) => (n === 0 ? 'cue' : n === 8 ? 'eight' : n < 8 ? 'solid' : 'stripe');
const P = { balls: [], turn: 0, groups: [null, null], moving: false, winner: -1, mode: 'ai', mySeat: 0, match: 0,
  aim: 0, power: .55, ballInHand: false, shots: 0, pocketed: [], firstHit: null, cueDown: false, ownBefore: 0,
  aiAt: 0, lastShooter: -1, msg: 'Break karo! Aim mouse/touch se, power set karo, SHOOT dabao (ya canvas hold karke chhodo).' };
const cue = () => P.balls[0];
const aliveOf = (t) => P.balls.filter((b) => b.alive && btype(b.n) === t).length;
const myTurn = () => P.mode === '2p' || (P.mode === 'ai' && P.turn === 0) || (P.mode === 'online' && P.turn === P.mySeat);
const pName = (i) => P.mode === 'ai' ? (i === 0 ? 'You' : 'AI') : P.mode === 'online' ? (i === P.mySeat ? 'You' : 'Friend') : 'Player ' + (i + 1);

function rack() {
  P.balls = [{ n: 0, x: 220, y: PH / 2, vx: 0, vy: 0, alive: true }];
  const rows = [[1], [9, 2], [10, 8, 3], [11, 4, 14, 7], [5, 13, 6, 15, 12]];
  rows.forEach((row, r) => row.forEach((n, i) => {
    P.balls.push({ n, x: 610 + r * (BR * 1.74), y: PH / 2 + (i - r / 2) * (BR * 2 + .6), vx: 0, vy: 0, alive: true });
  }));
  P.balls.sort((a, b) => a.n - b.n);
}
function newPool(mode) {
  if (mode) P.mode = mode;
  rack(); P.turn = 0; P.groups = [null, null]; P.moving = false; P.winner = -1; P.shots = 0;
  P.ballInHand = false; P.aim = 0; P.aiAt = 0; P.lastShooter = -1;
  P.msg = P.mode === 'online' ? (P.mySeat === 0 ? 'Online match! Tum break karo.' : 'Online match! Friend break karega…')
    : 'Break karo! Aim mouse/touch se, power set karo, SHOOT dabao (ya canvas hold karke chhodo).';
  poolStatus(); drawPool(); maybeAI();
}
function poolStatus() {
  const el = $k('kov-pool-status'); if (!el) return;
  const g = (i) => P.groups[i] ? (P.groups[i] === 'solid' ? 'Solids ●' : 'Stripes ◐') + ' · ' + aliveOf(P.groups[i]) + ' left' : 'Open table';
  el.innerHTML = '';
  const b = document.createElement('b');
  b.textContent = P.winner >= 0 ? '🏆 ' + pName(P.winner) + ' wins!' : '🎱 ' + pName(P.turn) + ' to play' + (P.ballInHand && myTurn() ? ' — ball-in-hand: table par click karke cue rakho' : '');
  const s = document.createElement('small');
  s.textContent = '  ' + pName(0) + ': ' + g(0) + '  |  ' + pName(1) + ': ' + g(1) + (P.msg ? '  —  ' + P.msg : '');
  el.append(b, s);
  for (const m of ['ai', '2p', 'online']) $k('kov-pool-' + m)?.classList.toggle('on', P.mode === m);
}
function shoot(angle, power, remote = false) {
  if (P.moving || P.winner >= 0 || P.ballInHand) return false;
  if (!remote && !myTurn()) return false;
  const sp = 200 + clamp(power, .05, 1) * 880;
  cue().vx = Math.cos(angle) * sp; cue().vy = Math.sin(angle) * sp;
  P.moving = true; P.pocketed = []; P.firstHit = null; P.cueDown = false;
  P.ownBefore = P.groups[P.turn] ? aliveOf(P.groups[P.turn]) : -1;
  P.lastShooter = P.turn; P.shots++; P.msg = '';
  if (!remote && P.mode === 'online') sendPool([3, P.match, Math.round(angle * 180 / Math.PI * 100), Math.round(power * 1000), Math.round(cue().x * 10), Math.round(cue().y * 10)]);
  poolStatus(); return true;
}
function stepPool(dt) {
  if (!P.moving) return;
  const sub = 4, h = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (const b of P.balls) {
      if (!b.alive) continue;
      b.x += b.vx * h; b.y += b.vy * h;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 0) { const ns = Math.max(0, sp - 150 * h - sp * .55 * h); b.vx *= ns / sp; b.vy *= ns / sp; if (ns < 7) { b.vx = 0; b.vy = 0; } }
      for (const [px, py, pr] of POCKETS) if (dist(b.x, b.y, px, py) < pr) {
        b.alive = false; b.vx = b.vy = 0;
        if (b.n === 0) P.cueDown = true; else P.pocketed.push(b.n);
        break;
      }
      if (!b.alive) continue;
      const nearPocket = POCKETS.some(([px, py]) => dist(b.x, b.y, px, py) < 34);
      if (!nearPocket) {
        if (b.x < RAIL + BR) { b.x = RAIL + BR; b.vx = Math.abs(b.vx) * .82; }
        if (b.x > PW - RAIL - BR) { b.x = PW - RAIL - BR; b.vx = -Math.abs(b.vx) * .82; }
        if (b.y < RAIL + BR) { b.y = RAIL + BR; b.vy = Math.abs(b.vy) * .82; }
        if (b.y > PH - RAIL - BR) { b.y = PH - RAIL - BR; b.vy = -Math.abs(b.vy) * .82; }
      } else { // pocket mouth: keep the ball on the table unless it drops
        b.x = clamp(b.x, RAIL - 6, PW - RAIL + 6); b.y = clamp(b.y, RAIL - 6, PH - RAIL + 6);
      }
    }
    for (let i = 0; i < P.balls.length; i++) for (let j = i + 1; j < P.balls.length; j++) {
      const a = P.balls[i], b = P.balls[j];
      if (!a.alive || !b.alive) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d === 0 || d >= BR * 2) continue;
      const nx = dx / d, ny = dy / d, push = (BR * 2 - d) / 2;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      if (P.firstHit === null && (a.n === 0 || b.n === 0)) P.firstHit = a.n === 0 ? b.n : a.n;
      const imp = rel * .96;
      a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
    }
  }
  if (P.balls.every((b) => !b.alive || (b.vx === 0 && b.vy === 0))) settlePool();
}
function settlePool() {
  P.moving = false;
  const t = P.turn, pocketed = P.pocketed.filter((n) => n !== 8), eight = P.pocketed.includes(8);
  const ownAfter = P.groups[t] ? aliveOf(P.groups[t]) : -1;
  let foul = P.cueDown || P.firstHit === null;
  if (P.firstHit !== null) {
    if (P.groups[t]) { const legal = P.ownBefore === 0 ? P.firstHit === 8 : btype(P.firstHit) === P.groups[t]; if (!legal) foul = true; }
    else if (P.firstHit === 8 && P.shots > 1) foul = true;
  }
  if (eight) {
    P.winner = (P.groups[t] && ownAfter === 0 && !P.cueDown) ? t : 1 - t;
    P.msg = P.winner === t ? '8-ball pocket! Clean finish.' : '8-ball jaldi gir gaya — game over.';
    poolStatus(); drawPool(); syncAfterShot(); return;
  }
  if (!P.groups[t] && pocketed.length && !P.cueDown) {
    P.groups[t] = btype(pocketed[0]); P.groups[1 - t] = P.groups[t] === 'solid' ? 'stripe' : 'solid';
    P.msg = pName(t) + ' = ' + (P.groups[t] === 'solid' ? 'Solids' : 'Stripes') + '.';
  }
  const legalPocket = pocketed.some((n) => !P.groups[t] || btype(n) === P.groups[t] || P.ownBefore === -1);
  const keep = legalPocket && !foul;
  if (P.cueDown) { const c = cue(); c.alive = true; c.x = 220; c.y = PH / 2; c.vx = c.vy = 0; }
  if (!keep) P.turn = 1 - t;
  P.ballInHand = foul;
  if (foul) P.msg = (P.cueDown ? 'Cue pocket — foul! ' : P.firstHit === null ? 'Koi ball nahi lagi — foul! ' : 'Galat ball pehle lagi — foul! ') + pName(P.turn) + ' ko ball-in-hand.';
  else if (keep) P.msg = 'Nice! ' + pName(t) + ' phir khelega.';
  else if (!P.msg) P.msg = pName(P.turn) + ' ki baari.';
  poolStatus(); drawPool(); syncAfterShot(); maybeAI();
}
function legalTargets() {
  const t = P.turn;
  if (P.groups[t]) return aliveOf(P.groups[t]) === 0 ? P.balls.filter((b) => b.n === 8 && b.alive) : P.balls.filter((b) => b.alive && btype(b.n) === P.groups[t]);
  return P.balls.filter((b) => b.alive && b.n !== 0 && b.n !== 8);
}
function segClear(ax, ay, bx, by, ignore) {
  for (const b of P.balls) {
    if (!b.alive || ignore.includes(b.n)) continue;
    const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1;
    const u = clamp(((b.x - ax) * vx + (b.y - ay) * vy) / L2, 0, 1);
    if (dist(b.x, b.y, ax + vx * u, ay + vy * u) < BR * 2 - 1) return false;
  }
  return true;
}
function aiShot() {
  if (P.moving || P.winner >= 0 || P.mode !== 'ai' || P.turn !== 1) return;
  const c = cue();
  if (P.ballInHand) { // drop the cue somewhere sensible, then shoot next tick
    outer: for (const x of [220, 300, 160, 420]) for (const y of [250, 180, 320, 130, 370]) {
      if (P.balls.every((b) => b.n === 0 || !b.alive || dist(b.x, b.y, x, y) > BR * 2 + 4)) { c.x = x; c.y = y; break outer; }
    }
    P.ballInHand = false; P.aiAt = performance.now() + 450; poolStatus(); drawPool(); return;
  }
  let best = null;
  for (const b of legalTargets()) for (const [px, py] of POCKETS) {
    const dBP = dist(b.x, b.y, px, py), ux = (px - b.x) / dBP, uy = (py - b.y) / dBP;
    const gx = b.x - ux * BR * 2, gy = b.y - uy * BR * 2;
    if (gx < RAIL + BR || gx > PW - RAIL - BR || gy < RAIL + BR || gy > PH - RAIL - BR) continue;
    const dCG = dist(c.x, c.y, gx, gy);
    const cut = Math.abs(Math.atan2(gy - c.y, gx - c.x) - Math.atan2(uy, ux));
    const cutA = Math.min(cut, Math.PI * 2 - cut);
    if (cutA > 1.35) continue;
    if (!segClear(c.x, c.y, gx, gy, [0, b.n]) || !segClear(b.x, b.y, px, py, [0, b.n])) continue;
    const score = dCG + dBP * 1.15 + cutA * 260;
    if (!best || score < best.score) best = { score, angle: Math.atan2(gy - c.y, gx - c.x), power: clamp(.34 + (dCG + dBP) / 1500, .38, .92) };
  }
  const diff = $k('kov-pool-diff')?.value || 'med';
  const err = diff === 'easy' ? .045 : diff === 'hard' ? .006 : .018;
  if (!best) { // no clean pot: nudge the nearest legal ball
    const ts = legalTargets().sort((a, b) => dist(c.x, c.y, a.x, a.y) - dist(c.x, c.y, b.x, b.y));
    if (!ts.length) return;
    best = { angle: Math.atan2(ts[0].y - c.y, ts[0].x - c.x), power: .42 };
  }
  P.aim = best.angle + (Math.random() + Math.random() - 1) * err;
  drawPool();
  setTimeout(() => shoot(P.aim, best.power, true), 420); // true: AI shot, bypasses the human-turn guard
}
function maybeAI() { if (P.mode === 'ai' && P.turn === 1 && P.winner < 0 && !P.moving) P.aiAt = performance.now() + 750; }

function drawPool() {
  if (!pool3d || !P.balls.length) return;
  pool3d.render(P, myTurn() || (P.mode === 'ai' && P.turn === 1));
}

/* pool online: 'e' relay + BroadcastChannel + state code */
const TAB = Math.random().toString(36).slice(2, 8);
let bc = null; try { bc = new BroadcastChannel('kov-pool'); } catch { /* old browser */ }
let pendingInvite = null, syncChunks = null;
function sendPool(arr) {
  try { window.game?.net?.event?.('pool', ...arr); } catch { /* offline */ }
  try { bc?.postMessage({ from: TAB, arr }); } catch { /* closed */ }
}
function checksum() {
  let s = P.turn * 7 + (P.groups[0] === 'solid' ? 1 : P.groups[0] === 'stripe' ? 2 : 0) * 13 + (P.ballInHand ? 3 : 0);
  for (const b of P.balls) if (b.alive) s += b.n * 100003 + Math.round(b.x * 10) * 131 + Math.round(b.y * 10) * 17;
  return s % 1000000000;
}
function syncAfterShot() {
  if (P.mode !== 'online' || P.lastShooter !== P.mySeat) return;
  const mask = P.balls.reduce((m, b) => m | (b.alive ? 1 << b.n : 0), 0);
  sendPool([4, P.match, checksum(), P.turn, mask, P.ballInHand ? 1 : 0, P.winner + 1]);
}
function sendSyncState() {
  const gc = P.groups[0] === 'solid' ? 1 : P.groups[0] === 'stripe' ? 2 : 0;
  for (let chunk = 0; chunk < 6; chunk++) {
    const arr = [6, P.match, chunk, P.turn, gc, P.ballInHand ? 1 : 0, P.winner + 1];
    for (let i = chunk * 3; i < Math.min(16, chunk * 3 + 3); i++) {
      const b = P.balls[i]; arr.push(Math.round(b.x * 10), Math.round(b.y * 10), b.alive ? 1 : 0);
    }
    sendPool(arr);
  }
}
function handlePool(from, a) {
  if (!Array.isArray(a) || a.length < 2) return;
  const [code, match] = a;
  if (code === 1) { // invite
    pendingInvite = { from, match };
    const t = $k('kov-toast');
    t.textContent = '🎱 Pool invite aaya hai! Tap karke accept karo (friend online hona chahiye, same room).';
    t.hidden = false; setTimeout(() => { if (pendingInvite?.match === match) t.hidden = true; }, 30000);
    return;
  }
  if (code === 2 && P.mode === 'online' && match === P.match && P.mySeat === 0) {
    P.msg = 'Friend join ho gaya — tum break karo!'; newPool('online'); openPanel('pool'); return;
  }
  if (P.mode !== 'online' || match !== P.match) return;
  if (code === 3 && P.turn === 1 - P.mySeat && !P.moving && P.winner < 0) {
    const c = cue(); c.alive = true; c.x = a[4] / 10; c.y = a[5] / 10; P.ballInHand = false;
    shoot(a[2] / 100 * Math.PI / 180, a[3] / 1000, true);
  } else if (code === 4) {
    if (a[2] !== checksum()) sendPool([5, P.match]); // diverged: ask shooter for full state
  } else if (code === 5) {
    if (P.lastShooter === P.mySeat) sendSyncState();
  } else if (code === 6) {
    syncChunks = syncChunks || {};
    syncChunks[a[2]] = a;
    if (Object.keys(syncChunks).length < 6) return;
    const first = syncChunks[0];
    P.turn = first[3]; P.ballInHand = !!first[5]; P.winner = first[6] - 1;
    P.groups = first[4] === 1 ? ['solid', 'stripe'] : first[4] === 2 ? ['stripe', 'solid'] : [null, null];
    for (let chunk = 0; chunk < 6; chunk++) {
      const arr = syncChunks[chunk];
      for (let i = 0; i < 3; i++) {
        const idx = chunk * 3 + i; if (idx >= 16) break;
        const b = P.balls[idx];
        b.x = arr[7 + i * 3] / 10; b.y = arr[8 + i * 3] / 10; b.alive = !!arr[9 + i * 3]; b.vx = b.vy = 0;
      }
    }
    syncChunks = null; P.moving = false; P.msg = 'State sync ho gaya.';
    poolStatus(); drawPool();
  } else if (code === 7) { P.msg = 'Friend ne rematch start kiya.'; newPool('online'); }
}
function invitePool() {
  P.mode = 'online'; P.mySeat = 0; P.match = 1000 + Math.floor(Math.random() * 900000);
  newPool('online');
  P.msg = 'Invite bhej diya. Friend ko 🎱 invite dikhega — woh accept kare to game start. (Same room/invite link se online hona zaroori hai.)';
  poolStatus(); sendPool([1, P.match]);
}
function exportCode() {
  const data = { b: P.balls.map((b) => [Math.round(b.x), Math.round(b.y), b.alive ? 1 : 0]), t: P.turn, g: P.groups, w: P.winner };
  return btoa(JSON.stringify(data));
}
function importCode(str) {
  try {
    const d = JSON.parse(atob(str.trim()));
    if (!Array.isArray(d.b) || d.b.length !== 16) throw 0;
    rack();
    d.b.forEach((v, i) => { const b = P.balls[i]; b.x = clamp(+v[0] || 220, RAIL, PW - RAIL); b.y = clamp(+v[1] || 250, RAIL, PH - RAIL); b.alive = !!v[2]; b.vx = b.vy = 0; });
    P.turn = d.t === 1 ? 1 : 0; P.groups = Array.isArray(d.g) ? d.g : [null, null];
    P.winner = typeof d.w === 'number' ? d.w : -1; P.moving = false; P.ballInHand = !cue().alive;
    if (P.ballInHand) { cue().alive = true; cue().x = 220; cue().y = PH / 2; }
    P.msg = 'State code load ho gaya.'; poolStatus(); drawPool(); maybeAI(); return true;
  } catch { P.msg = 'Ye state code galat hai.'; poolStatus(); return false; }
}

/* ---------------- shared top-down cars (derby + football) ---------------- */
const keys = new Set();
const CAR_COLORS = ['#ff3d8b', '#36e6ff', '#ffd23a', '#3cff7a', '#c792ff', '#ff8a5c'];
function makeCar(x, y, ang, color, name, ai) {
  return { x, y, ang, vx: 0, vy: 0, color, name, ai, hp: 100, alive: true, stuck: 0, rev: 0 };
}
function driveCar(c, dt, throttle, steer, boost) {
  if (!c.alive) return;
  const fx = Math.cos(c.ang), fy = Math.sin(c.ang);
  const fwd = c.vx * fx + c.vy * fy;
  // Responsive at low speed too (was near-zero turn when slow = "shit controls").
  c.ang += steer * dt * 2.9 * clamp(Math.abs(fwd) / 95, .5, 1) * (fwd < -4 ? -1 : 1);
  const acc = throttle > 0 ? (boost ? 620 : 380) : throttle < 0 ? (fwd > 30 ? -520 : -240) : 0;
  c.vx += Math.cos(c.ang) * acc * dt; c.vy += Math.sin(c.ang) * acc * dt;
  // grip: kill sideways slide, keep forward roll
  const nfx = Math.cos(c.ang), nfy = Math.sin(c.ang);
  const nf = c.vx * nfx + c.vy * nfy, sx = c.vx - nf * nfx, sy = c.vy - nf * nfy;
  const grip = Math.exp(-7 * dt), drag = Math.exp(-.55 * dt);
  c.vx = (nf * nfx + sx * grip) * drag; c.vy = (nf * nfy + sy * grip) * drag;
  const sp = Math.hypot(c.vx, c.vy), max = boost ? 430 : 330;
  if (sp > max) { c.vx *= max / sp; c.vy *= max / sp; }
  c.x += c.vx * dt; c.y += c.vy * dt;
}
function collideCars(cars, damage) {
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j];
    if (!a.alive || !b.alive) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d === 0 || d >= 44) continue;
    const nx = dx / d, ny = dy / d, push = (44 - d) / 2;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rel <= 0) continue;
    const imp = rel * .78;
    a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
    if (damage && rel > 95) {
      const dmg = (rel - 80) * .085;
      const aFwd = Math.abs(Math.cos(a.ang) * nx + Math.sin(a.ang) * ny);
      const bFwd = Math.abs(Math.cos(b.ang) * nx + Math.sin(b.ang) * ny);
      a.hp -= dmg * (1.25 - aFwd * .6); b.hp -= dmg * (1.25 - bFwd * .6); // nose-first hurts less
      for (const c of [a, b]) if (c.hp <= 0) { c.hp = 0; c.alive = false; c.vx = c.vy = 0; }
    }
  }
}
const drag = { active: false, steer: 0 };
const btns = { race: false, brake: false, boost: false };
const resetBtns = () => { btns.race = btns.brake = btns.boost = false;
  document.querySelectorAll('.kov-tbtn[data-btn]').forEach(b => b.classList.remove('on')); };
function playerInput() {
  const solo = (view === 'derby' && D.mode !== '2p') || (view === 'football' && F.mode !== '2p');
  const up = keys.has('KeyW') || (solo && keys.has('ArrowUp'));
  const down = keys.has('KeyS') || (solo && keys.has('ArrowDown'));
  const left = keys.has('KeyA') || (solo && keys.has('ArrowLeft'));
  const right = keys.has('KeyD') || (solo && keys.has('ArrowRight'));
  const steer = (left || right) ? (right ? 1 : 0) - (left ? 1 : 0) : drag.active ? drag.steer : 0;
  const boost = btns.boost || keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Space');
  // Drag steers only. RACE = gas, BRAKE = brake/reverse, BOOST = nitro (with RACE).
  if (btns.brake || down) return { throttle: -1, steer, boost: false };
  if (btns.race || up || boost) return { throttle: 1, steer, boost };
  return { throttle: 0, steer, boost: false };
}
function p2Input() {
  const up = keys.has('ArrowUp'), down = keys.has('ArrowDown');
  return { throttle: up ? 1 : down ? -1 : .62, steer: (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), boost: keys.has('Enter') };
}
const diffAggro = (d) => d === 'easy' ? .35 : d === 'hard' ? 1.25 : .85;
function aiDrive(c, tx, ty, dt, aggression = 1) {
  const want = Math.atan2(ty - c.y, tx - c.x);
  let d = want - c.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
  const sp = Math.hypot(c.vx, c.vy);
  c.stuck = sp < 26 ? c.stuck + dt : 0;
  if (c.stuck > 1.1) c.rev = .7;
  if (c.rev > 0) { c.rev -= dt; return { throttle: -1, steer: clamp(-d * 2, -1, 1), boost: false }; }
  return { throttle: Math.abs(d) > 2.4 ? -1 : 1, steer: clamp(d * 2.2, -1, 1), boost: Math.abs(d) < .35 && aggression > .8 };
}

/* ---------------- demolition derby ---------------- */
const D = { cars: [], time: 90, over: false, msg: '', mode: 'solo', diff: 'med', opponents: 5 };
function newDerby() {
  const names = ['You', ...(D.mode === '2p' ? ['Player 2'] : []), 'Rambo', 'Zara', 'Bolt', 'Don', 'Rana'].slice(0, 1 + D.opponents + (D.mode === '2p' ? 1 : 0));
  D.cars = names.map((n, i) => {
    const a = i / names.length * Math.PI * 2;
    return makeCar(PW / 2 + Math.cos(a) * 290, PH / 2 + Math.sin(a) * 155, a + Math.PI, CAR_COLORS[i % CAR_COLORS.length], n, !(i === 0 || (D.mode === '2p' && i === 1)));
  });
  D.time = 90; D.over = false; D.msg = 'Drag karke chalao!';
  derbyStatus();
}
function derbyStatus() {
  const el = $k('kov-derby-status'); if (!el) return;
  const alive = D.cars.filter((c) => c.alive).length;
  el.innerHTML = '';
  const b = document.createElement('b'); b.textContent = D.over ? D.msg : '💥 ' + Math.ceil(D.time) + 's · ' + alive + ' alive · HP ' + Math.ceil(D.cars[0]?.hp || 0);
  const sm = document.createElement('small'); sm.textContent = D.over ? '' : '  —  ' + D.msg;
  el.append(b, sm);
}
function stepDerby(dt) {
  if (D.over || !D.cars.length) return;
  D.time -= dt;
  const me = D.cars[0], inp = playerInput();
  if (me.alive) driveCar(me, dt, inp.throttle, inp.steer, inp.boost);
  if (D.mode === '2p' && D.cars[1]?.alive) { const i2 = p2Input(); driveCar(D.cars[1], dt, i2.throttle, i2.steer, i2.boost); }
  for (const c of D.cars.slice(1)) {
    if (!c.alive || !c.ai) continue;
    const foes = D.cars.filter((o) => o !== c && o.alive);
    if (!foes.length) break;
    const target = foes.sort((a, b) => dist(c.x, c.y, a.x, a.y) - dist(c.x, c.y, b.x, b.y))[0];
    const lead = .35;
    const d = aiDrive(c, target.x + target.vx * lead, target.y + target.vy * lead, dt, diffAggro(D.diff));
    driveCar(c, dt, d.throttle, d.steer, d.boost);
  }
  for (const c of D.cars) { // arena walls
    if (c.x < 64) { c.x = 64; c.vx = Math.abs(c.vx) * .55; }
    if (c.x > PW - 64) { c.x = PW - 64; c.vx = -Math.abs(c.vx) * .55; }
    if (c.y < 58) { c.y = 58; c.vy = Math.abs(c.vy) * .55; }
    if (c.y > PH - 58) { c.y = PH - 58; c.vy = -Math.abs(c.vy) * .55; }
  }
  collideCars(D.cars, true);
  const alive = D.cars.filter((c) => c.alive);
  if (!me.alive) { D.over = true; D.msg = '💥 Tumhari car khatam! ' + (alive[0]?.name || 'Koi nahi') + ' aage hai. Restart dabao.'; }
  else if (alive.length === 1) { D.over = true; D.msg = '🏆 Tum jeet gaye! Aakhri car tumhari hai.'; }
  else if (D.time <= 0) {
    D.over = true;
    const best = [...D.cars].sort((a, b) => b.hp - a.hp)[0];
    D.msg = '⏰ Time up! Sab se zyada HP: ' + best.name + ' (' + Math.ceil(best.hp) + ')' + (best === me ? ' — tum jeet gaye! 🏆' : '');
  }
  derbyStatus(); drawDerby();
}
function drawDerby() { if (derby3d && D.cars.length) derby3d.render(D); }

/* ---------------- car football ---------------- */
const F = { cars: [], ball: { x: PW / 2, y: PH / 2, vx: 0, vy: 0 }, score: [0, 0], time: 120, over: false, freeze: 0, msg: '', mode: 'solo', diff: 'med' };
const GOAL_H = 150;
function kickoff() {
  F.ball = { x: PW / 2, y: PH / 2, vx: 0, vy: 0 };
  F.cars[0].x = 200; F.cars[0].y = PH / 2; F.cars[0].ang = 0; F.cars[0].vx = F.cars[0].vy = 0;
  F.cars[1].x = PW - 200; F.cars[1].y = PH / 2; F.cars[1].ang = Math.PI; F.cars[1].vx = F.cars[1].vy = 0;
  F.freeze = .9;
}
function newFootball() {
  F.cars = [makeCar(200, PH / 2, 0, '#36e6ff', 'You', false), makeCar(PW - 200, PH / 2, Math.PI, '#ff3d8b', F.mode === '2p' ? 'Player 2' : 'AI', F.mode !== '2p')];
  F.score = [0, 0]; F.time = 120; F.over = false;
  F.msg = 'Drag karke chalao, ball right goal mein!';
  kickoff(); footballStatus();
}
function footballStatus() {
  const el = $k('kov-foot-status'); if (!el) return;
  el.innerHTML = '';
  const b = document.createElement('b'); b.textContent = F.over ? F.msg : '⚽ You ' + F.score[0] + ' — ' + F.score[1] + ' ' + (F.mode === '2p' ? 'P2' : 'AI') + ' · ' + Math.ceil(F.time) + 's';
  const sm = document.createElement('small'); sm.textContent = F.over ? '' : '  —  ' + F.msg;
  el.append(b, sm);
}
function stepFootball(dt) {
  if (F.over || !F.cars.length) return;
  F.time -= dt;
  const [me, ai] = F.cars, b = F.ball;
  if (F.freeze > 0) { F.freeze -= dt; drawFootball(); footballStatus(); return; }
  const inp = playerInput();
  driveCar(me, dt, inp.throttle, inp.steer, inp.boost);
  // AI: attack when ball is reachable, else guard its goal
  const attack = b.x > PW * .34 || dist(ai.x, ai.y, b.x, b.y) < dist(me.x, me.y, b.x, b.y);
  let tx, ty;
  if (attack) { // get behind the ball relative to player's goal (left)
    const gx = 30, gy = PH / 2, d = dist(b.x, b.y, gx, gy) || 1;
    tx = b.x + (b.x - gx) / d * 34; ty = b.y + (b.y - gy) / d * 34;
    if (dist(ai.x, ai.y, tx, ty) < 30) { tx = b.x; ty = b.y; }
  } else { tx = PW - 130; ty = clamp(b.y, PH / 2 - 110, PH / 2 + 110); }
  if (F.mode === '2p') { const i2 = p2Input(); driveCar(ai, dt, i2.throttle, i2.steer, i2.boost); }
  else { const d = aiDrive(ai, tx, ty, dt, (attack ? 1 : .5) * diffAggro(F.diff));
  driveCar(ai, dt, d.throttle, d.steer, d.boost && attack); }
  for (const c of F.cars) {
    c.x = clamp(c.x, 44, PW - 44); c.y = clamp(c.y, 44, PH - 44);
  }
  collideCars(F.cars, false);
  b.x += b.vx * dt; b.y += b.vy * dt;
  const bd = Math.exp(-.9 * dt); b.vx *= bd; b.vy *= bd;
  if (b.y < 40 + 14) { b.y = 54; b.vy = Math.abs(b.vy) * .8; }
  if (b.y > PH - 40 - 14) { b.y = PH - 54; b.vy = -Math.abs(b.vy) * .8; }
  const inMouth = Math.abs(b.y - PH / 2) < GOAL_H / 2;
  if (b.x < 40 && inMouth) return goal(1);
  if (b.x > PW - 40 && inMouth) return goal(0);
  if (b.x < 54) { b.x = 54; b.vx = Math.abs(b.vx) * .8; }
  if (b.x > PW - 54) { b.x = PW - 54; b.vx = -Math.abs(b.vx) * .8; }
  for (const c of F.cars) { // car kicks ball
    const dx = b.x - c.x, dy = b.y - c.y, dd = Math.hypot(dx, dy);
    if (dd === 0 || dd >= 38) continue;
    const nx = dx / dd, ny = dy / dd;
    b.x = c.x + nx * 38; b.y = c.y + ny * 38;
    const carAlong = c.vx * nx + c.vy * ny;
    const kick = Math.max(carAlong * 1.55, 130) + (c === me && inp.boost ? 130 : 0);
    b.vx = nx * kick + c.vx * .25; b.vy = ny * kick + c.vy * .25;
  }
  if (F.time <= 0) {
    F.over = true;
    F.msg = F.score[0] === F.score[1] ? '⏰ Draw! ' + F.score[0] + '—' + F.score[1] + '. Rematch?'
      : (F.score[0] > F.score[1] ? '🏆 Tum jeet gaye ' : 'AI jeet gaya ') + F.score[0] + '—' + F.score[1] + '!';
  }
  footballStatus(); drawFootball();
}
function goal(who) {
  F.score[who]++;
  if (F.score[who] >= 5) {
    F.over = true;
    F.msg = (who === 0 ? '🏆 Tum jeet gaye ' : 'AI jeet gaya ') + F.score[0] + '—' + F.score[1] + '!';
  } else F.msg = who === 0 ? '⚽ GOAL! Tumne mara!' : 'AI ne goal mara. Jawab do!';
  kickoff(); footballStatus(); drawFootball();
}
function drawFootball() { if (foot3d && F.cars.length) foot3d.render(F); }

/* ---------------- DOM + wiring ---------------- */
const topBar = (game, statusId, camId) => `
  <div class="kov-top">
    <button type="button" class="kov-icobtn" data-gmenu="${game}" aria-label="Game menu">☰</button>
    <p class="kov-status" id="${statusId}"></p>
    <button type="button" class="kov-icobtn" id="${camId}" aria-label="Camera">📷</button>
    <button type="button" class="kov-icobtn" data-close aria-label="Close">✕</button>
  </div>`;
const seg = (id, opts) => `<div class="kov-seg" id="${id}">${opts.map(([v, l, on]) => `<button type="button" data-v="${v}"${on ? ' class="on"' : ''}>${l}</button>`).join('')}</div>`;
const gMenu = (game, title, sub, opts) => `
  <div class="kov-gmenu" id="kov-${game}-menu"><div class="kov-gcard">
    <h3>${title}</h3><p class="sub">${sub}</p>${opts}
    <button type="button" class="kov-start" id="kov-${game}-start">▶ START</button>
    <button type="button" class="kov-back" data-back>← Back</button>
  </div></div>`;
const optRow = (label, inner) => `<div class="kov-opt"><label>${label}</label>${inner}</div>`;
const diffSeg = (game) => optRow('DIFFICULTY', seg('kov-' + game + '-diffseg', [['easy', 'Easy'], ['med', 'Medium', 1], ['hard', 'Hard']]));
const carOverlay = (game, statusId, camId) => `
  <div class="kov-ov">${topBar(game, statusId, camId)}
    <div class="kov-hint car" id="kov-${game}-hint">👆 Drag to steer · hold RACE to go</div>
    <div class="kov-dragvis" id="kov-${game}-dragvis"><div class="knob"></div></div>
    <button type="button" class="kov-tbtn pedal boost" id="kov-${game}-boost" data-btn="boost" aria-label="Boost"><span class="ic">🔥</span>BOOST</button>
    <button type="button" class="kov-tbtn pedal brake" id="kov-${game}-brake" data-btn="brake" aria-label="Brake"><span class="ic">🛑</span>BRAKE</button>
    <button type="button" class="kov-tbtn pedal gas" id="kov-${game}-race" data-btn="race" aria-label="Race"><span class="ic">🏁</span>RACE</button>
  </div>`;
const poolOverlay = `
  <div class="kov-ov">${topBar('pool', 'kov-pool-status', 'kov-pool-cam2')}
    <div class="kov-pull" id="kov-power2" role="slider" aria-label="Pull down and release to shoot">
      <div class="track"><div class="fill" id="kov-power-fill"></div></div>
      <div class="knob" id="kov-power-knob">🎱</div><span class="lbl">PULL ↓ SHOOT</span>
    </div>
    <div class="kov-hint" id="kov-pool-hint">👆 Drag on table to aim · pull right side down &amp; release to shoot</div>
  </div>`;
function build() {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const btn = document.createElement('button');
  btn.id = 'kov-btn'; btn.type = 'button'; btn.textContent = '🎮';
  btn.title = 'Minigames: NPC chat, pool, derby, car football'; btn.setAttribute('aria-label', 'Open minigames');
  btn.onclick = () => (root.hidden ? openPanel(view === 'menu' ? 'menu' : view) : closePanel());
  document.body.append(btn);
  const toast = document.createElement('button');
  toast.id = 'kov-toast'; toast.type = 'button'; toast.hidden = true;
  toast.onclick = () => {
    toast.hidden = true;
    if (!pendingInvite) return;
    P.mode = 'online'; P.mySeat = 1; P.match = pendingInvite.match; pendingInvite = null;
    started.pool = true; newPool('online'); sendPool([2, P.match]); openPanel('pool');
  };
  document.body.append(toast);
  root = document.createElement('div'); root.id = 'kov-wrap'; root.hidden = true;
  root.innerHTML = `
  <div id="kov-panel" role="dialog" aria-label="Minigames">
    <div id="kov-head"><h2>🎮 Minigames</h2>
      <button type="button" class="kov-tab" data-v="menu">Menu</button>
      <button type="button" class="kov-tab" data-v="npc">💬 NPC Chat</button>
      <button type="button" class="kov-tab" data-v="pool">🎱 Pool</button>
      <button type="button" class="kov-tab" data-v="derby">💥 Derby</button>
      <button type="button" class="kov-tab" data-v="football">⚽ Car Football</button>
      <button type="button" id="kov-close" aria-label="Close">✕</button>
    </div>
    <section class="kov-view" id="kov-v-menu">
      <div class="kov-cards">
        <button type="button" class="kov-card" data-go="npc"><span class="ic">💬</span><b>NPC Chat</b><span>Ustaad, Chai Wala, Don aur 5 aur sheher walon se baat karo. Kaam, secrets, gossip — sab milega.</span></button>
        <button type="button" class="kov-card" data-go="pool"><span class="ic">🎱</span><b>3D 8-Ball Pool</b><span>Asli 3D table par. AI ke khilaf, dost ke saath same device par, ya online friend ko invite karke. Solids, stripes, 8-ball — poora game.</span></button>
        <button type="button" class="kov-card" data-go="derby"><span class="ic">💥</span><b>3D Demolition Derby</b><span>6 asli 3D cars, ek arena. Sab ko thok ke khatam karo, aakhri bachi car jeetegi.</span></button>
        <button type="button" class="kov-card" data-go="football"><span class="ic">⚽</span><b>3D Car Football</b><span>3D car se ball ko AI ke goal mein daalo. Pehle 5 goal jeetega.</span></button>
      </div>
      <p class="kov-note">Tip: 🎮 button hamesha bottom-left HUD mein hai. Panel khula ho to game ke controls band rehte hain, car nahi bhagegi. Escape se band karo.</p>
    </section>
    <section class="kov-view" id="kov-v-npc" hidden>
      <div id="kov-npc-list"></div>
      <div id="kov-chat" aria-live="polite"></div>
      <div id="kov-chips"></div>
      <form id="kov-form"><input id="kov-input" maxlength="300" placeholder="Message likho…" autocomplete="off"><button id="kov-send" type="submit">Bhejo ➤</button></form>
    </section>
    <section class="kov-view game" id="kov-v-pool" hidden>
      <div class="kov-bar">
        <button type="button" id="kov-pool-ai">🤖 Vs AI</button>
        <button type="button" id="kov-pool-2p">👥 2 Players (same device)</button>
        <button type="button" id="kov-pool-online">🌐 Invite online friend</button>
        <label class="kov-note">AI level <select id="kov-pool-diff"><option value="easy">Easy</option><option value="med" selected>Medium</option><option value="hard">Hard</option></select></label>
        <button type="button" id="kov-pool-new">↻ New rack</button>
      </div>
      <div class="kov-stage"><div class="kov-game" id="kov-pool-cv" role="application" aria-label="3D pool table"></div>${poolOverlay}
      ${gMenu('pool', '🎱 8-Ball Pool', 'Drag to aim · pull power down & release to shoot',
        optRow('MODE', seg('kov-pool-modeseg', [['ai', '🤖 Solo vs AI', 1], ['2p', '👥 2 Players'], ['online', '🌐 Online invite']])) + diffSeg('pool'))}</div>
      <div class="kov-bar">
        <button type="button" id="kov-aim-l" title="Fine aim left">◀ aim</button>
        <button type="button" id="kov-aim-r" title="Fine aim right">aim ▶</button>
        <label class="kov-power"><span>Power</span><input type="range" id="kov-power" min="5" max="100" value="55"></label>
        <button type="button" id="kov-shoot">🎱 SHOOT</button>
        <button type="button" id="kov-pool-cam">📷 Camera</button>
      </div>
      <p class="kov-note">Aim: mouse/touch table par ghumao. Shoot: SHOOT button, Space, ya canvas ko hold karke chhodo (jitna hold, utni power). House rules: foul par ball-in-hand, 8-ball jaldi giraya to haar, last ball ke saath 8 gir jaye to jeet.
      Online: friend same room/invite link se game mein online ho, phir “Invite online friend” dabao — usko 🎱 invite dikhega. Dusri tab mein bhi chalega. Neeche state code se kisi ko bhi apni table bhej sakte ho.</p>
      <div class="kov-bar">
        <button type="button" id="kov-code-out">📋 Copy state code</button>
        <button type="button" id="kov-code-in">📥 Load state code</button>
      </div>
      <textarea id="kov-code" placeholder="State code yahan aayega / yahan paste karke Load dabao"></textarea>
    </section>
    <section class="kov-view game" id="kov-v-derby" hidden>
      <div class="kov-bar"><button type="button" id="kov-derby-new">↻ Restart derby</button><button type="button" id="kov-derby-cam">📷 Camera</button></div>
      <div class="kov-stage"><div class="kov-game" id="kov-derby-cv" role="application" aria-label="3D demolition derby arena"></div>${carOverlay('derby', 'kov-derby-status', 'kov-derby-cam2')}
      ${gMenu('derby', '💥 Demolition Derby', 'Drag to steer · RACE / BRAKE / BOOST buttons',
        optRow('MODE', seg('kov-derby-modeseg', [['solo', '🤖 Solo vs AI', 1], ['2p', '👥 2 Players']]))
        + optRow('OPPONENT CARS', seg('kov-derby-oppseg', [['3', '3 cars'], ['5', '5 cars', 1]])) + diffSeg('derby'))}</div>
      <p class="kov-note">WASD / arrows chalao, Shift ya Space boost. Naak (safed patti) se maro to apna nuqsan kam hota hai. 90 seconds ya aakhri car.</p>
    </section>
    <section class="kov-view game" id="kov-v-football" hidden>
      <div class="kov-bar"><button type="button" id="kov-foot-new">↻ Restart match</button><button type="button" id="kov-foot-cam">📷 Camera</button></div>
      <div class="kov-stage"><div class="kov-game" id="kov-foot-cv" role="application" aria-label="3D car football pitch"></div>${carOverlay('football', 'kov-foot-status', 'kov-foot-cam2')}
      ${gMenu('football', '⚽ Car Football', 'Drag to steer · RACE / BRAKE / BOOST · first to 5 goals',
        optRow('MODE', seg('kov-football-modeseg', [['solo', '🤖 Solo vs AI', 1], ['2p', '👥 2 Players']])) + diffSeg('football'))}</div>
      <p class="kov-note">WASD / arrows chalao, Shift ya Space boost (boost se kick tez lagti hai). 2 minute ya pehle 5 goal.</p>
    </section>
  </div>`;
  document.body.append(root);
  panel = $k('kov-panel');
  root.addEventListener('pointerdown', (e) => { if (e.target === root) closePanel(); });
  $k('kov-close').onclick = closePanel;
  for (const t of panel.querySelectorAll('.kov-tab')) t.onclick = () => show(t.dataset.v);
  for (const c of panel.querySelectorAll('[data-go]')) c.onclick = () => { if (c.dataset.go in started) started[c.dataset.go] = false; show(c.dataset.go); };

  renderNpcList(); renderChat();
  const chips = $k('kov-chips');
  for (const chip of CHIPS) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = chip;
    b.onclick = () => sendNpc(chip); chips.append(b);
  }
  $k('kov-form').onsubmit = (e) => { e.preventDefault(); const v = $k('kov-input').value; $k('kov-input').value = ''; sendNpc(v); };

  rack(); poolStatus(); // stages build lazily in show() — 1 WebGL context at a time on phones
  $k('kov-pool-ai').onclick = () => newPool('ai');
  $k('kov-pool-2p').onclick = () => newPool('2p');
  $k('kov-pool-online').onclick = invitePool;
  $k('kov-pool-new').onclick = () => {
    if (P.mode === 'online') { sendPool([7, P.match]); }
    newPool();
  };
  const setPower = (v) => { P.power = clamp(v, .05, 1); $k('kov-power').value = Math.round(P.power * 100);
    const f = $k('kov-power-fill'), kb = $k('kov-power-knob');
    if (f) f.style.height = (P.power * 100) + '%';
    if (kb) kb.style.bottom = (P.power * 100) + '%';
    drawPool(); };
  $k('kov-power').oninput = (e) => setPower(e.target.value / 100);
  $k('kov-shoot').onclick = () => shoot(P.aim, P.power);
  setPower(P.power);
  // 8 Ball Pool style: pull the right-side cue down, release = shoot.
  { const pull = $k('kov-power2'); let pid = null, startY = 0, startP = .55, moved = 0;
    pull.addEventListener('pointerdown', (e) => { pid = e.pointerId; startY = e.clientY; startP = P.power; moved = 0; pull.setPointerCapture?.(pid); e.preventDefault(); });
    pull.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; moved = Math.max(moved, Math.abs(e.clientY - startY));
      setPower(startP + (e.clientY - startY) / 220); });
    const release = (e) => { if (e.pointerId !== pid) return; pid = null;
      if (moved > 16) { $k('kov-pool-hint')?.classList.add('gone'); shoot(P.aim, P.power); } };
    pull.addEventListener('pointerup', release); pull.addEventListener('pointercancel', () => { pid = null; });
  }
  // ---- per-game menus ----
  const segVal = (id) => panel.querySelector('#' + id + ' button.on')?.dataset.v;
  for (const segEl of panel.querySelectorAll('.kov-seg')) for (const b of segEl.children)
    b.onclick = () => { for (const o of segEl.children) o.classList.toggle('on', o === b); };
  for (const b of panel.querySelectorAll('[data-back]')) b.onclick = () => show('menu');
  for (const b of panel.querySelectorAll('[data-close]')) b.onclick = closePanel;
  for (const b of panel.querySelectorAll('[data-gmenu]')) b.onclick = () => { started[b.dataset.gmenu] = false; $k('kov-' + b.dataset.gmenu + '-menu').hidden = false; };
  $k('kov-pool-start').onclick = () => {
    const mode = segVal('kov-pool-modeseg') || 'ai';
    $k('kov-pool-diff').value = segVal('kov-pool-diffseg') || 'med';
    started.pool = true; $k('kov-pool-menu').hidden = true;
    if (mode === 'online') invitePool(); else newPool(mode);
  };
  $k('kov-derby-start').onclick = () => {
    D.mode = segVal('kov-derby-modeseg') || 'solo';
    D.opponents = +(segVal('kov-derby-oppseg') || 5);
    D.diff = segVal('kov-derby-diffseg') || 'med';
    resetBtns(); started.derby = true; $k('kov-derby-menu').hidden = true; newDerby(); drawDerby();
  };
  $k('kov-football-start').onclick = () => {
    F.mode = segVal('kov-football-modeseg') || 'solo';
    F.diff = segVal('kov-football-diffseg') || 'med';
    resetBtns(); started.football = true; $k('kov-football-menu').hidden = true; newFootball(); drawFootball();
  };
  // ---- car controls: drag = steer, RACE/BRAKE/BOOST buttons = speed ----
  const wireDrag = (stageId, game) => {
    const el = $k(stageId), vis = $k('kov-' + game + '-dragvis'), hint = $k('kov-' + game + '-hint');
    let pid = null, ox = 0, oy = 0;
    el.addEventListener('pointerdown', (e) => {
      if (pid !== null || !started[game]) return;
      pid = e.pointerId; ox = e.clientX; oy = e.clientY;
      drag.active = true; drag.steer = 0;
      const r = el.getBoundingClientRect();
      vis.style.display = 'block'; vis.style.left = (ox - r.left) + 'px'; vis.style.top = (oy - r.top) + 'px';
      vis.firstElementChild.style.transform = 'translate(-50%,-50%)';
      hint?.classList.add('gone');
      el.setPointerCapture?.(pid);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      const dx = e.clientX - ox;
      drag.steer = clamp(dx / 72, -1, 1);   // drag left/right = steer only
      vis.firstElementChild.style.transform =
        `translate(calc(-50% + ${clamp(dx, -34, 34)}px), -50%)`;
    });
    const end = (e) => { if (e.pointerId !== pid) return; pid = null; drag.active = false; drag.steer = 0; vis.style.display = 'none'; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  };
  wireDrag('kov-derby-cv', 'derby'); wireDrag('kov-foot-cv', 'football');
  // Pedal buttons: each tracks its own finger, so steer-drag + RACE work together.
  for (const b of panel.querySelectorAll('.kov-tbtn[data-btn]')) {
    const k = b.dataset.btn;
    const on = (e) => { e.preventDefault(); e.stopPropagation(); btns[k] = true; b.classList.add('on');
      b.setPointerCapture?.(e.pointerId); b.closest('.kov-stage')?.querySelector('.kov-hint')?.classList.add('gone'); };
    const off = (e) => { e.preventDefault(); btns[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
    b.addEventListener('lostpointercapture', () => { btns[k] = false; b.classList.remove('on'); });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  const fine = (d) => { P.aim += d; drawPool(); };
  $k('kov-aim-l').onclick = () => fine(-.0022);
  $k('kov-aim-r').onclick = () => fine(.0022);
  $k('kov-code-out').onclick = async () => {
    const code = exportCode(); $k('kov-code').value = code;
    try { await navigator.clipboard.writeText(code); P.msg = 'State code copy ho gaya.'; } catch { P.msg = 'State code neeche hai, copy kar lo.'; }
    poolStatus();
  };
  $k('kov-code-in').onclick = () => importCode($k('kov-code').value);

  const cv = $k('kov-pool-cv');
  const pos = (e) => pool3d?.toTable(e) || [PW / 2, PH / 2];
  let holdAt = 0, holding = false, dragId = null, lastDragX = 0, dragged = 0;
  cv.addEventListener('pointermove', (e) => {
    if (P.moving || P.ballInHand || !myTurn()) return;
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      if (e.pointerId !== dragId) return;
      dragged += Math.abs(e.clientX - lastDragX); lastDragX = e.clientX;
      // 8 Ball Pool style: aim line points where your finger drags on the table.
      const [mx, my] = pos(e), c = cue();
      if (dist(mx, my, c.x, c.y) > 20) { P.aim = Math.atan2(my - c.y, mx - c.x); drawPool(); }
      return;
    }
    const [mx, my] = pos(e), c = cue();
    if (dist(mx, my, c.x, c.y) > 14) { P.aim = Math.atan2(my - c.y, mx - c.x); drawPool(); }
  });
  cv.addEventListener('pointerdown', (e) => {
    const [mx, my] = pos(e);
    if (P.ballInHand && myTurn() && P.winner < 0) {
      const x = clamp(mx, RAIL + BR, PW - RAIL - BR), y = clamp(my, RAIL + BR, PH - RAIL - BR);
      if (P.balls.every((b) => b.n === 0 || !b.alive || dist(b.x, b.y, x, y) > BR * 2 + 2)) {
        cue().x = x; cue().y = y; P.ballInHand = false; P.msg = 'Cue rakh diya. Ab aim karo.';
        poolStatus(); drawPool();
      } else { P.msg = 'Wahan ball hai, khali jagah chuno.'; poolStatus(); }
      return;
    }
    if (P.moving || !myTurn() || P.winner >= 0) return;
    { const c = cue();
      if (dist(mx, my, c.x, c.y) > 20) P.aim = Math.atan2(my - c.y, mx - c.x); }
    holding = true; holdAt = performance.now(); dragId = e.pointerId; lastDragX = e.clientX; dragged = 0;
    cv.setPointerCapture?.(e.pointerId);
  });
  cv.addEventListener('pointerup', (e) => {
    if (!holding) return; holding = false; dragId = null;
    const held = (performance.now() - holdAt) / 1000;
    if (dragged > 14) { drawPool(); return; } // a drag only aims, never shoots by accident
    if (e.pointerType !== 'mouse') { drawPool(); return; } // touch shoots via SHOOT button / slider
    if (held < .18) { drawPool(); return; } // a tap only aims
    setPower(clamp(.18 + held * .75, .18, 1));
    shoot(P.aim, P.power);
  });
  cv.addEventListener('pointercancel', () => { holding = false; dragId = null; });

  $k('kov-derby-new').onclick = () => { newDerby(); drawDerby(); };
  $k('kov-foot-new').onclick = () => { newFootball(); drawFootball(); };
  addEventListener('touchstart', () => document.body.classList.add('kov-touchdev'), { once: true, passive: true });

  // Keep the 3D game from driving/shooting while the panel is open.
  addEventListener('keydown', (e) => {
    if (root.hidden) return;
    e.stopPropagation();
    if (e.code === 'Escape') { closePanel(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    keys.add(e.code);
    if (view === 'pool' && e.code === 'Space' && !e.repeat) shoot(P.aim, P.power);
    if (view === 'pool' && e.code === 'ArrowLeft') fine(-.0022);
    if (view === 'pool' && e.code === 'ArrowRight') fine(.0022);
  }, true);
  addEventListener('keyup', (e) => { if (!root.hidden) e.stopPropagation(); keys.delete(e.code); }, true);
  addEventListener('blur', () => keys.clear());

  if (bc) bc.onmessage = (e) => { if (e.data?.from !== TAB) handlePool(e.data.from, e.data.arr); };
  // Chain onto the game's net event handler once window.game exists (main.js sets it at boot).
  let tries = 0;
  const hookNet = () => {
    const net = window.game?.net;
    if (net?.on && !net.on.__kov) {
      const orig = net.on.event;
      net.on.event = (p, type, a) => { if (type === 'pool') handlePool(p.id, a); else orig?.(p, type, a); };
      net.on.__kov = true;
      return;
    }
    if (++tries < 120) setTimeout(hookNet, 500);
  };
  hookNet();

  let last = performance.now();
  const loop = (now) => {
    requestAnimationFrame(loop);
    const dt = clamp((now - last) / 1000, 0, .05); last = now;
    if (root.hidden) return;
    if (view === 'pool') {
      if (!started.pool) { drawPool(); return; }
      stepPool(dt);
      if (P.aiAt && now >= P.aiAt) { P.aiAt = 0; aiShot(); }
      drawPool();
    } else if (view === 'derby') { if (!started.derby) drawDerby(); else { stepDerby(dt); if (D.over) drawDerby(); } }
    else if (view === 'football') { if (!started.football) drawFootball(); else { stepFootball(dt); if (F.over) drawFootball(); } }
  };
  requestAnimationFrame(loop);
}

export function initMinigames() {
  if (built) return; built = true;
  const start = () => {
    build();
    window.KOV_POOL = { open: () => openPanel('pool'), newGame: newPool, invite: invitePool, shoot,
      state: () => P, exportCode, importCode };
    window.KOV_MINIGAMES = { open: openPanel, close: closePanel, show, stages: () => ({ pool3d, derby3d, foot3d }), state: () => ({ P, D, F }) };
  };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
}
export default initMinigames;
