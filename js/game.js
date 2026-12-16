'use strict';
/* ====== ゲーム状態とロジック ====== */
const SAVE_KEY = 'emperors_design_save_v1';
let S = null;
let busy = false;

const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const clamp100 = v => Math.max(0, Math.min(100, Math.round(v)));
const yearStr = y => y <= 0 ? `${-y} BBY` : `${y} ABY`;

function newState() {
  return {
    year: -32, age: 52, turn: 1, apMax: 3, ap: 3, title: '元老院議員',
    res: { credits: 80, support: 30, fear: 5, military: 5, intel: 20, darkside: 60, health: 100, exposure: 10 },
    flags: {}, anakin: { corruption: 0 }, separatists: 5,
    jedi: { count: 10000, masters: [
      { id: 'yoda', name: 'ヨーダ', power: 96, alive: true, found: true, loc: 'coruscant' },
      { id: 'obiwan', name: 'オビ＝ワン・ケノービ', power: 84, alive: true, found: true, loc: 'coruscant' }] },
    rebels: { active: false, strength: 0, base: 'yavin', baseFound: false, crushed: false, anger: 0 },
    ds: { progress: 0 }, ds2: { progress: 0 },
    budget: 'civil',
    planets: PLANETS.map(p => ({ ...p })),
    apprentices: [], heir: null,
    seen: {}, cooldown: {}, queue: [],
    reports: [], log: [], guarded: null, over: false, cause: null, recruited: 0,
  };
}

/* ---- 補助 ---- */
function add(k, v) {
  if (k === 'credits') S.res.credits = Math.max(0, Math.round(S.res.credits + v));
  else if (k === 'military') S.res.military = Math.max(0, Math.min(200, Math.round(S.res.military + v)));
  else S.res[k] = clamp100(S.res[k] + v);
  if (k === 'health') S.res.health = Math.min(S.res.health, maxHealth());
}
/* 老いによる健康の上限（65歳を過ぎると下がっていく） */
function maxHealth() { return Math.max(0, Math.min(100, Math.round(100 - Math.max(0, S.age - 60) * 3.2))); }
function fx(obj, pre = '') {
  const parts = [];
  for (const [k, v] of Object.entries(obj)) { add(k, v); parts.push(`${RES_NAMES[k]} ${v >= 0 ? '+' : ''}${v}`); }
  return (pre ? pre + ' ' : '') + `（${parts.join(' / ')}）`;
}
function hurt(n) { S.res.health = Math.max(0, S.res.health - n); if (S.res.health <= 0 && !S.cause) S.cause = 'wound'; }
function app(id) { return S.apprentices.find(a => a.id === id && a.status === 'active'); }
function appAny(id) { return S.apprentices.find(a => a.id === id && a.status !== 'dead'); }
function activeApp() { return S.apprentices.filter(a => a.status === 'active'); }
function master(id) { return S.jedi.masters.find(m => m.id === id); }
function planet(id) { return S.planets.find(p => p.id === id); }
function planetName(id) { const p = planet(id); return p ? p.name : id; }
function livePlanets() { return S.planets.filter(p => !p.destroyed); }
function avgControl() { const l = livePlanets(); return l.reduce((s, p) => s + p.control, 0) / l.length; }
function lowestControl() { return livePlanets().slice().sort((a, b) => a.control - b.control)[0]; }
function kill(a) { a.status = 'dead'; if (S.heir === a.id) S.heir = null; }
function log(text, cls = '') { if (!text) return; S.log.push({ y: S.year, text, cls }); if (S.log.length > 400) S.log.shift(); }

function addApprentice(id, custom) {
  const d = custom || APP_DEFS[id];
  const ex = S.apprentices.find(a => a.id === d.id);
  if (ex) { Object.assign(ex, { status: 'active' }); return ex; }
  const a = { ...JSON.parse(JSON.stringify(d)), status: 'active', directive: 'auto', lastAction: '着任したばかり', lastMission: null, plotting: false, back: 0 };
  S.apprentices.push(a);
  return a;
}
function titleNow() {
  if (S.flags.empire) return '銀河皇帝';
  if (S.flags.chancellor) return '最高議長';
  return '元老院議員';
}
function troopKind() { return S.flags.empire ? 'trooper' : S.flags.clonesOrdered ? 'clone' : 'sguard'; }
function arrivalOpts(theme, place, lines, sub) {
  const emp = S.flags.empire;
  return {
    theme, place, lines, sub: sub || yearStr(S.year),
    troop: troopKind(), royal: emp,
    kneeler: emp && app('vader') ? 'vader' : 'officer',
    announce: emp ? '皇帝陛下、ご到着！' : S.flags.chancellor ? '最高議長閣下、ご到着！' : 'パルパティーン議員、ご到着',
  };
}

/* ---- 決闘 ---- */
function duel(a, m, mult) {
  const ap = a.power + R(0, 35) + (mult > 1 ? 5 : 0), mp = m.power + R(0, 35);
  if (ap >= mp) {
    if (m.id === 'luke' && S.flags.lukeCapture && a.id === 'vader') {
      m.found = false; S.flags.lukeCaptured = true;
      return `★ ベイダーはルーク・スカイウォーカーを捕らえ、玉座の間へ連行した！`;
    }
    m.alive = false; a.power = Math.min(100, a.power + 2); add('fear', 5);
    return `★ ${a.short}はジェダイ・マスター${m.name}を討ち果たした！（恐怖 +5）`;
  }
  m.found = false;
  if (mp - ap > 25 && Math.random() < 0.35) { kill(a); return `✝ ${a.short}は${m.name}との決闘に敗れ、命を落とした……`; }
  a.status = 'wounded'; a.back = S.year + 1;
  return `${a.short}は${m.name}に敗れて負傷し、${m.name}は再び姿を消した`;
}

