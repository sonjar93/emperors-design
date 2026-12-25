'use strict';
/* ====== ゲーム状態とロジック（第2版） ====== */
const SAVE_KEY = 'emperors_design_save_v2';
let S = null;
let busy = false;

const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const clamp100 = v => Math.max(0, Math.min(100, Math.round(v)));
const yearStr = y => y <= 0 ? `${-y} BBY` : `${y} ABY`;

function newState() {
  const people = Object.entries(PEOPLE).map(([id, d]) => ({
    id, name: d.name, darth: d.darth || d.name, kind: d.kind, portrait: d.portrait, bio: d.bio,
    s: { force: 0, command: 0, politics: 0, intrigue: 0, tech: 0, ...d.s }, loyalty: d.loyalty, ambition: d.ambition, susc: d.susc || 0,
    status: 'hidden', role: null, post: null, directive: 'auto', lastAction: '─', lastMission: null, back: 0, plotting: false,
    rank: d.rank || 1, merit: 0,
  }));
  return {
    year: -32, month: 1, mabs: 0, apProg: 0, age: 52, turn: 1, apMax: 4, ap: 4,
    res: { credits: 80, support: 30, fear: 5, military: 5, intel: 20, darkside: 60, health: 100, exposure: 10 },
    flags: {}, anakin: { corruption: 0 }, separatists: 5,
    jedi: { count: 10000, masters: [
      { id: 'yoda', name: 'ヨーダ', power: 96, alive: true, found: true, loc: 'coruscant' },
      { id: 'obiwan', name: 'オビ＝ワン・ケノービ', power: 84, alive: true, found: true, loc: 'coruscant' }] },
    rebels: { active: false, strength: 0, base: 'yavin', baseFound: false, crushed: false, anger: 0 },
    ds: { progress: 0 }, ds2: { progress: 0 },
    budget: 'civil', doctrine: null, brokeYears: 0,
    planets: PLANETS.map(p => ({ ...p })),
    factions: FACTIONS.map(f => ({ id: f.id, name: f.name, rel: f.rel, treaty: false })),
    people, heir: null,
    seen: {}, cooldown: {}, queue: [],
    reports: [], log: [], guarded: null, over: false, cause: null, recruited: 0,
    guards: [], guardSeq: 0,
    troops: { emperor: 0 }, walkers: { atst: 0, atat: 0 }, captives: 0, inqCorps: 0,
    rightHand: { id: null, goal: 'power' }, exegol: { started: false, progress: 0 },
    ships: { designs: [], queue: [], shuttle: {}, seq: 0, seeded: {} }, newDesigns: [], debt: 0, shipDiscount: 0,
    depts: [], deptSeq: 0, org: { supreme: null, free: 0 }, isd: 0, quality: 0, newEmperor: null,
  };
}
function initPeople() {
  const m = P('maul'); m.status = 'active'; m.role = 'apprentice'; m.wasApprentice = true;
  P('amedda').status = 'candidate'; P('pestage').status = 'candidate';
  for (let i = 0; i < 2; i++) { const g = makeGuard(0); g.skill = R(44, 58); g.assign = 'emperor'; S.guards.push(g); }
}

/* ====== 階級 ====== */
function rankNameOf(r) { return (S.flags.empire ? RANKS.empire : RANKS.republic)[Math.max(0, Math.min(RANKS.TOP, r))]; }
function isNewEmp(p) { return !!p && S.newEmperor === p.id; }
function rankName(p) { return isNewEmp(p) ? '銀河皇帝' : p.kind === 'force' && !S.flags.empire ? `影の位階${p.rank}` : rankNameOf(p.rank); }
function rankCount(r) { return S.people.filter(p => p.role && p.status !== 'dead' && p.rank === r && !isNewEmp(p)).length; }
function rankFull(r) { const l = RANKS.limit[r]; return l != null && rankCount(r) >= l; }
/* 役職・部署・帝位のいずれかに就いている（＝表で働く臣下） */
function holdsOffice(p) { return !!(p.post || deptOf(p) || isNewEmp(p)); }
/* シスは帝国樹立まで影で働く：表の地位（役職・護衛・直属部隊）を持てない */
function inShadow(p) { return p.kind === 'force' && !S.flags.empire; }
function setRank(p, r) {
  r = Math.max(1, Math.min(RANKS.TOP, r));
  p.rank = r; p.merit = Math.max(p.merit, RANKS.merit[Math.min(r, RANKS.AUTO_MAX)] || 0);
  if (typeof guardCleanup === 'function' && S.guards) { guardCleanup(); troopCleanup(); }
}
/* 功績を積み、一定に達すれば自動で昇進（最高位は皇帝の任命のみ） */
function gainMerit(p, n, rep) {
  if (!p || !p.role) return;
  p.merit = (p.merit || 0) + n;
  while (p.rank < RANKS.AUTO_MAX && p.merit >= RANKS.merit[p.rank + 1] && !rankFull(p.rank + 1)) {
    p.rank++; p.loyalty = clamp100(p.loyalty + 5);
    const msg = `▲ ${dn(p)}は功績により<b>${rankName(p)}</b>へ昇進した`;
    if (rep) rep.push(msg); else (S.promos = S.promos || []).push(msg);
  }
}
function nextMerit(p) { return p.rank < RANKS.AUTO_MAX ? RANKS.merit[p.rank + 1] : null; }
/* 皇帝の権限による任意の昇進・降格 */
function imperialRank(p, d) {
  const r = Math.max(1, Math.min(RANKS.TOP, p.rank + d));
  if (r === p.rank || isNewEmp(p)) return null;
  if (r > p.rank && rankFull(r)) return 'full';
  const up = r > p.rank; setRank(p, r);
  if (up) { p.loyalty = clamp100(p.loyalty + 6); p.ambition = clamp100(p.ambition + 4); }
  else { p.loyalty = clamp100(p.loyalty - 12); p.ambition = clamp100(p.ambition + 8); p.merit = RANKS.merit[Math.min(r, RANKS.AUTO_MAX)] || 0; }
  log(`【階級】陛下は${dn(p)}を${rankName(p)}に${up ? '昇進' : '降格'}させた`, up ? 'grand' : '');
  return up;
}

/* ====== 直属部隊 ====== */
function troopCap(owner) { if (owner === 'emperor') return S.flags.empire ? 400 : S.flags.clonesOrdered ? 100 : 0; const p = P(owner); if (isNewEmp(p)) return 120; return p && p.role && p.status !== 'dead' && !inShadow(p) && p.rank >= RANKS.TOP ? 60 : 0; }
function troopsOf(owner) { return (S.troops && S.troops[owner]) || 0; }
function troopHolders() { return S.people.filter(p => troopCap(p.id) > 0); }
function moveTroops(from, to, n) {
  n = Math.min(n, troopsOf(from), troopCap(to) - troopsOf(to));
  if (n <= 0) return 0;
  S.troops[from] -= n; S.troops[to] = troopsOf(to) + n; return n;
}
function troopCleanup() {
  for (const id of Object.keys(S.troops)) if (id !== 'emperor' && troopCap(id) <= 0 && S.troops[id] > 0) { const n = S.troops[id]; S.troops[id] = 0; S.troops.emperor = Math.min(troopCap('emperor'), troopsOf('emperor') + n); }
}
function troopTotal() { return Object.values(S.troops).reduce((a, b) => a + b, 0); }
/* 地上戦力＝兵＋ウォーカー（AT-STは兵3、AT-ATは兵10に相当） */
function walkers() { return S.walkers || (S.walkers = { atst: 0, atat: 0 }); }
function groundPower() { const w = walkers(); return troopTotal() + w.atst * 3 + w.atat * 10; }
function walkerCap() { return { atst: S.flags.empire ? 60 : 0, atat: S.flags.empire ? 24 : 0 }; }

/* ====== 近衛兵（ロイヤル・ガード） ====== */
const GUARD_A = ['カ', 'ヴォ', 'ザル', 'ドレ', 'ケス', 'ラン', 'トル', 'マル', 'ベイ', 'グラ', 'シェ', 'ノル', 'ハル', 'イェ', 'ロウ', 'ゼン'];
const GUARD_B = ['ディン', 'レク', 'ヴァン', 'ゴス', 'リス', 'ダル', 'セル', 'クス', 'ノア', 'ガン', 'ティス', 'ロン', 'メル', 'ヴィス'];
function guardTitle() { return S.flags.empire ? 'ロイヤル・ガード' : S.flags.chancellor ? '元老院衛兵' : '警護官'; }
/* 陛下の近衛兵の定員：時代とともに増える */
function empCap() { return S.flags.empire ? 10 : S.flags.emergency ? 6 : S.flags.chancellor ? 4 : 2; }
function guardsOf(owner) { return S.guards.filter(g => g.alive && g.assign === owner); }
/* 重要人物につけられる護衛の数は階級で決まる（影のシスは不可） */
function guardCapFor(p) { return !p || inShadow(p) ? 0 : isNewEmp(p) ? 10 : RANKS.guards[p.rank] || 0; }
/* 将官・提督には一般のトルーパーが自動で護衛につく */
function escortInfo(p) {
  if (!p || inShadow(p) || isNewEmp(p) || !holdsOffice(p) && p.role === 'official') return null;
  const n = RANKS.escort[p.rank] || 0; if (!n) return null;
  const elite = p.rank >= 4, war = S.flags.warStarted && !S.flags.empire;
  const name = S.flags.empire ? (elite ? '精鋭ストームトルーパー' : 'ストームトルーパー') : war ? (elite ? '精鋭クローン・トルーパー' : 'クローン・トルーパー') : (elite ? '精鋭警備兵' : '警備兵');
  const skill = (elite ? 44 : 30) + Math.round((S.quality || 0) / 3) + Math.round(secLevel() * 4);
  return { n, name, skill, power: Math.round(n * skill * 0.8) };
}
/* 部署の「要人警護」による警備の力 */
function secLevel() { return (S.depts || []).reduce((t, d) => t + (d.purposes.includes('security') && !d.halted ? deptPower(d, 'command') : 0), 0); }
function personCap() { return Math.max(0, ...guardable().map(guardCapFor)); }
function guardPower(owner) {
  const royal = guardsOf(owner).reduce((t, g) => t + g.skill * (0.6 + g.loyalty / 250), 0);
  const p = owner === 'emperor' ? null : P(owner), e = p ? escortInfo(p) : null;
  const vip = owner === 'emperor' || (p && (p.rank >= 5 || isNewEmp(p)));
  return Math.round(royal + (e ? e.power : 0) + (vip ? secLevel() * 12 : 0) + shuttleBonus(owner));
}
function makeGuard(lv) {
  return { id: 'g' + (++S.guardSeq), name: GUARD_A[R(0, GUARD_A.length - 1)] + GUARD_B[R(0, GUARD_B.length - 1)],
    skill: Math.min(99, R(40, 72) + lv), loyalty: R(60, 96), since: S.year, assign: null, alive: true };
}
function guardable() { return S.people.filter(p => p.role && (p.status === 'active' || p.status === 'wounded') && (p.role !== 'official' || holdsOffice(p)) && guardCapFor(p) > 0); }
function ownerName(o) { if (o === 'emperor') return '陛下'; if (!o) return '予備'; const p = P(o); return p ? dn(p) : '予備'; }
function assignGuard(g, owner) {
  if (owner === 'dismiss') { g.alive = false; g.assign = null; return null; }
  if (owner === 'emperor' && g.assign !== 'emperor' && guardsOf('emperor').length >= empCap()) return `陛下の${guardTitle()}は定員（${empCap()}人）に達している`;
  if (owner && owner !== 'emperor') {
    const p = P(owner), cap = guardCapFor(p);
    if (guardsOf(owner).filter(x => x !== g).length >= cap) return `${dn(p)}（${rankName(p)}）につけられる護衛は${cap}人まで`;
  }
  g.assign = owner || null; guardCleanup(); return null;
}
/* 守る相手がいなくなった・上限を超えた護衛は予備へ */
function guardCleanup() {
  const ok = new Set(guardable().map(p => p.id));
  for (const g of S.guards) if (g.alive && g.assign && g.assign !== 'emperor' && !ok.has(g.assign)) g.assign = null;
  for (const id of ok) { const cap = guardCapFor(P(id)); guardsOf(id).sort((a, b) => a.skill - b.skill).slice(0, Math.max(0, guardsOf(id).length - cap)).forEach(g => g.assign = null); }
  S.guards = S.guards.filter(g => g.alive);
}
/* 強い者から陛下へ、残りを重要人物へ配る */
function autoArrange() {
  const all = S.guards.filter(g => g.alive).sort((a, b) => b.skill - a.skill);
  all.forEach(g => g.assign = null);
  all.slice(0, empCap()).forEach(g => g.assign = 'emperor');
  const cap = personCap();
  const prio = guardable().sort((a, b) => score(b) - score(a));
  void cap;
  function score(p) { return (isNewEmp(p) ? 300 : 0) + p.rank * 15 + (S.heir === p.id ? 100 : 0) + (p.role === 'apprentice' ? 80 : p.role === 'agent' ? 40 : 0) + ({ military: 60, vice: 55, intel: 50, moff: 45, weapons: 40 }[p.post] || 0); }
  let rest = all.slice(empCap());
  for (let round = 0; round < 10 && rest.length; round++) for (const p of prio) { if (!rest.length) break; if (guardsOf(p.id).length <= round && round < guardCapFor(p)) rest.shift().assign = p.id; }
}
/* 護衛が倒れる */
function guardLoss(owner, n = 1) {
  const gs = guardsOf(owner).sort(() => Math.random() - .5).slice(0, n);
  gs.forEach(g => { g.alive = false; });
  guardCleanup();
  return gs.map(g => g.name).join('・');
}
/* 刺客：重要人物への暗殺未遂（護衛がいれば命を落としにくい） */
function hitAttempt(rep, scale = 1) {
  const ts = S.people.filter(p => p.role && p.status === 'active' && (p.role !== 'official' || holdsOffice(p)));
  if (!ts.length) return;
  const base = (S.flags.chancellor ? 0.1 : 0.03) + (S.rebels.active && !S.rebels.crushed ? 0.1 : 0) + (!S.flags.order66 && S.flags.chancellor ? 0.04 : 0);
  if (Math.random() > base * scale) return;
  const t = ts[R(0, ts.length - 1)];
  const foe = S.rebels.active && !S.rebels.crushed ? '反乱同盟の刺客' : !S.flags.order66 ? 'ジェダイの密偵' : '賞金稼ぎ';
  const atk = R(50, 100), gp = guardPower(t.id), gs = guardsOf(t.id);
  const def = (t.kind === 'force' ? t.s.force : t.s.command / 3) + gp / 1.4 + R(0, 30);
  const es = escortInfo(t);
  if (def >= atk + R(0, 20)) {
    if (!gs.length && es) { rep.push(`🛡 ${foe}が${dn(t)}を襲った。護衛の${es.name}が刺客を撃ち倒した`); return; }
    if (gs.length) { const g = gs.sort((a, b) => b.skill - a.skill)[0]; g.skill = Math.min(99, g.skill + 2); rep.push(`🛡 ${foe}が${dn(t)}を襲った。護衛の${guardTitle()}<b>${g.name}</b>が刺客を斬り伏せた（${g.name}の武勇 +2）`); }
    else rep.push(`${foe}が${dn(t)}を襲ったが、${dn(t)}は自ら刺客を退けた`);
    return;
  }
  if (!gs.length && es && Math.random() < 0.7) { rep.push(`🛡 ${foe}が${dn(t)}を襲撃！ 護衛の${es.name}数名が倒れたが、${dn(t)}は生き延びた（兵は補充された）`); return; }
  if (gs.length) { const n = guardLoss(t.id, 1); if (t.kind === 'force') { t.status = 'wounded'; t.back = S.year + 1; } rep.push(`🛡 ${foe}が${dn(t)}を襲撃！ 護衛の<b>${n}</b>が身を挺して盾となり、命を落とした。${dn(t)}は${t.kind === 'force' ? '負傷したが' : ''}生き延びた`); return; }
  if (t.kind === 'force' && Math.random() < 0.65) { t.status = 'wounded'; t.back = S.year + 1; rep.push(`⚠ ${foe}が${dn(t)}を襲撃！ ${dn(t)}は深手を負った（護衛がいれば防げたかもしれない）`); return; }
  kill(t); rep.push(`✝ ${foe}により<b>${dn(t)}</b>${t.post ? `（${POSTS[t.post].name()}）` : ''}が暗殺された……。護衛をつけていれば──`);
}

/* ---- 補助 ---- */
function add(k, v) {
  if (k === 'credits') S.res.credits = Math.max(0, Math.round(S.res.credits + v));
  else if (k === 'military') S.res.military = Math.max(0, Math.min(999, Math.round(S.res.military + v)));
  else S.res[k] = clamp100(S.res[k] + v);
  if (k === 'health') S.res.health = Math.min(S.res.health, maxHealth());
}
/* 老いによる健康の上限 */
function maxHealth() {
  if (S.flags && S.flags.reborn) return Math.max(0, Math.round(75 - (S.year - S.rebornYear) * 5));   // クローンの器は長くはもたない
  return Math.max(0, Math.min(100, Math.round(100 - Math.max(0, S.age - 60) * (S.flags.abdicated ? 2.6 : 3.2))));   // 譲位すれば政務の重荷が減る
}
let quietPops = false;
function fx(obj, pre = '') {
  const parts = [];
  for (const [k, v] of Object.entries(obj)) { add(k, v); parts.push(`${RES_NAMES[k]} ${v >= 0 ? '+' : ''}${v}`); }
  if (!quietPops && typeof UI !== 'undefined' && UI.pops) UI.pops(Object.entries(obj).map(([k, v]) => [`${RES_NAMES[k]} ${v >= 0 ? '+' : ''}${v}`, k === 'exposure' ? v <= 0 : v >= 0]));
  return (pre ? pre + ' ' : '') + `（${parts.join(' / ')}）`;
}
function hurt(n) { S.res.health = Math.max(0, S.res.health - n); if (S.res.health <= 0 && !S.cause) S.cause = 'wound'; }
function log(text, cls = '') { if (!text) return; S.log.push({ y: S.year, text, cls }); if (S.log.length > 400) S.log.shift(); }
function master(id) { return S.jedi.masters.find(m => m.id === id); }
function planet(id) { return S.planets.find(p => p.id === id); }
function planetName(id) { const p = planet(id); return p ? p.name : id; }
function livePlanets() { return S.planets.filter(p => !p.destroyed); }
function avgControl() { const l = livePlanets(); return l.reduce((s, p) => s + p.control, 0) / l.length; }
function lowestControl() { return livePlanets().slice().sort((a, b) => a.control - b.control)[0]; }

function titleNow() { return S.flags.exile ? (S.fo && S.fo.revealed ? 'ファイナル・オーダーの皇帝' : 'エグゼゴルの影の皇帝') : S.flags.abdicated ? '大帝（上皇）' : S.flags.empire ? '銀河皇帝' : S.flags.chancellor ? '最高議長' : '元老院議員'; }

/* ---- 人物 ---- */
function P(id) { return S.people.find(p => p.id === id); }
function act(id) { const p = P(id); return p && p.status === 'active' && p.role ? p : null; }
function dn(p) { return p.role === 'apprentice' || p.wasApprentice || p.id === 'anakin' ? p.darth : p.name; }
function apprentice() { return S.people.find(p => p.role === 'apprentice' && p.status === 'active'); }
function apprenticeAny() { return S.people.find(p => p.role === 'apprentice' && (p.status === 'active' || p.status === 'wounded')); }
function agents() { return S.people.filter(p => p.role === 'agent' && p.status === 'active'); }
function siths() { return S.people.filter(p => (p.role === 'apprentice' || p.role === 'agent') && p.status === 'active'); }
function officials() { return S.people.filter(p => p.role === 'official' && p.status === 'active'); }
function holder(post) { return S.people.find(p => p.post === post && p.status === 'active'); }
function inService() { return S.people.filter(p => p.role && p.status === 'active'); }
function kill(p) {
  p.status = 'dead'; p.post = null;
  if (S.heir === p.id) S.heir = null;
  if (S.rightHand && S.rightHand.id === p.id) S.rightHand.id = null;
  if (S.newEmperor === p.id) { S.newEmperor = null; S.flags.abdicated = false; log(`【復位】新皇帝${dn(p)}の死により、パルパティーンは再び帝位に就いた`, 'grand'); }
  if (S.org && S.org.supreme === p.id) S.org.supreme = null;
  if (S.guards) { guardCleanup(); troopCleanup(); }
}
/* シスとして迎える。弟子の座が空いていなければ手駒（予備）となる */
function recruitSith(id, role) {
  const p = P(id);
  if (role === 'apprentice' && apprenticeAny()) role = 'agent';
  p.status = 'active'; p.role = role; p.post = null; p.directive = 'auto';
  if (id === 'anakin') p.name = 'ダース・ベイダー';
  if (role === 'apprentice') { p.wasApprentice = true; return `<b>${p.darth}</b>が陛下の弟子となった。`; }
  return `<b>${p.name}</b>は暗黒面の手駒（弟子の予備）として陛下に仕えることとなった。`;
}
function promote(p) { p.role = 'apprentice'; p.wasApprentice = true; p.loyalty = clamp100(p.loyalty + 10); }

/* ---- 決闘 ---- */
function duel(a, m, mult) {
  const ap = a.s.force + R(0, 35) + (mult > 1 ? 5 : 0), mp = m.power + R(0, 35);
  if (ap >= mp) {
    if (m.id === 'luke' && S.flags.lukeCapture && a.id === 'anakin') {
      m.found = false; S.flags.lukeCaptured = true;
      return `★ ベイダーはルーク・スカイウォーカーを捕らえ、玉座の間へ連行した！`;
    }
    m.alive = false; a.s.force = Math.min(100, a.s.force + 2); add('fear', 5); gainMerit(a, 10);
    return `★ ${dn(a)}はジェダイ・マスター${m.name}を討ち果たした！（恐怖 +5）`;
  }
  m.found = false;
  if (mp - ap > 25 && Math.random() < 0.35) {
    if (guardsOf(a.id).length) { const n = guardLoss(a.id, 1); a.status = 'wounded'; a.back = S.year + 1; return `${dn(a)}は${m.name}に敗れ、止めを刺されかけた──だが護衛の<b>${n}</b>が身代わりとなって斃れ、${dn(a)}は負傷しつつも生還した`; }
    kill(a); return `✝ ${dn(a)}は${m.name}との決闘に敗れ、命を落とした……`;
  }
  a.status = 'wounded'; a.back = S.year + 1;
  return `${dn(a)}は${m.name}に敗れて負傷し、${m.name}は再び姿を消した`;
}

