// Proximity voice chat: only players who turned voice ON can hear each other,
// and only when they are near each other in the city. WebRTC peer to peer;
// the game server only passes the handshake between two voice-on players.
const $ = (id) => document.getElementById(id);
const HEAR = 45;      // metres: full volume close, silent past this
const DROP = 60;      // metres: hang up past this (hysteresis, no flapping)
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };

export class Voice {
  constructor(net, on) { // on: {say(text), pos(): [x,y,z], friends(): Map(id -> Friend with .at)}
    this.net = net; this.on = on;
    this.enabled = false; this.muted = false;
    this.stream = null; this.ctx = null; this.analyser = null;
    this.remote = new Set();   // ids who have voice on
    this.peers = new Map();    // id -> {pc, gain, el, making}
    this.btn = $('voicebtn'); this.muteBtn = $('mutebtn');
    this.btn.onclick = () => { this.enabled ? this.disable() : this.enable(); this.btn.blur(); };
    this.muteBtn.onclick = () => { this.setMuted(!this.muted); this.muteBtn.blur(); };
    addEventListener('keydown', (e) => {
      if (e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key.toLowerCase() === 'y') this.enabled ? this.setMuted(!this.muted) : this.enable();
    });
    this.timer = setInterval(() => this.tick(), 400);
    this.paint();
  }
  paint() {
    this.btn.setAttribute('aria-pressed', String(this.enabled));
    this.btn.classList.toggle('on', this.enabled && !this.muted);
    this.btn.classList.toggle('muted', this.enabled && this.muted);
    this.btn.title = this.enabled ? 'Voice chat on — tap to turn off (Y mutes)' : 'Voice chat off — tap to talk to nearby players';
    this.btn.querySelector('span').textContent = this.enabled ? (this.muted ? 'Muted' : 'Voice') : 'Voice off';
    this.muteBtn.hidden = !this.enabled;
    this.muteBtn.textContent = this.muted ? 'Unmute' : 'Mute';
    this.muteBtn.setAttribute('aria-pressed', String(this.muted));
  }
  async enable() {
    if (this.enabled) return;
    if (this.net.mode !== 'ws') return this.on.say('Voice needs the live connection. Wait a moment, then tap Voice again', 4000);
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) return this.on.say('Voice chat is not supported in this browser', 4000);
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    } catch { return this.on.say('Microphone permission denied — voice stays off', 4000); }
    this.ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    await this.ctx.resume().catch(() => {});
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser(); this.analyser.fftSize = 512;
    src.connect(this.analyser); // local level only, for the speaking glow
    this.enabled = true; this.muted = false;
    this.net.say({ t: 'voice', on: 1 });
    this.paint();
    this.on.say('Voice on — nearby players with voice on can hear you', 3500);
    this.tick();
  }
  disable() {
    if (!this.enabled) return;
    this.enabled = false; this.muted = false;
    this.net.say({ t: 'voice', on: 0 });
    for (const id of [...this.peers.keys()]) this.hangup(id);
    this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; this.analyser = null;
    this.paint();
    this.on.say('Voice off', 2000);
  }
  setMuted(m) {
    if (!this.enabled) return;
    this.muted = m;
    this.stream?.getAudioTracks().forEach((t) => { t.enabled = !m; });
    this.paint();
    this.on.say(m ? 'Mic muted — you can still hear nearby players' : 'Mic on', 2000);
  }
  // server told us who has voice on
  heard(m) {
    if (m.t === 'voices') { this.remote = new Set(m.ids || []); }
    else if (m.t === 'voice') { m.on ? this.remote.add(m.id) : this.remote.delete(m.id); if (!m.on) this.hangup(m.id); }
    this.tick();
  }
  left(id) { this.remote.delete(id); this.hangup(id); }
  distTo(f) { const [x, y, z] = this.on.pos(), a = f?.at; return a ? Math.hypot(a[0] - x, a[1] - y, a[2] - z) : 1e9; }
  tick() {
    // speaking glow on the button
    if (this.analyser && this.enabled && !this.muted) {
      const buf = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteTimeDomainData(buf);
      let peak = 0; for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
      this.btn.classList.toggle('talking', peak > 18);
    } else this.btn.classList.remove('talking');
    if (!this.enabled) return;
    const friends = this.on.friends();
    for (const [id, peer] of this.peers) {
      const f = friends.get(id), d = f ? this.distTo(f) : 1e9;
      if (!this.remote.has(id) || d > DROP) { this.hangup(id); continue; }
      const v = Math.max(0, 1 - d / HEAR);
      if (peer.gain) peer.gain.gain.setTargetAtTime(v * v, this.ctx.currentTime, .1);
      else if (peer.el) peer.el.volume = v * v;
    }
    for (const id of this.remote) {
      if (id === this.net.id || this.peers.has(id)) continue;
      const f = friends.get(id);
      if (!f || this.distTo(f) > HEAR) continue;
      if (this.net.id < id) this.call(id); // lower id offers, so no offer collision
    }
  }
  peer(id) {
    let p = this.peers.get(id);
    if (p) return p;
    const pc = new RTCPeerConnection(ICE);
    p = { pc, gain: null, el: null, making: false };
    this.peers.set(id, p);
    for (const track of this.stream.getTracks()) pc.addTrack(track, this.stream);
    pc.onicecandidate = (e) => { if (e.candidate) this.signal(id, { type: 'ice', c: e.candidate.toJSON() }); };
    pc.ontrack = (e) => {
      const stream = e.streams[0] || new MediaStream([e.track]);
      const el = document.createElement('audio');
      el.autoplay = true; el.playsInline = true; el.muted = true; el.srcObject = stream;
      el.play().catch(() => {});
      p.el = el;
      try {
        const src = this.ctx.createMediaStreamSource(stream);
        p.gain = this.ctx.createGain(); p.gain.gain.value = 0;
        src.connect(p.gain).connect(this.ctx.destination);
      } catch { el.muted = false; el.volume = 0; }
      this.tick();
    };
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) this.hangup(id); };
    return p;
  }
  signal(to, d) { this.net.say({ t: 'rtc', to, d }); }
  async call(id) {
    const p = this.peer(id);
    try {
      p.making = true;
      await p.pc.setLocalDescription(await p.pc.createOffer());
      this.signal(id, { type: 'offer', sdp: p.pc.localDescription.sdp });
    } catch { this.hangup(id); } finally { p.making = false; }
  }
  async rtc(from, d) {
    if (!this.enabled || !this.remote.has(from) || !d) return;
    const p = this.peer(from), pc = p.pc;
    try {
      if (d.type === 'offer') {
        if (pc.signalingState !== 'stable') return; // lower id is the offerer; ignore glare
        await pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        this.signal(from, { type: 'answer', sdp: pc.localDescription.sdp });
      } else if (d.type === 'answer') {
        if (pc.signalingState === 'have-local-offer') await pc.setRemoteDescription({ type: 'answer', sdp: d.sdp });
      } else if (d.type === 'ice' && d.c) {
        await pc.addIceCandidate(d.c).catch(() => {});
      }
    } catch { /* a failed handshake retries next tick if still near */ this.hangup(from); }
  }
  hangup(id) {
    const p = this.peers.get(id); if (!p) return;
    this.peers.delete(id);
    try { p.pc.close(); } catch {}
    if (p.el) { p.el.srcObject = null; p.el.remove(); }
  }
}