/* ---- 弟子AI ---- */
function need(k, a) {
  switch (k) {
    case 'hunt':
      if (!S.flags.order66) return a.id === 'maul' ? 22 : 2;
      return S.jedi.masters.some(m => m.alive && m.found) ? 95 : S.jedi.count > 0 ? 55 + Math.min(30, S.jedi.count / 3) : 6;
    case 'rebels': return S.rebels.active && !S.rebels.crushed ? 30 + S.rebels.strength : 0;
    case 'politics': return (S.flags.empire ? 12 : 28) + Math.max(0, 65 - S.res.support) / 2;
    case 'separatists': return S.flags.warStarted ? 8 : 60;
    case 'conquer': return 18 + Math.max(0, 60 - avgControl()) / 2;
    case 'intel': return (S.flags.order66 && S.jedi.masters.some(m => m.alive && !m.found) ? 40 : 8) + (S.rebels.active && !S.rebels.baseFound && !S.rebels.crushed ? 30 : 0);
    case 'guard': return S.res.health < 35 ? 55 : 8;
    case 'train': return 10 + a.ambition / 6;
  }
  return 0;
}
function missionsFor(a) { return Object.keys(MISSIONS).filter(k => MISSIONS[k].avail(a)); }
function autoPick(a) {
  let best = 'train', bs = -1;
  for (const k of missionsFor(a)) {
    const sc = need(k, a) * (a.apt[k] || 1) * (0.75 + Math.random() * 0.5);
    if (sc > bs) { bs = sc; best = k; }
  }
  return best;
}
function actApprentice(a) {
  let mission, ordered = false, pre = '';
  const avail = missionsFor(a);
  if (a.directive && a.directive !== 'auto' && avail.includes(a.directive)) {
    if (a.loyalty < 25 && Math.random() < 0.5) { mission = autoPick(a); pre = `⚠ ${a.short}は陛下の勅命を無視し、独断で動いた：`; a.ambition += 3; }
    else { mission = a.directive; ordered = true; pre = `【勅命】`; }
  } else { mission = autoPick(a); pre = `【自律】`; }
  const mult = ordered ? 1.2 : 1.0;
  const res = MISSIONS[mission].run(a, mult);
  a.lastMission = mission;
  a.lastAction = `${MISSIONS[mission].name}${ordered ? '（勅命）' : '（自律）'}`;
  if (ordered) a.loyalty = clamp100(a.loyalty + 1); else a.ambition = clamp100(a.ambition + 1);
  return pre + res;
}
function apprenticeDrift(rep) {
  const act = activeApp();
  for (const a of act) {
    if (act.length >= 2) a.ambition += 1;
    if (S.heir === a.id) a.loyalty += 1;
    if (a.power > 92) a.ambition += 1;
    a.loyalty = clamp100(a.loyalty); a.ambition = clamp100(a.ambition); a.power = Math.min(100, a.power);
    const diff = a.ambition - a.loyalty;
    if (!a.plotting && diff >= 30 && Math.random() < (diff - 20) / 100 && !S.queue.some(q => q.id === a.id)) {
      S.queue.push({ type: 'betrayal', id: a.id });
    }
  }
}
function plotStrike(a) {
  a.plotting = false;
  const g = S.guarded && S.guarded !== a.id ? app(S.guarded) : null;
  if (g) {
    if (g.power + R(0, 30) >= a.power + R(0, 30)) { kill(a); g.loyalty += 6; return `✝ ${a.short}が謀反を起こしたが、護衛の${g.short}がこれを討ち果たした！`; }
    g.status = 'wounded'; g.back = S.year + 1;
  }
  const E = S.res.darkside + S.res.health / 3 + R(0, 40), A = a.power + R(0, 40);
  Sound.zap();
  if (E >= A) { kill(a); hurt(15); add('fear', 10); return `✝ ${a.short}が玉座を狙って襲いかかった！ 陛下はフォースの稲妻でこれを返り討ちにした（健康 -15 / 恐怖 +10）`; }
  S.over = true; S.cause = 'betrayed'; S.traitor = a.name;
  return `${a.short}の刃が陛下を貫いた──`;
}

/* ---- 1年の進行 ---- */
function income() {
  return 20 + Math.round(avgControl() / 3) + Math.round(S.res.support / 8) + (S.flags.empire ? Math.round(S.res.fear / 10) : 0);
}
function agingDecline() {
  const a = S.age;
  const base = a < 65 ? 0.8 : a < 75 ? 2 : a < 85 ? 3.5 : 6;
  return base * (1 - S.res.darkside / 250) + Math.random();
}
async function endTurn() {
  if (busy || S.over) return;
  busy = true;
  const rep = [];
  S.guarded = null;
  for (const a of S.apprentices) if (a.status === 'wounded' && S.year + 1 >= a.back) { a.status = 'active'; rep.push(`${a.short}が療養から復帰した`); }
  // 護衛を先に、その後ほかの任務
  const act = activeApp().sort((x, y) => (y.directive === 'guard') - (x.directive === 'guard'));
  for (const a of act) if (a.status === 'active') rep.push(actApprentice(a));
  for (const a of activeApp()) if (a.plotting) { rep.push(plotStrike(a)); if (S.over) break; }

  if (!S.over) {
    const B = BUDGETS[S.budget];
    if (S.res.credits >= 25) { S.res.credits -= 25; rep.push('予算執行：' + B.apply()); }
    else rep.push('⚠ 財源不足のため予算方針は執行されなかった');
    const inc = income(); add('credits', inc); rep.push(`歳入 +${inc}`);
    if (S.flags.clonesOrdered && !S.flags.empire) add('military', S.flags.warStarted ? 3 : 2);
    if (S.flags.empire) add('military', 2);
    if (S.flags.warStarted && !S.flags.order66) {
      add('support', -1); S.jedi.count = Math.max(3000, S.jedi.count - R(200, 400));
      rep.push('クローン戦争は続く。前線でジェダイが消耗している（支持 -1）');
    }
    if (S.flags.tyranus && !S.flags.warStarted && app('tyranus')) S.separatists = Math.min(100, S.separatists + 2);
    if (S.flags.inquisitors && S.jedi.count > 0) { const k = R(2, 5); S.jedi.count = Math.max(0, S.jedi.count - k); rep.push(`尋問官部隊がジェダイ残党${k}名を狩った`); }
    if (S.flags.order66) {
      for (const m of S.jedi.masters) if (m.alive && !m.found && Math.random() < S.res.intel / 320) {
        m.found = true; add('intel', -15); rep.push(`★ 諜報部はジェダイ・マスター${m.name}の潜伏先（${planetName(m.loc)}）を突き止めた！`);
      }
      const l = master('luke'); if (l && l.alive) l.power = Math.min(88, l.power + 5);
    }
    if (S.rebels.active && !S.rebels.crushed) {
      if (!S.rebels.baseFound && Math.random() < S.res.intel / 300) { S.rebels.baseFound = true; add('intel', -15); rep.push(`★ 反乱軍の秘密基地は${planetName(S.rebels.base)}にあると判明した！`); }
      const g = 4 + (S.year - S.flags.empireYear) * 0.12 + Math.max(0, 50 - S.res.support) / 10 + S.rebels.anger / 8 + (S.res.fear < 30 ? 2 : 0) - (S.res.fear > 60 ? 1.5 : 0) - S.res.military / 50;
      const d = Math.round(g + R(-1, 2));
      S.rebels.strength = clamp100(S.rebels.strength + d);
      livePlanets().forEach(p => { if (Math.random() < 0.25) p.control = Math.max(0, p.control - R(1, 4)); });
      rep.push(`反乱同盟の勢力：${S.rebels.strength}（${d >= 0 ? '+' : ''}${d}）`);
    }
    if (S.flags.ds === 1) S.ds.progress = Math.min(100, S.ds.progress + 4);
    if (S.flags.ds2 === 1) S.ds2.progress = Math.min(100, S.ds2.progress + 4);
    if (!S.flags.order66) add('exposure', -2);
    add('fear', -1);
    S.rebels.anger = Math.max(0, S.rebels.anger - 3);

    S.year++; S.age++; S.turn++;
    S.res.health = Math.max(0, Math.min(maxHealth(), S.res.health - agingDecline()));
    if (S.res.health <= 0 && !S.cause) S.cause = 'age';
    apprenticeDrift(rep);
    S.ap = S.apMax;
  }
  S.reports = rep;
  rep.forEach(r => log(r, 'rep'));
  busy = false;
  if (await checkEnd()) return;
  save();
  await startTurn();
}