/* ---- シスの自律行動AI ---- */
function need(k, a) {
  switch (k) {
    case 'hunt':
      if (!S.flags.order66) return a.id === 'maul' ? 22 : 2;
      return S.jedi.masters.some(m => m.alive && m.found) ? 95 : S.jedi.count > 0 ? 55 + Math.min(30, S.jedi.count / 3) : 6;
    case 'rebels': return S.rebels.active && !S.rebels.crushed ? 30 + S.rebels.strength : 0;
    case 'politics': return (S.flags.empire ? 12 : 28) + Math.max(0, 65 - S.res.support) / 2;
    case 'separatists': return 60;
    case 'war': return 20 + S.separatists / 2;
    case 'conquer': return 18 + Math.max(0, 60 - avgControl()) / 2;
    case 'intel': return (S.flags.order66 && S.jedi.masters.some(m => m.alive && !m.found) ? 40 : 8) + (S.rebels.active && !S.rebels.baseFound && !S.rebels.crushed ? 30 : 0);
    case 'guard': return S.res.health < 35 ? 55 : 8;
    case 'train': return 10 + a.ambition / 6;
  }
  return 0;
}
const APT = { hunt: 'force', rebels: 'force', politics: 'politics', separatists: 'politics', war: 'command', conquer: 'command', intel: 'intrigue', guard: 'force', train: 'force' };
function missionsFor(a) { return Object.keys(MISSIONS).filter(k => MISSIONS[k].avail(a)); }
function autoPick(a) {
  let best = 'train', bs = -1;
  for (const k of missionsFor(a)) {
    const sc = need(k, a) * (0.4 + a.s[APT[k]] / 100) * (0.75 + Math.random() * 0.5);
    if (sc > bs) { bs = sc; best = k; }
  }
  return best;
}
function actSith(a) {
  if (S.guarded === a.id) S.guarded = null;
  let mission, ordered = false, pre = '';
  const avail = missionsFor(a);
  if (a.directive && a.directive !== 'auto' && avail.includes(a.directive)) {
    if (a.loyalty < 25 && Math.random() < 0.5) { mission = autoPick(a); pre = `⚠ ${dn(a)}は陛下の勅命を無視し、独断で動いた：`; a.ambition += 3; }
    else { mission = a.directive; ordered = true; pre = '【勅命】'; }
  } else {
    const rh = rightHand(), gm = rh && rh !== a && GOALS[S.rightHand.goal].mission();
    if (gm && avail.includes(gm) && Math.random() < 0.7) { mission = gm; pre = `【${dn(rh)}の指図】`; }
    else { mission = autoPick(a); pre = '【自律】'; }
  }
  const tb = ['rebels', 'war', 'conquer', 'hunt'].includes(mission) ? 1 + troopsOf(a.id) / 100 : 1;
  const mult = (ordered ? 1.2 : 1.0) * (a.role === 'agent' ? 0.7 : 1) * tb;
  let res = MISSIONS[mission].run(a, mult);
  if (inShadow(a) && a.id !== 'dooku' && ['politics', 'conquer', 'separatists'].includes(mission)) { add('exposure', 2); res = '（影から）' + res + '（疑念 +2）'; }
  a.lastMission = mission;
  a.lastAction = `${MISSIONS[mission].name}${ordered ? '（勅命）' : pre.includes('指図') ? '（右腕の指図）' : '（自律）'}`;
  if (ordered) a.loyalty = clamp100(a.loyalty + 1); else a.ambition = clamp100(a.ambition + 1);
  gainMerit(a, ordered ? 2 : 1);
  return pre + res;
}

/* ---- 人事の効果 ---- */
function postEffects(rep) {
  const v = holder('vice'), i = holder('intel'), m = holder('military'), w = holder('weapons'), f = holder('moff');
  const out = [];
  if (v) { const sp = Math.round(v.s.politics / 35), cr = Math.round(v.s.politics / 8); add('support', sp); add('credits', cr); out.push(`${POSTS.vice.name()}${v.name}：支持 +${sp} / クレジット +${cr}`); }
  if (i) { const k = Math.round(i.s.intrigue / 14); add('intel', k); if (!S.flags.order66) add('exposure', -Math.round(i.s.intrigue / 40)); out.push(`${POSTS.intel.name()}${i.name}：諜報 +${k}`); }
  if (m && POSTS.military.avail()) { const k = Math.round(m.s.command / 25); add('military', k); out.push(`${POSTS.military.name()}${m.name}：軍事力 +${k}`); }
  if (w && POSTS.weapons.avail()) {
    const k = Math.round(w.s.tech / 18);
    if (S.flags.ds === 1) { S.ds.progress = Math.min(100, S.ds.progress + k); out.push(`兵器開発局長${w.name}：デス・スター建造 +${k}%`); }
    else if (S.flags.ds2 === 1) { S.ds2.progress = Math.min(100, S.ds2.progress + k); out.push(`兵器開発局長${w.name}：第二デス・スター建造 +${k}%`); }
    else add('military', 1);
  }
  if (f && POSTS.moff.avail()) {
    livePlanets().sort((a, b) => a.control - b.control).slice(0, 2).forEach(p => p.control = Math.min(100, p.control + Math.round(f.s.command / 15)));
    if (S.rebels.active && !S.rebels.crushed) S.rebels.strength = Math.max(0, S.rebels.strength - Math.round(f.s.command / 40));
    out.push(`グランド・モフ${f.name}：辺境の支配を強化`);
  }
  S.people.filter(p => p.post && p.status === 'active').forEach(p => { p.ambition = clamp100(p.ambition + 1); gainMerit(p, 1 + Math.round(p.s[POSTS[p.post].stat] / 30), rep); });
  if (out.length) rep.push('【人事】' + out.join('／'));
}
function militaryBonus() { const m = holder('military'); return (m ? m.s.command / 4 : 0) + (S.quality || 0) / 2; }

/* ---- 外交 ---- */
function fdef(id) { return FACTIONS.find(f => f.id === id); }
function fac(id) { return S.factions.find(f => f.id === id); }
function rel(id, v) { const f = fac(id); if (f) f.rel = clamp100(f.rel + v); }
function factionTick(rep) {
  const out = [];
  for (const f of S.factions) {
    const d = fdef(f.id);
    if (S.doctrine === 'alliance') f.rel = clamp100(f.rel + 2);
    if (S.doctrine === 'fear') f.rel = clamp100(f.rel - 1);
    // 関係は放っておけば元の水準へ戻っていく
    const base = fdef(f.id).rel; if (f.rel > base + 10 && Math.random() < 0.6) f.rel -= 2;
    if (f.treaty && f.rel < 40) { f.treaty = false; out.push(`⚠ ${d.name}は条約を破棄した`); }
    if (f.treaty || f.rel >= 70) {
      ({ trade: () => add('credits', 15), bank: () => add('credits', 20), hutt: () => { add('intel', 4); add('credits', 5); },
        kuat: () => { add('military', 4); if (S.flags.ds === 1) S.ds.progress += 3; if (S.flags.ds2 === 1) S.ds2.progress += 3; },
        wookiee: () => { add('military', 2); planet('kashyyyk').control = Math.min(100, planet('kashyyyk').control + 3); },
        mon: () => add('military', 3) })[f.id]();
      out.push(`${d.name}（${f.treaty ? '同盟' : '友好'}）：${d.ally}`);
    } else if (f.rel <= 20) {
      if (f.id === 'bank') add('credits', -10);
      else if (f.id === 'kuat') add('military', -3);
      else if (S.rebels.active && !S.rebels.crushed) S.rebels.strength += f.id === 'hutt' || f.id === 'trade' ? 2 : 3;
      else if (!S.flags.warStarted && !S.flags.empire) S.separatists = Math.min(100, S.separatists + 2);
      out.push(`⚠ ${d.name}（敵対）：${d.hostile}`);
    }
  }
  if (out.length) rep.push('【外交】' + out.join('／'));
}

/* ---- 謀反 ---- */
function drift(rep) {
  const sith = siths();
  const ap = apprentice();
  for (const a of inService()) {
    if (a.role === 'agent' && ap) a.ambition += 1;          // 弟子の座を渇望する
    if (S.heir === a.id) a.loyalty += 1;
    if (a.role !== 'official' && a.s.force > 92) a.ambition += 1;
    a.loyalty = clamp100(a.loyalty); a.ambition = clamp100(a.ambition);
    for (const k in a.s) a.s[k] = Math.max(0, Math.min(100, a.s[k]));
    const diff = a.ambition - a.loyalty;
    const dangerous = a.role !== 'official' || a.post;
    if (dangerous && !a.plotting && diff >= 30 && Math.random() < (diff - 20) / 100 && !S.queue.some(q => q.id === a.id)) S.queue.push({ type: 'betrayal', id: a.id });
  }
  void sith;
}
function plotStrike(a) {
  a.plotting = false;
  if ((a.role === 'official' && !isNewEmp(a)) || (a.post && troopsOf(a.id) >= 20 && a.kind !== 'force')) {
    if ((a.post === 'military' && a.s.command >= 65) || troopsOf(a.id) >= 20) {
      const g = S.guarded ? act(S.guarded) : apprentice();
      const chance = 0.35 + S.res.fear / 400 + (g ? g.s.force / 250 : 0) + (S.res.darkside / 400) + guardPower('emperor') / 900 + troopsOf('emperor') / 250 - troopsOf(a.id) / 200;
      if (Math.random() < chance) { kill(a); add('military', -15); return `✝ ${a.name}が軍を率いて宮殿を包囲した！ しかし${g ? dn(g) + 'と' : ''}${guardTitle()}が反乱を鎮圧し、${a.name}は処刑された（軍事力 -15）。`; }
      S.over = true; S.cause = 'coup'; S.traitor = a.name; S.traitorId = a.id; return `${a.name}の軍が宮殿を制圧した──`;
    }
    kill(a); add('credits', -40); add('intel', -10);
    return `⚠ ${a.name}は機密と国庫の金を持ち出して逃亡した（クレジット -40 / 諜報 -10）。`;
  }
  // 陛下がその者につけていた護衛は、陛下への忠誠から謀反を阻もうとする
  const watch = guardsOf(a.id).filter(x => x.loyalty >= 70);
  if (watch.length && Math.random() < 0.25 * watch.length) {
    const n = guardLoss(a.id, 1); a.status = 'wounded'; a.back = S.year + 2; a.plotting = false;
    return `🛡 ${dn(a)}が謀反に動いた瞬間、陛下がつけていた護衛の<b>${n}</b>が主に刃を向けて阻んだ。${n}は斃れたが、${dn(a)}は深手を負い、企ては潰えた`;
  }
  const eg = guardsOf('emperor');
  if (eg.length) {
    const gp = guardPower('emperor');
    if (Math.random() < gp / (gp + a.s.force * 2.2)) {
      const lost = Math.random() < 0.6 ? guardLoss('emperor', Math.min(eg.length, R(1, 2))) : '';
      if (Math.random() < 0.5) { kill(a); return `🛡 ${dn(a)}が玉座へ迫った！ ${guardTitle()}が立ちはだかり、謀反人を討ち取った${lost ? `（${lost}が殉職）` : ''}`; }
      a.status = 'wounded'; a.back = S.year + 2; a.loyalty = Math.max(0, a.loyalty - 10);
      return `🛡 ${dn(a)}が玉座へ迫ったが、${guardTitle()}に阻まれて手傷を負い退いた${lost ? `（${lost}が殉職）` : ''}`;
    }
  }
  const g = S.guarded && S.guarded !== a.id ? act(S.guarded) : null;
  if (g) {
    if (g.s.force + R(0, 30) >= a.s.force + R(0, 30)) { kill(a); g.loyalty += 6; return `✝ ${dn(a)}が謀反を起こしたが、護衛の${dn(g)}がこれを討ち果たした！`; }
    g.status = 'wounded'; g.back = S.year + 1;
  }
  const E = S.res.darkside + S.res.health / 3 + R(0, 40) + troopsOf('emperor') / 8, A = a.s.force + R(0, 40) + troopsOf(a.id) / 3;
  Sound.zap();
  if (E >= A) { kill(a); hurt(15); add('fear', 10); return `✝ ${dn(a)}が玉座を狙って襲いかかった！ 陛下はフォースの稲妻でこれを返り討ちにした（健康 -15 / 恐怖 +10）`; }
  S.over = true; S.cause = 'betrayed'; S.traitor = dn(a); S.traitorId = a.id;
  return `${dn(a)}の刃が陛下を貫いた──`;
}

/* ---- 1年の進行 ---- */
function income() {
  let v = 90 + Math.round(avgControl()) + Math.round(S.res.support / 8) + (S.flags.empire ? Math.round(S.res.fear / 10) : 0);
  if (S.doctrine === 'benevolent' || S.doctrine === 'militarism') v -= 10;
  if (S.doctrine === 'alliance') v += 5;
  if (S.flags.senateDissolved) v += 10;
  v += imperialTax();
  if (S.flags.centralBank) v += 15;
  if (S.inflation) v = Math.round(v * (1 - Math.min(60, S.inflation) / 150));
  if (S.flags.exile) v = Math.round(v * 0.5) + 20;   // 亡命中：シス・エターナルの献金と、帝国からの横流し
  return Math.max(5, v);
}
/* 帝国の税収：支配の行き届いた星系ほど多く納める */
function imperialTax() {
  if (!S.flags.empire) return 0;
  return Math.round(livePlanets().reduce((t, p) => t + p.control, 0) / 100 * 18);
}
/* 一年の収支の見込み（予算・近衛兵・直属部隊・艦隊・部署・国債） */
function fiscalOutlook() {
  const inc = income();
  const ng = S.guards ? S.guards.filter(g => g.alive).length : 0;
  const tt = typeof troopTotal === 'function' ? troopTotal() : 0;
  const ships = S.ships ? Math.round(S.ships.designs.reduce((t, d) => t + d.count * d.cost * SHIP_UPKEEP, 0)) : 0;
  const depts = (S.depts || []).reduce((t, d) => t + deptUpkeep(d.v), 0);
  const debt = Math.min(S.debt || 0, 180);
  const gu = (tt || walkers().atat || walkers().atst) ? Math.ceil(tt / 14) + walkers().atat + Math.ceil(walkers().atst / 3) : 0;
  const exp = 25 + ng * 2 + gu + ships + depts + debt;
  return { inc, exp, parts: { 予算: 25, 近衛兵: ng * 2, 地上部隊: gu, 艦隊: ships, 部署: depts, 国債: debt } };
}
function agingDecline() {
  const a = S.age;
  const base = a < 65 ? 0.8 : a < 75 ? 2 : a < 85 ? 3.5 : 6;
  return S.flags.reborn ? 0 : base * (1 - S.res.darkside / 250) + Math.random();
}
function appearTick(rep) {
  for (const p of S.people) {
    if (p.status !== 'hidden' || PEOPLE[p.id].eventOnly) continue;
    if (PEOPLE[p.id].appear && PEOPLE[p.id].appear()) {
      p.status = 'candidate';
      rep.push(p.kind === 'force' ? `★ 暗黒面の素質を持つ者が現れた：<b>${p.name}</b>（「シスの系譜」から引き入れられます）` : `★ 有能な人材が頭角を現した：<b>${p.name}</b>（「人事」から登用できます）`);
    }
  }
}
const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
/* シスと部署は、それぞれ決まった月に1年分の働きをする */
function sithMonth(a) { let h = 0; for (const c of a.id) h += c.charCodeAt(0); return h % 12 + 1; }
function deptMonth(d) { return (parseInt(d.id.slice(1), 10) * 5) % 12 + 1; }
function apRate() { return (S.apMax + 2) / 12; }   // 年に（最大数＋2）回ぶん溜まる
function monthsToAp() { return S.ap >= S.apMax ? 0 : Math.ceil((1 - (S.apProg || 0)) / apRate()); }

/* ====== 時の流れ：ひと月ごとの処理 ======
   年に一度の仕事は月ごとに分散させる：1月＝会計年度・加齢、4月＝戦況と反乱、7月＝尋問と右腕、9月＝新皇帝、12月＝年の締め */
/* ====== 反乱軍の襲撃：帝国樹立後、反乱同盟がときおり星系を襲う ====== */
function rebelStrikeEvent() {
  const p = livePlanets().filter(x => x.id !== 'coruscant').sort(() => Math.random() - .5)[0];
  const space = Math.random() < 0.5;
  const foe = Math.round(10 + S.rebels.strength * 0.6 + R(0, 20));
  const fleetP = fleetPower() / 2.5 + S.res.military / 5 + militaryBonus(), groundP = groundPower() / 2 + S.res.military / 5 + militaryBonus();
  const odds = v => v >= foe + 15 ? '優勢' : v >= foe - 10 ? '五分' : '劣勢';
  const fight = async (kind) => {
    const mine = (kind === 'space' ? fleetP : groundP) + R(0, 30), win = mine >= foe + R(0, 20);
    await siegeCine(p, { enemy: true, win, space: kind === 'space', ground: kind === 'ground', result: win ? `${p.name}、反乱軍を撃退` : `${p.name}、反乱軍に奪われる`, sub: kind === 'space' ? '艦隊決戦' : '地上戦' });
    if (win) { S.rebels.strength = Math.max(0, S.rebels.strength - R(4, 8)); p.control = Math.min(100, p.control + 8); S.rebels.battlesWon = (S.rebels.battlesWon || 0) + 1; return fx({ fear: 3 }, `${p.name}で反乱軍を撃退した（反乱勢力 減少）。`); }
    p.control = Math.max(0, p.control - 15); S.rebels.strength = Math.min(95, S.rebels.strength + 3);
    if (kind === 'space') { const d = S.ships.designs.filter(x => x.count && x.cat === 'sd')[0]; if (d) d.count = Math.max(0, d.count - Math.max(1, Math.ceil(d.count / 8))); }
    else { S.troops.emperor = Math.max(0, troopsOf('emperor') - 15); walkers().atst = Math.max(0, walkers().atst - 2); walkers().atat = Math.max(0, walkers().atat - 1); }
    return fx({ military: -5 }, `${p.name}での戦いに敗れた。`);
  };
  return { id: 'rebel_strike', portrait: 'rebel', speaker: '帝国軍司令部', title: space ? `反乱軍艦隊、${p.name}に出現` : `反乱軍、${p.name}に上陸`,
    text: space ? `反乱同盟の艦隊が${p.name}の軌道に現れ、帝国の補給艦隊を襲っています。<br>帝国艦隊：戦力 ${fleetPower()}（見込み：<b>${odds(fleetP)}</b>）` : `反乱軍の地上部隊が${p.name}に上陸し、帝国の拠点を攻めています。<br>地上部隊 ${troopTotal()}・AT-AT ${walkers().atat}・AT-ST ${walkers().atst}（見込み：<b>${odds(groundP)}</b>）`,
    choices: [
      { label: space ? '艦隊で迎え撃つ' : '地上部隊とウォーカーで迎え撃つ', desc: '勝てば反乱勢力を削る。負ければ艦か兵を失う', run: () => fight(space ? 'space' : 'ground') },
      { label: space ? '地上を固めて艦隊は温存する' : '艦隊の軌道爆撃で支援する', desc: space ? `${p.name}の支配 -6` : '艦隊の戦力で戦う（地上戦力が劣勢なときに）', run: () => space ? (p.control = Math.max(0, p.control - 6), `${p.name}の補給路は寸断された。`) : fight('space') },
    ] };
}
function musicAuto() {
  if (S.crisis) return 'crisis';
  if (!S.flags.chancellor) return 'republic';
  if (!S.flags.empire) return S.flags.warStarted && !S.flags.warEnded ? 'war' : 'intrigue';
  if (S.rebels.active && !S.rebels.crushed && S.rebels.strength >= 60) return 'war';
  if (S.exegol.started || S.res.darkside >= 90) return S.year % 2 ? 'darkside' : 'empire';
  return 'empire';
}
async function monthTick() {
  if (busy || S.over || S.ended) return;
  busy = true; quietPops = true;
  const rep = [];
  S.month = (S.month || 1) + 1; S.mabs = (S.mabs || 0) + 1;
  if (S.month === 1 || S.month === 7) Sound.refreshMusic();
  const newYear = S.month > 12; if (newYear) S.month = 1;
  const M = S.month;
  // 勅命は時とともに溜まる
  if (S.ap < S.apMax) { S.apProg = (S.apProg || 0) + apRate(); if (S.apProg >= 1) { S.apProg -= 1; S.ap++; rep.push(`勅命が1つ溜まった（${S.ap}/${S.apMax}）`); } } else S.apProg = 0;
  guardCleanup();
  if (newYear) {
    S.year++; S.age++; S.turn++;
    S.res.health = Math.max(0, Math.min(maxHealth(), S.res.health - agingDecline()));
    if (S.res.health <= 0 && !S.cause) S.cause = 'age';
    if (S.flags.reborn && maxHealth() <= 0) { S.res.health = 0; S.cause = 'age'; }
  }
  for (const a of S.people) if (a.status === 'wounded' && S.year >= a.back) { a.status = 'active'; rep.push(`${dn(a)}が療養から復帰した`); }
  for (const a of siths()) if (a.status === 'active' && sithMonth(a) === M) rep.push(actSith(a));
  for (const a of inService()) if (a.plotting && Math.random() < 1 / 6) { rep.push(plotStrike(a)); if (S.over) break; }
  if (!S.over) {
    hitAttempt(rep, 1 / 12);
    shipTick(rep); debtTick(rep);
    if (newYear) {   // 会計年度
      postEffects(rep);
      factionTick(rep);
      if (S.inflation) { S.inflation = Math.max(0, S.inflation - 6); }
      const inc = income(), tax = imperialTax(); add('credits', inc); rep.push(`歳入 +${inc}${tax ? `（うち帝国の税収 ${tax}）` : ''}`);
      if (S.flags.empire && S.res.support < 40) { const g = S.res.support < 20 ? 4 : 2; add('support', g); rep.push(`民は帝国の秩序に慣れていく（支持 +${g}）`); }
      const B = BUDGETS[S.budget];
      if (S.res.credits >= 25) { S.res.credits -= 25; rep.push('予算執行：' + B.apply()); S.brokeYears = 0; }
      else if (S.flags.chancellor && !S.flags.exile) { S.brokeYears++; rep.push(`⚠ 国庫が尽き、予算も兵の給与も払えない（${S.brokeYears}年目）。3年続けば軍が反乱を起こす`); if (S.brokeYears >= 3) { S.over = true; S.cause = 'bankrupt'; } }
      else rep.push('⚠ クレジット不足のため予算方針は執行されなかった');
      if (S.doctrine === 'fear') { add('fear', 3); S.rebels.anger += 2; }
      if (S.doctrine === 'benevolent') add('support', 3);
      if (S.doctrine === 'militarism') { add('military', 4); add('fear', 1); }
      if (S.doctrine === 'alliance') add('fear', -1);
      if (S.flags.clonesOrdered && !S.flags.empire) add('military', S.flags.warStarted ? 3 : 2);
      if (S.flags.empire) add('military', 2);
      // 近衛兵の維持費と鍛錬
      const ng = S.guards.filter(g => g.alive).length;
      if (ng) {
        const up = ng * 2;
        if (S.res.credits >= up) { S.res.credits -= up; rep.push(`${guardTitle()}${ng}名の維持費 -${up}`); }
        else { S.guards.forEach(g => g.loyalty = Math.max(0, g.loyalty - 8)); rep.push(`⚠ ${guardTitle()}の俸給が払えない（忠誠 -8）`); }
        S.guards.forEach(g => { if (g.assign && S.year - g.since < 12 && Math.random() < 0.5) g.skill = Math.min(99, g.skill + 1); if (S.year - g.since >= 18 && Math.random() < 0.3) g.skill -= 2; });
        const old = S.guards.filter(g => g.alive && g.skill < 30); old.forEach(g => { g.alive = false; rep.push(`${guardTitle()}${g.name}が老いて退役した`); });
      }
      guardCleanup(); troopCleanup();
      // 直属部隊の維持費
      const tt = troopTotal();
      if (tt || walkers().atat || walkers().atst) { const up = Math.ceil(tt / 14) + walkers().atat + Math.ceil(walkers().atst / 3); if (S.res.credits >= up) { S.res.credits -= up; rep.push(`地上部隊${tt}・AT-AT ${walkers().atat}・AT-ST ${walkers().atst}の維持費 -${up}`); } else { S.troops.emperor = Math.max(0, troopsOf('emperor') - 10); rep.push('⚠ 直属部隊の維持費が払えず、兵が離散した'); } }
      shipUpkeep(rep);
      exileTick(rep);
      if (S.flags.empire && !S.flags.exile) {   // 部署がなくても、軍最高司令官が最低限の補充を行う
        const has = k => S.depts.some(d => !d.halted && d.purposes.includes(k)), mc = holder('military');
        const out = [];
        if (!has('navy') && !has('isd')) { const sd = bestDesign('sd'), ft = bestDesign('fighter'); if (sd) { sd.count += 1; out.push('SD +1'); } if (ft) { ft.count += 2; out.push('TIE +2個中隊'); } }
        if (!has('army') && !has('expand')) { const b = troopsOf('emperor'); S.troops.emperor = Math.min(troopCap('emperor'), b + 8); if (walkers().atst < walkerCap().atst) walkers().atst += 1; out.push(`兵 +${troopsOf('emperor') - b}・AT-ST +1`); }
        if (out.length) rep.push(`${mc ? '軍最高司令官' + dn(mc) : '帝国軍'}が最低限の補充を行った（${out.join('・')}）※「帝国宇宙軍」「帝国地上軍」部署を作れば大規模に自動増強される`);
      }
      imperialPolicies(rep);
      appearTick(rep);
      drift(rep);
      if (!/[?&]fast/.test(location.search)) UI.yearFlip(S.year - 1, S.year, S.age);
    }
    if (M === 4) {   // 戦況と反乱
      if (S.flags.warStarted && !S.flags.warEnded) {
        add('support', -1); S.jedi.count = Math.max(3000, S.jedi.count - R(200, 400));
        const d = 3 - Math.round((S.res.military + militaryBonus() + fleetPower() / 3) / 22);
        S.separatists = Math.max(0, Math.min(100, S.separatists + d));
        rep.push(`クローン戦争は続く（分離主義 ${S.separatists}：${d >= 0 ? '+' : ''}${d}）。前線でジェダイが消耗している`);
        if (S.separatists >= 100) { S.over = true; S.cause = 'warlost'; }
      }
      if (app_dooku_active() && !S.flags.warStarted && !S.flags.empire) S.separatists = Math.min(100, S.separatists + 2);
      if ((S.flags.inquisitors || S.inqCorps) && S.jedi.count > 0) {
        const k = Math.min(S.jedi.count, R(1, 3) + Math.round(S.inqCorps * 0.6)); const c = Math.round(k * R(10, 30) / 100);
        S.jedi.count -= k; S.captives += c; add('intel', Math.round(S.inqCorps / 3));
        rep.push(`尋問官部隊（${S.inqCorps}名）がジェダイ残党を狩った：死亡${k - c}名${c ? `・捕虜${c}名` : ''}`);
      }
      const it = holder('intel'); const iBonus = it ? it.s.intrigue / 4 : 0;
      if (S.flags.order66) {
        for (const m of S.jedi.masters) if (m.alive && !m.found && Math.random() < (S.res.intel + iBonus) / 320) {
          m.found = true; add('intel', -15); rep.push(`★ 諜報部はジェダイ・マスター${m.name}の潜伏先（${planetName(m.loc)}）を突き止めた！`);
        }
        const l = master('luke'); if (l && l.alive) l.power = Math.min(88, l.power + 5);
      }
      if (S.rebels.active && !S.rebels.crushed) {
        if (!S.rebels.baseFound && Math.random() < (S.res.intel + iBonus) / 300) { S.rebels.baseFound = true; add('intel', -15); rep.push(`★ 反乱軍の秘密基地は${planetName(S.rebels.base)}にあると判明した！`); }
        const g = 5 + (S.year - S.flags.empireYear) * 0.15 + Math.max(0, 50 - S.res.support) / 10 + S.rebels.anger / 8 + (S.res.fear < 30 ? 2 : 0)
          - (S.res.fear > (S.doctrine === 'fear' ? 50 : 60) ? (S.doctrine === 'fear' ? 3 : 1.5) : 0) - S.res.military / 70 - fleetPower() / 150;
        const d = Math.round(Math.max(S.rebels.strength < 30 ? 3 : -99, g) + R(-1, 2));   // 弱っても辺境で募兵は続く
        S.rebels.strength = clamp100(S.rebels.strength + d);
        livePlanets().forEach(p => { if (Math.random() < 0.25) p.control = Math.max(0, p.control - R(1, 4)); });
        rep.push(`反乱同盟の勢力：${S.rebels.strength}（${d >= 0 ? '+' : ''}${d}）`);
      }
    }
    if (M === 7) { captivesTick(rep); rightHandTick(rep);
    if (S.exegol.started && S.exegol.progress < 100) { const w = holder('weapons'); const k = 5 + (w ? Math.round(w.s.tech / 25) : 0); S.exegol.progress = Math.min(100, S.exegol.progress + k); rep.push(`エグゼゴル：不死の器 ${S.exegol.progress}%（+${k}）`); }
    }
    if (M === 9) newEmperorTick(rep);
    deptTick(rep, M);
    if (M === 12) {   // 年の締め
      if (S.flags.ds === 1) S.ds.progress = Math.min(100, S.ds.progress + 4);
      if (S.flags.ds2 === 1) S.ds2.progress = Math.min(100, S.ds2.progress + 4);
      if (!S.flags.order66) add('exposure', -2);
      add('fear', -1);
      S.rebels.anger = Math.max(0, S.rebels.anger - 3);
      const hostile = S.factions.filter(f => f.rel <= 20).length;
      if (S.flags.empire && !S.flags.exile && hostile >= 4 && S.res.support < 20) { S.over = true; S.cause = 'civilwar'; }
    }
    shipSeed(); seedSurvivors();
    if (S.flags.order66) for (const p of S.people) if (PEOPLE[p.id] && PEOPLE[p.id].jedi && (p.status === 'candidate' || p.status === 'hidden')) { if (p.status === 'candidate') rep.push(`✝ ジェダイ${p.name}はオーダー66で討たれた`); p.status = 'dead'; }
    if (S.promos && S.promos.length) { rep.push(...S.promos); S.promos = []; }
  }
  rep.filter(Boolean).forEach(r => log(r, 'rep'));
  quietPops = false;
  busy = false;
  UI.feed(rep.filter(Boolean));
  if (await checkEnd()) return;
  await monthEvents();
  UI.render(); save();
}
/* 旧来の「一年を終える」：12か月ぶん進める（テスト用） */
async function endTurn() { for (let i = 0; i < 12 && !S.over && !S.ended; i++) await monthTick(); }

