'use strict';
/* ムービー演出（SVG + requestAnimationFrame） */
const Cine = (() => {
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eo = t => 1 - Math.pow(1 - t, 3);
  const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const fast = /[?&]fast/.test(location.search);
  function seeded(s) { return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  const f1 = n => n.toFixed(1);

  /* 汎用ランナー：data-at / data-until の要素を時刻で表示切替 */
  let seq = 0;
  function run(html, T, update, cues = []) {
    if (fast) return Promise.resolve();
    const my = ++seq;
    return new Promise(resolve => {
      const el = document.getElementById('cine');
      el.innerHTML = html + '<div class="cine-skip">クリック／タップでスキップ ▶▶</div>';
      el.classList.remove('hidden', 'fade');
      const timed = [...el.querySelectorAll('[data-at]')];
      const fired = new Set(); const start = performance.now(); let done = false;
      const frame = now => {
        if (done) return;
        const t = now - start;
        for (const n of timed) {
          const a = +n.dataset.at, u = n.dataset.until ? +n.dataset.until : 1e9;
          n.classList.toggle('on', t >= a && t < u);
        }
        cues.forEach((c, i) => { if (!fired.has(i) && t >= c[0]) { fired.add(i); try { c[1](); } catch (e) { } } });
        if (update) { try { update(t, el); } catch (e) { } }
        if (t >= T) finish(); else requestAnimationFrame(frame);
      };
      const finish = () => {
        if (done) return; done = true; el.onclick = null;
        el.classList.add('fade');
        setTimeout(() => { if (seq === my) { el.classList.add('hidden'); el.classList.remove('fade'); el.innerHTML = ''; } resolve(); }, 650);
      };
      setTimeout(() => { if (!done) el.onclick = finish; }, 300);
      requestAnimationFrame(frame);
    });
  }

  /* ---------- 共通の図形定義 ---------- */
  const DEFS = `<defs>
  <linearGradient id="g-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b4046"/><stop offset="1" stop-color="#121417"/></linearGradient>
  <linearGradient id="g-plat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55585e"/><stop offset="1" stop-color="#16171a"/></linearGradient>
  <radialGradient id="g-glow"><stop offset="0" stop-color="#fff6d8" stop-opacity="1"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
  <radialGradient id="g-engine"><stop offset="0" stop-color="#bfe0ff" stop-opacity=".95"/><stop offset="1" stop-color="#3060ff" stop-opacity="0"/></radialGradient>
  <linearGradient id="g-ramp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c8"/><stop offset="1" stop-color="#8a7a50"/></linearGradient>
  <radialGradient id="g-endor" cx="35%" cy="35%"><stop offset="0" stop-color="#8fc079"/><stop offset=".7" stop-color="#2e5a2a"/><stop offset="1" stop-color="#0d1f0c"/></radialGradient>
  <radialGradient id="g-gas" cx="35%" cy="35%"><stop offset="0" stop-color="#f0b070"/><stop offset=".7" stop-color="#a04a20"/><stop offset="1" stop-color="#2a0e05"/></radialGradient>
  <radialGradient id="g-moon" cx="35%" cy="35%"><stop offset="0" stop-color="#ddd"/><stop offset="1" stop-color="#333"/></radialGradient>
  <radialGradient id="g-planet" cx="35%" cy="35%"><stop offset="0" stop-color="#bfe4ff"/><stop offset=".5" stop-color="#3f7fb8"/><stop offset=".8" stop-color="#2a5a30"/><stop offset="1" stop-color="#05101a"/></radialGradient>
  <radialGradient id="g-ds" cx="40%" cy="35%"><stop offset="0" stop-color="#9aa0a6"/><stop offset="1" stop-color="#2a2d31"/></radialGradient>
  <g id="f-trooper">
    <rect x="-8" y="-30" width="7" height="30" rx="2" fill="#d4d4d4"/><rect x="1" y="-30" width="7" height="30" rx="2" fill="#d4d4d4"/>
    <rect x="-10" y="-64" width="20" height="36" rx="5" fill="#ececec"/>
    <rect x="-10" y="-36" width="20" height="5" fill="#2a2a2a"/>
    <rect x="-14" y="-62" width="5" height="27" rx="2.5" fill="#e0e0e0"/><rect x="9" y="-62" width="5" height="27" rx="2.5" fill="#e0e0e0"/>
    <rect x="-16" y="-48" width="22" height="4" rx="1" fill="#1a1a1a"/>
    <path d="M-9 -70a9 10 0 0 1 18 0v6h-18z" fill="#f6f6f6"/>
    <path d="M-6 -71h4l-1 3h-3zM2 -71h4v3h-3z" fill="#111"/><rect x="-3" y="-66" width="6" height="3" fill="#555"/>
  </g>
  <g id="f-clone"><use href="#f-trooper"/><rect x="-10" y="-58" width="20" height="3" fill="#d87a20"/><rect x="-3" y="-80" width="6" height="7" fill="#d87a20"/></g>
  <g id="f-sguard">
    <path d="M-12 0L-9 -62L9 -62L12 0Z" fill="#1d3f8a"/><path d="M-9 -62L-8 -80Q0 -92 8 -80L9 -62Z" fill="#2a56b0"/>
    <rect x="-6" y="-75" width="12" height="2.5" fill="#0a1020"/><line x1="15" y1="-98" x2="15" y2="0" stroke="#aab" stroke-width="2"/>
  </g>
  <g id="f-guard">
    <path d="M-13 0L-9 -62L9 -62L13 0Z" fill="#8c0f14"/><path d="M-9 -62L-8 -82Q0 -94 8 -82L9 -62Z" fill="#a8141a"/>
    <rect x="-6" y="-76" width="12" height="2.5" fill="#1a0000"/><line x1="15" y1="-100" x2="15" y2="0" stroke="#333" stroke-width="2.4"/>
  </g>
  <g id="f-officer">
    <rect x="-8" y="-30" width="7" height="30" fill="#25282c"/><rect x="1" y="-30" width="7" height="30" fill="#25282c"/>
    <rect x="-11" y="-64" width="22" height="36" rx="3" fill="#5b6168"/><rect x="-13" y="-62" width="5" height="28" rx="2" fill="#565c63"/><rect x="8" y="-62" width="5" height="28" rx="2" fill="#565c63"/>
    <rect x="-9" y="-58" width="6" height="3" fill="#c33"/><circle cx="0" cy="-72" r="8" fill="#d7b89a"/><rect x="-9" y="-82" width="18" height="6" fill="#474c52"/>
  </g>
  <g id="f-emperor">
    <path d="M-16 0L-11 -66Q0 -84 11 -66L16 0Z" fill="#050506"/>
    <path d="M-16 0L-11 -66L-6 -40Z" fill="#111"/>
    <circle cx="0" cy="-76" r="11" fill="#060607"/><ellipse cx="0" cy="-72" rx="4.5" ry="5.5" fill="#8f857a" opacity=".85"/>
    <line x1="12" y1="-44" x2="17" y2="0" stroke="#3a2e22" stroke-width="2"/>
  </g>
  <g id="f-isd"><polygon points="0,0 150,-26 150,26" fill="#c9ced3" stroke="#6d747b" stroke-width="2"/><polygon points="0,0 150,0 150,26" fill="#9ba2a9"/>
    <rect x="112" y="-38" width="26" height="14" fill="#b9bfc5" stroke="#6d747b"/><rect x="120" y="-48" width="12" height="10" fill="#c9ced3"/><line x1="30" y1="0" x2="150" y2="0" stroke="#6d747b" stroke-width="1.5"/>
    <ellipse cx="152" cy="-10" rx="5" ry="6" fill="url(#g-engine)"/><ellipse cx="152" cy="10" rx="5" ry="6" fill="url(#g-engine)"/></g>
  <g id="f-ssd"><polygon points="0,0 420,-20 420,20" fill="#3a3f46" stroke="#6d747b" stroke-width="2"/><rect x="360" y="-34" width="50" height="14" fill="#4a5058"/><rect x="380" y="-44" width="16" height="10" fill="#555b62"/>
    ${'' /* エンジン */}<ellipse cx="422" cy="0" rx="8" ry="14" fill="url(#g-engine)"/></g>
  <g id="f-tie"><rect x="-1.5" y="-7" width="3" height="14" fill="#666"/><rect x="5" y="-7" width="3" height="14" fill="#666"/><circle cx="3.2" cy="0" r="3" fill="#888"/></g>
  <g id="f-rebel"><polygon points="0,0 14,-4 14,4" fill="#d8c8a8"/><line x1="4" y1="-6" x2="12" y2="6" stroke="#d8c8a8" stroke-width="1.5"/><line x1="4" y1="6" x2="12" y2="-6" stroke="#d8c8a8" stroke-width="1.5"/></g>
  <g id="f-atat">
    <rect x="-55" y="-150" width="110" height="46" rx="8" fill="#8a8f96" stroke="#5a5f66" stroke-width="2"/><rect x="55" y="-142" width="16" height="16" fill="#7a7f86"/>
    <rect x="70" y="-150" width="44" height="30" rx="4" fill="#9a9fa6" stroke="#5a5f66" stroke-width="2"/><rect x="110" y="-132" width="10" height="4" fill="#333"/>
    <rect x="-46" y="-106" width="11" height="106" fill="#7a7f86"/><rect x="-26" y="-106" width="11" height="106" fill="#6a6f76"/><rect x="20" y="-106" width="11" height="106" fill="#7a7f86"/><rect x="38" y="-106" width="11" height="106" fill="#6a6f76"/>
    <rect x="-50" y="-6" width="19" height="6" fill="#555"/><rect x="16" y="-6" width="19" height="6" fill="#555"/></g>
  <g id="f-atst"><rect x="-16" y="-92" width="32" height="24" rx="5" fill="#8a8f96" stroke="#5a5f66" stroke-width="2"/><rect x="12" y="-84" width="10" height="5" fill="#333"/><rect x="-8" y="-88" width="14" height="4" fill="#222"/>
    <path d="M-8 -68L-14 -36L-6 0M8 -68L14 -36L6 0" stroke="#6a6f76" stroke-width="5" fill="none"/><rect x="-12" y="-4" width="12" height="4" fill="#555"/><rect x="2" y="-4" width="12" height="4" fill="#555"/></g>
  <g id="f-moncal"><path d="M0 0Q40 -26 150 -20Q190 -8 190 0Q190 8 150 20Q40 26 0 0Z" fill="#b8c4b0" stroke="#6a7468" stroke-width="2"/><circle cx="60" cy="-6" r="4" fill="#6a7468"/><circle cx="100" cy="6" r="4" fill="#6a7468"/>
    <ellipse cx="192" cy="0" rx="6" ry="10" fill="url(#g-engine)"/></g>
  <g id="f-corvette"><rect x="0" y="-6" width="70" height="12" fill="#e0d8cc" stroke="#8a8270"/><rect x="70" y="-12" width="26" height="24" fill="#d8cfc0" stroke="#8a8270"/><ellipse cx="98" cy="0" rx="4" ry="9" fill="#ff9a6a"/></g>
  <g id="f-rsoldier"><path d="M-7 0L-5 -30L5 -30L7 0Z" fill="#6a6040"/><circle cx="0" cy="-36" r="6" fill="#a89870"/><line x1="4" y1="-24" x2="16" y2="-26" stroke="#333" stroke-width="2.5"/></g>
  <g id="f-assassin"><path d="M-12 0L-8 -60Q0 -76 8 -60L12 0Z" fill="#1c1a22" stroke="#6a2a2a" stroke-width="1.5"/><circle cx="0" cy="-70" r="8" fill="#1c1a22" stroke="#6a2a2a" stroke-width="1.5"/><line x1="10" y1="-40" x2="26" y2="-62" stroke="#ff3a2a" stroke-width="3" style="filter:drop-shadow(0 0 4px #f33)"/><rect x="-5" y="-72" width="10" height="2" fill="#c33"/></g>
  <g id="f-vader">
    <path d="M-22 0L-12 -66H12L22 0Z" fill="#050507"/>
    <rect x="-10" y="-66" width="20" height="40" rx="3" fill="#0e0e12"/><rect x="-6" y="-58" width="12" height="7" fill="#333"/>
    <circle cx="-3" cy="-55" r="1" fill="#e33"/><circle cx="1" cy="-55" r="1" fill="#3e3"/>
    <path d="M-10 -68Q-11 -90 0 -91Q11 -90 10 -68L13 -64H-13Z" fill="#0b0b0e" stroke="#2c2c34"/>
    <path d="M-6 -80h5v3h-5zM1 -80h5v3h-5z" fill="#2a0808"/>
  </g>
  </defs>`;

  /* ---------- 背景 ---------- */
  function stars(n, x0, y0, w, h, seed = 7) {
    const R = seeded(seed); let s = '';
    for (let i = 0; i < n; i++) s += `<circle cx="${f1(x0 + R() * w)}" cy="${f1(y0 + R() * h)}" r="${f1(R() * 1.5 + .3)}" fill="#fff" opacity="${f1(.35 + R() * .65)}"/>`;
    return s;
  }
  function hangar(theme) {
    let planet = '';
    if (theme === 'ds2') planet = `<circle cx="1160" cy="210" r="120" fill="url(#g-endor)"/>`;
    else if (theme === 'deathstar') planet = `<circle cx="400" cy="180" r="150" fill="url(#g-gas)"/><circle cx="1220" cy="120" r="26" fill="url(#g-moon)"/>`;
    else planet = `<circle cx="1250" cy="150" r="60" fill="url(#g-moon)"/>`;
    let s = `<rect width="1600" height="900" fill="#121418"/>
      <rect x="180" y="40" width="1240" height="360" fill="#020308"/>${stars(170, 180, 40, 1240, 360)}${planet}`;
    if (theme === 'ds2') { // 建造中の骨組み
      s += `<g opacity=".55" stroke="#8a9098" fill="none"><path d="M700 380a260 260 0 0 1 380-300"/><path d="M760 380a210 210 0 0 1 300-250"/><path d="M820 380a150 150 0 0 1 200-180"/>
      <path d="M720 300h280M760 220h230M830 150h150"/></g>`;
    }
    s += `<rect x="180" y="40" width="1240" height="360" fill="rgba(90,140,255,0.07)"/>
      <polygon points="0,0 180,40 180,400 0,900" fill="#1d2125"/><polygon points="1600,0 1420,40 1420,400 1600,900" fill="#1d2125"/>
      <polygon points="0,0 1600,0 1420,40 180,40" fill="#16191c"/>`;
    for (let i = 1; i < 8; i++) {
      const y1 = 40 + i * 45, y2 = i * 112;
      s += `<line x1="180" y1="${y1}" x2="0" y2="${y2}" stroke="#2a2f35" stroke-width="3"/><line x1="1420" y1="${y1}" x2="1600" y2="${y2}" stroke="#2a2f35" stroke-width="3"/>`;
    }
    for (let i = 0; i < 6; i++) s += `<rect x="${200 + i * 240}" y="14" width="120" height="6" fill="#cfe4ff" opacity=".55"/>`;
    s += `<rect x="180" y="40" width="1240" height="360" fill="none" stroke="#3b4148" stroke-width="10"/>
      <polygon points="180,400 1420,400 1600,900 0,900" fill="url(#g-floor)"/>`;
    for (let i = 0; i <= 16; i++) s += `<line x1="${180 + i * 77.5}" y1="400" x2="${i * 100}" y2="900" stroke="#2a2e33" stroke-width="2"/>`;
    for (let k = 1; k <= 10; k++) {
      const y = 400 + 500 * Math.pow(k / 10, 1.6), d = 180 * (y - 400) / 500;
      s += `<line x1="${f1(180 - d)}" y1="${f1(y)}" x2="${f1(1420 + d)}" y2="${f1(y)}" stroke="#2a2e33" stroke-width="2"/>`;
    }
    s += `<polygon points="765,400 835,400 1010,900 590,900" fill="#2b2f35" opacity=".8"/>`;
    return s;
  }
  const SKIES = {
    coruscant: ['#2a1a3a', '#b0583a', '#f0a050'], naboo: ['#3a6fb0', '#8fc0e8', '#e8f0f0'],
    mustafar: ['#120303', '#5a1008', '#c03010'], kamino: ['#0a1018', '#1a2a38', '#3a5060'],
    desert: ['#6a8ab0', '#d8b888', '#f0d8a8'], ice: ['#8aa0c0', '#c8d8e8', '#f0f4f8'],
    forest: ['#2a4a6a', '#6a9a8a', '#a8c8a0'], swamp: ['#1a2420', '#3a4a3a', '#5a6a50'],
  };
  function outdoor(theme) {
    const sk = SKIES[theme] || SKIES.desert; const R = seeded(theme.length * 31 + 5);
    let s = `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sk[0]}"/><stop offset=".7" stop-color="${sk[1]}"/><stop offset="1" stop-color="${sk[2]}"/></linearGradient>
      <rect width="1600" height="900" fill="url(#sky)"/>`;
    if (theme === 'coruscant') {
      for (let i = 0; i < 70; i++) { const w = 18 + R() * 50, h = 80 + R() * 300, x = R() * 1600; s += `<rect x="${f1(x)}" y="${f1(430 - h)}" width="${f1(w)}" height="${f1(h)}" fill="#4a2a48" opacity=".55"/>`; }
      for (let i = 0; i < 40; i++) {
        const w = 30 + R() * 60, h = 120 + R() * 280, x = R() * 1600;
        s += `<rect x="${f1(x)}" y="${f1(430 - h)}" width="${f1(w)}" height="${f1(h)}" fill="#1c1020"/>`;
        for (let j = 0; j < 6; j++) s += `<rect x="${f1(x + R() * w)}" y="${f1(430 - R() * h)}" width="3" height="3" fill="#ffd890" opacity=".8"/>`;
      }
      for (let l = 0; l < 3; l++) { const y = 140 + l * 60; for (let i = 0; i < 25; i++) s += `<circle cx="${f1(R() * 1600)}" cy="${f1(y + R() * 8)}" r="1.8" fill="#fff4c0" opacity=".8"/>`; }
    } else if (theme === 'naboo') {
      s += `<path d="M0 360Q300 260 600 340T1200 320T1600 340V430H0Z" fill="#4a7a4a"/><path d="M0 400Q400 330 800 390T1600 380V430H0Z" fill="#3a6a3a"/>
        <ellipse cx="1150" cy="330" rx="90" ry="50" fill="#d8d0b8"/><ellipse cx="1150" cy="300" rx="50" ry="40" fill="#5a8a6a"/><rect x="1060" y="330" width="180" height="70" fill="#e0d8c0"/>
        <path d="M300 300v120M330 290v130" stroke="#cfe8ff" stroke-width="6" opacity=".6"/>`;
    } else if (theme === 'mustafar') {
      s += `<path d="M0 430L60 220L110 430ZM200 430L280 120L350 430ZM480 430L520 280L570 430ZM1050 430L1120 160L1190 430ZM1300 430L1380 240L1440 430ZM1500 430L1560 200L1600 430Z" fill="#0a0505"/>
        <path d="M0 410Q400 380 800 405T1600 395V430H0Z" fill="#ff6a10" opacity=".9"/><path d="M0 418Q500 400 1000 416T1600 410V430H0Z" fill="#ffd040"/>`;
      for (let i = 0; i < 50; i++) s += `<circle class="ember" cx="${f1(R() * 1600)}" cy="${f1(R() * 420)}" r="${f1(1 + R() * 2)}" fill="#ffa040" opacity=".8"/>`;
    } else if (theme === 'kamino') {
      s += `<rect y="360" width="1600" height="70" fill="#14222e"/>`;
      for (let i = 0; i < 12; i++) s += `<line x1="0" y1="${370 + i * 5}" x2="1600" y2="${370 + i * 5}" stroke="#2a4050" stroke-width="1"/>`;
      [[300, 300], [520, 280], [1100, 290], [1300, 310]].forEach(([x, y]) => {
        s += `<line x1="${x}" y1="${y}" x2="${x}" y2="380" stroke="#4a5a68" stroke-width="10"/><ellipse cx="${x}" cy="${y}" rx="70" ry="26" fill="#c8d0d8"/><ellipse cx="${x}" cy="${y - 12}" rx="40" ry="20" fill="#dde4ea"/>`;
      });
      s += `<g class="rain">`; for (let i = 0; i < 160; i++) { const x = R() * 1700, y = R() * 900; s += `<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x - 12)}" y2="${f1(y + 40)}" stroke="#9ab" stroke-width="1.2" opacity=".5"/>`; } s += `</g>`;
    } else if (theme === 'ice') {
      s += `<path d="M0 380Q200 300 420 360T900 330T1600 350V430H0Z" fill="#e8eef6"/><path d="M0 410Q500 370 1000 400T1600 390V430H0Z" fill="#cfdbe8"/>`;
    } else if (theme === 'forest') {
      for (let i = 0; i < 70; i++) { const x = R() * 1600, h = 120 + R() * 200; s += `<path d="M${f1(x)} ${f1(430 - h)}L${f1(x - 26)} 430H${f1(x + 26)}Z" fill="${R() > .5 ? '#1a3a24' : '#24482c'}"/>`; }
    } else if (theme === 'swamp') {
      for (let i = 0; i < 30; i++) { const x = R() * 1600, h = 150 + R() * 200; s += `<path d="M${f1(x)} 430C${f1(x - 30)} ${f1(430 - h / 2)} ${f1(x + 30)} ${f1(430 - h)} ${f1(x)} ${f1(430 - h)}" stroke="#1a221c" stroke-width="14" fill="none"/>`; }
      s += `<rect width="1600" height="430" fill="#8a9a8a" opacity=".25"/>`;
    } else {
      s += `<path d="M0 430V330H160L200 290H380L420 330H520V430ZM900 430V300L960 260H1160L1200 300V430ZM1350 430L1400 350H1560L1600 380V430Z" fill="#a8703a" opacity=".85"/>`;
    }
    s += `<polygon points="0,430 1600,430 1600,900 0,900" fill="url(#g-plat)"/><line x1="0" y1="432" x2="1600" y2="432" stroke="#ffd890" stroke-width="3" opacity=".5"/>`;
    for (let i = 0; i <= 16; i++) s += `<line x1="${f1(800 + (i - 8) * 70)}" y1="430" x2="${f1(800 + (i - 8) * 260)}" y2="900" stroke="#2c2e32" stroke-width="2"/>`;
    for (let k = 1; k <= 8; k++) { const y = 430 + 470 * Math.pow(k / 8, 1.6); s += `<line x1="0" y1="${f1(y)}" x2="1600" y2="${f1(y)}" stroke="#2c2e32" stroke-width="2"/>`; }
    s += `<polygon points="770,430 830,430 1010,900 590,900" fill="#24262a" opacity=".7"/>`;
    return s;
  }
  function troops(kind, royal, cols = 5) {
    let s = '';
    for (let i = 0; i < 6; i++) {
      const y = 575 + i * 52 + i * i * 3, sc = 0.42 + i * 0.12, aisle = 150 + i * 62, sp = (cols > 6 ? 40 : 48) * sc;
      for (const side of [-1, 1]) for (let k = 0; k < cols; k++) {
        const x = 800 + side * (aisle + k * sp);
        const id = (k === 0 && i < 3) ? (royal ? 'f-guard' : 'f-sguard') : `f-${kind}`;
        s += `<use href="#${id}" transform="translate(${f1(x)},${y}) scale(${sc.toFixed(3)})"/>`;
      }
    }
    return `<g id="troops">${s}</g>`;
  }
  // 地上部隊が多いほど、地平線近くまで兵の列が続く
  function rearRanks(kind, n) {
    let s = '';
    const rows = Math.min(6, Math.ceil(n / 2));
    for (let r = 0; r < rows; r++) {
      const y = 470 + r * 20, sc = 0.18 + r * 0.04, per = Math.min(22, 8 + n);
      for (const side of [-1, 1]) for (let k = 0; k < per; k++) s += `<use href="#f-${kind}" transform="translate(${f1(800 + side * (110 + r * 22 + k * 30 * sc / 0.25))},${y}) scale(${sc.toFixed(3)})"/>`;
    }
    return `<g opacity=".9">${s}</g>`;
  }
  const SHUTTLE = `<g id="sh">
    <ellipse id="sh-glow" cx="0" cy="-8" rx="95" ry="20" fill="url(#g-engine)"/>
    <g id="sh-wl"><polygon points="-40,-72 -238,-56 -238,-32 -40,-40" fill="#cdd1d5" stroke="#868c92" stroke-width="2"/><line x1="-60" y1="-58" x2="-228" y2="-47" stroke="#9aa0a6" stroke-width="2"/></g>
    <g id="sh-wr"><polygon points="40,-72 238,-56 238,-32 40,-40" fill="#cdd1d5" stroke="#868c92" stroke-width="2"/><line x1="60" y1="-58" x2="228" y2="-47" stroke="#9aa0a6" stroke-width="2"/></g>
    <polygon points="-10,-95 10,-95 7,-305 -7,-305" fill="#cfd3d6" stroke="#868c92" stroke-width="2"/>
    <polygon points="-76,-20 76,-20 60,-98 -60,-98" fill="#d9dde0" stroke="#868c92" stroke-width="2"/>
    <polygon points="-36,-22 36,-22 28,-52 -28,-52" fill="#1b1f24"/><line x1="0" y1="-52" x2="0" y2="-22" stroke="#444" stroke-width="2"/>
    <rect x="-60" y="-20" width="120" height="6" fill="#80868c"/>
    <line x1="-50" y1="-16" x2="-56" y2="0" stroke="#555" stroke-width="5"/><line x1="50" y1="-16" x2="56" y2="0" stroke="#555" stroke-width="5"/>
    <ellipse id="sh-light" cx="0" cy="2" rx="70" ry="13" fill="url(#g-glow)" opacity="0"/>
    <polygon id="sh-ramp" points="-26,-20 26,-20 26,-20 -26,-20" fill="url(#g-ramp)"/>
  </g>`;

  /* ---------- 皇帝の到着 ---------- */
  function arrival(o) {
    const lines = o.lines || [];
    const hang = ['deathstar', 'ds2', 'destroyer'].includes(o.theme);
    const LT = 8300, LD = 2500, T = LT + lines.length * LD + 900;
    const kneeler = o.kneeler === 'vader' ? 'f-vader' : 'f-officer';
    const html = `<svg class="cine-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><g id="cam">${DEFS}
      ${hang ? hangar(o.theme) : outdoor(o.theme)}
      ${!hang && o.atat ? Array.from({ length: Math.min(6, o.atat) }, (_, i) => `<g transform="translate(${i % 2 ? 1180 + (i >> 1) * 150 : 420 - (i >> 1) * 150},${436 + (i >> 1) * 6}) scale(${(.42 + (i >> 1) * .05).toFixed(2)})"><use href="#f-atat"/></g>`).join('') : ''}
      ${!hang && o.atst ? Array.from({ length: Math.min(8, o.atst) }, (_, i) => `<g transform="translate(${i % 2 ? 1040 + (i >> 1) * 90 : 560 - (i >> 1) * 90},${470 + (i >> 1) * 10}) scale(.55)"><use href="#f-atst"/></g>`).join('') : ''}
      ${SHUTTLE}
      <g id="kn"><use href="#${kneeler}"/></g>
      <g id="of2" transform="translate(965,668) scale(.85)"><use href="#f-officer"/></g>
      <g id="emp" opacity="0"><use href="#f-emperor"/></g>
      ${o.rear ? rearRanks(o.troop || 'trooper', o.rear) : ''}${troops(o.troop || 'trooper', o.royal, o.cols || 5)}
      <rect id="flash" width="1600" height="900" fill="#000" opacity="1"/>
      </g></svg>
      <div class="lb top"></div><div class="lb bot"></div>
      <div class="cine-place" data-at="900" data-until="5800"><small>${o.sub || ''}</small>${o.place}</div>
      <div class="cine-announce" data-at="5900" data-until="${LT}">${o.announce}</div>
      ${lines.map((l, i) => `<div class="cine-line" data-at="${LT + i * LD}" data-until="${LT + (i + 1) * LD}"><b>${l.who}</b>${l.text}</div>`).join('')}`;
    let snapped = false;
    const upd = (t, el) => {
      const q = id => el.querySelector('#' + id);
      q('flash').setAttribute('opacity', f1(clamp(1 - t / 700) + clamp((t - T + 500) / 500)));
      const p = eo(clamp((t - 300) / 3900));
      const bump = (t > 4200 && t < 4600) ? Math.sin((t - 4200) / 400 * Math.PI) * 5 : 0;
      q('sh').setAttribute('transform', `translate(${f1(lerp(860, 800, p))},${f1(lerp(-470, 520, p) + bump)}) scale(${lerp(.72, 1, p).toFixed(3)})`);
      const w = lerp(-15, 80, eio(clamp((t - 2400) / 1700)));
      q('sh-wl').setAttribute('transform', `rotate(${f1(w)} -40 -56)`);
      q('sh-wr').setAttribute('transform', `rotate(${f1(-w)} 40 -56)`);
      q('sh-glow').setAttribute('opacity', f1(t < 4200 ? .95 : Math.max(0, .95 - (t - 4200) / 600)));
      const r = eo(clamp((t - 4700) / 900));
      q('sh-ramp').setAttribute('points', `-26,-20 26,-20 ${f1(26 + 10 * r)},${f1(-20 + 26 * r)} ${f1(-26 - 10 * r)},${f1(-20 + 26 * r)}`);
      q('sh-light').setAttribute('opacity', f1(r * .9));
      if (!snapped && t > 5000) { snapped = true; q('troops').classList.add('snap'); }
      const e = clamp((t - 5500) / 3300);
      const es = lerp(.4, .88, e), ey = lerp(505, 690, e) - Math.abs(Math.sin(e * Math.PI * 7)) * 3 * es;
      const emp = q('emp'); emp.setAttribute('opacity', f1(clamp((t - 5500) / 350)));
      emp.setAttribute('transform', `translate(800,${f1(ey)}) scale(${es.toFixed(3)})`);
      const k = eio(clamp((t - 6900) / 700));
      q('kn').setAttribute('transform', `translate(660,668) scale(.85,${(.85 * (1 - .3 * k)).toFixed(3)})`);
      const c = 1 + .06 * clamp(t / T);
      q('cam').setAttribute('transform', `translate(800 450) scale(${c.toFixed(4)}) translate(-800 -450)`);
    };
    return run(html, T, upd, [[200, Sound.fanfare], [4200, Sound.thud], [5000, Sound.stomp], [6900, Sound.stomp]]);
  }

  /* ---------- オーダー66 ---------- */
  function order66(survivors) {
    const places = ['コルサント', 'フェルーシア', 'マイギート', 'サルーカマイ', 'キャッシーク', 'ウータパウ', 'カト・ネモイディア'];
    const cues = [[300, Sound.doom], [1300, Sound.zap]];
    const jedi = places.map((p, i) => {
      const off = 7000 + i * 750, col = i % 3 === 1 ? '#5cff6a' : '#6cb8ff';
      cues.push([off, Sound.stab]);
      return `<div class="o66-j"><svg viewBox="0 0 60 130"><rect class="blade" data-at="6300" data-until="${off}" x="46" y="0" width="4" height="70" rx="2" fill="${col}" style="filter:drop-shadow(0 0 6px ${col})"/>
        <path d="M30 28c-10 0-14 10-13 20l-9 82h44l-9-82c1-10-3-20-13-20z" fill="#5a3a22"/><circle cx="30" cy="40" r="9" fill="#c9a27e"/>
        <path d="M19 40c2-14 20-14 22 0c-4-6-18-6-22 0z" fill="#3c2614"/></svg>
        <span>${p}</span><div class="o66-flash" data-at="${off}" data-until="${off + 380}"></div><div class="o66-x" data-at="${off}">✕</div></div>`;
    }).join('');
    const html = `<div class="cine-bg black">
      <div class="o66-holo" data-at="400" data-until="5900">${Art.portrait('emperor')}</div>
      <div class="cine-sub" data-at="1300" data-until="3200">「時は来た。」</div>
      <div class="cine-sub" data-at="3200" data-until="5000">「──オーダー66を実行せよ。」</div>
      <div class="o66-holo clone" data-at="5000" data-until="6300">${Art.portrait('clone')}</div>
      <div class="cine-sub blue" data-at="5000" data-until="6300">「了解しました、閣下。」</div>
      <div class="o66-row" data-at="6300" data-until="13000">${jedi}</div>
      <div class="cine-big red" data-at="13100">ジェダイ騎士団は、滅び去った</div>
      <div class="cine-sub low" data-at="14300">生存者 ─ 推定 ${survivors} 名。残党狩りを開始せよ。</div>
    </div>`;
    return run(html, 17000, null, cues);
  }

  /* ---------- 元老院 ---------- */
  function senate({ lines, finale, finaleSub, crest }) {
    const R = seeded(3);
    let pods = '';
    [[720, 190], [610, 160], [500, 130], [390, 100]].forEach(([rx, ry], ri) => {
      const n = 46 - ri * 6;
      for (let i = 0; i < n; i++) {
        const a = Math.PI + (i / (n - 1)) * Math.PI * 1.0 - 0.0;
        const x = 800 + Math.cos(a) * rx, y = 520 + Math.sin(a) * ry * -1 * -1;
        const yy = 520 - Math.abs(Math.sin(a)) * ry;
        pods += `<g transform="translate(${f1(x)},${f1(yy)})"><path d="M-14 0L-10 -8H10L14 0L10 7H-10Z" fill="#2a2f3a" stroke="#4a5466"/><circle cx="0" cy="-2" r="1.5" fill="${R() > .6 ? '#ffd890' : '#6a7a90'}"/></g>`;
        void y;
      }
    });
    const LD = 2300, T = lines.length * LD + 5200;
    const html = `<svg class="cine-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
      <rect width="1600" height="900" fill="#05060a"/>${stars(60, 0, 0, 1600, 300, 11)}
      <ellipse cx="800" cy="520" rx="760" ry="230" fill="#0b0e14"/>${pods}
      <polygon points="770,0 830,0 880,560 720,560" fill="#fff3c8" opacity=".08"/>
      <ellipse cx="800" cy="570" rx="70" ry="16" fill="#2a2d33" stroke="#555"/><rect x="760" y="570" width="80" height="140" fill="#1a1c20"/>
      <g transform="translate(800,572) scale(.7)"><use href="#f-emperor"/></g>${DEFS}
      </svg><div class="lb top"></div><div class="lb bot"></div>
      ${lines.map((l, i) => `<div class="cine-line" data-at="${700 + i * LD}" data-until="${700 + (i + 1) * LD}">${l.who ? `<b>${l.who}</b>` : ''}${l.text}</div>`).join('')}
      <div class="cine-finale" data-at="${700 + lines.length * LD}">${crest ? `<div class="crest">${CREST}</div>` : ''}<div class="cine-big gold">${finale}</div><div class="cine-sub">${finaleSub || ''}</div></div>`;
    const ft = 700 + lines.length * LD;
    return run(html, T, null, [[100, Sound.swell], [ft, crest ? Sound.fanfare : Sound.chime], [ft + 300, () => Sound.applause(4)]]);
  }
  const CREST = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#c4161c" stroke-width="6"/><circle cx="50" cy="50" r="34" fill="none" stroke="#c4161c" stroke-width="2"/>
    <path d="M50 8L58 42L92 50L58 58L50 92L42 58L8 50L42 42Z" fill="#c4161c"/><circle cx="50" cy="50" r="9" fill="#0a0a0a" stroke="#d9b45a" stroke-width="2"/></svg>`;

  /* ---------- 惑星破壊 ---------- */
  function superlaser(name) {
    let beams = '';
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, x = 330 + Math.cos(a) * 60, y = 560 + Math.sin(a) * 60;
      beams += `<line class="beam" data-at="${1200 + i * 60}" data-until="3600" x1="${f1(x)}" y1="${f1(y)}" x2="430" y2="520" stroke="#6cff6a" stroke-width="5" style="filter:drop-shadow(0 0 8px #6cff6a)"/>`;
    }
    const html = `<svg class="cine-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${DEFS}
      <rect width="1600" height="900" fill="#010104"/>${stars(260, 0, 0, 1600, 900, 21)}
      <g id="pl"><circle cx="1150" cy="420" r="150" fill="url(#g-planet)"/></g>
      <ellipse id="ring" cx="1150" cy="420" rx="10" ry="3" fill="none" stroke="#ffd8a0" stroke-width="8" opacity="0"/>
      <g id="debris" opacity="0">${Array.from({ length: 40 }, (_, i) => `<circle cx="1150" cy="420" r="${2 + i % 5}" fill="#ffb060"/>`).join('')}</g>
      <circle cx="-150" cy="1000" r="720" fill="url(#g-ds)"/><circle cx="330" cy="560" r="90" fill="#3a3f45" stroke="#555b62" stroke-width="4"/><circle cx="330" cy="560" r="40" fill="#2a2e33"/>
      <path d="M-150 640H560" stroke="#22252a" stroke-width="10"/>
      ${beams}
      <line class="beam" data-at="2600" data-until="3700" x1="430" y1="520" x2="1150" y2="420" stroke="#9cff8a" stroke-width="16" style="filter:drop-shadow(0 0 14px #6cff6a)"/>
      <rect class="flashw" data-at="3550" data-until="3950" width="1600" height="900" fill="#fff"/>
      </svg>
      <div class="cine-big" data-at="4400">${name}は消滅した</div>
      <div class="cine-sub low" data-at="5200">銀河に、恐怖が満ちる。</div>`;
    const upd = (t, el) => {
      if (t > 3600) {
        el.querySelector('#pl').setAttribute('opacity', '0');
        const k = clamp((t - 3600) / 2500);
        const ring = el.querySelector('#ring');
        ring.setAttribute('opacity', f1(1 - k)); ring.setAttribute('rx', f1(10 + k * 700)); ring.setAttribute('ry', f1(3 + k * 160));
        const d = el.querySelector('#debris'); d.setAttribute('opacity', f1(1 - k * .8));
        [...d.children].forEach((c, i) => {
          const a = i * 2.39, sp = 60 + (i * 37) % 260;
          c.setAttribute('cx', f1(1150 + Math.cos(a) * sp * k * 2)); c.setAttribute('cy', f1(420 + Math.sin(a) * sp * k * 1.3));
        });
      }
    };
    return run(html, 7600, upd, [[1100, Sound.laser], [3550, Sound.boom]]);
  }

  /* ---------- 艦隊の包囲と地上侵攻（保有戦力に応じて数が変わる） ---------- */
  function siege(o) {
    const R = seeded(17 + (o.place || '').length);
    const nsd = Math.min(60, o.sd || 0), nssd = Math.min(4, o.ssd || 0), ntie = Math.min(120, (o.fighters || 0) * 3);
    const space = o.space !== false, ground = o.ground !== false;
    const S1 = space ? 8200 : 0, S2 = ground ? 7800 : 0, T = S1 + S2 + 2600;
    const PX = 980, PY = 430, PR = 190;
    // 艦の配置：惑星を囲む楕円の層
    const ships = [];
    for (let i = 0; i < nssd; i++) ships.push({ id: 'f-ssd', a: Math.PI * (0.8 + i * 0.4), rx: 520, ry: 250, sc: 0.75, at: 600 + i * 300 });
    for (let i = 0; i < nsd; i++) { const ring = i % 3; ships.push({ id: 'f-isd', a: (i / Math.max(1, nsd)) * Math.PI * 2 + ring * 0.4 + R() * 0.2, rx: 300 + ring * 120 + R() * 40, ry: 150 + ring * 60 + R() * 30, sc: 0.32 + ring * 0.12 + R() * 0.06, at: 900 + i * Math.min(90, 3600 / Math.max(1, nsd)) }); }
    ships.sort((a, b) => Math.sin(a.a) - Math.sin(b.a));
    const shipSvg = ships.map((sh, i) => `<g id="s${i}" opacity="0"><use href="#${sh.id}"/></g>`).join('');
    const ties = Array.from({ length: ntie }, (_, i) => `<use class="tie" href="#f-tie" data-i="${i}" opacity="0"/>`).join('');
    const foes = o.enemy ? Array.from({ length: Math.min(40, 10 + Math.round((o.rebels || 30) / 3)) }, (_, i) => `<use class="foe" href="#f-rebel" data-i="${i}"/>`).join('') : '';
    // 反乱軍の艦隊（反乱勢力に応じて増える）：画面左から現れ、帝国艦隊と撃ち合う
    const nreb = o.enemy ? Math.min(14, 2 + Math.round((o.rebels || 30) / 8)) : 0;
    const rebs = Array.from({ length: nreb }, (_, i) => ({ id: i % 3 === 2 ? 'f-corvette' : 'f-moncal', x: 120 + R() * 380, y: 160 + (i / Math.max(1, nreb)) * 560 + R() * 30, sc: 0.45 + R() * 0.35, die: 4300 + R() * 3600 }));
    const rebSvg = rebs.map((r, i) => `<g id="r${i}" class="reb" transform="translate(${f1(r.x)},${f1(r.y)}) scale(${r.sc.toFixed(3)})"><use href="#${r.id}"/></g>`).join('');
    let bolts = '';
    if (space && o.enemy) for (let i = 0; i < 70; i++) {
      const sh = ships[(i * 7) % Math.max(1, ships.length)], rb = rebs[i % Math.max(1, nreb)]; if (!sh || !rb) break;
      const x = PX + Math.cos(sh.a) * sh.rx, y = PY + Math.sin(sh.a) * sh.ry, rx = rb.x + 90 * rb.sc, ry = rb.y;
      const at = 3300 + R() * 4600, mine = i % 2 === 0;
      const [x1, y1, x2, y2] = mine ? [x, y, rx + (R() - .5) * 40, ry + (R() - .5) * 20] : [rx, ry, x + (R() - .5) * 30, y + (R() - .5) * 20];
      const col = mine ? '#6cff6a' : '#ff4a3a';
      bolts += `<line data-at="${f1(at)}" data-until="${f1(at + 220)}" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${col}" stroke-width="3" style="filter:drop-shadow(0 0 5px ${col})"/>`;
      bolts += `<circle data-at="${f1(at + 180)}" data-until="${f1(at + 600)}" cx="${f1(x2)}" cy="${f1(y2)}" r="${f1(6 + R() * 12)}" fill="#ffb060" opacity=".9"/>`;
    }
    else if (space && o.enemy !== 'none' && !o.review) for (let i = 0; i < 20; i++) {
      const sh = ships[i % Math.max(1, ships.length)]; if (!sh) break;
      const x = PX + Math.cos(sh.a) * sh.rx, y = PY + Math.sin(sh.a) * sh.ry, tx = PX + (R() - .5) * PR * 1.4, ty = PY + (R() - .5) * PR * 1.4, at = 4200 + R() * 3400;
      bolts += `<line data-at="${f1(at)}" data-until="${f1(at + 260)}" x1="${f1(x)}" y1="${f1(y)}" x2="${f1(tx)}" y2="${f1(ty)}" stroke="#6cff6a" stroke-width="3" style="filter:drop-shadow(0 0 6px #6cff6a)"/>`;
    }
    // 地上部隊
    const nt = Math.max(8, Math.min(220, Math.round((o.troops || 0) * 1.4)));
    const nw = o.atat != null ? Math.min(8, o.atat) : Math.min(7, Math.floor((o.troops || 0) / 35));
    let gs = '';
    if (ground) {
      const cols = Math.min(22, Math.max(4, Math.ceil(Math.sqrt(nt * 2.2))));
      for (let i = 0; i < nt; i++) {
        const row = Math.floor(i / cols), col = i % cols, depth = row;
        const y = 470 + depth * 26 + depth * depth * 1.6, sc = 0.2 + depth * 0.07;
        const x = 800 + (col - (cols - 1) / 2) * 62 * sc / 0.35;
        gs += `<use href="#f-${o.troop || 'trooper'}" transform="translate(${f1(x)},${f1(y)}) scale(${sc.toFixed(3)})"/>`;
      }
    }
    const nst = Math.min(12, o.atst || 0);
    const walk = Array.from({ length: nw }, (_, i) => `<g class="atat" data-i="${i}"><use href="#f-atat"/></g>`).join('');
    const stw = Array.from({ length: nst }, (_, i) => `<g class="atst" data-i="${i}"><use href="#f-atst"/></g>`).join('');
    // 反乱軍の塹壕線（地平線沿い）
    let trench = '';
    if (ground && o.enemy) {
      const nr = Math.min(40, 10 + Math.round((o.rebels || 30) / 3));
      trench = `<path d="M0 438Q400 430 800 438T1600 436V458H0Z" fill="#2a261e"/>`;
      for (let i = 0; i < nr; i++) trench += `<use class="rs" data-i="${i}" href="#f-rsoldier" transform="translate(${f1(30 + i * (1540 / nr) + R() * 20)},${f1(450 + R() * 4)}) scale(.8)"/>`;
      for (let i = 0; i < 4; i++) trench += `<g transform="translate(${200 + i * 400},446)"><rect x="-14" y="-20" width="28" height="20" fill="#5a5448"/><line x1="0" y1="-14" x2="26" y2="-24" stroke="#5a5448" stroke-width="5"/></g>`;
    }
    let gb = '';
    if (ground && o.enemy) for (let i = 0; i < 30; i++) { const at = S1 + 1800 + R() * 5200, x = 100 + R() * 1400; gb += `<line data-at="${f1(at)}" data-until="${f1(at + 160)}" x1="${f1(x)}" y1="${f1(380 + R() * 60)}" x2="${f1(x + (R() - .5) * 200)}" y2="${f1(446)}" stroke="#6cff6a" stroke-width="3"/><circle data-at="${f1(at + 140)}" data-until="${f1(at + 500)}" cx="${f1(x)}" cy="446" r="${f1(8 + R() * 14)}" fill="#ffb060" opacity=".9"/>`; }
    let rb = '';
    if (ground && o.enemy) for (let i = 0; i < 22; i++) { const at = S1 + 2200 + R() * 4800, x = R() * 1600; rb += `<line data-at="${f1(at)}" data-until="${f1(at + 180)}" x1="${f1(x)}" y1="${f1(380 + R() * 40)}" x2="${f1(x + (R() - .5) * 400)}" y2="${f1(560 + R() * 200)}" stroke="#ff4a3a" stroke-width="3"/>`; }
    const capSpace = [nssd ? `スーパー・スター・デストロイヤー ${o.ssd}` : '', nsd ? `スター・デストロイヤー ${o.sd}` : '', o.fighters ? `TIE ${o.fighters}個中隊` : ''].filter(Boolean).join('　') || '小艦隊';
    const html = `<svg class="cine-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${DEFS}
      ${space ? `<g data-at="0" data-until="${S1}" class="on"><rect width="1600" height="900" fill="#010104"/>${stars(260, 0, 0, 1600, 900, 31)}
        <circle cx="${PX}" cy="${PY}" r="${PR}" fill="url(#${o.planetGrad || 'g-planet'})"/><circle cx="${PX}" cy="${PY}" r="${PR + 6}" fill="none" stroke="#9fd0ff" stroke-width="3" opacity=".25"/>
        <g id="rebs">${rebSvg}</g><g id="foes">${foes}</g><g id="fleet">${shipSvg}</g>${bolts}<g id="ties">${ties}</g>
        <g id="streaks"></g></g>` : ''}
      ${ground ? `<g data-at="${S1}" data-until="${T}"><g id="gcam">${outdoor(o.theme || 'desert')}${trench}${walk}<g id="gtroops">${gs}</g>${stw}${rb}${gb}</g></g>` : ''}
      <rect id="flash" width="1600" height="900" fill="#000" opacity="1"/></svg>
      <div class="lb top"></div><div class="lb bot"></div>
      ${space ? `<div class="cine-place" data-at="500" data-until="${S1 - 400}"><small>${o.sub || '帝国艦隊、出撃'}</small>${o.place || ''}</div>
      <div class="cine-line" data-at="3000" data-until="${S1}"><b>${o.review ? '観閲' : o.enemy ? '艦隊決戦' : '宇宙軍'}</b>${capSpace}${nreb ? `<br><small style="color:#f99">反乱軍艦隊 ${nreb}隻</small>` : ''}</div>` : ''}
      ${ground ? `<div class="cine-line" data-at="${S1 + 900}" data-until="${S1 + S2}"><b>${o.review ? '地上部隊の行進' : '地上戦'}</b>地上部隊 ${o.troops || 0}${o.atat ? `　AT-AT ${o.atat}機` : ''}${o.atst ? `　AT-ST ${o.atst}機` : ''}</div>` : ''}
      ${o.result ? `<div class="cine-big ${o.win ? 'gold' : 'red'}" data-at="${S1 + S2 + 200}">${o.result}</div>` : ''}`;
    const upd = (t, el) => {
      el.querySelector('#flash').setAttribute('opacity', f1(clamp(1 - t / 600) + clamp((t - T + 500) / 500) + (S1 && t > S1 - 300 && t < S1 + 300 ? 1 - Math.abs(t - S1) / 300 : 0)));
      if (space && t < S1) {
        ships.forEach((sh, i) => {
          const g = el.querySelector('#s' + i); const k = clamp((t - sh.at) / 500);
          const x = PX + Math.cos(sh.a) * sh.rx, y = PY + Math.sin(sh.a) * sh.ry;
          const off = (1 - eo(k)) * 900;   // ハイパースペースから飛び出す
          g.setAttribute('opacity', k > 0 ? '1' : '0');
          g.setAttribute('transform', `translate(${f1(x + off)},${f1(y)}) scale(${(sh.sc * (k < 1 ? 1 + (1 - k) * 0.5 : 1)).toFixed(3)},${sh.sc.toFixed(3)})`);
        });
        el.querySelectorAll('.tie').forEach(u => {
          const i = +u.dataset.i, k = clamp((t - 2500 - i * 25) / 400), a = i * 0.7 + t / 1600, r = 260 + (i * 37) % 260;
          u.setAttribute('opacity', k > 0 ? '1' : '0'); u.setAttribute('transform', `translate(${f1(PX + Math.cos(a) * r)},${f1(PY + Math.sin(a) * r * 0.55)}) scale(1.4)`);
        });
        el.querySelectorAll('.foe').forEach(u => {
          const i = +u.dataset.i, dead = o.win ? t > 4500 + i * 160 : t > 7000 + i * 400;
          const a = i * 1.3 + t / 2200, r = 230 + (i * 23) % 120;
          u.setAttribute('opacity', dead ? '0' : '1'); u.setAttribute('transform', `translate(${f1(PX + Math.cos(a) * r)},${f1(PY + Math.sin(a) * r * 0.6)}) scale(1.3)`);
        });
        rebs.forEach((r, i) => { const g = el.querySelector('#r' + i); if (!g) return; const k = clamp((t - 1500) / 2500), dead = o.win ? t > r.die : (i % 3 === 0 && t > r.die);
          g.setAttribute('opacity', dead ? '0' : f1(clamp(k * 2))); g.setAttribute('transform', `translate(${f1(r.x - 300 + eo(k) * 300)},${f1(r.y)}) scale(${r.sc.toFixed(3)})`); });
        if (o.enemy && !o.win) ships.forEach((sh, i) => { if (i % 4 === 0 && t > 5200 + i * 40) el.querySelector('#s' + i).setAttribute('opacity', '0'); });
        const c = 1 + .08 * clamp(t / S1);
        el.querySelector('#fleet').parentNode.setAttribute('transform', `translate(800 450) scale(${c.toFixed(4)}) translate(-800 -450)`);
      }
      if (ground && t >= S1) {
        const k = clamp((t - S1) / S2);
        el.querySelector('#gtroops').setAttribute('transform', `translate(0,${f1(-60 + k * 70)})`);
        el.querySelectorAll('.atat').forEach(g => {
          const i = +g.dataset.i, x = (i % 2 ? 1250 : 350) + (i - nw / 2) * 120 + (i % 2 ? -1 : 1) * k * 80, sc = 0.55 + (i % 3) * 0.12, bob = Math.abs(Math.sin(t / 500 + i)) * 4;
          g.setAttribute('transform', `translate(${f1(x)},${f1(452 + (i % 3) * 18 - bob)}) scale(${sc.toFixed(3)})`);
        });
        el.querySelectorAll('.atst').forEach(g => {
          const i = +g.dataset.i, x = 90 + i * (1420 / Math.max(1, nst - 1)) + Math.sin(i * 2.3) * 40, y = 600 + (i % 3) * 70 - k * 60, sc = 0.95 + (i % 3) * 0.3, bob = Math.abs(Math.sin(t / 300 + i)) * 3;
          g.setAttribute('transform', `translate(${f1(x)},${f1(y - bob)}) scale(${sc.toFixed(3)})`);
        });
        el.querySelectorAll('.rs').forEach(u => { const i = +u.dataset.i; if (o.win ? t > S1 + 2600 + i * 120 : (i % 4 === 0 && t > S1 + 3000 + i * 100)) u.setAttribute('opacity', '0'); });
        el.querySelector('#gcam').setAttribute('transform', `translate(800 450) scale(${(1 + .05 * k).toFixed(4)}) translate(-800 -450)`);
      }
    };
    const cues = [[200, Sound.fanfare]];
    if (space) { cues.push([900, Sound.thud]); if (o.enemy) cues.push([4300, Sound.laser], [5200, Sound.boom]); }
    if (ground) { cues.push([S1 + 400, Sound.stomp], [S1 + 1600, Sound.stomp], [S1 + 2800, Sound.stomp]); if (o.enemy) cues.push([S1 + 3000, Sound.zap]); }
    cues.push([S1 + S2 + 200, o.win === false ? Sound.doom : Sound.swell]);
    return run(html, T, upd, cues);
  }

  /* ---------- 寝所への刺客 ---------- */
  function bedchamber({ guards = 0, assassins = 6, survived = true, who = '刺客' }) {
    const ng = Math.min(12, guards), na = Math.min(12, assassins);
    let g = '';
    for (let i = 0; i < ng; i++) g += `<g class="gd" data-i="${i}" transform="translate(${f1(560 + (i % 6) * 96)},${640 + Math.floor(i / 6) * 70}) scale(${i < 6 ? .9 : 1.05})"><use href="#f-guard"/></g>`;
    let a = '';
    for (let i = 0; i < na; i++) a += `<g class="as" data-i="${i}"><use href="#f-assassin"/></g>`;
    let fl = '';
    const R = seeded(99);
    for (let i = 0; i < 24; i++) { const at = 3000 + R() * 3600, x = 300 + R() * 1000, y = 500 + R() * 260; fl += `<circle data-at="${f1(at)}" data-until="${f1(at + 160)}" cx="${f1(x)}" cy="${f1(y)}" r="${f1(10 + R() * 26)}" fill="${R() < .5 ? '#ff4a3a' : '#ffd060'}" opacity=".8"/>`; }
    const T = 10500;
    const html = `<svg class="cine-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${DEFS}
      <rect width="1600" height="900" fill="#07060a"/><rect x="420" y="80" width="760" height="420" fill="#0c0a12"/>${stars(60, 420, 80, 760, 420, 41)}
      <polygon points="0,900 420,500 1180,500 1600,900" fill="#141016"/><rect x="700" y="420" width="200" height="90" fill="#1a1018"/>
      <g transform="translate(800,520) scale(.8)"><use href="#f-emperor"/></g>
      ${g}${a}${fl}<rect id="flash" width="1600" height="900" fill="#000" opacity="1"/></svg>
      <div class="cine-place" data-at="400" data-until="3200"><small>混乱のさなか</small>皇帝の寝所</div>
      <div class="cine-line" data-at="3000" data-until="7400"><b>${guards ? 'ロイヤル・ガード ' + guards + '名' : '護衛なし'}</b>${who}が闇の中から迫る──</div>
      <div class="cine-big ${survived ? 'gold' : 'red'}" data-at="7800">${survived ? '刺客は斃れた' : '玉座は血に染まった'}</div>`;
    const upd = (t, el) => {
      el.querySelector('#flash').setAttribute('opacity', f1(clamp(1 - t / 600) + clamp((t - T + 500) / 500) + (!survived && t > 7200 && t < 7800 ? 1 : 0)));
      el.querySelectorAll('.as').forEach(u => {
        const i = +u.dataset.i, side = i % 2 ? 1 : -1, k = clamp((t - 1200 - i * 150) / 4200);
        const dead = survived && t > 4200 + i * 300 && i >= (ng ? 0 : na);
        const x = 800 + side * (760 - k * (ng && survived ? 380 : 620) - (i >> 1) * 40), y = 880 - k * 220;
        u.setAttribute('opacity', dead ? '0' : '1'); u.setAttribute('transform', `translate(${f1(x)},${f1(y)}) scale(${(1.2 - k * .3).toFixed(3)})`);
      });
      el.querySelectorAll('.gd').forEach(u => { const i = +u.dataset.i; if (!survived && t > 4000 + i * 250) u.setAttribute('opacity', '.15'); });
    };
    return run(html, T, upd, [[200, Sound.doom], [3000, Sound.zap], [4200, Sound.stab], [7800, survived ? Sound.swell : Sound.doom]]);
  }

  /* ---------- 字幕カード ---------- */
  function card(lines, opts = {}) {
    const LD = opts.ld || 2400, T = lines.length * LD + 1600;
    const html = `<svg class="cine-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><rect width="1600" height="900" fill="${opts.bg || '#030306'}"/>${stars(220, 0, 0, 1600, 900, 5)}
      ${opts.glow ? `<circle cx="800" cy="450" r="300" fill="${opts.glow}" opacity=".18"/>` : ''}</svg>
      ${opts.title ? `<div class="cine-place on" style="opacity:1"><small>${opts.sub || ''}</small>${opts.title}</div>` : ''}
      ${lines.map((l, i) => `<div class="cine-center ${l.cls || ''}" data-at="${400 + i * LD}" data-until="${opts.keep ? 1e9 : 400 + (i + 1) * LD}">${l.who ? `<b>${l.who}</b>` : ''}${l.text}</div>`).join('')}`;
    return run(html, T, null, [[100, opts.sound || Sound.swell]]);
  }

  /* ---------- オープニング・クロール ---------- */
  function crawl(paras) {
    const html = `<svg class="cine-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><rect width="1600" height="900" fill="#000"/>${stars(300, 0, 0, 1600, 900, 9)}</svg>
      <div class="crawl-pre" data-at="500" data-until="5000">はるか昔、遠い銀河の彼方で──</div>
      <div class="crawl-logo" data-at="5600" data-until="12000">EMPEROR'S<br>DESIGN</div>
      <div class="crawl-wrap" data-at="6600"><div class="crawl">${paras.map(p => `<p>${p}</p>`).join('')}</div></div>`;
    return run(html, 44000, null, [[5600, Sound.fanfare]]);
  }

  /* ---------- エンディング ---------- */
  function ending(lines, title, good) {
    const LD = 2800, T = lines.length * LD + 6000;
    const html = `<svg class="cine-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><rect width="1600" height="900" fill="${good ? '#0a0405' : '#030303'}"/>${stars(140, 0, 0, 1600, 900, 13)}
      <polygon points="700,0 900,0 1000,900 600,900" fill="${good ? '#c4161c' : '#444'}" opacity=".08"/>
      <g transform="translate(800,760)"><path d="M-90 0V-260Q-90 -330 0 -340Q90 -330 90 -260V0Z" fill="#0d0d10" stroke="#2a2a30" stroke-width="3"/><rect x="-120" y="-20" width="240" height="40" fill="#141418"/></g></svg>
      ${lines.map((l, i) => `<div class="cine-center" data-at="${500 + i * LD}" data-until="${500 + (i + 1) * LD}">${l}</div>`).join('')}
      <div class="cine-finale" data-at="${500 + lines.length * LD}"><div class="cine-big ${good ? 'gold' : 'red'}">${title}</div></div>`;
    return run(html, T, null, [[100, Sound.swell], [500 + lines.length * LD, good ? Sound.fanfare : Sound.doom]]);
  }

  return { arrival, order66, senate, superlaser, siege, bedchamber, card, crawl, ending, CREST };
})();