async function checkEnd() {
  if (S.ended) return true;
  if (S.over) { await gameOver(S.cause || 'fallen'); return true; }
  if (S.res.health <= 0 || S.age >= 105) {
    if (S.cause === 'age' || S.age >= 105) await naturalDeath(); else await gameOver('fallen');
    return true;
  }
  if (S.rebels.active && S.rebels.strength >= 100) { await gameOver('rebels'); return true; }
  if (!S.flags.empire && S.res.support <= 0) { await gameOver('ousted'); return true; }
  return false;
}

/* ---- イベント選択と実行 ---- */
function betrayalEvent(a) {
  return { id: 'betray_' + a.id, portrait: a.portrait, speaker: '侍従官スライ・ムーア', title: '謀反の兆し',
    text: `陛下……<b>${a.name}</b>が密かに同志を集めております。御身の玉座を狙っているのは明らかです。<br>（${a.short}：力 ${a.power} / 忠誠 ${a.loyalty} / 野心 ${a.ambition}）`,
    choices: () => {
      const c = [
        { label: '自ら粛清する', desc: '暗黒面と健康で勝負', run: () => {
          Sound.zap();
          const E = S.res.darkside + S.res.health / 3 + R(0, 40), A = a.power + R(0, 40);
          if (E >= A) { kill(a); return fx({ fear: 10 }, `陛下は${a.short}をフォースの稲妻で処断された。`); }
          hurt(35); a.loyalty += 10; a.ambition -= 15;
          return `${a.short}は逃れ、陛下は深手を負った（健康 -35）。${a.short}はひとまず矛を収めた。`;
        } },
        { label: '褒賞で懐柔する', desc: '財源 -50 / 忠誠 +25 / 野心 -10', cond: () => S.res.credits >= 50, run: () => { a.loyalty += 25; a.ambition -= 10; return fx({ credits: -50 }, `${a.short}は満足げに跪いた。`); } },
        { label: '気づかぬふりをする', desc: '危険（護衛がいなければ…）', run: () => { a.plotting = true; return '陛下は沈黙を選んだ。……弟子を護衛につけておくべきだろう。'; } },
      ];
      const others = activeApp().filter(x => x !== a);
      if (others.length) { const o = others[0]; c.splice(1, 0, { label: `${o.short}に始末させる`, desc: `${o.short}の力 ${o.power} 対 ${a.power}`, run: () => {
        if (o.power + R(0, 30) >= a.power + R(0, 30)) { kill(a); o.loyalty += 5; return `${o.short}は${a.short}を討ち果たした。`; }
        kill(o); return `✝ ${o.short}は返り討ちに遭った……。${a.short}は牙を隠し直した。`;
      } }); }
      return c;
    } };
}
function pickEvents() {
  const out = [];
  while (S.queue.length && out.length < 2) {
    const q = S.queue.shift();
    if (q.type === 'betrayal') { const a = app(q.id); if (a) out.push(betrayalEvent(a)); }
  }
  const scripted = EVENTS.filter(e => e.once && !S.seen[e.id] && safeCond(e)).sort((a, b) => (b.prio || 0) - (a.prio || 0));
  for (const e of scripted) { if (out.length >= 3) break; out.push(e); }
  if (out.length < 2 && Math.random() < 0.6) {
    const pool = EVENTS.filter(e => !e.once && safeCond(e) && (S.cooldown[e.id] ?? -99) <= S.turn - 4);
    if (pool.length) { const e = pool[R(0, pool.length - 1)]; S.cooldown[e.id] = S.turn; out.push(e); }
  }
  return out;
}
function safeCond(e) { try { return !!e.cond(); } catch (err) { return false; } }

async function runEvent(ev) {
  if (ev.once) { if (S.seen[ev.id]) return; S.seen[ev.id] = true; }
  if (ev.once && !safeCond(ev)) return;
  const list = (typeof ev.choices === 'function' ? ev.choices() : ev.choices).filter(c => !c.cond || c.cond());
  const body = typeof ev.text === 'function' ? ev.text() : ev.text;
  Sound.chime();
  const idx = await UI.modal({ portrait: ev.portrait, speaker: ev.speaker, title: ev.title, body, choices: list });
  const res = await list[idx].run();
  if (res) {
    log(`【${ev.title}】${res}`, 'ev');
    if (!S.over) await UI.modal({ portrait: ev.portrait, speaker: ev.speaker, title: ev.title, body: res, choices: [{ label: '下がってよい' }] });
  }
  UI.render();
}