/* 出来事はその場で起き、陛下の判断を仰ぐ（そのあいだ時は止まる） */
async function monthEvents() {
  const evs = [];
  while (S.queue.length && !evs.length) { const q = S.queue.shift(); if (q.type === 'betrayal') { const a = act(q.id); if (a) evs.push(betrayalEvent(a)); } }
  { const se = EVENTS.find(e => e.id === 'snap_election'); if (!evs.length && safeCond(se)) evs.push(se); }
  if (!evs.length && !S.flags.order66 && S.res.exposure >= 65 && S.res.exposure < 100 && (S.jediStrikeAt || -99) <= S.mabs - 18 && Math.random() < (S.res.exposure - 55) / 300) { S.jediStrikeAt = S.mabs; evs.push(jediStrikeEvent()); }
  if (!evs.length && S.flags.empire && !S.flags.exile && S.rebels.active && !S.rebels.crushed && S.rebels.strength >= 15 && (S.rebelStrikeAt ?? -99) <= S.mabs - 5 && Math.random() < 0.09 + S.rebels.strength / 900) { S.rebelStrikeAt = S.mabs; evs.push(rebelStrikeEvent()); }
  if (!evs.length) { const sc = EVENTS.filter(e => e.once && !S.seen[e.id] && safeCond(e)).sort((a, b) => (b.prio || 0) - (a.prio || 0))[0]; if (sc) evs.push(sc); }
  if (!evs.length && Math.random() < 0.07) {
    const pool = EVENTS.filter(e => !e.once && safeCond(e) && (S.cooldown[e.id] ?? -99) <= S.turn - 4);
    if (pool.length) { const e = pool[R(0, pool.length - 1)]; S.cooldown[e.id] = S.turn; evs.push(e); }
  }
  for (const ev of evs) { await runEvent(ev); if (S.over || S.res.health <= 0) { if (S.over && !S.cause) S.cause = 'fallen'; await checkEnd(); return; } }
  while (S.newDesigns && S.newDesigns.length) await announceDesign(S.newDesigns.shift());
}
function app_dooku_active() { return !!act('dooku'); }

async function checkEnd() {
  if (S.ended) return true;
  if (!S.over && S.rebels.active && S.rebels.strength >= 100 && canLastStand('rebels')) { S.over = true; S.cause = 'rebels'; }
  if (S.over && canLastStand(S.cause)) { if (await lastStand(S.cause)) return false; if (S.ended) return true; }
  if (S.over) { if (await tryRebirth(S.cause || 'fallen')) return false; await gameOver(S.cause || 'fallen'); return true; }
  if (S.res.health <= 0 || S.age >= 105) {
    const nat = S.cause === 'age' || S.age >= 105 || (!S.cause && S.age >= 85);
    if (await tryRebirth(nat ? 'age' : 'fallen')) return false;
    if (nat) await naturalDeath(); else await gameOver('fallen');
    return true;
  }
  if (S.rebels.active && S.rebels.strength >= 100 && !S.flags.exile) { await gameOver('rebels'); return true; }
  if (!S.flags.empire && S.res.support <= (S.flags.chancellor ? 5 : 0)) { await gameOver(S.flags.chancellor ? 'impeached' : 'ousted'); return true; }
  return false;
}

/* ---- イベント選択と実行 ---- */
function betrayalEvent(a) {
  const isOff = a.role === 'official';
  return { id: 'betray_' + a.id, portrait: a.portrait, speaker: '侍従官スライ・ムーア', title: isOff ? '臣下の不穏な動き' : '謀反の兆し',
    text: `陛下……<b>${dn(a)}</b>${isOff ? `（${POSTS[a.post] ? POSTS[a.post].name() : '臣下'}）` : ''}が密かに同志を集めております。${isOff && a.post === 'military' ? '軍を掌握し、クーデターを企てているのは明らかです。' : '御身の玉座を狙っているのは明らかです。'}<br>（忠誠 ${a.loyalty} / 野心 ${a.ambition}）`,
    choices: () => {
      const c = [];
      if (isOff) {
        c.push({ label: '逮捕・処刑する', desc: '恐怖 +6', run: () => { kill(a); return fx({ fear: 6 }, `${a.name}は処刑された。`); } });
        c.push({ label: '罷免して閑職に追いやる', desc: '野心 -20 / 役職を解く', run: () => { a.post = null; a.ambition -= 20; a.loyalty -= 5; if (S.heir === a.id) S.heir = null; return `${a.name}は役職を解かれた。`; } });
      } else {
        c.push({ label: '自ら粛清する', desc: '暗黒面と健康、そして稲妻の腕で勝負', run: async () => {
          const ls = await MG.lightning({ foe: dn(a), portrait: a.portrait, title: '謀反人の粛清' });
          const E = S.res.darkside + S.res.health / 3 + R(0, 40) + (ls - 0.5) * 60, A = a.s.force + R(0, 40);
          if (E >= A) { kill(a); return fx({ fear: 10 }, `陛下は${dn(a)}をフォースの稲妻で処断された。`); }
          hurt(35); a.loyalty += 10; a.ambition -= 15;
          return `${dn(a)}は逃れ、陛下は深手を負った（健康 -35）。${dn(a)}はひとまず矛を収めた。`;
        } });
      }
      c.push({ label: '褒賞で懐柔する', desc: 'クレジット -50 / 忠誠 +25 / 野心 -10', cond: () => S.res.credits >= 50, run: () => { a.loyalty += 25; a.ambition -= 10; return fx({ credits: -50 }, `${dn(a)}は満足げに跪いた。`); } });
      const o = siths().find(x => x !== a);
      if (o) c.push({ label: `${dn(o)}に始末させる`, desc: isOff ? '' : `武勇 ${o.s.force} 対 ${a.s.force}`, run: () => {
        if (isOff || o.s.force + R(0, 30) >= a.s.force + R(0, 30)) { kill(a); o.loyalty += 5; return `${dn(o)}は${dn(a)}を始末した。`; }
        kill(o); return `✝ ${dn(o)}は返り討ちに遭った……。${dn(a)}は牙を隠し直した。`;
      } });
      c.push({ label: '気づかぬふりをする', desc: '危険（護衛がいなければ…）', run: () => { a.plotting = true; return '陛下は沈黙を選んだ。……護衛を固めておくべきだろう。'; } });
      return c;
    } };
}
function pickEvents() {
  const out = [];
  while (S.queue.length && out.length < 2) {
    const q = S.queue.shift();
    if (q.type === 'betrayal') { const a = act(q.id); if (a) out.push(betrayalEvent(a)); }
  }
  const scripted = EVENTS.filter(e => e.once && !S.seen[e.id] && safeCond(e)).sort((a, b) => (b.prio || 0) - (a.prio || 0));
  for (const e of scripted) { if (out.length >= 3) break; out.push(e); }
  if (out.length < 2 && Math.random() < 0.6) {
    const pool = EVENTS.filter(e => !e.once && safeCond(e) && (S.cooldown[e.id] ?? -99) <= S.turn - 4);
    if (pool.length) { const e = pool[R(0, pool.length - 1)]; S.cooldown[e.id] = S.turn; out.push(e); }
  }
  return out;
}
const EXILE_EVENTS = new Set(['exile_jakku', 'first_order_founded', 'remnant_rivalry', 'starkiller', 'final_order_exile', 'exegol_ready', 'fo_kylo', 'exile_vessel', 'fo_rey']);
const EXILE_ACTIONS = new Set(['xyston', 'fo_fund', 'meditate', 'rest', 'seek', 'fo_recruit']);
const EXILE_PURPOSES = new Set(['xyston', 'unknown', 'eternal', 'darkside', 'intel']);
function safeCond(e) { if (S.flags.exile && !EXILE_EVENTS.has(e.id)) return false; try { return !!e.cond(); } catch (err) { return false; } }
function actionVisible(a) { if (S.flags.exile && !EXILE_ACTIONS.has(a.id)) return false; try { return !!a.show(); } catch (e) { return false; } }

async function runEvent(ev) {
  if (ev.once) { if (S.seen[ev.id]) return; S.seen[ev.id] = true; }
  if (ev.once && !safeCond(ev)) return;
  const body = typeof ev.text === 'function' ? ev.text() : ev.text;
  const list = (typeof ev.choices === 'function' ? ev.choices() : ev.choices).filter(c => !c.cond || c.cond());
  const speaker = typeof ev.speaker === 'function' ? ev.speaker() : ev.speaker;
  Sound.chime();
  const idx = await UI.modal({ portrait: ev.portrait, speaker, title: ev.title, body, choices: list });
  const res = await list[idx].run();
  if (res) {
    log(`【${ev.title}】${res}`, 'ev');
    if (!S.over) await UI.modal({ portrait: ev.portrait, speaker, title: ev.title, body: res, choices: [{ label: '下がってよい' }] });
  }
  UI.render();
}

async function startTurn() {
  UI.render();
  for (const ev of pickEvents().slice(0, 1)) {
    await runEvent(ev);
    if (S.over || S.res.health <= 0) { if (S.over && !S.cause) S.cause = 'fallen'; await checkEnd(); return; }
  }
  UI.render(); save();
}

/* ---- 人事の任命 ---- */
function postCandidates() { return S.people.filter(p => !isNewEmp(p) &&  (p.kind === 'official' && (p.status === 'candidate' || (p.status === 'active' && p.role === 'official'))) || (p.kind === 'force' && S.flags.empire && p.status === 'active' && (p.role === 'apprentice' || p.role === 'agent'))); }
function appoint(p, post) {
  const cur = holder(post); if (cur) cur.post = null;
  if (p.post) p.post = null;
  p.status = 'active'; if (p.kind !== 'force') p.role = 'official'; p.post = post; p.loyalty = clamp100(p.loyalty + 3);
}
async function personnelPrompt(posts) {
  for (const post of posts) {
    if (!POSTS[post].avail()) continue;
    const cands = postCandidates().filter(p => !p.post || p.post === post);
    if (!cands.length) continue;
    const st = POSTS[post].stat;
    const sorted = cands.sort((a, b) => b.s[st] - a.s[st]);
    const i = await UI.modal({ portrait: 'secretary', speaker: '侍従官スライ・ムーア', title: `人事：${POSTS[post].name()}`,
      body: `${POSTS[post].desc}<br>重視される能力：<b>${STAT_NAMES[st]}</b>`,
      choices: [...sorted.map(p => ({ label: `${dn(p)}　${STAT_NAMES[st]} ${p.s[st]}`, desc: `${rankName(p)}・忠誠 ${p.loyalty} / 野心 ${p.ambition}　─ ${p.bio}` })), { label: '空席のままにする' }] });
    if (i < sorted.length) { appoint(sorted[i], post); log(`【人事】${sorted[i].name}を${POSTS[post].name()}に任命`, 'grand'); }
  }
  UI.render();
}

/* ---- ルークと玉座の間 ---- */
async function lukeThrone() {
  const l = master('luke'); const v = act('anakin');
  S.flags.lukeCaptured = false;
  if (!l || !l.alive) return;
  const idx = await UI.modal({ portrait: 'luke', speaker: 'ルーク・スカイウォーカー', title: '玉座の間',
    body: '「お前の負けだ。父の中には、まだ善の心が残っている」<br><br>若きジェダイは陛下を睨みつけている。傍らには黒衣のベイダーが控えている。',
    choices: [
      { label: '誘惑する ──「怒りを解き放て。憎しみが力を与える」', desc: `成功率は暗黒面に依存${v ? '。失敗時はベイダーの忠誠が試される' : ''}` },
      { label: 'フォースの稲妻で処刑する', desc: v ? 'ベイダーの忠誠 -20 / 野心 +10' : '' },
      ...(v ? [{ label: '「父と子で戦え。勝者が余の弟子だ」', desc: `ベイダーの武勇 ${v.s.force} 対 ルーク ${l.power}` }] : []),
    ] });
  let res = '';
  if (idx === 0) {
    const ws = await MG.whisper({ name: 'ルーク・スカイウォーカー', portrait: 'luke', title: '怒りを解き放て' });
    const p = 0.22 + S.res.darkside / 300 + (S.rebels.crushed ? 0.12 : 0) + (ws - 0.5) * 0.3;
    if (Math.random() < p) {
      l.alive = false;
      if (v && v.role === 'apprentice') {
        res = '怒りに身を委ねたルークは、父の腕を斬り落とした。<br>';
        const j = await UI.modal({ portrait: 'emperor', speaker: '皇帝', title: '二人の掟', body: '「見事だ。……さあ、父に止めを刺し、その座に就くがよい」', choices: [{ label: 'ベイダーを討たせ、ルークを弟子とする' }, { label: 'ベイダーを生かし、ルークは手駒とする' }] });
        if (j === 0) { kill(v); res += 'ルークは父を斬り、陛下の前に跪いた。<br>' + recruitSith('luke', 'apprentice'); }
        else { res += recruitSith('luke', 'agent'); v.loyalty -= 10; }
      } else res = '怒りに身を委ねたルークは、陛下の前に跪いた。<br>' + recruitSith('luke', 'apprentice');
    } else {
      Sound.zap();
      res = '「私はジェダイだ。かつての父のように」<br>ルークはセーバーを投げ捨てた。陛下は怒りの稲妻を放った──';
      if (v && v.loyalty < 60) {
        if (S.res.darkside >= 95 && Math.random() < 0.35) { kill(v); l.found = false; hurt(40); res += '<br>ベイダーが陛下に掴みかかった！ 陛下は辛くも彼を退けたが、ルークは逃げ去った（ベイダー死亡／健康 -40）'; }
        else { S.over = true; S.cause = 'shaft'; res += '<br>そのとき、ベイダーが陛下を抱え上げた──'; }
      } else { l.alive = false; res += '<br>ベイダーは息子の叫びに背を向け、動かなかった。ルークは稲妻の中に斃れた。'; if (v) v.ambition -= 5; }
    }
  } else if (idx === 1) {
    await MG.lightning({ foe: 'ルーク・スカイウォーカー', portrait: 'luke', title: '処刑' }); l.alive = false; if (v) { v.loyalty -= 20; v.ambition += 10; }
    res = 'ルークは稲妻の中に斃れた。ベイダーは拳を握りしめたまま、動かなかった。';
  } else {
    if (v.s.force + R(0, 30) >= l.power + R(0, 30)) { l.alive = false; v.s.force += 3; res = 'ベイダーは息子を斬り伏せた。……仮面の奥の表情を知る者はいない。'; }
    else { kill(v); l.found = false; res = '✝ ルークは父の腕を斬り落とした。しかし止めは刺さず、ベイダーは息絶え、ルークは去った。'; }
  }
  log(`【玉座の間】${res}`, 'ev');
  if (!S.over) await UI.modal({ portrait: 'emperor', speaker: '皇帝', title: '玉座の間', body: res, choices: [{ label: '……' }] });
}

