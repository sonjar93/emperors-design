'use strict';
/* ====== 静的データ ====== */
const RES_NAMES = { credits: '財源', support: '支持', fear: '恐怖', military: '軍事力', intel: '諜報', darkside: '暗黒面', health: '健康', exposure: '疑念' };

const PLANETS = [
  { id: 'coruscant', name: 'コルサント', x: 470, y: 300, control: 70, theme: 'coruscant', note: '銀河の首都。元老院と皇宮を擁する。' },
  { id: 'alderaan', name: 'オルデラン', x: 395, y: 210, control: 55, theme: 'naboo', note: '平和を愛するコア惑星。ベイル・オーガナ議員の故郷。' },
  { id: 'naboo', name: 'ナブー', x: 560, y: 500, control: 50, theme: 'naboo', note: '陛下の故郷。静養すれば健康が回復する。' },
  { id: 'kashyyyk', name: 'キャッシーク', x: 330, y: 520, control: 25, theme: 'forest', note: 'ウーキーの森林惑星。' },
  { id: 'kessel', name: 'ケッセル', x: 190, y: 330, control: 20, theme: 'desert', note: 'スパイス鉱山。財源の宝庫。' },
  { id: 'hoth', name: 'ホス', x: 260, y: 130, control: 5, theme: 'ice', note: '辺境の氷の惑星。' },
  { id: 'endor', name: 'エンドア', x: 160, y: 470, control: 10, theme: 'forest', note: '辺境の森林衛星。' },
  { id: 'kamino', name: 'カミーノ', x: 800, y: 560, control: 20, theme: 'kamino', note: '嵐の海洋惑星。クローン製造の地。' },
  { id: 'geonosis', name: 'ジオノーシス', x: 850, y: 410, control: 15, theme: 'desert', note: '兵器工廠の惑星。' },
  { id: 'tatooine', name: 'タトゥイーン', x: 905, y: 480, control: 8, theme: 'desert', note: '二つの太陽が照らす砂漠の惑星。' },
  { id: 'mustafar', name: 'ムスタファー', x: 720, y: 625, control: 30, theme: 'mustafar', note: '溶岩の惑星。シスの隠れ家。弟子たちとの密会の地。' },
  { id: 'dagobah', name: 'ダゴバ', x: 610, y: 640, control: 0, theme: 'swamp', note: '霧に包まれた沼の惑星。' },
  { id: 'yavin', name: 'ヤヴィン', x: 885, y: 165, control: 5, theme: 'forest', note: '巨大ガス惑星と、その密林の衛星。' },
];

/* 弟子の定義。apt は任務ごとの適性 */
const APP_DEFS = {
  maul: { id: 'maul', name: 'ダース・モール', short: 'モール', portrait: 'maul', power: 72, loyalty: 85, ambition: 25,
    apt: { hunt: 1.5, rebels: 1.1, politics: 0.3, conquer: 0.9, intel: 1.0, guard: 1.0, train: 1.2 },
    bio: '憎しみの化身たる暗殺者。ジェダイ狩りを何より好む。' },
  tyranus: { id: 'tyranus', name: 'ダース・ティラナス', short: 'ティラナス', portrait: 'tyranus', power: 80, loyalty: 60, ambition: 55,
    apt: { hunt: 0.9, rebels: 0.9, politics: 1.5, conquer: 1.1, intel: 1.2, guard: 0.8, train: 0.8, separatists: 1.6 },
    bio: '元ジェダイ・マスター、ドゥークー伯爵。気品ある策謀家。分離主義を率いる。' },
  vader: { id: 'vader', name: 'ダース・ベイダー', short: 'ベイダー', portrait: 'vader', power: 90, loyalty: 75, ambition: 35,
    apt: { hunt: 1.5, rebels: 1.4, politics: 0.5, conquer: 1.2, intel: 0.9, guard: 1.2, train: 1.0 },
    bio: '堕ちた選ばれし者。帝国最強の執行者。' },
  luke: { id: 'luke', name: 'ルーク・スカイウォーカー', short: 'ルーク', portrait: 'luke', power: 84, loyalty: 55, ambition: 40,
    apt: { hunt: 1.2, rebels: 1.3, politics: 0.8, conquer: 1.0, intel: 1.0, guard: 1.0, train: 1.2 },
    bio: '暗黒面に堕ちたベイダーの息子。若き力は未知数。' },
};
const NEW_SITH_NAMES = [['ダース・ヴォラス', 'ヴォラス'], ['ダース・ケイリス', 'ケイリス'], ['ダース・ナイヒル', 'ナイヒル'], ['ダース・グレイヴ', 'グレイヴ']];