async function startTurn() {
  UI.render();
  if (S.reports.length) await UI.briefing(S.reports);
  S.reports = [];
  for (const ev of pickEvents()) {
    await runEvent(ev);
    if (S.over || S.res.health <= 0) { if (S.over && !S.cause) S.cause = 'fallen'; await checkEnd(); return; }
  }
  UI.render(); save();
}

/* ---- ルークと玉座の間 ---- */
async function lukeThrone() {
  const l = master('luke'); const v = app('vader');
  S.flags.lukeCaptured = false;
  if (!l || !l.alive) return;
  const idx = await UI.modal({ portrait: 'luke', speaker: 'ルーク・スカイウォーカー', title: '玉座の間',
    body: '「お前の負けだ。父の中には、まだ善の心が残っている」<br><br>若きジェダイは陛下を睨みつけている。傍らには黒衣のベイダーが控えている。',
    choices: [
      { label: '誘惑する ──「怒りを解き放て。憎しみが力を与える」', desc: `成功率は暗黒面に依存${v ? '。失敗時はベイダーの忠誠が試される' : ''}` },
      { label: 'フォースの稲妻で処刑する', desc: v ? 'ベイダーの忠誠 -20 / 野心 +10' : '' },
      ...(v ? [{ label: '「父と子で戦え。勝者が余の弟子だ」', desc: `ベイダーの力 ${v.power} 対 ルーク ${l.power}` }] : []),
    ] });
  let res = '';
  if (idx === 0) {
    const p = 0.22 + S.res.darkside / 300 + (S.rebels.crushed ? 0.12 : 0);
    if (Math.random() < p) {
      l.alive = false; const a = addApprentice('luke'); if (v) { v.ambition += 10; }
      res = '怒りに身を委ねたルークは、ベイダーの腕を斬り落とした。そして──陛下の前に跪いた。<br><b>ルーク・スカイウォーカーが弟子となった。</b>（新たな後継者候補）';
      void a;
    } else {
      Sound.zap();
      res = '「私はジェダイだ。かつての父のように」<br>ルークはセーバーを投げ捨てた。陛下は怒りの稲妻を放った──';
      if (v && v.loyalty < 60) {
        if (S.res.darkside >= 95 && Math.random() < 0.35) { kill(v); l.found = false; hurt(40); res += '<br>ベイダーが陛下に掴みかかった！ 陛下は辛くも彼を退けたが、ルークは逃げ去った（ベイダー死亡／健康 -40）'; }
        else { S.over = true; S.cause = 'shaft'; res += '<br>そのとき、ベイダーが陛下を抱え上げた──'; }
      } else { l.alive = false; res += '<br>ベイダーは息子の叫びに背を向け、動かなかった。ルークは稲妻の中に斃れた。'; if (v) v.ambition -= 5; }
    }
  } else if (idx === 1) {
    Sound.zap(); l.alive = false; if (v) { v.loyalty -= 20; v.ambition += 10; }
    res = 'ルークは稲妻の中に斃れた。ベイダーは拳を握りしめたまま、動かなかった。';
  } else {
    if (v.power + R(0, 30) >= l.power + R(0, 30)) { l.alive = false; v.power += 3; res = 'ベイダーは息子を斬り伏せた。……仮面の奥の表情を知る者はいない。'; }
    else { kill(v); l.found = false; res = '✝ ルークは父の腕を斬り落とした。しかし止めは刺さず、ベイダーは息絶え、ルークは去った。'; }
  }
  log(`【玉座の間】${res}`, 'ev');
  if (!S.over) await UI.modal({ portrait: 'emperor', speaker: '皇帝', title: '玉座の間', body: res, choices: [{ label: '……' }] });
}

