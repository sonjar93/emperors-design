'use strict';
/* 人物の肖像（すべてオリジナルのSVGシルエット） */
const Art = (() => {
  const face = (fill) => `<path d="M50 34C38 34 33 46 34 60C35 76 43 86 50 88C57 86 65 76 66 60C67 46 62 34 50 34Z" fill="${fill}"/>`;
  const P = {
    emperor: `
      <rect width="100" height="120" fill="#140606"/>
      <circle cx="50" cy="55" r="48" fill="#2a0808" opacity=".6"/>
      <path d="M50 6C24 6 12 34 13 62L4 120H96L87 62C88 34 76 6 50 6Z" fill="#070708" stroke="#26262c"/>
      ${face('#a89c8f')}
      <path d="M30 54C34 36 44 30 50 30C56 30 66 36 70 54C64 45 58 42 50 42C42 42 36 45 30 54Z" fill="#070708"/>
      <path d="M38 56l8 1.5M54 57.5l8-1.5" stroke="#3a2e28" stroke-width="1.6"/>
      <ellipse cx="43" cy="60.5" rx="3.6" ry="1.8" fill="#f0b818"/><ellipse cx="57" cy="60.5" rx="3.6" ry="1.8" fill="#f0b818"/>
      <circle cx="43" cy="60.5" r="1" fill="#600"/><circle cx="57" cy="60.5" r="1" fill="#600"/>
      <path d="M39 66q3 3 6 1M61 66q-3 3-6 1M41 72q9 5 18 0M44 80q6 3 12 0M36 62q-1 6 2 10M64 62q1 6-2 10" stroke="#6a5a50" fill="none" stroke-width="1"/>
      <path d="M46 76q4 2 8 0" stroke="#3a2020" fill="none" stroke-width="1.5"/>`,
    guard: `
      <rect width="100" height="120" fill="#120406"/>
      <circle cx="50" cy="55" r="46" fill="#3a0608" opacity=".55"/>
      <path d="M50 10C30 10 22 30 22 52L12 120H88L78 52C78 30 70 10 50 10Z" fill="#9a1016" stroke="#5a0608"/>
      <path d="M50 16C38 16 33 30 34 46C35 64 42 74 50 76C58 74 65 64 66 46C67 30 62 16 50 16Z" fill="#b3141c"/>
      <path d="M38 40H62L60 48H40Z" fill="#111"/>
      <path d="M30 70L50 80L70 70L74 120H26Z" fill="#7a0a10"/>
      <path d="M50 80V120" stroke="#5a0608" stroke-width="2"/>
      <path d="M84 30V120" stroke="#666" stroke-width="3"/><path d="M80 30H88L84 18Z" fill="#888"/>`,
    secretary: `
      <rect width="100" height="120" fill="#0d0c12"/>
      <path d="M50 8C26 8 16 34 16 62L8 120H92L84 62C84 34 74 8 50 8Z" fill="#8a8796" stroke="#5a5866"/>
      <path d="M50 14C32 14 24 36 24 58L50 120L76 58C76 36 68 14 50 14Z" fill="#6e6b7a"/>
      ${face('#e4e0ea')}
      <path d="M32 50C36 38 44 33 50 33C56 33 64 38 68 50C62 43 57 41 50 41C43 41 38 43 32 50Z" fill="#6e6b7a"/>
      <ellipse cx="43" cy="59" rx="3.4" ry="2" fill="#20202a"/><ellipse cx="57" cy="59" rx="3.4" ry="2" fill="#20202a"/>
      <path d="M46 75q4 1.5 8 0" stroke="#8a7f8a" fill="none" stroke-width="1.2"/>`,
    maul: `
      <rect width="100" height="120" fill="#1a0303"/>
      <path d="M50 10C26 10 14 36 16 64L6 120H94L84 64C86 36 74 10 50 10Z" fill="#0a0a0a"/>
      ${face('#b3141a')}
      <path d="M38 36l-3-7 5 5zM46 33l-1-8 4 7zM54 33l1-8 3 8zM62 36l3-7 0 7z" fill="#e8dcc0"/>
      <path d="M36 46q14-10 28 0l-2 6q-12-6-24 0zM34 60l8-4 0 6zM66 60l-8-4 0 6zM42 66l3 10 5-8 5 8 3-10-3 14-5 6-5-6z" fill="#111"/>
      <ellipse cx="43" cy="58" rx="3.6" ry="2" fill="#ffd21a"/><ellipse cx="57" cy="58" rx="3.6" ry="2" fill="#ffd21a"/>
      <circle cx="43" cy="58" r="1" fill="#900"/><circle cx="57" cy="58" r="1" fill="#900"/>`,
    tyranus: `
      <rect width="100" height="120" fill="#0d0d12"/>
      <path d="M8 120L18 84Q50 70 82 84L92 120Z" fill="#1b1414"/>
      <path d="M24 84L34 72H66L76 84L60 92H40Z" fill="#4a2a1a"/>
      ${face('#d8bfa6')}
      <path d="M33 56C33 38 42 30 52 30C62 30 68 40 67 56C64 44 58 39 50 39C42 39 36 44 33 56Z" fill="#cfcfd2"/>
      <path d="M38 72Q50 96 62 72Q58 84 50 86Q42 84 38 72Z" fill="#d8d8dc"/>
      <path d="M40 57h7M53 57h7" stroke="#555" stroke-width="2"/>
      <ellipse cx="43.5" cy="60" rx="2.6" ry="1.5" fill="#2a1a10"/><ellipse cx="56.5" cy="60" rx="2.6" ry="1.5" fill="#2a1a10"/>
      <path d="M45 72q5 2 10 0" stroke="#7a5a50" fill="none"/>`,
    vader: `
      <rect width="100" height="120" fill="#050507"/>
      <path d="M4 120L14 86Q50 72 86 86L96 120Z" fill="#0b0b0e"/>
      <path d="M50 14C30 14 24 30 24 46L20 82L34 88L66 88L80 82L76 46C76 30 70 14 50 14Z" fill="#101014" stroke="#3a3a44"/>
      <path d="M36 22Q50 16 64 22" stroke="#555a66" fill="none" stroke-width="2"/>
      <path d="M33 50L50 46L67 50L64 60L50 58L36 60Z" fill="#1c1c24"/>
      <path d="M36 52l10 1-1 6-10 0zM64 52l-10 1 1 6 10 0z" fill="#3a0a0a"/>
      <path d="M38 53l5 1M62 53l-5 1" stroke="#a04040" stroke-width="1"/>
      <path d="M44 64L50 62L56 64L58 80L50 86L42 80Z" fill="#262630"/>
      <path d="M46 70h8M46 74h8M46 78h8" stroke="#555" stroke-width="1"/>
      <rect x="40" y="96" width="20" height="12" fill="#222" stroke="#444"/>
      <circle cx="44" cy="100" r="1.2" fill="#e33"/><circle cx="48" cy="100" r="1.2" fill="#3e3"/><circle cx="52" cy="100" r="1.2" fill="#39f"/>`,
    officer: `
      <rect width="100" height="120" fill="#0b0d10"/>
      <path d="M6 120L16 88Q50 76 84 88L94 120Z" fill="#5b6168"/>
      <rect x="20" y="96" width="14" height="6" fill="#c33"/><rect x="22" y="104" width="10" height="3" fill="#36c"/>
      <path d="M40 80h20v12H40z" fill="#5b6168"/>
      ${face('#d7b89a')}
      <path d="M30 46L34 32H66L70 46Z" fill="#4a4f55"/><rect x="30" y="44" width="40" height="4" fill="#2e3238"/>
      <ellipse cx="43" cy="60" rx="2.6" ry="1.6" fill="#223"/><ellipse cx="57" cy="60" rx="2.6" ry="1.6" fill="#223"/>
      <path d="M45 76q5 1 10 0" stroke="#7a5a4a" fill="none"/>`,
    luke: `
      <rect width="100" height="120" fill="#06080a"/>
      <path d="M6 120L16 88Q50 76 84 88L94 120Z" fill="#111"/>
      <path d="M42 80L50 92L58 80Z" fill="#222"/>
      ${face('#e2c2a0')}
      <path d="M32 56C30 36 42 28 52 28C64 28 70 38 68 56C66 44 60 38 50 38C44 38 38 42 32 56Z" fill="#c8a060"/>
      <ellipse cx="43" cy="60" rx="2.6" ry="1.6" fill="#2a5a8a"/><ellipse cx="57" cy="60" rx="2.6" ry="1.6" fill="#2a5a8a"/>
      <path d="M45 76q5 1 10 0" stroke="#8a5a4a" fill="none"/>`,
    jedi: `
      <rect width="100" height="120" fill="#0a0806"/>
      <path d="M50 10C28 10 18 34 18 62L10 120H90L82 62C82 34 72 10 50 10Z" fill="#5a3a22"/>
      ${face('#c9a27e')}
      <path d="M32 50C36 38 44 33 50 33C56 33 64 38 68 50C62 43 57 41 50 41C43 41 38 43 32 50Z" fill="#5a3a22"/>
      <path d="M40 72Q50 90 60 72Q56 82 50 84Q44 82 40 72Z" fill="#6a5a4a"/>
      <ellipse cx="43" cy="60" rx="2.6" ry="1.6" fill="#223"/><ellipse cx="57" cy="60" rx="2.6" ry="1.6" fill="#223"/>
      <rect x="78" y="20" width="4" height="70" rx="2" fill="#6cb8ff" opacity=".9"/>`,
    yoda: `
      <rect width="100" height="120" fill="#0a0806"/>
      <path d="M50 46C30 46 22 70 22 90L14 120H86L78 90C78 70 70 46 50 46Z" fill="#6a4a2a"/>
      <path d="M50 30C38 30 32 42 33 54C34 66 42 72 50 72C58 72 66 66 67 54C68 42 62 30 50 30Z" fill="#8fa86a"/>
      <path d="M33 46L6 36L32 54ZM67 46L94 36L68 54Z" fill="#8fa86a"/>
      <ellipse cx="43" cy="50" rx="3.6" ry="2.6" fill="#3a2a10"/><ellipse cx="57" cy="50" rx="3.6" ry="2.6" fill="#3a2a10"/>
      <path d="M44 62q6 3 12 0M40 40q10-4 20 0" stroke="#5a6a40" fill="none"/>`,
    clone: `
      <rect width="100" height="120" fill="#08090b"/>
      <path d="M6 120L16 88Q50 76 84 88L94 120Z" fill="#e8e8e8"/>
      <path d="M50 18C32 18 26 32 26 48L24 78L36 86H64L76 78L74 48C74 32 68 18 50 18Z" fill="#f0f0f0" stroke="#999"/>
      <path d="M32 48H68V56H55V80H45V56H32Z" fill="#111"/>
      <path d="M38 24Q50 20 62 24L60 34H40Z" fill="#d87a20"/>`,
    rebel: `
      <rect width="100" height="120" fill="#0a0a0c"/>
      <path d="M6 120L16 88Q50 76 84 88L94 120Z" fill="#e8e2d6"/>
      ${face('#e0c0a0')}
      <path d="M30 60C28 38 40 30 50 30C60 30 72 38 70 60C74 52 74 40 64 34C70 44 60 40 50 40C40 40 30 44 36 34C26 40 26 52 30 60Z" fill="#3a2a1a"/>
      <circle cx="26" cy="60" r="9" fill="#3a2a1a"/><circle cx="74" cy="60" r="9" fill="#3a2a1a"/>
      <ellipse cx="43" cy="60" rx="2.6" ry="1.6" fill="#332"/><ellipse cx="57" cy="60" rx="2.6" ry="1.6" fill="#332"/>
      <path d="M45 76q5 1 10 0" stroke="#8a5a4a" fill="none"/>`,
    sith: `
      <rect width="100" height="120" fill="#120204"/>
      <path d="M50 8C26 8 14 34 16 62L6 120H94L84 62C86 34 74 8 50 8Z" fill="#1a0a0c" stroke="#4a0a10"/>
      <path d="M50 30C36 30 32 44 33 58C34 74 42 84 50 86C58 84 66 74 67 58C68 44 64 30 50 30Z" fill="#202024"/>
      <path d="M36 54L64 54L60 62L40 62Z" fill="#8a0a10"/>
      <path d="M44 70h12M46 76h8" stroke="#4a4a50" stroke-width="2"/>`,
    ventress: `
      <rect width="100" height="120" fill="#0c0a10"/>
      <path d="M6 120L16 86Q50 72 84 86L94 120Z" fill="#1a1420"/>
      <path d="M50 26C36 26 31 40 32 56C33 74 42 86 50 88C58 86 67 74 68 56C69 40 64 26 50 26Z" fill="#e6e2ea"/>
      <path d="M36 40q14-10 28 0M38 46l-4 8M62 46l4 8M44 30v6M50 28v7M56 30v6" stroke="#8a8a9a" fill="none" stroke-width="1.4"/>
      <ellipse cx="43" cy="58" rx="3.4" ry="1.8" fill="#4a7aa8"/><ellipse cx="57" cy="58" rx="3.4" ry="1.8" fill="#4a7aa8"/>
      <path d="M45 76q5 2 10 0" stroke="#6a5a6a" fill="none" stroke-width="1.4"/>
      <path d="M18 100L40 40M82 100L60 40" stroke="#d02020" stroke-width="2.5" opacity=".7"/>`,
    savage: `
      <rect width="100" height="120" fill="#120a04"/>
      <path d="M2 120L10 82Q50 66 90 82L98 120Z" fill="#1a1410"/>
      <path d="M50 30C34 30 28 44 29 60C30 78 40 88 50 90C60 88 70 78 71 60C72 44 66 30 50 30Z" fill="#d8b030"/>
      <path d="M34 36l-4-10 7 7zM42 31l-2-11 5 9zM50 30l0-12 3 11zM58 31l2-11 3 11zM66 36l4-10 0 9z" fill="#efe4c8"/>
      <path d="M36 46q14-9 28 0l-2 5q-12-5-24 0zM40 64l4 14 6-8 6 8 4-14-3 18-7 6-7-6z" fill="#2a1a0a"/>
      <ellipse cx="43" cy="57" rx="3.6" ry="2" fill="#ffd21a"/><ellipse cx="57" cy="57" rx="3.6" ry="2" fill="#ffd21a"/>`,
    mara: `
      <rect width="100" height="120" fill="#08070a"/>
      <path d="M6 120L16 88Q50 76 84 88L94 120Z" fill="#111"/>
      <path d="M28 70C24 34 40 24 52 24C66 24 78 36 72 70C70 56 66 42 50 40C38 40 32 52 28 70Z" fill="#c8481e"/>
      ${face('#ecd2bc')}
      <path d="M32 58C34 38 44 32 52 32C62 32 68 40 68 56C64 44 58 40 50 40C42 40 36 46 32 58Z" fill="#c8481e"/>
      <ellipse cx="43" cy="60" rx="2.8" ry="1.6" fill="#2a7a4a"/><ellipse cx="57" cy="60" rx="2.8" ry="1.6" fill="#2a7a4a"/>
      <path d="M45 76q5 2 10 0" stroke="#a05a4a" fill="none" stroke-width="1.3"/>`,
    amedda: `
      <rect width="100" height="120" fill="#0a0a12"/>
      <path d="M6 120L16 84Q50 70 84 84L94 120Z" fill="#5a1a2a"/><path d="M38 76H62L58 94H42Z" fill="#c8a040"/>
      <path d="M50 30C38 30 33 44 34 58C35 74 43 84 50 86C57 84 65 74 66 58C67 44 62 30 50 30Z" fill="#5a7ab8"/>
      <path d="M36 46C24 40 18 52 20 72C24 62 30 56 36 58ZM64 46C76 40 82 52 80 72C76 62 70 56 64 58Z" fill="#4a6aa8" stroke="#e8e0d0" stroke-width="1.5"/>
      <path d="M36 36C34 20 42 14 46 30M64 36C66 20 58 14 54 30" fill="#4a6aa8"/>
      <ellipse cx="43" cy="58" rx="2.8" ry="1.6" fill="#111"/><ellipse cx="57" cy="58" rx="2.8" ry="1.6" fill="#111"/>
      <path d="M44 74q6 2 12 0" stroke="#2a3a6a" fill="none" stroke-width="1.4"/>`,
    tarkin: `
      <rect width="100" height="120" fill="#0b0d10"/>
      <path d="M6 120L16 88Q50 76 84 88L94 120Z" fill="#5b6168"/>
      <rect x="20" y="96" width="14" height="6" fill="#c33"/><rect x="22" y="104" width="10" height="3" fill="#36c"/><rect x="22" y="108" width="10" height="3" fill="#cc3"/>
      <path d="M40 80h20v12H40z" fill="#5b6168"/>
      <path d="M50 32C40 32 35 44 36 60C37 76 44 88 50 90C56 88 63 76 64 60C65 44 60 32 50 32Z" fill="#d2b8a0"/>
      <path d="M36 50C36 34 44 28 52 28C60 28 66 36 64 50C62 40 58 36 50 36C42 36 38 42 36 50Z" fill="#a8a8a8"/>
      <path d="M40 66q3 4 3 10M60 66q-3 4-3 10M42 56h6M52 56h6" stroke="#8a6a5a" fill="none"/>
      <ellipse cx="45" cy="59" rx="2.4" ry="1.4" fill="#335"/><ellipse cx="55" cy="59" rx="2.4" ry="1.4" fill="#335"/>
      <path d="M45 80h10" stroke="#7a5a4a"/>`,
    thrawn: `
      <rect width="100" height="120" fill="#08080c"/>
      <path d="M6 120L16 88Q50 76 84 88L94 120Z" fill="#e8e8ec"/>
      <rect x="20" y="96" width="14" height="6" fill="#c8a040"/><rect x="66" y="94" width="12" height="12" fill="#c8a040"/>
      <path d="M40 80h20v12H40z" fill="#e0e0e6"/>
      ${face('#4a6ab0')}
      <path d="M32 54C32 36 42 28 52 28C62 28 70 38 68 54C66 42 60 36 50 36C40 36 34 44 32 54Z" fill="#111"/>
      <ellipse cx="43" cy="60" rx="3.6" ry="2" fill="#ff2a2a"/><ellipse cx="57" cy="60" rx="3.6" ry="2" fill="#ff2a2a"/>
      <path d="M45 76q5 1 10 0" stroke="#1a2a5a" fill="none" stroke-width="1.3"/>`,
    krennic: `
      <rect width="100" height="120" fill="#0b0b0e"/>
      <path d="M2 120L12 84Q50 70 88 84L98 120Z" fill="#f0f0f0"/><path d="M30 120L36 88H64L70 120Z" fill="#e8e8ea"/>
      <path d="M40 78h20v14H40z" fill="#e0e0e4"/>
      ${face('#dcc0a4')}
      <path d="M33 54C33 36 42 29 51 29C61 29 68 38 67 54C64 43 58 38 50 38C42 38 37 44 33 54Z" fill="#7a7a80"/>
      <ellipse cx="43" cy="60" rx="2.6" ry="1.6" fill="#335"/><ellipse cx="57" cy="60" rx="2.6" ry="1.6" fill="#335"/>
      <path d="M44 75q6 3 12 0" stroke="#7a5a4a" fill="none"/>`,
    officer2: `
      <rect width="100" height="120" fill="#0d0a0a"/>
      <path d="M6 120L16 86Q50 72 84 86L94 120Z" fill="#3a1418"/><path d="M42 78H58L56 100H44Z" fill="#8a6a30"/>
      ${face('#d8bca0')}
      <path d="M33 52C34 36 42 30 51 30C60 30 67 37 67 52C63 42 58 39 50 39C42 39 37 43 33 52Z" fill="#2a1a14"/>
      <ellipse cx="43" cy="60" rx="2.8" ry="1.4" fill="#211"/><ellipse cx="57" cy="60" rx="2.8" ry="1.4" fill="#211"/>
      <path d="M43 74q7 4 14 0" stroke="#6a4a3a" fill="none"/>`,
  };
  function portrait(kind) {
    return `<svg viewBox="0 0 100 120" class="portrait">${P[kind] || P.sith}</svg>`;
  }
  return { portrait };
})();