/* 任務 */
const MISSIONS = {
  hunt: { name: 'ジェダイ狩り', icon: '⚔',
    avail: () => !S.flags.order66 ? true : (S.jedi.count > 0 || S.jedi.masters.some(m => m.alive)),
    run(a, m) {
      if (!S.flags.order66) {
        const k = R(1, 3); S.jedi.count -= k; add('exposure', 7);
        return `${a.short}は密かにジェダイ${k}名を闇に葬った（疑念 +7）`;
      }
      const target = S.jedi.masters.find(x => x.alive && x.found);
      if (target && Math.random() < 0.7) return duel(a, target, m);
      if (S.jedi.count > 0) {
        const k = Math.max(1, Math.round((a.power / 9 + R(0, 4)) * m * a.apt.hunt / 1.3));
        S.jedi.count = Math.max(0, S.jedi.count - k);
        return `${a.short}はジェダイの残党${k}名を討ち取った（残り ${S.jedi.count}名）`;
      }
      add('intel', 5); return `${a.short}は隠れたジェダイ・マスターの痕跡を追っている（諜報 +5）`;
    } },
  rebels: { name: '反乱軍掃討', icon: '☄',
    avail: () => S.rebels.active && !S.rebels.crushed,
    run(a, m) {
      const k = Math.round((a.power / 18 + R(0, 3)) * m * a.apt.rebels);
      S.rebels.strength = Math.max(0, S.rebels.strength - k); add('fear', 1);
      let s = `${a.short}は反乱軍の拠点を急襲した（反乱勢力 -${k}）`;
      if (!S.rebels.baseFound && Math.random() < 0.18 * m) { S.rebels.baseFound = true; s += `。さらに反乱軍の秘密基地（${planetName(S.rebels.base)}）を突き止めた！`; }
      if (Math.random() < 0.07) { a.status = 'wounded'; a.back = S.year + 1; s += '。だが負傷し、一時療養に入った'; }
      return s;
    } },
  politics: { name: '政治工作', icon: '🏛', avail: () => true,
    run(a, m) {
      const sp = Math.round((1.5 + a.apt.politics * 2.5) * m), cr = Math.round(12 * a.apt.politics * m);
      add('support', sp); add('credits', cr);
      return `${a.short}は議員や諸侯を巧みに操った（支持 +${sp} / 財源 +${cr}）`;
    } },
  separatists: { name: '分離主義の扇動', icon: '⚙',
    avail: (a) => a.id === 'tyranus' && !S.flags.order66,
    run(a, m) {
      const k = Math.round(7 * m); S.separatists = Math.min(100, S.separatists + k);
      return `${a.short}伯爵は不満を抱く星系を分離主義に糾合した（分離主義 +${k}）`;
    } },
  conquer: { name: '星系制圧', icon: '🪐', avail: () => true,
    run(a, m) {
      const p = lowestControl(); const k = Math.round((8 + a.power / 10) * m * a.apt.conquer);
      p.control = Math.min(100, p.control + k); add('fear', 2);
      return `${a.short}は${p.name}を支配下に置いた（${p.name}の支配 +${k}）`;
    } },
  intel: { name: '諜報活動', icon: '👁', avail: () => true,
    run(a, m) { const k = Math.round(7 * a.apt.intel * m); add('intel', k); return `${a.short}は銀河の闇に耳を澄ませた（諜報 +${k}）`; } },
  guard: { name: '陛下の護衛', icon: '🛡', avail: () => true,
    run(a) { S.guarded = a.id; a.loyalty = clamp100(a.loyalty + 2); return `${a.short}は陛下の傍らに控え、身辺を警護した（忠誠 +2）`; } },
  train: { name: '暗黒面の修行', icon: '🔥', avail: () => true,
    run(a) { const k = R(2, 4); a.power = Math.min(100, a.power + k); a.ambition = clamp100(a.ambition + 3); return `${a.short}は修行に没頭した（力 +${k} / 野心 +3）`; } },
};

const BUDGETS = {
  civil: { name: '民心安撫', desc: '支持 +3 / 恐怖 -2', apply() { add('support', 3); add('fear', -2); return '民心安撫（支持 +3 / 恐怖 -2）'; } },
  military: { name: '軍備増強', desc: '軍事力 +5', apply() { add('military', 5); return '軍備増強（軍事力 +5）'; } },
  intel: { name: '諜報強化', desc: '諜報 +6', apply() { add('intel', 6); return '諜報強化（諜報 +6）'; } },
  super: { name: '超兵器開発', desc: 'デス・スター建造 +8%', avail: () => S.flags.empire,
    apply() {
      if (S.flags.ds === 1) { S.ds.progress += 8; return 'デス・スター建造を促進（+8%）'; }
      if (S.flags.ds2 === 1) { S.ds2.progress += 8; return '第二デス・スター建造を促進（+8%）'; }
      add('military', 2); return '兵器研究（軍事力 +2）';
    } },
};

