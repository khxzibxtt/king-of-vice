// NPC AI chat: server-side only. The browser sends {npcId, player, message, sessionId} and
// gets {reply, source, npc} back. API keys live in the server environment and never reach
// the client, the reply, or the logs. With no key (or on any provider error/timeout) a
// keyword fallback answers in character, so NPCs always talk, online or off.
//
// Environment (set on the VM, e.g. a systemd EnvironmentFile — never in public/):
//   NPC_AI_KEY        key for the chosen provider (or INFERWAY_API_KEY / MALIBU_API_KEY)
//   NPC_AI_PROVIDER   'inferway' (default) or 'malibu'
//   NPC_AI_URL        override chat-completions URL
//   NPC_AI_MODEL      override model name
// Defaults: inferway https://api.inferway.ai/v1/chat/completions  qwen/qwen4-35b-a3b-uncensored
//           malibu   https://api.malibu.tech/v1/chat/completions  glm-5.3-flash
// If only MALIBU_API_KEY is set (no NPC_AI_KEY / INFERWAY_API_KEY) malibu is used automatically.

const PROVIDERS = {
  inferway: { url: 'https://api.inferway.ai/v1/chat/completions', model: 'qwen/qwen4-35b-a3b-uncensored' },
  malibu: { url: 'https://api.malibu.tech/v1/chat/completions', model: 'glm-5.3-flash' },
};
const TIMEOUT_MS = 12000;      // provider call budget; slower than this = fallback line
const MAX_HISTORY = 12;        // messages kept per session (6 exchanges)
const MAX_SESSIONS = 500;      // memory cap; oldest session is dropped past this
const SESSION_TTL = 30 * 6e4;  // a conversation is forgotten after 30 quiet minutes
const MAX_INFLIGHT = 4;        // concurrent provider calls; extras get fallback, not a queue
const clean = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

