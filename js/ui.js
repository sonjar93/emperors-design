'use strict';
/* ====== 画面描画 ====== */
const UI = (() => {
  let tab = 'throne', selPlanet = 'coruscant';
  const mq = window.matchMedia('(max-width: 760px), (max-height: 520px)');
  const isMobile = () => mq.matches;
  mq.addEventListener && mq.addEventListener('change', () => { if (!isMobile() && (tab === 'status' || tab === 'log')) tab = 'throne'; if (S) render(); });
  const $ = id => document.getElementById(id);
  const esc = s => String(s);

  function bar(label, v, max = 100, cls = '') {
    const p = Math.max(0, Math.min(100, v / max * 100));
    return `<div class="stat ${cls}"><div class="stat-h"><span>${label}</span><b>${Math.round(v)}</b></div><div class="bar"><i style="width:${p}%"></i></div></div>`;
  }

  function renderTop() {
    const dots = Array.from({ length: S.apMax }, (_, i) => `<span class="ap ${i < S.ap ? 'on' : ''}"></span>`).join('');
    $('topbar').innerHTML = `
      <div class="tb-logo serif">EMPEROR'S DESIGN</div>
      <div class="tb-item"><small>銀河標準暦</small><b>${yearStr(S.year)}</b></div>
      <div class="tb-item"><small>御年</small><b>${S.age}歳</b></div>
      <div class="tb-item"><small>称号</small><b class="serif">${titleNow()}</b></div>
      <div class="tb-item m-only"><small>財源</small><b>${S.res.credits}</b></div><div class="tb-item m-only"><small>支持</small><b>${S.res.support}</b></div>
      <div class="tb-item"><small>勅命（残り）</small><div class="aps">${dots}</div></div>
      <div class="tb-sp"></div>
      <button class="btn sm" id="tb-mg" title="操作ミニゲームの入/切">🎮${MG.enabled() ? '' : '✕'}</button>
      <button class="btn sm" id="tb-sound">${Sound.muted ? '🔇' : '🔊'}</button>
      <button class="btn sm" id="tb-save">保存</button>
      <button class="btn sm" id="tb-title">タイトル</button>`;
    $('tb-mg').onclick = () => { MG.setEnabled(!MG.enabled()); toast(MG.enabled() ? '操作ミニゲーム：入（自らの手で勅命を下す）' : '操作ミニゲーム：切（結果はおまかせ）'); renderTop(); };
    $('tb-sound').onclick = () => { Sound.setMuted(!Sound.muted); if (!Sound.muted) Sound.setDrone(true); renderTop(); };
    $('tb-save').onclick = () => { save(); toast('治世の記録を保存しました'); };
    $('tb-title').onclick = () => { save(); location.reload(); };
  }

  function renderLeft() {
    if (isMobile()) { $('left').innerHTML = ''; return; }
    $('left').innerHTML = leftHTML(); bindLeft($('left'));
  }
  function bindLeft(root) {
    const b = root.querySelector('#budget');
    if (b) b.onchange = e => { S.budget = e.target.value; save(); toast('予算方針を「' + BUDGETS[S.budget].name + '」に定めた'); };
  }
  function leftHTML() {
    const r = S.res;
    let h = `<h3 class="serif">帝国の情勢</h3>
      ${bar('財源', r.credits, 400, 'gold')}${bar('支持', r.support)}${bar('恐怖', r.fear, 100, 'red')}
      ${bar('軍事力', r.military, 200)}${bar('諜報', r.intel)}${bar('暗黒面', r.darkside, 100, 'red')}
      ${bar(`健康（上限 ${maxHealth()}）`, r.health, 100, r.health < 30 ? 'warn' : 'green')}`;
    if (!S.flags.order66) h += bar('疑念（100で正体露見）', r.exposure, 100, 'warn');
    h += `<h3 class="serif">敵対勢力</h3>`;
    if (!S.flags.order66) h += `<div class="kv"><span>ジェダイ騎士団</span><b>健在（約${Math.round(S.jedi.count).toLocaleString()}名）</b></div>`;
    else {
      h += `<div class="kv"><span>ジェダイ残党</span><b>${S.jedi.count}名</b></div>`;
      S.jedi.masters.forEach(m => h += `<div class="kv sm"><span>${m.name}</span><b class="${m.alive ? '' : 'dim'}">${!m.alive ? '排除済' : m.found ? '所在判明：' + planetName(m.loc) : '潜伏中'}</b></div>`);
    }
    if (!S.flags.empire && (S.flags.chancellor || S.separatists > 5)) h += bar(S.flags.warStarted ? '分離主義勢力（100で共和国敗北）' : '分離主義勢力', S.separatists, 100, S.flags.warStarted ? 'warn' : '');
    if (S.flags.anakinMet && !S.flags.vader) h += bar('アナキンの堕落', Math.min(100, S.anakin.corruption), 100, 'red');
    if (S.rebels.active) h += S.rebels.crushed ? `<div class="kv"><span>反乱同盟</span><b>壊滅</b></div>` : bar(`反乱同盟（基地：${S.rebels.baseFound ? planetName(S.rebels.base) : '不明'}）`, S.rebels.strength, 100, 'warn');
    if (S.flags.ds === 1) h += bar('デス・スター建造', S.ds.progress, 100, 'gold');
    if (S.flags.ds === 2) h += `<div class="kv"><span>デス・スター</span><b>完全稼働</b></div>`;
    if (S.flags.ds2 === 1) h += bar('第二デス・スター建造', S.ds2.progress, 100, 'gold');
    h += `<h3 class="serif">国家予算の方針</h3><select id="budget">${Object.entries(BUDGETS).filter(([k, b]) => !b.avail || b.avail()).map(([k, b]) => `<option value="${k}" ${S.budget === k ? 'selected' : ''}>${b.name}（${b.desc}）</option>`).join('')}</select>
      <div class="hint">毎年財源25を使い、自動で執行されます。</div>`;
    if (S.flags.empire) h += `<h3 class="serif">国家方針</h3><div class="kv"><span>${S.doctrine ? DOCTRINES[S.doctrine].name : '未定'}</span></div><div class="hint">${S.doctrine ? DOCTRINES[S.doctrine].desc : ''}<br>変更は玉座の間の「国家方針の転換」から（勅命1）。</div>`;
    if (S.flags.chancellor && S.brokeYears) h += `<div class="hint warn">⚠ 予算を払えない年が${S.brokeYears}年続いている（3年で軍が反乱）</div>`;
    return h;
  }

  function renderTabs() {
    const T = [['throne', '玉座の間'], ...(isMobile() ? [['status', '情勢']] : []), ['map', '銀河図・行幸'], ['sith', 'シスの系譜'], ['guard', '近衛兵'], ['staff', '人事'], ['diplo', '外交'], ['plan', '大計画'], ...(isMobile() ? [['log', '報告']] : []), ['chronicle', '年代記']];
    $('tabs').innerHTML = T.map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-k="${k}">${n}</button>`).join('');
    $('tabs').querySelectorAll('.tab').forEach(b => b.onclick = () => { tab = b.dataset.k; Sound.click(); render(); });
  }

  function advice() {
    const f = S.flags;
    if (!f.chancellor) {
      const r = [];
      r.push(S.res.support >= 55 ? '支持55に達しました。<b>「不信任決議を誘導」</b>が可能です' : `支持55で<b>不信任決議</b>（現在 ${S.res.support}）`);
      r.push(`支持68と財源120で<b>正攻法の選挙戦</b>`);
      r.push(`諜報45以上なら<b>議長の醜聞を暴く</b>（謀略の高い密偵頭が鍵）`);
      if (apprentice()) r.push(`弟子に<b>議長を暗殺</b>させる手も……危険ですが`);
      return '最高議長への道はいくつもございます。<br>・' + r.join('<br>・');
    }
    if (!holder('vice') || !holder('intel')) return '要職が空席です。<b>「人事」</b>から有能な者を任命なさいませ。';
    if (!f.clonesOrdered && !f.empire) return 'カミーノのクローン軍を<b>接収</b>なさいませ。軍なくして帝国は成りません。';
    if (!f.empire) {
      if (f.clonesOrdered && !holder('military')) return '<b>共和国軍司令官</b>を「人事」で任命なさいませ。統率の高い者ほど軍が強くなります。';
      if (!f.warStarted) return S.separatists >= 60 ? '機は熟しました。<b>クローン戦争の開戦</b>を。……あるいは戦争を経ず、軍を育てて<b>クーデター</b>に訴える道もございます。' : `分離主義勢力を<b>60</b>まで育てれば開戦できます（現在 ${S.separatists}）。「陰謀を巡らす」をどうぞ。<br>戦争を経ずに軍事力110・忠実な軍司令官で<b>クーデター</b>という道もございます。`;
      if (S.separatists >= 70) return `<b>分離主義勢力が${S.separatists}</b>に迫っております！ 100で共和国は敗北します。軍事力を高め、シスに「前線の指揮」をお命じください。`;
      if (!f.emergency) return `戦時の恐怖に乗じ、支持<b>60</b>で非常時大権を（現在 ${S.res.support}）。`;
      const r = [];
      r.push(`<b>オーダー66</b>でジェダイを葬り、演説で帝国を宣言する（${yearStr(f.warYear + 3)}以降）`);
      r.push(`支持88で<b>元老院による帝国改編</b>──血は流れぬが、ジェダイが残る（現在 ${S.res.support}）`);
      r.push(`軍事力110と忠実な軍司令官で<b>軍事クーデター</b>（現在 ${S.res.military}）`);
      return '帝国への道をお選びください。<br>・' + r.join('<br>・');
    }
    if (guardsOf('emperor').length < empCap() - 2 && S.res.credits >= 60) return `陛下の${guardTitle()}が手薄です（${guardsOf('emperor').length}/${empCap()}人）。<b>「近衛兵」</b>から選抜を行い、身辺を固めなさいませ。余った者は弟子や重臣の護衛に。`;
    const empty = Object.keys(POSTS).filter(k => POSTS[k].avail() && !holder(k));
    if (empty.length && postCandidates().some(p => !p.post)) return `空席の要職があります（${empty.map(k => POSTS[k].name()).join('、')}）。<b>「人事」</b>で任命を。`;
    const hostile = S.factions.filter(x => x.rel <= 20);
    if (hostile.length >= 2) return `${hostile.map(x => x.name).join('、')}が帝国に敵対しております。<b>「外交」</b>で使節を送るか、威圧なさいませ。4勢力以上が敵対し支持が20を切ると内乱となります。`;
    if (!f.order66) return 'ジェダイが健在です。<b>オーダー66</b>（ベイダーか軍事力70以上が必要）で粛清なさいませ。';
    if (S.jedi.count > 0 || S.jedi.masters.some(m => m.alive)) {
      const hidden = S.jedi.masters.filter(m => m.alive && !m.found);
      return `ジェダイの残党が残っております（${S.jedi.count}名${hidden.length ? '、所在不明のマスター' + hidden.length + '名' : ''}）。シスに<b>「ジェダイ狩り」</b>を命じ、${hidden.length ? '諜報を高めてマスターの所在を探りましょう。' : '所在の判明したマスターを討たせましょう。'}${f.inquisitors ? '' : '「尋問官部隊の創設」も有効です。'}`;
    }
    if (S.rebels.active && !S.rebels.crushed) {
      if (!f.ds) return '反乱同盟が勢いを増しております。<b>デス・スター建造</b>、軍の増強、諸勢力との同盟で包囲いたしましょう。';
      if (S.rebels.baseFound) return `反乱軍基地（${planetName(S.rebels.base)}）の所在が判明しております。<b>総攻撃</b>か<b>惑星破壊</b>を。`;
      return 'シスに「反乱軍掃討」や「諜報活動」をお命じになり、秘密基地を探し出しましょう。';
    }
    if (!S.heir) return '<b>後継者</b>をお定めください。シスの弟子（「シスの系譜」）か、宰相・軍最高司令官（「人事」）を。';
    return 'すべては陛下の計画どおりに。あとは御身を大切に、天寿を全うなさいませ。';
  }

  function actionCard(a) {
    const st = actionState(a);
    const desc = typeof a.desc === 'function' ? a.desc() : a.desc;
    return `<button class="act ${a.grand ? 'grand' : ''} ${st ? 'dis' : ''}" data-id="${a.id}" title="${st || ''}">
      <span class="act-i">${a.icon}</span><span class="act-n">${actionName(a)}</span>
      <span class="act-d">${desc}</span>
      <span class="act-c">${a.cost ? `財源 ${a.cost} ・ ` : ''}勅命 1${st ? `<em>${st}</em>` : ''}</span></button>`;
  }

  function viewThrone() {
    const grand = ACTIONS.filter(a => a.grand && a.show());
    const normal = ACTIONS.filter(a => !a.grand && a.show());
    const apps = inService().filter(a => a.role !== 'official' || a.post);
    return `${throneScene()}<div class="secretary">${Art.portrait('secretary')}<div><div class="sec-name">侍従官スライ・ムーアの進言</div><div class="sec-text">${advice()}</div></div></div>
      ${grand.length ? `<h3 class="serif">大計画の勅命</h3><div class="actions">${grand.map(actionCard).join('')}</div>` : ''}
      <h3 class="serif">勅命</h3><div class="actions">${normal.map(actionCard).join('')}
        <button class="act" data-go="map"><span class="act-i">🚀</span><span class="act-n">行幸</span><span class="act-d">シャトルで各地を訪れ、威光を示す。到着の儀あり。</span><span class="act-c">勅命 1 ・ 銀河図から行き先を選ぶ</span></button></div>
      <h3 class="serif">側近たちの動静</h3>
      <div class="mini-apps">${apps.length ? apps.map(a => `<div class="mini-app">${Art.portrait(a.portrait)}<div><b>${dn(a)}</b><small>${roleName(a)}</small><small class="dim">${a.role === 'official' ? statLine(a, POSTS[a.post].stat) : (a.directive === 'auto' ? '自律行動' : '勅命：' + MISSIONS[a.directive].name) + '／前年：' + a.lastAction}</small></div></div>`).join('') : '<div class="dim">現在、仕える者はおりません。</div>'}</div>`;
  }

  function throneScene() {
    const f = S.flags, emp = f.empire;
    const R = (s => () => { s = (s * 9301 + 49297) % 233280; return s / 233280; })(7);
    let st = ''; for (let i = 0; i < 90; i++) st += `<circle cx="${(R() * 1500).toFixed(0)}" cy="${(R() * 260).toFixed(0)}" r="${(R() * 1.4 + .3).toFixed(1)}" fill="#fff" opacity="${(R() * .7 + .2).toFixed(2)}"/>`;
    const sd = (s = 1) => `<g transform="scale(${s})"><path d="M0 0 L160 -18 L170 0 L160 18 Z" fill="#8a9096" stroke="#444"/><path d="M70 -9 L100 -24 L112 -24 L104 -8 Z" fill="#9aa0a6"/><circle cx="165" cy="0" r="3" fill="#7fc8ff"/></g>`;
    let outside;
    if (emp) outside = `<g class="ts-stars">${st}</g>${S.flags.ds === 2 || S.flags.ds === 1 ? `<g opacity=".9"><circle cx="760" cy="120" r="${S.flags.ds === 1 ? 50 : 62}" fill="#6a7076"${S.flags.ds === 1 ? ' stroke-dasharray="8 6" stroke="#999" fill-opacity=".5"' : ''}/><circle cx="740" cy="100" r="13" fill="#444"/><line x1="698" y1="120" x2="822" y2="120" stroke="#444" stroke-width="2"/></g>` : ''}
      <g class="ts-ship">${sd(1)}</g><g class="ts-ship2">${sd(.55)}</g>`;
    else outside = `<rect width="1000" height="260" fill="url(#tsdusk)"/><g opacity=".5">${st.split('/>').slice(0, 30).join('/>')}/></g>
      <g fill="#14101c">${Array.from({ length: 22 }, (_, i) => `<rect x="${i * 48 - 10}" y="${120 + ((i * 37) % 70)}" width="${30 + (i * 13) % 20}" height="200"/>`).join('')}</g>
      <g stroke="#ffcf80" stroke-width="2" class="ts-traffic"><line x1="0" y1="110" x2="1000" y2="104"/><line x1="1000" y1="140" x2="0" y2="150" stroke="#9fd0ff"/><line x1="0" y1="175" x2="1000" y2="168"/></g>`;
    const gx = [150, 810, 70, 890, 230, 730].slice(0, Math.min(6, guardsOf('emperor').length));
    const guards = `<g fill="${emp ? '#9a1016' : f.chancellor ? '#2a3a6a' : '#2a2a30'}">${gx.map(x => `<path d="M${x} 260 L${x + 10} 150 Q${x + 20} 128 ${x + 30} 150 L${x + 40} 260 Z"/>`).join('')}</g><g stroke="#555" stroke-width="3">${gx.map(x => `<line x1="${x + 46}" y1="130" x2="${x + 46}" y2="260"/>`).join('')}</g>`;
    const cap = emp ? (S.flags.ds2 === 1 ? '第二デス・スター ─ 玉座の間' : '帝都コルサント ─ 皇宮 玉座の間') : f.chancellor ? '最高議長執務室' : 'パルパティーン議員 私邸';
    return `<div class="throne-scene"><svg viewBox="0 0 1000 260" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="tsdusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0c24"/><stop offset=".6" stop-color="#5a2430"/><stop offset="1" stop-color="#a0502a"/></linearGradient>
        <clipPath id="tswin"><circle cx="500" cy="${emp ? 190 : 260}" r="${emp ? 230 : 600}"/></clipPath><radialGradient id="tsfloor" cx=".5" cy="1" r=".8"><stop offset="0" stop-color="#3a0a10"/><stop offset="1" stop-color="#050307"/></radialGradient></defs>
      <rect width="1000" height="260" fill="#050307"/>
      <g clip-path="url(#tswin)"><rect width="1000" height="260" fill="#020208"/>${outside}</g>
      ${emp ? `<g stroke="#1a1a22" stroke-width="10" fill="none"><circle cx="500" cy="190" r="230"/><line x1="500" y1="-40" x2="500" y2="420"/><line x1="270" y1="190" x2="730" y2="190"/><line x1="337" y1="27" x2="663" y2="353"/><line x1="663" y1="27" x2="337" y2="353"/></g>` : `<rect x="0" y="0" width="1000" height="20" fill="#0a0810"/><g fill="#0a0810"><rect x="0" width="40" height="260"/><rect x="960" width="40" height="260"/><rect x="490" width="20" height="260"/></g>`}
      <rect y="222" width="1000" height="40" fill="url(#tsfloor)"/>${guards}
      <g class="ts-emp"><path d="M440 262 L452 170 Q500 140 548 170 L560 262 Z" fill="#1a1418"/><path d="M462 262 L470 190 Q500 176 530 190 L538 262 Z" fill="#0a080a"/>
        <path d="M478 262 L482 205 Q500 182 518 205 L522 262 Z" fill="#111"/><path d="M486 210 Q500 192 514 210 L512 222 Q500 228 488 222 Z" fill="#000"/>
        <ellipse class="ts-glow" cx="500" cy="216" rx="5" ry="2" fill="#ffd27a" opacity=".7"/></g>
    </svg><div class="ts-cap serif">${cap}</div></div>`;
  }

  function viewMap() {
    const R = (s => () => { s = (s * 9301 + 49297) % 233280; return s / 233280; })(42);
    let stars = ''; for (let i = 0; i < 260; i++) stars += `<circle cx="${(R() * 1000).toFixed(0)}" cy="${(R() * 700).toFixed(0)}" r="${(R() * 1.3 + .2).toFixed(1)}" fill="#fff" opacity="${(R() * .6 + .2).toFixed(2)}"/>`;
    const items = S.planets.map(p => {
      const col = p.destroyed ? '#333' : `hsl(${0},${Math.round(p.control * .8)}%,${Math.round(30 + p.control * .25)}%)`;
      const marks = [];
      if (!p.destroyed && S.rebels.active && !S.rebels.crushed && S.rebels.baseFound && S.rebels.base === p.id) marks.push('⚑');
      S.jedi.masters.forEach(m => { if (S.flags.order66 && m.alive && m.found && m.loc === p.id) marks.push('✦'); });
      return `<g class="pl ${selPlanet === p.id ? 'sel' : ''}" data-id="${p.id}" transform="translate(${p.x},${p.y})">
        <circle r="22" fill="transparent"/>${p.destroyed ? `<g stroke="#555"><path d="M-8 -8L8 8M8 -8L-8 8"/></g>` : `<circle r="${p.id === 'coruscant' ? 13 : 10}" fill="${col}" stroke="#ddd" stroke-width="1"/>`}
        <text y="34" text-anchor="middle">${p.name}${marks.length ? ' ' + marks.join('') : ''}</text></g>`;
    }).join('');
    let specials = '';
    if (S.flags.ds === 1 || S.flags.ds === 2) specials += `<g class="pl ${selPlanet === 'deathstar' ? 'sel' : ''}" data-id="deathstar" transform="translate(940,360)"><circle r="22" fill="transparent"/><circle r="12" fill="#8a9096" stroke="#ccc"/><circle cx="-4" cy="-4" r="3.5" fill="#555"/><line x1="-12" y1="0" x2="12" y2="0" stroke="#555"/><text y="34" text-anchor="middle">デス・スター</text></g>`;
    if (S.flags.ds2 === 1) specials += `<g class="pl ${selPlanet === 'ds2' ? 'sel' : ''}" data-id="ds2" transform="translate(95,420)"><circle r="22" fill="transparent"/><circle r="12" fill="#6a7076" stroke="#ccc" stroke-dasharray="3 2"/><circle cx="-4" cy="-4" r="3.5" fill="#444"/><text y="34" text-anchor="middle">第二デス・スター</text></g>`;
    const svg = `<svg viewBox="0 0 1000 700" class="galaxy"><defs><radialGradient id="gx"><stop offset="0" stop-color="#3a2a4a"/><stop offset=".5" stop-color="#140c1c"/><stop offset="1" stop-color="#050308"/></radialGradient></defs>
      <rect width="1000" height="700" fill="url(#gx)"/>${stars}
      <g opacity=".18" fill="none" stroke="#c9a0ff" stroke-width="40"><ellipse cx="500" cy="380" rx="380" ry="170" transform="rotate(-20 500 380)"/><ellipse cx="500" cy="380" rx="250" ry="110" transform="rotate(25 500 380)"/></g>
      <circle cx="500" cy="380" r="70" fill="#fff2d0" opacity=".08"/>${items}${specials}</svg>`;
    return `<div class="map-wrap">${svg}<div class="map-info" id="map-info">${planetInfo(selPlanet)}</div></div>
      <div class="hint">惑星をクリックして情報を表示。「行幸する」で皇帝の到着の儀が行われます。赤いほど帝国の支配が強い星系です。⚑＝反乱軍基地 ✦＝ジェダイ・マスター</div>`;
  }
  function planetInfo(id) {
    if (id === 'deathstar') return `<h3 class="serif">デス・スター</h3><p>究極兵器。${S.flags.ds === 1 ? `建造進捗 ${S.ds.progress}%。行幸すれば建造 +14%。` : '完全稼働中。'}</p>${visitBtn(id)}`;
    if (id === 'ds2') return `<h3 class="serif">第二デス・スター</h3><p>エンドア軌道上で建造中（${S.ds2.progress}%）。行幸すれば建造 +14%。</p>${visitBtn(id)}`;
    const p = planet(id); if (!p) return '';
    if (p.destroyed) return `<h3 class="serif">${p.name}</h3><p class="dim">──かつて存在した星。いまは塵が漂うのみ。</p>`;
    const eff = { coruscant: '支持 +6 / 恐怖 +2', naboo: '健康 +8 / 支持 +3', kamino: S.flags.clonesOrdered ? '軍事力 +10' : '諜報 +6', mustafar: 'シスの忠誠 +8' }[id] || ('この星の支配 +15' + (S.factions.some(f => fdef(f.id).planet === id) ? ` / ${S.factions.filter(f => fdef(f.id).planet === id).map(f => f.name).join('・')}との関係 +8` : ''));
    return `<h3 class="serif">${p.name}</h3><p>${p.note}</p>
      <div class="kv"><span>帝国の支配</span><b>${p.control}</b></div><div class="bar"><i style="width:${p.control}%"></i></div>
      <p class="dim">行幸の効果：${eff}</p>${visitBtn(id)}`;
  }
  function visitBtn(id) { return `<button class="btn grandb" id="btn-visit" data-id="${id}" ${S.ap < 1 ? 'disabled' : ''}>🚀 行幸する（勅命 1）</button>`; }

  function roleName(a) {
    if (a.role === 'apprentice') return 'シスの弟子';
    if (a.role === 'agent') return '暗黒面の手駒（弟子の予備）';
    if (a.role === 'official') return a.post ? POSTS[a.post].name() : '無役の臣下';
    return '';
  }
  function statLine(a, hi) { return Object.keys(STAT_NAMES).filter(k => a.kind === 'force' || k !== 'force').map(k => `${k === hi ? '<b>' : ''}${STAT_NAMES[k]}${a.s[k]}${k === hi ? '</b>' : ''}`).join(' '); }
  function stats(a) {
    return `<div class="stats5">${Object.keys(STAT_NAMES).filter(k => a.kind === 'force' || k !== 'force').map(k => `<span><small>${STAT_NAMES[k]}</small><b>${a.s[k]}</b></span>`).join('')}</div>`;
  }
  function heirBtn(a) {
    const ok = a.role === 'apprentice' || (a.role === 'official' && (a.post === 'vice' || a.post === 'military'));
    return ok && S.heir !== a.id && a.status === 'active' ? `<button class="btn sm" data-heir="${a.id}">後継者に指名<small>他の者は嫉妬する</small></button>` : '';
  }
  function personCard(a, inner) {
    const st = { active: '', wounded: `負傷療養中（${yearStr(a.back)}まで）`, lost: '消息不明', candidate: '' }[a.status] || '';
    const danger = a.role && a.ambition - a.loyalty >= 20;
    return `<div class="app-card ${a.status !== 'active' && a.status !== 'candidate' ? 'off' : ''} ${S.heir === a.id ? 'heir' : ''} ${a.role === 'apprentice' ? 'appr' : ''}">
      <div class="app-top">${Art.portrait(a.portrait)}<div><h3 class="serif">${dn(a)}${S.heir === a.id ? ' <span class="tag">後継者</span>' : ''}</h3><div class="role">${roleName(a) || (a.kind === 'force' ? '暗黒面の素質を持つ者' : '登用候補')}</div><p class="dim">${a.bio}</p>${st ? `<p class="warn">${st}</p>` : ''}${danger && a.status === 'active' ? '<p class="warn">⚠ 野心が忠誠を上回りつつある……</p>' : ''}</div></div>
      ${stats(a)}${bar('忠誠', a.loyalty, 100, 'green')}${bar('野心', a.ambition, 100, 'red')}${inner || ''}</div>`;
  }
  function loyaltyBtns(a) {
    return `<button class="btn sm" data-reward="${a.id}" ${S.res.credits < 20 ? 'disabled' : ''}>褒賞を与える<small>財源20・忠誠+10</small></button>
      <button class="btn sm" data-intim="${a.id}" ${a.intimYear === S.year ? 'disabled' : ''}>${a.kind === 'force' ? '威圧する' : '叱責する'}<small>野心-12・忠誠-3（年1回）</small></button>`;
  }
  function viewSith() {
    const ap = apprenticeAny();
    const ag = S.people.filter(p => p.role === 'agent' && (p.status === 'active' || p.status === 'wounded'));
    const cands = S.people.filter(p => p.kind === 'force' && p.status === 'candidate');
    const lost = S.people.filter(p => p.wasApprentice && p.status === 'dead');
    const sithCard = a => {
      const opts = [['auto', '一任する（自律行動）'], ...missionsFor(a).map(k => [k, MISSIONS[k].icon + ' ' + MISSIONS[k].name])];
      return personCard(a, `<div class="dim sm">前年の行動：${a.lastAction}</div>
        ${a.status === 'active' ? `<label class="dir">勅命：<select data-dir="${a.id}">${opts.map(([k, n]) => `<option value="${k}" ${a.directive === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <div class="app-btns">${loyaltyBtns(a)}${heirBtn(a)}
          ${a.role === 'agent' && !ap ? `<button class="btn sm grandb" data-promote="${a.id}">弟子に昇格させる<small>弟子の座は空いている</small></button>` : ''}
          ${a.role === 'apprentice' ? `<button class="btn sm" data-exec="${a.id}">処断する<small>弟子の座を空ける（危険）</small></button>` : ''}
        </div>` : ''}`);
    };
    return `<div class="hint top"><b>シスの掟は「二人」</b>──師と弟子、常にただ二人。弟子が生きている限り、ほかの者を弟子にはできません。<br>
      暗黒面に引き入れた者は<b>「手駒」</b>（弟子の予備・最大3人）として控えさせ、弟子が斃れたときに昇格させます。手駒は弟子の座を渇望し、年々野心を募らせます。<br>
      シスは毎年<b>自分で考えて動きます</b>。勅命を与えればそれを最優先します（無料・いつでも変更可）。</div>
      <h3 class="serif">弟子</h3><div class="apps">${ap ? sithCard(ap) : '<p class="warn">弟子の座は空いている。手駒を昇格させるか、素質ある者を暗黒面に引き入れよ。</p>'}</div>
      <h3 class="serif">暗黒面の手駒（弟子の予備）</h3><div class="apps">${ag.length ? ag.map(sithCard).join('') : '<p class="dim">手駒はいない。</p>'}</div>
      <h3 class="serif">暗黒面の素質を持つ者</h3><div class="apps">${cands.length ? cands.map(c => personCard(c, `<div class="kv sm"><span>誘惑の成功率</span><b>${Math.round(Math.min(0.95, c.susc * 0.6 + S.res.darkside / 250) * 100)}%</b></div>
        <div class="app-btns"><button class="btn sm grandb" data-seduce="${c.id}" ${S.ap < 1 ? 'disabled' : ''}>暗黒面に引き入れる<small>勅命1・${ap ? '手駒として' : '弟子として'}</small></button></div>`)).join('') : '<p class="dim">今はいない。時代が進めば新たな者が現れる。帝国樹立後は「素質ある者を探す」も可能。</p>'}</div>
      ${lost.length ? `<p class="dim">✝ 散った弟子：${lost.map(dn).join('、')}</p>` : ''}`;
  }
  function viewStaff() {
    const posts = Object.keys(POSTS);
    const rows = posts.map(k => {
      const P_ = POSTS[k], h = holder(k);
      if (!P_.avail()) return `<div class="post off"><div class="post-h"><b class="serif">${P_.name()}</b><small>重視：${STAT_NAMES[P_.stat]}</small></div><div class="dim sm">${P_.desc}<br>（${k === 'military' ? 'クローン軍接収後' : '帝国樹立後'}に設置）</div></div>`;
      return `<div class="post"><div class="post-h"><b class="serif">${P_.name()}</b><small>重視：${STAT_NAMES[P_.stat]}</small></div><div class="dim sm">${P_.desc}</div>
        ${h ? `<div class="post-who">${Art.portrait(h.portrait)}<div><b>${h.name}</b>${S.heir === h.id ? ' <span class="tag">後継者</span>' : ''}<div class="sm">${statLine(h, P_.stat)}</div><div class="sm dim">忠誠 ${h.loyalty} / 野心 ${h.ambition}</div></div></div>` : '<div class="warn sm">空席</div>'}
        <div class="app-btns"><button class="btn sm" data-appoint="${k}">${h ? '交代させる' : '任命する'}</button>${h ? `<button class="btn sm" data-dismiss="${h.id}">罷免する<small>忠誠-10</small></button>${loyaltyBtns(h)}${heirBtn(h)}` : ''}</div></div>`;
    }).join('');
    const pool = S.people.filter(p => p.kind === 'official' && !p.post && (p.status === 'candidate' || (p.status === 'active' && p.role === 'official')));
    return `<div class="hint top">要職に誰を据えるかで、銀河の運命が変わります。任命・交代は<b>勅命を使わず</b>いつでも行えます。<br>
      ただし野心ある者に権力を与えれば、謀反や<b>クーデター</b>の危険も。特に軍の長は統率が高いほど頼もしく、そして恐ろしい。<br>
      宰相・軍最高司令官は<b>後継者</b>（フォースなき「人の帝国」）にも指名できます。</div>
      <div class="posts">${rows}</div>
      <h3 class="serif">登用を待つ人材</h3><div class="apps">${pool.length ? pool.map(p => personCard(p)).join('') : '<p class="dim">今はいない。時代が進めば新たな人材が頭角を現す。</p>'}</div>`;
  }
  function viewGuard() {
    guardCleanup();
    const gt = guardTitle(), eg = guardsOf('emperor').sort((a, b) => b.skill - a.skill), pc = personCap();
    const owners = guardable();
    const sel = g => `<select data-gassign="${g.id}"><option value="emperor" ${g.assign === 'emperor' ? 'selected' : ''}>陛下</option>
      ${owners.map(p => `<option value="${p.id}" ${g.assign === p.id ? 'selected' : ''}>${dn(p)}（${roleName(p)}）</option>`).join('')}
      <option value="" ${!g.assign ? 'selected' : ''}>予備</option><option value="dismiss">除隊させる</option></select>`;
    const row = g => `<div class="grow"><span class="gname">${g.name}</span><span class="gstat">武勇 <b>${g.skill}</b></span><span class="gstat">忠誠 <b>${g.loyalty}</b></span><span class="gstat dim">勤続${S.year - g.since}年</span>${sel(g)}</div>`;
    const reserve = S.guards.filter(g => g.alive && !g.assign).sort((a, b) => b.skill - a.skill);
    const ownerCards = owners.map(p => { const gs = guardsOf(p.id); return `<div class="gcard"><div class="gcard-h">${Art.portrait(p.portrait)}<div><b>${dn(p)}</b><div class="sm dim">${roleName(p)}${S.heir === p.id ? '・後継者' : ''}</div><div class="sm">護衛 ${gs.length}/${pc}人　守りの力 ${guardPower(p.id)}</div></div></div>${gs.map(row).join('') || '<div class="dim sm">護衛なし（刺客や決闘で命を落としやすい）</div>'}</div>`; }).join('');
    return `<div class="hint top">${gt}は陛下の身辺を守り、謀反人や刺客を阻みます。余った者は<b>弟子・手駒・重臣の護衛</b>につけられ、刺客や決闘で主の身代わりとなって命を救います。主の謀反を阻むこともあります。<br>
      陛下の${gt}の定員は時代とともに増えます（議員2・議長4・非常時大権6・皇帝8）。重要人物1人につけられる護衛は<b>陛下の${gt}の数より少なく</b>（現在 ${pc}人まで）。俸給は1人あたり毎年財源3。</div>
      <div class="app-btns"><button class="btn grandb" data-go-trial ${actionState(ACTIONS.find(a => a.id === 'guardtrial')) ? 'disabled' : ''}>🛡 ${gt}の選抜（勅命1・財源30）</button>
        <button class="btn" data-autoguard>自動編成<small>強い者を陛下に、残りを重要人物へ</small></button></div>
      <h3 class="serif">陛下の${gt}（${eg.length}/${empCap()}人・守りの力 ${guardPower('emperor')}）</h3>
      <div class="gcard emp">${eg.map(row).join('') || '<div class="warn sm">陛下を守る者がいない！</div>'}</div>
      <h3 class="serif">重要人物の護衛</h3><div class="gcards">${ownerCards || '<p class="dim">護衛をつけられる人物がいない（弟子・手駒・役職にある臣下につけられます）。</p>'}</div>
      <h3 class="serif">予備（${reserve.length}人）</h3><div class="gcard">${reserve.map(row).join('') || '<div class="dim sm">予備の者はいない。</div>'}</div>`;
  }
  function viewDiplo() {
    const cards = S.factions.map(f => {
      const d = fdef(f.id);
      const status = f.treaty ? '<span class="tag">同盟</span>' : f.rel >= 70 ? '<span class="tag green">友好</span>' : f.rel <= 20 ? '<span class="tag red">敵対</span>' : '';
      return `<div class="app-card fac"><h3 class="serif">${d.name} ${status}</h3><p class="dim">${d.note}（拠点：${planetName(d.planet)}${planet(d.planet) && planet(d.planet).destroyed ? '・消滅' : ''}）</p>
        ${bar('関係', f.rel, 100, f.rel <= 20 ? 'warn' : f.rel >= 70 ? 'green' : '')}
        <div class="sm">友好・同盟時：<b>${d.ally}</b></div><div class="sm dim">敵対時：${d.hostile}</div>
        <div class="app-btns">
          <button class="btn sm" data-dip="${f.id}:envoy" ${S.ap < 1 || S.res.credits < 20 ? 'disabled' : ''}>使節を送る<small>勅命1・財源20・関係+</small></button>
          ${!f.treaty ? `<button class="btn sm grandb" data-dip="${f.id}:treaty" ${S.ap < 1 || f.rel < 60 ? 'disabled' : ''}>条約を結ぶ<small>勅命1・関係60以上</small></button>` : ''}
          <button class="btn sm" data-dip="${f.id}:threat" ${S.ap < 1 || S.res.military < 60 ? 'disabled' : ''}>艦隊で威圧<small>勅命1・軍事60以上・関係-18</small></button>
        </div></div>`;
    }).join('');
    return `<div class="hint top">銀河の諸勢力との関係です。関係<b>70以上か条約締結</b>で毎年恩恵があり、<b>20以下</b>で敵対して害をなします。<br>
      帝国樹立後、<b>4勢力以上が敵対し支持が20を切ると銀河内乱</b>で敗北します。使節の成果は${POSTS.vice.name()}の政略で上がります。</div>
      <div class="apps">${cards}</div>`;
  }

  function viewPlan() {
    const g = evaluate(), f = S.flags;
    const routes = { vote: '不信任決議', election: '正攻法の選挙戦', scandal: '議長の醜聞', assassinate: '議長の暗殺' };
    const eroutes = { speech: 'オーダー66と演説', legal: '元老院による改編', coup: '軍事クーデター' };
    const stage = (title, done, chosen, opts) => `<div class="stage ${done ? 'done' : ''}"><h4 class="serif">${done ? '✔' : '▶'} ${title}${chosen ? `：<b>${chosen}</b>` : ''}</h4>${done ? '' : `<ul>${opts.map(o => `<li>${o}</li>`).join('')}</ul>`}</div>`;
    return `<h3 class="serif">陛下の大計 ─ 道は一つではない</h3>
      ${stage('第一幕：最高議長への道', f.chancellor, routes[f.chancellorRoute], ['<b>不信任決議</b>：支持55。危機（ナブー封鎖）に乗じる', '<b>正攻法の選挙戦</b>：支持68・財源120。疑念が減る', '<b>議長の醜聞を暴く</b>：諜報45・支持40。謀略次第で成否が分かれ、失敗すると疑念+25', '<b>議長の暗殺</b>：弟子と支持35。成功しても疑念+28、失敗なら弟子が負傷し疑念+40'])}
      ${stage('第二幕：銀河帝国への道', f.empire, eroutes[f.empireRoute], ['<b>史実の道</b>：クローン軍→開戦→非常時大権→オーダー66→帝国演説', '<b>合法の道</b>：非常時大権を得て支持88で元老院が帝政を承認。ジェダイが残り、後で粛清が必要', '<b>覇道</b>：クローン軍を得て、軍事力110と忠実な軍司令官（統率70・忠誠60）でクーデター。戦争不要だが支持-30、反乱同盟が即座に蜂起'])}
      ${stage('第三幕：帝国の存続と安定', g[1].ok && g[2].ok, null, ['<b>人事</b>：宰相・保安局長・軍最高司令官・兵器開発局長・グランド・モフを任命', '<b>国家方針</b>：恐怖支配／懐柔／軍拡／諸星系協調', '<b>外交</b>：諸勢力と条約を結び、財源や軍事力の援助を得る', '<b>軍事</b>：デス・スター、反乱軍基地への総攻撃、エンドアの罠'])}
      ${stage('終幕：継承', heirOk(S.heir ? P(S.heir) : null), S.heir ? dn(P(S.heir)) : null, ['シスの弟子に継がせる「シスの帝国」', '宰相か軍最高司令官に継がせる「人の帝国」'])}
      <h3 class="serif">最終評価の条件（崩御時に判定）</h3><ul class="plan">${g.map(x => `<li class="${x.ok ? 'done' : ''}">${x.ok ? '✔' : '□'} ${x.label}</li>`).join('')}</ul>
      <h3 class="serif">破滅の道</h3><ul class="plan sm">
        <li>疑念100 ─ ジェダイに正体を暴かれる（オーダー66前）</li><li>支持5以下 ─ 罷免・失脚（帝国樹立前）</li>
        <li>分離主義勢力100 ─ クローン戦争に敗北</li><li>予算（財源25）を払えない年が3年続く ─ 財政破綻</li>
        <li>軍の長のクーデター／弟子・手駒の裏切り</li><li>4勢力以上が敵対し支持20未満 ─ 銀河内乱</li><li>反乱勢力100 ─ 帝国崩壊</li></ul>
      <div class="hint">4つすべてを満たして<b>老衰で崩御</b>すれば「S ─ 永遠なる帝国」。暗黒面が高いほど老いは遅くなり、「静養」「ナブーへの行幸」で健康を回復できます。</div>`;
  }

  function viewChronicle() {
    return `<div class="chron">${S.log.slice().reverse().map(l => `<div class="logi ${l.cls}"><span>${yearStr(l.y)}</span>${l.text}</div>`).join('') || '<p class="dim">まだ記録はない。</p>'}</div>`;
  }

  function renderView() {
    const v = { status: () => `<div class="m-status">${leftHTML()}</div>`, log: () => `<h3 class="serif">侍従官の報告</h3><div class="chron">${S.log.slice(-60).reverse().map(l => `<div class="logi ${l.cls}"><span>${yearStr(l.y)}</span>${l.text}</div>`).join('')}</div>`, throne: viewThrone, map: viewMap, sith: viewSith, guard: viewGuard, staff: viewStaff, diplo: viewDiplo, plan: viewPlan, chronicle: viewChronicle }[tab]();
    $('view').innerHTML = v;
    const view = $('view');
    bindLeft(view);
    const on = (sel, fn) => view.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
    on('.act[data-id]', b => doAction(b.dataset.id));
    on('[data-go]', b => { tab = b.dataset.go; render(); });
    on('.pl', g => { selPlanet = g.dataset.id; Sound.click(); renderView(); });
    const vb = $('btn-visit'); if (vb) vb.onclick = () => visit(vb.dataset.id);
    view.querySelectorAll('[data-dir]').forEach(s => s.onchange = () => {
      const a = P(s.dataset.dir); a.directive = s.value; save();
      toast(s.value === 'auto' ? `${dn(a)}「御意。己の判断で動きます」` : `${dn(a)}「御意のままに。${MISSIONS[s.value].name}を最優先いたします」`);
      render();
    });
    on('[data-reward]', b => {
      const a = P(b.dataset.reward); if (!a || S.res.credits < 20) return;
      add('credits', -20); a.loyalty = clamp100(a.loyalty + 10); a.ambition = clamp100(a.ambition + 2);
      toast(`${dn(a)}「身に余る光栄にございます」（忠誠 +10）`); save(); render();
    });
    on('[data-intim]', b => {
      const a = P(b.dataset.intim); if (!a || a.intimYear === S.year) return;
      if (a.kind === 'force') { Sound.zap(); document.body.classList.add('zapflash'); setTimeout(() => document.body.classList.remove('zapflash'), 350); } else Sound.thud();
      a.intimYear = S.year; a.ambition = clamp100(a.ambition - 12); a.loyalty = clamp100(a.loyalty - 3); add('fear', 2);
      toast(a.kind === 'force' ? `稲妻が${dn(a)}を打ち据えた。「お……お許しを、我が主よ」` : `${a.name}は青ざめて平伏した。「二度と出過ぎた真似はいたしませぬ」`); save(); render();
    });
    on('[data-heir]', async b => {
      const a = P(b.dataset.heir); if (!a) return;
      const i = await modal({ portrait: a.portrait, speaker: a.name, title: '後継者の指名', body: `${dn(a)}を帝国の後継者に指名しますか？<br>${a.role === 'official' ? 'シスではない者に玉座を託せば、フォースなき「人の帝国」となります。<br>' : ''}指名された者は忠誠が高まりますが、他の者は激しく嫉妬します。`, choices: [{ label: '指名する' }, { label: 'やめておく' }] });
      if (i !== 0) return;
      S.heir = a.id; a.loyalty = clamp100(a.loyalty + 10); a.ambition = clamp100(a.ambition - 10);
      inService().filter(x => x !== a && (x.role !== 'official' || x.post)).forEach(x => x.ambition = clamp100(x.ambition + 12));
      log(`【継承】${dn(a)}が後継者に指名された`, 'grand'); save(); render();
    });
    on('[data-promote]', async b => {
      const a = P(b.dataset.promote); if (!a || apprenticeAny()) return;
      const i = await modal({ portrait: a.portrait, speaker: a.name, title: '弟子の任命', body: `弟子の座は空いている。<b>${a.name}</b>を正式な弟子とし、「${a.darth}」の名を与えますか？<br>ほかの手駒は嫉妬するでしょう。`, choices: [{ label: `「今日よりそなたは${a.darth}だ」` }, { label: 'まだ早い' }] });
      if (i !== 0) return;
      promote(a); agents().forEach(x => x.ambition = clamp100(x.ambition + 6));
      log(`【シスの系譜】${a.darth}が新たな弟子となった`, 'grand'); Sound.stab(); save(); render();
    });
    on('[data-exec]', b => executeApprentice(b.dataset.exec));
    on('[data-seduce]', b => seduce(b.dataset.seduce));
    on('[data-appoint]', async b => { if (busy) return; busy = true; try { await personnelPrompt([b.dataset.appoint]); } finally { busy = false; } save(); render(); });
    on('[data-dismiss]', b => {
      const a = P(b.dataset.dismiss); if (!a) return;
      const name = POSTS[a.post].name(); a.post = null; a.loyalty = clamp100(a.loyalty - 10); if (S.heir === a.id) S.heir = null;
      log(`【人事】${a.name}を${name}から罷免`, ''); toast(`${a.name}を罷免した`); save(); render();
    });
    view.querySelectorAll('[data-gassign]').forEach(sl => sl.onchange = () => {
      const g = S.guards.find(x => x.id === sl.dataset.gassign); if (!g) return;
      const err = assignGuard(g, sl.value);
      if (err) toast(err); else { Sound.stomp(); toast(sl.value === 'dismiss' ? `${g.name}を除隊させた` : `${g.name}を${ownerName(g.assign)}の護衛とした`); save(); }
      render();
    });
    on('[data-autoguard]', () => { autoArrange(); Sound.stomp(); toast('近衛兵を編成し直した'); save(); render(); });
    on('[data-go-trial]', () => doAction('guardtrial'));
    on('[data-dip]', b => { const [f, k] = b.dataset.dip.split(':'); diplomacy(f, k); });
  }

  function renderLog() {
    $('log').innerHTML = S.log.slice(-40).reverse().map(l => `<div class="logi ${l.cls}"><span>${yearStr(l.y)}</span>${l.text}</div>`).join('');
  }
  function render() {
    if (!S) return;
    renderTop(); renderLeft(); renderTabs(); renderView(); renderLog();
    $('ap-hint').innerHTML = S.ap > 0 ? `残りの勅命：<b>${S.ap}</b>　<span class="long">（使い切らずに年を終えることもできます）</span>` : '今年の勅命はすべて下されました。';
  }

  function modal({ portrait, speaker, title, body, choices }) {
    return new Promise(res => {
      const m = $('modal');
      m.innerHTML = `<div class="modal-box">${portrait ? `<div class="m-por">${Art.portrait(portrait)}<div class="m-spk">${speaker || ''}</div></div>` : ''}
        <div class="m-main"><h2 class="serif">${title || ''}</h2><div class="m-body">${body}</div>
        <div class="m-choices">${choices.map((c, i) => `<button class="btn choice" data-i="${i}">${c.label}${c.desc ? `<small>${c.desc}</small>` : ''}</button>`).join('')}</div></div></div>`;
      m.classList.remove('hidden');
      m.querySelectorAll('.choice').forEach(b => b.onclick = () => { Sound.click(); m.classList.add('hidden'); m.innerHTML = ''; res(+b.dataset.i); });
    });
  }
  async function briefing(items) {
    const body = `<div class="brief">${items.map(t => `<div class="bi">${t}</div>`).join('')}</div>`;
    await modal({ portrait: 'secretary', speaker: '侍従官スライ・ムーア', title: `${yearStr(S.year)} ─ 年頭の御報告`, body: `陛下、昨年の報告をまとめてございます。<br>${body}<div class="sec-adv">進言：${advice()}</div>`, choices: [{ label: '「続けよ」' }] });
  }
  function final({ title, rank, desc, win }) {
    return new Promise(() => {
      const m = $('modal');
      m.innerHTML = `<div class="modal-box final ${win ? 'win' : ''}"><div class="m-main"><div class="crest-s">${Cine.CREST}</div><h2 class="serif">${title}</h2><div class="rank serif">${rank}</div><div class="m-body">${desc}</div>
        <div class="m-choices"><button class="btn choice" id="fin-title">タイトルへ戻る</button></div></div></div>`;
      m.classList.remove('hidden');
      $('fin-title').onclick = () => location.reload();
    });
  }
  let tt = null;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 3800);
  }
  function pops(items) {
    const box = $('pops'); if (!box || !S) return;
    items.slice(0, 4).forEach(([t, up], i) => setTimeout(() => {
      const d = document.createElement('div'); d.className = 'pop ' + (up ? 'up' : 'down'); d.textContent = t; box.appendChild(d);
      setTimeout(() => d.remove(), 1900);
    }, i * 140));
  }
  function stamp() { const s = $('stamp'); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go'); Sound.thud(); }
  function yearFlip(oldY, newY, age) {
    if (/[?&]fast/.test(location.search)) return Promise.resolve();
    return new Promise(res => {
      const d = document.createElement('div'); d.id = 'yearflip';
      d.innerHTML = `<div class="old serif">${yearStr(oldY)}</div><div class="yf serif">${yearStr(newY)}</div><small>御年 ${age}歳 ─ ${titleNow()}</small>`;
      document.body.appendChild(d); Sound.swell && Sound.swell();
      const end = () => { d.remove(); res(); };
      setTimeout(end, 1500); d.onclick = end;
    });
  }
  return { render, modal, briefing, final, toast, pops, stamp, yearFlip };
})();