/* ====== イベント ======
   once: 一度きりの筋書きイベント / それ以外はランダム（クールダウンあり）
   choices: [{label, desc, cond, run() → 結果文 or Promise}] */
const SEC = { portrait: 'secretary', speaker: '侍従官スライ・ムーア' };
const EVENTS = [
  { id: 'intro', once: true, prio: 100, cond: () => S.turn === 1, ...SEC, title: '影の時代のはじまり',
    text: () => `陛下──いえ、表向きはまだ「ナブー選出のパルパティーン議員」とお呼びすべきでしょうか。<br><br>
      共和国は腐敗し、ジェダイは慢心しております。陛下の大計──<b>銀河帝国の樹立、ジェダイの根絶、そして永遠なる帝国の継承</b>──は今ここから始まります。<br><br>
      細かな実務は私と弟子たちにお任せを。陛下は毎年、報告をお聞きになり、<b>勅命</b>を下されればよいのです。弟子たちは自ら判断して動きますが、陛下の勅命を<b>何よりも優先</b>いたします。`,
    choices: [{ label: '「始めるとしよう。すべては余の計画どおりに」', run: () => null }] },

  { id: 'naboo_blockade', once: true, prio: 90, cond: () => S.turn === 1, ...SEC, title: 'ナブー封鎖',
    text: '通商連合が陛下の故郷ナブーを封鎖いたしました。もちろん、陛下が密かに唆されたとおりに。元老院は混乱し、ヴァローラム最高議長は無力をさらしております。',
    choices: [
      { label: '封鎖を続けさせよ。危機こそ好機だ', desc: '財源 +25 / 疑念 +3 / 次の展開へ', run: () => { S.flags.nabooCrisis = true; return fx({ credits: 25, exposure: 3 }, '通商連合は封鎖を強化した。'); } },
      { label: '今は静観する', desc: '支持 +3', run: () => fx({ support: 3 }, '陛下は慎重に事態を見守った。') },
    ] },

  { id: 'naboo_jedi', once: true, prio: 80, cond: () => S.turn >= 2 && S.flags.nabooCrisis && app('maul'), portrait: 'maul', speaker: 'ダース・モール', title: 'ナブーのジェダイ',
    text: '「我が主よ。二人のジェダイが女王を連れて封鎖を突破しました。……ついに、ジェダイに我らの存在を知らしめる時です。どうか私に命じてください」',
    choices: [
      { label: '行け、モール。ジェダイを討て', desc: '大きな危険を伴う', run: () => {
        const a = app('maul');
        if (Math.random() < 0.3) { a.loyalty = clamp100(a.loyalty + 10); a.power += 3; S.jedi.count -= 2; return fx({ fear: 3 }, 'モールはジェダイの師弟を共に討ち取り、凱旋した！（モールの忠誠 +10）'); }
        S.jedi.count -= 1; a.status = 'lost'; a.back = S.year + 11; a.loyalty = 30; a.ambition = 80;
        return 'モールはジェダイ・マスターを討ち取った。しかし弟子のジェダイに両断され、奈落の底へ消えた……。<br>（モールは<b>消息不明</b>となった）';
      } },
      { label: '待て。まだ影に潜むのだ', desc: 'モールの忠誠 -10 / 野心 +10', run: () => { const a = app('maul'); a.loyalty -= 10; a.ambition += 10; return 'モールは牙を剥いたまま、主の命に従った。'; } },
    ] },

  { id: 'queen_senate', once: true, prio: 70, cond: () => S.turn >= 2 && S.flags.nabooCrisis && !S.flags.chancellor, ...SEC, title: 'アミダラ女王の来訪',
    text: 'ナブーのアミダラ女王がコルサントに到着し、陛下に助言を求めております。女王は元老院の無力さに憤っておられます。',
    choices: [
      { label: '「ヴァローラム議長の不信任決議を提出なさい」と囁く', desc: '支持 +15', run: () => fx({ support: 15 }, '女王は陛下の進言どおり不信任決議を提出した。同情票が陛下に集まりつつある。') },
      { label: '女王を慰め、時を待つ', desc: '支持 +5', run: () => fx({ support: 5 }) },
    ] },

  { id: 'recruit_tyranus', once: true, prio: 60, cond: () => S.flags.chancellor, portrait: 'tyranus', speaker: 'ドゥークー伯爵', title: '堕ちたジェダイ',
    text: '「ジェダイ評議会は腐りきっている。私は騎士団を去った。……シディアス卿、あなたの描く新たな秩序に、私の剣と知略をお役立てください」',
    choices: [
      { label: '「今日よりそなたはダース・ティラナスだ」', desc: '弟子に迎える。分離主義運動が始まる', run: () => {
        S.flags.tyranus = true; addApprentice('tyranus');
        const m = app('maul'); if (m) { m.ambition += 15; return 'ドゥークーはダース・ティラナスとなった。<br>一方、モールは新たな弟子に激しい嫉妬を燃やしている（モールの野心 +15）。'; }
        return 'ドゥークー伯爵はダース・ティラナスとなり、分離主義運動の旗頭となった。';
      } },
      { label: '断る。余の弟子は余が選ぶ', desc: '分離主義は自ら陰謀で育てる必要がある', run: () => '伯爵は無言で去った。分離主義の旗頭は、陛下ご自身の陰謀で育てねばならない。' },
    ] },

  { id: 'meet_anakin', once: true, prio: 55, cond: () => S.flags.chancellor && S.turn >= 3, ...SEC, title: '選ばれし者',
    text: 'ジェダイ聖堂に、類まれなフォースを持つ少年がおります。名はアナキン・スカイウォーカー。評議会は彼を信用しておりませんが……陛下にはひどく懐いているご様子です。',
    choices: [{ label: '「目をかけてやろう。あの子には大いなる未来がある」', desc: 'アナキンの堕落度 +10 / 「アナキンと語らう」が可能に', run: () => { S.flags.anakinMet = true; S.anakin.corruption += 10; return 'アナキンは陛下を父のように慕い始めた。'; } }] },

  { id: 'anakin_nightmare', once: true, prio: 50, cond: () => S.flags.anakinMet && S.anakin.corruption >= 45 && !S.flags.vader, ...SEC, title: '若きジェダイの悪夢',
    text: 'アナキン殿は、愛する者が死ぬ悪夢に苦しんでおられます。オペラ鑑賞の席で、陛下にお話を伺いたいと。',
    choices: [
      { label: '「賢者ダース・プレイガスの悲劇を知っておるか?」', desc: '堕落度 +25 / 疑念 +6', run: () => { S.anakin.corruption += 25; return fx({ exposure: 6 }, '死をも欺く力──その伝説に、アナキンの瞳が揺らいだ。'); } },
      { label: '今は慰めるだけにしておく', desc: '堕落度 +8', run: () => { S.anakin.corruption += 8; return 'アナキンは少しだけ心を開いた。'; } },
    ] },

  { id: 'vader_born', once: true, prio: 95, cond: () => S.anakin.corruption >= 100 && S.flags.warStarted && !S.flags.vader, portrait: 'vader', speaker: 'アナキン・スカイウォーカー', title: 'ダース・ベイダーの誕生',
    text: () => `「……あなたの教えに従います。彼女を救う力を、どうか」<br><br>選ばれし者が、陛下の前に跪いた。${app('tyranus') ? '<br><br>ただし──シスの掟は「二人」。ティラナスをどうなさいますか。' : ''}`,
    choices: () => {
      const t = app('tyranus');
      const base = () => { S.flags.vader = true; addApprentice('vader'); };
      if (!t) return [{ label: '「今日よりそなたはダース・ベイダーだ」', run: () => { base(); return 'ダース・ベイダーが誕生した。'; } }];
      return [
        { label: '「ドゥークーを斬れ、アナキン」', desc: 'ティラナスを犠牲に、ベイダーの忠誠 +15', run: () => { base(); kill(t); const v = app('vader'); v.loyalty += 15; v.ambition -= 5; return 'ベイダーはティラナスの首を刎ね、二度と戻れぬ一線を越えた。<br>（ティラナス死亡／ベイダーの忠誠 +15）'; } },
        { label: '両者とも従えよう', desc: '二人とも残るが、互いの野心が高まる', run: () => { base(); t.ambition += 20; app('vader').ambition += 10; return '陛下は二人の弟子を並べた。シスの掟を破る危うい均衡が始まる。'; } },
      ];
    } },

  { id: 'mace_arrest', once: true, prio: 200, cond: () => S.res.exposure >= 100 && !S.flags.order66, portrait: 'jedi', speaker: 'ジェダイ・マスター', title: '正体露見',
    text: '「パルパティーン議長。あなたがシス卿であることは判明している。元老院の名において逮捕する」<br><br>ジェダイ・マスターたちがライトセーバーを起動した──!',
    choices: () => [
      { label: 'フォースの稲妻で応戦する', run: async () => {
        Sound.zap();
        if (S.anakin.corruption >= 70 && !S.flags.vader && S.flags.warStarted) {
          S.flags.vader = true; addApprentice('vader'); S.res.exposure = 50; hurt(15);
          return 'あわや敗北というその時、アナキンが駆け込み、ジェダイ・マスターの腕を斬り落とした。<br>陛下はマスターを窓の外へ吹き飛ばした。<b>アナキンは陛下の前に跪いた──ダース・ベイダーの誕生である。</b>';
        }
        const E = S.res.darkside + S.res.health / 4 + R(0, 40), J = 95 + R(0, 30);
        if (E >= J) { S.res.exposure = 70; S.jedi.count -= 4; hurt(25); return '陛下は四人のジェダイ・マスターを独力で葬り去った。しかし、その代償は小さくない（健康 -25）。疑念は依然として高い。'; }
        S.over = true; S.cause = 'exposed'; return null;
      } },
    ] },

  { id: 'yoda_duel', once: true, prio: 90, cond: () => S.flags.empire, portrait: 'yoda', speaker: 'グランド・マスター・ヨーダ', title: '元老院の決闘',
    text: '「暗黒卿よ、お前の支配もここまでじゃ」<br><br>小さなジェダイ・マスターが、元老院議事堂に姿を現した。',
    choices: [
      { label: '自ら迎え撃つ', desc: '暗黒面と健康が勝負を分ける', run: () => {
        Sound.zap(); const y = master('yoda');
        const E = S.res.darkside + S.res.health / 4 + R(0, 40), J = y.power + R(0, 30);
        y.found = false; y.loc = 'dagobah';
        if (E >= J) { y.power -= 10; return fx({ fear: 6 }, '激闘の末、ヨーダは手傷を負って逃走した。陛下は無傷で議場に立ち続けた（ヨーダの力 -10）。'); }
        hurt(25); return fx({ support: -5 }, '陛下は議場から叩き落とされた。辛くも命は拾ったが、ヨーダは姿を消した（健康 -25）。');
      } },
      { label: 'ロイヤル・ガードに任せて退く', desc: '恐怖 -4', run: () => { const y = master('yoda'); y.found = false; y.loc = 'dagobah'; return fx({ fear: -4 }, '近衛兵たちが盾となった。ヨーダは銀河の果てへと消えた。'); } },
    ] },

  { id: 'mustafar_duel', once: true, prio: 85, cond: () => S.flags.empire && app('vader') && master('obiwan') && master('obiwan').alive, portrait: 'vader', speaker: '侍従官スライ・ムーア', title: 'ムスタファーの決闘',
    text: 'ベイダー卿がムスタファーでオビ＝ワン・ケノービと交戦中！ 卿の危機を感じます……!',
    choices: [
      { label: '自ら救援に向かう', desc: '行幸の演出あり。ベイダーの忠誠 +15', run: async () => {
        await Cine.arrival(arrivalOpts('mustafar', 'ムスタファー', [{ who: '皇帝', text: '「……まだ生きておる。医療艇を急げ」' }]));
        const v = app('vader'); v.loyalty += 15; v.power -= 4; v.ambition -= 10;
        const o = master('obiwan'); o.found = false; o.loc = 'tatooine';
        return '陛下の到着によりベイダーは一命を取り留め、黒き鎧をまとって蘇った。<br>（ベイダーの忠誠 +15 / 野心 -10 / 力 -4）';
      } },
      { label: '弟子の力を信じて待つ', desc: 'ベイダーは重傷を負う', run: () => {
        const v = app('vader'); v.power -= 12; v.loyalty += 5; v.ambition -= 15;
        const o = master('obiwan'); o.found = false; o.loc = 'tatooine';
        return 'ベイダーは四肢を失い、溶岩に焼かれた。機械の身体で蘇った彼は、もはや陛下なしでは生きられない。<br>（ベイダーの力 -12 / 野心 -15）';
      } },
    ] },

  { id: 'rebel_alliance', once: true, prio: 70, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 2, portrait: 'rebel', speaker: '帝国保安局', title: '反乱同盟の結成',
    text: '元老院議員の一部が秘密裏に結託し、「反乱同盟」を結成したとの報告です。彼らは辺境で兵と艦を集めております。<br><br><b>反乱勢力が100に達すれば帝国は崩壊します。</b>',
    choices: [{ label: '「芽のうちに摘み取れ」', run: () => { S.rebels.active = true; S.rebels.strength = 22; return '反乱同盟との長い戦いが始まった。弟子に「反乱軍掃討」を命じ、諜報で秘密基地を探すのだ。'; } }] },

  { id: 'ds_plans', once: true, prio: 60, cond: () => S.flags.ds === 1 && S.ds.progress >= 50, portrait: 'officer', speaker: '帝国技術将校', title: '設計上の小さな懸念',
    text: '陛下、デス・スターの設計に関して一点ご報告が。排熱口の一つが反応炉に直結しております。ただ、幅わずか2メートル──戦闘機で狙えるような代物ではございません。',
    choices: [
      { label: '「塞げ。余は小さな穴も許さぬ」', desc: '財源 -80 / 建造 -10%', run: () => { S.flags.exhaustFixed = true; S.ds.progress -= 10; return fx({ credits: -80 }, '排熱口には防護シールドが追加された。'); } },
      { label: '「捨て置け。完成を急げ」', run: () => '工事は予定どおり進む。' },
    ] },

  { id: 'ds_complete', once: true, prio: 75, cond: () => S.flags.ds === 1 && S.ds.progress >= 100, portrait: 'officer', speaker: 'ターキン総督', title: 'デス・スター完成',
    text: '「陛下、究極兵器デス・スターは完全に稼働いたしました。いかなる星系も、もはや帝国に逆らうことはできますまい」',
    choices: [{ label: '「見事だ、総督」', run: () => { S.flags.ds = 2; S.flags.dsYear = S.year; return fx({ fear: 15, military: 20 }, 'デス・スターが完成した！「惑星破壊」の勅命が可能となった。'); } }] },

  { id: 'yavin_attack', once: true, prio: 80, cond: () => S.flags.ds === 2 && S.rebels.active && !S.rebels.crushed && (S.flags.planetKilled || S.year >= S.flags.dsYear + 2), portrait: 'officer', speaker: 'ターキン総督', title: 'ヤヴィンの戦い',
    text: '反乱軍が盗み出した設計図を元に、小型戦闘機の部隊でデス・スターに攻撃を仕掛けてきました！',
    choices: [{ label: '「迎え撃て」', run: async () => {
      S.flags.yavinDone = true;
      if (S.flags.exhaustFixed) { S.rebels.strength = Math.max(0, S.rebels.strength - 35); S.rebels.baseFound = true; return fx({ fear: 10 }, '排熱口は塞がれていた！ 反乱軍の攻撃は完全に失敗した（反乱勢力 -35 / 秘密基地の所在が判明）。'); }
      const v = app('vader');
      let p = 0.6 - S.res.military / 400 - (v && v.lastMission === 'rebels' ? 0.15 : 0);
      if (Math.random() < p) {
        S.flags.ds = 3; S.rebels.strength += 15; add('fear', -15); add('military', -15);
        await Cine.card([{ text: '一機の戦闘機が放った魚雷が、排熱口に吸い込まれた──', cls: '' }, { text: 'デス・スター、爆散。', cls: 'big red' }], { glow: '#ff6a00', sound: Sound.boom });
        return 'デス・スターは破壊された……（反乱勢力 +15 / 恐怖 -15 / 軍事力 -15）<br>「第二デス・スター建造」の勅命が可能となった。';
      }
      S.rebels.strength = Math.max(0, S.rebels.strength - 25); S.rebels.baseFound = true;
      return fx({ fear: 8 }, '反乱軍戦闘機隊は全滅した。デス・スターは健在だ（反乱勢力 -25）。');
    } }] },

  { id: 'luke_appears', once: true, prio: 65, cond: () => S.flags.empire && S.rebels.active && (S.flags.yavinDone || S.year >= 0), portrait: 'vader', speaker: 'ダース・ベイダー', title: 'スカイウォーカーの息子',
    text: () => app('vader') ? '「我が主よ……フォースに大きな乱れがあります。反乱軍に、強いフォースを持つ若者がいる。名はスカイウォーカー。……私の息子です」'
      : '反乱軍に、強いフォースを持つ若きジェダイが現れたとの報告です。名はルーク・スカイウォーカー。',
    choices: () => {
      const add_ = () => { S.jedi.masters.push({ id: 'luke', name: 'ルーク・スカイウォーカー', power: 62, alive: true, found: false, loc: S.rebels.base }); };
      if (!app('vader')) return [{ label: '「芽のうちに摘み取れ」', run: () => { add_(); return '新たなジェダイが標的に加わった。'; } }];
      return [
        { label: '「生け捕りにせよ。我らの側に引き込めば、強力な味方となる」', desc: '玉座の間で誘惑できる。ベイダーの野心 +8', run: () => { add_(); S.flags.lukeCapture = true; app('vader').ambition += 8; return 'ベイダーは「御意のままに」と頭を垂れた。だがその仮面の奥で、何を思うのか……。'; } },
        { label: '「始末せよ。危険の芽は残さぬ」', desc: 'ベイダーの忠誠 -5', run: () => { add_(); app('vader').loyalty -= 5; return 'ベイダーは沈黙のまま頷いた。'; } },
      ];
    } },

  { id: 'luke_throne', once: true, prio: 95, cond: () => S.flags.lukeCaptured, portrait: 'luke', speaker: 'ルーク・スカイウォーカー', title: '玉座の間',
    text: 'ベイダーに伴われ、若きジェダイが玉座の前に立った。',
    choices: [{ label: '「ようこそ、若きスカイウォーカー」', run: async () => { await lukeThrone(); return null; } }] },

  { id: 'maul_returns', once: true, prio: 60, cond: () => { const a = S.apprentices.find(x => x.id === 'maul'); return a && a.status === 'lost' && S.year >= a.back; }, portrait: 'maul', speaker: 'モール', title: '亡霊の帰還',
    text: '「……生き延びたぞ、我が師よ。憎しみが私を生かした。機械の脚でな」<br><br>両断されたはずのモールが、陛下の前に姿を現した。その眼には主への恨みも宿っている。',
    choices: () => {
      const a = S.apprentices.find(x => x.id === 'maul');
      const c = [
        { label: '再び弟子として迎え入れる', desc: '忠誠30 / 野心80の危険な弟子', run: () => { a.status = 'active'; return 'モールが帰還した。手綱を握れるかは陛下次第だ。'; } },
        { label: '「もはやお前は不要だ」と追放する', run: () => { a.status = 'dead'; return 'モールは呪詛を吐き、銀河の闇に消えた。'; } },
      ];
      const v = activeApp()[0];
      if (v) c.push({ label: `${v.short}に始末させる`, run: () => {
        if (v.power + R(0, 30) >= a.power + R(0, 30)) { a.status = 'dead'; v.loyalty += 5; return `${v.short}はモールを討ち果たした（${v.short}の忠誠 +5）。`; }
        a.status = 'dead'; v.status = 'wounded'; v.back = S.year + 1; return `${v.short}は苦戦の末モールを退けたが、深手を負った。`;
      } });
      return c;
    } },

  { id: 'heir_needed', once: true, prio: 40, cond: () => S.age >= 76 && !S.heir, ...SEC, title: '継承の問題',
    text: '陛下……恐れながら申し上げます。御身もお歳を召されました。帝国を永遠のものとするには、<b>後継者</b>をお定めにならねばなりません。<br>「弟子」の画面から、忠誠高き弟子を後継者にご指名くださいませ。',
    choices: [{ label: '「わかっておる」', run: () => null }] },

  /* ---------- ランダムイベント ---------- */
  { id: 'r_suspicion', cond: () => !S.flags.order66 && S.flags.chancellor, portrait: 'jedi', speaker: 'ジェダイ評議会', title: '評議会の疑念',
    text: 'ジェダイ評議会が、議長の権限拡大に懸念を表明しています。陛下の周囲を探っている者がいるようです。',
    choices: [
      { label: '民主主義の守護者を演じる', desc: '支持 +3 / 疑念 -6', run: () => fx({ support: 3, exposure: -6 }) },
      { label: '忠実な議員を使い圧力をかける', desc: '財源 -20 / 疑念 -12', cond: () => S.res.credits >= 20, run: () => fx({ credits: -20, exposure: -12 }) },
    ] },
  { id: 'r_assassin', cond: () => S.turn > 2, ...SEC, title: '暗殺者の影',
    text: () => S.guarded ? `暗殺者が皇宮に侵入しましたが、${app(S.guarded) ? app(S.guarded).short : '護衛'}がこれを斬り伏せました。` : '何者かが放った暗殺者が、陛下の寝所に迫っております!',
    choices: () => S.guarded && app(S.guarded) ? [{ label: '「よくやった」と褒めてつかわす', desc: '護衛の忠誠 +5', run: () => { app(S.guarded).loyalty += 5; return '弟子は誇らしげに頭を垂れた。'; } }]
      : [
        { label: 'フォースの稲妻で迎え撃つ', desc: '健康 -6 / 恐怖 +5', run: () => { Sound.zap(); hurt(6); return fx({ fear: 5, darkside: 2 }, '暗殺者は黒焦げとなって崩れ落ちた。'); } },
        { label: '近衛兵を盾にする', desc: '恐怖 -2', run: () => fx({ fear: -2 }, '近衛兵が身代わりとなった。') },
      ] },
  { id: 'r_tribute', cond: () => S.flags.chancellor, portrait: 'officer', speaker: '星系総督', title: '献上品',
    text: '辺境の星系総督が、莫大な献上品を携えて謁見を願い出ております。',
    choices: [
      { label: '受け取る', desc: '財源 +45 / 支持 -2', run: () => fx({ credits: 45, support: -2 }) },
      { label: '「その金で民を潤せ」と返す', desc: '支持 +4', run: () => fx({ support: 4 }) },
    ] },
  { id: 'r_vision', cond: () => true, portrait: 'emperor', speaker: '皇帝（内なる声）', title: 'ダークサイドの幻視',
    text: '瞑想の最中、フォースの暗黒面が未来の断片を見せた……。',
    choices: [
      { label: '幻視に身を委ねる', desc: '暗黒面 +6 / 健康 -3', run: () => { hurt(3); return fx({ darkside: 6 }); } },
      { label: '敵の動きを読み取る', desc: '諜報 +10', run: () => fx({ intel: 10 }) },
    ] },
  { id: 'r_admiral', cond: () => S.flags.empire, portrait: 'officer', speaker: '帝国艦隊', title: '提督の失態',
    text: 'ある提督が独断で艦隊を動かし、反乱軍に逃げられてしまいました。',
    choices: () => [
      ...(app('vader') ? [{ label: 'ベイダーに処分を任せる', desc: '恐怖 +6 / 軍事力 -2 / ベイダーの忠誠 +2', run: () => { Sound.zap(); app('vader').loyalty += 2; return fx({ fear: 6, military: -2 }, '提督は喉を押さえて崩れ落ちた。後任はただちに任命された。'); } }] : []),
      { label: '降格処分にとどめる', desc: '支持 +2 / 恐怖 -2', run: () => fx({ support: 2, fear: -2 }) },
    ] },
  { id: 'r_unrest', cond: () => S.flags.empire, ...SEC, title: '星系の不穏',
    text: () => `${lowestControl().name}で反帝国の暴動が起きております。`,
    choices: () => { const p = lowestControl(); return [
      { label: '軍を派遣して鎮圧', desc: '軍事力 -3 / 支配 +12 / 恐怖 +3', run: () => { p.control = Math.min(100, p.control + 12); return fx({ military: -3, fear: 3 }); } },
      { label: '放置する', desc: '反乱勢力 +5', run: () => { if (S.rebels.active) S.rebels.strength += 5; return '暴動は反乱軍の募兵につながった。'; } },
    ]; } },
  { id: 'r_budget', cond: () => S.res.credits < 50, ...SEC, title: '国庫の窮乏',
    text: '国庫が心許ない状況です。新たな税を課しましょうか。',
    choices: [
      { label: '臨時税を課す', desc: '財源 +60 / 支持 -6', run: () => fx({ credits: 60, support: -6 }) },
      { label: '倹約を命じる', desc: '財源 +20', run: () => fx({ credits: 20 }) },
    ] },
  { id: 'r_academy', cond: () => S.flags.empire, portrait: 'officer', speaker: '帝国アカデミー', title: 'アカデミー卒業式',
    text: '帝国アカデミーの卒業式に、陛下のお言葉を賜りたいとのことです。',
    choices: [
      { label: '臨席して訓示を与える', desc: '軍事力 +6 / 支持 +2', run: () => fx({ military: 6, support: 2 }) },
      { label: 'ホロ映像で済ませる', desc: '軍事力 +2', run: () => fx({ military: 2 }) },
    ] },
  { id: 'r_rivalry', cond: () => activeApp().length >= 2, ...SEC, title: '弟子たちの確執',
    text: () => { const [a, b] = activeApp(); return `${a.short}と${b.short}が激しく対立しております。シスの掟は「二人」──師と弟子のみ。互いを排除しようとする気配すら……`; },
    choices: () => { const [a, b] = activeApp(); return [
      { label: `${a.short}の肩を持つ`, desc: `${a.short}の忠誠 +8 / ${b.short}の忠誠 -8`, run: () => { a.loyalty += 8; b.loyalty -= 8; return '天秤は傾いた。'; } },
      { label: `${b.short}の肩を持つ`, desc: `${b.short}の忠誠 +8 / ${a.short}の忠誠 -8`, run: () => { b.loyalty += 8; a.loyalty -= 8; return '天秤は傾いた。'; } },
      { label: '「競い合え。強き者のみが生き残る」', desc: '両者の力 +3 / 野心 +6', run: () => { a.power += 3; b.power += 3; a.ambition += 6; b.ambition += 6; return '二人の憎悪は、力へと変わった。'; } },
    ]; } },
  { id: 'r_holocron', cond: () => S.turn > 3, ...SEC, title: 'シスのホロクロン',
    text: '古代シスのホロクロンが発見され、献上されました。',
    choices: () => [
      { label: '自ら研究する', desc: '暗黒面 +8', run: () => fx({ darkside: 8 }) },
      ...activeApp().map(a => ({ label: `${a.short}に与える`, desc: `${a.short}の力 +5 / 忠誠 +4`, run: () => { a.power += 5; a.loyalty += 4; return `${a.short}は深く感謝した。`; } })),
    ] },
  { id: 'r_immortal', cond: () => S.age >= 68, portrait: 'emperor', speaker: '皇帝（内なる声）', title: '不死の探求',
    text: '我が師プレイガスは死を欺く術を探求していた。その研究を、余が引き継ぐべきか……。',
    choices: [
      { label: 'シスの秘術を研究させる', desc: '財源 -60 / 健康 +12', cond: () => S.res.credits >= 60, run: () => { S.res.health = Math.min(maxHealth(), S.res.health + 12); return fx({ credits: -60 }, '秘術はわずかながら老いを押し留めた（健康 +12）。'); } },
      { label: '今はよい', run: () => null },
    ] },
];
