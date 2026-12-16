'use strict';
/* ====== 画面描画 ====== */
const UI = (() => {
  let tab = 'throne', selPlanet = 'coruscant';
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
      <div class="tb-item"><small>勅命（残り）</small><div class="aps">${dots}</div></div>
      <div class="tb-sp"></div>
      <button class="btn sm" id="tb-sound">${Sound.muted ? '🔇' : '🔊'}</button>
      <button class="btn sm" id="tb-save">保存</button>
      <button class="btn sm" id="tb-title">タイトル</button>`;
    $('tb-sound').onclick = () => { Sound.setMuted(!Sound.muted); if (!Sound.muted) Sound.setDrone(true); renderTop(); };
    $('tb-save').onclick = () => { save(); toast('治世の記録を保存しました'); };
    $('tb-title').onclick = () => { save(); location.reload(); };
  }

  function renderLeft() {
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
    if (!S.flags.order66 && (S.flags.chancellor || S.separatists > 5)) h += bar('分離主義勢力', S.separatists);
    if (S.flags.anakinMet && !S.flags.vader) h += bar('アナキンの堕落', Math.min(100, S.anakin.corruption), 100, 'red');
    if (S.rebels.active) h += S.rebels.crushed ? `<div class="kv"><span>反乱同盟</span><b>壊滅</b></div>` : bar(`反乱同盟（基地：${S.rebels.baseFound ? planetName(S.rebels.base) : '不明'}）`, S.rebels.strength, 100, 'warn');
    if (S.flags.ds === 1) h += bar('デス・スター建造', S.ds.progress, 100, 'gold');
    if (S.flags.ds === 2) h += `<div class="kv"><span>デス・スター</span><b>完全稼働</b></div>`;
    if (S.flags.ds2 === 1) h += bar('第二デス・スター建造', S.ds2.progress, 100, 'gold');
    h += `<h3 class="serif">国家予算の方針</h3><select id="budget">${Object.entries(BUDGETS).filter(([k, b]) => !b.avail || b.avail()).map(([k, b]) => `<option value="${k}" ${S.budget === k ? 'selected' : ''}>${b.name}（${b.desc}）</option>`).join('')}</select>
      <div class="hint">毎年財源25を使い、自動で執行されます。</div>`;
    $('left').innerHTML = h;
    $('budget').onchange = e => { S.budget = e.target.value; save(); toast('予算方針を「' + BUDGETS[S.budget].name + '」に定めた'); };
  }

  function renderTabs() {
    const T = [['throne', '玉座の間'], ['map', '銀河図・行幸'], ['apprentices', '弟子たち'], ['plan', '大計画'], ['chronicle', '年代記']];
    $('tabs').innerHTML = T.map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-k="${k}">${n}</button>`).join('');
    $('tabs').querySelectorAll('.tab').forEach(b => b.onclick = () => { tab = b.dataset.k; Sound.click(); render(); });
  }

  function advice() {
    const f = S.flags;
    if (!f.chancellor) return S.res.support >= 55 ? '支持が十分に集まりました。<b>「不信任決議を誘導」</b>のご決断を。' : `元老院での支持を<b>55</b>まで高め、不信任決議で最高議長の座を手に入れましょう（現在 ${S.res.support}）。「元老院工作」や「演説」が有効です。`;
    if (!f.clonesOrdered) return 'カミーノのクローン軍を<b>接収</b>なさいませ。戦争には軍隊が要ります。';
    if (!f.warStarted) return S.separatists >= 60 ? '機は熟しました。<b>クローン戦争の開戦</b>を。' : `分離主義勢力を<b>60</b>まで育てねばなりません（現在 ${S.separatists}）。「陰謀を巡らす」か、ティラナス卿に「分離主義の扇動」をお命じください。`;
    if (!f.emergency) return `戦時の恐怖に乗じ、支持<b>60</b>で非常時大権を（現在 ${S.res.support}）。`;
    if (!f.order66) {
      if (!f.vader && S.flags.anakinMet) return `オーダー66の前に、選ばれし者を我らの側へ。「アナキンと語らう」を重ねてください（堕落度 ${Math.min(100, S.anakin.corruption)}/100）。<br>軍事力70以上であれば、ベイダーなしでも発令は可能です。`;
      return '<b>オーダー66</b>のご準備は整っております。';
    }
    if (!f.empire) return '<b>銀河帝国の樹立</b>を宣言なさいませ。';
    if (S.jedi.count > 0 || S.jedi.masters.some(m => m.alive)) {
      const hidden = S.jedi.masters.filter(m => m.alive && !m.found);
      return `ジェダイの残党が残っております（${S.jedi.count}名${hidden.length ? '、所在不明のマスター' + hidden.length + '名' : ''}）。弟子に<b>「ジェダイ狩り」</b>を命じ、${hidden.length ? '諜報を高めてマスターの所在を探りましょう。' : '所在の判明したマスターを討たせましょう。'}${f.inquisitors ? '' : '「尋問官部隊の創設」も有効です。'}`;
    }
    if (S.rebels.active && !S.rebels.crushed) {
      if (!f.ds) return '反乱同盟が勢いを増しております。<b>デス・スター建造</b>をご検討ください。予算を「超兵器開発」にすれば建造が早まります。';
      if (S.rebels.baseFound) return `反乱軍基地（${planetName(S.rebels.base)}）の所在が判明しております。<b>総攻撃</b>か<b>惑星破壊</b>を。`;
      return '弟子に「反乱軍掃討」や「諜報活動」をお命じになり、秘密基地を探し出しましょう。';
    }
    if (!S.heir) return '弟子のうち最も忠実な者を<b>後継者</b>にご指名ください（「弟子たち」画面）。';
    return 'すべては陛下の計画どおりに。あとは御身を大切に、天寿を全うなさいませ。';
  }

  function actionCard(a) {
    const st = actionState(a);
    const desc = typeof a.desc === 'function' ? a.desc() : a.desc;
    return `<button class="act ${a.grand ? 'grand' : ''} ${st ? 'dis' : ''}" data-id="${a.id}" title="${st || ''}">
      <span class="act-i">${a.icon}</span><span class="act-n">${a.name}</span>
      <span class="act-d">${desc}</span>
      <span class="act-c">${a.cost ? `財源 ${a.cost} ・ ` : ''}勅命 1${st ? `<em>${st}</em>` : ''}</span></button>`;
  }

  function viewThrone() {
    const grand = ACTIONS.filter(a => a.grand && a.show());
    const normal = ACTIONS.filter(a => !a.grand && a.show());
    const apps = activeApp();
    return `<div class="secretary">${Art.portrait('secretary')}<div><div class="sec-name">侍従官スライ・ムーアの進言</div><div class="sec-text">${advice()}</div></div></div>
      ${grand.length ? `<h3 class="serif">大計画の勅命</h3><div class="actions">${grand.map(actionCard).join('')}</div>` : ''}
      <h3 class="serif">勅命</h3><div class="actions">${normal.map(actionCard).join('')}
        <button class="act" data-go="map"><span class="act-i">🚀</span><span class="act-n">行幸</span><span class="act-d">シャトルで各地を訪れ、威光を示す。到着の儀あり。</span><span class="act-c">勅命 1 ・ 銀河図から行き先を選ぶ</span></button></div>
      <h3 class="serif">弟子たちの動静</h3>
      <div class="mini-apps">${apps.length ? apps.map(a => `<div class="mini-app">${Art.portrait(a.portrait)}<div><b>${a.name}</b><small>${a.directive === 'auto' ? '自律行動' : '勅命：' + MISSIONS[a.directive].name}</small><small class="dim">前年：${a.lastAction}</small></div></div>`).join('') : '<div class="dim">現在、仕える弟子はおりません。</div>'}</div>`;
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
    const eff = { coruscant: '支持 +6 / 恐怖 +2', naboo: '健康 +8 / 支持 +3', kamino: S.flags.clonesOrdered ? '軍事力 +10' : '諜報 +6', mustafar: '全弟子の忠誠 +8' }[id] || 'この星の支配 +15';
    return `<h3 class="serif">${p.name}</h3><p>${p.note}</p>
      <div class="kv"><span>帝国の支配</span><b>${p.control}</b></div><div class="bar"><i style="width:${p.control}%"></i></div>
      <p class="dim">行幸の効果：${eff}</p>${visitBtn(id)}`;
  }
  function visitBtn(id) { return `<button class="btn grandb" id="btn-visit" data-id="${id}" ${S.ap < 1 ? 'disabled' : ''}>🚀 行幸する（勅命 1）</button>`; }

  function viewApprentices() {
    const list = S.apprentices.filter(a => a.status !== 'dead');
    const dead = S.apprentices.filter(a => a.status === 'dead');
    const cards = list.map(a => {
      const st = { active: '', wounded: `負傷療養中（${yearStr(a.back)}まで）`, lost: '消息不明' }[a.status];
      const opts = [['auto', '一任する（自律行動）'], ...missionsFor(a).map(k => [k, MISSIONS[k].icon + ' ' + MISSIONS[k].name])];
      const danger = a.ambition - a.loyalty >= 20;
      return `<div class="app-card ${a.status !== 'active' ? 'off' : ''} ${S.heir === a.id ? 'heir' : ''}">
        <div class="app-top">${Art.portrait(a.portrait)}<div><h3 class="serif">${a.name}${S.heir === a.id ? ' <span class="tag">後継者</span>' : ''}</h3><p class="dim">${a.bio}</p>${st ? `<p class="warn">${st}</p>` : ''}${danger && a.status === 'active' ? '<p class="warn">⚠ 野心が忠誠を上回りつつある……</p>' : ''}</div></div>
        ${bar('力', a.power)}${bar('忠誠', a.loyalty, 100, 'green')}${bar('野心', a.ambition, 100, 'red')}
        <div class="dim sm">前年の行動：${a.lastAction}</div>
        ${a.status === 'active' ? `<label class="dir">勅命：<select data-dir="${a.id}">${opts.map(([k, n]) => `<option value="${k}" ${a.directive === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <div class="app-btns">
          <button class="btn sm" data-reward="${a.id}" ${S.res.credits < 20 ? 'disabled' : ''}>褒賞を与える<small>財源20・忠誠+10</small></button>
          <button class="btn sm" data-intim="${a.id}" ${a.intimYear === S.year ? 'disabled' : ''}>威圧する<small>野心-12・忠誠-3（年1回）</small></button>
          ${S.heir !== a.id ? `<button class="btn sm" data-heir="${a.id}">後継者に指名<small>他の弟子は嫉妬する</small></button>` : ''}
        </div>` : ''}</div>`;
    }).join('');
    return `<div class="hint top">弟子は毎年、自らの判断で任務を選んで動きます。<b>勅命を与えれば、それを最優先で遂行します</b>（忠誠が25未満だと背くことも）。勅命は無料で、何度でも変えられます。<br>野心が忠誠を大きく上回ると、謀反を企てます。</div>
      <div class="apps">${cards || '<p class="dim">弟子はいない。</p>'}</div>
      ${dead.length ? `<p class="dim">✝ 散った弟子：${dead.map(a => a.name).join('、')}</p>` : ''}`;
  }

  function viewPlan() {
    const g = evaluate();
    const steps = [
      ['最高議長に就任する', S.flags.chancellor], ['クローン軍を接収する', S.flags.clonesOrdered], ['クローン戦争を開戦する', S.flags.warStarted],
      ['非常時大権を掌握する', S.flags.emergency], ['選ばれし者を堕とす（任意）', S.flags.vader], ['オーダー66を発令する', S.flags.order66],
      ['銀河帝国を樹立する', S.flags.empire], ['ジェダイを根絶する', g[1].ok], ['反乱同盟を撃滅する', g[2].ok], ['後継者を指名する', !!S.heir], ['天寿を全うする', false]];
    const cur = steps.findIndex(s => !s[1]);
    return `<h3 class="serif">陛下の大計</h3><ol class="plan">${steps.map((s, i) => `<li class="${s[1] ? 'done' : i === cur ? 'cur' : ''}">${s[1] ? '✔' : i === cur ? '▶' : '・'} ${s[0]}</li>`).join('')}</ol>
      <h3 class="serif">最終評価の条件（崩御時に判定）</h3><ul class="plan">${g.map(x => `<li class="${x.ok ? 'done' : ''}">${x.ok ? '✔' : '□'} ${x.label}</li>`).join('')}</ul>
      <div class="hint">4つすべてを満たして<b>老衰で崩御</b>すれば「S ─ 永遠なる帝国」。暗殺・戦死・反乱による崩壊・弟子の裏切りは敗北となります。<br>暗黒面が高いほど老いは遅くなり、「静養」「ナブーへの行幸」で健康を回復できます。</div>`;
  }

  function viewChronicle() {
    return `<div class="chron">${S.log.slice().reverse().map(l => `<div class="logi ${l.cls}"><span>${yearStr(l.y)}</span>${l.text}</div>`).join('') || '<p class="dim">まだ記録はない。</p>'}</div>`;
  }

  function renderView() {
    const v = { throne: viewThrone, map: viewMap, apprentices: viewApprentices, plan: viewPlan, chronicle: viewChronicle }[tab]();
    $('view').innerHTML = v;
    const view = $('view');
    view.querySelectorAll('.act[data-id]').forEach(b => b.onclick = () => doAction(b.dataset.id));
    view.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { tab = b.dataset.go; render(); });
    view.querySelectorAll('.pl').forEach(g => g.onclick = () => { selPlanet = g.dataset.id; Sound.click(); renderView(); });
    const vb = $('btn-visit'); if (vb) vb.onclick = () => visit(vb.dataset.id);
    view.querySelectorAll('[data-dir]').forEach(s => s.onchange = () => {
      const a = S.apprentices.find(x => x.id === s.dataset.dir); a.directive = s.value; save();
      toast(s.value === 'auto' ? `${a.short}「御意。己の判断で動きます」` : `${a.short}「御意のままに。${MISSIONS[s.value].name}を最優先いたします」`);
      render();
    });
    view.querySelectorAll('[data-reward]').forEach(b => b.onclick = () => {
      const a = app(b.dataset.reward); if (!a || S.res.credits < 20) return;
      add('credits', -20); a.loyalty = clamp100(a.loyalty + 10); a.ambition = clamp100(a.ambition + 2);
      toast(`${a.short}「身に余る光栄にございます」（忠誠 +10）`); save(); render();
    });
    view.querySelectorAll('[data-intim]').forEach(b => b.onclick = () => {
      const a = app(b.dataset.intim); if (!a || a.intimYear === S.year) return;
      Sound.zap(); a.intimYear = S.year; a.ambition = clamp100(a.ambition - 12); a.loyalty = clamp100(a.loyalty - 3); add('fear', 2);
      toast(`稲妻が${a.short}を打ち据えた。「お……お許しを、我が主よ」`); save(); render();
    });
    view.querySelectorAll('[data-heir]').forEach(b => b.onclick = async () => {
      const a = app(b.dataset.heir); if (!a) return;
      const i = await modal({ portrait: a.portrait, speaker: a.name, title: '後継者の指名', body: `${a.name}を帝国の後継者に指名しますか？<br>指名された弟子は忠誠が高まりますが、他の弟子は激しく嫉妬します。`, choices: [{ label: '指名する' }, { label: 'やめておく' }] });
      if (i !== 0) return;
      S.heir = a.id; a.loyalty = clamp100(a.loyalty + 10); a.ambition = clamp100(a.ambition - 10);
      activeApp().filter(x => x !== a).forEach(x => x.ambition = clamp100(x.ambition + 15));
      log(`【継承】${a.name}が後継者に指名された`, 'grand'); save(); render();
    });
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
  return { render, modal, briefing, final, toast };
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
    enter(); addApprentice('maul'); UI.render(); await startTurn();
  };
  $('btn-continue').onclick = async () => {
    Sound.ensure(); S = load(); if (!S) return;
    enter(); UI.render(); UI.toast(`${yearStr(S.year)}、治世を再開する`);
  };
  $('btn-howto').onclick = () => {
    $('modal').innerHTML = `<div class="modal-box"><div class="m-main"><h2 class="serif">遊び方</h2><div class="m-body howto">
      <p>あなたはシスの暗黒卿<b>ダース・シディアス</b>。1年ずつ時が進むターン制ストラテジーです。</p>
      <p><b>■ 目的</b>　最高議長 → クローン戦争 → オーダー66 → 銀河帝国の樹立 → ジェダイの根絶 → 反乱同盟の撃滅 → 後継者の指名。そして<b>老衰で天寿を全う</b>すること。</p>
      <p><b>■ 勅命</b>　毎年3回（非常時大権を得ると4回）、陛下自ら勅命を下せます。金色の「大計画」は物語を進める重要な決断です。</p>
      <p><b>■ 侍従官</b>　毎年の初めに報告と進言を持ってきます。判断が必要な案件は選択肢から決裁してください。</p>
      <p><b>■ 弟子</b>　モール、ティラナス、ベイダーらは<b>自分で考えて動きます</b>。勅命を与えれば最優先で従います。ただし野心が忠誠を上回ると謀反を企てるので、褒賞や威圧で手綱を握りましょう。</p>
      <p><b>■ 行幸</b>　銀河図から惑星やデス・スターを訪れると、<b>皇帝到着の儀</b>が行われ、各地で効果があります。</p>
      <p><b>■ 敗北</b>　疑念100で正体露見、支持0で失脚、反乱勢力100で帝国崩壊、弟子の裏切り、戦死。</p>
      <p class="dim">データはブラウザに自動保存されます。URLに <code>?fast</code> を付けるとムービーを省略できます。</p></div>
      <div class="m-choices"><button class="btn choice" id="howto-close">閉じる</button></div></div></div>`;
    $('modal').classList.remove('hidden');
    $('howto-close').onclick = () => $('modal').classList.add('hidden');
  };
  $('btn-end').onclick = () => { Sound.click(); endTurn(); };
})();
