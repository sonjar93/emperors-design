'use strict';
/* すべての音は Web Audio API でリアルタイム合成（オリジナル楽曲・効果音） */
const Sound = (() => {
  let ctx = null, master = null, drone = null;
  let muted = localStorage.getItem('ed_muted') === '1';
  const VOL = 0.55;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : VOL;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function brass(m, t, dur, vol = 0.1) {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.5;
    f.frequency.setValueAtTime(250, t);
    f.frequency.linearRampToValueAtTime(2400, t + 0.07);
    f.frequency.exponentialRampToValueAtTime(900, t + Math.max(0.1, dur));
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.05);
    g.gain.setValueAtTime(vol, t + dur * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.18);
    [-7, 0, 6].forEach(d => {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.value = mtof(m); o.detune.value = d;
      o.connect(f); o.start(t); o.stop(t + dur + 0.25);
    });
    f.connect(g); g.connect(master);
  }
  function pad(m, t, dur, vol = 0.05, type = 'triangle') {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(1.2, dur / 3));
    g.gain.setValueAtTime(vol, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    [-5, 5].forEach(d => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(m); o.detune.value = d;
      o.connect(f); o.start(t); o.stop(t + dur + 0.05);
    });
    f.connect(g); g.connect(master);
  }
  function noise(t, dur, vol, freq = 1000, type = 'lowpass') {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  function timp(t, m = 38, vol = 0.5) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(mtof(m) * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.5);
    noise(t, 0.18, vol * 0.35, 500);
  }

  /* 皇帝到着のファンファーレ（オリジナル曲・ニ短調） */
  function fanfare() {
    if (!ensure()) return;
    const t0 = ctx.currentTime + 0.05, b = 0.42;
    const mel = [[62,1],[69,.5],[69,.5],[70,1.5],[69,.5],[67,1],[65,.5],[67,.5],[69,2],
                 [74,1],[72,.5],[70,.5],[69,1],[67,1],[69,1],[74,2]];
    let t = t0;
    mel.forEach(([m, d]) => { brass(m, t, d * b * 0.92, 0.085); brass(m - 12, t, d * b * 0.92, 0.04); t += d * b; });
    const ch = [[[50,53,57],4],[[46,50,53],4],[[43,46,50],4],[[45,49,52],2],[[50,53,57],2]];
    t = t0;
    ch.forEach(([ns, d]) => {
      ns.forEach(n => brass(n, t, d * b * 0.98, 0.035));
      timp(t, ns[0] - 12, 0.45); timp(t + 2 * b, ns[0] - 12, 0.25);
      t += d * b;
    });
    for (let i = 0; i < 6; i++) timp(t - 0.9 + i * 0.12, 38, 0.15 + i * 0.04);
    [38, 50, 57, 62, 65, 69].forEach(n => brass(n, t + 0.05, 2.6, 0.05));
    timp(t + 0.05, 38, 0.8);
  }
  function thud() { if (!ensure()) return; const t = ctx.currentTime; timp(t, 31, 0.8); noise(t, 0.6, 0.25, 300); }
  function stomp() {
    if (!ensure()) return; const t = ctx.currentTime;
    for (let i = 0; i < 2; i++) noise(t + i * 0.09, 0.08, 0.35, 900, 'bandpass');
  }
  function doom() {
    if (!ensure()) return; const t = ctx.currentTime;
    [26, 33, 38].forEach(m => pad(m, t, 6, 0.08, 'sawtooth'));
    brass(50, t + 1.0, 1.2, 0.07); brass(51, t + 1.0, 1.2, 0.05);
    timp(t, 26, 0.9);
  }
  function stab() {
    if (!ensure()) return; const t = ctx.currentTime;
    brass(62, t, 0.35, 0.06); brass(63, t, 0.35, 0.05); brass(50, t, 0.4, 0.05);
    noise(t, 0.4, 0.18, 2500, 'highpass');
  }
  function zap() {
    if (!ensure()) return; const t = ctx.currentTime;
    for (let i = 0; i < 9; i++) noise(t + i * 0.05 + Math.random() * 0.03, 0.06, 0.25, 3000 + Math.random() * 3000, 'bandpass');
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(90, t);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.6);
  }
  function laser() {
    if (!ensure()) return; const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(60, t); o.frequency.exponentialRampToValueAtTime(900, t + 2.0);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 2.3);
  }
  function boom() {
    if (!ensure()) return; const t = ctx.currentTime;
    noise(t, 3.0, 0.9, 200); noise(t, 1.2, 0.4, 1200); timp(t, 24, 1.0);
  }
  function applause(dur = 4) {
    if (!ensure()) return; const t = ctx.currentTime;
    for (let i = 0; i < dur * 70; i++) {
      const tt = t + Math.random() * dur;
      const env = Math.sin(Math.PI * (tt - t) / dur);
      noise(tt, 0.03, 0.12 * env + 0.01, 1500 + Math.random() * 2500, 'bandpass');
    }
  }
  function click() { if (!ensure()) return; const t = ctx.currentTime; noise(t, 0.04, 0.15, 3000, 'bandpass'); }
  function chime() {
    if (!ensure()) return; const t = ctx.currentTime;
    pad(74, t, 0.6, 0.05, 'sine'); pad(69, t + 0.15, 0.9, 0.05, 'sine');
  }
  function swell() {
    if (!ensure()) return; const t = ctx.currentTime;
    [38, 45, 50, 53].forEach(m => pad(m, t, 5, 0.05, 'sawtooth'));
  }
  function setDrone(on) {
    if (!ensure()) return;
    if (on && !drone) {
      const g = ctx.createGain(); g.gain.value = 0;
      g.gain.linearRampToValueAtTime(0.03, ctx.currentTime + 3);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
      const oscs = [26, 33, 38].map((m, i) => {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = i * 4;
        o.connect(f); o.start(); return o;
      });
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lg = ctx.createGain(); lg.gain.value = 90; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      f.connect(g); g.connect(master);
      drone = { g, oscs, lfo };
    } else if (!on && drone) {
      const d = drone; drone = null;
      d.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
      setTimeout(() => { d.oscs.forEach(o => o.stop()); d.lfo.stop(); }, 1200);
    }
  }
  function setMuted(v) {
    muted = v; localStorage.setItem('ed_muted', v ? '1' : '0');
    if (master) master.gain.value = v ? 0 : VOL;
  }
  return { ensure, fanfare, thud, stomp, doom, stab, zap, laser, boom, applause, click, chime, swell, setDrone, setMuted, get muted() { return muted; } };
})();
