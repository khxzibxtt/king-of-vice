// Writing to your friends. Press Enter, or tap the speech bubble.
const $ = (id) => document.getElementById(id);

export class Chat {
  constructor(on) { // on: {ready(), send(text): was it sent?, say(text), added(name, text, mine)}
    this.on = on; this.left = 5; this.at = 0;
    $('talkto').onclick = () => this.open($('write').hidden);
    $('write').onsubmit = (e) => { e.preventDefault(); this.send(); };
    $('stopchat').onclick = () => this.open(false);
    $('words').addEventListener('keydown', (e) => { if (e.key === 'Escape') this.open(false); });
    addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.closest?.('#phone,#online,#menu') || !on.ready()) return; e.preventDefault(); this.open(true); });
  }
  open(yes) { $('write').hidden = !yes; $('talkto').setAttribute('aria-expanded', yes); document.body.classList.toggle('chatting', yes); if (yes) { this.on.opened(); $('words').focus(); $('talk').scrollTop = 1e6; } else $('words').blur(); }
  send() {
    const text = $('words').value.trim(); if (!text) return this.open(false); if (this.post(text)) { $('words').value = ''; this.open(false); }
  }
  post(text) { // answers whether it went out
    const now = Date.now(); this.left = Math.min(5, this.left + (now - this.at) / 1100); this.at = now; // the server passes on one message a second
    if (this.left < 1) return void this.on.say('Slow down a little, then send it again'); if (!this.on.send(text)) return void this.on.say('Not connected yet. Try again in a moment'); this.left -= 1; this.add('You', text, true); return true;
  }
  add(name, text, mine) { this.on.added(name, text, mine); const p = document.createElement('p'), b = document.createElement('b'); b.textContent = name; if (mine) b.className = 'me'; p.append(b, ' ' + text); const box = $('talk'); box.append(p); while (box.children.length > 40) box.firstChild.remove(); box.scrollTop = 1e6; setTimeout(() => p.classList.add('old'), 12000); }
}