/* ====== 艦艇：設計・研究・発注・シャトル ====== */
const ROMAN = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ'];
function rateShip(d) { return Math.round(d.atk + d.def * 0.8 + d.spd * 0.4); }
function designsOf(cat) { return S.ships.designs.filter(d => d.cat === cat); }
function bestDesign(cat) { return designsOf(cat).sort((a, b) => rateShip(b) - rateShip(a))[0] || null; }
function design(id) { return S.ships.designs.find(d => d.id === id); }
function addDesign(base, count = 0) { const d = { id: 's' + (++S.ships.seq), cat: base.cat, name: base.name, atk: base.atk, def: base.def, spd: base.spd, cost: base.cost, months: base.months, count, since: S.year }; S.ships.designs.push(d); return d; }
function fleetPower() { return Math.round(S.ships.designs.reduce((t, d) => t + d.count * rateShip(d) * SHIP_CATS[d.cat].scale, 0) / 10); }
function shipCost(d, n) { return Math.round(d.cost * n * (1 - (S.shipDiscount || 0) / 100)); }
/* 時代が進むと既存の艦が配備される */
function shipSeed() {
  const sd = S.ships.seeded, seed = (k, n, f) => { if (!sd[k]) { sd[k] = true; const d = addDesign(SHIP_BASE[k], n); if (f) f(d); } };
  seed('theta', 1, d => { S.ships.shuttle.emperor = d.id; });
  if (S.flags.clonesOrdered) { seed('venator', 6); seed('arc170', 12); }
  if (S.flags.empire) { seed('isd1', 8); seed('tie1', 24); seed('lambda1', 2, d => { S.ships.shuttle.emperor = d.id; }); }
}
function nextName(best) {
  const m = best.name.match(/^(.*?)\s*Mk\.([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+|\d+)$/);
  const fam = m ? m[1] : best.name, cur = m ? (ROMAN.indexOf(m[2]) > 0 ? ROMAN.indexOf(m[2]) : +m[2]) : 1;
  let n = cur + 1; const used = new Set(S.ships.designs.map(d => d.name)), nm = k => `${fam} Mk.${ROMAN[k] || k}`;
  while (used.has(nm(n))) n++;
  return nm(n);
}
/* 研究：既存の最高を上回ったときだけ新型として報告 */
function researchShip(cat, m) {
  const best = bestDesign(cat), C = SHIP_CATS[cat];
  if (cat === 'ssd' && !best) {
    if (!S.flags.empire) return '帝国樹立前には着手できない';
    if (Math.random() < Math.min(0.8, m * 0.35)) { const d = addDesign(SHIP_BASE.ssd1); S.newDesigns.push(d.id); return `★ 新型旗艦「${d.name}」の設計が完成！`; }
    return '';
  }
  if (!best) return `基礎となる${C.name}がない`;
  const r = () => 1 + (Math.random() * (0.18 + 0.1 * m) - 0.12);
  const p = { cat, name: nextName(best), atk: Math.round(best.atk * r()), def: Math.round(best.def * r()), spd: Math.round(best.spd * r()), cost: Math.round(best.cost * (1 + Math.random() * 0.15)), months: best.months };
  if (rateShip(p) < rateShip(best) * 1.04) return '';
  const d = addDesign(p); S.newDesigns.push(d.id);
  return `★ 新型${C.name}「${d.name}」が完成！（総合 ${rateShip(best)}→${rateShip(d)}）`;
}
async function announceDesign(id) {
  const d = design(id); if (!d) return;
  const prev = designsOf(d.cat).filter(x => x !== d).sort((a, b) => rateShip(b) - rateShip(a))[0];
  const row = (k, n) => `<tr><td>${n}</td><td>${prev ? prev[k] : '─'}</td><td><b>${d[k]}</b></td></tr>`;
  Sound.fanfare && Sound.fanfare();
  const i = await UI.modal({ portrait: 'officer', speaker: '技術士官', title: `新型${SHIP_CATS[d.cat].name}の完成`,
    body: `「陛下、新型「<b>${d.name}</b>」の試作に成功しました。既存の艦を上回っております」<br><table class="cmp"><tr><th></th><th>${prev ? prev.name : '従来'}</th><th>新型</th></tr>${row('atk', '火力')}${row('def', '装甲')}${row('spd', '速度')}<tr><td>総合</td><td>${prev ? rateShip(prev) : '─'}</td><td><b>${rateShip(d)}</b></td></tr>${row('cost', '単価')}${row('months', '建造期間（月）')}</table>名称は「艦隊」タブで変えられます。`,
    choices: [{ label: '「艦隊」タブで命名・発注する' }, { label: '後で検討する' }] });
  if (i === 0) { UI.goTab('fleet'); UI.render(); }
}
function orderShips(id, n) {
  const d = design(id); if (!d || n < 1) return '発注数を選んでください';
  const c = shipCost(d, n); if (S.res.credits < c) return `クレジットが足りない（${c}必要）`;
  add('credits', -c); S.ships.queue.push({ id, n, left: d.months });
  log(`【発注】${d.name} ×${n}（${c}クレジット・${d.months}か月）`); return null;
}
function shipTick(rep) {
  for (const q of S.ships.queue) {
    if (--q.left > 0) continue;
    const d = design(q.id); if (!d) continue;
    d.count += q.n; rep.push(`★ ${d.name} ×${q.n}${SHIP_CATS[d.cat].unit}が就役した`);
    if (d.cat === 'ssd') { add('fear', 8); rep.push('巨大旗艦の威容に銀河が震えた（恐怖 +8）'); }
  }
  S.ships.queue = S.ships.queue.filter(q => q.left > 0);
}
const SHIP_UPKEEP = 0.02;   // 艦の年間維持費＝建造費の3%
function shipUpkeep(rep) {
  const up = Math.round(S.ships.designs.reduce((t, d) => t + d.count * d.cost * SHIP_UPKEEP, 0));
  if (!up) return;
  if (S.res.credits >= up) { add('credits', -up); rep.push(`艦隊の維持費 -${up}`); }
  else { const big = S.ships.designs.filter(d => d.count && d.cat !== 'shuttle').sort((a, b) => b.cost - a.cost)[0]; if (big) { big.count--; rep.push(`⚠ 艦隊の維持費が払えず、${big.name}1隻が退役した`); } }
}
function shuttleOwners() { return ['emperor', ...S.people.filter(p => p.status !== 'dead' && p.role && (isNewEmp(p) || p.rank >= 5) && !inShadow(p)).map(p => p.id)]; }
function shuttleBonus(owner) { const id = S.ships && S.ships.shuttle[owner]; const d = id && design(id); return d ? Math.round(d.def / 2 + d.spd / 4) : 0; }
function assignShuttle(owner, id) {
  if (!id) { delete S.ships.shuttle[owner]; return null; }
  const d = design(id), used = Object.entries(S.ships.shuttle).filter(([o, x]) => x === id && o !== owner).length;
  if (!d || used >= d.count) return `${d ? d.name : 'シャトル'}の空きがない（発注してください）`;
  S.ships.shuttle[owner] = id; return null;
}

function levyAmount() { return 40 + Math.round(S.res.support / 2) + (S.flags.empire ? Math.round(S.res.fear / 2) : 0); }
/* ====== 帝国時代の政策の毎年の効果 ====== */
function imperialPolicies(rep) {
  const out = [];
  if (S.flags.conscription) { add('military', 2); S.quality = Math.min(60, (S.quality || 0) + 1); S.rebels.anger += 1; out.push('徴兵：軍事力 +2・練度 +1'); }
  if (S.flags.wookieeLabor) { add('credits', 10); if (S.flags.ds === 1) S.ds.progress = Math.min(100, S.ds.progress + 3); if (S.flags.ds2 === 1) S.ds2.progress = Math.min(100, S.ds2.progress + 3); out.push('ウーキーの奴隷労働：クレジット +10・建造 +3%'); }
  if (S.flags.kyberMining && S.flags.ds === 1) { S.ds.progress = Math.min(100, S.ds.progress + 3); out.push('ジェダのカイバー：建造 +3%'); }
  if (S.flags.pora) { add('credits', 10); S.rebels.anger += 2; out.push('PORA：囚人労働 +10・反乱の怒り +2'); }
  if (S.flags.chainCodes) { add('credits', 8); add('intel', 2); out.push('チェーンコード：クレジット +8・諜報 +2'); }
  if (S.flags.ilumMining && S.flags.ds === 1) { S.ds.progress = Math.min(100, S.ds.progress + 3); out.push('イラムのカイバー：建造 +3%'); }
  if (S.flags.tarkinDoctrine) { add('fear', 2); S.rebels.anger += 1; out.push('ターキン・ドクトリン：恐怖 +2'); }
  if (S.flags.huttPact) { add('credits', 6); out.push('ハットとの協定：クレジット +6'); }
  if (S.flags.igbc) { add('credits', 8); out.push('銀行グループ監督：クレジット +8'); }
  if (S.flags.rulingCouncil) { add('support', 1); add('intel', 2); out.push('統治評議会：支持 +1・諜報 +2'); }
  if (out.length) rep.push('【帝国の政策】' + out.join('／'));
}
/* オーダー66を逃れたジェダイ（正史） */
function seedSurvivors() {
  if (!S.flags.order66 || S.flags.survivorsSeeded) return;
  S.flags.survivorsSeeded = true; S.flags.o66Year = S.flags.o66Year || S.year;
  S.jedi.masters.push({ id: 'cal', name: 'カル・ケスティス', power: 70, alive: true, found: false, loc: 'kashyyyk' },
    { id: 'kanan', name: 'ケイナン・ジャラス', power: 64, alive: true, found: false, loc: 'lothal' },
    { id: 'ahsoka', name: 'アソーカ・タノ', power: 82, alive: true, found: false, loc: 'tatooine' });
}

/* ====== 国債（借金）の返済 ====== */
function debtTick(rep) {
  if (!S.debt) return;
  const pay = Math.min(S.debt, 15);
  if (S.res.credits >= pay) { S.res.credits -= pay; S.debt -= pay; if (!S.debt) rep.push('国債を完済した'); }
  else { S.debt += 3; rel('bank', -3); add('support', -1); rep.push(`⚠ 国債の返済が滞った（利子 +3・銀行グループとの関係 -3）`); }
}

/* ====== 帝国の部署 ====== */
const DEPT_MAX = 8;
function deptLevel(v) { return v / 10; }                       // スライダー 0..50 → 規模 0..5
function deptHeads(v) { return Math.round(Math.pow(10, 4 + v / 10)); }   // 1万〜10億人
function fmtHeads(n) { return n >= 1e8 ? `${(n / 1e8).toFixed(n >= 1e9 ? 0 : 1)}億人` : `${Math.round(n / 1e4).toLocaleString()}万人`; }
function deptUpkeep(v) { return Math.round(4 * Math.pow(1.55, v / 10)); }
function deptReq(v) { return v >= 40 ? 5 : v >= 20 ? 4 : 3; }   // 大きな部署ほど高い階級の長官が要る
const DEPUTY_REQ = 2;
function deptOf(p) { return (S.depts || []).find(d => d.chief === p.id || d.deputies.includes(p.id)); }
function deptRoleOf(p) { const d = deptOf(p); return d ? (d.chief === p.id ? `${d.name} 長官` : `${d.name} 補佐`) : null; }
function deptEligible(req, except) {
  return S.people.filter(p => p.status === 'active' && !isNewEmp(p) && p.rank >= req && (p.kind === 'official' || (p.kind === 'force' && S.flags.empire && p.role)) && (!deptOf(p) || (except && deptOf(p).id === except)));
}
function deptPower(d, st) {
  const ch = d.chief ? P(d.chief) : null, deps = d.deputies.map(P).filter(Boolean);
  const avg = deps.length ? deps.reduce((t, p) => t + p.s[st], 0) / deps.length : null;
  let v = ch ? ch.s[st] * (avg == null ? 0.9 : 0.75) + (avg || 0) * 0.25 + deps.length * 3 : (avg != null ? Math.max(...deps.map(p => p.s[st])) * 0.5 : 10);
  const sup = S.org.supreme && P(S.org.supreme) ? 1 + P(S.org.supreme).s.command / 400 : 1;
  const loyal = ch && ch.loyalty < 30 ? 0.7 : 1;
  return Math.round((0.5 + 0.3 * deptLevel(d.v)) * (v / 60) * sup * loyal / Math.sqrt(d.purposes.length) * 100) / 100;
}
function deptCleanup() {
  for (const d of S.depts || []) {
    const ch = d.chief && P(d.chief);
    if (ch && (ch.status === 'dead' || ch.rank < deptReq(d.v) || isNewEmp(ch))) d.chief = null;
    d.deputies = d.deputies.filter(id => { const p = P(id); return p && p.status !== 'dead' && p.rank >= DEPUTY_REQ && !isNewEmp(p); });
  }
  if (S.org.supreme) { const p = P(S.org.supreme); if (!p || p.status === 'dead' || p.rank < RANKS.TOP) S.org.supreme = null; }
}
/* 部署の創設・変更：エラーなら文字列を返す */
function saveDept(cfg) {
  const ed = cfg.editId ? S.depts.find(d => d.id === cfg.editId) : null;
  if (!S.flags.empire) return '部署は帝国樹立後に設けられる';
  if (!cfg.name || !cfg.name.trim()) return '部署の名称を決めてください';
  if (!cfg.purposes.length) return '目的を1つ以上選んでください';
  if (cfg.purposes.length > 4) return '目的は4つまで';
  if (!ed && S.depts.length >= DEPT_MAX) return `部署は${DEPT_MAX}つまで`;
  const ch = cfg.chief ? P(cfg.chief) : null;
  if (!ch) return '長官を任命してください';
  if (ch.rank < deptReq(cfg.v)) return `この規模の部署の長官には${rankNameOf(deptReq(cfg.v))}以上の階級が要る`;
  const deps = cfg.deputies.filter(Boolean).filter((x, i, a) => a.indexOf(x) === i && x !== cfg.chief);
  const busy = [ch, ...deps.map(P)].find(p => { const o = deptOf(p); return o && (!ed || o.id !== ed.id); });
  if (busy) return `${dn(busy)}はすでに他の部署に属している`;
  if (deps.some(id => P(id).rank < DEPUTY_REQ)) return `補佐には${rankNameOf(DEPUTY_REQ)}以上の階級が要る`;
  const free = !ed && S.org.free > 0;
  const cost = free ? 0 : ed ? Math.max(0, (deptUpkeep(cfg.v) - deptUpkeep(ed.v)) * 2) : deptUpkeep(cfg.v) * 2;
  if (!ed && !free && S.ap < 1) return '勅命が溜まっていない（創設には勅命1）';
  if (S.res.credits < cost) return `クレジットが足りない（${cost}必要）`;
  add('credits', -cost);
  if (!ed && !free) S.ap--;
  if (free) S.org.free--;
  [ch, ...deps.map(P)].forEach(p => { if (p.status === 'candidate') { p.status = 'active'; p.role = 'official'; } });
  const d = ed || { id: 'd' + (++S.deptSeq), founded: S.year };
  Object.assign(d, { name: cfg.name.trim().slice(0, 20), chief: ch.id, deputies: deps.slice(0, 2), v: cfg.v, purposes: cfg.purposes.slice(), halted: false });
  if (!ed) { S.depts.push(d); ch.loyalty = clamp100(ch.loyalty + 4); log(`【組織】${d.name}を創設（長官 ${dn(ch)}・${fmtHeads(deptHeads(d.v))}）`, 'grand'); }
  return null;
}
function dissolveDept(id) { const d = S.depts.find(x => x.id === id); if (!d) return; S.depts = S.depts.filter(x => x !== d); log(`【組織】${d.name}を解体`); }
function hirePerson(p) { if (!p || p.status !== 'candidate' || p.kind !== 'official') return; p.status = 'active'; p.role = 'official'; p.loyalty = clamp100(p.loyalty + 3); log(`【登用】${p.name}を臣下に迎えた`); }
function recruitOfficer() {
  if (S.res.credits < 15) return 'クレジットが足りない（15必要）';
  add('credits', -15);
  const st = { force: R(5, 25), command: R(30, 60), politics: R(30, 60), intrigue: R(25, 55), tech: R(25, 55) };
  const best = ['command', 'politics', 'intrigue', 'tech'][R(0, 3)]; st[best] = R(62, 82);
  const p = { id: 'off' + S.turn + '_' + R(100, 999), name: OFFICER_A[R(0, OFFICER_A.length - 1)] + '・' + OFFICER_B[R(0, OFFICER_B.length - 1)], kind: 'official',
    portrait: Math.random() < .5 ? 'officer' : 'officer2', bio: `${S.flags.empire ? '帝国アカデミー出身の将校' : S.flags.clonesOrdered ? '共和国軍の士官' : '元老院の若手官僚'}。${STAT_NAMES[best]}に長ける。`, s: st, loyalty: R(55, 80), ambition: R(20, 60), susc: 0,
    status: 'candidate', role: null, post: null, directive: 'auto', lastAction: '─', back: 0, plotting: false, rank: Math.random() < .3 ? 2 : 3, merit: 0 };
  p.merit = RANKS.merit[p.rank];
  S.people.push(p); return p;
}
function deptTick(rep, month) {
  deptCleanup();
  for (const d of S.depts) {
    if (month && deptMonth(d) !== month) continue;
    if (S.flags.exile && !d.purposes.some(k => EXILE_PURPOSES.has(k))) continue;
    const up = deptUpkeep(d.v);
    if (S.res.credits < up) { d.halted = true; rep.push(`⚠ ${d.name}：維持費${up}が払えず機能停止`); continue; }
    S.res.credits -= up; d.halted = false;
    const ch = d.chief && P(d.chief);
    if (ch && ch.loyalty < 25 && ch.ambition > 60 && Math.random() < 0.3) { add('credits', -Math.round(up / 2)); rep.push(`⚠ ${d.name}長官${dn(ch)}が予算を横領した`); }
    const res = d.purposes.filter(k => !S.flags.exile || EXILE_PURPOSES.has(k)).map(k => DEPT_PURPOSES[k].run(deptPower(d, DEPT_PURPOSES[k].st))).filter(Boolean);
    d.last = res.join('／') || '成果なし';
    if (ch) { gainMerit(ch, 2, rep); ch.ambition = clamp100(ch.ambition + (d.v >= 40 ? 1 : 0)); }
    d.deputies.forEach(id => gainMerit(P(id), 1, rep));
    rep.push(`【${d.name}】${ch ? '' : '（長官不在）'}維持費 -${up}：${d.last}`);
  }
}

/* ====== 譲位：大帝（上皇）として新皇帝の背後に立つ ====== */
function newEmperor() { const p = S.newEmperor ? P(S.newEmperor) : null; return p && p.status !== 'dead' ? p : null; }
function newEmperorTick(rep) {
  const e = newEmperor(); if (!e) return;
  if (S.flags.exile) return;   // 亡命中は、残された帝国は陛下の手を離れている（exileTick で扱う）
  const sp = Math.round(e.s.politics / 30), mi = Math.round(e.s.command / 30), cr = Math.round(e.s.politics / 6);
  add('support', sp); add('military', mi); add('credits', cr);
  if (e.ambition > e.loyalty) e.loyalty = clamp100(e.loyalty - 2); else e.loyalty = clamp100(e.loyalty + 1);
  e.ambition = clamp100(e.ambition + 1);
  rep.push(`【新皇帝${dn(e)}の親政】支持 +${sp}・軍事力 +${mi}・クレジット +${cr}（忠誠 ${e.loyalty}／野心 ${e.ambition}）`);
  if (e.loyalty < 25 && e.ambition > 65 && Math.random() < 0.35) {
    const mine = S.res.darkside + guardPower('emperor') / 4 + troopsOf('emperor') / 2 + R(0, 40);
    const his = (e.kind === 'force' ? e.s.force : e.s.command) + guardPower(e.id) / 4 + troopsOf(e.id) / 2 + R(0, 40);
    if (mine >= his) { kill(e); add('fear', 10); rep.push(`⚡ 新皇帝${dn(e)}は大帝を除こうと兵を動かした。だが大帝の力の前に倒れ、パルパティーンは帝位に復した`); }
    else { S.over = true; S.cause = 'betrayed'; S.traitor = dn(e); S.traitorId = e.id; rep.push(`✝ 新皇帝${dn(e)}が大帝を排除した……`); }
  }
}

/* ---- ジェダイの捕虜：尋問して帝国に仕えさせる ---- */
function captivesTick(rep) {
  if (!S.captives) return;
  let died = 0, turned = 0;
  const bonus = (S.flags.inquisitors ? 0.08 : 0) + (holder('intel') ? holder('intel').s.intrigue / 1000 : 0);
  for (let i = 0; i < S.captives; i++) { const r = Math.random(); if (r < 0.25 + bonus) turned++; else if (r < 0.55) died++; }
  S.captives -= died + turned; S.inqCorps += turned;
  let extra = '';
  for (let i = 0; i < turned; i++) {
    if (S.people.filter(p => p.id.startsWith('inq')).length < INQ_NAMES.length && Math.random() < 0.18) {
      const [name, darth] = INQ_NAMES[S.people.filter(p => p.id.startsWith('inq')).length];
      S.people.push({ id: 'inq' + S.turn + i, name, darth, kind: 'force', portrait: 'sith', bio: 'かつてのジェダイ。尋問の末に暗黒面へ堕ち、尋問官となった。',
        s: { force: R(60, 76), command: R(30, 55), politics: R(15, 40), intrigue: R(50, 80), tech: R(20, 45) }, loyalty: R(55, 75), ambition: R(30, 55), susc: 0.9,
        status: 'candidate', role: null, post: null, directive: 'auto', lastAction: '─', back: 0, plotting: false, rank: 2, merit: 0 });
      S.inqCorps--; extra += `<br>★ 尋問官の中でも抜きん出た者が現れた：<b>${name}</b>（「シスの系譜」から手駒に引き入れられます）`;
    }
  }
  if (died || turned) rep.push(`尋問：捕虜のジェダイ${died + turned}名のうち、${turned}名が帝国に仕える尋問官となり、${died}名は尋問に耐えられず死んだ（残る捕虜 ${S.captives}名）${extra}`);
}

/* ---- 右腕：大まかな目的を伝えると、自ら判断して実行する ---- */
function rightHand() { const p = S.rightHand && S.rightHand.id ? P(S.rightHand.id) : null; return p && p.status === 'active' && p.role ? p : null; }
function rhSkill(p, goal) { const st = GOALS[goal].stat; return Math.max(p.s[st], (goal === 'jedi' || goal === 'rebels') ? Math.round(p.s.force * 0.8) : 0); }
function rightHandTick(rep) {
  const rh = rightHand(); if (!rh) return;
  const goal = S.rightHand.goal, sk = rhSkill(rh, goal), out = [];
  if (rh.loyalty < 30 && rh.ambition > 60 && Math.random() < 0.5) { add('credits', -25); rep.push(`⚠ 右腕${dn(rh)}は委任された権限で私腹を肥やした（クレジット -25）`); return; }
  // 空席の人事を埋め、近衛兵を編成し直す
  for (const k of Object.keys(POSTS)) if (POSTS[k].avail() && !holder(k)) { const c = postCandidates().filter(p => !p.post && p.kind === 'official' && !isNewEmp(p)).sort((a, b) => b.s[POSTS[k].stat] - a.s[POSTS[k].stat])[0]; if (c) { appoint(c, k); out.push(`${c.name}を${POSTS[k].name()}に任命`); } }
  deptCleanup();
  for (const d of S.depts) if (!d.chief) { const st = DEPT_PURPOSES[d.purposes[0]].st; const c = deptEligible(deptReq(d.v)).sort((a, b) => b.s[st] - a.s[st])[0]; if (c) { if (c.status === 'candidate') { c.status = 'active'; c.role = 'official'; } d.chief = c.id; out.push(`${c.name}を${d.name}長官に任命`); } }
  if (S.guards.some(g => g.alive && !g.assign) || guardsOf('emperor').length < Math.min(empCap(), S.guards.filter(g => g.alive).length)) { autoArrange(); out.push('近衛兵を編成し直した'); }
  // 予算
  const bud = { power: 'civil', jedi: 'intel', rebels: S.flags.ds === 1 || S.flags.ds2 === 1 ? 'super' : 'military', stability: 'civil', military: 'military', wealth: 'civil' }[goal];
  if (BUDGETS[bud] && (!BUDGETS[bud].avail || BUDGETS[bud].avail())) S.budget = bud;
  // 目的に沿った施策（能力が高ければ2つ）
  const n = sk >= 75 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    if (goal === 'power') { const k = Math.round(2 + sk / 25); add('support', k); if (!S.flags.order66) add('exposure', 1); out.push(`議員工作（支持 +${k}）`); if (!S.flags.warStarted && !S.flags.empire && S.flags.chancellor) { S.separatists = Math.min(100, S.separatists + 3); out.push('分離主義 +3'); } }
    if (goal === 'jedi') { const k = Math.round(3 + sk / 15); add('intel', k); let t = `ジェダイの捜索（諜報 +${k}）`; if (S.flags.order66 && S.jedi.count > 0) { const j = Math.min(S.jedi.count, Math.round(sk / 14)); S.jedi.count -= j; const c = Math.round(j * 0.3); S.captives += c; t += `・残党${j}名を摘発（うち捕虜${c}）`; } out.push(t); }
    if (goal === 'rebels') { if (S.rebels.active && !S.rebels.crushed) { const k = Math.round(2 + sk / 20); S.rebels.strength = Math.max(0, S.rebels.strength - k); if (!S.rebels.baseFound && Math.random() < sk / 400) { S.rebels.baseFound = true; out.push(`★反乱軍基地（${planetName(S.rebels.base)}）を発見`); } out.push(`反乱分子の摘発（反乱勢力 -${k}）`); } else { add('intel', 4); out.push('不穏分子の監視（諜報 +4）'); } }
    if (goal === 'stability') { const f = S.factions.slice().sort((a, b) => a.rel - b.rel)[0], k = Math.round(4 + sk / 12); f.rel = clamp100(f.rel + k); const pl = lowestControl(); pl.control = Math.min(100, pl.control + 8); out.push(`${f.name}との交渉（関係 +${k}）・${pl.name}の安定（+8）`); }
    if (goal === 'military') { const k = Math.round(3 + sk / 15); add('military', k); let t = `軍備（軍事力 +${k}）`; if (troopsOf('emperor') < troopCap('emperor') && S.res.credits >= 80) { add('credits', -20); S.troops.emperor = Math.min(troopCap('emperor'), troopsOf('emperor') + 5); t += '・陛下の直属部隊 +5'; } out.push(t); }
    if (goal === 'wealth') { const k = Math.round(10 + sk / 3); add('credits', k); out.push(`徴税と献納（クレジット +${k}）`); }
  }
  gainMerit(rh, 3, rep);
  rh.loyalty = clamp100(rh.loyalty + (rh.ambition > rh.loyalty ? -1 : 1));
  rep.push(`【右腕：${dn(rh)}／目的「${GOALS[goal].name}」】${out.join('／')}`);
}