/* ---- 勅命（陛下の行動） ---- */
const ACTIONS = [
  // ---- 大計画 ----
  { id: 'vote', grand: true, name: '不信任決議を誘導', icon: '⚖', desc: 'ヴァローラム議長を失脚させ、自らが最高議長に就く。',
    show: () => !S.flags.chancellor, req: () => S.res.support >= 55 ? null : '支持55以上が必要',
    run: async () => {
      await Cine.senate({ lines: [{ who: '元老院副議長', text: '「投票の結果、新たな最高議長が選出されました」' }, { who: '', text: '「ナブー選出、パルパティーン議員です！」' }, { who: 'パルパティーン', text: '「私は誓おう。この共和国を、強く、安全なものにすると」' }], finale: '最高議長 就任', finaleSub: '銀河の頂点へ、また一歩' });
      S.flags.chancellor = true; S.title = titleNow();
      return fx({ support: 5, credits: 40 }, '陛下は銀河共和国の最高議長に就任した！');
    } },
  { id: 'clones', grand: true, name: 'クローン軍の接収', icon: '🧬', cost: 60, desc: 'カミーノで密かに製造されたクローン軍を共和国軍として手に入れる。',
    show: () => S.flags.chancellor && !S.flags.clonesOrdered,
    run: async () => {
      await Cine.arrival(arrivalOpts('kamino', 'カミーノ ─ ティポカ・シティ', [{ who: 'カミーノ首相', text: '「議長閣下、クローン兵二十万、すでに準備は整っております」' }, { who: 'パルパティーン', text: '「素晴らしい。共和国は良き盾を得た」' }]));
      S.flags.clonesOrdered = true; return fx({ military: 25 }, 'クローン軍が共和国の軍隊となった。');
    } },
  { id: 'war', grand: true, name: 'クローン戦争の開戦', icon: '⚔', desc: '分離主義勢力との戦争を引き起こし、自らの権力を拡大する。',
    show: () => S.flags.clonesOrdered && !S.flags.warStarted, req: () => S.separatists >= 60 ? null : `分離主義勢力60以上が必要（現在${S.separatists}）`,
    run: async () => {
      await Cine.card([{ text: 'ジオノーシスの空に、共和国の艦隊が降下する──' }, { text: '両陣営の背後で糸を引くのは、ただ一人。' }, { text: 'クローン戦争、開戦。', cls: 'big red' }], { glow: '#c4161c' });
      S.flags.warStarted = true; S.flags.warYear = S.year; return fx({ support: 10, military: 10 }, '銀河を二分する戦争が始まった。');
    } },
  { id: 'emergency', grand: true, name: '非常時大権の掌握', icon: '👑', desc: '戦時を口実に元老院から非常時大権を得る（勅命の回数 +1）。',
    show: () => S.flags.warStarted && !S.flags.emergency, req: () => S.res.support >= 60 ? null : '支持60以上が必要',
    run: async () => {
      await Cine.senate({ lines: [{ who: '元老院副議長', text: '「最高議長に非常時大権を付与する動議が可決されました」' }, { who: 'パルパティーン', text: '「危機が去れば、この権限はお返ししよう」' }], finale: '非常時大権', finaleSub: '──二度と返されることはない' });
      S.flags.emergency = true; S.apMax = 4; S.ap += 1; return '陛下は非常時大権を手にした。毎年の勅命が4回になった。';
    } },
  { id: 'order66', grand: true, name: 'オーダー66', icon: '☠', desc: 'クローン兵に埋め込まれた命令を発動し、ジェダイを一斉に抹殺する。',
    show: () => S.flags.emergency && !S.flags.order66,
    req: () => S.year < S.flags.warYear + 3 ? `戦争が長引きジェダイが疲弊するまで待て（${yearStr(S.flags.warYear + 3)}以降）` : (app('vader') || S.res.military >= 70) ? null : 'ベイダーを弟子にするか、軍事力70以上が必要',
    run: async () => {
      const surv = Math.max(8, Math.round(40 + S.jedi.count / 200 - S.res.military / 3 - (app('vader') ? 20 : 0)));
      await Cine.order66(surv);
      S.flags.order66 = true; S.jedi.count = surv; S.res.exposure = 0; S.separatists = 0;
      S.jedi.masters.forEach(m => { m.found = false; });
      livePlanets().forEach(p => p.control = Math.min(100, p.control + 15));
      return fx({ fear: 15 }, `ジェダイ騎士団は壊滅した。生存者はおよそ${surv}名。分離主義勢力の指導者たちも一掃された。`);
    } },
  { id: 'empire', grand: true, name: '銀河帝国の樹立', icon: '⚜', desc: '共和国を再編し、銀河帝国の初代皇帝として即位する。',
    show: () => S.flags.order66 && !S.flags.empire,
    run: async () => {
      await Cine.senate({ lines: [
        { who: 'パルパティーン', text: '「ジェダイの反逆は暴かれた。彼らは元老院を転覆させようと企てたのだ」' },
        { who: 'パルパティーン', text: '「だが、その企みは潰えた。脅威は去ったのだ」' },
        { who: 'パルパティーン', text: '「秩序と安全を確かなものとするため──共和国は再編成される」' },
        { who: 'パルパティーン', text: '「史上最初の《銀河帝国》として！」' }], finale: '銀河帝国 樹立', finaleSub: '──万雷の拍手が、議場を満たした', crest: true });
      S.flags.empire = true; S.flags.empireYear = S.year; S.title = titleNow(); S.apMax = Math.max(S.apMax, 4); S.ap = Math.max(S.ap, 1);
      return fx({ support: 10, fear: 10, military: 15 }, '陛下は銀河皇帝として即位された！');
    } },
  { id: 'deathstar', grand: true, name: 'デス・スター建造', icon: '◉', cost: 100, desc: '惑星をも破壊する究極兵器の建造を開始する。予算「超兵器開発」で加速。',
    show: () => S.flags.empire && !S.flags.ds,
    run: async () => {
      await Cine.card([{ text: 'ジオノーシスの設計図が、ついに形を成す。' }, { text: '月ほどの大きさの戦闘ステーション──' }, { text: 'デス・スター、建造開始。', cls: 'big' }], { glow: '#556' });
      S.flags.ds = 1; S.ds.progress = 5; return '建造が始まった。行幸すれば建造が大きく進む。';
    } },
  { id: 'superlaser', grand: true, name: '惑星破壊', icon: '✸', desc: 'デス・スターの主砲で惑星を消し去り、銀河を恐怖で支配する。',
    show: () => S.flags.ds === 2, req: () => S.flags.firedThisYear === S.year ? '主砲の再充填中（年1回）' : livePlanets().filter(p => p.id !== 'coruscant' && p.id !== 'naboo').length ? null : '標的となる惑星がない',
    run: async () => {
      const targets = livePlanets().filter(p => p.id !== 'coruscant' && p.id !== 'naboo');
      const idx = await UI.modal({ portrait: 'officer', speaker: 'ターキン総督', title: '標的の選定', body: '陛下、標的をお選びください。反乱軍の秘密基地を撃てば、反乱同盟に致命傷を与えられます。',
        choices: [...targets.map(p => ({ label: p.name + (S.rebels.baseFound && S.rebels.base === p.id ? '　★反乱軍基地' : ''), desc: `支配 ${p.control}` })), { label: '取りやめる' }] });
      if (idx >= targets.length) { S.ap += 1; return '発射は取りやめられた。'; }
      const p = targets[idx];
      await Cine.superlaser(p.name);
      p.destroyed = true; S.flags.planetKilled = true; S.flags.firedThisYear = S.year;
      let extra = '';
      if (S.rebels.active && S.rebels.base === p.id && S.rebels.baseFound) {
        S.rebels.strength = Math.max(0, S.rebels.strength - 40); S.rebels.baseFound = false; S.rebels.base = nextBase(); S.rebels.basesLost = (S.rebels.basesLost || 0) + 1; extra = '反乱軍の秘密基地ごと消し去った！（反乱勢力 -40）';
        if (S.rebels.strength <= 10 && S.rebels.basesLost >= 2) { S.rebels.crushed = true; extra += '<br><b>相次ぐ拠点の喪失に、反乱同盟はついに瓦解した！</b>'; }
      } else if (S.rebels.active) { S.rebels.strength = Math.max(0, S.rebels.strength - 8); S.rebels.anger += 25; extra = '恐怖は反乱を抑えたが、怒りも生んだ（反乱勢力 -8 / 怒り +25）'; }
      for (const m of S.jedi.masters) if (m.alive && m.loc === p.id) { m.alive = false; extra += `<br>潜伏していた${m.name}も星と共に消えた。`; }
      return fx({ fear: 25, support: -12 }, `${p.name}は消滅した。${extra}`);
    } },
  { id: 'assault', grand: true, name: '反乱軍基地への総攻撃', icon: '⚑', desc: '判明した秘密基地へ艦隊を差し向ける。',
    show: () => S.rebels.active && S.rebels.baseFound && !S.rebels.crushed,
    run: async () => {
      const bp = planet(S.rebels.base);
      await Cine.card([{ text: `帝国艦隊、${bp.name}星系へ。` }, { text: 'スター・デストロイヤーの群れが、反乱軍の拠点を包囲する──' }], { glow: '#2a3a8a' });
      const mine = S.res.military / 2 + (S.flags.ds === 2 ? 25 : 0) + R(0, 40) + (app('vader') ? 15 : 0), theirs = S.rebels.strength + 30 + R(0, 40);
      S.rebels.baseFound = false; S.rebels.base = nextBase(bp.id);
      if (mine >= theirs) {
        S.rebels.strength = Math.max(0, S.rebels.strength - 30); bp.control = Math.min(100, bp.control + 30); S.rebels.basesLost = (S.rebels.basesLost || 0) + 1;
        if (S.rebels.strength <= 10 && S.rebels.basesLost >= 2) { S.rebels.crushed = true; return fx({ fear: 10 }, '反乱同盟の主力は壊滅した！ 銀河に抗う者はもういない。'); }
        return fx({ fear: 6, military: -8 }, `${bp.name}の基地は陥落した。反乱軍の残党は逃げ延び、新たな基地へ移った（反乱勢力 -30）。<br>※反乱同盟を壊滅させるには、勢力を10以下に追い込んだうえで拠点を2つ以上奪うか、エンドアの罠を成功させる必要がある。`);
      }
      return fx({ military: -20, fear: -4 }, '攻撃は失敗した。反乱軍は撤退し、別の星系に姿を消した。');
    } },
  { id: 'ds2', grand: true, name: '第二デス・スター建造', icon: '◎', cost: 120, desc: 'エンドアの軌道上に、より巨大な第二デス・スターを建造する。',
    show: () => S.flags.ds === 3 && !S.flags.ds2,
    run: async () => { S.flags.ds2 = 1; S.ds2.progress = 5; return '森の衛星エンドアの軌道上で、第二デス・スターの建造が始まった。'; } },
  { id: 'endor', grand: true, name: 'エンドアの罠', icon: '🕸', desc: '未完成の第二デス・スターを囮に、反乱軍艦隊を誘い込み一網打尽にする。',
    show: () => S.flags.ds2 === 1 && S.rebels.active && !S.rebels.crushed && !S.flags.endorDone,
    req: () => S.ds2.progress >= 60 ? null : `第二デス・スター建造60%以上が必要（現在${S.ds2.progress}%）`,
    run: async () => endorTrap() },
  // ---- 通常の勅命 ----
  { id: 'bribe', name: '元老院工作', icon: '🏛', cost: 30, desc: '議員を買収し、支持を集める。疑念 +3', show: () => !S.flags.empire,
    run: async () => fx({ support: 6, exposure: 3 }) },
  { id: 'speech', name: '演説', icon: '📢', desc: () => S.flags.empire ? 'ホロネットで帝国の栄光を説く。' : '雄弁で民衆と議員の心を掴む。', show: () => true,
    run: async () => S.flags.empire ? fx({ support: 4, fear: 2 }) : fx({ support: 4 + Math.round(S.res.darkside / 40) }) },
  { id: 'scheme', name: '陰謀を巡らす', icon: '🕸', desc: '分離主義を育て、通商連合から裏金を得る。疑念 +4', show: () => !S.flags.warStarted,
    run: async () => { const k = app('tyranus') ? 12 : 7; S.separatists = Math.min(100, S.separatists + k); return fx({ credits: 10, exposure: 4 }, `分離主義勢力 +${k}`); } },
  { id: 'tempt', name: 'アナキンと語らう', icon: '✦', desc: '選ばれし者の心に、暗黒面の種を蒔く。疑念 +3', show: () => S.flags.anakinMet && !S.flags.vader,
    run: async () => { const k = R(6, 12) + Math.round(S.res.darkside / 25); S.anakin.corruption = Math.min(120, S.anakin.corruption + k); return fx({ exposure: 3 }, `アナキンの堕落度 +${k}（${Math.min(100, S.anakin.corruption)}/100）`); } },
  { id: 'meditate', name: 'フォースの瞑想', icon: '☯', desc: '暗黒面の力を研ぎ澄ます。暗黒面が高いほど老いは遅くなる。', show: () => true,
    run: async () => fx(S.age < 75 ? { darkside: 4, health: 2 } : { darkside: 4 }) },
  { id: 'rest', name: '静養', icon: '🛏', desc: '玉座を離れ、老いた身体を休める。', show: () => true,
    run: async () => fx({ health: Math.max(2, 6 - Math.floor(Math.max(0, S.age - 70) / 4)) }) },
  { id: 'intelnet', name: '諜報網の拡充', icon: '👁', cost: 20, desc: '密偵を放ち、銀河の秘密を探る。', show: () => true,
    run: async () => fx({ intel: 10 }) },
  { id: 'terror', name: '恐怖による統治', icon: '✊', desc: '見せしめの弾圧。反乱勢力を一時的に削るが怒りを買う。', show: () => S.flags.empire,
    run: async () => { if (S.rebels.active) { S.rebels.strength = Math.max(0, S.rebels.strength - 5); S.rebels.anger += 10; } return fx({ fear: 10, support: -4 }, '反乱勢力 -5 / 怒り +10'); } },
  { id: 'inquisitors', name: '尋問官部隊の創設', icon: '⛧', cost: 60, desc: 'ジェダイ狩りの専門部隊を組織し、毎年自動で残党を狩らせる。', show: () => S.flags.empire && !S.flags.inquisitors,
    run: async () => { S.flags.inquisitors = true; return '尋問官部隊が創設された。毎年ジェダイの残党を自動で狩り立てる。'; } },
  { id: 'recruit', name: '新たな弟子を探す', icon: '✧', cost: 50, desc: 'フォースに敏感な者を見出し、弟子として育てる（弟子が2人未満のとき）。',
    show: () => S.flags.empire && activeApp().length < 2 && S.recruited < NEW_SITH_NAMES.length, req: () => S.res.intel >= 30 ? null : '諜報30以上が必要',
    run: async () => {
      const [name, short] = NEW_SITH_NAMES[S.recruited++];
      addApprentice(null, { id: 'new' + S.recruited, name, short, portrait: 'sith', power: R(58, 70), loyalty: R(60, 75), ambition: R(30, 45),
        apt: { hunt: 1.1, rebels: 1.1, politics: 0.9, conquer: 1.0, intel: 1.0, guard: 1.0, train: 1.3 }, bio: '陛下が見出した新たな弟子。修行で力を伸ばす。' });
      add('intel', -10); return `${name}が新たな弟子となった。`;
    } },
];
function nextBase(exclude) {
  const order = ['yavin', 'hoth', 'endor', 'dagobah', 'kashyyyk'];
  const c = order.filter(id => id !== exclude && planet(id) && !planet(id).destroyed);
  return c[R(0, c.length - 1)] || 'hoth';
}
function actionState(a) {
  if (!a.show()) return null;
  if (S.ap < 1) return '今年の勅命は使い切った';
  if (a.cost && S.res.credits < a.cost) return `財源${a.cost}が必要`;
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
  try {
    const res = await a.run();
    if (res) log(`【${a.name}】${res}`, a.grand ? 'grand' : '');
    if (res && a.grand && !S.over) await UI.modal({ portrait: 'secretary', speaker: '侍従官スライ・ムーア', title: a.name, body: res, choices: [{ label: '下がってよい' }] });
    else if (res) UI.toast(res.replace(/<[^>]+>/g, ''));
  } catch (e) { console.error(e); }
  busy = false;
  if (await checkEnd()) return;
  // 大計画で発生する筋書きイベントはその場で処理
  for (const ev of EVENTS.filter(e => e.once && !S.seen[e.id] && e.prio >= 85 && safeCond(e))) { await runEvent(ev); if (await checkEnd()) return; }
  UI.render(); save();
}