/* ====== 起動 ====== */
(function boot() {
  const $ = id => document.getElementById(id);
  // 背景の星
  let sh = []; for (let i = 0; i < 180; i++) sh.push(`${(Math.random() * 100).toFixed(2)}vw ${(Math.random() * 100).toFixed(2)}vh 0 ${Math.random() < .1 ? 1 : 0}px rgba(255,255,255,${(.3 + Math.random() * .7).toFixed(2)})`);
  $('stars').style.boxShadow = sh.join(',');
  const saved = load();
  if (!saved) $('btn-continue').disabled = true;
  function enter() {
    $('title-screen').classList.add('hidden'); $('game').classList.remove('hidden');
    Sound.setDrone(true);
  }
  $('btn-new').onclick = async () => {
    Sound.ensure(); S = newState();
    await Cine.crawl([
      '銀河共和国は腐敗の淵にあった。元老院は私利私欲に溺れ、守護者たるジェダイ騎士団は慢心している。',
      'その影で、千年の眠りから目覚めたシスの暗黒卿が動き出した。表の顔は、ナブー選出の温厚な議員パルパティーン。',
      'その真の名は──ダース・シディアス。',
      '彼の大計はただ一つ。共和国を内側から奪い、ジェダイを根絶し、永遠に続く銀河帝国を築き上げることである……。']);
    initPeople(); enter(); UI.render(); await startTurn();
  };
  $('btn-continue').onclick = async () => {
    Sound.ensure(); S = load(); if (!S) return;
    enter(); UI.render(); UI.toast(`${yearStr(S.year)}、治世を再開する`);
  };
  $('btn-howto').onclick = () => {
    $('modal').innerHTML = `<div class="modal-box"><div class="m-main"><h2 class="serif">遊び方</h2><div class="m-body howto">
      <p>あなたはシスの暗黒卿<b>ダース・シディアス</b>。1年ずつ時が進むターン制ストラテジーです。史実をなぞる必要はありません──<b>あなたがパルパティーンとなって、この銀河を生きてください。</b></p>
      <p><b>■ 三幕の大計</b>　①最高議長になる（不信任／選挙／醜聞／暗殺）②銀河帝国を築く（オーダー66と演説／元老院の合法改編／軍事クーデター）③帝国を保つ（人事・国家方針・外交・軍事）。最後に後継者を定め、<b>老衰で天寿を全う</b>すれば勝利です。</p>
      <p><b>■ 勅命</b>　毎年3回（非常時大権・帝国樹立で4回）。金色の「大計画」は物語を進める重要な決断です。</p>
      <p><b>■ 二人の掟</b>　弟子は常にただ一人。ほかに暗黒面へ引き入れた者は「手駒（弟子の予備）」となり、弟子が斃れたときにだけ昇格できます。シスは自分で考えて動き、勅命を与えれば最優先で従います。</p>
      <p><b>■ 人事</b>　副議長（宰相）・密偵頭（保安局長）・軍司令官・兵器開発局長・グランド・モフ。人物ごとに<b>武勇・統率・政略・謀略・技術</b>の能力があり、適材適所が効きます。野心家に軍を任せるとクーデターの危険も。</p>
      <p><b>■ 外交</b>　通商連合・銀行グループ・ハット・クワット・ウーキー・モン・カラマリ。友好・同盟なら毎年恩恵、敵対すれば害。</p>
      <p><b>■ 自らの手で</b>　演説・誘惑・粛清・暗殺・着陸・砲撃などでは<b>操作ミニゲーム</b>が始まります（長押し・タップ・スワイプ）。腕前が結果を左右します。画面上の🎮で入/切できます。</p>
      <p><b>■ 行幸</b>　銀河図から惑星やデス・スターを訪れると、<b>皇帝到着の儀</b>が行われます。</p>
      <p><b>■ 敗北</b>　正体露見、失脚、戦争敗北、財政破綻、クーデター、裏切り、銀河内乱、帝国崩壊、戦死……各時代に破滅が潜みます。</p>
      <p class="dim">データはブラウザに自動保存されます。URLに <code>?fast</code> を付けるとムービーを省略できます。</p></div>
      <div class="m-choices"><button class="btn choice" id="howto-close">閉じる</button></div></div></div>`;
    $('modal').classList.remove('hidden');
    $('howto-close').onclick = () => $('modal').classList.add('hidden');
  };
  $('btn-end').onclick = () => { Sound.click(); endTurn(); };
})();