/* ---- 魂の転移（エグゼゴルのクローン体） ---- */
const REBIRTHABLE = ['fall', 'fallen', 'betrayed', 'shaft', 'endor', 'coup', 'exposed', 'age'];
/* ====== 蘇生後：皇帝なき帝国を誰が継いだか ====== */
function interimRuler(kind) {
  const t = S.traitorId && P(S.traitorId);
  if (t && t.status === 'active' && ['betrayed', 'coup'].includes(kind)) return t;
  const ne = newEmperor(); if (ne) return ne;
  const h = S.heir && P(S.heir); if (h && h.status === 'active') return h;
  return apprentice() || holder('vice') || holder('military') || null;
}
function rulerName(r) { return r ? dn(r) : 'モフたちの評議会'; }
async function rebirthChoice(ruler, kind) {
  const natural = kind === 'age', traitor = ruler && ruler.id === S.traitorId && ['betrayed', 'coup'].includes(kind);
  const how = natural ? '銀河は皇帝の崩御を悼んだ。' : kind === 'endor' || kind === 'shaft' ? '第二デス・スターとともに皇帝は死んだ──銀河はそう信じている。' : '銀河は皇帝の死を信じている。';
  const body = `${how}<br>いま帝国を治めているのは、<b>${rulerName(ruler)}</b>${traitor ? '──陛下を手にかけた張本人だ' : ruler && isNewEmp(ruler) ? '（すでに帝位を譲っていた新皇帝）' : ruler && S.heir === ruler.id ? '（陛下が定めた後継者）' : ruler ? '' : '（後継者がおらず、モフたちが合議で統治している）'}。<br><br>器は不完全で、年々衰える。残された時間で何を為すか。`;
  const i = await UI.modal({ portrait: 'emperor', speaker: '皇帝', title: 'エグゼゴルにて', body,
    choices: [
      { label: '蘇った体で帝国に戻る', desc: ruler ? `${rulerName(ruler)}に玉座の返還を求める。${traitor || ruler.loyalty < 50 ? '素直に従うとは思えない' : '忠実な者なら従うだろう'}` : 'モフたちの前に姿を現し、帝位に復する' },
      { label: 'エグゼゴルから新たな艦隊を率いる', desc: '帝国は継いだ者に任せ、自らは影で「ファイナル・オーダー」を築く。帝国は弱体化していくが、やがて銀河を再び手にする' },
    ] });
  if (i === 0) return returnToThrone(ruler, kind, traitor);
  return beginExile(ruler, kind);
}
async function returnToThrone(ruler, kind, traitor) {
  const natural = kind === 'age';
  if (!natural) { add('support', -10); if (S.rebels.active && !S.rebels.crushed) S.rebels.strength = Math.min(95, S.rebels.strength + 6); }
  if (!ruler) { add('fear', 10); await Cine.card([{ text: 'モフたちの評議の場に、死んだはずの皇帝が現れた。' }, { text: '彼らは一人残らず、ひざまずいた。', cls: 'red' }], { glow: '#3a2a6a' }); log('【復位】皇帝はモフ評議会から帝位を取り戻した', 'grand'); return; }
  if (!traitor && ruler.loyalty >= 50 && ruler.ambition - ruler.loyalty < 25) {
    ruler.loyalty = clamp100(ruler.loyalty + 10);
    await Cine.card([{ text: `${rulerName(ruler)}は、蘇った主の前にひざまずいた。` }, { text: '「お帰りなさいませ、陛下」', cls: 'red' }], { glow: '#3a2a6a' });
    log(`【復位】${rulerName(ruler)}は玉座を陛下に返した`, 'grand'); return;
  }
  const c = await UI.modal({ portrait: ruler.portrait || 'officer', speaker: rulerName(ruler), title: '玉座を巡る争い', body: `${rulerName(ruler)}は「亡霊の言葉に従う理由はない」と、玉座の返還を拒んだ。`,
    choices: [{ label: '自らの手で玉座を取り戻す', desc: '暗黒面の力で直接討つ' }, { label: '忠実な艦隊と近衛を差し向ける', desc: '艦隊・地上部隊・近衛の力で討つ' }, { label: 'エグゼゴルへ退く', desc: '帝国を捨て、ファイナル・オーダーを築く' }] });
  if (c === 2) return beginExile(ruler, kind);
  let mine, his = (ruler.kind === 'force' ? ruler.s.force : ruler.s.command) + troopsOf(ruler.id) / 2 + guardPower(ruler.id) / 4 + R(0, 40);
  if (c === 0) { const sc = ruler.kind === 'force' ? await MG.duel({ foe: rulerName(ruler), portrait: ruler.portrait || 'sith' }) : await MG.lightning({ foe: rulerName(ruler), portrait: ruler.portrait || 'officer' }); mine = S.res.darkside + sc * 40 + R(0, 30); }
  else { mine = fleetPower() / 8 + groundPower() / 6 + guardPower('emperor') / 4 + S.res.fear / 2 + R(0, 40); await siegeCine(planet('coruscant'), { enemy: true, win: mine >= his, sub: '帝都奪還', result: mine >= his ? '帝都、奪還' : '奪還ならず' }); }
  if (mine >= his) { kill(ruler); add('fear', 12); add('military', -10); await Cine.card([{ text: `${rulerName(ruler)}は倒れた。` }, { text: '皇帝は、再び玉座に就いた。', cls: 'red' }], { glow: '#3a2a6a' }); log(`【復位】${rulerName(ruler)}を討ち、帝位を取り戻した`, 'grand'); return; }
  hurt(20); await UI.modal({ portrait: 'emperor', speaker: '皇帝', title: '敗走', body: `${rulerName(ruler)}に退けられた。陛下はエグゼゴルへ逃れるほかなかった。`, choices: [{ label: '「よかろう。ならば別の道で銀河を取り戻すまで」' }] });
  return beginExile(ruler, kind);
}
function ensureFO() { return S.fo || (S.fo = { fleet: 0, first: 0, remnant: null, founded: false, revealed: false, ruler: null, rulerName: '' }); }
async function beginExile(ruler, kind) {
  S.flags.exile = true; S.exileYear = S.year;
  const weak = ['endor', 'shaft', 'fall'].includes(kind), F = ensureFO();
  Object.assign(F, { fleet: Math.max(10, F.fleet), remnant: weak ? 45 : ruler ? 70 : 55, ruler: ruler ? ruler.id : null, rulerName: rulerName(ruler), nr0: S.rebels.strength });
  if (ruler && ruler.status === 'active') { S.newEmperor = ruler.id; S.heir = ruler.id; }
  S.flags.abdicated = false;
  await Cine.card([{ text: '闇の惑星エグゼゴル──' }, { text: '帝国は、死んだ皇帝を忘れていくだろう。' }, { text: 'だが余は、この地で新たな艦隊を築く。' }, { text: 'ファイナル・オーダーの始まりである。', cls: 'big red' }], { glow: '#3a2a6a', sound: Sound.doom });
  log(`【エグゼゴル】皇帝は帝国を${rulerName(ruler)}に任せ、影に潜った`, 'grand');
}
/* 亡命中の毎年の推移：残された帝国は崩れ、ファースト・オーダーと艦隊が育つ */
function exileTick(rep) {
  if (!S.flags.exile || !S.fo) return;
  const F = S.fo;
  if (!F.revealed) {
    const loss = R(3, 6) + (S.rebels.active && !S.rebels.crushed ? 1 : 0);
    F.remnant = Math.max(3, F.remnant - loss);
    livePlanets().forEach(p => { p.control = Math.max(5, p.control - 3); });
    if (S.rebels.active && !S.rebels.crushed) S.rebels.strength = Math.min(90, S.rebels.strength + 3);
    const g = 5 + Math.round(S.res.darkside / 25) + (S.flags.exegolFleet ? 3 : 0);
    F.fleet = Math.min(100, F.fleet + g);
    if (F.founded) F.first = Math.min(100, F.first + 4 + Math.round(F.remnant / 20));
    rep.push(`【銀河の情勢】帝国残存勢力 ${F.remnant}（-${loss}）・ファースト・オーダー ${F.founded ? F.first : '未結成'}・ファイナル・オーダー艦隊 ${F.fleet}%（+${g}）`);
  }
}
async function eternalVictory() {
  if (S.ended) return; S.ended = true; S.over = true; busy = true;
  const lines = ['ファイナル・オーダーの艦隊は、銀河の星々に惑星破壊砲を向けた。', '抵抗した最後の艦隊は、エグゼゴルの空で燃え尽きた。', `ファースト・オーダーも、${S.fo.rulerName}が遺した帝国の残党も、すべては皇帝の手の内にあった。`, '蘇った皇帝は「シス・エターナル帝国」の樹立を宣言した。'];
  log('【勝利】シス・エターナル帝国の樹立', 'grand'); localStorage.removeItem(SAVE_KEY);
  await Cine.ending(lines, '永遠なるシス', true);
  await UI.final({ title: '銀河の再征服', rank: 'S ─ シス・エターナルの皇帝', win: true, desc: lines.join('<br>') + `<br><br>${yearStr(S.year)}・蘇生から${S.year - S.rebornYear}年` });
}
async function tryRebirth(kind) {
  if (!S.exegol || S.exegol.progress < 100 || S.flags.reborn || !REBIRTHABLE.includes(kind)) return false;
  const natural = kind === 'age';
  const i = await UI.modal({ portrait: 'emperor', speaker: '皇帝', title: '死の淵で', body: natural ? '老いた肉体が、ついに限界を迎えた。<br>だがエグゼゴルには、魂を受け入れる器が待っている。<br>天寿を受け入れ帝国を後継者に託すか、それとも──' : '肉体は滅びつつある。<br>だが死は終わりではない。エグゼゴルの器へ、魂を移すことができる。',
    choices: [{ label: '魂を器へ移す ──「余は、死なぬ」', desc: 'クローンの体で蘇る（器は年々衰える）' }, { label: natural ? '天寿を受け入れる' : '運命を受け入れる', desc: natural ? '治世の評価へ' : '敗北' }] });
  if (i !== 0) return false;
  await Cine.card([{ text: '闇の惑星エグゼゴル──' }, { text: 'シス・エターナルの信徒たちの詠唱の中、' }, { text: '培養槽の肉体が、目を開いた。' }, { text: '皇帝は、還った。', cls: 'big red' }], { glow: '#3a2a6a', sound: Sound.doom });
  const deathCause = kind; const ruler = S.flags.empire ? interimRuler(kind) : null;
  S.flags.reborn = true; S.rebornYear = S.year; S.over = false; S.cause = null; S.ended = false; busy = false;
  S.res.health = 60; add('darkside', 10);
  if (kind === 'shaft' && act('anakin')) { const v = act('anakin'); v.status = 'dead'; v.role = null; v.post = null; log('✝ ダース・ベイダーはアナキン・スカイウォーカーとして息を引き取った', 'grand'); }
  if (S.flags.empire) { log('【エグゼゴル】皇帝の魂はクローンの器に移った', 'grand'); await rebirthChoice(ruler, deathCause); UI.render(); save(); return true; }
  if (!natural) { add('support', -15); add('fear', -10); if (S.rebels.active && !S.rebels.crushed) S.rebels.strength = Math.min(95, S.rebels.strength + 10); }
  log('【エグゼゴル】皇帝の魂はクローンの器に移った', 'grand');
  await UI.modal({ portrait: 'emperor', speaker: '皇帝', title: '蘇りし皇帝', body: `陛下の魂はクローンの肉体に宿った。<br>${natural ? '' : '銀河は皇帝の死を信じている──今は影から帝国を操ることになる（支持 -15 / 恐怖 -10）。<br>'}だが器は不完全だ。毎年衰え、長くはもたない。`, choices: [{ label: '「まだ終わりではない」' }] });
  UI.render(); save();
  return true;
}