/* ---- 行幸 ---- */
const VISITS = {
  coruscant: () => ({ theme: 'coruscant', place: 'コルサント ─ 皇宮', lines: [{ who: '侍従官', text: S.flags.empire ? '「陛下のご帰還を、帝都の全臣民がお待ち申し上げておりました」' : '「議長閣下、元老院の皆様がお待ちです」' }, { who: '皇帝', text: '「民の顔を見ておくのも、たまには悪くない」' }],
    effect: () => fx({ support: 6, fear: 2 }) }),
  naboo: () => ({ theme: 'naboo', place: 'ナブー ─ シード', lines: [{ who: 'ナブーの総督', text: '「故郷へようこそお戻りくださいました」' }, { who: '皇帝', text: '「懐かしい風だ……しばし身を休めるとしよう」' }],
    effect: () => fx({ health: 8, support: 3 }) }),
  kamino: () => ({ theme: 'kamino', place: 'カミーノ ─ ティポカ・シティ', lines: [{ who: '製造主任', text: '「新たなクローン部隊の育成は順調です」' }, { who: '皇帝', text: '「数を揃えよ。戦は数で決まる」' }],
    effect: () => S.flags.clonesOrdered ? fx({ military: 10 }) : fx({ intel: 6 }) }),
  mustafar: () => ({ theme: 'mustafar', place: 'ムスタファー ─ シスの城', lines: [{ who: '弟子たち', text: '「我が主よ、ご命令を」' }, { who: '皇帝', text: '「そなたらの忠誠、余は忘れぬぞ」' }],
    effect: () => { activeApp().forEach(a => { a.loyalty = clamp100(a.loyalty + 8); a.ambition = clamp100(a.ambition - 3); }); return `弟子たちとの密会。全弟子の忠誠 +8 / 野心 -3`; } }),
  deathstar: () => ({ theme: 'deathstar', place: 'デス・スター ─ 第一ドッキングベイ', lines: [
      { who: '司令官', text: '「陛下、ようこそお越しくださいました。建造は全力で進めております」' },
      ...(app('vader') ? [{ who: 'ダース・ベイダー', text: '「我が主よ。すべては御心のままに」' }, { who: '皇帝', text: '「面を上げよ、ベイダー卿。……司令官、完成を急がせよ」' }] : [{ who: '皇帝', text: '「よろしい。余の到着をもって、作業の手を倍にせよ」' }])],
    effect: () => { S.ds.progress = Math.min(100, S.ds.progress + 14); return fx({ fear: 5 }, 'デス・スター建造 +14%'); } }),
  ds2: () => ({ theme: 'ds2', place: '第二デス・スター ─ エンドア軌道上', lines: [
      { who: 'ジャージャロッド司令官', text: '「陛下、予定どおりの進捗でございます……ご期待に沿えるよう全力を」' },
      ...(app('vader') ? [{ who: 'ダース・ベイダー', text: '「陛下はご到着なされた。言い訳はもう通用せぬぞ、司令官」' }] : []),
      { who: '皇帝', text: '「すべては余の計画どおりに進んでおる」' }],
    effect: () => { S.ds2.progress = Math.min(100, S.ds2.progress + 14); return fx({ fear: 5 }, '第二デス・スター建造 +14%'); } }),
};
function visitTargets() {
  const list = livePlanets().map(p => ({ id: p.id, name: p.name }));
  if (S.flags.ds === 1 || S.flags.ds === 2) list.unshift({ id: 'deathstar', name: 'デス・スター' });
  if (S.flags.ds2 === 1) list.unshift({ id: 'ds2', name: '第二デス・スター' });
  return list;
}
async function visit(id) {
  if (busy || S.over) return;
  if (S.ap < 1) { UI.toast('今年の勅命は使い切った'); return; }
  busy = true; S.ap -= 1;
  let v;
  if (VISITS[id]) v = VISITS[id]();
  else {
    const p = planet(id);
    v = { theme: p.theme, place: p.name, lines: [{ who: '総督', text: `「陛下自ら${p.name}にお越しくださるとは……光栄の至りにございます」` }, { who: '皇帝', text: '「この星の忠誠、余の目で確かめに来たのだ」' }],
      effect: () => { p.control = Math.min(100, p.control + 15); return fx({ fear: 2 }, `${p.name}の支配 +15`); } };
  }
  await Cine.arrival(arrivalOpts(v.theme, v.place, v.lines));
  let res = v.effect();
  // 潜伏するジェダイ・マスターの気配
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
  if (l && l.alive && app('vader')) { S.flags.lukeCaptured = true; S.seen.luke_throne = true; await lukeThrone(); if (S.over) return null; }
  const chance = 0.25 + S.res.military / 400 + Math.min(S.ds2.progress, 100) / 350 + (app('vader') ? 0.05 : 0);
  if (Math.random() < chance) {
    await Cine.superlaser('反乱同盟の主力艦隊');
    S.rebels.crushed = true; S.rebels.strength = 0;
    return fx({ fear: 20, support: 5 }, '主砲の斉射が反乱艦隊を薙ぎ払った。<b>反乱同盟は壊滅した！</b>');
  }
  await Cine.card([{ text: '森の衛星で、シールド発生装置が破壊された──' }, { text: '反乱軍の戦闘機が、第二デス・スターの内部へ突入していく。' }, { text: '第二デス・スター、爆散。', cls: 'big red' }], { glow: '#ff6a00', sound: Sound.boom });
  S.flags.ds2 = 3; S.rebels.strength = Math.min(99, S.rebels.strength + 20); add('military', -25);
  const g = activeApp()[0];
  if (g || Math.random() < 0.5) { hurt(25); return `陛下は${g ? g.short + 'に守られ' : '近衛兵と共に'}脱出艇で辛くも脱出した（健康 -25 / 反乱勢力 +20 / 軍事力 -25）。`; }
  S.over = true; S.cause = 'endor'; return null;
}

