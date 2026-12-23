'use strict';
/* すべての音は Web Audio API でリアルタイム合成（オリジナル楽曲・効果音） */
const Sound = (() => {
  let ctx = null, master = null;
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
  /* ====== BGM：オリジナル曲のシーケンサー ======
     各曲は 16分音符のステップで書かれた複数の声部からなる。すべて本作のための書き下ろし。 */
  function pluck(m, t, dur, vol = 0.06) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.15, dur));
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  function strings(m, t, dur, vol = 0.035) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.4, dur / 3)); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
    [-8, 0, 8].forEach(d => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + dur + 0.3); });
    f.connect(g); g.connect(bus);
  }
  function horn(m, t, dur, vol = 0.05) {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1300, t + 0.12);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.08); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.15);
    [-4, 4].forEach(d => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + dur + 0.2); });
    f.connect(g); g.connect(bus);
  }
  function choir(m, t, dur, vol = 0.03) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(1, dur / 2)); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 700; f1.Q.value = 3;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1150; f2.Q.value = 4;
    [-10, 0, 10].forEach(d => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; o.connect(f1); o.connect(f2); o.start(t); o.stop(t + dur + 0.5); });
    f1.connect(g); f2.connect(g); g.connect(bus);
  }
  function bass(m, t, dur, vol = 0.07) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
    o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.15);
  }
  function drum(kind, t, vol = 0.3) {
    if (kind === 'k') { const o = ctx.createOscillator(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.4); }
    else if (kind === 's') { nz(t, 0.16, vol * 0.5, 1800, 'bandpass'); }
    else if (kind === 't') { const o = ctx.createOscillator(); o.frequency.setValueAtTime(mtof(38) * 1.5, t); o.frequency.exponentialRampToValueAtTime(mtof(38), t + 0.1); const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 1.1); }
    else if (kind === 'h') { nz(t, 0.05, vol * 0.25, 7000, 'highpass'); }
  }
  function nz(t, dur, vol, freq, type) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur)); const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(bus); s.start(t);
  }
  // 記法："音名オクターブ:長さ(16分音符単位)" を空白区切り。"-" は休符。例 "D4:4 F4:2 -:2"
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function parse(str) {
    const out = []; let step = 0;
    for (const tok of str.trim().split(/\s+/)) {
      const [n, l] = tok.split(':'); const len = +(l || 1);
      if (n !== '-') { const chord = n.split('+').map(x => { const m = x.match(/^([A-G][#b]?)(-?\d)$/); return 12 * (+m[2] + 1) + NOTE[m[1]]; }); out.push({ step, len, notes: chord }); }
      step += len;
    }
    return { ev: out, steps: step };
  }
  function beat(str) { return str.replace(/\s/g, '').split('').map((c, i) => c === '.' ? null : { step: i, kind: c }).filter(Boolean); }
  const TRACKS = {
    republic: { name: '共和国の黄昏', bpm: 76, voices: [
      ['strings', 'D4+F#4+A4:16 B3+D4+G4:16 G3+B3+E4:16 A3+C#4+E4:16 D4+F#4+A4:16 B3+D4+F#4:16 G3+B3+D4:16 A3+C#4+E4:16', 0.025],
      ['pluck', 'A4:2 D5:2 F#5:2 A5:2 G5:4 F#5:4 E5:2 D5:2 B4:4 D5:8 E5:2 F#5:2 G5:4 A5:4 B5:4 A5:8 F#5:4 E5:4 D5:4 F#5:4 A5:8 G5:2 F#5:2 E5:4 D5:4 B4:4 G4:4 B4:4 D5:4 E5:4 C#5:4 A4:12', 0.05],
      ['bass', 'D2:16 G2:16 E2:16 A2:16 D2:16 B1:16 G2:16 A2:16', 0.05]] },
    intrigue: { name: '元老院の陰謀', bpm: 92, voices: [
      ['pluck', 'D3:2 A3:2 D4:2 A3:2 D3:2 A3:2 D4:2 A3:2 Bb2:2 F3:2 Bb3:2 F3:2 Bb2:2 F3:2 Bb3:2 F3:2 G2:2 D3:2 G3:2 D3:2 G2:2 D3:2 G3:2 D3:2 A2:2 E3:2 A3:2 C#4:2 A2:2 E3:2 A3:2 C#4:2', 0.045],
      ['strings', '-:16 F4:6 E4:2 D4:8 -:8 G4:4 F4:4 E4:6 D4:2 C#4:8', 0.03],
      ['choir', 'D4:32 G3:16 A3:16', 0.018],
      ['bass', 'D2:16 Bb1:16 G1:16 A1:16', 0.06]] },
    empire: { name: '帝国行進曲', bpm: 104, voices: [
      ['horn', 'G3:4 D4:4 Bb3:3 A3:1 G3:4 F3:2 G3:2 A3:2 Bb3:2 C4:8 D4:4 Eb4:2 D4:2 C4:4 Bb3:4 A3:3 Bb3:1 G3:12', 0.05],
      ['strings', 'G2+D3:16 Eb3+G3:16 D3+F#3:16 G2+D3:16', 0.03],
      ['bass', 'G1:4 G1:4 G1:4 G1:4 Eb1:4 Eb1:4 Eb1:4 Eb1:4 D1:4 D1:4 D1:4 D1:4 G1:4 G1:4 G1:4 G1:4', 0.07],
      ['drums', 't...s.s.t...s.s.t...s.s.t.s.s.s.'.repeat(2), 0.3]] },
    war: { name: 'クローン戦争', bpm: 132, voices: [
      ['strings', 'E3:1 E3:1 G3:1 E3:1 A3:1 E3:1 B3:1 E3:1 C4:1 E3:1 B3:1 E3:1 A3:1 E3:1 G3:1 E3:1 '.repeat(2) + 'C3:1 C3:1 E3:1 C3:1 G3:1 C3:1 A3:1 C3:1 B3:1 C3:1 A3:1 C3:1 G3:1 C3:1 E3:1 C3:1 D3:1 D3:1 F#3:1 D3:1 A3:1 D3:1 B3:1 D3:1 C4:1 D3:1 B3:1 D3:1 A3:1 D3:1 F#3:1 D3:1', 0.025],
      ['horn', 'E4:6 B3:2 E4:4 G4:4 F#4:6 D4:2 B3:8 G4:6 E4:2 C5:4 B4:4 A4:6 F#4:2 B4:8', 0.045],
      ['bass', 'E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 C2:2 C2:2 C2:2 C2:2 C2:2 C2:2 C2:2 C2:2 D2:2 D2:2 D2:2 D2:2 D2:2 D2:2 D2:2 D2:2', 0.06],
      ['drums', 'k.hsk.hsk.hsk.hs'.repeat(4), 0.25]] },
    darkside: { name: '暗黒面の聖歌', bpm: 60, voices: [
      ['choir', 'C4+Eb4+G4:16 Db4+F4+Ab4:16 C4+Eb4+G4:16 B3+D4+G4:16', 0.025],
      ['choir', 'C3:32 C3:16 G2:16', 0.03],
      ['pluck', '-:8 G5:2 Ab5:2 G5:4 -:8 F5:2 Eb5:2 Db5:4 -:8 Eb5:2 D5:2 C5:4 -:8 B4:4 D5:4', 0.03],
      ['drums', 't...............'.repeat(4), 0.25]] },
    crisis: { name: '帝国の危機', bpm: 120, voices: [
      ['strings', 'A3:1 Bb3:1 A3:1 Bb3:1 '.repeat(8) + 'F3:1 Gb3:1 F3:1 Gb3:1 '.repeat(4) + 'E3:1 F3:1 E3:1 F3:1 '.repeat(4), 0.025],
      ['horn', 'D4:8 F4:4 E4:4 D4:8 A3:8 Bb3:8 G3:4 A3:4 E3:16', 0.05],
      ['bass', 'D2:4 D2:4 D2:4 D2:4 D2:4 D2:4 D2:4 D2:4 Bb1:4 Bb1:4 Bb1:4 Bb1:4 A1:4 A1:4 A1:4 A1:4', 0.07],
      ['drums', 't..tt...t..tt.s.'.repeat(4), 0.3]] },
  };
  const VOICE = { pluck, strings, horn, choir, bass };
  let bus = null, music = null, musicMode = localStorage.getItem('ed_music') || 'auto', autoFn = null;
  function compile(tr) {
    if (tr.c) return tr.c;
    const vs = tr.voices.map(([v, str, vol]) => v === 'drums' ? { v, ev: beat(str), steps: str.replace(/\s/g, '').length, vol } : { v, ...parse(str), vol });
    const steps = Math.max(...vs.map(x => x.steps));
    return (tr.c = { vs, steps });
  }
  function startTrack(id) {
    if (music && music.id === id) return;
    stopMusic(1.5);
    const tr = TRACKS[id]; if (!tr) return;
    const g = ctx.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.5); g.connect(master);
    const c = compile(tr), sd = 60 / tr.bpm / 4;
    const m = { id, g, next: ctx.currentTime + 0.3, loop: 0 };
    m.timer = setInterval(() => {
      if (!ctx) return;
      while (m.next < ctx.currentTime + 1.2) {
        bus = g; const t0 = m.next;
        for (const v of c.vs) {
          const rep = Math.round(c.steps / v.steps) || 1;
          for (let r = 0; r < rep; r++) for (const e of v.ev) {
            const t = t0 + (r * v.steps + e.step) * sd;
            if (v.v === 'drums') drum(e.kind, t, v.vol); else e.notes.forEach(n => VOICE[v.v](n, t, e.len * sd, v.vol));
          }
        }
        m.next += c.steps * sd; m.loop++;
      }
    }, 400);
    music = m;
  }
  function stopMusic(fade = 1) {
    if (!music) return; const m = music; music = null;
    m.g.gain.cancelScheduledValues(ctx.currentTime); m.g.gain.setValueAtTime(m.g.gain.value, ctx.currentTime); m.g.gain.linearRampToValueAtTime(0, ctx.currentTime + fade);
    clearInterval(m.timer); setTimeout(() => m.g.disconnect(), fade * 1000 + 3000);
  }
  function setDrone(on, auto) {
    if (!ensure()) return;
    if (auto) autoFn = auto;
    if (!on) { stopMusic(); return; }
    if (musicMode === 'off') { stopMusic(); return; }
    const id = musicMode === 'auto' ? (autoFn ? autoFn() : 'republic') : musicMode;
    startTrack(id);
  }
  function refreshMusic() { if (music || musicMode !== 'off') setDrone(true); }
  function setMusicMode(mode) { musicMode = mode; localStorage.setItem('ed_music', mode); setDrone(mode !== 'off'); }
  function musicModes() { return [['auto', '自動（情勢に応じて）'], ...Object.entries(TRACKS).map(([k, v]) => [k, v.name]), ['off', '音楽なし']]; }
  function setMuted(v) {
    muted = v; localStorage.setItem('ed_muted', v ? '1' : '0');
    if (master) master.gain.value = v ? 0 : VOL;
  }
  return { ensure, fanfare, thud, stomp, doom, stab, zap, laser, boom, applause, click, chime, swell, setDrone, setMuted, refreshMusic, setMusicMode, musicModes, get musicMode() { return musicMode; }, get trackName() { return music ? TRACKS[music.id].name : ''; }, get muted() { return muted; } };
})();