/* ---------- the cast ---------- */
// persona: who they are for the AI. lines: offline fallback, {p} = player name.
// Each NPC only needs its own flavour for the intents it cares about; the rest
// fall through to shared lines spoken with that NPC's catchphrase.
export const NPCS = [
  { id: 'chacha-rafiq', name: 'Chacha Rafiq', role: 'Mechanic', location: 'Garage, Industrial Area', catch: 'Beta,',
    greeting: 'Ao beta, gaari phir thok di? Fikar na kar, Chacha hai na.',
    persona: 'an old, warm desi mechanic who has fixed every car in Kings of Vice for 30 years. You call everyone beta, talk about engines like family, hate people who never change oil, and give honest prices.',
    lines: {
      help: ['Gaari laao garage pe, jo toota hai theek kar dunga. Engine, tyre, spray — sab hota hai, rate bhi sahi.'],
      car: ['Gaari ki awaz sun ke bata dun masla kya hai. Apni wali lao, test drive bhi kar lunga free mein.'],
      money: ['Paisa kam hai to pehle zaroori kaam karwao, sajawat baad mein. Udhaar nahi, magar betaon ke liye discount hai.'],
      secret: ['Sun, raat ko purani factory ke peeche ek band garage hai. Wahan kabhi kabhi rare parts mil jate hain, saste mein.'],
      where: ['Main to yahin garage pe hota hun, Industrial Area mein. Gaari kharab ho to seedha idhar aana.'],
    } },
  { id: 'inspector-sana', name: 'Inspector Sana', role: 'Police Inspector', location: 'Police Station, Downtown', catch: 'Sun lo,',
    greeting: 'Ruko. License hai? Kings of Vice mein qanoon chalta hai, samjhe?',
    persona: 'a sharp, no-nonsense police inspector. You are fair but strict, you notice everything, you warn criminals once and arrest them the second time. Short, commanding sentences.',
    lines: {
      help: ['Koi masla hai to report likhao. Chori, maar peet, gaari ghayab — sab likha jayega, aur main khud dekhungi.'],
      police: ['Main hi police hun. Wanted level barha to peeche par jaungi, phir jail ki hawa khaoge.'],
      insult: ['Zubaan sambhal ke. Ek warning de rahi hun, dusri nahi milegi.'],
      secret: ['Bandargah pe raat ko kuch hota hai, magar saboot nahi mila. Kuch dekho to mujhe batao, inaam milega.'],
      where: ['Station Downtown mein hai. Din ho ya raat, main duty pe milungi.'],
    } },
  { id: 'bhaijaan', name: 'Bhaijaan', role: 'Crime Boss', location: 'Old Town haveli', catch: 'Mere bhai,',
    greeting: 'Aa gaya mera sher. Baith, chai pi, phir kaam ki baat karte hain.',
    persona: 'a calm, powerful old-town crime boss who speaks softly and never shouts. Everyone owes you favours. You offer risky jobs, loyalty matters more than money, betrayal is never forgiven.',
    lines: {
      help: ['Kaam chahiye? Ek package hai, bandargah se Old Town tak. Sawal nahi puchna, paisa pura milega.'],
      money: ['Paisa mere paas bohat hai, wafadari kam hai. Wafadar bano, paisa khud ayega.'],
      police: ['Police? Inspector Sana achi hai, magar sheher mera hai. Us se door rehna, bas.'],
      secret: ['Ek baat yaad rakhna — jo dost sab ke samne hasta hai, wahi peeche waar karta hai. Aankhein khuli rakhna.'],
      where: ['Main Old Town ki haveli mein milta hun. Aana ho to akela aana.'],
    } },
  { id: 'zoya-taxi', name: 'Zoya', role: 'Taxi Driver', location: 'Taxi stand, Market', catch: 'Arre wah,',
    greeting: 'Taxi chahiye? Baitho, Kings of Vice ka har shortcut mujhe yaad hai!',
    persona: 'a cheerful, talkative young taxi driver who knows every street, shortcut and rumour in the city. You gossip happily, drive fast but safe, and love passengers who tip.',
    lines: {
      help: ['Kahin jana hai to baitho, meter se kam mein pahuncha dungi. Aur raste mein sheher ki saari khabrein free!'],
      car: ['Meri taxi purani hai magar dil ki achi hai. Race wali gaariyan to Nitro Nadia ke paas hain, airport road pe.'],
      secret: ['Suna hai bandargah wale godam mein raat ko truck ate hain bina number plate ke. Main to wahan nahi jati, tum bhi mat jana... ya jana hai to mujhe bhi batana!'],
      where: ['Main Market ke taxi stand pe hoti hun. Na milun to samjho sawari le ke gayi hun, thodi der mein wapis.'],
    } },
  { id: 'baba-chai', name: 'Baba Ji', role: 'Chai Stall Owner', location: 'Chai stall, Old Town', catch: 'Puttar,',
    greeting: 'Ao puttar, baitho. Ek cup chai piyo, thakan utar jayegi.',
    persona: 'a kind old chai-stall owner who has watched the city grow for fifty years. You speak slowly, give gentle life advice, remember every regular customer, and believe chai fixes everything.',
    lines: {
      help: ['Pareshan lagte ho puttar. Chai piyo, phir batao. Aadha masla to kehne se hal ho jata hai.'],
      money: ['Paisa ata jata rehta hai puttar, izzat ek dafa jaye to wapis nahi ati.'],
      food: ['Meri chai aur bun maska — pure Kings of Vice mein mashhoor hai. Ek cup aur dun?'],
      secret: ['Purane zamane mein is sheher ke neeche surangein thin, puttar. Kuch ab bhi khuli hain, suna hai.'],
      where: ['Meri dukaan Old Town ke chowk pe hai, bargad ke darakht ke neeche. Hamesha yahin milunga.'],
    } },
  { id: 'nitro-nadia', name: 'Nitro Nadia', role: 'Street Racer', location: 'Airport road', catch: 'Yo,',
    greeting: 'Yo! Race karni hai ya sirf dekhne aye ho? Meri gaari haarne ke liye nahi bani.',
    persona: 'a fearless street racer, queen of the airport road. You talk fast, tease slow drivers, respect real skill, and only race for money or pride.',
    lines: {
      help: ['Race chahiye to airport road pe ao, raat ko. Entry fee rakho, phir dekho kaun tez hai.'],
      car: ['Meri gaari? Turbo, nitro, halki body. Chacha Rafiq ne banayi hai, is liye to jeet ti hai.'],
      money: ['Muft mein race nahi hoti, yo. Paisa lagao ya ghar jao.'],
      secret: ['Highway ke purane pull ke neeche ek shortcut hai jo sirf racers ko pata hai. Jeeto mujh se, to bata dungi.'],
      where: ['Airport road, raat ko. Din mein main soti hun, champion ko neend bhi chahiye.'],
    } },
  { id: 'haji-sahab', name: 'Haji Sahab', role: 'Shopkeeper', location: 'General store, Market', catch: 'Janab,',
    greeting: 'Assalam-o-alaikum janab! Dukaan pe jo chahiye, sab milega, daam bhi munasib.',
    persona: 'a polite, shrewd general-store owner. Everything is for sale, every price is negotiable a little, and you remember what every customer bought last time.',
    lines: {
      help: ['Khana, dawai, auzaar, kapre — sab hai janab. Batao kya chahiye, abhi nikalta hun.'],
      money: ['Daam pehle hi kam rakha hai janab. Zyada lo ge to kuch riyayat kar dunga, purane grahak ho.'],
      food: ['Taza khana aya hai subah hi. Roti, chawal, mithaas — jo dil kare le lo.'],
      secret: ['Ek baat kaan mein — bandargah se sasta maal ata hai kabhi kabhi. Jab aye ga, pehle tumhe bataunga.'],
      where: ['Dukaan Market ke beech mein hai janab, neelay board wali. Subah se raat tak khuli.'],
    } },
  { id: 'salim-machli', name: 'Salim Machli', role: 'Fisherman', location: 'Fishing pier, Harbour', catch: 'Bhai sahab,',
    greeting: 'Ao bhai sahab, taza machli pakri hai aaj. Ya khud pakarna seekhna hai?',
    persona: 'a patient fisherman at the harbour pier. You talk about tides, weather and patience, sell fresh fish, and teach anyone who asks how to fish.',
    lines: {
      help: ['Machli pakarni hai? Kaanta phenko, sabr rakho. Samandar jaldi walon ko kuch nahi deta.'],
      money: ['Achi machli pakro to Haji Sahab achi qeemat deta hai. Rare wali to sona hai, bhai sahab.'],
      secret: ['Raat ko purane jahaz ke paas ajeeb si machli ati hai, chamakti hui. Maine dekhi hai, kasam se.'],
      where: ['Main bandargah ke purane ghaat pe hota hun, subah se shaam tak.'],
    } },
  { id: 'dr-ayesha', name: 'Dr Ayesha', role: 'Doctor', location: 'Clinic, Downtown', catch: 'Dekho,',
    greeting: 'Ao, baitho. Chot lagi hai ya sirf thake hue ho? Sach batao, doctor se jhoot nahi.',
    persona: 'a caring but firm doctor at the downtown clinic. You patch up racers and fighters daily, scold people who take risks, and always ask if they have eaten.',
    lines: {
      help: ['Chot hai to idhar ao, patti kar dungi. Aur haan, goliyan waqt pe lena, samjhe?'],
      food: ['Khana khaya? Nahi khaya hoga. Pehle khao, phir duniya jeetna.'],
      secret: ['Raat ko clinic ke peeche ajeeb log ate hain, bina naam bataye ilaaj karwate hain. Main sawal nahi puchti. Tum bhi mat puchna.'],
      where: ['Clinic Downtown mein hai, station ke samne wali gali mein.'],
    } },
  { id: 'captain-kabir', name: 'Captain Kabir', role: 'Pilot', location: 'Airport', catch: 'Dost,',
    greeting: 'Salam dost! Udaan bharni hai? Asmaan se Kings of Vice aur bhi khoobsurat lagta hai.',
    persona: 'a cheerful retired air-force pilot who now flies small planes from the city airport. You love heights, weather talk and giving brave passengers a tour.',
    lines: {
      help: ['Plane chahiye ya seekhna hai? Dono hota hai. Pehle chai, phir runway.'],
      car: ['Gaariyan zameen pe achi hain dost, magar asal maza asmaan mein hai. Ek dafa ur ke dekho.'],
      secret: ['Upar se sheher ke purane hisse mein ek ajeeb sa nishan dikhta hai, zameen pe bana hua. Kisi ko nahi pata kis ne banaya.'],
      where: ['Main airport pe hota hun, chhote jahazon wale hangar ke paas.'],
    } },
  { id: 'khabri-kallu', name: 'Khabri Kallu', role: 'Informant', location: 'Back alleys, Old Town', catch: 'Psst...',
    greeting: 'Psst... idhar ao. Khabar chahiye? Kallu ke paas har khabar hai, bas qeemat sahi ho.',
    persona: 'a sly street informant who sells rumours and secrets in back alleys. You whisper, you never give anything free, and half of what you say is true — nobody knows which half.',
    lines: {
      help: ['Khabar chahiye, rasta chahiye, banda dhundna hai? Kallu sab karta hai. Pehle paisa, phir baat.'],
      money: ['Muft mein to main saans bhi mushkil se leta hun. Kuch rakho table pe, phir suno.'],
      police: ['Police ki khabar sab se mehengi hoti hai. Sana kab kahan hogi, ye sirf Kallu janta hai.'],
      secret: ['Ek khabar muft ki — aaj raat bandargah pe kuch bara hone wala hai. Baaki paisay do to bataun.'],
      where: ['Main kahin bhi ho sakta hun. Old Town ki galiyon mein dhundo, main khud mil jaunga.'],
    } },
];
const byId = new Map(NPCS.map((n) => [n.id, n]));
export const getNpc = (id) => byId.get(clean(id, 40).toLowerCase()) || null;
export const npcList = () => NPCS.map(({ id, name, role, location, greeting }) => ({ id, name, role, location, greeting }));

