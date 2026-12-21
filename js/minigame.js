'use strict';
/* ====== 操作ミニゲーム（タッチ・マウス・キーボード対応） ======
   いずれも Promise<score 0〜1> を返す。結果は勅命の成否や効果量に反映される。 */
const MG = (() => {
  const fast = /[?&]fast/.test(location.search);
  const KEY = 'ed_minigame';
  const enabled = () => !fast && localStorage.getItem(KEY) !== 'off';
  const setEnabled = v => localStorage.setItem(KEY, v ? 'on' : 'off');
  const auto = () => Promise.resolve(0.45 + Math.random() * 0.3);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  /* 共通の枠 */
  function shell(title, hint, cls = '') {
    const root = document.createElement('div');
    root.id = 'mg'; root.className = cls;
    root.innerHTML = `<div class="mg-head"><div class="mg-title serif">${title}</div><div class="mg-hint">${hint}</div></div>
      <div class="mg-stage"></div><div class="mg-result hidden"></div><button class="mg-skip">おまかせ ▶</button>`;
    document.body.appendChild(root);
    const stage = root.querySelector('.mg-stage');
    let finished = false, resolver, raf = 0;
    const cleanups = [];
    const p = new Promise(r => resolver = r);
    function finish(score) {
      if (finished) return; finished = true;
      cancelAnimationFrame(raf); cleanups.forEach(f => f());
      score = clamp(score);
      const res = root.querySelector('.mg-result');
      const [t, c] = score >= 0.8 ? ['見事！', 'gold'] : score >= 0.5 ? ['良し', ''] : ['不首尾……', 'bad'];
      res.innerHTML = `<div class="mg-grade serif ${c}">${t}</div><div class="mg-score">${Math.round(score * 100)}点</div>`;
      res.classList.remove('hidden');
      if (score >= 0.8) Sound.chime(); else if (score < 0.5) Sound.thud();
      setTimeout(() => { root.classList.add('out'); setTimeout(() => { root.remove(); resolver(score); }, 260); }, 1000);
    }
    root.querySelector('.mg-skip').onclick = e => { e.stopPropagation(); finish(0.5); };
    const loop = fn => { let last = performance.now(); const tick = now => { if (finished) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; fn(dt, now); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); };
    const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); cleanups.push(() => el.removeEventListener(ev, fn, opt)); };
    return { root, stage, finish, loop, on, promise: p, get done() { return finished; } };
  }
  /* 押下（タッチ・マウス・スペースキー）をまとめて扱う */
  function press(sh, down, up) {
    const d = e => { if (e.target.closest('.mg-skip')) return; e.preventDefault(); down && down(e); };
    const u = e => { e.preventDefault && e.preventDefault(); up && up(e); };
    sh.on(sh.stage, 'pointerdown', d);
    sh.on(window, 'pointerup', u);
    sh.on(window, 'keydown', e => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); down && down(e); } });
    sh.on(window, 'keyup', e => { if (e.code === 'Space') { e.preventDefault(); up && up(e); } });
  }
  function bolt(x1, y1, x2, y2, segs = 9, jag = 34) {
    let d = `M${x1} ${y1}`;
    for (let i = 1; i < segs; i++) { const t = i / segs; d += ` L${(x1 + (x2 - x1) * t + (Math.random() - .5) * jag).toFixed(0)} ${(y1 + (y2 - y1) * t + (Math.random() - .5) * jag).toFixed(0)}`; }
    return d + ` L${x2} ${y2}`;
  }

  /* ---- 1. フォースの稲妻：長押しで溜め、金色の帯で離す（3回） ---- */
  function lightning({ foe = '敵', portrait = 'jedi', title = 'フォースの稲妻' } = {}) {
    if (!enabled()) return auto();
    const sh = shell(title, '画面を<b>長押し</b>して力を溜め、ゲージが<b>金色の帯</b>に入った瞬間に<b>離せ</b>（3回）', 'mg-lightning');
    sh.stage.innerHTML = `<div class="mg-duo"><div class="mg-me">${Art.portrait('emperor')}</div><div class="mg-foe">${Art.portrait(portrait)}<div class="mg-name">${foe}</div><div class="mg-hp"><i></i></div></div></div>
      <svg class="mg-bolts" viewBox="0 0 1000 600" preserveAspectRatio="none"></svg>
      <div class="mg-meter"><div class="mg-zone"></div><div class="mg-fill"></div></div><div class="mg-round"></div>`;
    const fill = sh.stage.querySelector('.mg-fill'), zone = sh.stage.querySelector('.mg-zone'), svg = sh.stage.querySelector('.mg-bolts');
    const hp = sh.stage.querySelector('.mg-hp i'), foeEl = sh.stage.querySelector('.mg-foe'), roundEl = sh.stage.querySelector('.mg-round');
    let round = 0, charging = false, t = 0, val = 0, z0 = 0, zw = 0, scores = [], cool = 0, hpv = 100;
    const newZone = () => { zw = 0.16 - round * 0.025; z0 = 0.5 + Math.random() * (0.88 - zw - 0.5); zone.style.left = z0 * 100 + '%'; zone.style.width = zw * 100 + '%'; roundEl.textContent = `${round + 1} / 3`; };
    newZone();
    press(sh, () => { if (cool <= 0 && round < 3) { charging = true; t = 0; } }, () => {
      if (!charging) return; charging = false;
      const c = z0 + zw / 2, acc = clamp(1 - Math.max(0, Math.abs(val - c) - zw / 2) / 0.22);
      scores.push(acc); cool = 0.7; Sound.zap();
      let paths = ''; const n = 2 + Math.round(acc * 5);
      for (let i = 0; i < n; i++) paths += `<path d="${bolt(260, 300 + (Math.random() - .5) * 40, 760, 260 + Math.random() * 120)}" class="${i % 2 ? 'b2' : ''}"/>`;
      svg.innerHTML = paths; svg.style.opacity = 1;
      foeEl.classList.add('hit'); hpv = Math.max(0, hpv - acc * 34); hp.style.width = hpv + '%';
      round++;
    });
    sh.loop(dt => {
      if (charging) { t += dt; val = 1 - Math.abs(((t / 1.05) % 2) - 1); if (t > 0) fill.style.width = val * 100 + '%'; }
      if (cool > 0) {
        cool -= dt;
        if (Math.random() < .5) svg.querySelectorAll('path').forEach(p => p.setAttribute('d', bolt(260, 300 + (Math.random() - .5) * 40, 760, 260 + Math.random() * 120)));
        if (cool <= 0) { svg.innerHTML = ''; foeEl.classList.remove('hit'); fill.style.width = '0%'; val = 0; if (round >= 3) sh.finish(scores.reduce((a, b) => a + b, 0) / 3); else newZone(); }
      }
    });
    return sh.promise;
  }

  /* ---- 2. ライトセーバーの決闘：表示された方向へスワイプ（6合） ---- */
  function duel({ foe = 'ジェダイ', portrait = 'jedi', me = 'emperor', title = 'ライトセーバーの決闘' } = {}) {
    if (!enabled()) return auto();
    const sh = shell(title, '矢印の方向へ<b>スワイプ</b>（または下のボタン・矢印キー）して斬撃を受け流せ。輪が閉じる前に！', 'mg-duel');
    const ARW = { up: '↑', down: '↓', left: '←', right: '→' };
    sh.stage.innerHTML = `<div class="mg-duo"><div class="mg-me">${Art.portrait(me)}</div><div class="mg-foe">${Art.portrait(portrait)}<div class="mg-name">${foe}</div></div></div>
      <div class="mg-prompt"><svg viewBox="0 0 100 100"><circle class="ring" cx="50" cy="50" r="44"/></svg><span></span></div>
      <div class="mg-sabers"><i class="s1"></i><i class="s2"></i></div>
      <div class="mg-pad">${Object.entries(ARW).map(([k, a]) => `<button data-d="${k}">${a}</button>`).join('')}</div><div class="mg-round"></div>`;
    const pr = sh.stage.querySelector('.mg-prompt'), lab = pr.querySelector('span'), ring = pr.querySelector('.ring');
    const sabers = sh.stage.querySelector('.mg-sabers'), roundEl = sh.stage.querySelector('.mg-round');
    const N = 6; let i = 0, dir = null, t = 0, lim = 1, hits = 0, gap = 0.5, sx = 0, sy = 0;
    const next = () => { if (i >= N) return sh.finish(hits / N); dir = Object.keys(ARW)[Math.floor(Math.random() * 4)]; lab.textContent = ARW[dir]; t = 0; lim = 1.5 - i * 0.12; pr.className = 'mg-prompt show'; roundEl.textContent = `${i + 1} / ${N}`; };
    const answer = d => {
      if (!dir) return;
      const ok = d === dir; dir = null; i++;
      if (ok) { hits++; Sound.laser(); sabers.className = 'mg-sabers clash'; pr.className = 'mg-prompt ok'; }
      else { Sound.thud(); sh.root.classList.add('flash'); pr.className = 'mg-prompt ng'; setTimeout(() => sh.root.classList.remove('flash'), 200); }
      setTimeout(() => { sabers.className = 'mg-sabers'; }, 260);
      gap = 0.45;
    };
    sh.on(sh.stage, 'pointerdown', e => { if (e.target.closest('button')) return; sx = e.clientX; sy = e.clientY; });
    sh.on(sh.stage, 'pointerup', e => {
      if (e.target.closest('button')) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.hypot(dx, dy) < 25) return;
      answer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    });
    sh.stage.querySelectorAll('.mg-pad button').forEach(b => sh.on(b, 'pointerdown', e => { e.preventDefault(); answer(b.dataset.d); }));
    sh.on(window, 'keydown', e => { const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (m) { e.preventDefault(); answer(m); } });
    sh.loop(dt => {
      if (dir) { t += dt; ring.style.strokeDashoffset = (t / lim) * 276; if (t >= lim) answer(null); }
      else if (gap > 0) { gap -= dt; if (gap <= 0) next(); }
    });
    return sh.promise;
  }

  /* ---- 3. 演説：言葉が円に重なる瞬間にタップ（リズム） ---- */
  function speech({ words, title = '演説' } = {}) {
    if (!enabled()) return auto();
    words = (words || ['民よ', '聞け', '秩序', '安全', '平和', '正義', '未来', '共和国']).slice(0, 8);
    const sh = shell(title, '流れてくる言葉が<b>金の円</b>に重なった瞬間に<b>タップ</b>。聴衆の心を掴め！', 'mg-speech');
    sh.stage.innerHTML = `<div class="mg-crowd"></div><div class="mg-track"><div class="mg-target"></div></div><div class="mg-meter crowd"><div class="mg-fill"></div></div><div class="mg-judge"></div>`;
    const track = sh.stage.querySelector('.mg-track'), fill = sh.stage.querySelector('.mg-fill'), judge = sh.stage.querySelector('.mg-judge');
    const crowd = sh.stage.querySelector('.mg-crowd');
    crowd.innerHTML = Array.from({ length: 40 }, (_, k) => `<i style="left:${(k % 20) * 5 + (k > 19 ? 2.5 : 0)}%;bottom:${k > 19 ? 0 : 22}px"></i>`).join('');
    const TRAVEL = 2.3, TX = 0.18, SP = 0.78;
    const notes = words.map((w, k) => ({ w, at: 0.6 + k * SP, done: false, el: null }));
    let time = 0, score = 0;
    const show = (txt, cls) => { judge.textContent = txt; judge.className = 'mg-judge ' + cls; setTimeout(() => judge.className = 'mg-judge', 300); };
    press(sh, () => {
      let best = null, bd = 9;
      for (const n of notes) if (!n.done && n.el) { const d = Math.abs(time - (n.at + TRAVEL * (1 - TX))); if (d < bd) { bd = d; best = n; } }
      if (!best || bd > 0.28) { show('……', 'miss'); return; }
      best.done = true; best.el.classList.add(bd < 0.1 ? 'perfect' : 'good');
      const v = bd < 0.1 ? 1 : 0.6; score += v; fill.style.width = (score / notes.length) * 100 + '%';
      show(bd < 0.1 ? '喝采！' : '良し', bd < 0.1 ? 'perfect' : 'good'); Sound.click();
      crowd.classList.add('cheer'); setTimeout(() => crowd.classList.remove('cheer'), 250);
    });
    sh.loop(dt => {
      time += dt;
      for (const n of notes) {
        const p = (time - n.at) / TRAVEL;
        if (p >= 0 && !n.el) { n.el = document.createElement('div'); n.el.className = 'mg-note serif'; n.el.textContent = n.w; track.appendChild(n.el); }
        if (n.el) {
          n.el.style.left = ((1 - p) * 100) + '%';
          if (!n.done && p > 1 - TX + 0.14) { n.done = true; n.el.classList.add('missed'); show('……', 'miss'); }
          if (p > 1.15) n.el.style.display = 'none';
        }
      }
      if (time > notes[notes.length - 1].at + TRAVEL * 1.1) { if (score >= notes.length * 0.7) Sound.applause(); sh.finish(score / notes.length); }
    });
    return sh.promise;
  }

  /* ---- 4. シャトル着陸：長押しで逆噴射、ゆっくり着地 ---- */
  function landing({ place = '' } = {}) {
    if (!enabled()) return auto();
    const sh = shell(`着陸 ─ ${place}`, '<b>長押し</b>で逆噴射。降下速度を<b>緑</b>に保ったまま着地させよ（燃料に注意）', 'mg-landing');
    sh.stage.innerHTML = `<div class="mg-sky"></div><div class="mg-pad-l"><i></i><i></i><i></i><i></i></div>
      <div class="mg-shuttle"><svg viewBox="0 0 120 120"><path d="M60 8 L70 70 L60 64 L50 70 Z" fill="#cfd3d8"/><path d="M58 40 L18 98 L28 100 L58 66 Z M62 40 L102 98 L92 100 L62 66 Z" fill="#b8bec5" stroke="#555"/><rect x="50" y="62" width="20" height="26" rx="4" fill="#9aa1a8"/><path class="flame" d="M52 90 L60 116 L68 90 Z" fill="#7fc8ff"/></svg></div>
      <div class="mg-gauges"><div>速度 <b class="spd">0</b></div><div>燃料 <div class="mg-fuel"><i></i></div></div></div>`;
    const sv = sh.stage.querySelector('.mg-shuttle'), spdEl = sh.stage.querySelector('.spd'), fuelEl = sh.stage.querySelector('.mg-fuel i');
    let y = 0, v = 40, fuel = 100, thrust = false, landed = false;
    press(sh, () => { thrust = true; }, () => { thrust = false; });
    sh.loop(dt => {
      if (landed) return;
      const pad = sh.stage.querySelector('.mg-pad-l'), H = pad.offsetTop - sv.offsetHeight * 0.85;
      const g = 95, th = thrust && fuel > 0 ? 210 : 0;
      v += (g - th) * dt; if (th) fuel = Math.max(0, fuel - 26 * dt);
      y += v * dt; if (y < 0) { y = 0; v = Math.max(0, v); }
      sv.style.transform = `translate(-50%, ${y}px)`; sv.classList.toggle('thrust', !!th);
      spdEl.textContent = Math.round(v); spdEl.className = 'spd ' + (v < 60 ? 'ok' : v < 110 ? 'mid' : 'bad');
      fuelEl.style.width = fuel + '%';
      if (y >= H) {
        landed = true; sv.style.transform = `translate(-50%, ${H}px)`; sv.classList.remove('thrust');
        const s = v < 45 ? 1 : v < 70 ? 0.8 : v < 110 ? 0.55 : v < 160 ? 0.3 : 0.1;
        if (s < 0.5) { Sound.boom(); sh.root.classList.add('flash'); } else Sound.stomp();
        setTimeout(() => sh.finish(s), 300);
      }
    });
    return sh.promise;
  }

  /* ---- 5. 照準：揺れる照準が標的に重なった瞬間にタップ ---- */
  function aim({ target = '標的', title = '照準', color = '#3f7a4a' } = {}) {
    if (!enabled()) return auto();
    const sh = shell(title, `揺れる照準が<b>${target}</b>の中心に重なった瞬間に<b>タップ</b>して発射せよ（制限 7秒）`, 'mg-aim');
    sh.stage.innerHTML = `<div class="mg-planet" style="--pc:${color}"><div class="mg-core"></div></div><div class="mg-cross"></div><div class="mg-timer"><i></i></div>`;
    const cross = sh.stage.querySelector('.mg-cross'), timer = sh.stage.querySelector('.mg-timer i'), planetEl = sh.stage.querySelector('.mg-planet');
    let t = 0, x = 0, y = 0, fired = false;
    const ph = [Math.random() * 6, Math.random() * 6, Math.random() * 6];
    const fire = () => {
      if (fired) return; fired = true;
      const R = Math.min(sh.stage.clientWidth, sh.stage.clientHeight) * 0.3;
      const s = clamp(1 - Math.hypot(x, y) / R);
      Sound.laser(); cross.classList.add('fire'); planetEl.classList.add(s > 0.5 ? 'boom' : 'graze');
      setTimeout(() => sh.finish(s), 600);
    };
    press(sh, fire);
    sh.loop(dt => {
      if (fired) return;
      t += dt;
      const A = Math.min(sh.stage.clientWidth, sh.stage.clientHeight) * 0.34, sp = 1 + t * 0.12;
      x = A * (Math.sin(t * 1.3 * sp + ph[0]) * 0.7 + Math.sin(t * 2.9 * sp + ph[1]) * 0.3);
      y = A * (Math.sin(t * 1.7 * sp + ph[2]) * 0.7 + Math.cos(t * 2.3 * sp + ph[0]) * 0.3);
      cross.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
      timer.style.width = Math.max(0, 100 - t / 7 * 100) + '%';
      if (t >= 7) fire();
    });
    return sh.promise;
  }

  /* ---- 6. 暗黒面の囁き：揺れる心の針が赤い領域にある時にタップ（3回） ---- */
  function whisper({ name = '', portrait = 'jedi', title = '暗黒面の囁き' } = {}) {
    if (!enabled()) return auto();
    const sh = shell(`${title} ─ ${name}`, '心の針が<b>暗黒（赤）</b>に振れた瞬間に<b>タップ</b>して囁け（3回）', 'mg-whisper');
    sh.stage.innerHTML = `<div class="mg-wp">${Art.portrait(portrait)}</div>
      <div class="mg-dial"><svg viewBox="0 0 200 120"><path d="M20 110 A80 80 0 0 1 180 110" fill="none" stroke="#2a4f7a" stroke-width="16"/><path class="dz" fill="none" stroke="#b3242a" stroke-width="16"/><line class="nd" x1="100" y1="110" x2="100" y2="34" stroke="#f2e6c8" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="110" r="7" fill="#f2e6c8"/></svg><div class="mg-lab"><span>光</span><span>闇</span></div></div><div class="mg-round"></div>`;
    const nd = sh.stage.querySelector('.nd'), dz = sh.stage.querySelector('.dz'), roundEl = sh.stage.querySelector('.mg-round'), wp = sh.stage.querySelector('.mg-wp');
    let t = 0, ang = 0, round = 0, a0 = 0, a1 = 0, scores = [], pause = 0;
    const arc = (d0, d1) => { const p = d => [100 + 80 * Math.cos(Math.PI - d * Math.PI), 110 - 80 * Math.sin(Math.PI - d * Math.PI)]; const [x0, y0] = p(d0), [x1, y1] = p(d1); return `M${x0.toFixed(1)} ${y0.toFixed(1)} A80 80 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
    const zoneSet = () => { const w = 0.2 - round * 0.04; a0 = 0.55 + Math.random() * (0.95 - w - 0.55); a1 = a0 + w; dz.setAttribute('d', arc(a0, a1)); roundEl.textContent = `${round + 1} / 3`; };
    zoneSet();
    press(sh, () => {
      if (pause > 0 || round >= 3) return;
      const c = (a0 + a1) / 2, w = (a1 - a0) / 2;
      const s = clamp(1 - Math.max(0, Math.abs(ang - c) - w) / 0.15);
      scores.push(s); round++; pause = 0.55;
      wp.className = 'mg-wp ' + (s > 0.6 ? 'dark' : 'light'); Sound.zap();
    });
    sh.loop(dt => {
      if (pause > 0) { pause -= dt; if (pause <= 0) { wp.className = 'mg-wp'; if (round >= 3) return sh.finish(scores.reduce((a, b) => a + b, 0) / 3); zoneSet(); } return; }
      t += dt * (1.6 + round * 0.55);
      ang = 0.5 + 0.47 * Math.sin(t) * (0.8 + 0.2 * Math.sin(t * 2.3));
      nd.setAttribute('transform', `rotate(${(ang - 0.5) * 180} 100 110)`);
    });
    return sh.promise;
  }

  return { lightning, duel, speech, landing, aim, whisper, enabled, setEnabled };
})();