/* ---- 勅命（陛下の行動） ---- */
function speechWords(kind) {
  if (kind === 'empire') return ['反逆は', '暴かれた', '脅威は', '去った', '秩序と', '安全の', 'ために', '銀河帝国を！'];
  if (kind === 'chancellor') return ['危機に', '立ち向かう', '強き', '共和国を', '腐敗を', '断ち', '民の手に', '平和を'];
  if (S.flags.empire) return ['臣民よ', '帝国は', '秩序', '繁栄', '鉄の意志', '忠誠を', '平和は', '永遠に'];
  return ['民よ', '共和国は', '腐敗に', '蝕まれた', '改革を', '秩序を', '安全を', '未来を'];
}
async function speechBonus(kind, title) {
  const sc = await MG.speech({ words: speechWords(kind), title });
  const k = Math.round((sc - 0.5) * 12);
  if (k) add('support', k);
  return k ? `<br>演説の出来：${Math.round(sc * 100)}点（支持 ${k > 0 ? '+' : ''}${k}）` : '';
}
const clampP = v => Math.max(0.05, Math.min(0.95, v));
function becomeChancellor(route) { S.flags.chancellor = true; S.flags.chancellorRoute = route; S.apMax = Math.max(S.apMax, 5); S.ap = Math.min(S.apMax, S.ap + 1); }
const chanSenate = (lines, sub) => Cine.senate({ lines, finale: '最高議長 就任', finaleSub: sub });
function foundEmpire(route) {
  S.org.free = 3;
  S.flags.empire = true; S.flags.empireRoute = route; S.flags.empireYear = S.year; S.apMax = Math.max(S.apMax, 6); S.ap = Math.max(S.ap, 1);
  if (S.flags.warStarted) S.flags.warEnded = true;
  S.separatists = 0;
  const d = act('dooku'); if (d && route !== 'legal') { /* 分離主義の指導者は役目を終える */ }
}
const ACTIONS = [
  /* --- 最高議長への道（いずれか一つ） --- */
  { id: 'vote', grand: true, route: 'chancellor', name: '不信任決議を誘導', icon: '⚖', desc: '危機に乗じて現議長を失脚させ、同情票で議長の座を得る。',
    show: () => !S.flags.chancellor, req: () => { const need = S.flags.valorumWeak ? 50 : 55; return S.res.support >= need ? null : `支持${need}以上が必要（現在${S.res.support}）`; },
    run: async () => {
      const sb = await speechBonus('chancellor', '元老院での演説');
      await chanSenate([{ who: '元老院副議長', text: '「投票の結果、新たな最高議長が選出されました」' }, { who: '', text: '「ナブー選出、パルパティーン議員です！」' }, { who: 'パルパティーン', text: '「私は誓おう。この共和国を、強く、安全なものにすると」' }], '危機こそ好機');
      becomeChancellor('vote'); return fx({ support: 5, credits: 40 }, '陛下は不信任決議を経て最高議長に就任した！') + sb;
    } },
  { id: 'election', grand: true, route: 'chancellor', name: '正攻法の選挙戦', icon: '🗳', cost: 120, desc: '潤沢な資金と圧倒的な支持で、堂々と選挙に勝つ。疑念を一切招かない。',
    show: () => !S.flags.chancellor, req: () => S.res.support >= 68 ? null : `支持68以上が必要（現在${S.res.support}）`,
    run: async () => {
      const sb = await speechBonus('chancellor', '選挙演説');
      await chanSenate([{ who: '元老院副議長', text: '「選挙の結果──圧倒的多数をもって、パルパティーン議員が選出されました」' }, { who: 'パルパティーン', text: '「民意に感謝する。共和国に新たな夜明けを」' }], '民意を得た議長');
      becomeChancellor('election'); return fx({ support: 10, exposure: -10 }, '陛下は正々堂々と最高議長に選ばれた。民衆の信頼は厚い。') + sb;
    } },
  { id: 'scandal', grand: true, route: 'chancellor', name: '議長の醜聞を暴く', icon: '🗞', desc: '密偵を使って現議長の汚職を暴き、辞任に追い込む。謀略が高いほど成功しやすい。',
    show: () => !S.flags.chancellor, req: () => S.res.intel < 45 ? `諜報45以上が必要（現在${S.res.intel}）` : S.res.support < 40 ? `支持40以上が必要（現在${S.res.support}）` : null,
    run: async () => {
      const spy = holder('intel'); const sk = Math.max(spy ? spy.s.intrigue : 0, ...siths().map(s => s.s.intrigue));
      const ws = await MG.whisper({ name: '議長の側近', portrait: 'officer2', title: '偽りの告発を囁く' });
      const p = clampP(0.35 + sk / 200 + S.res.intel / 400 + (ws - 0.5) * 0.3);
      if (Math.random() < p) {
        await chanSenate([{ who: 'ホロネット・ニュース', text: '「ヴァローラム議長、巨額の汚職疑惑で辞任へ」' }, { who: '元老院副議長', text: '「後任には、清廉なるパルパティーン議員が選出されました」' }], '仕組まれた失脚');
        becomeChancellor('scandal'); return fx({ support: 8, exposure: 12, intel: -20 }, `醜聞は見事に議長を葬った（成功率 ${Math.round(p * 100)}%）。`);
      }
      return fx({ exposure: 25, support: -10, intel: -20 }, `証拠の捏造が露見しかけた！ 工作は失敗に終わった（成功率 ${Math.round(p * 100)}%）。`);
    } },
  { id: 'assassinate', grand: true, route: 'chancellor', name: '議長の暗殺', icon: '🗡', desc: '弟子に現議長を暗殺させ、混乱の中の臨時議長選挙に臨む。最も早いが、最も危うい。',
    show: () => !S.flags.chancellor && !S.flags.snapElection, req: () => !apprentice() ? '弟子が必要' : S.res.support < 35 ? `支持35以上が必要（現在${S.res.support}）` : null,
    run: async () => {
      const a = apprentice();
      const ds = await MG.duel({ foe: '議長警護のジェダイ', portrait: 'jedi', me: a.portrait, title: `暗殺 ─ ${dn(a)}を導け` });
      const p = clampP(0.3 + a.s.force / 300 + a.s.intrigue / 300 + (ds - 0.5) * 0.4);
      if (Math.random() < p) {
        await Cine.card([{ text: '深夜の議長公邸に、黒い影が忍び込んだ──' }, { text: '翌朝、ヴァローラム議長の訃報が銀河を駆け巡った。' }], { glow: '#600' });
        S.flags.snapElection = S.mabs + 2;
        return fx({ support: 10, exposure: 25, fear: 5 }, `${dn(a)}は任務を果たした（成功率 ${Math.round(p * 100)}%）。<br>議長の座は空いた──だが座るには、<b>2か月後の臨時議長選挙</b>に勝たねばならない。同情は陛下に集まっている（支持 +10）。ジェダイは暗殺の背後を探り始めた。`);
      }
      a.status = 'wounded'; a.back = S.year + 2;
      return fx({ exposure: 40, support: -8 }, `暗殺は失敗した！ ${dn(a)}は警護のジェダイと交戦し、深手を負って逃げ帰った（成功率 ${Math.round(p * 100)}%）。`);
    } },
  /* --- 戦争 --- */
  { id: 'clones', grand: true, name: 'クローン軍の接収', icon: '🧬', get cost() { return S.flags.kaminoErased ? 30 : 60; }, desc: 'カミーノで密かに製造されたクローン軍を共和国軍として手に入れる。',
    show: () => S.flags.chancellor && !S.flags.clonesOrdered && !S.flags.empire,
    run: async () => {
      await Cine.arrival(arrivalOpts('kamino', 'カミーノ ─ ティポカ・シティ', [{ who: 'カミーノ首相', text: '「議長閣下、クローン兵二十万、すでに準備は整っております」' }, { who: 'パルパティーン', text: '「素晴らしい。共和国は良き盾を得た」' }]));
      S.flags.clonesOrdered = true; return fx({ military: 25 }, 'クローン軍が共和国の軍隊となった。「共和国軍司令官」の任命が可能になった。');
    } },
  { id: 'war', grand: true, name: 'クローン戦争の開戦', icon: '⚔', desc: '分離主義勢力との戦争を引き起こし、権力を拡大する。軍事力が足りなければ負けることもある。',
    show: () => S.flags.clonesOrdered && !S.flags.warStarted && !S.flags.empire, req: () => S.separatists >= 60 ? null : `分離主義勢力60以上が必要（現在${S.separatists}）`,
    run: async () => {
      await Cine.card([{ text: 'ジオノーシスの空に、共和国の艦隊が降下する──' }, { text: '両陣営の背後で糸を引くのは、ただ一人。' }, { text: 'クローン戦争、開戦。', cls: 'big red' }], { glow: '#c4161c' });
      S.flags.warStarted = true; S.flags.warYear = S.year;
      return fx({ support: 10, military: 10 }, '銀河を二分する戦争が始まった。<br>※分離主義勢力が100に達すると共和国は敗北する。軍事力を保ち、弟子や手駒に「前線の指揮」を命じよ。');
    } },
  { id: 'emergency', grand: true, name: '非常時大権の掌握', icon: '👑', desc: '戦時を口実に元老院から非常時大権を得る（勅命の回数 +1）。',
    show: () => S.flags.warStarted && !S.flags.emergency && !S.flags.empire, req: () => S.year < S.flags.warYear + 1 ? '開戦の翌年から' : S.res.support >= 60 ? null : `支持60以上が必要（現在${S.res.support}）`,
    run: async () => {
      await Cine.senate({ lines: [{ who: '元老院副議長', text: '「最高議長に非常時大権を付与する動議が可決されました」' }, { who: 'パルパティーン', text: '「危機が去れば、この権限はお返ししよう」' }], finale: '非常時大権', finaleSub: '──二度と返されることはない' });
      S.flags.emergency = true; S.apMax = 6; S.ap += 1; return '陛下は非常時大権を手にした。勅命が溜まりやすくなり、最大6つまで蓄えられる。';
    } },
  /* --- 帝国への道（いずれか一つ） --- */
  { id: 'order66', grand: true, name: () => S.flags.empire ? 'ジェダイ粛清令（オーダー66）' : 'オーダー66', icon: '☠', desc: 'クローン兵に埋め込まれた命令を発動し、ジェダイを一斉に抹殺する。',
    show: () => (S.flags.emergency || S.flags.empire) && !S.flags.order66 && S.flags.clonesOrdered,
    req: () => (!S.flags.empire && S.year < S.flags.warYear + 3) ? `戦争が長引きジェダイが疲弊するまで待て（${yearStr(S.flags.warYear + 3)}以降）` : (act('anakin') || S.res.military >= 70) ? null : 'ベイダーを従えるか、軍事力70以上が必要',
    run: async () => {
      const surv = Math.max(5, Math.round(40 + S.jedi.count / 200 - S.res.military / 3 - (act('anakin') ? 20 : 0) + (S.flags.inhibitorChips ? -15 : S.seen.inhibitor_chips ? 15 : 0)));
      await Cine.order66(surv);
      S.flags.order66 = true; S.jedi.count = surv; S.res.exposure = 0;
      if (!S.flags.empire) S.separatists = 0;
      S.jedi.masters.forEach(m => { m.found = false; });
      livePlanets().forEach(p => p.control = Math.min(100, p.control + 15));
      return fx({ fear: 15 }, `ジェダイ騎士団は壊滅した。生存者はおよそ${surv}名。${S.flags.empire ? '' : '分離主義勢力の指導者たちも一掃された。'}`);
    } },
  { id: 'empire', grand: true, route: 'empire', name: '帝国の樹立（演説）', icon: '⚜', desc: 'ジェダイの「反逆」を口実に、共和国を銀河帝国へと再編する。史実の道。',
    show: () => S.flags.order66 && !S.flags.empire,
    run: async () => {
      const sb = await speechBonus('empire', '帝国樹立の大演説');
      await Cine.senate({ lines: [
        { who: 'パルパティーン', text: '「ジェダイの反逆は暴かれた。彼らは元老院を転覆させようと企てたのだ」' },
        { who: 'パルパティーン', text: '「だが、その企みは潰えた。脅威は去ったのだ」' },
        { who: 'パルパティーン', text: '「秩序と安全を確かなものとするため──共和国は再編成される」' },
        { who: 'パルパティーン', text: '「史上最初の《銀河帝国》として！」' }], finale: '銀河帝国 樹立', finaleSub: '──万雷の拍手が、議場を満たした', crest: true });
      foundEmpire('speech');
      return fx({ support: 10, fear: 10, military: 15 }, '陛下は銀河皇帝として即位された！') + sb;
    } },
  { id: 'legal', grand: true, route: 'empire', name: '元老院による帝国改編', icon: '📜', desc: '圧倒的な支持を背に、合法的に帝政へ移行する。血は流れないが、ジェダイは健在のまま残る。',
    show: () => S.flags.chancellor && !S.flags.empire && !S.flags.order66, req: () => !S.flags.emergency ? '非常時大権が必要' : S.year < S.flags.warYear + 3 ? `戦時の熱狂が高まるまで待て（${yearStr(S.flags.warYear + 3)}以降）` : S.res.support >= 88 ? null : `支持88以上が必要（現在${S.res.support}）`,
    run: async () => {
      const sb = await speechBonus('empire', '憲章改正の演説');
      await Cine.senate({ lines: [
        { who: '元老院副議長', text: '「共和国憲章の改正案──賛成、圧倒的多数」' },
        { who: 'パルパティーン', text: '「民が望み、元老院が認めた。ならば余は、その責務を負おう」' },
        { who: 'パルパティーン', text: '「本日をもって、共和国は《銀河帝国》となる」' }], finale: '銀河帝国 樹立', finaleSub: '──民意によって選ばれた皇帝', crest: true });
      foundEmpire('legal');
      return fx({ support: 5, military: 10 }, '陛下は合法的に皇帝となった。民の支持は厚いが、ジェダイ騎士団は帝国への服従を拒んでいる。') + sb;
    } },
  { id: 'coup', grand: true, route: 'empire', name: '軍事クーデター', icon: '🎖', desc: '忠実な軍司令官と大軍をもって元老院を制圧し、力で帝位に就く。民と諸勢力の反発は避けられない。',
    show: () => S.flags.chancellor && !S.flags.empire && S.flags.clonesOrdered,
    req: () => { const m = holder('military'); return !S.flags.emergency ? '非常時大権が必要（戦時の大権を握ってこそ軍を動かせる）' : S.year < S.flags.warYear + 3 ? `戦争が長引くまで待て（${yearStr(S.flags.warYear + 3)}以降）` : S.res.military < 110 ? `軍事力110以上が必要（現在${S.res.military}）` : !m ? '共和国軍司令官の任命が必要' : m.s.command < 70 || m.loyalty < 60 ? `統率70・忠誠60以上の軍司令官が必要（${m.name}：統率${m.s.command}／忠誠${m.loyalty}）` : null; },
    run: async () => {
      await Cine.card([{ text: '夜明けとともに、クローン兵の軍靴が元老院を埋め尽くした。' }, { text: '「元老院は解散する。以後、銀河は皇帝が統べる」' }, { text: '銀河帝国、樹立。', cls: 'big red' }], { glow: '#c4161c', sound: Sound.doom });
      foundEmpire('coup');
      S.factions.forEach(f => f.rel = clamp100(f.rel - 15));
      S.rebels.active = true; S.rebels.strength = 35; S.seen.rebel_alliance = true;
      return fx({ support: -30, fear: 30, military: 10 }, '陛下は力で帝位を奪った。恐怖が銀河を覆ったが、各地で反乱同盟が即座に蜂起した（反乱勢力 35）。');
    } },
  /* --- 帝国の維持 --- */
  { id: 'deathstar', grand: true, name: 'デス・スター建造', icon: '◉', cost: 100, desc: '惑星をも破壊する究極兵器の建造を開始する。兵器開発局長の技術で加速。',
    show: () => S.flags.empire && !S.flags.ds,
    run: async () => {
      await Cine.card([{ text: 'ジオノーシスの設計図が、ついに形を成す。' }, { text: '月ほどの大きさの戦闘ステーション──' }, { text: 'デス・スター、建造開始。', cls: 'big' }], { glow: '#556' });
      S.flags.ds = 1; S.ds.progress = 5; return '建造が始まった。行幸すれば建造が大きく進む。';
    } },
  { id: 'superlaser', grand: true, name: '惑星破壊', icon: '✸', desc: 'デス・スターの主砲で惑星を消し去り、銀河を恐怖で支配する。',
    show: () => S.flags.ds === 2 || S.flags.ds2 === 2, req: () => S.flags.firedThisYear === S.year && !(S.flags.ds === 2 && S.flags.ds2 === 2 && S.flags.firedTwice !== S.year) ? '主砲の再充填中（年1回・2基あれば2回）' : livePlanets().filter(p => p.id !== 'coruscant' && p.id !== 'naboo').length ? null : '標的となる惑星がない',
    run: async () => {
      const targets = livePlanets().filter(p => p.id !== 'coruscant' && p.id !== 'naboo');
      const idx = await UI.modal({ portrait: 'tarkin', speaker: 'デス・スター司令部', title: '標的の選定', body: '陛下、標的をお選びください。反乱軍の秘密基地を撃てば、反乱同盟に致命傷を与えられます。<br>その星と縁の深い勢力は帝国を憎むでしょう。',
        choices: [...targets.map(p => ({ label: p.name + (S.rebels.baseFound && S.rebels.base === p.id ? '　★反乱軍基地' : ''), desc: `支配 ${p.control}` })), { label: '取りやめる' }] });
      if (idx >= targets.length) { S.ap += 1; return '発射は取りやめられた。'; }
      const p = targets[idx];
      const as = await MG.aim({ target: p.name, title: 'デス・スター主砲 照準', color: p.id === 'hoth' ? '#c8d4e0' : p.id === 'mustafar' ? '#8a2a10' : p.id === 'tatooine' || p.id === 'geonosis' ? '#b08850' : '#3f7a4a' });
      if (as < 0.3) { S.flags.firedThisYear = S.year; p.control = Math.max(0, p.control - 30); S.factions.forEach(f => { if (fdef(f.id).planet === p.id) f.rel = clamp100(f.rel - 25); });
        return fx({ fear: 8, support: -4 }, `照準がずれ、主砲は${p.name}の地表をかすめただけだった（${Math.round(as * 100)}点）。星は残ったが、恐怖は広がった。`); }
      await Cine.superlaser(p.name);
      p.destroyed = true; S.flags.planetKilled = true; if (S.flags.firedThisYear === S.year) S.flags.firedTwice = S.year; S.flags.firedThisYear = S.year;
      S.factions.forEach(f => { if (fdef(f.id).planet === p.id) { f.rel = 0; f.treaty = false; } else f.rel = clamp100(f.rel - 5); });
      let extra = '';
      if (S.rebels.active && S.rebels.base === p.id && S.rebels.baseFound) {
        S.rebels.strength = Math.max(0, S.rebels.strength - 40); S.rebels.baseFound = false; S.rebels.base = nextBase(); S.rebels.basesLost = (S.rebels.basesLost || 0) + 1; extra = '反乱軍の秘密基地ごと消し去った！（反乱勢力 -40）';
        if (S.rebels.strength <= 10 && S.rebels.basesLost >= 3) { S.rebels.crushed = true; extra += '<br><b>相次ぐ拠点の喪失に、反乱同盟はついに瓦解した！</b>'; }
      } else if (S.rebels.active) { S.rebels.strength = Math.max(0, S.rebels.strength - 8); S.rebels.anger += 25; extra = '恐怖は反乱を抑えたが、怒りも生んだ（反乱勢力 -8 / 怒り +25）'; }
      for (const m of S.jedi.masters) if (m.alive && m.loc === p.id) { m.alive = false; extra += `<br>潜伏していた${m.name}も星と共に消えた。`; }
      return fx({ fear: 25, support: -12 }, `${p.name}は消滅した。${extra}`);
    } },
  { id: 'assault', grand: true, name: '反乱軍基地への総攻撃', icon: '⚑', desc: '判明した秘密基地へ艦隊を差し向ける。軍最高司令官の統率が勝敗を左右する。',
    show: () => S.rebels.active && S.rebels.baseFound && !S.rebels.crushed,
    run: async () => {
      const bp = planet(S.rebels.base);
      const as = await MG.aim({ target: `${bp.name}の反乱軍基地`, title: '艦隊砲撃 照準', color: '#4a6a8a' });
      const mine = S.res.military / 3 + (S.flags.ds === 2 ? 15 : 0) + R(0, 40) + (act('anakin') ? 10 : 0) + militaryBonus() / 2 + (as - 0.5) * 40 + groundPower() / 6 + fleetPower() / 8, theirs = S.rebels.strength + 45 + R(0, 40);
      await siegeCine(bp, { enemy: true, win: mine >= theirs, result: mine >= theirs ? `${bp.name}、制圧` : '攻撃は退けられた', sub: '反乱軍基地への総攻撃' });
      S.rebels.baseFound = false; S.rebels.base = nextBase(bp.id);
      if (mine >= theirs) {
        S.rebels.strength = Math.max(0, S.rebels.strength - 30); bp.control = Math.min(100, bp.control + 30); S.rebels.basesLost = (S.rebels.basesLost || 0) + 1;
        if (S.rebels.strength <= 10 && S.rebels.basesLost >= 3) { S.rebels.crushed = true; return fx({ fear: 10 }, '反乱同盟の主力は壊滅した！ 銀河に抗う者はもういない。'); }
        return fx({ fear: 6, military: -8 }, `${bp.name}の基地は陥落した。反乱軍の残党は新たな基地へ移った（反乱勢力 -30）。<br>※反乱同盟を壊滅させるには、勢力を10以下に追い込んだうえで通算3つの拠点を奪うか、エンドアの罠を成功させる。`);
      }
      return fx({ military: -20, fear: -4 }, '攻撃は失敗した。反乱軍は撤退し、別の星系に姿を消した。');
    } },
  { id: 'ds2', grand: true, name: '第二デス・スター建造', icon: '◎', cost: 120, desc: 'エンドアの軌道上に、より巨大な第二デス・スターを建造する。',
    show: () => (S.flags.ds === 3 || S.flags.ds === 2) && !S.flags.ds2,
    run: async () => { S.flags.ds2 = 1; S.ds2.progress = 5; return S.flags.ds === 2 ? '初代デス・スターが健在のまま、森の衛星エンドアの軌道上で2基目──さらに巨大な第二デス・スターの建造が始まった。' : '森の衛星エンドアの軌道上で、第二デス・スターの建造が始まった。'; } },
  { id: 'endor', grand: true, name: 'エンドアの罠', icon: '🕸', desc: '未完成の第二デス・スターを囮に、反乱軍艦隊を誘い込み一網打尽にする。',
    show: () => (S.flags.ds2 === 1 || S.flags.ds2 === 2) && S.rebels.active && !S.rebels.crushed && !S.flags.endorDone,
    req: () => S.ds2.progress >= 60 || S.flags.ds2 === 2 ? null : `第二デス・スター建造60%以上が必要（現在${S.ds2.progress}%）`,
    run: async () => endorTrap() },
  { id: 'review', grand: true, name: '帝国軍の観閲式', icon: '🎖', cost: 20, desc: () => `帝都の上空に艦隊を並べ、地上部隊を行進させて帝国の威容を銀河に示す（年1回）。艦隊と兵が多いほど効果が大きい。いまなら 恐怖 +${reviewGain().fear}・支持 +${reviewGain().support}`,
    show: () => S.flags.empire, req: () => S.flags.reviewYear === S.year ? '今年の観閲式はすでに行われた' : null,
    run: async () => {
      S.flags.reviewYear = S.year; const g = reviewGain();
      await siegeCine(planet('coruscant'), { review: true, sub: '帝国軍 観閲式', result: '帝国万歳！', win: true });
      S.rebels.anger += 2; return fx({ fear: g.fear, support: g.support }, `銀河中のホロネットが、帝国軍の威容を映し出した（艦隊戦力 ${fleetPower()}・地上部隊 ${troopTotal()}）。`);
    } },
  { id: 'central_bank', grand: true, name: '帝国中央銀行の設立', icon: '🏦', desc: () => `銀行グループを帝国の管理下に置き、自ら通貨を発行できるようにする。以後、毎年の歳入 +15・「帝国クレジットの増刷」が可能に。${S.debt ? `残っている国債${S.debt}は帳消しになる。` : ''}（銀行グループとの関係 -20／関係60以上なら穏便に移行し -5）`,
    show: () => S.flags.empire && !S.flags.centralBank,
    run: async () => {
      S.flags.centralBank = true; const soft = fac('bank').rel >= 60; rel('bank', soft ? -5 : -20); const d = S.debt; S.debt = 0;
      return fx({ credits: 40 }, `ムーニリンストの金庫は帝国の管理下に入った。${soft ? '銀行グループは渋々これを受け入れた。' : '銀行家たちは怒りに震えた。'}${d ? `国債${d}は帳消しになった。` : ''}`);
    } },
  { id: 'mint', name: '帝国クレジットの増刷', icon: '🪙', desc: () => `中央銀行に新たなクレジットを刷らせる。クレジット +${mintAmount()}（物価の上昇 +12：上がるほど毎年の歳入が目減りし、支持も下がる。現在 ${S.inflation || 0}・毎年 -6 ずつ落ち着く）`,
    show: () => S.flags.centralBank,
    run: async () => { const k = mintAmount(); S.inflation = (S.inflation || 0) + 12; const sp = S.inflation >= 36 ? -3 : S.inflation >= 24 ? -1 : 0; return fx({ credits: k, support: sp }, S.inflation >= 36 ? '刷られたクレジットが市場にあふれ、民は物価の高騰に苦しんでいる。' : '新たな帝国クレジットが刷られた。'); } },
  { id: 'xyston', grand: true, name: 'ファイナル・オーダー艦隊の建造', icon: '☠', cost: 50, desc: () => `エグゼゴルの地下で、惑星破壊砲を備えたジストン級スター・デストロイヤーを建造する。艦隊 +12%（現在 ${S.fo ? S.fo.fleet : 0}%）`,
    show: () => (S.flags.exile || (S.flags.empire && S.exegol.started)) && !(S.fo && S.fo.revealed), run: async () => { const F = ensureFO(); F.fleet = Math.min(100, F.fleet + 12); return `${S.flags.exile ? '' : '帝国の誰にも知られぬまま、'}ジストン級スター・デストロイヤーが次々と完成していく（艦隊 ${F.fleet}%）。`; } },
  { id: 'fo_seed', grand: true, name: '未知領域への密かな移送', icon: '⬢', cost: 40, desc: () => `コンティンジェンシー計画の備えとして、帝国の艦・将兵・造船技術を未知領域へ密かに送る。のちのファースト・オーダーの戦力 +10（現在 ${S.fo ? S.fo.first : 0}）。帝国の軍事力 -3`,
    show: () => S.flags.empire && !S.flags.exile && S.exegol.started, run: async () => { const F = ensureFO(); F.first = Math.min(100, F.first + 10); add('military', -3); return `未知領域の奥に、帝国の誰も知らない造船所と兵舎が築かれていく（${F.first}）。`; } },
  { id: 'fo_fund', name: 'ファースト・オーダーへの密かな援助', icon: '⬢', cost: 40, desc: () => `傀儡の指導者を通じて、ファースト・オーダーに資金と技術を流す。ファースト・オーダー +10（現在 ${S.fo ? S.fo.first : 0}）`,
    show: () => S.flags.exile && S.fo && S.fo.founded && !S.fo.revealed, run: async () => { S.fo.first = Math.min(100, S.fo.first + 10); return 'ファースト・オーダーは、出所の知れない資金で艦隊を膨らませた。'; } },
  { id: 'fo_recruit', name: 'ファースト・オーダーの徴募', icon: '⬢', cost: 30, desc: () => `辺境の子どもたちを連れ去り、生まれた時からストームトルーパーとして育てる。ファースト・オーダー +8（現在 ${S.fo ? S.fo.first : 0}）`,
    show: () => S.flags.exile && S.fo && S.fo.founded && !S.fo.revealed, run: async () => { S.fo.first = Math.min(100, S.fo.first + 8); S.rebels.anger += 3; return 'FN番号を与えられた子どもたちが、訓練施設に送られた。'; } },
  { id: 'doctrine', name: '国家方針の転換', icon: '🧭', modal: true, desc: () => `現在：${S.doctrine ? DOCTRINES[S.doctrine].name : '未定'}`, show: () => S.flags.empire,
    run: async () => {
      const keys = Object.keys(DOCTRINES);
      const i = await UI.modal({ portrait: 'secretary', speaker: '侍従官スライ・ムーア', title: '国家方針', body: '帝国をいかに統べるか、お定めください。', choices: [...keys.map(k => ({ label: DOCTRINES[k].name + (S.doctrine === k ? '（現行）' : ''), desc: DOCTRINES[k].desc })), { label: '変えない' }] });
      if (i >= keys.length || keys[i] === S.doctrine) { S.ap += 1; return null; }
      S.doctrine = keys[i]; return `国家方針を「${DOCTRINES[S.doctrine].name}」に転換した。`;
    } },
  /* --- 通常の勅命 --- */
  { id: 'bribe', name: '元老院工作', icon: '🏛', cost: 30, desc: '議員を買収し、支持を集める。疑念 +3', show: () => !S.flags.empire,
    run: async () => fx({ support: 6, exposure: 3 }) },
  { id: 'speech', name: '演説', icon: '📢', desc: () => S.flags.empire ? 'ホロネットで帝国の栄光を説く。' : '雄弁で民衆と議員の心を掴む。', show: () => true,
    run: async () => {
      const sc = await MG.speech({ words: speechWords(), title: S.flags.empire ? 'ホロネット演説' : '元老院演説' }), m = 0.4 + sc * 1.2;
      return (S.flags.empire ? fx({ support: Math.round(4 * m), fear: 2 }) : fx({ support: Math.round((4 + S.res.darkside / 40) * m) })) + `（演説 ${Math.round(sc * 100)}点）`;
    } },
  { id: 'scheme', name: '陰謀を巡らす', icon: '🕸', desc: '分離主義を育て、通商連合から裏金を得る。疑念 +4', show: () => !S.flags.warStarted && !S.flags.empire,
    run: async () => { const k = act('dooku') ? 12 : 7; S.separatists = Math.min(100, S.separatists + k); rel('trade', 3); return fx({ credits: 10, exposure: 4 }, `分離主義勢力 +${k}`); } },
  { id: 'tempt', name: 'アナキンと語らう', icon: '✦', desc: '選ばれし者の心に、暗黒面の種を蒔く。疑念 +3', show: () => S.flags.anakinMet && !S.flags.vader,
    run: async () => { const ws = await MG.whisper({ name: 'アナキン・スカイウォーカー', portrait: 'luke' }); const k = Math.round((R(6, 12) + S.res.darkside / 25) * (0.5 + ws)); S.anakin.corruption = Math.min(120, S.anakin.corruption + k); return fx({ exposure: 3 }, `アナキンの堕落度 +${k}（${Math.min(100, S.anakin.corruption)}/100）`); } },
  { id: 'meditate', name: 'フォースの瞑想', icon: '☯', desc: '暗黒面の力を研ぎ澄ます。暗黒面が高いほど老いは遅くなる。', show: () => true,
    run: async () => fx(S.age < 75 ? { darkside: 4, health: 2 } : { darkside: 4 }) },
  { id: 'rest', name: '静養', icon: '🛏', desc: '玉座を離れ、老いた身体を休める。', show: () => true,
    run: async () => fx({ health: Math.max(2, 6 - Math.floor(Math.max(0, S.age - 70) / 4)) }) },
  { id: 'intelnet', name: '諜報網の拡充', icon: '👁', cost: 20, desc: '密偵を放ち、銀河の秘密を探る。', show: () => true,
    run: async () => fx({ intel: 10 }) },
  { id: 'terror', name: '恐怖による統治', icon: '✊', desc: '見せしめの弾圧。反乱勢力を一時的に削るが怒りを買う。', show: () => S.flags.empire,
    run: async () => { if (S.rebels.active) { S.rebels.strength = Math.max(0, S.rebels.strength - 5); S.rebels.anger += 10; } return fx({ fear: 10, support: -4 }, '反乱勢力 -5 / 怒り +10'); } },
  { id: 'inquisitors', name: '尋問官部隊の創設', icon: '⛧', cost: 60, desc: 'ジェダイ狩りの専門部隊を組織し、毎年自動で残党を狩らせる。', show: () => S.flags.order66 && !S.flags.inquisitors,
    run: async () => { S.flags.inquisitors = true; S.inqCorps += 3; return '尋問官部隊が創設された（3名）。毎年ジェダイの残党を自動で狩り、捕虜を尋問して仲間に加えていく。'; } },
  { id: 'guardtrial', name: () => `${guardTitle()}の選抜`, icon: '🛡', cost: 30, modal: true, desc: () => `御前試合で腕利きを選び、${guardTitle()}に加える。陛下の${guardTitle()}：${guardsOf('emperor').length}/${empCap()}人`, show: () => true,
    run: async () => guardTrial() },
  { id: 'troops', name: '直属部隊の増強', icon: '⚔', cost: 40, desc: () => `陛下直属の精鋭を+15。クーデターや謀反に強くなり、総攻撃も有利に（${troopsOf('emperor')}/${troopCap('emperor')}）。最高司令官に預けることもできる。`,
    show: () => troopCap('emperor') > 0, req: () => troopsOf('emperor') >= troopCap('emperor') ? '定員に達している' : null,
    run: async () => { S.troops.emperor = Math.min(troopCap('emperor'), troopsOf('emperor') + 15); return `陛下の直属部隊は${troopsOf('emperor')}となった。`; } },
  { id: 'dissolve', grand: true, name: '帝国元老院の解散', icon: '🏛', desc: '最後の旧共和国の名残を消し去り、地方総督（モフ）に星系を直接支配させる。史実ではデス・スター完成とともに行われた。',
    show: () => S.flags.empire && !S.flags.senateDissolved, req: () => S.flags.ds === 2 || S.res.fear >= 60 ? null : 'デス・スターの完成か、恐怖60以上が必要',
    run: async () => {
      await Cine.card([{ text: '「たった今、皇帝陛下は元老院を永久に解散された」' }, { text: '「旧共和国の最後の名残は、一掃されたのだ」' }, { text: '帝国元老院、解散。', cls: 'big red' }], { glow: '#600', sound: Sound.doom });
      S.flags.senateDissolved = true; livePlanets().forEach(p => p.control = Math.min(100, p.control + 10)); rel('bank', -10); rel('trade', -10); S.rebels.anger += 15;
      return fx({ fear: 15, support: -12 }, '元老院は消え、星系はモフの直接支配下に入った（全星系の支配 +10・毎年の歳入 +10・反乱の怒り +15）。');
    } },
  { id: 'exegol', grand: true, name: 'エグゼゴル計画（シス・エターナル）', icon: '🜏', cost: 80, desc: '未知領域の秘境エグゼゴルで、信徒たちに不死の器（クローンの肉体）を造らせる。完成すれば一度だけ、死を越えて蘇れる。',
    show: () => S.flags.empire && !S.exegol.started,
    run: async () => {
      await Cine.card([{ text: '未知領域の奥深く、嵐に閉ざされた惑星──' }, { text: 'エグゼゴル。シスの信徒たちが、主を待っていた。' }], { glow: '#3a2a6a' });
      S.exegol.started = true; S.exegol.progress = 5;
      return '「シス・エターナル」が密かに動き始めた。毎年器の研究が進む（兵器開発局長の技術で加速。行幸でも進む）。';
    } },
  { id: 'levy', name: '特別税の徴収', icon: '💰', desc: () => S.flags.empire ? `恐怖を後ろ盾に臨時の税を取り立てる。クレジット +${levyAmount()}（支持 -3・恐怖 +2・反乱の怒り +4）` : `星系に臨時の税を課す。クレジット +${levyAmount()}（支持 -6・反乱の怒り +6）`,
    show: () => S.flags.chancellor, run: async () => { const k = levyAmount(); if (S.flags.empire) { S.rebels.anger += 4; return fx({ credits: k, support: -3, fear: 2 }, '帝国の徴税官たちが星系を回った。'); } S.rebels.anger += 6; return fx({ credits: k, support: -6 }, '臨時税が課された。'); } },
  { id: 'bonds', name: '国債の発行', icon: '📜', desc: () => `クレジット120を借りる。毎月15ずつ自動返済（総額150）。払えないと銀行グループとの関係が悪化する。現在の残高 ${S.debt}`,
    show: () => S.flags.chancellor, req: () => S.debt >= 150 ? '返済が済むまで新たな国債は発行できない' : null,
    run: async () => { S.debt += 150; rel('bank', 3); return fx({ credits: 120 }, '国債が発行された。'); } },
  { id: 'mining_rights', name: '採掘権の売却', icon: '⛏', desc: '辺境星系の採掘権を企業やハットに売る。クレジット +70（最も不安定な星系の支配 -6／通商連合・ハット +5）',
    show: () => S.flags.chancellor, run: async () => { const pl = lowestControl(); pl.control = Math.max(0, pl.control - 6); rel('trade', 5); rel('hutt', 5); return fx({ credits: 70 }, `${pl.name}の採掘権が売却された。`); } },
  { id: 'abdicate', grand: true, name: '譲位（大帝となる）', icon: '👑', desc: () => `後継者${S.heir && P(S.heir) ? dn(P(S.heir)) : ''}に帝位を譲り、陛下は「大帝（上皇）」として背後から帝国を動かす。新皇帝は毎年自ら政務を行い、陛下と同じくロイヤル・ガード10人と直属部隊を持つ。老いの進みが緩やかに。`,
    show: () => S.flags.empire && !S.flags.abdicated, req: () => { const h = S.heir && P(S.heir); return heirOk(h) ? null : '忠誠50以上の後継者（弟子・大宰相・軍最高司令官）の指名が必要'; },
    run: async () => {
      const h = P(S.heir);
      await Cine.card([{ text: '皇帝の玉座の前で、新たな皇帝が膝をつく──' }, { text: `「これより、${dn(h)}が銀河皇帝である」` }, { text: '大帝の影は、なお帝国を覆う。', cls: 'big red' }], { glow: '#600', sound: Sound.doom });
      S.flags.abdicated = true; S.newEmperor = h.id; h.post = null;
      if (S.rightHand.id === h.id) S.rightHand.id = null;
      h.loyalty = clamp100(h.loyalty + 10); h.ambition = clamp100(h.ambition + 5);
      deptCleanup(); guardCleanup(); autoArrange();
      return fx({ support: 8 }, `${dn(h)}が新たな銀河皇帝となった。陛下は大帝として、新皇帝と並ぶ権威を保つ。新皇帝の忠誠が落ちれば、大帝を除こうとするかもしれない。`);
    } },
  { id: 'restore', grand: true, name: '帝位に復する', icon: '♛', desc: () => `新皇帝${newEmperor() ? dn(newEmperor()) : ''}を退け、自ら再び皇帝となる。退けられた者は最高司令官の位に戻るが、深く恨む。`,
    show: () => S.flags.abdicated && newEmperor(),
    run: async () => { const e = newEmperor(); S.newEmperor = null; S.flags.abdicated = false; e.rank = RANKS.TOP; e.loyalty = clamp100(e.loyalty - 25); e.ambition = clamp100(e.ambition + 15); guardCleanup(); autoArrange(); return fx({ fear: 5, support: -5 }, `大帝は再び帝位に就いた。${dn(e)}は最高司令官に戻された。`); } },
  { id: 'seek', name: '素質ある者を探す', icon: '✧', cost: 50, desc: 'フォースに敏感な者を銀河中から探し出す（見つかった者は暗黒面に引き入れられる）。',
    show: () => S.flags.empire && S.recruited < NEW_SITH.length && !S.people.some(p => p.status === 'candidate' && p.kind === 'force'), req: () => S.res.intel >= 30 ? null : '諜報30以上が必要',
    run: async () => {
      const [darth, name] = NEW_SITH[S.recruited++];
      S.people.push({ id: 'new' + S.recruited, name, darth, kind: 'force', portrait: 'sith', bio: '陛下が見出した、フォースに敏感な若者。修行で伸びる。',
        s: { force: R(56, 70), command: R(30, 60), politics: R(20, 55), intrigue: R(30, 65), tech: R(20, 50) }, loyalty: R(60, 78), ambition: R(30, 50), susc: 0.8,
        status: 'candidate', role: null, post: null, directive: 'auto', lastAction: '─', back: 0, plotting: false, rank: 1, merit: 0 });
      add('intel', -10); return `素質ある若者<b>${name}</b>を見出した。「シスの系譜」から暗黒面に引き入れられる。`;
    } },
];
async function guardTrial() {
  const lv = S.flags.empire ? 16 : S.flags.chancellor ? 8 : 0;
  const cands = Array.from({ length: 4 }, () => makeGuard(lv));
  const hired = [];
  while (true) {
    const left = cands.filter(c => !hired.includes(c));
    const eg = guardsOf('emperor'), weak = eg.slice().sort((a, b) => a.skill - b.skill)[0];
    const plan = c => eg.length < empCap() ? `陛下の${guardTitle()}に加える` : weak && c.skill > weak.skill ? `陛下の護衛の${weak.name}（武勇${weak.skill}）と入れ替え、${weak.name}は予備へ` : '予備として採用（重要人物の護衛に回せる）';
    const i = await UI.modal({ portrait: 'guard', speaker: '近衛隊長', title: `${guardTitle()}の選抜 ─ 御前試合`,
      body: `御前試合を勝ち抜いた者たちです。採用するたびに支度金としてクレジット10がかかり、毎年1人あたりクレジット2の俸給が必要です。<br>陛下の${guardTitle()}：<b>${eg.length}/${empCap()}人</b>　重要人物の護衛の上限は階級で決まります（最高位で${RANKS.guards[RANKS.TOP]}人）`,
      choices: [...left.map(c => ({ label: `${c.name}　武勇 ${c.skill} ／ 忠誠 ${c.loyalty}`, desc: S.res.credits >= 10 ? plan(c) : 'クレジットが足りない' })), { label: hired.length ? '選抜を終える' : '誰も採らない' }] });
    if (i >= left.length) break;
    const c = left[i];
    if (S.res.credits < 10) { UI.toast('クレジットが足りない'); continue; }
    add('credits', -10); hired.push(c); S.guards.push(c);
    if (eg.length < empCap()) c.assign = 'emperor';
    else if (weak && c.skill > weak.skill) { weak.assign = null; c.assign = 'emperor'; }
    else c.assign = null;
    Sound.stomp();
  }
  guardCleanup();
  if (S.rightHand.id && hired.some(c => !c.assign)) autoArrange();
  if (!hired.length) return '今回は誰も採用されなかった。';
  return `${hired.map(c => `<b>${c.name}</b>（武勇${c.skill}）`).join('、')}が${guardTitle()}に加わった。<br>予備の者は「近衛兵」画面から弟子や重臣の護衛につけられます（「自動編成」も可）。`;
}
function nextBase(exclude) {
  const order = ['yavin', 'hoth', 'endor', 'dagobah', 'kashyyyk'];
  const c = order.filter(id => id !== exclude && planet(id) && !planet(id).destroyed);
  return c[R(0, c.length - 1)] || 'hoth';
}
function actionName(a) { return typeof a.name === 'function' ? a.name() : a.name; }
function actionState(a) {
  if (!a.show()) return null;
  if (S.ap < 1) return '勅命が溜まっていない（時が経てば溜まる）';
  if (a.cost && S.res.credits < a.cost) return `クレジット${a.cost}が必要`;
  return a.req ? a.req() : null;
}
async function doAction(id) {
  if (busy || S.over) return;
  const a = ACTIONS.find(x => x.id === id);
  const why = actionState(a);
  if (why) { UI.toast(why); return; }
  busy = true;
  Sound.click();
  S.ap -= 1; if (a.cost) add('credits', -a.cost);
  if (!a.grand && !a.modal) UI.stamp();
  try {
    const res = await a.run();
    if (res) log(`【${actionName(a)}】${res}`, a.grand ? 'grand' : '');
    if (res && a.grand && !S.over) await UI.modal({ portrait: 'secretary', speaker: '侍従官スライ・ムーア', title: actionName(a), body: res, choices: [{ label: '下がってよい' }] });
    else if (res) UI.toast(res.replace(/<[^>]+>/g, ''));
  } catch (e) { console.error(e); }
  busy = false;
  if (await checkEnd()) return;
  for (const ev of EVENTS.filter(e => e.once && !S.seen[e.id] && e.prio >= 85 && safeCond(e))) { await runEvent(ev); if (await checkEnd()) return; }
  UI.render(); save();
}