/* ---- 終局 ---- */
const GAMEOVER = {
  fallen: { title: '志半ばにて', lines: ['陛下は倒れた。', 'それは天寿ではなかった。', '大計は、未完のまま闇に消えた。'] },
  rebels: { title: '帝国崩壊', lines: ['反乱同盟の艦隊が帝都の空を埋め尽くした。', '臣民は皇帝像を引き倒し、歓声を上げた。', '銀河帝国は、崩壊した。'] },
  ousted: { title: '失脚', lines: ['元老院の支持を完全に失った。', 'パルパティーンの名は歴史の片隅に追いやられた。'] },
  exposed: { title: '正体露見', lines: ['ジェダイ・マスターの刃が、シス卿を捉えた。', '暗黒卿の野望は、共和国の灯の下で潰えた。'] },
  shaft: { title: '選ばれし者の帰還', lines: ['ベイダーは主を頭上高く抱え上げた。', 'そして──反応炉の深淵へと投げ落とした。', '選ばれし者は、フォースにバランスをもたらした。'] },
  betrayed: { title: '弟子の裏切り', lines: () => [`${S.traitor || '弟子'}の刃が、師を貫いた。`, 'それこそがシスの道──', '弟子はいつか、師を超えるのだ。'] },
  endor: { title: 'エンドアに死す', lines: ['第二デス・スターは炎に包まれた。', '脱出艇は間に合わなかった。', '皇帝は、自らの罠の中で果てた。'] },
};
async function gameOver(kind) {
  if (S.ended) return; S.ended = true;
  S.over = true; busy = true;
  const g = GAMEOVER[kind] || GAMEOVER.fallen;
  const lines = typeof g.lines === 'function' ? g.lines() : g.lines;
  log(`【終焉】${g.title}`, 'grand');
  localStorage.removeItem(SAVE_KEY);
  await Cine.ending(lines, g.title, false);
  await UI.final({ title: g.title, rank: '敗北', desc: lines.join('<br>'), win: false });
}
function evaluate() {
  const heir = S.heir ? S.apprentices.find(a => a.id === S.heir) : null;
  return [
    { key: 'empire', label: '銀河帝国の樹立', ok: !!S.flags.empire },
    { key: 'jedi', label: 'ジェダイの根絶（残党・マスター全滅）', ok: !!S.flags.order66 && S.jedi.count <= 0 && S.jedi.masters.every(m => !m.alive) },
    { key: 'rebels', label: '反乱同盟の撃滅（基地攻撃・惑星破壊・エンドアで壊滅させる）', ok: !!S.rebels.crushed },
    { key: 'heir', label: '忠実な後継者への継承（忠誠50以上）', ok: !!heir && heir.status === 'active' && heir.loyalty >= 50, heir },
  ];
}
async function naturalDeath() {
  if (S.ended) return; S.ended = true;
  S.over = true; busy = true;
  const goals = evaluate(); const n = goals.filter(g => g.ok).length;
  const heir = goals[3].heir;
  const ranks = ['D ─ 忘れられし暴君', 'C ─ 未完の大計', 'B ─ 揺らぐ遺産', 'A ─ 暗黒の黄金時代', 'S ─ 永遠なる帝国'];
  const rank = ranks[n];
  const lines = [`${yearStr(S.year)}、銀河皇帝パルパティーンは${S.age}歳で崩御した。`, '死因は──老衰。シスの暗黒卿としては、異例の最期であった。'];
  if (goals[3].ok) lines.push(`玉座は弟子${heir.name}へと受け継がれた。`, '新たな皇帝は、師の遺した大計を継ぐと誓った。');
  else lines.push('しかし、玉座を継ぐべき者はいなかった。');
  lines.push(n === 4 ? '帝国は千年の時を越えて続くであろう。' : '帝国の行く末は、霧の中にある。');
  log(`【崩御】${rank}`, 'grand');
  localStorage.removeItem(SAVE_KEY);
  await Cine.ending(lines, n >= 3 ? '天寿 全う' : '崩御', n >= 3);
  await UI.final({ title: '天寿を全うされました', rank, win: n === 4,
    desc: goals.map(g => `${g.ok ? '✔' : '✘'} ${g.label}`).join('<br>') + `<br><br>崩御：${S.age}歳（${yearStr(S.year)}）／治世 ${S.turn}年` });
}

/* ---- 保存 ---- */
function save() { if (S && !S.over) try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
function load() { try { const d = localStorage.getItem(SAVE_KEY); return d ? JSON.parse(d) : null; } catch (e) { return null; } }