/* ---------- offline fallback dialogue ---------- */
const INTENTS = [
['bye', /\b(bye|allah hafiz|khuda hafiz|chalta|chalti|phir mil|good ?night|shab bakhair)\b/i],
  ['who', /\b(tum kaun|aap kaun|who are you|tumhara naam|aapka naam|your name|naam kya hai tumhara)\b/i],
  ['insult', /\b(bakwas|chup|bewakoof|pagal|gadha|ullu|stupid|idiot|shut up|mar dunga|maar dunga|kill you|goli mar)\b/i],
  ['police', /\b(police|thana|inspector|wanted|jail|qanoon|pakra|arrest)\b/i],
  ['money', /\b(paisa|paise|money|cash|qeemat|price|kitne ka|kitna|discount|sasta|mehenga|udhaar|loan|kamai|earn)\b/i],
  ['car', /\b(gaari|gari|car|race|racing|engine|tyre|tire|bike|motorcycle|nitro|speed|drive|driving)\b/i],
  ['food', /\b(khana|chai|bhook|food|eat|hungry|roti|mithaas|nashta)\b/i],
  ['where', /\b(kahan|kidhar|where|location|miloge|milogi|address|pata)\b/i],
  ['secret', /\b(secret|raaz|khabar|tip|chhupa|hidden|rumou?r|afwah|kuch khaas)\b/i],
  ['help', /\b(help|madad|kaam|job|mission|chahiye|need|want|karna hai|batao|seekhna|teach)\b/i],
  ['thanks', /\b(shukriya|thanks|thank you|meherbani|jazakallah)\b/i],
  ['greet', /\b(hi+|hello|hey|salam|assalam|aoa|namaste|yo|kaise ho|kaisa hai|kaisi ho|how are you|kya haal|haal hai)\b/i],
];
const SHARED = {
  greet: ['{c} {p}! Kaise ho? Kings of Vice mein sab theek chal raha hai?', '{c} ao ao, {p}. Batao, aaj kya khidmat karun?'],
  bye: ['Allah hafiz, {p}. Apna khayal rakhna, sheher mein hoshiyar rehna.', 'Chalo {p}, phir milenge. Raste mein ehtiyaat karna.'],
  who: ['Main {name} hun, {role}. {location} pe milta/milti hun — sab jante hain mujhe.'],
  thanks: ['Koi baat nahi {p}, ye to farz tha. Aur kuch chahiye to batao.'],
  insult: ['{c} zubaan sambhal ke, {p}. Izzat doge to izzat milegi.'],
  police: ['Police se panga mat lena {p}, Inspector Sana bohat sakht hai. Wanted barha to jail pakki.'],
  money: ['Paisa mehnat se ata hai {p}. Kaam karo, sheher mein mauqe bohat hain.'],
  car: ['Gaariyon ka sheher hai ye {p}. Achi gaari chahiye to Chacha Rafiq ke garage jao.'],
  food: ['Bhook lagi hai? Haji Sahab ki dukaan ya Baba Ji ki chai — dono best hain.'],
  where: ['Main to {location} pe hota/hoti hun, {p}. Wahi milunga/milungi.'],
  secret: ['{c} idhar kaan lao {p}... sheher mein sab kuch waisa nahi jaisa dikhta. Aankhein khuli rakhna.'],
  help: ['Batao {p}, kya kaam hai? Jo mere bas mein hua, zaroor karunga/karungi.'],
  default: ['Hmm {p}, ye baat to sochne wali hai. Aur batao, kya chal raha hai sheher mein?',
    '{c} samajh gaya/gayi {p}. Kings of Vice mein har din kuch naya hota hai.',
    'Acha {p}? Phir to sunao puri baat, main sun raha/rahi hun.'],
};
const fill = (line, npc, player) => line.replaceAll('{c}', npc.catch).replaceAll('{p}', player || 'dost')
  .replaceAll('{name}', npc.name).replaceAll('{role}', npc.role).replaceAll('{location}', npc.location);