/* ---- シス・人事・外交の操作（勅命を消費するもの） ---- */
async function seduce(id) {
  if (busy || S.over) return;
  const p = P(id);
  if (S.ap < 1) { UI.toast('勅命が溜まっていない（時が経てば溜まる）'); return; }
  if (siths().length >= 4) { UI.toast('手駒はこれ以上抱えられない（弟子＋手駒3人まで）'); return; }
  busy = true; S.ap -= 1;
  const ws = await MG.whisper({ name: p.name, portrait: p.portrait });
  const chance = clampP(p.susc * 0.6 + S.res.darkside / 250 + (ws - 0.5) * 0.4);
  let res;
  if (Math.random() < chance) res = `${p.name}は暗黒面の囁きに屈した（成功率 ${Math.round(chance * 100)}%）。<br>` + recruitSith(id, apprenticeAny() ? 'agent' : 'apprentice');
  else { p.susc = Math.max(0.1, p.susc - 0.15); res = `${p.name}は誘いを拒んだ（成功率 ${Math.round(chance * 100)}%）。次はさらに難しくなるだろう。`; if (PEOPLE[p.id] && PEOPLE[p.id].jedi) { add('exposure', 10); res += '<br>⚠ ジェダイは評議会に報告した（疑念 +10）'; } }
  log(`【暗黒面への誘い】${res}`, 'ev');
  busy = false;
  await UI.modal({ portrait: p.portrait, speaker: p.name, title: '暗黒面への誘い', body: res, choices: [{ label: '下がってよい' }] });
  UI.render(); save();
}
async function executeApprentice(id) {
  const a = act(id); if (!a || busy) return;
  const i = await UI.modal({ portrait: a.portrait, speaker: dn(a), title: '弟子の処断', body: `${dn(a)}を処断し、弟子の座を空けますか？<br>シスの師が弟子を葬るのは珍しいことではない。だが抵抗されれば、陛下も無傷では済まない。<br>（${dn(a)}：武勇 ${a.s.force}）`, choices: [{ label: '処断する' }, { label: 'やめておく' }] });
  if (i !== 0) return;
  const ls = await MG.lightning({ foe: dn(a), portrait: a.portrait, title: '弟子の処断' });
  const E = S.res.darkside + S.res.health / 3 + R(0, 40) + (agents().length ? 10 : 0) + (ls - 0.5) * 60, A = a.s.force + R(0, 40);
  let res;
  if (E >= A) { kill(a); add('fear', 5); agents().forEach(g => g.loyalty = clamp100(g.loyalty - 5)); res = `${dn(a)}は師の稲妻に斃れた。弟子の座は空いた──手駒たちは震え上がっている（手駒の忠誠 -5）。`; }
  else { hurt(25); a.role = null; a.status = 'lost'; a.back = S.year + 6; a.loyalty = 10; a.ambition = 90; res = `${dn(a)}は抵抗し、陛下に深手を負わせて逃亡した（健康 -25）。いずれ復讐に戻るだろう……。`; }
  log(`【弟子の処断】${res}`, 'grand');
  await UI.modal({ portrait: 'emperor', speaker: '皇帝', title: '弟子の処断', body: res, choices: [{ label: '……' }] });
  if (await checkEnd()) return;
  UI.render(); save();
}
async function diplomacy(fid, kind) {
  if (busy || S.over) return;
  const f = fac(fid), d = fdef(fid);
  if (S.ap < 1) { UI.toast('勅命が溜まっていない（時が経てば溜まる）'); return; }
  let res;
  if (kind === 'envoy') {
    if (S.res.credits < 20) { UI.toast('クレジット20が必要'); return; }
    const v = holder('vice'); const k = 8 + Math.round((v ? v.s.politics : 30) / 10);
    S.ap -= 1; add('credits', -20); f.rel = clamp100(f.rel + k);
    res = `${d.name}に使節を送った（関係 +${k}${v ? `／使節：${v.name}` : ''}）`;
  } else if (kind === 'treaty') {
    if (f.rel < 60) { UI.toast('関係60以上が必要'); return; }
    S.ap -= 1; f.treaty = true; f.rel = clamp100(f.rel + 10);
    res = `${d.name}と条約を結び、同盟関係となった！（毎年：${d.ally}）`;
  } else {
    if (S.res.military < 60) { UI.toast('軍事力60以上が必要'); return; }
    S.ap -= 1; f.rel = clamp100(f.rel - 18); f.treaty = false; add('fear', 5);
    const p = planet(d.planet); if (p && !p.destroyed) p.control = Math.min(100, p.control + 20);
    res = `艦隊で${d.name}を威圧した（関係 -18 / 恐怖 +5${p ? ` / ${p.name}の支配 +20` : ''}）`;
  }
  log(`【外交】${res}`, '');
  UI.toast(res.replace(/<[^>]+>/g, ''));
  UI.render(); save();
}

/* ---- 行幸 ---- */
function troopKind() { return S.flags.empire ? 'trooper' : S.flags.clonesOrdered ? 'clone' : 'sguard'; }
function arrivalOpts(theme, place, lines, sub) {
  const emp = S.flags.empire;
  return {
    theme, place, lines, sub: sub || yearStr(S.year),
    troop: troopKind(), royal: emp,
    cols: Math.max(3, Math.min(9, 3 + Math.floor(troopTotal() / 30))), rear: troopTotal() >= 30 ? Math.floor(troopTotal() / 40) : 0, atat: walkers().atat, atst: walkers().atst,
    kneeler: emp && act('anakin') ? 'vader' : 'officer',
    announce: emp ? '皇帝陛下、ご到着！' : S.flags.chancellor ? '最高議長閣下、ご到着！' : 'パルパティーン議員、ご到着',
  };
}
const VISITS = {
  exegol: () => ({ theme: 'mustafar', place: 'エグゼゴル ─ シスの城塞', lines: [{ who: 'シス・エターナルの信徒', text: '「我らが主よ……御身の器は、ここに」' }, { who: '皇帝', text: '「急げ。余の時は、無限ではない」' }],
    effect: () => { S.exegol.progress = Math.min(100, S.exegol.progress + 12); return fx({ darkside: 4 }, '不死の器の研究 +12%'); } }),
  coruscant: () => ({ theme: 'coruscant', place: 'コルサント ─ 皇宮', lines: [{ who: '侍従官', text: S.flags.empire ? '「陛下のご帰還を、帝都の全臣民がお待ち申し上げておりました」' : '「議長閣下、元老院の皆様がお待ちです」' }, { who: '皇帝', text: '「民の顔を見ておくのも、たまには悪くない」' }],
    effect: () => fx({ support: 6, fear: 2 }) }),
  naboo: () => ({ theme: 'naboo', place: 'ナブー ─ シード', lines: [{ who: 'ナブーの総督', text: '「故郷へようこそお戻りくださいました」' }, { who: '皇帝', text: '「懐かしい風だ……しばし身を休めるとしよう」' }],
    effect: () => fx({ health: 8, support: 3 }) }),
  kamino: () => ({ theme: 'kamino', place: 'カミーノ ─ ティポカ・シティ', lines: [{ who: '製造主任', text: '「新たなクローン部隊の育成は順調です」' }, { who: '皇帝', text: '「数を揃えよ。戦は数で決まる」' }],
    effect: () => S.flags.clonesOrdered ? fx({ military: 10 }) : fx({ intel: 6 }) }),
  mustafar: () => ({ theme: 'mustafar', place: 'ムスタファー ─ シスの城', lines: [{ who: 'シスの者たち', text: '「我が主よ、ご命令を」' }, { who: '皇帝', text: '「そなたらの忠誠、余は忘れぬぞ」' }],
    effect: () => { siths().forEach(a => { a.loyalty = clamp100(a.loyalty + 8); a.ambition = clamp100(a.ambition - 3); }); return `シスの密会。弟子と手駒の忠誠 +8 / 野心 -3`; } }),
  deathstar: () => ({ theme: 'deathstar', place: 'デス・スター ─ 第一ドッキングベイ', lines: [
      { who: '司令官', text: '「陛下、ようこそお越しくださいました。建造は全力で進めております」' },
      ...(act('anakin') ? [{ who: 'ダース・ベイダー', text: '「我が主よ。すべては御心のままに」' }, { who: '皇帝', text: '「面を上げよ、ベイダー卿。……司令官、完成を急がせよ」' }] : [{ who: '皇帝', text: '「よろしい。余の到着をもって、作業の手を倍にせよ」' }])],
    effect: () => { S.ds.progress = Math.min(100, S.ds.progress + 14); return fx({ fear: 5 }, 'デス・スター建造 +14%'); } }),
  ds2: () => ({ theme: 'ds2', place: '第二デス・スター ─ エンドア軌道上', lines: [
      { who: '司令官', text: '「陛下、予定どおりの進捗でございます……ご期待に沿えるよう全力を」' },
      ...(act('anakin') ? [{ who: 'ダース・ベイダー', text: '「陛下はご到着なされた。言い訳はもう通用せぬぞ、司令官」' }] : []),
      { who: '皇帝', text: '「すべては余の計画どおりに進んでおる」' }],
    effect: () => { S.ds2.progress = Math.min(100, S.ds2.progress + 14); return fx({ fear: 5 }, '第二デス・スター建造 +14%'); } }),
};
function visitTargets() {
  const list = livePlanets().map(p => ({ id: p.id, name: p.name }));
  if (S.exegol.started) list.push({ id: 'exegol', name: 'エグゼゴル' });
  if (S.flags.ds === 1 || S.flags.ds === 2) list.unshift({ id: 'deathstar', name: 'デス・スター' });
  if (S.flags.ds2 === 1) list.unshift({ id: 'ds2', name: '第二デス・スター' });
  return list;
}
async function visit(id) {
  if (busy || S.over) return;
  if (S.flags.exile) { UI.toast('エグゼゴルに潜む身では、行幸はできない'); return; }
  if (S.ap < 1) { UI.toast('勅命が溜まっていない（時が経てば溜まる）'); return; }
  busy = true; S.ap -= 1;
  let v;
  if (VISITS[id]) v = VISITS[id]();
  else {
    const p = planet(id);
    const f = S.factions.find(x => fdef(x.id).planet === id);
    v = { theme: p.theme, place: p.name, lines: [{ who: '総督', text: `「陛下自ら${p.name}にお越しくださるとは……光栄の至りにございます」` }, { who: '皇帝', text: '「この星の忠誠、余の目で確かめに来たのだ」' }],
      effect: () => { p.control = Math.min(100, p.control + 15); if (f) f.rel = clamp100(f.rel + 8); return fx({ fear: 2 }, `${p.name}の支配 +15${f ? ` / ${fdef(f.id).name}との関係 +8` : ''}`); } };
  }
  const ls = await MG.landing({ place: v.place });
  await Cine.arrival(arrivalOpts(v.theme, v.place, v.lines));
  let res = v.effect();
  if (ls >= 0.8) res += '<br>' + fx({ fear: 2, support: 2 }, '見事な着陸に、出迎えの者たちは息を呑んだ。');
  else if (ls < 0.3) { hurt(3); res += '<br>荒い着陸で陛下はお身体を打たれた（健康 -3）。'; }
  for (const m of S.jedi.masters) if (S.flags.order66 && m.alive && !m.found && m.loc === id && Math.random() < 0.6) { m.found = true; res += `<br>★ この星にジェダイ・マスター${m.name}の気配を感じ取った！`; }
  if (S.rebels.active && !S.rebels.baseFound && S.rebels.base === id && Math.random() < 0.5) { S.rebels.baseFound = true; res += '<br>★ この星に反乱軍の秘密基地があると判明した！'; }
  log(`【行幸：${v.place}】${res}`, 'visit');
  busy = false;
  UI.toast('行幸：' + res.replace(/<[^>]+>/g, ' '));
  UI.render(); save();
}

