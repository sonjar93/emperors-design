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
  };
  function portrait(kind) {
    return `<svg viewBox="0 0 100 120" class="portrait">${P[kind] || P.sith}</svg>`;
  }
  return { portrait };
})();