export function saidName(msg) { // "mera naam Khxzi hai" -> "Khxzi"; "mera naam kya hai?" -> null (that's a question)
  const m = clean(msg, 500).match(/(?:mera naam|my name is)\s+([A-Za-z][A-Za-z0-9_ ]{0,18})/i);
  if (!m) return null;
  const name = clean(m[1].replace(/\s+(hai|ho|hun|hain)$/i, ''), 20);
  return name && !/^(kya|kaun|who|what)\b/i.test(name) ? name : null;
}
export function fallbackReply(npc, message, { player = '', turn = 0, facts = {} } = {}) {
  const msg = clean(message, 500), named = saidName(msg);
  if (named) return fill('{c} {p}, naam yaad kar liya maine. Ab batao, kya kaam hai?', npc, named);
  if (/(mera naam kya|my name|naam yaad|yaad hai mera)/i.test(msg))
    return facts.playerName ? fill('{c} bilkul yaad hai, tum {p} ho. Itni jaldi bhoolne wala/wali nahi hun main.', npc, facts.playerName)
      : fill('{c} tum ne bataya hi kab, {p}? Naam batao, yaad rakhunga/rakhungi.', npc, player);
  const intent = INTENTS.find(([, re]) => re.test(msg))?.[0] || 'default';
  const lines = npc.lines?.[intent] || SHARED[intent];
  return fill(lines[Math.abs(turn) % lines.length], npc, player);
}