/* ---- エンドア ---- */
async function endorTrap() {
  S.flags.endorDone = true;
  await Cine.arrival(arrivalOpts('ds2', '第二デス・スター ─ 玉座の間', [{ who: '皇帝', text: '「反乱軍の艦隊が、余の罠へと向かっておる」' }, { who: '皇帝', text: '「この兵器は──完全に機能しているのだ」' }]));
  const l = master('luke');
  if (l && l.alive && act('anakin')) { S.flags.lukeCaptured = true; S.seen.luke_throne = true; await lukeThrone(); if (S.over) return null; }
  const chance = 0.25 + S.res.military / 400 + Math.min(S.ds2.progress, 100) / 350 + (act('anakin') ? 0.05 : 0) + militaryBonus() / 150 + (S.flags.bothanLeak ? 0.12 : 0) + fleetPower() / 3000;
  if (Math.random() < chance) {
    await Cine.superlaser('反乱同盟の主力艦隊');
    S.rebels.crushed = true; S.rebels.strength = 0;
    return fx({ fear: 20, support: 5 }, '主砲の斉射が反乱艦隊を薙ぎ払った。<b>反乱同盟は壊滅した！</b>');
  }
  await Cine.card([{ text: '森の衛星で、シールド発生装置が破壊された──' }, { text: '反乱軍の戦闘機が、第二デス・スターの内部へ突入していく。' }, { text: '第二デス・スター、爆散。', cls: 'big red' }], { glow: '#ff6a00', sound: Sound.boom });
  S.flags.ds2 = 3; S.rebels.strength = Math.min(99, S.rebels.strength + 20); add('military', -25);
  const g = siths()[0];
  const eg = guardsOf('emperor').length;
  if (g || Math.random() < 0.3 + eg * 0.1) { hurt(25); const lost = eg ? guardLoss('emperor', Math.min(eg, 2)) : ''; return `陛下は${g ? dn(g) + 'に守られ' : guardTitle() + 'と共に'}脱出艇で辛くも脱出した（健康 -25 / 反乱勢力 +20 / 軍事力 -25）${lost ? `。殿を務めた${lost}は戻らなかった` : ''}。`; }
  S.over = true; S.cause = 'endor'; return null;
}

/* ---- 終局 ---- */
const GAMEOVER = {
  fallen: { title: '志半ばにて', lines: ['陛下は倒れた。', 'それは天寿ではなかった。', '大計は、未完のまま闇に消えた。'] },
  rebels: { title: '帝国崩壊', lines: ['反乱同盟の艦隊が帝都の空を埋め尽くした。', '臣民は皇帝像を引き倒し、歓声を上げた。', '銀河帝国は、崩壊した。'] },
  ousted: { title: '失脚', lines: ['元老院の支持を完全に失った。', 'パルパティーンの名は歴史の片隅に追いやられた。'] },
  impeached: { title: '罷免', lines: ['元老院は最高議長の罷免を決議した。', '権力の座を追われた男に、再起の機会は訪れなかった。'] },
  exposed: { title: '正体露見', lines: ['ジェダイ・マスターの刃が、シス卿を捉えた。', '暗黒卿の野望は、共和国の灯の下で潰えた。'] },
  warlost: { title: '共和国の敗北', lines: ['分離主義勢力のドロイド軍がコルサントに降り立った。', '自ら仕掛けた戦争に、陛下は呑み込まれた。'] },
  bankrupt: { title: '財政破綻', lines: ['給与の途絶えた軍が反乱を起こした。', '空の国庫の前で、玉座は脆くも崩れ去った。'] },
  civilwar: { title: '銀河内乱', lines: ['諸勢力が次々と帝国に背を向けた。', '民の支持を失った帝国は、内側から引き裂かれた。'] },
  coup: { title: 'クーデター', lines: () => [`${S.traitor || '軍司令官'}の艦隊が帝都を制圧した。`, '玉座の間に、軍靴の音が響く。', '人を信じすぎたシスは、人に裏切られた。'] },
  shaft: { title: '選ばれし者の帰還', lines: ['ベイダーは主を頭上高く抱え上げた。', 'そして──反応炉の深淵へと投げ落とした。', '選ばれし者は、フォースにバランスをもたらした。'] },
  betrayed: { title: '弟子の裏切り', lines: () => [`${S.traitor || '弟子'}の刃が、師を貫いた。`, 'それこそがシスの道──', '弟子はいつか、師を超えるのだ。'] },
  fall: { title: '帝国の落日', lines: () => ['刺客の刃は、ついに皇帝に届いた。', '主を失った帝国は、たちまち分裂していった。', ...((S.successor && S.successor.lines) || []), `銀河の覇者となったのは──${(S.successor && S.successor.name) || '新たな勢力'}であった。`] },
  exegol: { title: 'エグゼゴルに死す', lines: ['抵抗勢力の艦隊が、エグゼゴルの空を埋め尽くした。', '銀河中から集まった名もなき船が、ファイナル・オーダーを打ち破った。', '皇帝は、ついに二度目の死を迎えた。'] },
  endor: { title: 'エンドアに死す', lines: ['第二デス・スターは炎に包まれた。', '脱出艇は間に合わなかった。', '皇帝は、自らの罠の中で果てた。'] },
};
function mintAmount() { return Math.max(30, 90 - Math.round((S.inflation || 0) * 0.8)); }
function reviewGain() { const p = fleetPower(), t = troopTotal(); return { fear: Math.min(12, 2 + Math.round(p / 25) + Math.round(t / 40)), support: Math.min(8, 1 + Math.round(p / 40) + Math.round(t / 60)) }; }
function fleetCounts() {
  const c = { sd: 0, ssd: 0, fighters: 0 };
  for (const d of S.ships.designs) { const k = d.cat === 'fighter' ? 'fighters' : d.cat; if (c[k] !== undefined) c[k] += d.count; }
  return c;
}
function siegeCine(p, o = {}) {
  const c = fleetCounts();
  return Cine.siege({ place: p ? p.name : '', theme: p ? p.theme : 'desert', ...c, troops: troopTotal(), atat: walkers().atat, atst: walkers().atst, rebels: S.rebels.active && !S.rebels.crushed ? S.rebels.strength : 30, troop: troopKind(), planetGrad: !p ? 'g-planet' : ['desert'].includes(p.theme) ? 'g-gas' : p.theme === 'mustafar' ? 'g-gas' : p.theme === 'ice' ? 'g-moon' : p.theme === 'forest' || p.theme === 'swamp' ? 'g-endor' : 'g-planet', ...o });
}
/* ====== 最後の抵抗：滅亡の淵で、育てた艦隊と兵で抗う ====== */
const LASTSTAND_CAUSES = ['civilwar', 'bankrupt', 'rebels', 'coup'];
function canLastStand(cause) { return S.flags.empire && !S.flags.exile && !S.ended && LASTSTAND_CAUSES.includes(cause) && (S.lastStandAt ?? -99) <= S.year - 10; }
function successorPower() {
  const amb = S.people.filter(p => p.status === 'active' && p.role && p.kind !== 'force' && p.ambition >= 60).sort((a, b) => b.ambition + b.s.command - a.ambition - a.s.command)[0];
  if (S.cause === 'coup' && S.traitor) return { name: `${S.traitor}の軍事政権`, lines: [`宮殿を制した${S.traitor}は「帝国の守護者」を名乗った。`, 'だがモフたちはそれを認めず、帝国は軍閥の群れへと砕け散った。'] };
  if (S.rebels.active && !S.rebels.crushed && S.rebels.strength >= 40) return { name: '新共和国', lines: ['反乱同盟は解放した星系を束ね、「新共和国」を宣言した。', '帝国の残党は辺境に追いやられ、かつての版図の一隅を守るだけの弱小勢力となった。'] };
  if (amb) return { name: `${amb.name}の軍閥`, lines: [`${amb.name}は皇帝の遺した艦隊を掌握し、自らの旗を掲げた。`, 'コルサントに残った帝国政府は、名ばかりの弱小勢力に落ちぶれた。'] };
  const f = S.factions.slice().sort((a, b) => a.rel - b.rel)[0];
  const nm = { trade: '通商連合の企業連合', bank: 'インターギャラクティック銀行グループ', hutt: 'ハット・カルテル', kuat: 'クワット艦隊財閥', wookiee: 'キャッシーク解放同盟', mon: 'モン・カラマリ連合' }[f && f.id] || '辺境の諸勢力';
  return { name: nm, lines: [`混乱に乗じて、${nm}が銀河の交易路を次々と押さえていった。`, '帝国はコルサントとその周辺を治めるだけの弱小勢力となり、銀河の覇権は新たな者の手に移った。'] };
}
async function lastStand(cause) {
  busy = true; S.over = false; S.crisis = true; Sound.refreshMusic();
  const intro = {
    civilwar: ['諸勢力が帝国に背を向け、各地で反乱の火の手が上がった。', '陛下──まだ、終わりではございません。'],
    bankrupt: ['給与の途絶えた軍の一部が反乱を起こし、星系が次々と離反していく。', '忠誠を保つ艦隊を集め、反逆者を討つほかございません。'],
    rebels: ['反乱同盟の総攻撃が始まった。', '帝国の版図が、音を立てて崩れていく──'],
    coup: [`${S.traitor || '反逆者'}の軍が帝都に迫っている。`, '忠実な艦隊はまだ陛下の命を待っております。'],
  }[cause];
  await Cine.card([{ text: intro[0] }, { text: intro[1], cls: 'red' }], { title: '帝国存亡の危機', sub: yearStr(S.year), glow: '#8a1a1a' });
  const c = fleetCounts();
  const fronts = cause === 'coup' ? [planet('coruscant')] : livePlanets().filter(p => p.id !== 'coruscant').sort((a, b) => a.control - b.control).slice(0, 3);
  let wins = 0; const need = Math.ceil(fronts.length * 2 / 3);
  for (let i = 0; i < fronts.length; i++) {
    const p = fronts[i];
    const foe = cause === 'coup' ? `${S.traitor || '反逆者'}の艦隊` : cause === 'rebels' ? '反乱同盟軍' : '反乱した星系軍';
    const mine = Math.round((S.fo ? S.fo.fleet / 3 : 0) + fleetPower() / 3 + groundPower() / 4 + S.res.military / 4 + militaryBonus() + (S.flags.ds === 2 || S.flags.ds2 === 2 ? 15 : 0));
    const theirs = Math.round(35 + (cause === 'rebels' ? S.rebels.strength / 2 : 20) + (cause === 'coup' ? 25 : 0) + i * 6);
    const ch = await UI.modal({ portrait: holder('military') ? holder('military').portrait || 'officer' : 'officer', speaker: '帝国軍司令部', title: `${p.name}──${foe}（${i + 1}/${fronts.length}）`,
      body: `${p.name}が${foe}の手に落ちようとしています。<br>帝国の戦力：艦隊戦力 ${fleetPower()}（SD ${c.sd}・SSD ${c.ssd}・TIE ${c.fighters}個中隊）・地上部隊 ${troopTotal()}・軍事力 ${S.res.military}<br>見込み：<b>${mine >= theirs + 15 ? '優勢' : mine >= theirs - 10 ? '五分' : '劣勢'}</b>`,
      choices: [{ label: '全艦隊と地上部隊で鎮圧に向かう', desc: '勝てば星系を取り戻す。負ければ艦と兵を失う' }, ...(S.flags.ds === 2 || S.flags.ds2 === 2 ? [{ label: 'デス・スターを差し向ける', desc: '確実に鎮圧するが、恐怖と怒りが激増する（支持 -8）' }] : []), { label: '見捨てる', desc: '戦力を温存し、この星系を手放す' }] });
    const hasDS = S.flags.ds === 2 || S.flags.ds2 === 2;
    if (ch === 0) {
      const as = await MG.aim({ target: `${p.name}の${foe}`, title: '艦隊砲撃 照準', color: '#4a6a8a' });
      const win = mine + R(0, 35) + (as - 0.5) * 30 >= theirs + R(0, 35);
      await siegeCine(p, { enemy: true, win, result: win ? `${p.name}、鎮圧` : `${p.name}、陥落`, sub: '反乱鎮圧' });
      if (win) { wins++; p.control = Math.max(p.control, 60); add('fear', 4); log(`⚔ ${p.name}の反乱を鎮圧した`, 'rep'); }
      else { p.control = 0; add('military', -12); const big = S.ships.designs.filter(d => d.count && d.cat === 'sd')[0]; if (big) big.count = Math.max(0, big.count - Math.max(1, Math.ceil(big.count / 5))); S.troops.emperor = Math.max(0, troopsOf('emperor') - 10); log(`⚔ ${p.name}での戦いに敗れ、艦と兵を失った`, 'rep'); }
    } else if (ch === 1 && hasDS) {
      await siegeCine(p, { enemy: true, win: true, result: `${p.name}、恐怖に屈す`, sub: 'デス・スター出撃', ground: false });
      wins++; p.control = Math.max(p.control, 50); add('fear', 10); add('support', -8); S.rebels.anger += 15;
    } else { p.control = 0; log(`${p.name}は帝国の手を離れた`, 'rep'); }
  }
  // 寝所への刺客
  const ng = guardsOf('emperor').length;
  const atk = 45 + (need - wins) * 18 + R(0, 40) + (cause === 'coup' ? 20 : 0);
  const mode = await UI.modal({ portrait: 'guard', speaker: 'ロイヤル・ガード', title: '寝所に迫る刺客', body: `混乱に乗じ、${cause === 'coup' ? S.traitor + 'の放った' : '反逆者たちの'}刺客が陛下の寝所へ忍び込みました。<br>寝所を守るロイヤル・ガード：${ng}名`,
    choices: [{ label: 'ガードに任せる', desc: '近衛兵の腕と忠誠を信じる' }, { label: '自らフォースの稲妻で迎え撃つ', desc: '暗黒面の力で返り討ちにする。だが傷を負うかもしれない' }] });
  let def = guardPower('emperor') * 0.6 + S.res.darkside / 3 + R(0, 30) + (apprentice() ? 15 : 0);
  if (mode === 1) { const sc = await MG.lightning({ foe: '刺客', portrait: 'officer' }); def += 20 + sc * 40; if (Math.random() < 0.4) hurt(R(5, 15)); }
  const survived = def >= atk;
  await Cine.bedchamber({ guards: ng, assassins: 4 + Math.max(0, need - wins) * 3, survived, who: cause === 'coup' ? `${S.traitor}の刺客` : '刺客' });
  if (ng) guardLoss('emperor', survived ? R(0, 2) : ng);
  S.crisis = false;
  if (!survived) {
    S.successor = successorPower(); S.lastStandAt = S.year;
    busy = false; S.over = true; S.cause = 'fall'; return false;
  }
  S.lastStandAt = S.year; S.over = false; S.cause = null;
  if (cause === 'coup' && S.traitorId) { const t = P(S.traitorId); if (t && t.status !== 'dead') kill(t); }
  if (wins >= need) {
    S.res.support = Math.max(S.res.support, 35); S.factions.forEach(f => { if (f.rel <= 20) f.rel = 26; });
    if (S.rebels.active) S.rebels.strength = Math.min(S.rebels.strength, 55); S.rebels.anger = Math.max(0, S.rebels.anger - 30);
    S.brokeYears = 0; S.res.credits = Math.max(S.res.credits, 80); add('fear', 10);
    await Cine.card([{ text: '反乱は鎮圧され、刺客は斃れた。' }, { text: '反逆者の資産は没収され、帝国は再び立ち上がる。', cls: 'gold' }], { title: '帝国、健在なり', glow: '#8a6a1a', sound: Sound.fanfare });
    log('【最後の抵抗】反乱を鎮圧し、帝国は危機を乗り越えた', 'grand');
  } else {
    S.res.support = Math.max(S.res.support, 25); S.factions.forEach(f => { if (f.rel <= 20) f.rel = 22; });
    if (S.rebels.active) S.rebels.strength = Math.min(S.rebels.strength, 75); S.brokeYears = 0; S.res.credits = Math.max(S.res.credits, 40);
    add('military', -15);
    await Cine.card([{ text: '陛下は生き延びた。' }, { text: 'だが多くの星系を失い、帝国は深い傷を負った。', cls: 'red' }], { title: '落日の帝国', glow: '#5a1a1a' });
    log('【最後の抵抗】陛下は生き延びたが、帝国は多くを失った', 'grand');
  }
  busy = false; Sound.refreshMusic(); UI.render(); save();
  return true;
}
async function gameOver(kind) {
  if (S.ended) return; S.ended = true;
  S.over = true; busy = true;
  const g = GAMEOVER[kind] || GAMEOVER.fallen;
  const lines = typeof g.lines === 'function' ? g.lines() : g.lines;
  log(`【終焉】${g.title}`, 'grand');
  localStorage.removeItem(SAVE_KEY);
  await Cine.ending(lines, g.title, false);
  await UI.final({ title: g.title, rank: '敗北', desc: lines.join('<br>') + `<br><br>${yearStr(S.year)}・${S.age}歳`, win: false });
}
function heirOk(h) { if (h && isNewEmp(h) && h.status === 'active') return true; return !!h && h.status === 'active' && h.loyalty >= 50 && (h.role === 'apprentice' || (h.role === 'official' && (h.post === 'vice' || h.post === 'military'))); }
function evaluate() {
  const heir = S.heir ? P(S.heir) : null;
  return [
    { key: 'empire', label: '銀河帝国の樹立', ok: !!S.flags.empire },
    { key: 'jedi', label: 'ジェダイの根絶（残党・マスター全滅）', ok: !!S.flags.order66 && S.jedi.count <= 0 && S.jedi.masters.every(m => !m.alive) },
    { key: 'rebels', label: '反乱同盟の撃滅', ok: !!S.rebels.crushed },
    { key: 'heir', label: '忠実な後継者への継承（弟子、または宰相・軍最高司令官／忠誠50以上）', ok: heirOk(heir), heir },
  ];
}
async function naturalDeath() {
  if (S.ended) return; S.ended = true;
  S.over = true; busy = true;
  const goals = evaluate(); const n = goals.filter(g => g.ok).length;
  const heir = goals[3].heir;
  const ranks = ['D ─ 忘れられし暴君', 'C ─ 未完の大計', 'B ─ 揺らぐ遺産', 'A ─ 暗黒の黄金時代', 'S ─ 永遠なる帝国'];
  const rank = ranks[n];
  const routes = { vote: '不信任決議', election: '選挙', scandal: '醜聞の暴露', assassinate: '暗殺' };
  const eroutes = { speech: 'ジェダイ粛清と演説', legal: '元老院の合法的改編', coup: '軍事クーデター' };
  const lines = [`${yearStr(S.year)}、銀河皇帝パルパティーンは${S.age}歳で崩御した。`, '死因は──老衰。シスの暗黒卿としては、異例の最期であった。'];
  if (goals[3].ok && isNewEmp(heir)) lines.push(`すでに生前に帝位を譲っていた新皇帝${dn(heir)}のもと、帝国は小揺るぎもしなかった。`, '大帝の遺した組織と意志は、そのまま受け継がれた。');
  else if (goals[3].ok) {
    if (heir.role === 'apprentice') lines.push(`玉座は弟子${dn(heir)}へと受け継がれた。`, 'シスの皇帝による支配は、なお続く。');
    else lines.push(`玉座は${heir.name}へと受け継がれた。`, 'フォースなき「人の帝国」が、新たな時代を刻み始める。');
  } else lines.push('しかし、玉座を継ぐべき者はいなかった。', ...(S.flags.empire ? ['遺言に従い「コンティンジェンシー計画」が発動し、帝国は自らを焼き尽くしていった……。'] : []));
  if (S.flags.reborn) lines.splice(1, 1, 'エグゼゴルで得たクローンの器も、ついに朽ち果てた。');
  lines.push(n === 4 ? '帝国は千年の時を越えて続くであろう。' : '帝国の行く末は、霧の中にある。');
  log(`【崩御】${rank}`, 'grand');
  localStorage.removeItem(SAVE_KEY);
  await Cine.ending(lines, n >= 3 ? '天寿 全う' : '崩御', n >= 3);
  const path = `議長への道：${routes[S.flags.chancellorRoute] || '─'}／帝国への道：${eroutes[S.flags.empireRoute] || '─'}／国家方針：${S.doctrine ? DOCTRINES[S.doctrine].name : '─'}`;
  await UI.final({ title: '天寿を全うされました', rank, win: n === 4,
    desc: goals.map(g => `${g.ok ? '✔' : '✘'} ${g.label}`).join('<br>') + `<br><br>${path}<br>崩御：${S.age}歳（${yearStr(S.year)}）／治世 ${S.turn}年` });
}

/* ---- 保存 ---- */
function save() { if (S && !S.over) try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
function load() {
  try {
    const d = localStorage.getItem(SAVE_KEY); const s = d ? JSON.parse(d) : null;
    if (s) {
      if (!s.guards) { s.guards = []; s.guardSeq = 0; }
      s.troops = s.troops || { emperor: 0 }; s.walkers = s.walkers || { atst: 0, atat: 0 }; s.captives = s.captives || 0; s.inqCorps = s.inqCorps || 0;
      s.rightHand = s.rightHand || { id: null, goal: 'power' }; s.exegol = s.exegol || { started: false, progress: 0 };
      for (const pl of PLANETS) if (!s.planets.some(x => x.id === pl.id)) s.planets.push({ ...pl });
      if (!s.ships) { s.ships = { designs: [], queue: [], shuttle: {}, seq: 0, seeded: {} }; s.newDesigns = []; s.debt = 0; s.shipDiscount = 0; s.month = s.month || 1; s.mabs = s.mabs || 0; s.apProg = 0; }
      if (!s.depts) { s.depts = []; s.deptSeq = 0; s.org = { supreme: null, free: s.flags.empire ? 3 : 0 }; s.isd = 0; s.quality = 0; s.newEmperor = null; }
      s.people.forEach(p => { if (p.rank == null) { p.rank = (PEOPLE[p.id] && PEOPLE[p.id].rank) || 1; p.merit = 0; } });
    }
    return s;
  } catch (e) { return null; }
}
