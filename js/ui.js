'use strict';
/* ====== 画面描画 ====== */
const UI = (() => {
  let tab = 'throne', selPlanet = 'coruscant', draft = null;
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
      <div class="tb-item"><small>銀河標準暦</small><b>${yearStr(S.year)} ${S.month || 1}月</b><div class="mbar"><i id="clock-bar"></i></div></div>
      <div class="tb-item"><small>御年</small><b>${S.age}歳</b></div>
      <div class="tb-item"><small>称号</small><b class="serif">${titleNow()}</b></div>
      <div class="tb-item m-only"><small>クレジット</small><b>${S.res.credits}</b></div><div class="tb-item m-only"><small>支持</small><b>${S.res.support}</b></div>
      <div class="tb-item"><small>勅命${S.ap < S.apMax ? `（次まで${monthsToAp()}か月）` : ''}</small><div class="aps">${dots}</div></div>
      <div class="tb-sp"></div>
      <button class="btn sm" id="tb-mg" title="操作ミニゲームの入/切">🎮${MG.enabled() ? '' : '✕'}</button>
      <button class="btn sm" id="tb-sound">${Sound.muted ? '🔇' : '🔊'}</button>
      <button class="btn sm" id="tb-music" title="音楽の選曲">🎵</button>
      <button class="btn sm" id="tb-save">保存</button>
      <button class="btn sm" id="tb-title">タイトル</button>`;
    $('tb-mg').onclick = () => { MG.setEnabled(!MG.enabled()); toast(MG.enabled() ? '操作ミニゲーム：入（自らの手で勅命を下す）' : '操作ミニゲーム：切（結果はおまかせ）'); renderTop(); };
    $('tb-sound').onclick = () => { Sound.setMuted(!Sound.muted); if (!Sound.muted) Sound.setDrone(true, musicAuto); renderTop(); };
    $('tb-music').onclick = async () => {
      const ms = Sound.musicModes();
      const i = await modal({ portrait: 'secretary', speaker: '宮廷楽団', title: '選曲', body: `いま流れている曲：${Sound.trackName || 'なし'}<br>「自動」なら、共和国・陰謀・戦争・帝国・暗黒面・危機と、情勢に応じて曲が変わります。`,
        choices: [...ms.map(([k, n]) => ({ label: n + (Sound.musicMode === k ? '（選択中）' : '') })), { label: '閉じる' }] });
      if (i < ms.length) { Sound.setMusicMode(ms[i][0]); toast('♪ ' + (Sound.trackName || '音楽なし')); }
    };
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
  function fiscalLine() {
    if (!S.flags.chancellor) return '';
    const f = fiscalOutlook(), net = f.inc - f.exp;
    const tip = Object.entries(f.parts).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join('・');
    return `<div class="fisc ${net < 0 ? 'neg' : 'pos'}" title="歳出の内訳：${tip}">年の収支見込み ${net >= 0 ? '+' : ''}${net}（歳入 ${f.inc} / 歳出 ${f.exp}）</div>`;
  }
  function leftHTML() {
    const r = S.res;
    let h = `<h3 class="serif">帝国の情勢</h3>
      ${bar('クレジット', r.credits, 400, 'gold')}${fiscalLine()}${bar('支持', r.support)}${bar('恐怖', r.fear, 100, 'red')}
      ${bar(S.flags.exile ? '帝国の軍事力（手を離れた）' : '帝国の軍事力', r.military, Math.max(200, Math.ceil(r.military / 100) * 100))}${bar('諜報', r.intel)}${bar('暗黒面', r.darkside, 100, 'red')}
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
    if (fleetPower()) h += `<div class="kv"><span>艦隊戦力</span><b>${fleetPower()}</b></div>`;
    if (S.debt) h += `<div class="kv"><span>国債の残高</span><b class="warn">${S.debt}</b></div>`;
    if (S.captives || S.inqCorps) h += `<div class="kv"><span>ジェダイの捕虜／尋問官</span><b>${S.captives}名／${S.inqCorps}名</b></div>`;
    if (troopTotal()) h += `<div class="kv"><span>直属部隊（陛下）</span><b>${troopsOf('emperor')}</b></div>`;
    if (S.fo && (S.flags.exile || S.fo.fleet || S.fo.first)) {
      const F = S.fo, nr = S.rebels.active && !S.rebels.crushed ? S.rebels.strength : 0;
      h += `<h3 class="serif">${S.flags.exile ? '銀河の勢力' : 'シス・エターナルの備え'}</h3>`;
      if (S.flags.exile) h += bar(`帝国残存勢力（${F.rulerName}）${F.remnant <= 10 ? '・弱小勢力' : ''}`, F.remnant, 100, 'warn')
        + bar(`${S.flags.starkiller ? '新共和国（首都を失った）' : '新共和国'}`, nr, 100, 'green');
      h += bar(F.founded ? `ファースト・オーダー（${F.leader || '─'}）` : S.flags.exile ? 'ファースト・オーダー（未結成・未知領域の戦力）' : '未知領域に送った戦力', F.first, 100, 'red')
        + bar(F.revealed ? 'ファイナル・オーダー（出撃）' : 'ファイナル・オーダー艦隊（建造）', F.fleet, 100, 'red');
    }
    if (S.exegol.started) h += S.exegol.progress >= 100 ? `<div class="kv"><span>エグゼゴル</span><b>${S.flags.reborn ? `蘇生済（器の寿命 ${maxHealth()}）` : '不死の器 完成'}</b></div>` : bar('エグゼゴル：不死の器', S.exegol.progress, 100, 'red');
    if (rightHand()) h += `<div class="kv"><span>右腕</span><b>${dn(rightHand())}（${GOALS[S.rightHand.goal].name}）</b></div>`;
    h += `<h3 class="serif">国家予算の方針</h3><select id="budget">${Object.entries(BUDGETS).filter(([k, b]) => !b.avail || b.avail()).map(([k, b]) => `<option value="${k}" ${S.budget === k ? 'selected' : ''}>${b.name}（${b.desc}）</option>`).join('')}</select>
      <div class="hint">毎年クレジット25を使い、自動で執行されます。</div>`;
    if (S.flags.empire) h += `<h3 class="serif">国家方針</h3><div class="kv"><span>${S.doctrine ? DOCTRINES[S.doctrine].name : '未定'}</span></div><div class="hint">${S.doctrine ? DOCTRINES[S.doctrine].desc : ''}<br>変更は玉座の間の「国家方針の転換」から（勅命1）。</div>`;
    if (S.flags.chancellor && S.brokeYears) h += `<div class="hint warn">⚠ 予算を払えない年が${S.brokeYears}年続いている（3年で軍が反乱）</div>`;
    return h;
  }

  function renderTabs() {
    const T = [['throne', '玉座の間'], ...(isMobile() ? [['status', '情勢']] : []), ['map', '銀河図・行幸'], ['sith', 'シスの系譜'], ['guard', '近衛兵'], ['staff', '人事'], ['org', '組織'], ['fleet', '艦隊'], ['diplo', '外交'], ['plan', '大計画'], ...(isMobile() ? [['log', '報告']] : []), ['chronicle', '年代記']];
    $('tabs').innerHTML = T.map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-k="${k}">${n}</button>`).join('');
    $('tabs').querySelectorAll('.tab').forEach(b => b.onclick = () => { tab = b.dataset.k; Sound.click(); render(); });
  }

  function advice() {
    const f = S.flags;
    if (!f.chancellor) {
      const r = [];
      r.push(S.res.support >= 55 ? '支持55に達しました。<b>「不信任決議を誘導」</b>が可能です' : `支持55で<b>不信任決議</b>（現在 ${S.res.support}）`);
      r.push(`支持68とクレジット120で<b>正攻法の選挙戦</b>`);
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
    if (S.flags.empire && !S.depts.length) return '帝国にはまだ部署がございません。「<b>組織</b>」タブで艦隊・保安局・宣伝局などを設け、長官をお選びくださいませ。';
    if (S.depts.some(d => !d.chief)) return `長官不在の部署（${S.depts.filter(d => !d.chief).map(d => d.name).join('、')}）がございます。力が大きく落ちております。「組織」タブで改編を。`;
    if (S.flags.empire && !S.flags.abdicated && S.age >= 80 && S.heir) return 'お歳を召されました。後継者に<b>譲位</b>し、大帝として背後から帝国を動かすこともできます。';
    if (!rightHand() && S.turn >= 4 && S.turn % 5 === 4) return '日々の差配がお忙しければ、玉座の間で<b>右腕</b>をお選びになり、目的だけをお伝えくださいませ。あとはその者が取り計らいます。';
    if (S.flags.empire && !S.exegol.started && S.age >= 70) return '御身もお歳を召されました。<b>エグゼゴル計画</b>で不死の器をご用意なさっては。史実の陛下も、死の先に備えておられました。';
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
      <span class="act-c">${a.cost ? `クレジット ${a.cost} ・ ` : ''}勅命 1${st ? `<em>${st}</em>` : ''}</span></button>`;
  }

  function viewThrone() {
    const grand = ACTIONS.filter(a => a.grand && actionVisible(a));
    const normal = ACTIONS.filter(a => !a.grand && actionVisible(a));
    const apps = inService().filter(a => a.role !== 'official' || a.post);
    return `${throneScene()}<div class="secretary">${Art.portrait('secretary')}<div><div class="sec-name">侍従官スライ・ムーアの進言</div><div class="sec-text">${advice()}</div></div></div>
      ${rightHandPanel()}
      ${grand.length ? `<h3 class="serif">大計画の勅命</h3><div class="actions">${grand.map(actionCard).join('')}</div>` : ''}
      <h3 class="serif">勅命</h3><div class="actions">${normal.map(actionCard).join('')}
        <button class="act" data-go="map"><span class="act-i">🚀</span><span class="act-n">行幸</span><span class="act-d">シャトルで各地を訪れ、威光を示す。到着の儀あり。</span><span class="act-c">勅命 1 ・ 銀河図から行き先を選ぶ</span></button></div>
      <h3 class="serif">側近たちの動静</h3>
      <div class="mini-apps">${apps.length ? apps.map(a => `<div class="mini-app">${Art.portrait(a.portrait)}<div><b>${dn(a)}</b><small>${roleName(a)}</small><small class="dim">${a.role === 'official' ? statLine(a, POSTS[a.post].stat) : (a.directive === 'auto' ? '自律行動' : '勅命：' + MISSIONS[a.directive].name) + '／前年：' + a.lastAction}</small></div></div>`).join('') : '<div class="dim">現在、仕える者はおりません。</div>'}</div>`;
  }

  function rightHandPanel() {
    const cands = S.people.filter(p => p.status === 'active' && p.role && !isNewEmp(p) && (p.role !== 'official' || holdsOffice(p)));
    const rh = rightHand(), g = S.rightHand.goal;
    return `<div class="rhand"><div class="rh-h serif">右腕への委任</div>
      <div class="rh-row"><label>右腕：<select id="rh-who"><option value="">（置かない──すべて自ら差配する）</option>${cands.map(p => `<option value="${p.id}" ${S.rightHand.id === p.id ? 'selected' : ''}>${dn(p)}（${rankName(p)}・${roleName(p)}）</option>`).join('')}</select></label>
      <label>目的：<select id="rh-goal">${Object.entries(GOALS).map(([k, v]) => `<option value="${k}" ${g === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label></div>
      <div class="sm dim">${rh ? `${dn(rh)}が毎年、「${GOALS[g].name}」（${GOALS[g].desc}）に向けて自ら施策を行い（${STAT_NAMES[GOALS[g].stat]} ${rhSkill(rh, g)}${rhSkill(rh, g) >= 75 ? '・年2回' : '・年1回'}）、勅命を受けていないシスへの指図、空席の人事、近衛兵の編成、予算も任されます。陛下の勅命は使いません。` : '右腕を置けば、大まかな目的を伝えるだけで日々の差配を任せられます。'}</div></div>`;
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
    if (isNewEmp(a)) return '新皇帝';
    if (a.role === 'official') return a.post ? POSTS[a.post].name() : deptRoleOf(a) || '無役の臣下';
    return '';
  }
  function statLine(a, hi) { return Object.keys(STAT_NAMES).filter(k => a.kind === 'force' || k !== 'force').map(k => `${k === hi ? '<b>' : ''}${STAT_NAMES[k]}${a.s[k]}${k === hi ? '</b>' : ''}`).join(' '); }
  function stats(a) {
    return `<div class="stats5">${Object.keys(STAT_NAMES).filter(k => a.kind === 'force' || k !== 'force').map(k => `<span><small>${STAT_NAMES[k]}</small><b>${a.s[k]}</b></span>`).join('')}</div>`;
  }
  function rankBox(a) {
    if (!a.role || a.status === 'dead') return '';
    if (isNewEmp(a)) return `<div class="rankbox"><span class="rk serif">銀河皇帝</span><span class="sm dim">大帝より帝位を譲られた</span><span></span><div class="sm dim">ロイヤル・ガード 10人まで・直属部隊 ${troopsOf(a.id)}/${troopCap(a.id)}</div></div>`;
    const nm = nextMerit(a), es = escortInfo(a), full = a.rank < RANKS.AUTO_MAX && rankFull(a.rank + 1);
    const pct = nm ? Math.min(100, Math.round(a.merit / nm * 100)) : 100;
    return `<div class="rankbox"><span class="rk serif">${rankName(a)}</span><span class="sm dim">功績 ${a.merit}${nm ? ` / 次の昇進 ${nm}` : a.rank >= RANKS.TOP ? '（最高位）' : '（ここから先は陛下の任命のみ）'}</span>
      <span class="rkbtns"><button class="btn sm" data-rank="${a.id}:1" ${a.rank >= RANKS.TOP ? 'disabled' : ''} title="昇進させる">▲</button><button class="btn sm" data-rank="${a.id}:-1" ${a.rank <= 1 ? 'disabled' : ''} title="降格させる">▼</button></span>
      <div class="bar thin"><i style="width:${pct}%"></i></div>
      <div class="sm dim">${guardCapFor(a) ? `ロイヤル・ガード ${guardCapFor(a)}人まで` : es ? `護衛：${es.name}${es.n}名` : '護衛なし'}${full ? `・<span class="warn">上の位（${rankNameOf(a.rank + 1)}）は定員いっぱい</span>` : ''}${deptRoleOf(a) ? `・${deptRoleOf(a)}` : ''}${troopCap(a.id) ? `・直属部隊 ${troopsOf(a.id)}/${troopCap(a.id)}` : ''}${inShadow(a) ? '・帝国樹立まで影で働く' : ''}</div></div>`;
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
      ${rankBox(a)}${stats(a)}${bar('忠誠', a.loyalty, 100, 'green')}${bar('野心', a.ambition, 100, 'red')}${inner || ''}</div>`;
  }
  function loyaltyBtns(a) {
    return `<button class="btn sm" data-reward="${a.id}" ${S.res.credits < 20 ? 'disabled' : ''}>褒賞を与える<small>クレジット20・忠誠+10</small></button>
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
      シスは毎年<b>自分で考えて動きます</b>。勅命を与えればそれを最優先します（無料・いつでも変更可）。<br>
      ${S.flags.empire ? 'いまシスは帝国の階級を帯びて<b>表で</b>働いています。' : '帝国樹立までシスは<b>影で</b>働きます（役職・護衛・直属部隊は持てず、表立った工作は疑念を招きます）。'}　ジェダイ狩りでは捕虜を得ることがあり、尋問すれば尋問官として帝国に仕えます（捕虜 ${S.captives}名・尋問官 ${S.inqCorps}名）。</div>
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
        ${h ? `<div class="post-who">${Art.portrait(h.portrait)}<div><b>${dn(h)}</b>${S.heir === h.id ? ' <span class="tag">後継者</span>' : ''}<div class="sm">${statLine(h, P_.stat)}</div><div class="sm dim">忠誠 ${h.loyalty} / 野心 ${h.ambition}</div></div></div>${rankBox(h)}` : '<div class="warn sm">空席</div>'}
        <div class="app-btns"><button class="btn sm" data-appoint="${k}">${h ? '交代させる' : '任命する'}</button>${h ? `<button class="btn sm" data-dismiss="${h.id}">罷免する<small>忠誠-10</small></button>${loyaltyBtns(h)}${heirBtn(h)}` : ''}</div></div>`;
    }).join('');
    const pool = S.people.filter(p => p.kind === 'official' && !p.post && (p.status === 'candidate' || (p.status === 'active' && p.role === 'official')));
    return `<div class="hint top">要職に誰を据えるかで、銀河の運命が変わります。任命・交代は<b>勅命を使わず</b>いつでも行えます。<br>
      ただし野心ある者に権力を与えれば、謀反や<b>クーデター</b>の危険も。特に軍の長は統率が高いほど頼もしく、そして恐ろしい。<br>
      宰相・軍最高司令官は<b>後継者</b>（フォースなき「人の帝国」）にも指名できます。<br>
      全員が<b>階級</b>を持ち、働きで功績を積むと自動で昇進します（${RANKS.empire[RANKS.TOP]}だけは陛下の任命のみ）。▲▼で陛下自ら昇進・降格させられます。帝国樹立後はシスも役職に就けます。</div>
      <div class="posts">${rows}</div>
      <h3 class="serif">登用を待つ人材・無役の臣下</h3>
      <div class="hint">「登用する」で臣下に迎えると、役職・部署・右腕に起用できます（役職の「任命する」から直接任命することもできます）。人が足りなければ「人材を探す」で新たな者を見いだせます。</div>
      <div class="app-btns"><button class="btn" data-recruit>人材を探す（クレジット15）</button></div>
      <div class="apps">${pool.length ? pool.map(p => personCard(p, p.status === 'candidate' ? `<div class="app-btns"><button class="btn sm grandb" data-hire="${p.id}">登用する</button></div>` : '')).join('') : '<p class="dim">今はいない。時代が進めば新たな人材が頭角を現す。</p>'}</div>`;
  }
  function viewGuard() {
    guardCleanup();
    const gt = guardTitle(), eg = guardsOf('emperor').sort((a, b) => b.skill - a.skill);
    const owners = guardable();
    const sel = g => `<select data-gassign="${g.id}"><option value="emperor" ${g.assign === 'emperor' ? 'selected' : ''}>陛下</option>
      ${owners.map(p => `<option value="${p.id}" ${g.assign === p.id ? 'selected' : ''}>${dn(p)}（${roleName(p)}）</option>`).join('')}
      <option value="" ${!g.assign ? 'selected' : ''}>予備</option><option value="dismiss">除隊させる</option></select>`;
    const row = g => `<div class="grow"><span class="gname">${g.name}</span><span class="gstat">武勇 <b>${g.skill}</b></span><span class="gstat">忠誠 <b>${g.loyalty}</b></span><span class="gstat dim">勤続${S.year - g.since}年</span>${sel(g)}</div>`;
    const reserve = S.guards.filter(g => g.alive && !g.assign).sort((a, b) => b.skill - a.skill);
    const ownerCards = owners.map(p => { const gs = guardsOf(p.id); return `<div class="gcard"><div class="gcard-h">${Art.portrait(p.portrait)}<div><b>${dn(p)}</b><div class="sm dim">${roleName(p)}${S.heir === p.id ? '・後継者' : ''}</div><div class="sm">${rankName(p)}・護衛 ${gs.length}/${guardCapFor(p)}人　守りの力 ${guardPower(p.id)}</div></div></div>${gs.map(row).join('') || '<div class="dim sm">護衛なし（刺客や決闘で命を落としやすい）</div>'}</div>`; }).join('');
    const shadow = S.people.filter(p => p.role && inShadow(p) && p.status !== 'dead');
    return `<div class="hint top">${gt}は陛下の身辺を守り、謀反人や刺客を阻みます。余った者は<b>弟子・手駒・重臣の護衛</b>につけられ、刺客や決闘で主の身代わりとなって命を救います。主の謀反を阻むこともあります。<br>
      陛下の${gt}の定員は時代とともに増えます（議員2・議長4・非常時大権6・皇帝10）。${gt}をつけられるのは陛下・新皇帝（10人）、${rankNameOf(6)}（6人）、${rankNameOf(5)}（4人）だけ。${rankNameOf(4)}には精鋭トルーパー3名、${rankNameOf(3)}にはトルーパー2名が自動で護衛につきます（部署の「兵の質向上」「要人警護」で強くなる）。俸給は1人あたり毎年クレジット2。</div>
      <div class="app-btns"><button class="btn grandb" data-go-trial ${actionState(ACTIONS.find(a => a.id === 'guardtrial')) ? 'disabled' : ''}>🛡 ${gt}の選抜（勅命1・クレジット30）</button>
        <button class="btn" data-autoguard>自動編成<small>強い者を陛下に、残りを重要人物へ</small></button></div>
      <h3 class="serif">陛下の${gt}（${eg.length}/${empCap()}人・守りの力 ${guardPower('emperor')}）</h3>
      <div class="gcard emp">${eg.map(row).join('') || '<div class="warn sm">陛下を守る者がいない！</div>'}</div>
      <h3 class="serif">重要人物の護衛</h3><div class="gcards">${ownerCards || '<p class="dim">${gt}をつけられる人物がいない（${rankNameOf(5)}以上）。</p>'}</div>
      ${(() => { const es = S.people.filter(p => p.role && p.status === 'active' && escortInfo(p)); return es.length ? `<h3 class="serif">トルーパーの護衛（自動）</h3><div class="gcard">${es.map(p => { const e = escortInfo(p); return `<div class="grow"><span class="gname">${dn(p)}</span><span class="gstat">${rankName(p)}・${e.name}×${e.n}（武勇 ${e.skill}）</span></div>`; }).join('')}</div>` : ''; })()}${shadow.length ? `<div class="hint">影で働くシス（${shadow.map(dn).join('、')}）には帝国樹立まで護衛をつけられない。</div>` : ''}
      <h3 class="serif">予備（${reserve.length}人）</h3><div class="gcard">${reserve.map(row).join('') || '<div class="dim sm">予備の者はいない。</div>'}</div>
      ${troopCap('emperor') ? `<h3 class="serif">直属部隊</h3><div class="hint">陛下と、${RANKS.empire[RANKS.TOP]}の位にある者だけが直属部隊を持てます。クーデターや謀反に備え、預けた者の任務（反乱軍掃討・前線・制圧・ジェダイ狩り）を強めます。兵8につき毎年クレジット1。</div>
      <div class="gcard emp"><div class="grow"><span class="gname">陛下の直属部隊</span><span class="gstat">兵力 <b>${troopsOf('emperor')}</b> / ${troopCap('emperor')}</span></div>
        ${troopHolders().map(p => `<div class="grow"><span class="gname">${dn(p)}</span><span class="gstat">兵力 <b>${troopsOf(p.id)}</b> / ${troopCap(p.id)}</span><span class="app-btns" style="margin-left:auto"><button class="btn sm" data-troop="${p.id}:10">10を預ける</button><button class="btn sm" data-troop="${p.id}:-10">10を戻す</button></span></div>`).join('') || `<div class="dim sm">${RANKS.empire[RANKS.TOP]}の位にある者がいない。</div>`}</div>` : ''}`;
  }
  /* ---- 組織：陛下が部署を設計する ---- */
  function newDraft(pre, d) {
    if (d) return { editId: d.id, name: d.name, chief: d.chief || '', deputies: [d.deputies[0] || '', d.deputies[1] || ''], v: d.v, purposes: d.purposes.slice() };
    return { editId: null, name: pre ? pre.name : '', chief: '', deputies: ['', ''], v: 20, purposes: pre ? pre.purposes.slice() : [] };
  }
  function node(p, sub, cls = '') { return `<div class="onode ${cls}">${p ? Art.portrait(p.portrait) : '<div class="onode-empty">?</div>'}<div><b>${p ? dn(p) : '空席'}</b><small>${sub}</small></div></div>`; }
  function designer() {
    const D = draft, req = deptReq(D.v), ed = D.editId ? S.depts.find(d => d.id === D.editId) : null;
    const chiefs = deptEligible(req, D.editId), deps = deptEligible(DEPUTY_REQ, D.editId);
    const opt = (list, cur) => list.map(p => `<option value="${p.id}" ${cur === p.id ? 'selected' : ''}>${dn(p)}（${rankName(p)}）</option>`).join('');
    const cats = {}; Object.entries(DEPT_PURPOSES).forEach(([k, v]) => (cats[v.cat] = cats[v.cat] || []).push([k, v]));
    const ch = D.chief && P(D.chief);
    const preview = ch && D.purposes.length ? deptPower({ chief: D.chief, deputies: D.deputies.filter(Boolean), v: D.v, purposes: D.purposes }, 'command') : 0;
    const free = !ed && S.org.free > 0, cost = free ? 0 : ed ? Math.max(0, (deptUpkeep(D.v) - deptUpkeep(ed.v)) * 2) : deptUpkeep(D.v) * 2;
    return `<div class="designer"><h3 class="serif">${ed ? `部署の改編：${ed.name}` : '新しい部署の創設'}</h3>
      ${ed ? '' : `<div class="presets">${DEPT_PRESETS.map((p, i) => `<button class="btn sm" data-preset="${i}">${p.name}</button>`).join('')}</div>`}
      <label class="dl">名称<input id="d-name" maxlength="20" value="${D.name.replace(/"/g, '&quot;')}" placeholder="例：帝国宇宙軍"></label>
      <div class="dl">人員の規模 <b id="d-heads">${fmtHeads(deptHeads(D.v))}</b>
        <input type="range" id="d-v" min="0" max="50" step="1" value="${D.v}">
        <div class="scale"><span>1万</span><span>10万</span><span>100万</span><span>1000万</span><span>1億</span><span>10億</span></div>
        <div class="sm dim" id="d-cost">維持費 毎年 ${deptUpkeep(D.v)}　／　長官に必要な階級：<b>${rankNameOf(req)}以上</b>（人員が多いほど部署はよく機能する）</div></div>
      <div class="ochart mini">
        <label class="dl">長官（部署の最高司令官）<select id="d-chief"><option value="">── 任命する ──</option>${opt(chiefs, D.chief)}</select></label>
        <div class="row2">${[0, 1].map(i => `<label class="dl">補佐${i + 1}（${rankNameOf(DEPUTY_REQ)}以上・任意）<select data-dep="${i}"><option value="">── なし ──</option>${opt(deps.filter(p => p.id !== D.chief), D.deputies[i])}</select></label>`).join('')}</div>
        ${chiefs.length ? '' : `<div class="warn sm">${rankNameOf(req)}以上で手の空いている者がいない。規模を下げるか、人物を昇進させるか、将校を登用してください。</div>`}
      </div>
      <div class="dl">目的（複数選択・4つまで。多いほど力は分散する）</div>
      <div class="purposes">${Object.entries(cats).map(([c, list]) => `<div class="pcat"><div class="pcat-h">${c}</div>${list.map(([k, v]) => `<label class="pchk ${D.purposes.includes(k) ? 'on' : ''}"><input type="checkbox" data-pur="${k}" ${D.purposes.includes(k) ? 'checked' : ''}><span>${v.name}<small>${v.desc}・${STAT_NAMES[v.st]}</small></span></label>`).join('')}</div>`).join('')}</div>
      <div class="dfoot"><span class="sm">${ch ? `部署の力（目的1つあたり・統率基準）：<b>${preview}</b>` : '長官を任命すると部署の力がわかります'}　${free ? `<b class="gold">創設無料（残り${S.org.free}）</b>` : ed ? `追加費用 クレジット${cost}` : `創設：勅命1・クレジット${cost}`}</span>
        <span class="app-btns"><button class="btn" data-dcancel>やめる</button><button class="btn grandb" data-dsave>${ed ? '改編する' : '創設する'}</button></span></div>
    </div>`;
  }
  function viewOrg() {
    if (!S.flags.empire) return `<div class="hint">帝国が樹立されたとき、陛下ご自身が帝国の<b>組織（部署）</b>を設計します。名称・長官と補佐・動かす人員（1万〜10億人）・目的（軍事・政治・諜報・技術・シス・統治）を選び、帝国を形づくってください。</div>
      <h3 class="serif">現在の重臣</h3><div class="ochart">${Object.keys(POSTS).filter(k => POSTS[k].avail()).map(k => node(holder(k), POSTS[k].name())).join('')}</div>`;
    deptCleanup();
    const e = newEmperor(), sup = S.org.supreme && P(S.org.supreme), tops = S.people.filter(p => p.role && p.status === 'active' && p.rank >= RANKS.TOP && !isNewEmp(p));
    const total = S.depts.reduce((t, d) => t + deptHeads(d.v), 0), upk = S.depts.reduce((t, d) => t + deptUpkeep(d.v), 0);
    return `<div class="hint">帝国の組織図です。部署はいくつでも（${DEPT_MAX}まで）設けられ、それぞれ長官・補佐・人員・目的を陛下が決めます。部署は毎年自動で働き、長官と補佐は功績を積みます。<br>
      人員 合計 <b>${fmtHeads(total)}</b>・維持費 毎年 <b>${upk}</b>　艦隊戦力 <b>${fleetPower()}</b>・兵の練度 <b>${S.quality}</b></div>
      <div class="ochart top">${S.flags.abdicated && e ? `<div class="onode emp">${Art.portrait('emperor')}<div><b>パルパティーン</b><small>大帝（上皇）── 陛下</small></div></div>${node(e, '銀河皇帝（新皇帝）', 'emp')}` : `<div class="onode emp">${Art.portrait('emperor')}<div><b>パルパティーン</b><small>銀河皇帝 ── 陛下</small></div></div>`}</div>
      <div class="oline"></div>
      <div class="ochart">${Object.keys(POSTS).filter(k => POSTS[k].avail()).map(k => node(holder(k), POSTS[k].name())).join('')}</div>
      <div class="oline"></div>
      <div class="supreme"><label>全軍の総司令官（${rankNameOf(RANKS.TOP)}から）：<select id="o-sup"><option value="">── 置かない ──</option>${tops.map(p => `<option value="${p.id}" ${sup && sup.id === p.id ? 'selected' : ''}>${dn(p)}</option>`).join('')}</select></label>
        <span class="sm dim">${sup ? `全部署の力 +${Math.round(sup.s.command / 4)}%` : tops.length ? '任命すると全部署の力が上がる' : `${rankNameOf(RANKS.TOP)}の者がいない（人物カードの▲で陛下が任じる）`}</span></div>
      <div class="depts">${S.depts.map(d => { const ch = d.chief && P(d.chief); return `<div class="dept ${d.halted ? 'halt' : ''}">
        <div class="dept-h serif">${d.name}<small>${fmtHeads(deptHeads(d.v))}・維持費${deptUpkeep(d.v)}${d.halted ? '・<span class="warn">機能停止</span>' : ''}</small></div>
        ${node(ch, ch ? `長官・${rankName(ch)}` : '長官 空席（力が落ちる）')}
        ${d.deputies.map(id => node(P(id), `補佐・${rankName(P(id))}`, 'small')).join('')}
        <div class="tags">${d.purposes.map(k => `<span class="tag">${DEPT_PURPOSES[k].name} ${deptPower(d, DEPT_PURPOSES[k].st)}</span>`).join('')}</div>
        ${d.last ? `<div class="sm dim">昨年：${d.last}</div>` : ''}
        <div class="app-btns"><button class="btn sm" data-dedit="${d.id}">改編</button><button class="btn sm" data-ddel="${d.id}">解体</button></div></div>`; }).join('') || '<div class="dim">まだ部署がない。</div>'}</div>
      ${draft ? designer() : `<div class="app-btns"><button class="btn grandb" data-dnew ${S.depts.length >= DEPT_MAX ? 'disabled' : ''}>＋ 新しい部署を創設する${S.org.free > 0 ? `（無料・残り${S.org.free}）` : '（勅命1）'}</button><button class="btn" data-recruit>将校を登用する（クレジット15）</button></div>`}
      <h3 class="serif">階級の定員</h3>
      <div class="gcard">${[6, 5, 4, 3, 2, 1].map(r => `<div class="grow"><span class="gname">${rankNameOf(r)}</span><span class="gstat">${rankCount(r)}人${RANKS.limit[r] != null ? ` / 定員 ${RANKS.limit[r]}` : r === 6 ? '（陛下が任じる限り上限なし）' : r <= 3 ? '（名もなき将校は数えきれない）' : ''}</span></div>`).join('')}</div>`;
  }
  function bindOrg(view, on) {
    const rr = () => { save(); render(); };
    on('[data-dnew]', () => { draft = newDraft(); rr(); });
    on('[data-preset]', b => { const p = DEPT_PRESETS[+b.dataset.preset]; draft.name = p.name; draft.purposes = p.purposes.slice(); rr(); });
    on('[data-dedit]', b => { draft = newDraft(null, S.depts.find(d => d.id === b.dataset.dedit)); rr(); });
    on('[data-ddel]', async b => { const d = S.depts.find(x => x.id === b.dataset.ddel); const i = await modal({ portrait: 'secretary', speaker: '侍従官スライ・ムーア', title: '部署の解体', body: `${d.name}を解体しますか？ 人員は解散し、長官と補佐は手が空きます。`, choices: [{ label: '解体する' }, { label: 'やめておく' }] }); if (i === 0) { dissolveDept(d.id); if (draft && draft.editId === d.id) draft = null; rr(); } });
    on('[data-dcancel]', () => { draft = null; rr(); });
    on('[data-dsave]', () => { const err = saveDept(draft); if (err) { toast(err); Sound.thud && Sound.thud(); return; } toast(draft.editId ? '部署を改編した' : `${draft.name}を創設した`); Sound.stomp(); draft = null; rr(); });
    on('[data-recruit]', () => { const p = recruitOfficer(); if (typeof p === 'string') return toast(p); toast(`帝国アカデミーから${p.name}（${rankName(p)}）を登用した`); rr(); });
    const nm = view.querySelector('#d-name'); if (nm) nm.oninput = () => { draft.name = nm.value; };
    const sv = view.querySelector('#d-v'); if (sv) { sv.oninput = () => { draft.v = +sv.value; view.querySelector('#d-heads').textContent = fmtHeads(deptHeads(draft.v)); view.querySelector('#d-cost').innerHTML = `維持費 毎年 ${deptUpkeep(draft.v)}　／　長官に必要な階級：<b>${rankNameOf(deptReq(draft.v))}以上</b>`; }; sv.onchange = () => { draft.v = +sv.value; if (draft.chief && P(draft.chief).rank < deptReq(draft.v)) draft.chief = ''; rr(); }; }
    const ch = view.querySelector('#d-chief'); if (ch) ch.onchange = () => { draft.chief = ch.value; draft.deputies = draft.deputies.map(x => x === ch.value ? '' : x); rr(); };
    view.querySelectorAll('[data-dep]').forEach(sl => sl.onchange = () => { draft.deputies[+sl.dataset.dep] = sl.value; rr(); });
    view.querySelectorAll('[data-pur]').forEach(cb => cb.onchange = () => { const k = cb.dataset.pur; if (cb.checked) { if (draft.purposes.length >= 4) { toast('目的は4つまで'); cb.checked = false; return; } draft.purposes.push(k); } else draft.purposes = draft.purposes.filter(x => x !== k); rr(); });
    const os = view.querySelector('#o-sup'); if (os) os.onchange = () => { S.org.supreme = os.value || null; rr(); };
  }
  /* ---- 艦隊 ---- */
  const orderN = {};
  function viewFleet() {
    shipSeed();
    const st = d => `<span class="sst">火力 <b>${d.atk}</b></span><span class="sst">装甲 <b>${d.def}</b></span><span class="sst">速度 <b>${d.spd}</b></span><span class="sst">総合 <b>${rateShip(d)}</b></span>`;
    const cats = Object.entries(SHIP_CATS).map(([c, C]) => {
      const all = designsOf(c).sort((a, b) => rateShip(b) - rateShip(a)), best = all[0];
      const q = S.ships.queue.filter(x => design(x.id) && design(x.id).cat === c);
      const ds = all.filter(d => d === best || d.count > 0 || q.some(x => x.id === d.id)), old = all.filter(d => !ds.includes(d));
      return `<h3 class="serif">${C.name}<small class="dim">　保有 ${ds.reduce((t, d) => t + d.count, 0)}${C.unit}${q.length ? `・建造中 ${q.reduce((t, x) => t + x.n, 0)}` : ''}</small></h3>
        ${ds.length ? ds.map(d => { const n = orderN[d.id] || 1; return `<div class="ship ${d === best ? 'best' : ''}">
          <div class="ship-h"><input class="ship-name" data-sname="${d.id}" value="${d.name.replace(/"/g, '&quot;')}" maxlength="40"><button class="btn sm" data-rename="${d.id}">改名</button>${d === best ? '<span class="tag newest">★最新鋭</span>' : ''}</div>
          <div class="ship-s">${st(d)}<span class="sst">単価 <b>${shipCost(d, 1)}</b></span><span class="sst">建造 <b>${d.months}</b>か月</span><span class="sst">保有 <b>${d.count}</b>${C.unit}</span></div>
          <div class="ship-o"><input type="range" min="1" max="${C.maxOrder}" value="${n}" data-on="${d.id}"><span class="sm">×<b id="on-${d.id}">${n}</b>${C.unit}＝<b id="oc-${d.id}">${shipCost(d, n)}</b>クレジット</span><button class="btn sm ordb" data-order="${d.id}">発注</button></div>
        </div>`; }).join('') : `<div class="dim sm">${c === 'ssd' ? '設計がまだない。部署の目的「スーパー・スター・デストロイヤーの設計」で開発できる（帝国樹立後）。' : 'まだ配備されていない。'}</div>`}
        ${old.length ? `<details class="sm dim"><summary>旧設計 ${old.length}件（保有なし）</summary>${old.map(d => `<div>${d.name}　総合${rateShip(d)}　<button class="btn sm" data-order1="${d.id}">1${C.unit}発注</button></div>`).join('')}</details>` : ''}
        ${q.map(x => `<div class="sm dim">🛠 ${design(x.id).name} ×${x.n} ── 就役まであと${x.left}か月</div>`).join('')}`;
    }).join('');
    const owners = shuttleOwners(), shuttles = designsOf('shuttle');
    return `<div class="hint">艦隊戦力 <b>${fleetPower()}</b>（反乱軍の伸びを抑え、総攻撃・戦争を有利に）。建造費の割引 ${S.shipDiscount || 0}%（部署の目的「軍需産業との契約」）。維持費は毎年 単価×5%。<br>
      新型は、部署の目的「〜の設計」（技術）で試作され、<b>既存の最高を上回ったときだけ</b>報告されます。発注数と名称は陛下が決めます。</div>
      ${cats}
      <h3 class="serif">専用シャトル</h3><div class="hint">陛下・新皇帝・${rankNameOf(5)}以上の者に専用シャトルを割り当てると、移動中の襲撃に強くなります（装甲と速度が守りの力に加わる）。</div>
      <div class="gcard">${owners.map(o => `<div class="grow"><span class="gname">${ownerName(o)}</span><select data-shut="${o}"><option value="">── なし ──</option>${shuttles.map(d => `<option value="${d.id}" ${S.ships.shuttle[o] === d.id ? 'selected' : ''}>${d.name}（装甲${d.def}・速度${d.spd}／保有${d.count}）</option>`).join('')}</select><span class="gstat">守り +${shuttleBonus(o)}</span></div>`).join('')}</div>`;
  }
  function bindFleet(view, on) {
    on('[data-rename]', b => { const d = design(b.dataset.rename), i = view.querySelector(`[data-sname="${d.id}"]`); const v = i.value.trim().slice(0, 40); if (!v) return; log(`【命名】${d.name} を「${v}」と改名`); d.name = v; toast(`「${v}」と名付けた`); save(); render(); });
    view.querySelectorAll('[data-on]').forEach(r => r.oninput = () => { const d = design(r.dataset.on), n = +r.value; orderN[d.id] = n; view.querySelector('#on-' + d.id).textContent = n; view.querySelector('#oc-' + d.id).textContent = shipCost(d, n); });
    on('[data-order]', b => { const id = b.dataset.order, err = orderShips(id, orderN[id] || 1); if (err) return toast(err); Sound.stomp(); toast(`${design(id).name} ×${orderN[id] || 1} を発注した`); save(); render(); });
    on('[data-order1]', b => { const err = orderShips(b.dataset.order1, 1); if (err) return toast(err); toast('発注した'); save(); render(); });
    view.querySelectorAll('[data-shut]').forEach(sl => sl.onchange = () => { const err = assignShuttle(sl.dataset.shut, sl.value); if (err) toast(err); save(); render(); });
  }
  function viewDiplo() {
    const cards = S.factions.map(f => {
      const d = fdef(f.id);
      const status = f.treaty ? '<span class="tag">同盟</span>' : f.rel >= 70 ? '<span class="tag green">友好</span>' : f.rel <= 20 ? '<span class="tag red">敵対</span>' : '';
      return `<div class="app-card fac"><h3 class="serif">${d.name} ${status}</h3><p class="dim">${d.note}（拠点：${planetName(d.planet)}${planet(d.planet) && planet(d.planet).destroyed ? '・消滅' : ''}）</p>
        ${bar('関係', f.rel, 100, f.rel <= 20 ? 'warn' : f.rel >= 70 ? 'green' : '')}
        <div class="sm">友好・同盟時：<b>${d.ally}</b></div><div class="sm dim">敵対時：${d.hostile}</div>
        <div class="app-btns">
          <button class="btn sm" data-dip="${f.id}:envoy" ${S.ap < 1 || S.res.credits < 20 ? 'disabled' : ''}>使節を送る<small>勅命1・クレジット20・関係+</small></button>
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
      ${stage('第一幕：最高議長への道', f.chancellor, routes[f.chancellorRoute], ['<b>不信任決議</b>：支持55。危機（ナブー封鎖）に乗じる', '<b>正攻法の選挙戦</b>：支持68・クレジット120。疑念が減る', '<b>議長の醜聞を暴く</b>：諜報45・支持40。謀略次第で成否が分かれ、失敗すると疑念+25', '<b>議長の暗殺</b>：弟子と支持35。成功しても疑念+28、失敗なら弟子が負傷し疑念+40'])}
      ${stage('第二幕：銀河帝国への道', f.empire, eroutes[f.empireRoute], ['<b>史実の道</b>：クローン軍→開戦→非常時大権→オーダー66→帝国演説', '<b>合法の道</b>：非常時大権を得て支持88で元老院が帝政を承認。ジェダイが残り、後で粛清が必要', '<b>覇道</b>：クローン軍を得て、軍事力110と忠実な軍司令官（統率70・忠誠60）でクーデター。戦争不要だが支持-30、反乱同盟が即座に蜂起'])}
      ${stage('第三幕：帝国の存続と安定', g[1].ok && g[2].ok, null, ['<b>人事</b>：宰相・保安局長・軍最高司令官・兵器開発局長・グランド・モフを任命', '<b>国家方針</b>：恐怖支配／懐柔／軍拡／諸星系協調', '<b>外交</b>：諸勢力と条約を結び、クレジットや軍事力の援助を得る', '<b>軍事</b>：デス・スター、反乱軍基地への総攻撃、エンドアの罠'])}
      ${stage('終幕：継承', heirOk(S.heir ? P(S.heir) : null), S.heir ? dn(P(S.heir)) : null, ['シスの弟子に継がせる「シスの帝国」', '宰相か軍最高司令官に継がせる「人の帝国」'])}
      <h3 class="serif">史実のパルパティーンとの比較</h3>
      <div class="hint">正史で皇帝が成したこと。同じ道を歩むも、別の道を選ぶも陛下の自由です。</div>
      <ul class="plan canon">${CANON.map(c => { let ok = false, alt = false; try { ok = !!c.ok(); alt = !ok && c.alt && !!c.alt(); } catch (e) { } return `<li class="${ok ? 'done' : ''}"><span class="cy">${yearStr(c.y)}</span>${ok ? '✔' : alt ? '✦' : '□'} ${c.t}${alt ? '<small class="dim">（別の道で達成）</small>' : ''}</li>`; }).join('')}</ul>
      <h3 class="serif">最終評価の条件（崩御時に判定）</h3><ul class="plan">${g.map(x => `<li class="${x.ok ? 'done' : ''}">${x.ok ? '✔' : '□'} ${x.label}</li>`).join('')}</ul>
      <h3 class="serif">破滅の道</h3><ul class="plan sm">
        <li>疑念100 ─ ジェダイに正体を暴かれる（オーダー66前）</li><li>支持5以下 ─ 罷免・失脚（帝国樹立前）</li>
        <li>分離主義勢力100 ─ クローン戦争に敗北</li><li>予算（クレジット25）を払えない年が3年続く ─ 財政破綻</li>
        <li>軍の長のクーデター／弟子・手駒の裏切り</li><li>4勢力以上が敵対し支持20未満 ─ 銀河内乱</li><li>反乱勢力100 ─ 帝国崩壊</li></ul>
      <div class="hint">4つすべてを満たして<b>老衰で崩御</b>すれば「S ─ 永遠なる帝国」。暗黒面が高いほど老いは遅くなり、「静養」「ナブーへの行幸」で健康を回復できます。</div>`;
  }

  function viewChronicle() {
    return `<div class="chron">${S.log.slice().reverse().map(l => `<div class="logi ${l.cls}"><span>${yearStr(l.y)}</span>${l.text}</div>`).join('') || '<p class="dim">まだ記録はない。</p>'}</div>`;
  }

  function renderView() {
    const v = { status: () => `<div class="m-status">${leftHTML()}</div>`, log: () => `<h3 class="serif">侍従官の報告</h3><div class="chron">${S.log.slice(-60).reverse().map(l => `<div class="logi ${l.cls}"><span>${yearStr(l.y)}</span>${l.text}</div>`).join('')}</div>`, throne: viewThrone, map: viewMap, sith: viewSith, guard: viewGuard, staff: viewStaff, org: viewOrg, fleet: viewFleet, diplo: viewDiplo, plan: viewPlan, chronicle: viewChronicle }[tab]();
    $('view').innerHTML = v;
    const view = $('view');
    bindLeft(view);
    const on = (sel, fn) => view.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
    on('.act[data-id]', b => doAction(b.dataset.id));
    on('[data-go]', b => { tab = b.dataset.go; render(); });
    if (tab === 'org') bindOrg(view, on);
    if (tab === 'staff') {
      on('[data-hire]', b => { const p = P(b.dataset.hire); hirePerson(p); Sound.stomp(); toast(`${p.name}を臣下に迎えた`); save(); render(); });
      on('[data-recruit]', () => { const p = recruitOfficer(); if (typeof p === 'string') return toast(p); toast(`${p.name}（${STAT_NAMES[Object.entries(p.s).sort((a, b) => b[1] - a[1])[0][0]]}に長ける）を見いだした`); save(); render(); });
    }
    if (tab === 'fleet') bindFleet(view, on);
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
    on('[data-rank]', async b => {
      const [id, d] = b.dataset.rank.split(':'); const a = P(id); if (!a) return;
      const r = Math.max(1, Math.min(RANKS.TOP, a.rank + +d));
      const i = await modal({ portrait: a.portrait, speaker: dn(a), title: +d > 0 ? '昇進の勅命' : '降格の勅命', body: `${dn(a)}を<b>${rankName(a)}</b>から<b>${rankNameOf(r)}</b>へ${+d > 0 ? '昇進' : '降格'}させますか？<br>${+d > 0 ? '忠誠 +6・野心 +4' : '忠誠 -12・野心 +8（恨みを買う）'}${r >= RANKS.TOP && +d > 0 ? `<br>${rankNameOf(r)}は直属部隊を持ち、護衛を${RANKS.guards[RANKS.TOP]}人までつけられる。提督たちも逆らえぬ地位だ。` : ''}`, choices: [{ label: '勅命を下す' }, { label: 'やめておく' }] });
      if (i !== 0) return;
      const up = imperialRank(a, +d); if (up === null) return;
      if (up === 'full') { toast(`${rankNameOf(r)}は定員（${RANKS.limit[r]}人）に達している。誰かを降格させてから`); return; }
      Sound.stomp(); if (!up) Sound.thud(); toast(`${dn(a)}は${rankName(a)}となった`); save(); render();
    });
    on('[data-troop]', b => { const [id, n] = b.dataset.troop.split(':'); const k = +n > 0 ? moveTroops('emperor', id, +n) : moveTroops(id, 'emperor', -n); if (!k) toast('動かせる兵がいない、または定員に達している'); else { Sound.stomp(); save(); render(); } });
    const rw = view.querySelector('#rh-who'); if (rw) rw.onchange = () => { S.rightHand.id = rw.value || null; const p = rightHand(); toast(p ? `${dn(p)}「御意。万事お任せを」` : '右腕を置かず、すべて自ら差配する'); save(); render(); };
    const rg = view.querySelector('#rh-goal'); if (rg) rg.onchange = () => { S.rightHand.goal = rg.value; toast(`目的を「${GOALS[rg.value].name}」と定めた`); save(); render(); };
    on('[data-dip]', b => { const [f, k] = b.dataset.dip.split(':'); diplomacy(f, k); });
  }

  function renderLog() {
    $('log').innerHTML = S.log.slice(-40).reverse().map(l => `<div class="logi ${l.cls}"><span>${yearStr(l.y)}</span>${l.text}</div>`).join('');
  }
  function render() {
    if (!S) return;
    renderTop(); renderLeft(); renderTabs(); renderView(); renderLog();
    $('ap-hint').innerHTML = `勅命 <b>${S.ap}</b>/${S.apMax}${S.ap < S.apMax ? `　<span class="long">次の勅命まで${monthsToAp()}か月</span>` : '　<span class="long">（満杯。使わないと溜まらない）</span>'}`;
    drawCtl();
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
  /* 月ごとの報告：重要なものはその場で知らせる */
  function feed(lines) {
    const imp = lines.filter(l => /[★✝⚠⚡▲🛡]/.test(l) || l.startsWith('【'));
    imp.slice(0, 3).forEach((l, i) => setTimeout(() => {
      const box = $('feed'); if (!box) return;
      const d = document.createElement('div'); d.className = 'feedi' + (/[✝⚠⚡]/.test(l) ? ' bad' : /★|▲/.test(l) ? ' good' : '');
      d.innerHTML = `<span>${yearStr(S.year)} ${S.month}月</span>${l}`; box.prepend(d);
      while (box.children.length > 4) box.lastChild.remove();
      setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 600); }, 7000);
    }, i * 500));
    const fe = document.activeElement;
    if (fe && $('view').contains(fe) && /INPUT|SELECT|TEXTAREA/.test(fe.tagName)) { renderTop(); renderLeft(); renderLog(); }   // 入力中は画面を書き換えない
    else render();
  }
  /* ---- 時の流れ：一時停止と速度 ---- */
  const MONTH_MS = /[?&]fast/.test(location.search) ? 500 : 10000;
  let speed = +(localStorage.getItem('ed_speed') || 1), paused = false, acc = 0, lastT = performance.now();
  function overlayOpen() { return !$('modal').classList.contains('hidden') || !$('cine').classList.contains('hidden') || !!document.getElementById('mg'); }
  function drawCtl() {
    const c = $('timectl'); if (!c) return;
    c.innerHTML = `<button class="btn tbtn ${paused ? 'go' : ''}" data-tp>${paused ? '▶ 再開' : '⏸ 停止'}</button>${[0.5, 1, 2, 4].map(v => `<button class="btn sm spd ${speed === v && !paused ? 'on' : ''}" data-sp="${v}">${v === 0.5 ? '×½' : '×' + v}</button>`).join('')}<span class="sm dim long">1か月＝${Math.round(MONTH_MS / speed / 100) / 10}秒</span>`;
    c.querySelector('[data-tp]').onclick = () => { paused = !paused; Sound.click(); drawCtl(); };
    c.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { speed = +b.dataset.sp; paused = false; localStorage.setItem('ed_speed', speed); Sound.click(); drawCtl(); });
  }
  setInterval(() => {
    const now = performance.now(), dt = now - lastT; lastT = now;
    if (!S || S.over || S.ended || $('game').classList.contains('hidden')) return;
    const bar = document.getElementById('clock-bar');
    const stop = paused || busy || overlayOpen();
    document.body.classList.toggle('timestop', stop);
    if (!stop) { acc += dt * speed; if (acc >= MONTH_MS) { acc = 0; monthTick(); } }
    if (bar) bar.style.width = Math.min(100, acc / MONTH_MS * 100) + '%';
  }, 100);
  document.addEventListener('keydown', e => { if (e.code === 'Space' && S && !$('game').classList.contains('hidden') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); paused = !paused; drawCtl(); } });
  function setPaused(v) { paused = v; drawCtl(); }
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
  function goTab(k) { tab = k; if (k === 'fleet' || k === 'org') paused = true; if (k === 'org' && !draft && !S.depts.length) draft = newDraft(DEPT_PRESETS[0]); }
  return { render, modal, briefing, final, toast, pops, stamp, yearFlip, goTab, feed, setPaused };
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
    Sound.setDrone(true, musicAuto);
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
    enter(); UI.render(); UI.toast(`${yearStr(S.year)} ${S.month || 1}月、治世を再開する`);
  };
  $('btn-howto').onclick = () => {
    $('modal').innerHTML = `<div class="modal-box"><div class="m-main"><h2 class="serif">遊び方</h2><div class="m-body howto">
      <p>あなたはシスの暗黒卿<b>ダース・シディアス</b>。時が刻一刻と流れるリアルタイム・ストラテジーです（1か月＝約10秒。⏸でいつでも止められ、×½〜×4で速さを変えられます。スペースキーでも停止）。出来事はその場で報告され、判断を仰ぐときは時が止まります。史実をなぞる必要はありません──<b>あなたがパルパティーンとなって、この銀河を生きてください。</b></p>
      <p><b>■ 三幕の大計</b>　①最高議長になる（不信任／選挙／醜聞／暗殺）②銀河帝国を築く（オーダー66と演説／元老院の合法改編／軍事クーデター）③帝国を保つ（人事・国家方針・外交・軍事）。最後に後継者を定め、<b>老衰で天寿を全う</b>すれば勝利です。</p>
      <p><b>■ 勅命</b>　時とともに溜まります（最大4つ、最高議長で5つ、非常時大権・帝国で6つまで蓄えられる）。金色の「大計画」は物語を進める重要な決断です。</p>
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
})();