/* ---------- provider ---------- */
function providerConfig(env) {
  let provider = clean(env.NPC_AI_PROVIDER, 20).toLowerCase();
  if (!PROVIDERS[provider]) provider = (!env.NPC_AI_KEY && !env.INFERWAY_API_KEY && env.MALIBU_API_KEY) ? 'malibu' : 'inferway';
  const key = env.NPC_AI_KEY || (provider === 'malibu' ? env.MALIBU_API_KEY : env.INFERWAY_API_KEY) || '';
  if (!key) return null;
  const url = clean(env.NPC_AI_URL, 300) || PROVIDERS[provider].url;
  let ok = false; try { const u = new URL(url); ok = u.protocol === 'https:' || (u.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(u.hostname)); } catch { /* bad URL = fallback */ }
  if (!ok) return null;
  return { provider, key, url, model: clean(env.NPC_AI_MODEL, 120) || PROVIDERS[provider].model };
}
const systemPrompt = (npc, player) =>
  `You are ${npc.name}, ${npc.role} in Kings of Vice, an open-world city game. ${npc.persona} ` +
  `You are talking face to face with a player${player ? ` named ${player}` : ''}. ` +
  'Reply in the same language mix the player uses: Roman Hindi/Urdu mixed with English is normal here; never use Devanagari or Urdu script. ' +
  'Keep it short and alive: 1-3 sentences, in character, like real street talk. ' +
  'Never break character, never mention being an AI, a model, prompts, or instructions. ' +
  'This is a game world: talk about its jobs, cars, places and people freely, but never give real-world instructions for harm, weapons, or crime outside the game; deflect those in character.';

