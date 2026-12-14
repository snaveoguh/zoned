// Sound, all synthesised: wind through the broken glass, the drones far off,
// drips, footsteps on grit, swallowing water. No files.
export class Sound {
  constructor() { this.ok = false; }
  start() {
    if (this.ok) return; this.ok = true;
    const a = this.a = new AudioContext();
    this.out = a.createGain(); this.out.gain.value = 0.9; this.out.connect(a.destination);
    const noise = a.createBuffer(1, a.sampleRate * 3, a.sampleRate);
    const d = noise.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5; }
    this.noise = noise;
    // wind
    const w = a.createBufferSource(); w.buffer = noise; w.loop = true;
    const wf = a.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 0.6;
    this.windG = a.createGain(); this.windG.gain.value = 0.25;
    w.connect(wf).connect(this.windG).connect(this.out); w.start();
    this.wf = wf;
    // drones: two detuned saws, very far, through a lowpass
    const dg = a.createGain(); dg.gain.value = 0.018;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    for (const f of [92, 93.3, 138.7]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); }
    lp.connect(dg).connect(this.out); this.droneG = dg;
  }
  burst(freq, q, dur, gain, type = 'bandpass') {
    if (!this.ok) return; const a = this.a;
    const s = a.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = a.createGain(); const t = a.currentTime;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
  }
  step(wet) { this.burst(wet ? 1400 : 2600, 0.9, wet ? 0.22 : 0.12, wet ? 0.5 : 0.35); this.burst(180, 0.7, 0.09, 0.4, 'lowpass'); }
  drip(dist) {
    if (!this.ok) return; const a = this.a, t = a.currentTime;
    const o = a.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(1500 + Math.random() * 500, t); o.frequency.exponentialRampToValueAtTime(600, t + 0.07);
    const g = a.createGain(); const v = 0.22 / (1 + dist * dist * 0.15);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.15);
  }
  gulp() { for (let i = 0; i < 4; i++) setTimeout(() => { this.burst(320, 3, 0.18, 0.5); this.burst(900, 4, 0.08, 0.2); }, 380 * i); }
  update(windiness) { if (!this.ok) return; const t = this.a.currentTime; this.windG.gain.setTargetAtTime(0.1 + windiness * 0.35, t, 0.5); this.wf.frequency.setTargetAtTime(300 + windiness * 400 + Math.sin(t * 0.3) * 80, t, 0.6); }
}