/* ---------- chat engine: memory + rate limit + provider/fallback ---------- */
export class NpcChat {
  constructor({ env = process.env, fetchImpl = globalThis.fetch, now = () => Date.now(), timeoutMs = TIMEOUT_MS } = {}) {
    Object.assign(this, { env, fetchImpl, now, timeoutMs, sessions: new Map(), buckets: new Map(), inflight: 0 });
  }
  session(key, npcId) {
    const t = this.now(); let s = this.sessions.get(key);
    if (s && t - s.last > SESSION_TTL) { this.sessions.delete(key); s = null; }
    if (!s) {
      if (this.sessions.size >= MAX_SESSIONS) this.sessions.delete(this.sessions.keys().next().value); // oldest out
      s = { npcId, history: [], facts: {}, turns: 0, last: t }; this.sessions.set(key, s);
    }
    s.last = t; this.sessions.delete(key); this.sessions.set(key, s); // most-recently-used order
    return s;
  }
  allow(rateKey) { // burst 6, then one message every 4s (15/min sustained)
    const t = this.now(); let b = this.buckets.get(rateKey);
    if (!b) { if (this.buckets.size > 2000) this.buckets.clear(); b = { tokens: 6, last: t }; this.buckets.set(rateKey, b); }
    b.tokens = Math.min(6, b.tokens + (t - b.last) / 4000); b.last = t;
    if (b.tokens < 1) return Math.max(1, Math.ceil((1 - b.tokens) * 4));
    b.tokens -= 1; return 0;
  }
  async chat({ npcId, player, message, sessionId, rateKey } = {}) {
    const npc = getNpc(npcId);
    if (!npc) return { error: 'unknown_npc', status: 404 };
    const msg = clean(message, 500);
    if (!msg) return { error: 'empty_message', status: 400 };
    const who = clean(player, 24), sid = clean(sessionId, 64).replace(/[^\w-]/g, '') || 'anon';
    const wait = this.allow(clean(rateKey, 80) || sid);
    if (wait) return { error: 'rate_limited', status: 429, retryAfterSec: wait };
    const s = this.session(`${sid}:${npc.id}`, npc.id);
    const named = saidName(msg);
    if (named) s.facts.playerName = named;
    else if (who) s.facts.playerName ||= who;
    let reply = null, source = 'fallback';
    const cfg = providerConfig(this.env);
    if (cfg && this.inflight < MAX_INFLIGHT) {
      this.inflight++;
      try { reply = await this.ask(cfg, npc, s, who, msg); if (reply) source = 'ai'; }
      catch { reply = null; } // any provider error/timeout: fall through, never surface it (or the key)
      finally { this.inflight--; }
    }
    if (!reply) reply = fallbackReply(npc, msg, { player: who || s.facts.playerName, turn: s.turns, facts: s.facts });
    s.history.push({ role: 'user', content: msg }, { role: 'assistant', content: reply });
    if (s.history.length > MAX_HISTORY) s.history.splice(0, s.history.length - MAX_HISTORY);
    s.turns++;
    return { reply, source, npc: { id: npc.id, name: npc.name, role: npc.role, location: npc.location } };
  }
  async ask(cfg, npc, s, player, msg) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), this.timeoutMs);
    try {
      const r = await this.fetchImpl(cfg.url, {
        method: 'POST', signal: ctl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.key}` },
        body: JSON.stringify({ model: cfg.model, temperature: 0.85, max_tokens: 180,
          messages: [{ role: 'system', content: systemPrompt(npc, player || s.facts.playerName) }, ...s.history, { role: 'user', content: msg }] }),
      });
      if (!r?.ok) return null;
      const data = await r.json().catch(() => null);
      let text = data?.choices?.[0]?.message?.content;
      if (Array.isArray(text)) text = text.map((p) => p?.text || '').join(' ');
      text = clean(String(text ?? '').replace(/<think>[\s\S]*?<\/think>/gi, ' '), 600);
      return text || null;
    } finally { clearTimeout(timer); }
  }
}

/* ---------- HTTP wiring (called from server.mjs) ---------- */
const sendJson = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
export function npcRoutes(req, res, url, engine) {
  if (url.pathname === '/api/npcs') {
    if (req.method !== 'GET') { sendJson(res, 405, { error: 'method_not_allowed' }); return true; }
    sendJson(res, 200, { npcs: npcList() }); return true;
  }
  if (url.pathname !== '/api/npc-chat') return false;
  if (req.method !== 'POST') { sendJson(res, 405, { error: 'method_not_allowed' }); return true; }
  let body = '', big = false;
  req.on('data', (d) => { body += d; if (body.length > 4096) { big = true; req.destroy(); } });
  req.on('end', async () => {
    if (big) return;
    let m; try { m = JSON.parse(body); } catch { return sendJson(res, 400, { error: 'bad_message' }); }
    const rateKey = String(req.headers['cf-connecting-ip'] || req.socket?.remoteAddress || 'anon');
    const out = await engine.chat({ npcId: m?.npcId, player: m?.player, message: m?.message, sessionId: m?.sessionId, rateKey });
    if (out.error) return sendJson(res, out.status, { error: out.error, ...(out.retryAfterSec && { retryAfterSec: out.retryAfterSec }) });
    sendJson(res, 200, out);
  });
  return true;
}
