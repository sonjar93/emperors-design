'use strict';
/* ====== 静的データ ====== */
const RES_NAMES = { credits: 'クレジット', support: '支持', fear: '恐怖', military: '軍事力', intel: '諜報', darkside: '暗黒面', health: '健康', exposure: '疑念' };
const STAT_NAMES = { force: '武勇', command: '統率', politics: '政略', intrigue: '謀略', tech: '技術' };

/* 帝国時代の年代イベント用：その年（BBY は負）に達し、かつ帝国樹立から2年以上 */
function impY(y) { return !!S.flags.empire && S.year >= y && S.year >= (S.flags.empireYear ?? -99) + 2; }
const PLANETS = [
  { id: 'coruscant', name: 'コルサント', x: 470, y: 300, control: 70, theme: 'coruscant', note: '銀河の首都。元老院と皇宮を擁する。' },
  { id: 'alderaan', name: 'オルデラン', x: 395, y: 210, control: 55, theme: 'naboo', note: '平和を愛するコア惑星。ベイル・オーガナ議員の故郷。' },
  { id: 'naboo', name: 'ナブー', x: 560, y: 500, control: 50, theme: 'naboo', note: '陛下の故郷。静養すれば健康が回復する。' },
  { id: 'lothal', name: 'ロザル', x: 720, y: 455, control: 45, theme: 'forest', note: 'アウター・リムの草原惑星。帝国の工業化が進む。' },
  { id: 'jedha', name: 'ジェダ', x: 250, y: 340, control: 35, theme: 'desert', note: '聖都を擁する月。カイバー・クリスタルの産地。' },
  { id: 'scarif', name: 'スカリフ', x: 640, y: 560, control: 80, theme: 'naboo', note: '帝国の機密データ保管庫がある熱帯の惑星。' },
  { id: 'kashyyyk', name: 'キャッシーク', x: 330, y: 520, control: 25, theme: 'forest', note: 'ウーキーの森林惑星。' },
  { id: 'kessel', name: 'ケッセル', x: 190, y: 330, control: 20, theme: 'desert', note: 'スパイス鉱山。クレジットの宝庫。' },
  { id: 'hoth', name: 'ホス', x: 260, y: 130, control: 5, theme: 'ice', note: '辺境の氷の惑星。' },
  { id: 'endor', name: 'エンドア', x: 160, y: 470, control: 10, theme: 'forest', note: '辺境の森林衛星。' },
  { id: 'kamino', name: 'カミーノ', x: 800, y: 560, control: 20, theme: 'kamino', note: '嵐の海洋惑星。クローン製造の地。' },
  { id: 'geonosis', name: 'ジオノーシス', x: 850, y: 410, control: 15, theme: 'desert', note: '兵器工廠の惑星。' },
  { id: 'tatooine', name: 'タトゥイーン', x: 905, y: 480, control: 8, theme: 'desert', note: '二つの太陽が照らす砂漠の惑星。ハットの縄張り。' },
  { id: 'mustafar', name: 'ムスタファー', x: 720, y: 625, control: 30, theme: 'mustafar', note: '溶岩の惑星。シスの隠れ家。弟子たちとの密会の地。' },
  { id: 'dagobah', name: 'ダゴバ', x: 610, y: 640, control: 0, theme: 'swamp', note: '霧に包まれた沼の惑星。' },
  { id: 'yavin', name: 'ヤヴィン', x: 885, y: 165, control: 5, theme: 'forest', note: '巨大ガス惑星と、その密林の衛星。' },
];

/* ====== 人物 ======
   kind: force（シス候補）/ official（官僚・軍人）
   s: 能力（武勇・統率・政略・謀略・技術）/ susc: 暗黒面への誘惑されやすさ
   appear: 登場条件（eventOnly はイベントでのみ登場） */
const PEOPLE = {
  maul: { rank: 3, name: 'モール', darth: 'ダース・モール', kind: 'force', portrait: 'maul', s: { force: 84, command: 40, politics: 15, intrigue: 55, tech: 30 }, loyalty: 85, ambition: 25, eventOnly: true,
    bio: 'ダソミアの戦士。憎しみの化身たる暗殺者。ジェダイ狩りを何より好む。' },
  dooku: { rank: 4, name: 'ドゥークー伯爵', darth: 'ダース・ティラナス', kind: 'force', portrait: 'tyranus', s: { force: 86, command: 62, politics: 85, intrigue: 80, tech: 40 }, loyalty: 60, ambition: 55, eventOnly: true,
    bio: '元ジェダイ・マスター。気品ある策謀家で、分離主義を率いる器。' },
  ventress: { rank: 2, name: 'アサージ・ヴェントレス', darth: 'ダース・ヴェントレス', kind: 'force', portrait: 'ventress', s: { force: 74, command: 45, politics: 20, intrigue: 66, tech: 25 }, loyalty: 55, ambition: 50, susc: 0.65,
    appear: () => S.flags.chancellor && S.year >= -27, bio: 'ダソミアの暗殺者。二刀のライトセーバーを操り、裏切りに敏い。' },
  savage: { rank: 2, name: 'サヴァージ・オプレス', darth: 'ダース・オプレス', kind: 'force', portrait: 'savage', s: { force: 79, command: 30, politics: 8, intrigue: 18, tech: 10 }, loyalty: 50, ambition: 45, susc: 0.7,
    appear: () => S.flags.warStarted, bio: 'ナイトブラザーの怪力の戦士。知略には乏しい。' },
  anakin: { rank: 3, name: 'アナキン・スカイウォーカー', darth: 'ダース・ベイダー', kind: 'force', portrait: 'vader', s: { force: 95, command: 82, politics: 35, intrigue: 30, tech: 78 }, loyalty: 75, ambition: 35, eventOnly: true,
    bio: '堕ちた選ばれし者。帝国最強の執行者にして、卓越した操縦士・技術者。' },
  inquisitor: { rank: 3, name: '大尋問官', darth: 'ダース・インクイジタス', kind: 'force', portrait: 'sith', s: { force: 71, command: 45, politics: 25, intrigue: 70, tech: 30 }, loyalty: 70, ambition: 35, susc: 0.85,
    appear: () => S.flags.order66, bio: '騎士団を裏切った元ジェダイ。ジェダイ狩りの専門家。' },
  mara: { rank: 3, name: 'マラ・ジェイド', darth: 'ダース・ジェイド', kind: 'force', portrait: 'mara', s: { force: 64, command: 35, politics: 45, intrigue: 89, tech: 35 }, loyalty: 82, ambition: 30, susc: 0.8,
    appear: () => S.flags.empire && S.year >= S.flags.empireYear + 8, bio: '「皇帝の手」と呼ばれる若き密偵。陛下にのみ忠誠を誓う。' },
  luke: { rank: 2, name: 'ルーク・スカイウォーカー', darth: 'ダース・スカイウォーカー', kind: 'force', portrait: 'luke', s: { force: 88, command: 62, politics: 50, intrigue: 40, tech: 65 }, loyalty: 55, ambition: 40, eventOnly: true,
    bio: 'ベイダーの息子。暗黒面に堕ちた若き力は未知数。' },

  /* ── 正史にないオリジナルの人物（暗黒面の素質） ── */
  kaelen: { rank: 1, name: 'カエレン・ヴォス', darth: 'ダース・ヴェスパー', kind: 'force', portrait: 'sith', s: { force: 66, command: 40, politics: 35, intrigue: 72, tech: 30 }, loyalty: 60, ambition: 55, susc: 0.7,
    appear: () => S.flags.chancellor, bio: 'コルサントの下層街で育った孤児。他人の心の弱みを嗅ぎ取る。' },
  sereth: { rank: 1, name: 'セレス・ナール', darth: 'ダース・セレナ', kind: 'force', portrait: 'ventress', s: { force: 72, command: 55, politics: 25, intrigue: 50, tech: 20 }, loyalty: 58, ambition: 48, susc: 0.6,
    appear: () => S.flags.warStarted, bio: '戦災で故郷を失った傭兵。怒りがフォースを呼び覚ました。' },
  drovan: { rank: 1, name: 'ドロヴァン・クレイ', darth: 'ダース・クレイヴ', kind: 'force', portrait: 'savage', s: { force: 78, command: 35, politics: 10, intrigue: 25, tech: 15 }, loyalty: 52, ambition: 60, susc: 0.75,
    appear: () => S.flags.empire, bio: '辺境の闘技場の王者。粗暴だが膂力はモールに迫る。' },
  ilsa: { rank: 1, name: 'イルサ・モーンライト', darth: 'ダース・ノクタ', kind: 'force', portrait: 'mara', s: { force: 64, command: 30, politics: 60, intrigue: 70, tech: 45 }, loyalty: 66, ambition: 40, susc: 0.65,
    appear: () => S.flags.empire && S.year >= S.flags.empireYear + 4, bio: '没落貴族の令嬢。宮廷の陰謀に通じた静かな刃。' },
  /* ── 懐柔できるかもしれないジェダイ（失敗すると評議会に報告され疑念が増す） ── */
  tarsa: { rank: 1, name: 'タルサ・ヴェン', darth: 'ダース・ヴェネフィカ', kind: 'force', jedi: true, portrait: 'jedi', s: { force: 70, command: 50, politics: 30, intrigue: 40, tech: 35 }, loyalty: 55, ambition: 45, susc: 0.5,
    appear: () => S.flags.chancellor && !S.flags.order66, bio: 'ジェダイ騎士。評議会の頑迷さに失望している。' },
  orrin: { rank: 2, name: 'オリン・ダスク', darth: 'ダース・ダスク', kind: 'force', jedi: true, portrait: 'jedi', s: { force: 82, command: 70, politics: 45, intrigue: 35, tech: 40 }, loyalty: 50, ambition: 40, susc: 0.32,
    appear: () => S.flags.warStarted && !S.flags.order66, bio: 'ジェダイ・マスター。戦争で多くの弟子を失い、心が揺れている。' },
  kira: { rank: 1, name: 'キーラ・ソル', darth: 'ダース・ソラリス', kind: 'force', jedi: true, portrait: 'jedi', s: { force: 62, command: 35, politics: 20, intrigue: 30, tech: 50 }, loyalty: 60, ambition: 55, susc: 0.62,
    appear: () => S.flags.warStarted && !S.flags.order66, bio: 'パダワン。師を戦場で失い、力を渇望している。' },
  /* ── オリジナルの文官・軍人 ── */
  vellum: { rank: 2, name: 'ヴェラム・コード', kind: 'official', portrait: 'officer2', s: { force: 0, command: 20, politics: 68, intrigue: 50, tech: 30 }, loyalty: 70, ambition: 35,
    appear: () => true, bio: '元老院事務局の古参官僚。手続きの抜け道を知り尽くす。' },
  corvin: { rank: 2, name: 'コーヴィン・ラスク', kind: 'official', portrait: 'officer2', s: { force: 0, command: 25, politics: 72, intrigue: 45, tech: 40 }, loyalty: 64, ambition: 50,
    appear: () => S.flags.chancellor, bio: '銀行グループ出身の財務官僚。クレジットの流れを読む。' },
  tessa: { rank: 2, name: 'テッサ・ヴォルン', kind: 'official', portrait: 'officer', s: { force: 0, command: 35, politics: 40, intrigue: 76, tech: 45 }, loyalty: 72, ambition: 40,
    appear: () => S.flags.chancellor, bio: '共和国情報部の分析官。沈黙の中から真実を拾う。' },
  marek: { rank: 3, name: 'マレク・ドラヴィス', kind: 'official', portrait: 'officer', s: { force: 0, command: 74, politics: 30, intrigue: 35, tech: 45 }, loyalty: 75, ambition: 45,
    appear: () => S.flags.clonesOrdered, bio: '星系防衛軍出身の艦長。堅実な艦隊運用で知られる。' },
  brann: { rank: 2, name: 'ブラン・ハイデル', kind: 'official', portrait: 'officer2', s: { force: 0, command: 30, politics: 25, intrigue: 30, tech: 80 }, loyalty: 66, ambition: 38,
    appear: () => S.flags.warStarted, bio: 'クワット造船所の主任技師。艦の設計に生涯を捧げる。' },
  nyra: { rank: 3, name: 'ナイラ・ケステル', kind: 'official', portrait: 'officer', s: { force: 0, command: 58, politics: 70, intrigue: 55, tech: 30 }, loyalty: 60, ambition: 62,
    appear: () => S.flags.empire, bio: '辺境星系の総督。統治の手腕と野心を併せ持つ。' },
  /* ── 帝国時代の人物（正史） ── */
  kallus: { rank: 3, name: 'アレクサンドル・カラス', kind: 'official', portrait: 'officer', s: { force: 0, command: 62, politics: 35, intrigue: 74, tech: 40 }, loyalty: 72, ambition: 45,
    appear: () => S.flags.empire && S.year >= S.flags.empireYear + 3, bio: '帝国保安局（ISB）のエージェント。反乱分子の追跡に執念を燃やす。' },
  galen: { rank: 2, name: 'ゲイレン・アーソ', kind: 'official', portrait: 'officer2', s: { force: 0, command: 15, politics: 20, intrigue: 40, tech: 96 }, loyalty: 25, ambition: 10,
    eventOnly: true, bio: 'カイバー・クリスタル研究の第一人者。家族を人質に取られ、デス・スターの主任科学者にされた。' },
  pryce: { rank: 3, name: 'アリンダ・プライス', kind: 'official', portrait: 'officer2', s: { force: 0, command: 45, politics: 74, intrigue: 72, tech: 30 }, loyalty: 66, ambition: 78,
    appear: () => S.flags.empire && S.year >= S.flags.empireYear + 8, bio: 'ロザル総督。野心家で、出世のためなら手段を選ばない。' },
  motti: { rank: 4, name: 'コナン・アントニオ・モッティ', kind: 'official', portrait: 'officer', s: { force: 0, command: 64, politics: 40, intrigue: 40, tech: 45 }, loyalty: 60, ambition: 70,
    appear: () => S.flags.ds >= 1, bio: 'デス・スターの指揮官の一人。巨大兵器の力を信奉する傲岸な提督。' },
  rax: { rank: 3, name: 'ガリアス・ラックス', kind: 'official', portrait: 'officer2', s: { force: 0, command: 70, politics: 60, intrigue: 86, tech: 50 }, loyalty: 82, ambition: 88,
    appear: () => S.flags.empire && S.year >= S.flags.empireYear + 12, bio: 'ジャクー出身。陛下が密かに目をかける男。コンティンジェンシー計画を託すに足る冷酷さを持つ。' },
  veers: { rank: 3, name: 'マクシミリアン・ヴィアーズ', kind: 'official', portrait: 'officer', s: { force: 0, command: 78, politics: 30, intrigue: 35, tech: 55 }, loyalty: 84, ambition: 35,
    appear: () => S.flags.empire && S.year >= S.flags.empireYear + 14, bio: '地上軍の将軍。AT-ATを駆る機甲戦の名手。' },
  sloane: { rank: 3, name: 'レイ・スローネ', kind: 'official', portrait: 'officer', s: { force: 0, command: 80, politics: 55, intrigue: 50, tech: 45 }, loyalty: 80, ambition: 50,
    appear: () => S.flags.empire && S.year >= S.flags.empireYear + 15, bio: 'スター・デストロイヤーの艦長。冷静で有能な、帝国の次代を担う士官。' },
  ozzel: { rank: 4, name: 'ケンダル・オゼル', kind: 'official', portrait: 'officer', s: { force: 0, command: 42, politics: 45, intrigue: 25, tech: 30 }, loyalty: 82, ambition: 40,
    appear: () => S.flags.empire && S.year >= S.flags.empireYear + 16, bio: '艦隊提督。忠実だが鈍重。' },
  reva: { rank: 2, name: '第三の姉妹リーヴァ', darth: '第三の姉妹リーヴァ', kind: 'force', portrait: 'sith', s: { force: 74, command: 45, politics: 20, intrigue: 72, tech: 30 }, loyalty: 45, ambition: 80, susc: 0.9,
    appear: () => S.flags.inquisitors && S.flags.empire && S.year >= S.flags.empireYear + 8, bio: 'オーダー66の生き残りの若者が尋問官になった。大尋問官の座を狙い、ベイダーへの復讐を胸に秘める。' },
  rampart: { rank: 4, name: 'エドモン・ランパート', kind: 'official', portrait: 'officer', s: { force: 0, command: 60, politics: 55, intrigue: 70, tech: 40 }, loyalty: 70, ambition: 75,
    eventOnly: true, bio: '帝国海軍の中将。クローンに代わる新兵制度「ウォー＝マントル計画」の推進者。' },
  tagge: { rank: 4, name: 'カシオ・タッグ', kind: 'official', portrait: 'officer2', s: { force: 0, command: 82, politics: 60, intrigue: 55, tech: 50 }, loyalty: 74, ambition: 70,
    eventOnly: true, bio: '名門タッグ家の将軍。単一兵器への依存を戒める現実主義者。' },
  krell: { rank: 3, name: 'ポング・クレル', darth: 'ダース・クレル', kind: 'force', portrait: 'jedi', s: { force: 72, command: 70, politics: 20, intrigue: 60, tech: 30 }, loyalty: 40, ambition: 85, susc: 0.9,
    eventOnly: true, bio: '四本腕のベサリスク族のジェダイ・マスター。ジェダイの敗北を予見し、密かに暗黒面へ傾いている。' },
  amedda: { rank: 4, name: 'マス・アメダ', kind: 'official', portrait: 'amedda', s: { force: 0, command: 20, politics: 78, intrigue: 55, tech: 20 }, loyalty: 82, ambition: 30,
    appear: () => true, bio: '元老院の重鎮。陛下の忠実な代弁者。' },
  pestage: { rank: 4, name: 'サテ・ペステージ', kind: 'official', portrait: 'officer2', s: { force: 0, command: 25, politics: 82, intrigue: 74, tech: 20 }, loyalty: 58, ambition: 72,
    appear: () => true, bio: '野心的な側近。有能だが油断ならない。' },
  tarkin: { rank: 3, name: 'ウィルハフ・ターキン', kind: 'official', portrait: 'tarkin', s: { force: 0, command: 86, politics: 70, intrigue: 65, tech: 50 }, loyalty: 70, ambition: 62,
    appear: () => S.flags.chancellor, bio: '冷徹な軍人。恐怖による統治（ターキン・ドクトリン）を唱える。' },
  yularen: { rank: 3, name: 'ウルフ・ユラーレン', kind: 'official', portrait: 'officer', s: { force: 0, command: 62, politics: 40, intrigue: 80, tech: 40 }, loyalty: 86, ambition: 18,
    appear: () => S.flags.warStarted, bio: '実直な艦長にして情報将校。' },
  krennic: { rank: 3, name: 'オーソン・クレニック', kind: 'official', portrait: 'krennic', s: { force: 0, command: 50, politics: 45, intrigue: 40, tech: 88 }, loyalty: 55, ambition: 80,
    appear: () => S.flags.warStarted, bio: '兵器開発の鬼才。出世欲が強い。' },
  isard: { rank: 3, name: 'アーマンド・アイサード', kind: 'official', portrait: 'officer', s: { force: 0, command: 40, politics: 55, intrigue: 87, tech: 30 }, loyalty: 76, ambition: 45,
    appear: () => S.flags.empire, bio: '帝国諜報部の冷酷な長。' },
  jerjerrod: { rank: 2, name: 'ティアン・ジャージャロッド', kind: 'official', portrait: 'officer', s: { force: 0, command: 40, politics: 35, intrigue: 25, tech: 73 }, loyalty: 76, ambition: 25,
    appear: () => S.flags.empire, bio: '大規模建造の現場を仕切る技術将校。' },
  thrawn: { rank: 4, name: 'スローン', kind: 'official', portrait: 'thrawn', s: { force: 0, command: 98, politics: 66, intrigue: 90, tech: 60 }, loyalty: 64, ambition: 40,
    appear: () => S.flags.empire && S.year >= S.flags.empireYear + 5, bio: '異星人の天才戦略家。敵の芸術から思考を読む。' },
  piett: { rank: 2, name: 'ファーマス・ピエット', kind: 'official', portrait: 'officer', s: { force: 0, command: 73, politics: 35, intrigue: 30, tech: 45 }, loyalty: 88, ambition: 15,
    appear: () => S.flags.empire && S.year >= S.flags.empireYear + 7, bio: '堅実な艦隊士官。忠誠心に厚い。' },
};
const NEW_SITH = [['ダース・ヴォラス', 'ヴォラス'], ['ダース・ケイリス', 'ケイリス'], ['ダース・ナイヒル', 'ナイヒル'], ['ダース・グレイヴ', 'グレイヴ']];

/* ====== 階級 ======
   皇帝以外の人物は階級を持つ。階級ごとに護衛の上限が決まり、最高位（ベイダーが最終的に就いた最高司令官）は直属部隊を持てる。
   日々の働きと任務の成果で功績を積むと自動で昇進する（最高位だけは皇帝の任命による）。 */
const RANKS = {
  republic: ['無位', '補佐官', '上級補佐官', '顧問', '上級顧問', '筆頭顧問', '議長の右腕'],
  empire: ['無位', '士官', '佐官', '将官', '提督・モフ', '大提督・グランド・モフ', '最高司令官'],
  guards: [0, 0, 0, 0, 0, 4, 6],          // ロイヤル・ガード（名のある近衛兵）：大提督・グランドモフ以上のみ
  escort: [0, 0, 0, 2, 3, 0, 0],          // 将官＝トルーパー2名、提督＝精鋭トルーパー3名（自動で配される）
  limit: [null, null, null, null, 12, 5, null],   // 階級ごとの定員（最高司令官は陛下が任じる限り上限なし）
  merit: [0, 8, 18, 30, 45, 65, null],
  TOP: 6, AUTO_MAX: 5,
};

/* ====== 右腕への委任（大まかな目的） ====== */
const GOALS = {
  power: { name: '権力の掌握', stat: 'politics', desc: '支持を集め、議長・帝国への道を整える', mission: () => !S.flags.warStarted && act('dooku') ? 'separatists' : 'politics' },
  jedi: { name: 'ジェダイの根絶', stat: 'intrigue', desc: 'ジェダイを探り、狩り立てる', mission: () => 'hunt' },
  rebels: { name: '反乱の鎮圧', stat: 'command', desc: '反乱軍を掃討し、基地を探す', mission: () => S.rebels.active && !S.rebels.crushed ? 'rebels' : 'intel' },
  stability: { name: '安定統治と外交', stat: 'politics', desc: '諸勢力との関係と星系の支配を固める', mission: () => 'conquer' },
  military: { name: '軍備の増強', stat: 'command', desc: '軍事力と陛下の直属部隊を増やす', mission: () => S.flags.warStarted && !S.flags.warEnded ? 'war' : 'conquer' },
  wealth: { name: '国庫の充実', stat: 'politics', desc: 'クレジットを集める', mission: () => 'politics' },
};

/* ====== 帝国の部署（陛下が自ら設計する） ======
   目的は複数選べる。数が多いほど力は分散する。st は長官の能力のうち効く能力 */
const DEPT_PURPOSES = {
  isd: { cat: '軍事', name: 'スター・デストロイヤーの補充', st: 'command', desc: '最新鋭のスター・デストロイヤーを配備（艦隊戦力）', run: m => { const d = bestDesign('sd'); if (!d) { add('military', 2); return '配備できる艦がない（軍事力 +2）'; } const n = Math.max(1, Math.round(m * 1.5)); d.count += n; add('military', 1); return `${d.name} +${n}隻を配備`; } },
  xyston: { cat: 'シス', name: 'シス・エターナルの造船', st: 'tech', desc: 'エグゼゴルでファイナル・オーダー艦隊（帝国とは別の艦隊）を建造する', run: m => { if (!S.exegol.started) return 'エグゼゴル計画が始まっていない'; const F = ensureFO(); if (F.revealed) return ''; const k = Math.round(m * 5) + 2; F.fleet = Math.min(100, F.fleet + k); return `ファイナル・オーダー艦隊 +${k}%（${F.fleet}%）`; } },
  unknown: { cat: 'シス', name: '未知領域の開拓', st: 'command', desc: '未知領域に帝国とは別の拠点と兵を育てる（のちのファースト・オーダー）', run: m => { if (!S.exegol.started && !S.flags.exile) return 'エグゼゴル計画が始まっていない'; const F = ensureFO(); const k = Math.round(m * 4) + 2; F.first = Math.min(100, F.first + k); return `未知領域の戦力 +${k}（${F.first}）`; } },
  navy: { cat: '軍事', name: '宇宙軍の自動増強', st: 'command', desc: '最新鋭のスター・デストロイヤー・TIE・（設計があれば）スーパー・スター・デストロイヤーを自動で発注・配備する', run: m => {
    { const f = fiscalOutlook(); if (f.inc - f.exp < 0 && S.res.credits < 250) { add('military', 1); return '国庫に余裕がないため、新たな発注は控えた（年の収支が黒字になれば再開）'; } }
    const out = [], sd = bestDesign('sd'), ft = bestDesign('fighter'), ssd = bestDesign('ssd');
    if (sd) { const n = Math.max(1, Math.round(m * 2)); sd.count += n; out.push(`${sd.name.replace(/スター・デストロイヤー/, 'SD')} +${n}`); }
    if (ft) { const n = Math.max(2, Math.round(m * 5)); ft.count += n; out.push(`${ft.name.replace(/スターファイター/, '')} +${n}個中隊`); }
    if (ssd && Math.random() < 0.12 + m * 0.12 && ssd.count < 6) { ssd.count += 1; out.push(`★${ssd.name.replace(/スーパー・スター・デストロイヤー/, 'SSD')} +1`); }
    add('military', 1); return out.length ? '艦隊配備：' + out.join('・') : '配備できる艦がない（軍事力 +1）'; } },
  army: { cat: '軍事', name: '地上軍の自動増強', st: 'command', desc: 'ストームトルーパーを募り、AT-AT・AT-STを製造・配備する（陛下の地上部隊）', run: m => {
    { const f = fiscalOutlook(); if (f.inc - f.exp < 0 && S.res.credits < 250) { add('military', 1); return '国庫に余裕がないため、増強は控えた（年の収支が黒字になれば再開）'; } }
    const w = walkers(), cap = walkerCap(), t = Math.round(m * 12) + 5;
    const before = troopsOf('emperor'); if (troopCap('emperor')) S.troops.emperor = Math.min(troopCap('emperor'), before + t);
    const st = Math.min(cap.atst - w.atst, Math.round(m * 3) + 1), at = Math.min(cap.atat - w.atat, Math.round(m * 1.2) + (Math.random() < 0.5 ? 1 : 0));
    if (st > 0) w.atst += st; if (at > 0) w.atat += at; add('military', 1);
    return `兵 +${troopsOf('emperor') - before}${st > 0 ? `・AT-ST +${st}` : ''}${at > 0 ? `・AT-AT +${at}` : ''}（兵 ${troopsOf('emperor')}・AT-AT ${w.atat}・AT-ST ${w.atst}）`; } },
  expand: { cat: '軍事', name: '兵の拡充', st: 'command', desc: '兵を募る（軍事力・陛下の直属部隊）', run: m => { const k = Math.round(m * 2) + 1, t = Math.round(m * 4); add('military', k); if (troopCap('emperor')) S.troops.emperor = Math.min(troopCap('emperor'), troopsOf('emperor') + t); return `兵の拡充（軍事力 +${k}${troopCap('emperor') ? `・直属部隊 +${t}` : ''}）`; } },
  quality: { cat: '軍事', name: '兵の質向上', st: 'command', desc: '訓練で精強に（総攻撃・護衛の質）', run: m => { const k = Math.max(1, Math.round(m * 2)); S.quality = Math.min(60, (S.quality || 0) + k); return `兵の練度 +${k}（${S.quality}）`; } },
  security: { cat: '軍事', name: '要人警護', st: 'command', desc: '陛下・最高司令官・グランドモフらの警備を固める（刺客・謀反に強く）', run: m => `要人警護（警備の力 ${Math.round(m * 10)}）` },
  rebels: { cat: '軍事', name: '反乱軍の掃討', st: 'command', desc: '反乱勢力を削り、基地を探す', run: m => { if (!S.rebels.active || S.rebels.crushed) { add('military', 1); return '掃討すべき反乱軍がいない（演習：軍事力 +1）'; } const k = Math.round(m * 3) + 1; S.rebels.strength = Math.max(0, S.rebels.strength - k); let t = `反乱勢力 -${k}`; if (!S.rebels.baseFound && Math.random() < m / 5) { S.rebels.baseFound = true; t += `・★基地（${planetName(S.rebels.base)}）を発見`; } return t; } },
  garrison: { cat: '軍事', name: '星系の駐留・制圧', st: 'command', desc: '最も不安定な星系に兵を置く（支配）', run: m => { const pl = lowestControl(), k = Math.round(m * 7) + 2; pl.control = Math.min(100, pl.control + k); S.rebels.anger = Math.max(0, S.rebels.anger - 1); return `${pl.name}の支配 +${k}`; } },
  propaganda: { cat: '政治', name: '宣伝・プロパガンダ', st: 'politics', desc: '帝国への支持を集める', run: m => { const k = Math.round(m * 3) + 1; add('support', k); return `支持 +${k}`; } },
  tax: { cat: '財政', name: '徴税', st: 'politics', desc: '星系から税を集める', run: m => { const k = Math.round(m * 22) + 8; add('credits', k); return `クレジット +${k}`; } },
  diplomacy: { cat: '政治', name: '諸勢力との交渉', st: 'politics', desc: '最も関係の悪い勢力との関係改善', run: m => { const f = S.factions.slice().sort((a, b) => a.rel - b.rel)[0], k = Math.round(m * 6) + 2; f.rel = clamp100(f.rel + k); return `${f.name}との関係 +${k}`; } },
  trade: { cat: '財政', name: 'ハイパースペース航路の通行税', st: 'politics', desc: '交易路を押さえて通行税を取る（星系の支配が高いほど多い）', run: m => { const avg = livePlanets().reduce((t, p) => t + p.control, 0) / Math.max(1, livePlanets().length); const k = Math.round(m * 10 + avg / 6); add('credits', k); return `通行税 +${k}`; } },
  mining: { cat: '財政', name: '資源採掘（ケッセルのスパイスなど）', st: 'tech', desc: '鉱山惑星を掘り尽くす（大きく稼ぐが反乱の怒り↑）', run: m => { const k = Math.round(m * 18) + 6; add('credits', k); S.rebels.anger += 1; const pl = lowestControl(); pl.control = Math.max(0, pl.control - 2); return `採掘 +${k}・反乱の怒り +1`; } },
  industry: { cat: '財政', name: '軍需産業との契約（クワット造船所など）', st: 'politics', desc: '艦艇の建造費を下げる（最大30%引き）', run: m => { S.shipDiscount = Math.min(30, (S.shipDiscount || 0) + Math.max(1, Math.round(m * 4))); rel('kuat', 2); return `建造費 ${S.shipDiscount}%引き・クワットとの関係 +2`; } },
  bank: { cat: '財政', name: '国庫の運用（帝国銀行）', st: 'intrigue', desc: '蓄えたクレジットを運用して利子を得る', run: m => { const k = Math.min(60, Math.round(S.res.credits * 0.06 * m)); add('credits', k); return `運用益 +${k}`; } },
  intel: { cat: '諜報', name: '諜報網の拡充', st: 'intrigue', desc: '諜報を高める', run: m => { const k = Math.round(m * 4) + 1; add('intel', k); return `諜報 +${k}`; } },
  jedi: { cat: '諜報', name: 'ジェダイ狩り', st: 'intrigue', desc: '残党を狩る（捕虜を得ることも）', run: m => { if (!S.flags.order66 || S.jedi.count <= 0) { add('intel', 1); return '狩るべきジェダイはいない（諜報 +1）'; } const k = Math.min(S.jedi.count, Math.round(m * 3) + 1), c = Math.round(k * R(10, 30) / 100); S.jedi.count -= k; S.captives += c; return `ジェダイ残党を摘発：死亡${k - c}・捕虜${c}`; } },
  informants: { cat: '諜報', name: '反乱分子の摘発', st: 'intrigue', desc: '密告網で反乱の芽を摘む（反乱の怒り・恐怖）', run: m => { const k = Math.round(m * 3) + 1; S.rebels.anger = Math.max(0, S.rebels.anger - k); add('fear', 1); return `反乱の怒り -${k}・恐怖 +1`; } },
  superweapon: { cat: '技術', name: '超兵器の開発', st: 'tech', desc: 'デス・スターの建造を早める', run: m => { const k = Math.round(m * 6) + 2; if (S.flags.ds === 1) { S.ds.progress = Math.min(100, S.ds.progress + k); return `デス・スター建造 +${k}%`; } if (S.flags.ds2 === 1) { S.ds2.progress = Math.min(100, S.ds2.progress + k); return `第二デス・スター建造 +${k}%`; } add('military', 1); return '建造中の超兵器がない（軍事力 +1）'; } },
  design_sd: { cat: '技術', name: 'スター・デストロイヤーの設計', st: 'tech', desc: '新型艦を試作（既存艦を上回れば新型として報告）', run: m => researchShip('sd', m) },
  design_ssd: { cat: '技術', name: 'スーパー・スター・デストロイヤーの設計', st: 'tech', desc: '超巨大旗艦を設計する（難しい）', run: m => researchShip('ssd', m) },
  design_fighter: { cat: '技術', name: 'スターファイターの設計', st: 'tech', desc: 'TIEなど新型機を試作', run: m => researchShip('fighter', m) },
  design_shuttle: { cat: '技術', name: 'シャトルの設計', st: 'tech', desc: '皇帝・要人の専用シャトルを試作', run: m => researchShip('shuttle', m) },
  research: { cat: '技術', name: '兵器研究', st: 'tech', desc: 'TIE・新兵器の研究（軍事力・練度）', run: m => { const k = Math.round(m * 2) + 1; add('military', k); S.quality = Math.min(60, (S.quality || 0) + 1); return `軍事力 +${k}・練度 +1`; } },
  darkside: { cat: 'シス', name: '暗黒面の研究', st: 'force', desc: 'シスの秘儀を探る（暗黒面）', run: m => { const k = Math.round(m * 2) + 1; add('darkside', k); return `暗黒面 +${k}`; } },
  eternal: { cat: 'シス', name: 'シス・エターナルの支援', st: 'force', desc: 'エグゼゴルの器づくりを早める', run: m => { if (!S.exegol.started || S.exegol.progress >= 100) { add('darkside', 1); return '支援すべき計画がない（暗黒面 +1）'; } const k = Math.round(m * 5) + 2; S.exegol.progress = Math.min(100, S.exegol.progress + k); return `不死の器 +${k}%`; } },
  prison: { cat: '統治', name: '帝国刑務所の強制労働', st: 'intrigue', desc: 'ナーキーナ5のような刑務所で囚人を働かせる（クレジット・反乱の怒り↑）', run: m => { const k = Math.round(m * 12) + 4; add('credits', k); S.rebels.anger += 2; if (S.flags.ds === 1) S.ds.progress = Math.min(100, S.ds.progress + 1); return `囚人労働 +${k}・反乱の怒り +2`; } },
  fear: { cat: '統治', name: '恐怖による統治', st: 'intrigue', desc: '恐怖で星系を縛る（恐怖↑・支持↓）', run: m => { const k = Math.round(m * 3) + 1; add('fear', k); add('support', -1); return `恐怖 +${k}・支持 -1`; } },
};
const DEPT_PRESETS = [
  { name: '帝国宇宙軍', purposes: ['navy', 'rebels'] },
  { name: '帝国地上軍', purposes: ['army', 'garrison'] },
  { name: '帝国軍統合補給本部', purposes: ['navy', 'army'] },
  { name: 'ストームトルーパー兵団', purposes: ['quality', 'security'] },
  { name: '帝国保安局（ISB）', purposes: ['informants', 'intel'] },
  { name: '帝国情報部', purposes: ['intel', 'rebels'] },
  { name: '尋問官部隊', purposes: ['jedi'] },
  { name: '帝国宣伝局（コンプノア）', purposes: ['propaganda'] },
  { name: '帝国財務院', purposes: ['tax', 'trade'] },
  { name: '帝国資源開発局', purposes: ['mining', 'industry'] },
  { name: '帝国刑務局', purposes: ['prison', 'informants'] },
  { name: '帝国艦艇設計局', purposes: ['design_sd', 'design_fighter'] },
  { name: '特務設計班（旗艦）', purposes: ['design_ssd', 'design_shuttle'] },
  { name: '先端兵器研究部', purposes: ['superweapon', 'research'] },
  { name: '帝国諮問院（シス）', purposes: ['darkside', 'eternal'] },
  { name: 'シス・エターナル', purposes: ['xyston', 'eternal'] },
  { name: '未知領域開拓団', purposes: ['unknown', 'xyston'] },
];
/* ====== 艦艇 ======
   能力値：火力・装甲・速度。総合＝火力＋装甲×0.8＋速度×0.4。研究で既存の最高を上回ったときだけ新型として報告される */
const SHIP_CATS = {
  sd: { name: 'スター・デストロイヤー', unit: '隻', scale: 1, maxOrder: 20 },
  ssd: { name: 'スーパー・スター・デストロイヤー', unit: '隻', scale: 1, maxOrder: 3 },
  fighter: { name: 'スターファイター', unit: '個中隊', scale: 0.15, maxOrder: 40 },
  shuttle: { name: 'シャトル', unit: '機', scale: 0, maxOrder: 6 },
};
const SHIP_BASE = {
  theta: { cat: 'shuttle', name: 'シータ級シャトル', atk: 4, def: 22, spd: 50, cost: 6, months: 2 },
  venator: { cat: 'sd', name: 'ヴェネター級スター・デストロイヤー', atk: 45, def: 45, spd: 50, cost: 45, months: 6 },
  arc170: { cat: 'fighter', name: 'ARC-170スターファイター', atk: 22, def: 18, spd: 55, cost: 6, months: 2 },
  isd1: { cat: 'sd', name: 'インペリアル級スター・デストロイヤー Mk.Ⅰ', atk: 60, def: 60, spd: 40, cost: 60, months: 8 },
  tie1: { cat: 'fighter', name: 'TIEファイター Mk.Ⅰ', atk: 24, def: 6, spd: 85, cost: 5, months: 2 },
  lambda1: { cat: 'shuttle', name: 'ラムダ級シャトル Mk.Ⅰ', atk: 6, def: 30, spd: 45, cost: 8, months: 2 },
  ssd1: { cat: 'ssd', name: 'エグゼクター級スーパー・スター・デストロイヤー Mk.Ⅰ', atk: 260, def: 240, spd: 15, cost: 420, months: 24 },
};

/* 疑念が高まると、ジェダイ・マスターが陛下を討ちに来る */
function jediStrikeEvent() {
  const m = S.jedi.masters.find(x => x.alive && x.id === 'yoda') || S.jedi.masters.find(x => x.alive);
  const name = m ? m.name : 'メイス・ウィンドゥ', pow = m ? Math.max(m.power || 80, 75) : 80;
  return { id: 'jedi_strike', portrait: m && m.id === 'yoda' ? 'yoda' : 'jedi', speaker: name, title: 'ジェダイの刺客',
    text: `夜半、執務室の扉が音もなく開いた。<br>「パルパティーン。そなたの周りに暗黒面の影が濃すぎる。……確かめに来た」<br><br>ジェダイ・マスター<b>${name}</b>が、ライトセーバーの柄に手をかけている。（疑念 ${S.res.exposure}）`,
    choices: () => {
      const c = [
        { label: 'フォースの稲妻で討ち果たす', desc: '稲妻ミニゲーム＋暗黒面＋近衛兵の力', run: async () => {
          const ls = await MG.lightning({ foe: name, portrait: m && m.id === 'yoda' ? 'yoda' : 'jedi', title: 'ジェダイの刺客を迎え撃つ' });
          const E = S.res.darkside + S.res.health / 4 + guardPower('emperor') / 12 + (ls - 0.5) * 60 + R(0, 40), A = pow + R(0, 40);
          if (E >= A + 15 && m) { m.alive = false; add('fear', 4); add('exposure', 4); guardLoss('emperor', 1); return `${name}は稲妻に倒れた。亡骸は闇に消えたが、評議会は姿を消したマスターを捜し始めた（疑念 +4）。`; }
          if (E >= A) { add('exposure', 2); guardLoss('emperor', 1); return `${name}は深手を負って退いた。証拠は残らなかった（疑念 +2）。`; }
          hurt(35); add('exposure', 8); guardLoss('emperor', 2); return `激闘の末、${name}は去った。陛下は深手を負った（健康 -35・疑念 +8）。`;
        } },
        { label: '善良な議員を演じ、言いくるめる', desc: `政略と諜報で疑いを逸らす（成功すれば疑念 -15）`, run: () => {
          const p = clampP(0.25 + S.res.intel / 250 + (holder('vice') ? holder('vice').s.politics / 400 : 0) - (S.res.exposure - 60) / 200);
          if (Math.random() < p) { add('exposure', -15); return `「……杞憂であったか」${name}は去った（成功率 ${Math.round(p * 100)}%・疑念 -15）。`; }
          hurt(25); add('exposure', 6); return `見抜かれた！ 斬りかかられ、近衛兵が割って入る間に陛下は傷を負った（成功率 ${Math.round(p * 100)}%・健康 -25・疑念 +6）。`;
        } },
      ];
      const ap = apprentice();
      if (ap && ap.status === 'active') c.push({ label: `${dn(ap)}を呼び、迎え撃たせる`, desc: `武勇 ${ap.s.force} 対 ${pow}`, run: () => {
        if (ap.s.force + R(0, 40) >= pow + R(0, 30)) { if (m) m.alive = false; add('exposure', 4); return `${dn(ap)}が${name}を討ち取った（疑念 +4）。`; }
        if (guardsOf(ap.id).length) { const n = guardLoss(ap.id, 1); ap.status = 'wounded'; ap.back = S.year + 1; add('exposure', 8); return `${dn(ap)}は敗れたが、護衛の${n}が身代わりとなった。${name}は去った（疑念 +8）。`; }
        kill(ap); add('exposure', 8); return `✝ ${dn(ap)}は${name}に斬られた……（疑念 +8）。`;
      } });
      return c;
    } };
}

const OFFICER_A = ['アーデン', 'ブレン', 'カシア', 'ドレイヴ', 'エリン', 'ファロウ', 'ガレス', 'ヘルナ', 'イゾルデ', 'ジャレク', 'ケイラン', 'リオラ', 'マルコン', 'ネレス', 'オーヴェル', 'ペラン', 'クィント', 'ローワン', 'セヴラ', 'トラヴェン'];
const OFFICER_B = ['ヴォス', 'ケイル', 'ドラン', 'マルヴェス', 'ソーン', 'レイク', 'ヴァレン', 'クロウ', 'ハスク', 'ベルン', 'ストラード', 'イェガー'];

/* 捕虜から尋問官に転じた者のうち、特に素質のある者 */
const INQ_NAMES = [['第二の姉妹', 'ダース・セカンダ'], ['第五の兄弟', 'ダース・クインタス'], ['第七の姉妹', 'ダース・セプティマ'], ['第八の兄弟', 'ダース・オクタヴス'], ['第九の姉妹', 'ダース・ノヴェナ']];

/* ====== 史実のパルパティーン（正史） ======
   ゲームの中で陛下が同じことを成したかを照らし合わせる */
const CANON = [
  { y: -32, t: 'ナブー危機を仕組み、同情票で最高議長に就任', ok: () => S.flags.chancellorRoute === 'vote', alt: () => S.flags.chancellor },
  { y: -32, t: '弟子ダース・モールをナブーへ放つ', ok: () => S.flags.nabooCrisis && P('maul').status !== 'active' || S.seen.naboo_jedi },
  { y: -22, t: 'ドゥークー伯爵（ティラナス）を弟子とし、分離主義を率いさせる', ok: () => P('dooku').wasApprentice, alt: () => P('dooku').role },
  { y: -22, t: 'カミーノのクローン軍を接収し、クローン戦争を起こす', ok: () => S.flags.warStarted, alt: () => S.flags.clonesOrdered },
  { y: -22, t: '非常時大権を手にする', ok: () => S.flags.emergency },
  { y: -19, t: 'アナキンを堕としダース・ベイダーとする', ok: () => S.flags.vader },
  { y: -19, t: 'オーダー66を発令し、ジェダイを粛清', ok: () => S.flags.order66 },
  { y: -19, t: '演説によって銀河帝国を宣言', ok: () => S.flags.empireRoute === 'speech', alt: () => S.flags.empire },
  { y: -19, t: 'ベイダーに帝国の高位を与え、皇帝の執行者とする', ok: () => { const v = P('anakin'); return v.role && v.rank >= RANKS.TOP; } },
  { y: -18, t: '尋問官を組織し、ジェダイの生き残りを狩る', ok: () => S.flags.inquisitors },
  { y: -18, t: 'ロイヤル・ガードに身辺を守らせる', ok: () => S.flags.empire && guardsOf('emperor').length >= 6 },
  { y: -32, t: 'エリアドゥの通商サミットでヴァローラムを孤立させる', ok: () => S.flags.valorumWeak },
  { y: -32, t: 'サイフォ＝ディアスを始末し、アーカイブからカミーノを消す', ok: () => S.flags.kaminoErased },
  { y: -32, t: 'クローンに行動抑制バイオチップを埋め込ませる', ok: () => S.flags.inhibitorChips },
  { y: -24, t: 'ドゥークーのラクサスの演説で分離主義運動を起こす', ok: () => S.seen.raxus_speech },
  { y: -22, t: 'アミダラ議員の暗殺未遂を仕組み、クローン軍を「発見」させる', ok: () => S.seen.military_creation },
  { y: -21, t: 'ジロ・ビーストのクローンを密かに造らせる', ok: () => S.flags.zilloClone },
  { y: -20, t: 'ポング・クレルを寝返らせる', ok: () => P('krell') && P('krell').status === 'active' },
  { y: -19, t: 'インターギャラクティック銀行グループを議長の監督下に置く', ok: () => S.flags.igbc },
  { y: -19, t: 'コルサントの戦いで誘拐され、ドゥークーを斬らせる', ok: () => S.seen.coruscant_battle },
  { y: -19, t: 'クローン兵をストームトルーパー（徴兵）に置き換え、帝国アカデミーを開く', ok: () => S.flags.conscription },
  { y: -19, t: '元老院議員の一斉逮捕', ok: () => S.seen.senate_arrests },
  { y: -19, t: 'ジェダイ・テンプルをインペリアル・パレスに造り変える', ok: () => S.flags.palace },
  { y: -19, t: 'チェーンコードの義務化と帝国クレジットへの切り替え', ok: () => S.flags.chainCodes },
  { y: -18, t: 'カミーノ攻撃。ランパートを失脚させ、帝国防衛徴兵法案を通す', ok: () => S.flags.kaminoAttack },
  { y: -18, t: 'モン・カラを侵略・占領する', ok: () => S.flags.monCalaOccupied },
  { y: -18, t: 'イラムでカイバー採掘（天体パワー・プロジェクト）', ok: () => S.flags.ilumMining },
  { y: -18, t: 'タンティス基地のネクロマンサー計画', ok: () => S.flags.necromancer },
  { y: -14, t: 'ターキンをグランド・モフに任じ、ターキン・ドクトリンを採る', ok: () => S.flags.tarkinDoctrine },
  { y: -19, t: 'クロスヘアーの精鋭分隊にバッド・バッチを追わせる', ok: () => S.seen.bad_batch },
  { y: -19, t: 'ヴェイダーにジョカスタ・ヌーを粛清させる', ok: () => S.seen.jedi_archives },
  { y: -17, t: 'ヒーロー・ツインズでスーパーレーザーを試射', ok: () => S.seen.hero_twins },
  { y: -17, t: 'ターキンのセイリエント戦役', ok: () => S.seen.salient },
  { y: -14, t: 'ヴェイダーにムスタファーの城を築かせる', ok: () => S.seen.vader_castle },
  { y: -14, t: 'スローンを帝国アカデミーに入れる', ok: () => S.seen.thrawn_found },
  { y: -11, t: 'ゴース紛争。スローネがヴィディアンを止める', ok: () => S.seen.gorse },
  { y: -10, t: 'ミンバン戦役', ok: () => S.seen.mimban },
  { y: -10, t: 'カルグルーンの蜂起', ok: () => S.seen.kalgroon },
  { y: -10, t: 'ヴァンドアとケッセルのコアクシウム強奪', ok: () => S.seen.vandor_coaxium },
  { y: -9, t: 'デス・スターをスカリフへ移す', ok: () => S.seen.ds_to_scarif },
  { y: -9, t: '第三の姉妹の策でオビ＝ワンをおびき出す', ok: () => S.seen.leia_kidnap },
  { y: -9, t: 'ヒドゥン・パスの殲滅', ok: () => S.seen.hidden_path },
  { y: -9, t: 'ジェダの襲撃とタナロー', ok: () => S.seen.tanalor },
  { y: -7, t: 'ラサン包囲戦', ok: () => S.seen.lasan },
  { y: -6, t: 'ジェルーカンの採掘', ok: () => S.seen.jelucan },
  { y: -6, t: 'ガー・サクソンがマンダロア総督となる', ok: () => S.seen.mandalore_saxon },
  { y: -5, t: 'スペルハウスでクリーガーを罠にかける', ok: () => S.seen.kreegyr },
  { y: -5, t: 'フェリックスの事件', ok: () => S.seen.ferrix },
  { y: -5, t: 'ナーキーナ5の脱獄', ok: () => S.seen.narkina5 },
  { y: -5, t: 'ロザルのスペクターズ', ok: () => S.seen.spectres },
  { y: -5, t: 'インペリアルⅡ級スター・デストロイヤーの完成', ok: () => S.seen.isd2 },
  { y: -4, t: 'ムスタファーの戦闘と大尋問官の死', ok: () => S.seen.grand_inquisitor_falls },
  { y: -4, t: 'TIEアヴェンジャー強奪', ok: () => S.seen.tie_avenger },
  { y: -4, t: 'ゴーマン計画', ok: () => S.seen.ghorman_project },
  { y: -3, t: 'マラコアのシス・テンプル', ok: () => S.seen.malachor },
  { y: -3, t: 'モフ・パナカ暗殺', ok: () => S.seen.panaka },
  { y: -2, t: 'マンダロリアン内戦', ok: () => S.seen.mando_civil_war },
  { y: -2, t: 'バトンの反乱とスローンの大提督任命', ok: () => S.seen.thrawn_grand_admiral },
  { y: -2, t: 'アトロンの戦い', ok: () => S.seen.atollon },
  { y: -2, t: 'モン・モスマの離反と反乱同盟宣言', ok: () => S.seen.mothma_defects },
  { y: -2, t: 'モールがタトゥイーンで倒れる', ok: () => S.seen.maul_tatooine },
  { y: -1, t: 'ロザルの戦い', ok: () => S.seen.lothal_liberation },
  { y: -1, t: 'アクシスの隠れ家への襲撃', ok: () => S.seen.axis_raid },
  { y: -1, t: 'イードゥーの研究所', ok: () => S.seen.eadu },
  { y: 0, t: 'インフェルノ分隊の編成', ok: () => S.seen.inferno_squad },
  { y: 0, t: 'アース＝エノの暗殺未遂', ok: () => S.seen.eneb_ray },
  { y: 0, t: 'シュー＝トラン戦争', ok: () => S.seen.shu_torun },
  { y: 0, t: 'サイロの裏切り', ok: () => S.seen.cylo_betrayal },
  { y: 0, t: '盗まれた〈インペリアリス〉', ok: () => S.seen.imperialis },
  { y: 0, t: 'エグゼゴルで新艦隊の建造が始まる', ok: () => S.seen.exegol_fleet },
  { y: 1, t: 'モン・カラの反乱', ok: () => S.seen.mon_cala_revolt },
  { y: 1, t: 'マコ＝タの戦い', ok: () => S.seen.mako_ta },
  { y: 3, t: 'ホスの戦い', ok: () => S.seen.hoth },
  { y: 3, t: 'クラウド・シティの罠', ok: () => S.seen.cloud_city },
  { y: 4, t: 'ボサンのスパイに第二デス・スターの情報を流す', ok: () => S.seen.bothan_spies },
  { y: 0, t: 'ヤヴィン後、タッグを大将軍に任じる', ok: () => P('tagge') && P('tagge').status === 'active' },
  { y: 0, t: 'ジャバ・ザ・ハットと協定を結ぶ', ok: () => S.flags.huttPact },
  { y: -19, t: 'キャッシークを占領し、ウーキーを奴隷労働に就かせる', ok: () => S.flags.wookieeLabor },
  { y: -14, t: '尋問官にオーダー66の生き残り（カル・ケスティスら）を追わせる', ok: () => S.seen.jedi_survivors },
  { y: -5, t: 'アルダーニの強奪を受け、公共秩序反抗法（PORA）を施行', ok: () => S.flags.pora },
  { y: -3, t: 'ゴーマンの虐殺。モン・モスマが離反し、反乱同盟が結成される', ok: () => S.flags.ghorman },
  { y: -1, t: 'スローンにロザルでTIEディフェンダーを開発させる', ok: () => S.ships && S.ships.designs.some(d => d.name.includes('ディフェンダー')) },
  { y: 0, t: 'ジェダを占領しカイバー・クリスタルを採掘', ok: () => S.flags.kyberMining },
  { y: 0, t: 'ゲイレン・アーソに主砲を造らせる（彼は排熱口に弱点を仕込んだ）', ok: () => S.flags.galenSabotage },
  { y: 0, t: 'スカリフの戦い──設計図は反乱軍に奪われる', ok: () => S.flags.plansStolen },
  { y: -15, t: 'ターキンとクレニックにデス・スターを造らせる', ok: () => S.flags.ds >= 1 },
  { y: -10, t: '密かにエグゼゴルで「シス・エターナル」を育て、不死の器を準備', ok: () => S.exegol && S.exegol.started },
  { y: 0, t: '帝国元老院を解散し、地方総督に直接支配させる', ok: () => S.flags.senateDissolved },
  { y: 4, t: '第二デス・スターを囮にエンドアで罠を張る', ok: () => S.flags.endorDone },
  { y: 4, t: 'ベイダーに裏切られて反応炉へ落とされる──だがクローンの器に魂を移して生き延びる', ok: () => S.flags.reborn },
  { y: 5, t: 'ジャクーの戦いとコンティンジェンシー計画', ok: () => S.fo && S.fo.contingency },
  { y: 21, t: '傀儡の最高指導者のもとにファースト・オーダーを築く', ok: () => S.fo && S.fo.founded },
  { y: 34, t: 'スターキラー基地がホズニアン・プライムを撃つ', ok: () => S.flags.starkiller },
  { y: 35, t: 'エグゼゴルから「ファイナル・オーダー」艦隊を率いて帰還する', ok: () => S.flags.finalOrder },
];

/* ====== 役職（人事） ====== */
const POSTS = {
  vice: { name: () => S.flags.empire ? '大宰相' : S.flags.chancellor ? '元老院副議長' : '腹心の議員', stat: 'politics', avail: () => true,
    desc: '政略に応じて毎年の支持と歳入が増える。外交の使節の成果も上がる。' },
  intel: { name: () => S.flags.empire ? '帝国保安局長' : '密偵頭', stat: 'intrigue', avail: () => true,
    desc: '謀略に応じて諜報が増え、疑念が減る。ジェダイや反乱軍の発見も早まる。' },
  military: { name: () => S.flags.empire ? '帝国軍最高司令官' : '共和国軍司令官', stat: 'command', avail: () => S.flags.clonesOrdered || S.flags.empire,
    desc: '統率に応じて軍事力が増え、戦争や基地攻撃に強くなる。' },
  weapons: { name: () => '兵器開発局長', stat: 'tech', avail: () => S.flags.empire,
    desc: '技術に応じて超兵器の建造が進む。' },
  moff: { name: () => 'グランド・モフ', stat: 'command', avail: () => S.flags.empire,
    desc: '統率に応じて辺境の支配を固め、反乱の芽を摘む。' },
};

/* ====== 外交勢力 ====== */
const FACTIONS = [
  { id: 'trade', name: '通商連合', rel: 55, planet: 'naboo', ally: '歳入 +15', hostile: '分離主義・反乱に資金を流す', note: '銀河交易を牛耳る商人たち。' },
  { id: 'bank', name: '銀行グループ', rel: 45, planet: 'coruscant', ally: '歳入 +20', hostile: '歳入 -10', note: '銀河の金融を握る銀行家たち。' },
  { id: 'hutt', name: 'ハット・カルテル', rel: 35, planet: 'tatooine', ally: '諜報 +4 / 歳入 +5', hostile: '反乱勢力 +2', note: '辺境の犯罪組織。情報網は侮れない。' },
  { id: 'kuat', name: 'クワット造船所', rel: 50, planet: 'geonosis', ally: '軍事力 +4 / 超兵器建造 +3%', hostile: '軍事力 -3', note: '銀河最大の造船企業。' },
  { id: 'wookiee', name: 'ウーキー族', rel: 40, planet: 'kashyyyk', ally: '軍事力 +2 / キャッシークの支配 +3', hostile: '反乱勢力 +3', note: '誇り高き戦士の種族。' },
  { id: 'mon', name: 'モン・カラマリ', rel: 40, planet: 'endor', ally: '軍事力 +3', hostile: '反乱勢力 +3（艦隊を供与）', note: '優れた艦船を造る海洋種族。' },
];

/* ====== 国家方針（帝国樹立後） ====== */
const DOCTRINES = {
  fear: { name: 'ターキン・ドクトリン（恐怖支配）', desc: '恐怖 +3/年。恐怖50以上なら反乱の伸びを抑えるが、怒りと諸勢力の反感を買う。' },
  benevolent: { name: '臣民の安寧（懐柔）', desc: '支持 +3/年。歳入 -10。' },
  militarism: { name: '軍拡主義', desc: '軍事力 +4/年。歳入 -10。' },
  alliance: { name: '諸星系協調', desc: '全勢力との関係 +2/年。歳入 +5。恐怖 -1/年。' },
};

/* ====== 任務（シスの弟子・手駒） ====== */
const MISSIONS = {
  hunt: { name: 'ジェダイ狩り', icon: '⚔',
    avail: () => !S.flags.order66 ? true : (S.jedi.count > 0 || S.jedi.masters.some(m => m.alive)),
    run(a, m) {
      if (!S.flags.order66) {
        const k = R(1, 3); S.jedi.count -= k; add('exposure', 7);
        return `${dn(a)}は密かにジェダイ${k}名を闇に葬った（疑念 +7）`;
      }
      const target = S.jedi.masters.find(x => x.alive && x.found);
      if (target && Math.random() < 0.7) return duel(a, target, m);
      if (S.jedi.count > 0) {
        const k = Math.min(S.jedi.count, Math.max(1, Math.round((a.s.force / 9 + R(0, 4)) * m)));
        const cap = Math.round(k * R(10, 40) / 100);
        S.jedi.count = Math.max(0, S.jedi.count - k); S.captives = (S.captives || 0) + cap;
        gainMerit(a, 2);
        return `${dn(a)}はジェダイの残党を狩った：死亡${k - cap}名${cap ? `・<b>捕虜${cap}名</b>` : ''}（残り ${S.jedi.count}名）`;
      }
      add('intel', 5); return `${dn(a)}は隠れたジェダイ・マスターの痕跡を追っている（諜報 +5）`;
    } },
  rebels: { name: '反乱軍掃討', icon: '☄', avail: () => S.rebels.active && !S.rebels.crushed,
    run(a, m) {
      const k = Math.round(((a.s.force + a.s.command) / 50 + R(0, 2)) * m);
      S.rebels.strength = Math.max(0, S.rebels.strength - k); add('fear', 1);
      gainMerit(a, 1 + Math.floor(k / 4));
      let s = `${dn(a)}は反乱軍の拠点を急襲した（反乱勢力 -${k}）`;
      if (!S.rebels.baseFound && Math.random() < 0.15 * m) { S.rebels.baseFound = true; s += `。さらに秘密基地（${planetName(S.rebels.base)}）を突き止めた！`; }
      if (Math.random() < 0.07) { a.status = 'wounded'; a.back = S.year + 1; s += '。だが負傷し、一時療養に入った'; }
      return s;
    } },
  politics: { name: '政治工作', icon: '🏛', avail: () => true,
    run(a, m) {
      const sp = Math.round((1 + a.s.politics / 22) * m), cr = Math.round(a.s.politics / 6 * m);
      add('support', sp); add('credits', cr);
      return `${dn(a)}は議員や諸侯を操った（支持 +${sp} / クレジット +${cr}）`;
    } },
  separatists: { name: '分離主義の扇動', icon: '⚙', avail: (a) => a.id === 'dooku' && !S.flags.warStarted && !S.flags.empire,
    run(a, m) { const k = Math.round(7 * m); S.separatists = Math.min(100, S.separatists + k); return `${dn(a)}は不満を抱く星系を分離主義に糾合した（分離主義 +${k}）`; } },
  war: { name: '前線の指揮', icon: '🎖', avail: () => S.flags.warStarted && !S.flags.warEnded,
    run(a, m) { const k = Math.round((a.s.command / 14 + R(0, 3)) * m); S.separatists = Math.max(0, S.separatists - k); add('support', 1); gainMerit(a, 1 + Math.floor(k / 4)); return `${dn(a)}は前線で分離主義勢力を打ち破った（分離主義 -${k} / 支持 +1）`; } },
  conquer: { name: '星系制圧', icon: '🪐', avail: () => true,
    run(a, m) { const p = lowestControl(); const k = Math.round((6 + a.s.command / 8) * m); p.control = Math.min(100, p.control + k); add('fear', 2); return `${dn(a)}は${p.name}を支配下に置いた（${p.name}の支配 +${k}）`; } },
  intel: { name: '諜報活動', icon: '👁', avail: () => true,
    run(a, m) { const k = Math.round((2 + a.s.intrigue / 11) * m); add('intel', k); return `${dn(a)}は銀河の闇に耳を澄ませた（諜報 +${k}）`; } },
  guard: { name: '陛下の護衛', icon: '🛡', avail: () => true,
    run(a) { S.guarded = a.id; a.loyalty = clamp100(a.loyalty + 2); return `${dn(a)}は陛下の傍らに控え、身辺を警護した（忠誠 +2）`; } },
  train: { name: '暗黒面の修行', icon: '🔥', avail: () => true,
    run(a) { const k = R(2, 4); a.s.force = Math.min(100, a.s.force + k); a.ambition = clamp100(a.ambition + 3); return `${dn(a)}は修行に没頭した（武勇 +${k} / 野心 +3）`; } },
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

/* ====== イベント ====== */
const SEC = { portrait: 'secretary', speaker: '侍従官スライ・ムーア' };
const EVENTS = [
  { id: 'intro', once: true, prio: 100, cond: () => S.turn === 1, ...SEC, title: '影の時代のはじまり',
    text: () => `陛下──いえ、表向きはまだ「ナブー選出のパルパティーン議員」とお呼びすべきでしょうか。<br><br>
      この銀河を、陛下のお望みのままに。<b>いかにして最高議長となり、いかなる帝国を築き、それをいかに保つか</b>──道は一つではございません。<br><br>
      細かな実務は私と、弟子モール、そして陛下が登用なさる臣下たちにお任せを。陛下は毎年報告をお聞きになり、<b>勅命</b>と<b>人事</b>を下されればよいのです。<br><br>
      なお、シスの掟は<b>「二人」</b>。弟子は常にただ一人。ほかに暗黒面へ引き入れた者は「手駒」として控えさせ、弟子が斃れたときに後を継がせることになります。`,
    choices: [{ label: '「始めるとしよう」', run: () => null }] },

  { id: 'first_staff', once: true, prio: 95, cond: () => S.turn === 1, ...SEC, title: '最初の人事',
    text: '陛下の手足となる側近をお選びください。「腹心の議員」は元老院での支持集めを、「密偵頭」は情報収集と疑念の揉み消しを担います。<br>人事はいつでも「人事」の画面から変えられます。',
    choices: [{ label: '側近を選ぶ', run: async () => { await personnelPrompt(['vice', 'intel']); return null; } }] },

  { id: 'naboo_blockade', once: true, prio: 90, cond: () => S.turn === 1, ...SEC, title: 'ナブー封鎖',
    text: '通商連合が陛下の故郷ナブーを封鎖いたしました。もちろん、陛下が密かに唆されたとおりに。元老院は混乱し、ヴァローラム最高議長は無力をさらしております。',
    choices: [
      { label: '封鎖を続けさせよ。危機こそ好機だ', desc: 'クレジット +25 / 疑念 +3 / 通商連合との関係 +10', run: () => { S.flags.nabooCrisis = true; rel('trade', 10); return fx({ credits: 25, exposure: 3 }, '通商連合は封鎖を強化した。'); } },
      { label: '今は静観する', desc: '支持 +3', run: () => fx({ support: 3 }, '陛下は慎重に事態を見守った。') },
    ] },

  { id: 'naboo_jedi', once: true, prio: 80, cond: () => S.turn >= 2 && S.flags.nabooCrisis && act('maul'), portrait: 'maul', speaker: 'ダース・モール', title: 'ナブーのジェダイ',
    text: '「我が主よ。二人のジェダイが女王を連れて封鎖を突破しました。……ついに、ジェダイに我らの存在を知らしめる時です。どうか私に命じてください」',
    choices: [
      { label: '行け、モール。ジェダイを討て', desc: '大きな危険を伴う', run: () => {
        const a = P('maul');
        if (Math.random() < 0.3) { a.loyalty = clamp100(a.loyalty + 10); a.s.force += 3; S.jedi.count -= 2; return fx({ fear: 3 }, 'モールはジェダイの師弟を共に討ち取り、凱旋した！（モールの忠誠 +10）'); }
        S.jedi.count -= 1; a.status = 'lost'; a.role = null; a.back = S.year + 11; a.loyalty = 30; a.ambition = 80;
        return 'モールはジェダイ・マスターを討ち取った。しかし弟子のジェダイに両断され、奈落の底へ消えた……。<br>（モールは<b>消息不明</b>。弟子の座が空いた）';
      } },
      { label: '待て。まだ影に潜むのだ', desc: 'モールの忠誠 -10 / 野心 +10', run: () => { const a = P('maul'); a.loyalty -= 10; a.ambition += 10; return 'モールは牙を剥いたまま、主の命に従った。'; } },
    ] },

  { id: 'queen_senate', once: true, prio: 70, cond: () => S.turn >= 2 && S.flags.nabooCrisis && !S.flags.chancellor, ...SEC, title: 'アミダラ女王の来訪',
    text: 'ナブーのアミダラ女王がコルサントに到着し、陛下に助言を求めております。女王は元老院の無力さに憤っておられます。',
    choices: [
      { label: '「ヴァローラム議長の不信任決議を提出なさい」と囁く', desc: '支持 +15', run: () => fx({ support: 15 }, '女王は陛下の進言どおり動くだろう。同情票が陛下に集まりつつある。') },
      { label: '女王を慰め、時を待つ', desc: '支持 +5', run: () => fx({ support: 5 }) },
    ] },

  { id: 'cabinet_chancellor', once: true, prio: 92, cond: () => S.flags.chancellor, ...SEC, title: '最高議長府の人事',
    text: '最高議長ご就任、おめでとうございます。新たな政権の顔ぶれをお決めください。',
    choices: [{ label: '人事を定める', run: async () => { await personnelPrompt(['vice', 'intel', 'military']); return null; } }] },

  { id: 'recruit_dooku', once: true, prio: 60, cond: () => S.flags.chancellor && S.turn >= 3, portrait: 'tyranus', speaker: 'ドゥークー伯爵', title: '堕ちたジェダイ',
    text: () => `「ジェダイ評議会は腐りきっている。私は騎士団を去った。……シディアス卿、あなたの描く新たな秩序に、私の剣と知略を捧げましょう」${apprentice() ? `<br><br>しかし陛下にはすでに弟子<b>${dn(apprentice())}</b>がいる。シスの掟は「二人」──` : ''}`,
    choices: () => {
      const ap = apprentice();
      const c = [];
      if (!ap) c.push({ label: '「今日よりそなたはダース・ティラナスだ」', desc: '弟子に迎える', run: () => recruitSith('dooku', 'apprentice') });
      else {
        c.push({ label: `${dn(ap)}を捨て、ドゥークーを弟子とする`, desc: `${dn(ap)}を処断する`, run: () => { kill(ap); return `${dn(ap)}は師の手で葬られた。<br>` + recruitSith('dooku', 'apprentice'); } });
        c.push({ label: '暗黒面の手駒として迎える', desc: '弟子の予備。野心 +10', run: () => { const r = recruitSith('dooku', 'agent'); P('dooku').ambition += 10; ap.ambition += 8; return r + `<br>${dn(ap)}は新たな競争相手に殺気立っている。`; } });
      }
      c.push({ label: '断る', desc: '分離主義は陛下自らの陰謀で育てる', run: () => { P('dooku').status = 'dead'; return '伯爵は無言で去り、二度と姿を見せなかった。'; } });
      return c;
    } },

  { id: 'meet_anakin', once: true, prio: 55, cond: () => S.flags.chancellor && S.turn >= 3, ...SEC, title: '選ばれし者',
    text: 'ジェダイ聖堂に、類まれなフォースを持つ少年がおります。名はアナキン・スカイウォーカー。評議会は彼を信用しておりませんが……陛下にはひどく懐いているご様子です。',
    choices: [{ label: '「目をかけてやろう」', desc: 'アナキンの堕落度 +10 / 「アナキンと語らう」が可能に', run: () => { S.flags.anakinMet = true; S.anakin.corruption += 10; return 'アナキンは陛下を父のように慕い始めた。'; } }] },

  { id: 'anakin_nightmare', once: true, prio: 50, cond: () => S.flags.anakinMet && S.anakin.corruption >= 45 && !S.flags.vader, ...SEC, title: '若きジェダイの悪夢',
    text: 'アナキン殿は、愛する者が死ぬ悪夢に苦しんでおられます。オペラ鑑賞の席で、陛下にお話を伺いたいと。',
    choices: [
      { label: '「賢者ダース・プレイガスの悲劇を知っておるか?」', desc: '堕落度 +25 / 疑念 +6', run: () => { S.anakin.corruption += 25; return fx({ exposure: 6 }, '死をも欺く力──その伝説に、アナキンの瞳が揺らいだ。'); } },
      { label: '今は慰めるだけにしておく', desc: '堕落度 +8', run: () => { S.anakin.corruption += 8; return 'アナキンは少しだけ心を開いた。'; } },
    ] },

  { id: 'vader_born', once: true, prio: 96, cond: () => S.anakin.corruption >= 100 && (S.flags.warStarted || S.flags.empire) && !S.flags.vader, portrait: 'vader', speaker: 'アナキン・スカイウォーカー', title: 'ダース・ベイダーの誕生',
    text: () => `「……あなたの教えに従います。彼女を救う力を、どうか」<br><br>選ばれし者が、陛下の前に跪いた。${apprentice() ? `<br><br>だが弟子の座には<b>${dn(apprentice())}</b>がいる。シスの掟は「二人」──` : ''}`,
    choices: () => {
      const ap = apprentice();
      if (!ap) return [{ label: '「今日よりそなたはダース・ベイダーだ」', run: () => { S.flags.vader = true; return recruitSith('anakin', 'apprentice'); } }];
      return [
        { label: `「${dn(ap)}を斬れ、アナキン」`, desc: `${dn(ap)}を犠牲に、ベイダーを弟子とする（忠誠 +15）`, run: () => { S.flags.vader = true; kill(ap); const r = recruitSith('anakin', 'apprentice'); P('anakin').loyalty += 15; return `ベイダーは${dn(ap)}の首を刎ね、二度と戻れぬ一線を越えた。<br>` + r; } },
        { label: 'ベイダーを手駒として控えさせる', desc: `${dn(ap)}は弟子のまま。ベイダーの野心 +15`, run: () => { S.flags.vader = true; const r = recruitSith('anakin', 'agent'); P('anakin').ambition += 15; return r + '<br>選ばれし者は、師の弟子の座を静かに見据えている。'; } },
      ];
    } },

  { id: 'mace_arrest', once: true, prio: 200, cond: () => S.res.exposure >= 100 && !S.flags.order66, portrait: 'jedi', speaker: 'ジェダイ・マスター', title: '正体露見',
    text: '「パルパティーン。あなたがシス卿であることは判明している。元老院の名において逮捕する」<br><br>ジェダイ・マスターたちがライトセーバーを起動した──!',
    choices: () => [
      { label: 'フォースの稲妻で応戦する', run: async () => {
        const ls = await MG.lightning({ foe: 'ジェダイ・マスターたち', portrait: 'jedi', title: '正体露見 ─ 応戦' });
        if (S.anakin.corruption >= 70 && !S.flags.vader && S.flags.anakinMet) {
          S.flags.vader = true; S.res.exposure = 50; hurt(15);
          const ap = apprentice(); if (ap) ap.ambition += 10;
          const r = recruitSith('anakin', ap ? 'agent' : 'apprentice');
          return 'あわや敗北というその時、アナキンが駆け込み、ジェダイ・マスターの腕を斬り落とした。<br>陛下はマスターを窓の外へ吹き飛ばした。<b>アナキンは陛下の前に跪いた。</b><br>' + r;
        }
        const g = S.guarded ? act(S.guarded) : apprentice();
        const E = S.res.darkside + S.res.health / 4 + R(0, 40) + (g ? g.s.force / 4 : 0) + (ls - 0.5) * 60 + guardPower('emperor') / 15, J = 100 + R(0, 30);
        const gl = guardsOf('emperor').length ? guardLoss('emperor', Math.min(2, guardsOf('emperor').length)) : '';
        if (E >= J) { S.res.exposure = 70; S.jedi.count -= 4; hurt(25); return `陛下${g ? 'と' + dn(g) : ''}${gl ? `と${guardTitle()}` : ''}はジェダイ・マスターたちを葬り去った${gl ? `（${gl}が殉職）` : ''}。しかし代償は小さくない（健康 -25）。疑念は依然として高い。`; }
        S.over = true; S.cause = 'exposed'; return null;
      } },
    ] },

  { id: 'yoda_duel', once: true, prio: 90, cond: () => S.flags.order66 && S.flags.empire, portrait: 'yoda', speaker: 'グランド・マスター・ヨーダ', title: '元老院の決闘',
    text: '「暗黒卿よ、お前の支配もここまでじゃ」<br><br>小さなジェダイ・マスターが、元老院議事堂に姿を現した。',
    choices: [
      { label: '自ら迎え撃つ', desc: '暗黒面と健康、そして稲妻の腕が勝負を分ける', run: async () => {
        const ls = await MG.lightning({ foe: 'ヨーダ', portrait: 'yoda', title: '元老院の決闘' }); const y = master('yoda');
        const E = S.res.darkside + S.res.health / 4 + R(0, 40) + (ls - 0.5) * 60, J = y.power + R(0, 30);
        y.found = false; y.loc = 'dagobah';
        if (E >= J) { y.power -= 10; return fx({ fear: 6 }, '激闘の末、ヨーダは手傷を負って逃走した（ヨーダの力 -10）。'); }
        hurt(25); return fx({ support: -5 }, '陛下は議場から叩き落とされた。辛くも命は拾ったが、ヨーダは姿を消した（健康 -25）。');
      } },
      { label: 'ロイヤル・ガードに任せて退く', desc: '恐怖 -4', run: () => { const y = master('yoda'); y.found = false; y.loc = 'dagobah'; return fx({ fear: -4 }, '近衛兵たちが盾となった。ヨーダは銀河の果てへと消えた。'); } },
    ] },

  { id: 'mustafar_duel', once: true, prio: 85, cond: () => S.flags.order66 && act('anakin') && master('obiwan').alive, ...SEC, title: 'ムスタファーの決闘',
    text: 'ベイダー卿がムスタファーでオビ＝ワン・ケノービと交戦中！ 卿の危機を感じます……!',
    choices: [
      { label: '自ら救援に向かう', desc: '行幸の演出あり。ベイダーの忠誠 +15', run: async () => {
        await Cine.arrival(arrivalOpts('mustafar', 'ムスタファー', [{ who: '皇帝', text: '「……まだ生きておる。医療艇を急げ」' }]));
        const v = P('anakin'); v.loyalty += 15; v.s.force -= 4; v.ambition -= 10;
        const o = master('obiwan'); o.found = false; o.loc = 'tatooine';
        return '陛下の到着によりベイダーは一命を取り留め、黒き鎧をまとって蘇った。<br>（ベイダーの忠誠 +15 / 野心 -10 / 武勇 -4）';
      } },
      { label: '弟子の力を信じて待つ', desc: 'ベイダーは重傷を負う', run: () => {
        const v = P('anakin'); v.s.force -= 12; v.loyalty += 5; v.ambition -= 15;
        const o = master('obiwan'); o.found = false; o.loc = 'tatooine';
        return 'ベイダーは四肢を失い、溶岩に焼かれた。機械の身体で蘇った彼は、もはや陛下なしでは生きられない。<br>（ベイダーの武勇 -12 / 野心 -15）';
      } },
    ] },

  { id: 'cabinet_empire', once: true, prio: 94, cond: () => S.flags.empire, ...SEC, title: '帝国の組閣',
    text: () => `銀河帝国の樹立、まことにおめでとうございます。<br>新たな帝国の要職をお定めください。誰を据えるかで、帝国の性格が決まります。<br><br>また、帝国の<b>国家方針</b>もお選びください（左の欄からいつでも変更できます。変更には勅命を1つ使います）。`,
    choices: [{ label: '組閣する', run: async () => {
      await personnelPrompt(['vice', 'intel', 'military', 'weapons', 'moff']);
      const keys = Object.keys(DOCTRINES);
      const i = await UI.modal({ ...SEC, title: '国家方針', body: '帝国をいかに統べるか。', choices: keys.map(k => ({ label: DOCTRINES[k].name, desc: DOCTRINES[k].desc })) });
      S.doctrine = keys[i];
      return `国家方針は「${DOCTRINES[S.doctrine].name}」と定められた。`;
    } }] },

  { id: 'sith_public', once: true, prio: 93, cond: () => S.flags.empire && siths().length, ...SEC, title: 'シス、表舞台へ',
    text: () => `帝国の樹立により、シスはもはや影に潜む必要はございません。<br>これより弟子と手駒は<b>帝国の階級</b>を帯びて表で働き、役職に就くことも、護衛や直属部隊を持つこともできます。<br><br>弟子<b>${apprentice() ? dn(apprentice()) : '（不在）'}</b>にはいかなる位をお与えになりますか？`,
    choices: () => { const ap = apprentice(); if (!ap) return [{ label: '「よかろう」', run: () => null }]; return [
      { label: `「${RANKS.empire[6]}」──皇帝に次ぐ地位を`, desc: '直属部隊を持て、提督たちも逆らえない。忠誠 +10 / 野心 +5', run: () => { setRank(ap, 6); ap.loyalty += 10; ap.ambition += 5; return `${dn(ap)}は${RANKS.empire[6]}となった。帝国の誰も、もはや彼に異を唱えることはできない。`; } },
      { label: `「${RANKS.empire[5]}」に留める`, desc: '野心を抑える', run: () => { setRank(ap, Math.max(ap.rank, 5)); return `${dn(ap)}は${RANKS.empire[5]}の位を得た。`; } },
      { label: '位は与えぬ。功で示せ', desc: '忠誠 -5', run: () => { ap.loyalty -= 5; return `${dn(ap)}は黙して頭を垂れた。`; } },
    ]; } },

  { id: 'snap_election', once: false, prio: 150, cond: () => S.flags.snapElection && S.mabs >= S.flags.snapElection && !S.flags.chancellor, ...SEC, title: '臨時議長選挙',
    text: () => `議長の死を受け、元老院で<b>臨時議長選挙</b>が行われます。<br>対立候補は清廉で知られるベイル・アンティリーズ議員。<br>陛下の支持 ${S.res.support}。いかがなさいますか？`,
    choices: () => {
      const vote = async (bonus, label) => {
        const p = clampP(S.res.support / 110 + bonus);
        S.flags.snapElection = null;
        if (Math.random() < p) {
          await chanSenate([{ who: '元老院副議長', text: '「投票の結果……パルパティーン議員を、新たな最高議長に選出します」' }], '最高議長 パルパティーン');
          becomeChancellor('assassinate'); return fx({ support: 5 }, `選挙に勝利した（勝率 ${Math.round(p * 100)}%）。${label}`);
        }
        return fx({ support: -6 }, `選挙に敗れた（勝率 ${Math.round(p * 100)}%）。アンティリーズが議長に就いた。別の道（不信任・選挙戦・醜聞・暗殺）を探るしかない。`);
      };
      return [
        { label: '悲劇の英雄として演説する', desc: '演説ミニゲームで勝率が変わる', run: async () => { const sc = await MG.speech({ title: '臨時議長選挙の演説', words: speechWords('chancellor') }); return vote(0.1 + (sc - 0.5) * 0.4, '演説は議場を揺さぶった。'); } },
        { label: '票を買う', desc: 'クレジット -80 / 勝率 +25% / 疑念 +5', cond: () => S.res.credits >= 80, run: () => { add('credits', -80); add('exposure', 5); return vote(0.25, '金は雄弁であった。'); } },
        { label: '天運に任せる', run: () => vote(0, '') },
      ];
    } },

  /* ====== 共和国時代の出来事（ウーキーペディア「銀河共和国」「ジェダイ・オーダー」をもとに） ====== */
  { id: 'eriadu_trade', once: true, prio: 85, cond: () => !S.flags.chancellor && S.turn >= 1 && S.year <= -31, portrait: 'tarkin', speaker: 'ウィルハフ・ターキン', title: 'エリアドゥの通商サミット',
    text: '「議員閣下。エリアドゥの通商サミットで、ヴァローラム議長を話し合いから締め出してご覧に入れましょう。次の選挙に負けると噂される議長の評判を、さらに落とせます」<br>ターキンはかつて陛下の後押しでジュディシアル・アカデミーに入り、エリアドゥの指導者となった男です。',
    choices: [
      { label: 'やれ。ヴァローラムを孤立させよ', desc: '支持 +5 / 不信任決議に必要な支持が55→50に / ターキンの忠誠 +10', run: () => { S.flags.valorumWeak = true; const t = P('tarkin'); t.loyalty = clamp100(t.loyalty + 10); return fx({ support: 5 }, 'サミットの席に、議長の椅子だけが空いていた。'); } },
      { label: '今は動くな', desc: '疑念 -2', run: () => fx({ exposure: -2 }) },
    ] },
  { id: 'sifo_dyas', once: true, prio: 72, cond: () => !S.flags.clonesOrdered && S.year >= -31 && !S.flags.empire, ...SEC, title: 'サイフォ＝ディアスの密約',
    text: 'ジェダイ・マスター<b>サイフォ＝ディアス</b>が、評議会に却下された共和国軍の創設を諦めず、元老院の要請を装ってカミーノにクローン軍団を発注しました。<br>この軍団、陛下のものにできます。',
    choices: [
      { label: 'パイク・シンジケートに彼を始末させ、アーカイブからカミーノを消す', desc: 'クレジット -30 / 疑念 -5 / のちのクローン軍の接収が安くなる', run: () => { S.flags.kaminoErased = true; return fx({ credits: -30, exposure: -5 }, 'サイフォ＝ディアスの船はオーバ・ディア上空で撃墜された。ジェダイ・アーカイブから、カミーノの座標が消えた。'); } },
      { label: '泳がせる', desc: '疑念 +3', run: () => fx({ exposure: 3 }, 'サイフォ＝ディアスは評議会に疑いの目を向け始めた。') },
    ] },
  { id: 'inhibitor_chips', once: true, prio: 71, cond: () => S.seen.sifo_dyas && !S.flags.order66, portrait: 'clone', speaker: 'ラマ・スー首相（カミーノ）', title: '行動抑制バイオチップ',
    text: '「ご注文どおり、発育中のクローンすべての脳に<b>行動抑制バイオチップ</b>を埋め込むことができます。合図ひとつで、彼らはジェダイの将軍を撃つでしょう」',
    choices: [
      { label: '埋め込め', desc: 'クレジット -40 / オーダー66の生存者が大きく減る', cond: () => S.res.credits >= 40, run: () => { S.flags.inhibitorChips = true; return fx({ credits: -40 }, 'クローンたちは知らぬまま、ジェダイを殺す命令を脳に刻まれた。'); } },
      { label: '不要だ', desc: 'オーダー66の生存者が増える', run: () => 'チップは埋め込まれなかった。' },
    ] },
  { id: 'raxus_speech', once: true, prio: 64, cond: () => S.flags.chancellor && !S.flags.warStarted && act('dooku') && S.separatists >= 20, portrait: 'tyranus', speaker: 'ドゥークー伯爵', title: 'ラクサスの演説',
    text: '「マスター。ラクサスのホロネット・ステーションを乗っ取り、共和国を糾弾する演説を流します。キャッシーク、サラスト、オンダロン……どこも火種だらけです」',
    choices: [
      { label: '流せ。独立星系連合を立ち上げよ', desc: '分離主義 +15 / 支持 +3（陛下は「共和国の守り手」として際立つ）', run: () => { S.separatists = Math.min(100, S.separatists + 15); return fx({ support: 3 }, 'ドゥークーの演説は銀河を駆け巡った。数千の星系が共和国を離れた。<br>エリアドゥのターキン総督だけは、伯爵の誘いを断った。'); } },
      { label: 'まだ早い', run: () => 'ドゥークーは影に戻った。' },
    ] },
  { id: 'military_creation', once: true, prio: 70, cond: () => S.flags.chancellor && !S.flags.clonesOrdered && S.separatists >= 40 && !S.flags.empire, ...SEC, title: '軍隊創設法案',
    text: '分離主義の脅威を受け、元老院で<b>軍隊創設法案</b>の採決が迫っています。反対派の筆頭はパドメ・アミダラ議員。……議員が「何者か」に狙われれば、事態は大きく動くでしょう。',
    choices: [
      { label: 'アミダラ議員の暗殺未遂を仕組む（賞金稼ぎジャンゴ・フェット）', desc: 'ジェダイがカミーノのクローン軍を「発見」し、そのまま共和国軍に（勅命いらず）/ 疑念 +4', run: () => { S.flags.clonesOrdered = true; add('military', 25); add('exposure', 4); return '暗殺は失敗した。調査に当たったオビ＝ワン・ケノービは、地図から消えた惑星カミーノでクローン軍団を見つけ出した。<br>クローン軍が共和国の軍隊となった（軍事力 +25）。'; } },
      { label: '正面から採決に持ち込む', desc: '支持 60以上なら可決（クローン軍の接収が安くなる）', run: () => { if (S.res.support >= 60) { S.flags.kaminoErased = true; return fx({ support: 2 }, '法案は可決された。'); } return fx({ support: -3 }, '法案は否決された。'); } },
    ] },
  { id: 'toydaria', once: true, prio: 50, cond: () => S.flags.warStarted && !S.flags.empire && !S.flags.warEnded, portrait: 'yoda', speaker: '外交報告', title: 'トイダリアの王',
    text: 'ヨーダがトイダリアのカトゥーンコ王と、共和国への協力をめぐって交渉しています。ドゥークーは弟子のヴェントレスに妨害させたいと申し出ています。',
    choices: [
      { label: '妨害させる', desc: '分離主義 +4 / ハット・カルテルとの関係 +5 / 疑念 +2', run: () => { S.separatists = Math.min(100, S.separatists + 4); rel('hutt', 5); return fx({ exposure: 2 }, 'ヨーダは六人の兵だけで刺客を退けたが、王は迷い始めた。'); } },
      { label: '共和国に加わらせる', desc: '支持 +3 / ジェダイの名声も上がる（疑念 +2）', run: () => fx({ support: 3, exposure: 2 }, 'カトゥーンコ王は共和国に留まった。') },
    ] },
  { id: 'senate_hostage', once: true, prio: 49, cond: () => S.flags.warStarted && !S.flags.empire && !S.flags.warEnded, portrait: 'rebel', speaker: '元老院警備隊', title: '元老院人質事件',
    text: '賞金稼ぎキャド・ベインが元老院ビルを占拠し、議員たちを人質に取りました。狙いは収監中のハットの解放です。',
    choices: [
      { label: '要求をのむ（裏で賞金稼ぎに恩を売る）', desc: '支持 -2 / ハット・カルテルとの関係 +10 / 諜報 +4', run: () => { rel('hutt', 10); return fx({ support: -2, intel: 4 }, 'ハットは釈放され、人質は解放された。'); } },
      { label: '事件を口実に治安法を強める', desc: '恐怖 +6 / 支持 +2', run: () => fx({ fear: 6, support: 2 }, '元老院の警備は議長直属となった。') },
    ] },
  { id: 'blue_shadow', once: true, prio: 48, cond: () => S.flags.warStarted && !S.flags.empire && !S.flags.warEnded, portrait: 'rebel', speaker: '共和国情報部', title: 'ブルー・シャドウ・ウイルス',
    text: '分離主義の科学者ヌーヴォ・ヴィンディが、銀河市民を何百万と殺せる古代の細菌<b>ブルー・シャドウ・ウイルス</b>を蘇らせました。ジェダイが阻止に向かっています。',
    choices: [
      { label: 'ジェダイに任せる', desc: '支持 +3', run: () => fx({ support: 3 }, 'ウイルスはナブーの地下研究所で封じられた。') },
      { label: '密かにサンプルを確保しておけ', desc: '暗黒面 +4 / 恐怖 +3 / 疑念 +3', run: () => { S.flags.blueShadow = true; return fx({ darkside: 4, fear: 3, exposure: 3 }, '小瓶が一つ、記録から消えた。'); } },
    ] },
  { id: 'zillo', once: true, prio: 47, cond: () => S.flags.warStarted && !S.flags.empire && !S.flags.warEnded, portrait: 'clone', speaker: '共和国軍科学班', title: 'ジロ・ビースト',
    text: 'マラステアで見つかった古代の巨獣<b>ジロ・ビースト</b>はコルサントで暴れ、ジェダイに倒されました。その鱗はライトセーバーすら通しません。',
    choices: [
      { label: '密かにクローンを造らせる', desc: 'クレジット -40 / 兵の練度 +4（装甲研究）', cond: () => S.res.credits >= 40, run: () => { S.flags.zilloClone = true; S.quality = Math.min(60, (S.quality || 0) + 4); return fx({ credits: -40 }, '巨獣の細胞は議長直属の研究所へ運ばれた。'); } },
      { label: '亡骸を処分せよ', run: () => 'ジロ・ビーストの亡骸は焼かれた。' },
    ] },
  { id: 'republic_tech', once: true, prio: 46, cond: () => S.flags.warStarted && !S.flags.empire && !S.flags.warEnded && S.year >= S.flags.warYear + 1, portrait: 'officer', speaker: '共和国軍需局', title: '兵器開発競争',
    text: '分離主義勢力はイオン砲を積んだ重クルーザー〈マレヴォランス〉を投入しました。共和国側では、姿を隠せる<b>IPV-2Cステルス・コルベット</b>と、改良型の<b>フェーズIIクローン・アーマー</b>が提案されています。',
    choices: [
      { label: 'ステルス・コルベットを開発する', desc: 'クレジット -60 / 新型艦の設計', cond: () => S.res.credits >= 60, run: () => { add('credits', -60); const d = addDesign({ cat: 'sd', name: 'IPV-2Cステルス・コルベット', atk: 40, def: 35, spd: 75, cost: 30, months: 4 }); S.newDesigns.push(d.id); return 'ステルス・コルベットの試作艦が完成した。'; } },
      { label: 'フェーズIIアーマーを配備する', desc: 'クレジット -40 / 兵の練度 +6', cond: () => S.res.credits >= 40, run: () => { S.quality = Math.min(60, (S.quality || 0) + 6); return fx({ credits: -40 }, 'クローン・トルーパーたちは新しい鎧をまとった。'); } },
      { label: 'どちらも見送る', run: () => '予算は前線に回された。' },
    ] },
  { id: 'krell', once: true, prio: 45, cond: () => S.flags.warStarted && !S.flags.empire && !S.flags.warEnded && S.year >= S.flags.warYear + 1, portrait: 'jedi', speaker: 'ドゥークー伯爵', title: 'ポング・クレル',
    text: '「マスター。ウンバラで指揮をとるジェダイ・マスター<b>ポング・クレル</b>が、ジェダイの敗北を予見し、私の弟子になりたいと密かに申し出てきました」',
    choices: [
      { label: '手駒として引き入れる', desc: 'ポング・クレル（武勇72）が手駒に。共和国軍に反逆させる（分離主義 +3）', run: () => { const k = P('krell'); k.status = 'active'; k.role = 'agent'; S.separatists = Math.min(100, S.separatists + 3); return 'クレルはクローン同士を撃ち合わせ、ウンバラの戦線を崩した。'; } },
      { label: 'クローンに始末させる', desc: 'ジェダイ -1 / 支持 +2', run: () => { S.jedi.count = Math.max(0, S.jedi.count - 1); return fx({ support: 2 }, '裏切りに気づいたクローン部隊が、クレルを処刑した。'); } },
    ] },
  { id: 'temple_bombing', once: true, prio: 44, cond: () => S.flags.warStarted && !S.flags.empire && !S.flags.warEnded && S.year >= S.flags.warYear + 2, ...SEC, title: 'ジェダイ・テンプル爆破事件',
    text: 'パダワンのバリス・オフィーが「ジェダイは平和の守護者の役目を捨てた」と信じ、テンプルを爆破しました。容疑はアソーカ・タノにかけられています。',
    choices: [
      { label: 'アソーカを軍事法廷で裁かせる', desc: '支持 +3 / ジェダイへの信頼が揺らぐ（疑念 -5）/ アソーカはオーダーを去る', run: () => { S.flags.ahsokaLeft = true; return fx({ support: 3, exposure: -5 }, '潔白は証明されたが、アソーカは評議会を信じられなくなり、オーダーを去った。'); } },
      { label: 'ジェダイに内々で処理させる', desc: '疑念 +2', run: () => fx({ exposure: 2 }) },
    ] },
  { id: 'anti_jedi', once: true, prio: 43, cond: () => S.flags.warStarted && !S.flags.empire && !S.flags.warEnded && S.year >= S.flags.warYear + 2, ...SEC, title: 'テンプル前の抗議',
    text: '終わらない戦争に民衆は疲れ果て、ジェダイ・テンプルの外で大規模な抗議が起きています。「ジェダイは平和の守り手ではない」と。',
    choices: [
      { label: 'ホロネットで不満をあおる', desc: '支持 +3 / 疑念 -4', run: () => { S.flags.jediUnpopular = true; return fx({ support: 3, exposure: -4 }, '世論はジェダイから離れつつある。'); } },
      { label: '抗議を鎮めさせる', desc: '恐怖 +2', run: () => fx({ fear: 2 }) },
    ] },
  { id: 'igbc', once: true, prio: 42, cond: () => S.flags.emergency && !S.flags.empire, ...SEC, title: 'インターギャラクティック銀行グループ',
    text: '戦費の調達を名目に、<b>インターギャラクティック銀行グループ</b>を最高議長のオフィスの監督下に置く案です。',
    choices: [
      { label: '監督下に置く', desc: '毎年 クレジット +8 / 銀行グループとの関係 -10', run: () => { S.flags.igbc = true; rel('bank', -10); return '銀河の金庫は、議長の手に握られた。'; } },
      { label: '手を出さない', run: () => '銀行は独立を保った。' },
    ] },
  { id: 'term_extension', once: true, prio: 41, cond: () => S.flags.chancellor && !S.flags.empire && S.flags.warStarted && S.year >= S.flags.warYear + 1, ...SEC, title: '議長任期の延長',
    text: '陛下の議長任期は、とうに通常の期限を超えております。戦時を理由に、元老院へ<b>任期の延長</b>を認めさせますか？',
    choices: [
      { label: '「危機が去るまで」延長させる', desc: '支持 50以上なら可決（支持 +2・勅命 +1）／否決なら支持 -8', run: () => { if (S.res.support >= 50) { S.ap = Math.min(S.apMax, S.ap + 1); return fx({ support: 2 }, '元老院は議長の任期延長を可決した。'); } return fx({ support: -8 }, '延長は否決されかけ、陛下は強引に押し通した。'); } },
      { label: '恐怖で黙らせる', desc: '恐怖 +6 / 支持 -3', run: () => fx({ fear: 6, support: -3 }) },
    ] },
  { id: 'coruscant_battle', once: true, prio: 60, cond: () => S.flags.warStarted && !S.flags.empire && !S.flags.warEnded && S.year >= S.flags.warYear + 3 && !S.flags.order66, portrait: 'clone', speaker: '共和国軍', title: 'コルサントの戦い',
    text: '戦争の最後の年。共和国軍がアウター・リムを包囲する中、グリーヴァス将軍の艦隊が首都コルサントを急襲しました。……陛下自らが「誘拐される」筋書きもございます。',
    choices: [
      { label: 'あえて誘拐され、若きジェダイに救わせる', desc: '分離主義 -15 / 支持 +8 / アナキンの堕落度 +15 / ドゥークーが仕えていれば、彼は斬られる', run: () => { S.separatists = Math.max(0, S.separatists - 15); S.anakin.corruption = (S.anakin.corruption || 0) + 15; const dk = act('dooku'); if (dk) { dk.status = 'dead'; dk.role = null; dk.post = null; } return fx({ support: 8 }, '旗艦〈インヴィジブル・ハンド〉で、若きジェダイは捕らわれた伯爵を斬った。「殺すのだ」──陛下の囁きに、彼は従った。'); } },
      { label: '首都防衛を固める', desc: '軍事力 -4 / 支持 +3', run: () => fx({ military: -4, support: 3 }, 'グリーヴァスの艦隊は撃退された。') },
    ] },
  /* ====== 帝国時代の出来事（正史をもとに） ====== */
  /* ── 帝国樹立直後（19 BBY） ── */
  { id: 'senate_arrests', once: true, prio: 75, cond: () => S.flags.empire, ...SEC, title: '元老院議員の一斉逮捕',
    text: 'ニュー・オーダー宣言の翌日です。ジェダイに同情的だった議員、分離主義に通じた議員の名簿が揃っております。',
    choices: [
      { label: '一斉に逮捕せよ', desc: '恐怖 +8 / 支持 -4 / 反乱の怒り +5 / モン・カラマリとの関係 -10', run: () => { S.rebels.anger += 5; rel('mon', -10); return fx({ fear: 8, support: -4 }, '夜明け前、数十人の議員がインペリアル・センターから姿を消した。'); } },
      { label: '監視に留め、泳がせる', desc: '諜報 +8', run: () => fx({ intel: 8 }, '保安局は議員たちの通信をすべて傍受し始めた。') },
    ] },
  { id: 'imperial_palace', once: true, prio: 74, cond: () => S.flags.empire && S.flags.order66, ...SEC, title: 'ジェダイ・テンプルの行方',
    text: '焼け落ちたジェダイ・テンプルの下には、古代シスの神殿が眠っております。ジェダイ根絶を祝う式典もこの地で催す予定です。',
    choices: [
      { label: 'インペリアル・パレスに造り変える', desc: 'クレジット -60 / 暗黒面 +10 / 恐怖 +4（地下のシス神殿でフォースを探求する）', cond: () => S.res.credits >= 60, run: () => { S.flags.palace = true; return fx({ credits: -60, darkside: 10, fear: 4 }, 'ジェダイの尖塔は帝国の紋章を戴く宮殿となった。地下では古の闇が陛下を待っている。'); } },
      { label: '式典だけ催し、あとは放置する', desc: '支持 +3', run: () => fx({ support: 3 }, '旧テンプルの前で、ジェダイの根絶を祝う式典が催された。') },
    ] },
  { id: 'chain_codes', once: true, prio: 66, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 1, ...SEC, title: 'チェーンコードと帝国クレジット',
    text: '全市民と全船にチェーンコード（識別コード）の所持を義務づけ、共和国クレジットを帝国クレジットに切り替える案です。',
    choices: [
      { label: '施行する', desc: '毎年 クレジット +8・諜報 +2 / 支持 -3 / ハット・カルテルとの関係 -10', run: () => { S.flags.chainCodes = true; rel('hutt', -10); return fx({ support: -3 }, '民間船の押収が始まり、銀河は帝国クレジットで回り始めた。'); } },
      { label: '見送る', run: () => '旧来の通貨と自由な航行は、しばらく許された。' },
    ] },
  { id: 'war_mantle', once: true, prio: 72, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 1 && !S.seen.stormtrooper_corps, portrait: 'officer', speaker: 'エドモン・ランパート中将', title: 'ウォー＝マントル計画',
    text: '「陛下。クローンは高くつき、しかも老います。徴集した人間の兵に置き換えるべきです。カミーノの施設は……もはや用済みかと」',
    choices: [
      { label: 'カミーノを攻撃し、ティポカ・シティを沈めよ', desc: '徴兵制へ（毎年 軍事力 +2）／カミーノの支配 +40 / 後に元老院で告発される恐れ', run: () => { S.flags.conscription = true; S.flags.kaminoAttack = true; S.seen.stormtrooper_corps = true; const k = planet('kamino'); if (k) k.control = Math.min(100, k.control + 40); const r = P('rampart'); r.status = 'active'; r.role = 'official'; return fx({ fear: 5 }, 'ティポカ・シティは嵐の海に沈んだ。クローン製造の秘密も共に。'); } },
      { label: 'カミーノは残し、徐々に移行する', desc: '軍事力 +4', run: () => { S.seen.stormtrooper_corps = false; return fx({ military: 4 }); } },
    ] },
  { id: 'chuchi_exposes', once: true, prio: 70, cond: () => S.flags.kaminoAttack && S.flags.empire && S.year >= S.flags.empireYear + 2, portrait: 'amedda', speaker: '帝国元老院', title: 'ライヨ・チューチー議員の告発',
    text: 'ライヨ・チューチー議員が元老院でカミーノ攻撃の真実を告発しました。証拠を握っているのはクローンの離反兵たちです。',
    choices: [
      { label: 'ランパートに全責任を負わせ、演説で徴兵法案を通す', desc: '支持 +4 / ランパートは失脚', run: () => { const r = P('rampart'); r.status = 'dead'; r.role = null; return fx({ support: 4 }, 'ランパートは失脚した。陛下の演説を受け、元老院は帝国防衛徴兵法案を可決した。'); } },
      { label: '告発を握り潰す', desc: '恐怖 +6 / 支持 -6 / 疑念 +4', run: () => fx({ fear: 6, support: -6, exposure: 4 }, '告発は議事録から消された。だが噂は消えない。') },
    ] },
  { id: 'stormtrooper_corps', once: true, prio: 70, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 1, portrait: 'clone', speaker: '帝国軍最高司令部', title: 'クローンからストームトルーパーへ',
    text: 'クローン兵は急速に老い、カミーノの製造は高くつきます。史実の帝国は人間の志願兵・徴集兵による<b>ストームトルーパー</b>へ移行し、帝国アカデミーで士官を育てました。いかがなさいますか？',
    choices: [
      { label: '徴兵制とアカデミーで人間の兵を育てる', desc: '支持 -3 / 毎年 軍事力 +2・兵の練度 +1（反乱の怒り +1）', run: () => { S.flags.conscription = true; return fx({ support: -3 }, '帝国アカデミーが各地に開かれ、若者たちが白い鎧をまとった。'); } },
      { label: 'カミーノでクローン製造を続ける', desc: 'クレジット -60 / 軍事力 +10 / 練度 +6', run: () => { S.quality = Math.min(60, (S.quality || 0) + 6); return fx({ credits: -60, military: 10 }, 'カミーノの培養槽は動き続ける。'); } },
    ] },
  { id: 'kashyyyk_enslave', once: true, prio: 65, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 1 && planet('kashyyyk') && !planet('kashyyyk').destroyed, portrait: 'officer', speaker: 'ターキン総督府', title: 'キャッシークの占領',
    text: 'ウーキーはクローン戦争でジェダイと共に戦いました。史実の帝国はキャッシークを占領し、ウーキーを<b>奴隷労働</b>に駆り立てて大事業に用いました。',
    choices: [
      { label: 'ウーキーを奴隷労働に就かせる', desc: 'キャッシークの支配 +25 / ウーキーとの関係 -40 / 毎年クレジット +10・超兵器の建造が速まる', run: () => { S.flags.wookieeLabor = true; planet('kashyyyk').control = Math.min(100, planet('kashyyyk').control + 25); rel('wookiee', -40); S.rebels.anger += 6; return fx({ fear: 6 }, 'キャッシークは帝国の労働収容所と化した。'); } },
      { label: '自治を認め、監視だけ置く', desc: 'ウーキーとの関係 +10', run: () => { rel('wookiee', 10); return 'ウーキーは静かに森へ戻った。'; } },
    ] },
  { id: 'jedi_survivors', once: true, prio: 60, cond: () => S.flags.order66 && S.year >= (S.flags.o66Year || S.year) + 2, portrait: 'jedi', speaker: '大尋問官', title: 'オーダー66の生き残り',
    text: '「陛下、粛清を逃れたジェダイがおります。<b>カル・ケスティス</b>（元パダワン）、<b>ケイナン・ジャラス</b>、そして元ジェダイの<b>アソーカ・タノ</b>。いずれも潜伏しております」<br><br>諜報が高まれば潜伏先が判明し、弟子や尋問官に狩らせることができます。',
    choices: [{ label: '「一人残らず狩り出せ」', desc: '諜報 +5', run: () => fx({ intel: 5 }) }, { label: '「尋問官部隊を増やせ」', desc: 'クレジット -40 / 尋問官 +3', cond: () => S.res.credits >= 40, run: () => { S.inqCorps += 3; return fx({ credits: -40 }, '尋問官部隊が増強された。'); } }] },
  { id: 'ruling_council', once: true, prio: 55, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 2, ...SEC, title: '帝国統治評議会',
    text: '日々の行政を担う<b>帝国統治評議会</b>（マス・アメダ、サテ・ペステージら側近による合議体）を設けますか？ 史実でも陛下の側近たちが帝国を回していました。',
    choices: [
      { label: '設ける', desc: '毎年 支持 +1・諜報 +2／重臣の野心 +5', run: () => { S.flags.rulingCouncil = true; officials().forEach(o => o.ambition = clamp100(o.ambition + 5)); return '統治評議会が開かれた。陛下はより大きな事に専念できる。'; } },
      { label: '不要だ。すべて余が決める', desc: '恐怖 +3', run: () => fx({ fear: 3 }) },
    ] },
  { id: 'galen_erso', once: true, prio: 68, cond: () => S.flags.ds === 1, portrait: 'krennic', speaker: 'オーソン・クレニック', title: 'ゲイレン・アーソ',
    text: '「陛下、デス・スターの主砲にはカイバー・クリスタルの研究が不可欠です。第一人者<b>ゲイレン・アーソ</b>は惑星ラ・ムーに隠棲しておりますが……家族を押さえれば従うでしょう」',
    choices: [
      { label: '家族を人質に取り、連れ戻せ', desc: 'デス・スター建造 +15%。ゲイレン（技術96）が手に入る──だが心は帝国にない', run: () => { const g = P('galen'); g.status = 'active'; g.role = 'official'; S.flags.galenSabotage = true; S.ds.progress = Math.min(100, S.ds.progress + 15); return 'ゲイレン・アーソはエアドゥに連れ戻された。彼は黙って研究に戻った……。'; } },
      { label: '放っておけ。帝国の技術者で足りる', run: () => '建造は帝国の技術者たちで進められる。' },
    ] },
  { id: 'jedha_kyber', once: true, prio: 62, cond: () => S.flags.ds === 1 && planet('jedha') && !planet('jedha').destroyed, portrait: 'krennic', speaker: '兵器開発局', title: 'ジェダのカイバー・クリスタル',
    text: '主砲の要となるカイバー・クリスタルは、聖地<b>ジェダ</b>に眠っています。史実の帝国は聖都を占領し、クリスタルを根こそぎ運び出しました。',
    choices: [
      { label: '聖都を占領して採掘する', desc: '建造 +10% / ジェダの支配 +30 / 反乱の怒り +8（ソウ・ゲレラのパルチザンが現れる）', run: () => { S.flags.kyberMining = true; S.ds.progress = Math.min(100, S.ds.progress + 10); planet('jedha').control = Math.min(100, planet('jedha').control + 30); S.rebels.anger += 8; return fx({ fear: 3 }, 'スター・デストロイヤーが聖都の上空に浮かんだ。'); } },
      { label: '商人から買い付ける', desc: 'クレジット -100 / 建造 +5%', cond: () => S.res.credits >= 100, run: () => { S.ds.progress = Math.min(100, S.ds.progress + 5); return fx({ credits: -100 }); } },
    ] },
  { id: 'saw_partisans', cond: () => S.flags.kyberMining && planet('jedha') && !planet('jedha').destroyed, portrait: 'rebel', speaker: '帝国保安局', title: 'ソウ・ゲレラのパルチザン',
    text: '過激派ソウ・ゲレラのパルチザンが、ジェダでカイバー輸送隊を襲撃しました。',
    choices: [
      { label: '地上軍で掃討する', desc: '軍事力 -3 / ジェダの支配 +10', run: () => { planet('jedha').control = Math.min(100, planet('jedha').control + 10); return fx({ military: -3 }, 'パルチザンは岩山へ逃げ込んだ。'); } },
      { label: '捨て置く', desc: 'ジェダの支配 -10 / 建造 -3%', run: () => { planet('jedha').control = Math.max(0, planet('jedha').control - 10); if (S.flags.ds === 1) S.ds.progress -= 3; return '輸送隊の損害は続く。'; } },
    ] },
  { id: 'aldhani_heist', once: true, prio: 58, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 12 && !S.rebels.crushed, portrait: 'officer', speaker: '帝国保安局（ISB）', title: 'アルダーニの強奪',
    text: '帝国軍の一個師団の給与が、アルダーニの駐屯地から反乱分子に強奪されました（クレジット -60）。ISBは<b>公共秩序反抗法（PORA）</b>の施行を進言しています。',
    choices: [
      { label: 'PORAを施行し、締め付ける', desc: '恐怖 +12 / 反乱の怒り +12 / 刑期の延長で毎年 囚人労働クレジット +10（史実ではかえって反乱を育てた）', run: () => { add('credits', -60); S.flags.pora = true; S.rebels.anger += 12; return fx({ fear: 12 }, 'PORAにより、些細な罪でも長い懲役が科されるようになった。'); } },
      { label: 'ISBに犯人を追わせる', desc: '諜報 +8 / 反乱勢力 -4', run: () => { add('credits', -60); if (S.rebels.active) S.rebels.strength = Math.max(0, S.rebels.strength - 4); return fx({ intel: 8 }, 'ISBは犯人の足取りを追い始めた。'); } },
    ] },
  { id: 'ghorman', once: true, prio: 57, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 15 && !S.rebels.crushed, portrait: 'officer', speaker: '帝国保安局（ISB）', title: 'ゴーマンの抗議',
    text: '惑星ゴーマンで、帝国の資源接収に抗議する民衆が広場を埋め尽くしています。',
    choices: [
      { label: '発砲を許可する（ゴーマンの虐殺）', desc: '恐怖 +10 / 支持 -10 / モン・モスマが元老院で陛下を糾弾し、反乱が一気に広がる', run: () => { S.flags.ghorman = true; S.rebels.anger += 25; if (S.rebels.active) S.rebels.strength = Math.min(95, S.rebels.strength + 8); return fx({ fear: 10, support: -10 }, '広場は血に染まった。<br>翌日、モン・モスマ議員が元老院で「真実」を叫び、姿を消した。'); } },
      { label: '要求を一部のむ', desc: 'クレジット -40 / 支持 +3', run: () => fx({ credits: -40, support: 3 }, '抗議は収まった。') },
    ] },
  { id: 'tie_defender', once: true, prio: 56, cond: () => act('thrawn') && act('thrawn').role === 'official' && S.flags.empire && S.year >= S.flags.empireYear + 14 && bestDesign('fighter'), portrait: 'thrawn', speaker: 'スローン', title: 'TIEディフェンダー計画',
    text: '「陛下。ロザルの工場で、シールドとハイパードライブを備えた新型戦闘機<b>TIEディフェンダー</b>を開発したいと存じます。クレニック長官のデス・スターと予算を争うことになりますが」',
    choices: [
      { label: '承認する', desc: 'クレジット -120 / 新型スターファイター「TIEディフェンダー Mk.Ⅰ」', cond: () => S.res.credits >= 120, run: () => { add('credits', -120); const d = addDesign({ cat: 'fighter', name: 'TIEディフェンダー Mk.Ⅰ', atk: 46, def: 32, spd: 96, cost: 14, months: 3 }); S.newDesigns.push(d.id); P('thrawn').loyalty += 5; return 'ロザルの工場で、TIEディフェンダーの量産準備が始まった。'; } },
      { label: '却下する。デス・スターを優先せよ', desc: '建造 +5%', run: () => { if (S.flags.ds === 1) S.ds.progress = Math.min(100, S.ds.progress + 5); return 'スローンは静かに頭を下げた。'; } },
    ] },
  { id: 'scarif', once: true, prio: 85, cond: () => S.flags.ds === 1 && S.ds.progress >= 80 && S.rebels.active && !S.rebels.crushed && planet('scarif') && !planet('scarif').destroyed, portrait: 'krennic', speaker: 'スカリフ守備隊', title: 'スカリフの戦い',
    text: '反乱軍の決死隊がスカリフの機密データ保管庫に侵入！ <b>デス・スターの設計図</b>を盗み出そうとしています。反乱軍艦隊もシールド・ゲートに迫っています。',
    choices: [
      { label: '艦隊で迎え撃つ', desc: '艦隊戦力と軍事力で勝負', run: () => { const p = clampP(0.35 + (fleetPower() + S.res.military) / 600 - S.rebels.strength / 300); if (Math.random() < p) { S.flags.plansSafe = true; S.rebels.strength = Math.max(0, S.rebels.strength - 10); return fx({ fear: 4 }, `決死隊は全滅し、設計図は守られた（成功率 ${Math.round(p * 100)}%・反乱勢力 -10）。`); } S.flags.plansStolen = true; return `設計図は反乱軍の手に渡った（成功率 ${Math.round(p * 100)}%）……。`; } },
      { label: 'デス・スターで保管庫ごと焼き払う', desc: 'スカリフ消滅。設計図が送信される前に間に合うか（50%）', run: () => { const pl = planet('scarif'); pl.destroyed = true; add('fear', 8); if (Math.random() < 0.5) { S.flags.plansSafe = true; return 'スカリフは閃光に包まれた。設計図も灰と消えた。'; } S.flags.plansStolen = true; return 'スカリフは消えた──だが設計図は直前に送信されていた。'; } },
    ] },
  /* ── 初期の帝国（19〜15 BBY） ── */
  { id: 'ryloth_revolt', once: true, prio: 54, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 5, portrait: 'rebel', speaker: '帝国保安局', title: 'ライロスの反乱',
    text: 'ライロスでは非武装化が進む中、チャム・シンドゥーラ率いる反乱運動が<b>陛下の暗殺</b>を企てているとの報せです。陛下ご自身の視察が予定されております。',
    choices: [
      { label: '予定どおり視察する。ヴェイダーと共に', desc: '近衛兵の力と弟子の武勇で決まる。成功すれば恐怖 +10', run: () => { const v = act('anakin') || apprentice(); const p = clampP(0.5 + guardPower('emperor') / 200 + (v ? v.s.force / 300 : 0)); if (Math.random() < p) return fx({ fear: 10 }, `待ち伏せは稲妻とライトセーバーで粉砕された（成功率 ${Math.round(p * 100)}%）。ライロスは帝国の足下にひれ伏した。`); hurt(20); guardLoss('emperor', 2); return `シャトルが撃墜された！ 陛下は辛くも生き延びた（健康 -20）。`; } },
      { label: '視察を取りやめ、首謀者に濡れ衣を着せる', desc: '諜報 +5 / 反乱の怒り +4', run: () => { S.rebels.anger += 4; return fx({ intel: 5 }, 'チャム・シンドゥーラは議員暗殺未遂の濡れ衣で拘束された。'); } },
    ] },
  { id: 'mon_cala_invasion', once: true, prio: 53, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 1 && fac('mon') && fac('mon').rel < 60, portrait: 'officer', speaker: '帝国軍最高司令部', title: 'モン・カラ侵略',
    text: 'ジェダイの生存者がモン・カラの王を扇動し、帝国大使テルヴァーが暗殺されました。モン・カラの造船所は銀河屈指です。',
    choices: [
      { label: '侵攻して占領する', desc: '軍事力 +6 / モン・カラマリとの関係 -40 / ラダス提督の艦隊が逃れ、のちの反乱軍艦隊に', run: () => { rel('mon', -40); S.rebels.anger += 6; S.flags.monCalaOccupied = true; return fx({ military: 6 }, 'リー＝チャー王は拘束された。だがラダス提督の艦隊の一部は宇宙へ逃れた。'); } },
      { label: '王を懐柔する', desc: 'クレジット -50 / モン・カラマリとの関係 +20', cond: () => S.res.credits >= 50, run: () => { rel('mon', 20); return fx({ credits: -50 }, 'モン・カラは表向き帝国に忠誠を誓った。'); } },
    ] },
  { id: 'celestial_power', once: true, prio: 52, cond: () => S.flags.ds === 1, portrait: 'krennic', speaker: 'オーソン・クレニック', title: '天体パワー・プロジェクト',
    text: '「陛下、イラムでのカイバー・クリスタル採掘を始めたく。ただしマルパズでの実験は失敗し、住民1万人を巻き込む事故となりました。表向きは『エネルギー研究』と称しております」',
    choices: [
      { label: 'イラムを採掘基地にせよ', desc: '毎年 建造 +3%', run: () => { S.flags.ilumMining = true; return 'イラムの氷の下で、巨大な採掘が始まった。'; } },
      { label: '事故を公表し、計画を一時止める', desc: '支持 +3 / 建造 -5%', run: () => { S.ds.progress = Math.max(0, S.ds.progress - 5); return fx({ support: 3 }); } },
    ] },
  { id: 'geonosis_purge', once: true, prio: 51, cond: () => S.flags.ds === 1 && S.ds.progress >= 20, portrait: 'vader', speaker: 'ダース・ヴェイダー', title: 'ジオノージアンの始末',
    text: '「マスター。デス・スターの建造に携わったジオノージアンが、機密を外へ漏らしかねません」',
    choices: [
      { label: '巣ごと一掃せよ', desc: '恐怖 +5 / 機密は守られる（疑念 -3）/ 建造 +3%', run: () => { S.ds.progress = Math.min(100, S.ds.progress + 3); return fx({ fear: 5, exposure: -3 }, 'ジオノーシスの巣は静まり返った。'); } },
      { label: '働かせ続ける', desc: '建造 +6% / 疑念 +3', run: () => { S.ds.progress = Math.min(100, S.ds.progress + 6); return fx({ exposure: 3 }); } },
    ] },
  { id: 'necromancer', once: true, prio: 50, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 1 && (S.exegol.started || S.res.darkside >= 50), ...SEC, title: 'ネクロマンサー計画',
    text: '帝国先端科学部門のドクター・ロイス・ヘムロックが、惑星ウェイランドのタンティス基地で<b>Mカウント（ミディ＝クロリアン値）の高いクローン</b>を研究しております。陛下の「器」の研究にも役立ちましょう。',
    choices: [
      { label: '資金を与え、極秘に進めさせる', desc: 'クレジット -60 / エグゼゴルの器の完成が早まる', cond: () => S.res.credits >= 60, run: () => { S.flags.necromancer = true; S.exegol.started = true; S.exegol.progress = Math.min(100, (S.exegol.progress || 0) + 15); return fx({ credits: -60 }, 'タンティス基地の研究は陛下直属の極秘計画となった。'); } },
      { label: '捨て置け', run: () => '計画は細々と続けられた。' },
    ] },
  { id: 'bel_baylo', once: true, prio: 49, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 5, portrait: 'officer', speaker: '近衛隊', title: '艦上の謀叛',
    text: 'スター・デストロイヤーを指揮するベル・ベイロ司令官が、陛下の暗殺を企てているとの密告です。陛下はその艦で移動中です。',
    choices: [
      { label: '弟子とスローネ艦長に阻止させる', desc: '弟子の武勇と近衛兵', run: () => { const v = act('anakin') || apprentice(); const p = clampP(0.55 + guardPower('emperor') / 200 + (v ? v.s.force / 300 : 0)); if (Math.random() < p) { const sl = P('sloane'); if (sl && sl.status === 'candidate') { sl.status = 'active'; sl.role = 'official'; } return `謀叛は阻止された（成功率 ${Math.round(p * 100)}%）。若き艦長レイ・スローネが陛下の目に留まった。`; } hurt(15); return '陛下は自ら稲妻で裏切り者を焼いたが、傷を負った（健康 -15）。'; } },
      { label: '自ら闇に潜り、裏切り者を見届ける', desc: '暗黒面 +5 / 恐怖 +5', run: () => fx({ darkside: 5, fear: 5 }, '陛下は艦の暗がりで、謀叛者たちが互いに疑い合うさまを楽しんだ。') },
    ] },
  { id: 'tarkin_doctrine', once: true, prio: 48, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 5 && act('tarkin'), portrait: 'tarkin', speaker: 'ウィルハフ・ターキン', title: 'ターキン・ドクトリン',
    text: '「陛下。星系は軍の力ではなく、力への<b>恐怖</b>によって支配すべきです。私をグランド・モフに任じ、オーバーセクター全体を預けていただきたい」',
    choices: [
      { label: 'グランド・モフに任じ、ドクトリンを採る', desc: '毎年 恐怖 +2・反乱の怒り +1 / ターキンを最高位の一つ下へ', run: () => { S.flags.tarkinDoctrine = true; setRank(P('tarkin'), RANKS.TOP - 1); return fx({ fear: 5 }, 'ターキン・ドクトリンが発表された。'); } },
      { label: 'まだ早い', desc: 'ターキンの忠誠 -5', run: () => { P('tarkin').loyalty -= 5; return 'ターキンは表情を変えずに一礼した。'; } },
    ] },
  { id: 'empire_day', once: true, prio: 45, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 15 && P('pryce') && P('pryce').status !== 'dead', portrait: 'officer2', speaker: 'アリンダ・プライス総督', title: '帝国の日',
    text: '建国記念の「帝国の日」です。ロザル総督アリンダ・プライスがコルサントへ招かれ、ロザルの反乱分子の問題を報告しています。',
    choices: [
      { label: 'ヴェイダーをロザルへ派遣する', desc: 'ロザルの支配 +20 / 反乱勢力 -4 / ヴェイダーが「アソーカ・タノは生きている」と報告', run: () => { const l = planet('lothal'); if (l) l.control = Math.min(100, l.control + 20); if (S.rebels.active) S.rebels.strength = Math.max(0, S.rebels.strength - 4); const a = S.jedi.masters.find(m => m.id === 'ahsoka' && m.alive); if (a) a.found = true; return 'ヴェイダーはロザル星系の反乱艦隊を破った。「マスター、アソーカ・タノは生きております」'; } },
      { label: 'プライスに任せ、祝典を盛大に催す', desc: '支持 +4 / プライスの忠誠 +10', run: () => { const p = P('pryce'); p.loyalty = clamp100(p.loyalty + 10); return fx({ support: 4 }, 'インペリアル・センターの空を、TIEファイターの編隊が埋めた。'); } },
    ] },
  /* ── 年表 19〜10 BBY より ── */
  { id: 'bad_batch', once: true, prio: 47, cond: () => S.flags.empire && S.flags.order66 && S.year >= S.flags.empireYear, portrait: 'clone', speaker: '帝国軍最高司令部', title: 'クローン・フォース99の離反',
    text: '遺伝子改造クローン部隊「バッド・バッチ」が、少女オメガを連れてカミーノから離反しました。ただ一人残った狙撃手<b>クロスヘアー</b>は、帝国に忠実です。',
    choices: [
      { label: 'クロスヘアーに精鋭分隊を率いさせ、追わせる', desc: '兵の練度 +5 / 軍事力 +3 / 反乱勢力の芽を摘む', run: () => { S.quality = Math.min(60, (S.quality || 0) + 5); return fx({ military: 3 }, '非クローンの精鋭分隊がクロスヘアーのもとに編成された。'); } },
      { label: '放っておけ。たかが数人だ', desc: '反乱の怒り +2', run: () => { S.rebels.anger += 2; return '離反兵たちは銀河の辺境へ消えた。'; } },
    ] },
  { id: 'jedi_archives', once: true, prio: 46, cond: () => S.flags.empire && S.flags.order66 && act('anakin'), portrait: 'vader', speaker: 'ダース・ヴェイダー', title: 'ジェダイ・アーカイブ',
    text: '「マスター。テンプルの記録保管官<b>ジョカスタ・ヌー</b>が、ホロクロンの保管庫に忍び込みました。フォースを持つ子らの名簿が入っています」',
    choices: [
      { label: '粛清し、ホロクロンを奪え', desc: '暗黒面 +5 / 諜報 +6 / 尋問官部隊 +1', run: () => { S.inqCorps = (S.inqCorps || 0) + 1; return fx({ darkside: 5, intel: 6 }, 'ジョカスタ・ヌーはヴェイダーに粛清された。名簿は尋問団の手に渡った。'); } },
      { label: '泳がせて、他の生き残りへの手がかりにする', desc: '諜報 +10 / 疑念 +2', run: () => fx({ intel: 10, exposure: 2 }) },
    ] },
  { id: 'inquisitorius_hq', once: true, prio: 45, cond: () => S.flags.inquisitors && S.flags.empire && S.year >= S.flags.empireYear + 4, portrait: 'sith', speaker: '大尋問官', title: '尋問団の本部',
    text: '尋問官二人がヴェイダー卿に斬られました。尋問団はコルサントを離れ、月<b>ナー</b>の要塞へ本部を移したいと申し出ています。',
    choices: [
      { label: '要塞を与える', desc: 'クレジット -40 / 尋問官部隊 +2 / 疑念 -3', cond: () => S.res.credits >= 40, run: () => { S.inqCorps = (S.inqCorps || 0) + 2; return fx({ credits: -40, exposure: -3 }, '尋問官たちは海底の要塞に移った。'); } },
      { label: 'コルサントに留め、余の目の届く所に置け', desc: '尋問官の忠誠が上がる（恐怖 +2）', run: () => fx({ fear: 2 }) },
    ] },
  { id: 'vader_castle', once: true, prio: 44, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 5 && act('anakin') && planet('mustafar'), portrait: 'vader', speaker: 'ダース・ヴェイダー', title: 'ムスタファーの城',
    text: '「マスター。ムスタファーに城を築くことをお許しください」<br>設計を担うのは、古のシス卿モーミンの思念体。……だがヴェイダーの真の狙いは、フォースの集結点を開き<b>亡き妻を呼び戻す</b>ことにあるようです。',
    choices: [
      { label: '許す。ただし集結点には近づかせるな', desc: 'クレジット -50 / ヴェイダーの忠誠 +10 / 暗黒面 +5', cond: () => S.res.credits >= 50, run: () => { const v = act('anakin'); v.loyalty = clamp100(v.loyalty + 10); planet('mustafar').control = Math.min(100, planet('mustafar').control + 20); return fx({ credits: -50, darkside: 5 }, 'ムスタファーの溶岩の上に、黒い塔がそびえ立った。'); } },
      { label: '許す。集結点を開くのも見逃す', desc: '五分五分：成功ならヴェイダーの武勇 +8・忠誠 +15／失敗ならモーミン復活でムスタファーに騒乱', run: () => { const v = act('anakin'); if (Math.random() < 0.5) { v.s.force = Math.min(100, v.s.force + 8); v.loyalty = clamp100(v.loyalty + 15); return '扉は開かなかった。だが闇の淵を覗いたヴェイダーは、さらに強くなった（武勇 +8）。'; } planet('mustafar').control = Math.max(0, planet('mustafar').control - 25); hurt(5); return 'モーミンが蘇り、ムスタファーは騒乱に包まれた。ヴェイダーが鎮めたが、爪痕は深い。'; } },
      { label: '禁じる', desc: 'ヴェイダーの忠誠 -8', run: () => { act('anakin').loyalty -= 8; return '「……御意」'; } },
    ] },
  { id: 'battlecruisers', once: true, prio: 43, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 2, portrait: 'officer', speaker: 'クワット・ドライブ・ヤード社', title: '超巨大バトルクルーザー',
    text: 'インペリアル級に続き、クワット社が<b>アサーター級・ベラター級</b>の超巨大バトルクルーザーの試作を提案しています。',
    choices: [
      { label: '試作を発注する', desc: 'クレジット -150 / 新型旗艦「アサーター級バトルクルーザー Mk.Ⅰ」', cond: () => S.res.credits >= 150, run: () => { add('credits', -150); const d = addDesign({ cat: 'ssd', name: 'アサーター級バトルクルーザー Mk.Ⅰ', atk: 150, def: 140, spd: 22, cost: 240, months: 16 }); S.newDesigns.push(d.id); return 'クワットの軌道造船所で、巨大な船体が組み上がり始めた。'; } },
      { label: '見送る。インペリアル級で十分だ', run: () => '提案は棚上げされた。' },
    ] },
  { id: 'doctor_cylo', once: true, prio: 42, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 1, ...SEC, title: 'ドクター・サイロ',
    text: 'ヴェイダー卿の手術を担った科学者<b>ドクター・サイロ</b>が、人間をサイボーグの超兵士へ改造する研究を進めております。',
    choices: [
      { label: '資金を与える', desc: 'クレジット -50 / 兵の練度 +5 / 陛下の健康 +5（延命の技術）', cond: () => S.res.credits >= 50, run: () => { S.quality = Math.min(60, (S.quality || 0) + 5); add('health', 5); return fx({ credits: -50 }, 'サイロはモリットとアイオリン・アスタルテ兄妹にサイボーグ手術を施した。'); } },
      { label: '危うい。研究を止めさせる', run: () => 'サイロの研究所は閉ざされた。' },
    ] },
  { id: 'salient', once: true, prio: 41, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 2 && act('tarkin'), portrait: 'tarkin', speaker: 'ウィルハフ・ターキン', title: 'セイリエント戦役',
    text: '「セイリエント星系の反乱分子は、手加減なく壊滅させるべきです。見せしめが必要です」',
    choices: [
      { label: '壊滅させよ', desc: '恐怖 +8 / 反乱の怒り +6 / ターキンの功績', run: () => { S.rebels.anger += 6; gainMerit(P('tarkin'), 10, []); if (S.rebels.active) S.rebels.strength = Math.max(0, S.rebels.strength - 5); return fx({ fear: 8 }, 'セイリエントの反乱分子は根絶やしにされた。'); } },
      { label: '投降を許せ', desc: '支持 +3', run: () => fx({ support: 3 }) },
    ] },
  { id: 'hero_twins', once: true, prio: 40, cond: () => S.flags.ds === 1 && S.ds.progress >= 30, portrait: 'krennic', speaker: 'オーソン・クレニック', title: 'スーパーレーザーの試射',
    text: 'ブラックホール連星ヒーロー・ツインズで、カイバー・クリスタルを用いたスーパーレーザーの試射を行います。',
    choices: [
      { label: '立ち会う', desc: '建造 +5% / 恐怖 +3', run: () => { S.ds.progress = Math.min(100, S.ds.progress + 5); return fx({ fear: 3 }, '閃光が虚空を裂いた。主砲は成功した。'); } },
      { label: '報告だけでよい', desc: '建造 +3%', run: () => { S.ds.progress = Math.min(100, S.ds.progress + 3); return '試射は成功したとの報告が届いた。'; } },
    ] },
  { id: 'thrawn_found', once: true, prio: 39, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 4 && P('thrawn') && P('thrawn').status === 'hidden', portrait: 'thrawn', speaker: 'ヴォス・パーク大佐', title: '未知領域の異星人',
    text: '「陛下。辺境の惑星で、ただ一人で我が部隊を退けた青い肌の異星人を見つけました。チス族の<b>ミスローニュルオド</b>──『スローン』と名乗っております」',
    choices: [
      { label: '帝国アカデミーに入れよ。補佐にはイーライ・ヴァントを', desc: 'スローン（統率・謀略に秀でる）が登用候補に。忠誠 +10', run: () => { const t = P('thrawn'); t.status = 'candidate'; t.loyalty = clamp100(t.loyalty + 10); return 'スローンはアカデミーへ送られた。人間至上の帝国で、彼は異例の出世を遂げるだろう。'; } },
      { label: '異星人に用はない', run: () => '異星人は収容所へ送られた。' },
    ] },
  { id: 'zeffo', once: true, prio: 38, cond: () => S.flags.order66 && S.flags.empire && S.year >= S.flags.empireYear + 5, portrait: 'sith', speaker: '第二の姉妹', title: 'オーガー計画とホロクロン',
    text: '惑星ゼフォの古代遺跡で、マスター・イーノ・コルドヴァの<b>ホロクロン</b>が見つかりました。銀河中のフォース・センシティブの子らの名が記されています。生き残りのカル・ケスティスも狙っています。',
    choices: [
      { label: '尋問官に奪わせる', desc: '尋問官の謀略で勝負。成功で暗黒面 +6・尋問官部隊 +2・カルの居場所判明', run: () => { const p = clampP(0.45 + (S.inqCorps || 0) / 30 + S.res.intel / 300); if (Math.random() < p) { S.inqCorps = (S.inqCorps || 0) + 2; const c = S.jedi.masters.find(m => m.id === 'cal' && m.alive); if (c) c.found = true; return fx({ darkside: 6 }, `第二の姉妹はホロクロンを奪い返した（成功率 ${Math.round(p * 100)}%）。`); } return `カル・ケスティスがホロクロンを持ち去った（成功率 ${Math.round(p * 100)}%）。`; } },
      { label: '遺跡ごと封鎖する', desc: '諜報 +4', run: () => fx({ intel: 4 }) },
    ] },
  { id: 'eriadu_summit', once: true, prio: 37, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 6, portrait: 'officer', speaker: '帝国保安局', title: 'エリアドゥの帝国サミット',
    text: 'エリアドゥで帝国の首脳を集めたサミットが催されます。ソウ・ゲレラのパルチザンが会場レイヴンズ・ピークの爆破を企てているとの情報があります。',
    choices: [
      { label: '警備を倍にせよ', desc: 'クレジット -30 / 支持 +3', cond: () => S.res.credits >= 30, run: () => fx({ credits: -30, support: 3 }, 'サミットは滞りなく終わった。') },
      { label: '構わぬ。予定どおり開け', desc: '50%で会場が一部爆破（重臣が負傷・支持 -4）', run: () => { if (Math.random() < 0.5) return fx({ support: 2 }, 'パルチザンは近づくことすらできなかった。'); const o = officials()[0]; if (o) o.loyalty = clamp100(o.loyalty - 5); return fx({ support: -4 }, 'レイヴンズ・ピークの一部が爆破された！'); } },
    ] },
  { id: 'crimson_dawn', once: true, prio: 36, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 6, portrait: 'rebel', speaker: '帝国保安局', title: 'クリムゾン・ドーン',
    text: '犯罪シンジケート<b>クリムゾン・ドーン</b>の首領ドライデン・ヴォスが、ケッセルの精製コアクシウム（ハイパー燃料）を帝国に売りたいと持ちかけています。',
    choices: [
      { label: '取引する', desc: 'クレジット +60 / 艦隊の補給が楽に / ハット・カルテルとの関係 -10', run: () => { rel('hutt', -10); return fx({ credits: 60 }, 'コアクシウムが帝国の艦隊に流れ込んだ。'); } },
      { label: '摘発する', desc: '恐怖 +4 / 軍事力 -2', run: () => fx({ fear: 4, military: -2 }, 'クリムゾン・ドーンの拠点が急襲された。') },
    ] },
  { id: 'gorse', once: true, prio: 35, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 8, portrait: 'officer', speaker: 'デネトリアス・ヴィディアン伯爵', title: 'ゴース紛争',
    text: '「陛下。ソリライド採掘の効率のため、衛星シンダを破壊したく存じます。母星ゴースの住民に多少の被害は出ますが」',
    choices: [
      { label: '許可する', desc: 'クレジット +80 / 支持 -6 / 反乱の怒り +6', run: () => { S.rebels.anger += 6; return fx({ credits: 80, support: -6 }, 'シンダは砕け散った。'); } },
      { label: '止めさせる（スローネ艦長に阻止させる）', desc: '支持 +3 / レイ・スローネが臣下に', run: () => { const sl = P('sloane'); if (sl && sl.status !== 'dead') { sl.status = 'active'; sl.role = 'official'; } return fx({ support: 3 }, 'ヴィディアンの計画は阻まれた。スローネは〈アルティメイタム〉の正式な艦長となった。'); } },
    ] },
  /* ---- 帝国時代後期（10〜1 BBY） ---- */
  { id: 'kalgroon', once: true, prio: 33, cond: () => impY(-10), portrait: 'officer', speaker: '帝国軍', title: 'カルグルーンの蜂起',
    text: '帝国軍カルグルーン基地で、ペトルシアン労働者たちが蜂起しました。賭博師とドロイドが彼らを扇動したとの報告です。',
    choices: [
      { label: '鎮圧部隊を送る', desc: '恐怖 +3 / 軍事力 -3', run: () => fx({ fear: 3, military: -3 }, '蜂起は鎮圧された。扇動者のランド・カルリジアンは姿をくらました。') },
      { label: '待遇を改善する', desc: 'クレジット -20 / 支持 +2', run: () => fx({ credits: -20, support: 2 }) },
    ] },
  { id: 'vandor_coaxium', once: true, prio: 33, cond: () => impY(-10), portrait: 'officer', speaker: '帝国保安局', title: 'ヴァンドアのコアクシウム強奪',
    text: 'ヴァンドアで、帝国軍のコアクシウム輸送列車が襲われました。その後ケッセルのスパイス鉱山でも未精製コアクシウムが奪われ、密輸船がケッセル・ランを12パーセクで飛んだそうです。裏にはクリムゾン・ドーンがおります。',
    choices: [
      { label: 'ハイパー燃料の警備を強化する', desc: 'クレジット -20 / 諜報 +4 / ケッセルの支配 +8', run: () => { planet('kessel').control = Math.min(100, planet('kessel').control + 8); return fx({ credits: -20, intel: 4 }, '輸送路の警備が強化された。'); } },
      { label: 'クリムゾン・ドーンと手を組む', desc: 'クレジット +30 / 恐怖 -2', run: () => { S.flags.crimsonDeal = true; return fx({ credits: 30, fear: -2 }, '「犯罪組織も使いようだ」──ドライデン・ヴォスが死に、キーラが新たな顔役となった。'); } },
    ] },
  { id: 'ds_to_scarif', once: true, prio: 40, cond: () => impY(-9) && S.flags.ds === 1, portrait: 'krennic', speaker: 'オーソン・クレニック長官', title: 'デス・スター、スカリフへ',
    text: '建造中のデス・スターをスカリフ軌道へ移し、惑星の防御シールドのもとで最終工程に入りたく存じます。',
    choices: [
      { label: '「許す」', desc: 'デス・スター建造 +6% / スカリフの支配 +10', run: () => { S.ds.progress = Math.min(100, S.ds.progress + 6); planet('scarif').control = Math.min(100, planet('scarif').control + 10); return 'デス・スターはスカリフの軌道に移された。'; } },
      { label: 'ジオノーシスに留める', desc: '諜報 +3（秘密が守られる）', run: () => fx({ intel: 3 }) },
    ] },
  { id: 'leia_kidnap', once: true, prio: 42, cond: () => impY(-9) && master('obiwan') && master('obiwan').alive, portrait: 'mara', speaker: '第三の姉妹リーヴァ', title: '隠遁者をおびき出す策',
    text: 'オルデランの王女レイア・オーガナを誘拐させれば、ベイル・オーガナは必ずオビ＝ワン・ケノービに助けを求めます。隠遁していたあの男を、表へ引きずり出せましょう。',
    choices: [
      { label: '「やってみせよ」', desc: 'オビ＝ワンを討てるかもしれない（失敗すれば反乱が勢いづく）', run: () => {
        const m = master('obiwan'); m.found = true;
        if (Math.random() < 0.35 + (act('anakin') ? 0.15 : 0)) { m.alive = false; return fx({ fear: 6, darkside: 3 }, 'ジャビームのアジト、そして不毛の月で──ケノービはついに討たれた。'); }
        S.rebels.anger += 8; return fx({ fear: 2 }, 'ケノービはレイアを救い出し、ヒドゥン・パスとともに逃げ延びた。不毛の月で、ヴェイダーは旧師に敗れた。<br>（ケノービの居場所は判明した）');
      } },
      { label: '子どもを使う策は退ける', desc: '支持 +1', run: () => fx({ support: 1 }) },
    ] },
  { id: 'hidden_path', once: true, prio: 32, cond: () => impY(-9), portrait: 'vader', speaker: 'ダース・ヴェイダー', title: 'ヒドゥン・パス',
    text: 'ジェダイの生存者を逃がす地下組織「ヒドゥン・パス」の拠点が、ジャビームにあると判明しました。',
    choices: [
      { label: 'ヴェイダーに殲滅させる', desc: '恐怖 +4 / 潜伏するジェダイの居場所が判明する', run: () => { const m = S.jedi.masters.find(x => x.alive && !x.found); if (m) m.found = true; return fx({ fear: 4 }, `ヒドゥン・パスのアジトは焼き払われた。${m ? `逃亡者の記録から、${m.name}の潜伏先が判明した。` : ''}`); } },
      { label: '泳がせて全容を探る', desc: '諜報 +5', run: () => fx({ intel: 5 }) },
    ] },
  { id: 'tanalor', once: true, prio: 31, cond: () => impY(-9) && master('cal') && master('cal').alive, portrait: 'jedi', speaker: '尋問団', title: 'ジェダの襲撃とタナロー',
    text: 'ジェダイの生存者カル・ケスティスが、コーボーの深淵の先にある隠された星「タナロー」を探しています。裏切り者のボード・アクーナが、ジェダの隠れ家の場所を明かしました。',
    choices: [
      { label: 'ジェダを襲撃する', desc: '恐怖 +3 / カル・ケスティスを討てるかもしれない', run: () => { const m = master('cal'); m.found = true; if (Math.random() < 0.4) { m.alive = false; return fx({ fear: 3 }, 'ジェダのアーカイブは襲撃され、カル・ケスティスも討たれた。'); } return fx({ fear: 3 }, 'アーカイブは襲撃されたが、カルはタナローへ逃れた。そこは帝国から逃れる者たちの避難所になるという。'); } },
      { label: '放っておく', desc: '何も起こらない', run: () => '辺境の伝説など、捨て置けばよい。' },
    ] },
  { id: 'lasan', once: true, prio: 31, cond: () => impY(-7) && act('kallus'), portrait: 'officer', speaker: 'アレクサンドル・カラス', title: 'ラサン包囲戦',
    text: '惑星ラサンの民ラサットが帝国に抵抗を続けています。ディスラプターの使用許可をいただければ、根絶やしにしてご覧に入れます。',
    choices: [
      { label: '許可する', desc: '恐怖 +6 / 支持 -3 / 反乱の怒り +8', run: () => { S.rebels.anger += 8; P('kallus').loyalty += 4; gainMerit(P('kallus'), 20); return fx({ fear: 6, support: -3 }, 'ラサットはほぼ絶滅した。儀仗兵の隊長ゼブ・オレリオスだけが生き延びたという。'); } },
      { label: '降伏を勧告する', desc: '支持 +1', run: () => fx({ support: 1 }) },
    ] },
  { id: 'jelucan', once: true, prio: 30, cond: () => impY(-6), portrait: 'secretary', speaker: '帝国資源局', title: 'ジェルーカンの採掘',
    text: '惑星ジェルーカンの鉱山を全面的に開発すれば大きな収益が見込めます。ただし惑星は汚染されましょう。',
    choices: [
      { label: '採掘を拡大する', desc: 'クレジット +40 / 支持 -2', run: () => fx({ credits: 40, support: -2 }) },
      { label: '規模を抑える', desc: 'クレジット +15', run: () => fx({ credits: 15 }) },
    ] },
  { id: 'mandalore_saxon', once: true, prio: 33, cond: () => impY(-6), portrait: 'clone', speaker: '帝国軍', title: 'マンダロアの総督',
    text: 'マンダロリアンのガー・サクソンを惑星マンダロアの総督に任じ、インペリアル・スーパー・コマンドーを率いさせては。マンダロア帝国アカデミーでは、新兵器アーク・パルス・ジェネレーターの研究も進んでおります。',
    choices: [
      { label: 'サクソンを総督に任じる', desc: '軍事力 +6 / 恐怖 +2', run: () => { S.flags.saxon = true; return fx({ military: 6, fear: 2 }, 'ガー・サクソンがマンダロア総督となった。（その後、試作型ジェネレーターは逃亡した士官候補生サビーヌ・レンに破壊された）'); } },
      { label: 'マンダロリアンを信用しない', desc: '何も起こらない', run: () => 'マンダロリアンは、誰にも従わぬ。' },
    ] },
  { id: 'mando_civil_war', once: true, prio: 32, cond: () => impY(-2) && S.flags.saxon, portrait: 'rebel', speaker: '帝国保安局', title: 'マンダロリアン内戦',
    text: 'クローネストでの決闘で、サビーヌ・レンがガー・サクソンを破りました。レン氏族が帝国に背き、マンダロリアン内戦が始まっています。',
    choices: [
      { label: '帝国軍で反乱氏族を討つ', desc: '軍事力 -6 / 恐怖 +3', run: () => fx({ military: -6, fear: 3 }, '内戦は泥沼化した。') },
      { label: '氏族同士で争わせておく', desc: '反乱勢力 +2', run: () => { if (S.rebels.active) S.rebels.strength = Math.min(95, S.rebels.strength + 2); return 'マンダロアは混乱の渦にある。'; } },
    ] },
  { id: 'kreegyr', once: true, prio: 35, cond: () => impY(-5), portrait: 'officer', speaker: '帝国保安局（ISB）', title: 'クリーガーの罠',
    text: 'ロザッシュ宇宙軍基地から盗まれた遮蔽装置は、アント・クリーガー率いる「新分離主義連合」の手に渡りました。彼らはスペルハウスの製油所を襲う計画です。<br>内通者の情報で、計画は筒抜けでございます。',
    choices: [
      { label: '泳がせて一網打尽にする', desc: '反乱勢力 -6 / 諜報 +3', run: () => { if (S.rebels.active) S.rebels.strength = Math.max(0, S.rebels.strength - 6); return fx({ intel: 3 }, 'スペルハウスで待ち伏せた帝国軍は、クリーガーの部隊を全滅させた。'); } },
      { label: '先に拠点を叩く', desc: '恐怖 +2', run: () => fx({ fear: 2 }) },
    ] },
  { id: 'ferrix', once: true, prio: 34, cond: () => impY(-5), portrait: 'officer', speaker: '帝国保安局（ISB）', title: 'フェリックスの事件',
    text: 'プリオックス＝モーラーナの職員2名が殺害され、犯人キャシアン・アンドーを逃した失態で、企業警備はモーラーニ星系の支配権を失いました。惑星フェリックスは帝国軍が占領しております。',
    choices: [
      { label: 'デドラ・ミーロ監査官に捜査させる', desc: '諜報 +5 / 反乱の怒り +3', run: () => { S.rebels.anger += 3; return fx({ intel: 5 }, 'ISBのデドラ・ミーロが「アクシス」と呼ばれる反乱の組織者を追い始めた。'); } },
      { label: '住民に厳罰を科す', desc: '恐怖 +4 / 支持 -2 / 反乱の怒り +6', run: () => { S.rebels.anger += 6; return fx({ fear: 4, support: -2 }, '葬儀のさなか、フェリックスの住民がリックス通りで暴動を起こした。'); } },
    ] },
  { id: 'narkina5', once: true, prio: 33, cond: () => impY(-5), portrait: 'officer', speaker: '帝国刑務局', title: 'ナーキーナ5の脱獄',
    text: 'ナーキーナ5の帝国刑務所で、囚人たちが一斉に脱獄しました。公序再判決指令で送られた者たちです。',
    choices: [
      { label: '警備を倍にする', desc: 'クレジット -20 / 恐怖 +2', run: () => fx({ credits: -20, fear: 2 }) },
      { label: '指令を緩める', desc: '支持 +2 / 反乱の怒り -4', run: () => { S.rebels.anger = Math.max(0, S.rebels.anger - 4); return fx({ support: 2 }); } },
    ] },
  { id: 'spectres', once: true, prio: 36, cond: () => impY(-5), portrait: 'rebel', speaker: '帝国保安局', title: 'ロザルのスペクターズ',
    text: '惑星ロザルで、反乱分子「スペクターズ」が補給船団を襲っています。一味にはジェダイの生き残りケイナン・ジャラスと、フォース感応者の少年エズラ・ブリッジャーがいるようです。',
    choices: [
      { label: '大尋問官を差し向ける', desc: 'ケイナンを討てるかもしれない / 恐怖 +2', run: () => { const m = master('kanan'); if (m && m.alive) { m.found = true; if (Math.random() < 0.3) { m.alive = false; return fx({ fear: 2 }, 'ケイナン・ジャラスは討たれた。'); } } S.rebels.anger += 4; return fx({ fear: 2 }, '大尋問官は取り逃がした。スペクターズはウーキーの奴隷たちを解放して逃げ去った。'); } },
      { label: 'ロザルの支配を固める', desc: 'ロザルの支配 +12 / クレジット -20', run: () => { planet('lothal').control = Math.min(100, planet('lothal').control + 12); return fx({ credits: -20 }); } },
    ] },
  { id: 'isd2', once: true, prio: 45, cond: () => impY(-5) && bestDesign('sd'), portrait: 'officer', speaker: 'クワット・ドライブ・ヤード社', title: 'インペリアルⅡ級スター・デストロイヤー',
    text: 'クワット・ドライブ・ヤード社が、改良型のインペリアルⅡ級スター・デストロイヤーを完成させました。',
    choices: [
      { label: '採用する', desc: 'クレジット -60 / 新型艦の設計 / クワットとの関係 +5', cond: () => S.res.credits >= 60, run: () => { add('credits', -60); rel('kuat', 5); const d = addDesign({ cat: 'sd', name: 'インペリアルⅡ級スター・デストロイヤー', atk: 72, def: 70, spd: 42, cost: 65, months: 8 }); S.newDesigns.push(d.id); return 'インペリアルⅡ級が帝国艦隊に加わった。艦艇タブで発注できる。'; } },
      { label: '見送る', desc: '何も起こらない', run: () => '既存の艦で十分だ。' },
    ] },
  { id: 'grand_inquisitor_falls', once: true, prio: 34, cond: () => impY(-4), portrait: 'tarkin', speaker: 'ターキン総督', title: 'ムスタファーの戦闘',
    text: 'ロザルを訪れたターキン総督が反乱者を処刑し、ジェダイのケイナン・ジャラスを捕らえました。しかし反乱軍がムスタファー星系で救出作戦を起こし、大尋問官はケイナンとの戦いで命を落としました。',
    choices: [
      { label: '「代わりの尋問官を差し向けよ」', desc: '恐怖 +2 / 反乱勢力 +2', run: () => { if (S.rebels.active) S.rebels.strength = Math.min(95, S.rebels.strength + 2); return fx({ fear: 2 }, '第五の兄弟と第七の姉妹が任に就いた。'); } },
      { label: 'ヴェイダーにロザルを包囲させる', desc: 'ロザルの支配 +15 / 反乱勢力 -3', run: () => { planet('lothal').control = Math.min(100, planet('lothal').control + 15); if (S.rebels.active) S.rebels.strength = Math.max(0, S.rebels.strength - 3); return 'ヴェイダーはフェニックス戦隊を奇襲し、旗艦を沈めた。そして報告した──「アソーカ・タノは生きております」。'; } },
    ] },
  { id: 'tie_avenger', once: true, prio: 32, cond: () => impY(-4), portrait: 'officer', speaker: 'サイナー社', title: 'TIEアヴェンジャー強奪',
    text: 'サイナー・テスト施設73から、試作機TIEアヴェンジャーが反乱者キャシアン・アンドーに奪われました。',
    choices: [
      { label: '施設の警備を見直す', desc: 'クレジット -15 / 諜報 +3', run: () => fx({ credits: -15, intel: 3 }) },
      { label: '技術者を処罰する', desc: '恐怖 +2', run: () => fx({ fear: 2 }) },
    ] },
  { id: 'ghorman_project', once: true, prio: 38, cond: () => impY(-4) && S.flags.ds === 1, portrait: 'krennic', speaker: 'オーソン・クレニック長官', title: 'ゴーマン計画',
    text: 'デス・スターのエネルギー源の研究には、惑星ゴーマンのカルカイト鉱床が欠かせません。ゴーマンの住民を「反逆者」に仕立て、正当な理由で鉱床を接収する──それが「ゴーマン計画」でございます。',
    choices: [
      { label: '計画を承認する', desc: 'デス・スター建造 +8% / 反乱の怒り +6', run: () => { S.ds.progress = Math.min(100, S.ds.progress + 8); S.rebels.anger += 6; S.flags.ghormanProject = true; return 'ISBがゴーマンに工作員を送り込んだ。'; } },
      { label: '別の鉱床を探す', desc: 'クレジット -40', run: () => fx({ credits: -40 }) },
    ] },
  { id: 'malachor', once: true, prio: 37, cond: () => impY(-3) && (act('anakin') || S.seen.vader_born), portrait: 'vader', speaker: 'ダース・ヴェイダー', title: 'マラコアのシス・テンプル',
    text: '惑星マラコアの古いシス・テンプルに、反乱者のジェダイたちが入り込みました。かつて弟子だったアソーカ・タノもいるようです。',
    choices: [
      { label: 'ヴェイダーを向かわせる', desc: 'アソーカを討てるかもしれない / 暗黒面 +2', run: () => { const m = master('ahsoka'); if (m && m.alive) { m.found = true; if (Math.random() < 0.35) { m.alive = false; return fx({ darkside: 2 }, 'アソーカ・タノは崩れゆくテンプルの奥に消えた。'); } } add('darkside', 2); return 'テンプルは崩壊した。アソーカは「はざまの世界」を通じて生き延びたという。（ケイナンはモールに視力を奪われた）'; } },
      { label: '神殿を封じる', desc: '何も起こらない', run: () => 'シスの遺物は眠ったままとなった。' },
    ] },
  { id: 'panaka', once: true, prio: 36, cond: () => impY(-3), portrait: 'officer', speaker: '帝国保安局', title: 'モフ・パナカ暗殺',
    text: '衛星オノアムで、ナブーのモフ・クアーシュ・パナカがパルチザンに暗殺されました。陛下の故郷を守ってきた古い忠臣でございます。',
    choices: [
      { label: '報復を命じる', desc: '恐怖 +4 / 反乱勢力 -3 / 反乱の怒り +6', run: () => { if (S.rebels.active) S.rebels.strength = Math.max(0, S.rebels.strength - 3); S.rebels.anger += 6; return fx({ fear: 4 }, 'パルチザンへの報復が始まった。'); } },
      { label: '国葬で弔う', desc: '支持 +3 / ナブーの支配 +5', run: () => { planet('naboo').control = Math.min(100, planet('naboo').control + 5); return fx({ support: 3 }, '忠臣は国葬で弔われた。'); } },
    ] },
  { id: 'thrawn_grand_admiral', once: true, prio: 44, cond: () => impY(-2) && act('thrawn') && act('thrawn').role === 'official', portrait: 'thrawn', speaker: 'スローン', title: 'バトンの反乱',
    text: '“ナイトスワン”ことネヴィル・シグニの反乱を、スクリム・アイランドとクリークパス精製所で鎮めました。もっとも、私が平和的な解決を探っているあいだに、アリンダ・プライス総督が施設を爆破してしまいましたが。',
    choices: [
      { label: 'スローンを大提督に任じる', desc: 'スローンの忠誠 +10・階級が上がる / 軍事力 +5', run: () => { const t = P('thrawn'); t.loyalty += 10; if (t.rank < RANKS.TOP - 1) setRank(t, t.rank + 1); S.flags.grandAdmiral = true; return fx({ military: 5 }, 'チス人のスローンが帝国史上初の異星人の大提督となった。'); } },
      { label: 'プライス総督を称える', desc: '恐怖 +3', run: () => { const p = act('pryce'); if (p) p.loyalty += 6; return fx({ fear: 3 }, '容赦のない鎮圧は、恐怖とともに語り継がれた。'); } },
    ] },
  { id: 'atollon', once: true, prio: 40, cond: () => impY(-2) && S.rebels.active && !S.rebels.crushed, portrait: 'thrawn', speaker: () => act('thrawn') ? 'スローン大提督' : '帝国艦隊', title: 'アトロンの戦い',
    text: '反乱軍の秘密基地「チョッパー基地」が惑星アトロンにあると突き止めました。第7艦隊で強襲いたします。',
    choices: [
      { label: '艦隊で強襲する', desc: '反乱勢力 -8 / 軍事力 -6', run: () => { if (S.rebels.active) S.rebels.strength = Math.max(0, S.rebels.strength - (act('thrawn') ? 10 : 6)); return fx({ military: -6 }, '反乱軍はロザル攻撃作戦を中止し、基地を放棄して逃げ散った。ジュン・サトー中佐は自艦ごと特攻し、コンスタンチン提督を道連れにした。'); } },
      { label: '基地を監視して泳がせる', desc: '諜報 +5', run: () => fx({ intel: 5 }) },
    ] },
  { id: 'mothma_defects', once: true, prio: 45, cond: () => impY(-2) && (S.flags.ghorman || S.flags.ghormanProject), portrait: 'amedda', speaker: 'マス・アメダ', title: 'モン・モスマの離反',
    text: 'モン・モスマ議員が元老院でゴーマンの件を糾弾し、陛下を名指しで批判したうえで逃亡しました。ダントゥイン軌道から「反乱同盟宣言」を発し、共和国再建のための同盟が正式に結成されたとのことです。モン・カラマリの艦隊も合流しております。',
    choices: [
      { label: '「反逆者どもを根絶やしにせよ」', desc: '恐怖 +5 / 反乱勢力 +5', run: () => { S.rebels.active = true; S.rebels.strength = Math.min(95, (S.rebels.strength || 25) + 5); return fx({ fear: 5 }, '銀河を二分する戦いが、名実ともに始まった。'); } },
      { label: '元老院の締めつけを強める', desc: '支持 -3 / 諜報 +6', run: () => fx({ support: -3, intel: 6 }, '議員たちの通信はすべて監視下に置かれた。') },
    ] },
  { id: 'maul_tatooine', once: true, prio: 30, cond: () => impY(-2) && master('obiwan') && master('obiwan').alive && P('maul') && P('maul').status !== 'active' && P('maul').status !== 'dead', portrait: 'maul', speaker: '帝国情報部', title: '砂漠の決着',
    text: 'かつてのシス卿モールが、タトゥイーンでオビ＝ワン・ケノービと対決し、斬り伏せられたとの報告です。ケノービはタトゥイーンで何かを守っているようです。',
    choices: [
      { label: 'タトゥイーンを調べさせる', desc: 'ケノービの居場所が判明 / 諜報 +2', run: () => { P('maul').status = 'dead'; const m = master('obiwan'); m.found = true; m.loc = 'tatooine'; return fx({ intel: 2 }, 'モールは死んだ。ケノービはタトゥイーンに潜んでいる。'); } },
      { label: '捨て置く', desc: '何も起こらない', run: () => { P('maul').status = 'dead'; return '過去の亡霊同士の争いにすぎぬ。'; } },
    ] },
  /* ---- 銀河内戦（1 BBY〜4 ABY） ---- */
  { id: 'lothal_liberation', once: true, prio: 41, cond: () => impY(-1) && act('thrawn') && act('thrawn').role === 'official' && !planet('lothal').destroyed, portrait: 'thrawn', speaker: 'スローン大提督', title: 'ロザルの戦い',
    text: '反乱者たちがプライス総督を捕らえ、ロザルのキャピタル・シティの帝国複合施設を占拠しました。軌道爆撃で街ごと焼き払う許可を。少年エズラ・ブリッジャーが投降を申し出てはおりますが。',
    choices: [
      { label: '爆撃を許可する', desc: 'ロザルの支配 -20 / 恐怖 +6 / 反乱勢力 -5', run: () => { planet('lothal').control = Math.max(0, planet('lothal').control - 20); if (S.rebels.active) S.rebels.strength = Math.max(0, S.rebels.strength - 5); return fx({ fear: 6 }, 'キャピタル・シティは炎に包まれた。'); } },
      { label: 'エズラの投降を受け入れる', desc: 'スローンが行方不明になるおそれ（35%）／ロザルは解放される', run: () => {
        planet('lothal').control = Math.max(0, planet('lothal').control - 30);
        if (Math.random() < 0.35) { const t = P('thrawn'); t.status = 'hidden'; t.post = null; t.role = null; S.flags.thrawnLost = true; return 'パーギルの群れが第7艦隊を圧倒し、エズラとスローンを乗せた〈キメラ〉をハイパースペースの彼方へ連れ去った。<br><b>スローン大提督は行方不明となった。</b>'; }
        return 'ドームは打ち上げられて破壊され、ロザルは解放された。スローンはかろうじて脱出した。'; } },
    ] },
  { id: 'axis_raid', once: true, prio: 38, cond: () => impY(-1), portrait: 'officer', speaker: '帝国保安局（ISB）', title: 'アクシスの隠れ家',
    text: 'デドラ・ミーロ監査官が、反乱ネットワークの構築者「アクシス」ことルーセン・レイエルを追い詰めました。ISB戦術部隊で隠れ家を襲撃いたします。',
    choices: [
      { label: '襲撃を命じる', desc: '50%で反乱勢力 -8。失敗すると反乱がデス・スターの情報を得る', run: () => {
        if (Math.random() < 0.5) { if (S.rebels.active) S.rebels.strength = Math.max(0, S.rebels.strength - 8); return fx({ intel: 4 }, 'レイエルは捕らえられ、ネットワークは寸断された。'); }
        S.flags.axisLeak = true; S.rebels.anger += 6; return 'レイエルは自決を図り、腹心クレヤ・マーキが口封じに彼を殺した。だが入手された情報はヤヴィン4に届いた。パータガス少佐は自決し、ミーロは収監された。'; } },
      { label: '監視を続ける', desc: '諜報 +3', run: () => fx({ intel: 3 }) },
    ] },
  { id: 'eadu', once: true, prio: 44, cond: () => impY(-1) && S.flags.ds === 1 && act('galen'), portrait: 'krennic', speaker: 'オーソン・クレニック長官', title: 'イードゥーの研究所',
    text: '帝国貨物パイロットのボーディー・ルックが離反しました。ゲイレン・アーソが彼に何かを託したようです。研究所のある惑星イードゥーに、反乱軍が近づいております。',
    choices: [
      { label: 'ゲイレンを守る', desc: 'クレジット -20 / デス・スターの弱点が漏れる危険が下がる', run: () => { S.flags.galenSabotage = false; return fx({ credits: -20 }, '研究所の防備が固められた。'); } },
      { label: '技術者たちを処刑する', desc: '恐怖 +3 / ゲイレン・アーソが死ぬ', run: () => { kill(P('galen')); return fx({ fear: 3 }, '反乱軍の爆撃のさなか、ゲイレン・アーソは死んだ。彼が仕込んだ弱点を知る者は、もういない──はずだった。'); } },
    ] },
  { id: 'inferno_squad', once: true, prio: 36, cond: () => impY(0) && (S.flags.plansStolen || S.flags.ds === 3), portrait: 'officer', speaker: '帝国保安局（ISB）', title: 'インフェルノ分隊',
    text: 'スカリフとヤヴィンでの失態を受け、ギャリック・ヴェルシオ提督が情報漏洩への対策として精鋭「インフェルノ分隊」を編成しました。パルチザンの残党「ドリーマーズ」の掃討に向かわせます。',
    choices: [
      { label: '承認する', desc: 'クレジット -30 / 諜報 +8 / 反乱勢力 -4', cond: () => S.res.credits >= 30, run: () => { add('credits', -30); if (S.rebels.active) S.rebels.strength = Math.max(0, S.rebels.strength - 4); return fx({ intel: 8 }, 'アイデン・ヴェルシオの分隊は、ジェオシンでドリーマーズを一掃した。'); } },
      { label: '不要だ', desc: '何も起こらない', run: () => '帝国に裏切り者などおらぬ。' },
    ] },
  { id: 'eneb_ray', once: true, prio: 46, cond: () => impY(0) && S.rebels.active && !S.rebels.crushed, portrait: 'guard', speaker: 'ロイヤル・ガード', title: 'アース＝エノの暗殺未遂',
    text: '陛下の行幸先、アース＝エノ刑務所で、反乱軍のエネブ・レイが暗殺を企てております。',
    choices: [
      { label: 'ロイヤル・ガードに任せる', desc: 'ガードが多いほど安全', run: () => { const ok = Math.random() < 0.5 + guardPower('emperor') / 700; if (ok) return fx({ fear: 4 }, '暗殺は失敗に終わり、加担した反体制派の議員たちは始末された。'); hurt(15); guardLoss('emperor', 1); return fx({ fear: 2 }, '刺客の一撃が陛下をかすめた（健康 -15）。ガードが一人倒れた。'); } },
      { label: '罠にかけて一網打尽にする', desc: '諜報 +4 / 支持 -2（議員の粛清）', run: () => fx({ intel: 4, support: -2 }, '暗殺計画に加わった議員たちは、計画ごと消えた。') },
    ] },
  { id: 'shu_torun', once: true, prio: 35, cond: () => impY(0), portrait: 'vader', speaker: 'ダース・ヴェイダー', title: 'シュー＝トラン戦争',
    text: '鉱物資源の惑星シュー＝トランの国王が、帝国への納付を怠っております。王を除き、王女トリオスを女王に据えてはいかがでしょう。',
    choices: [
      { label: '王を除いてトリオスを女王に据える', desc: 'クレジット +35 / 恐怖 +3', run: () => { S.flags.trios = true; return fx({ credits: 35, fear: 3 }, 'トリオス女王は忠実に鉱石を納めている。（鉱石貴族の反乱は、ヴェイダーと女王が鎮圧した）'); } },
      { label: '交渉で納めさせる', desc: 'クレジット +15', run: () => fx({ credits: 15 }) },
    ] },
  { id: 'cylo_betrayal', once: true, prio: 37, cond: () => impY(0) && S.seen.doctor_cylo, portrait: 'vader', speaker: 'ダース・ヴェイダー', title: 'サイロの裏切り',
    text: 'ドクター・サイロがクワットで〈エグゼクター〉の乗っ取りを企てましたが、阻止しました。サイロのクローンは一体残らず始末しております。',
    choices: [
      { label: '「よくやった」', desc: 'ヴェイダーの忠誠 +5 / 恐怖 +2', run: () => { const v = act('anakin'); if (v) v.loyalty += 5; return fx({ fear: 2 }, 'サイロの研究は闇に葬られた。'); } },
      { label: 'サイロの研究成果を接収する', desc: '暗黒面 +2 / エグゼゴル計画 +5', run: () => { if (S.exegol.started) S.exegol.progress = Math.min(100, S.exegol.progress + 5); return fx({ darkside: 2 }, 'クローン技術の記録は、エグゼゴルへ送られた。'); } },
    ] },
  { id: 'imperialis', once: true, prio: 30, cond: () => impY(0), portrait: 'secretary', speaker: '侍従官スライ・ムーア', title: '盗まれた皇帝のシャトル',
    text: '陛下のシャトル〈インペリアリス〉が、ランド・カルリジアンという賭博師に盗まれました。',
    choices: [
      { label: '取り戻させる', desc: 'クレジット -15', run: () => fx({ credits: -15 }, '〈インペリアリス〉は回収された。積まれていた古いシスの遺物は無事だった。') },
      { label: '新しいシャトルを作らせる', desc: 'クレジット -25 / 支持 +1', run: () => fx({ credits: -25, support: 1 }) },
    ] },
  { id: 'exegol_fleet', once: true, prio: 40, cond: () => impY(0) && S.exegol.started, portrait: 'sith', speaker: 'シス・エターナル', title: 'エグゼゴルの艦隊',
    text: 'シス・エターナルの信徒たちが、エグゼゴルの地下で新型スター・デストロイヤーの艦隊を建造し始めました。',
    choices: [
      { label: '「建造を急がせよ」', desc: 'クレジット -50 / エグゼゴル計画 +10', cond: () => S.res.credits >= 50, run: () => { add('credits', -50); S.exegol.progress = Math.min(100, S.exegol.progress + 10); S.flags.exegolFleet = true; return 'エグゼゴルの暗闇で、艦隊が静かに形を成していく。'; } },
      { label: '時を待つ', desc: '何も起こらない', run: () => '急ぐことはない。' },
    ] },
  { id: 'mon_cala_revolt', once: true, prio: 38, cond: () => impY(1) && S.rebels.active && !S.rebels.crushed, portrait: 'officer', speaker: '帝国情報部', title: 'モン・カラの反乱',
    text: '監禁中のリー＝チャー王の最期の言葉が放送され、モン・カラの軌道で戦闘が起きています。モン・カラ貿易艦隊が帝国から離反し、反乱軍に加わろうとしております。',
    choices: [
      { label: '艦隊で阻止する', desc: '軍事力 -6 / モン・カラマリとの関係 -10', run: () => { add('military', -6); rel('mon', -10); return '多くの艦は沈んだが、一部は反乱軍に合流した。'; } },
      { label: '見逃して後で叩く', desc: '反乱勢力 +6', run: () => { S.rebels.strength = Math.min(95, S.rebels.strength + 6); rel('mon', -5); return 'モン・カラマリ・スター・クルーザーは反乱軍に加わった。'; } },
    ] },
  { id: 'mako_ta', once: true, prio: 42, cond: () => impY(1) && S.rebels.active && !S.rebels.crushed && S.flags.trios, portrait: 'vader', speaker: 'ダース・ヴェイダー', title: 'マコ＝タの戦い',
    text: 'トリオス女王は二重スパイとして反乱軍に潜り込んでおりました。反乱軍の新艦隊が、マコ＝タ宇宙ドックで発進式典を開くそうです。',
    choices: [
      { label: 'デス小艦隊で奇襲する', desc: '反乱勢力 -15 / 軍事力 -4', run: () => { S.rebels.strength = Math.max(0, S.rebels.strength - 15); add('military', -4); return fx({ fear: 4 }, '反乱軍は新クルーザーの半数と戦闘機の9割を失い、ドドンナ将軍ら高官が戦死した。（生き残ったパイロットたちは「ローグ中隊」を結成した）'); } },
      { label: '女王をさらに泳がせる', desc: '諜報 +6', run: () => fx({ intel: 6 }) },
    ] },
  { id: 'hoth', once: true, prio: 48, cond: () => impY(3) && S.rebels.active && !S.rebels.crushed && !planet('hoth').destroyed, portrait: 'officer', speaker: '帝国艦隊', title: 'ホスの戦い',
    text: '探査ドロイドが、氷の惑星ホスで反乱軍の「エコー基地」を発見しました。',
    choices: [
      { label: 'ブリザード部隊を降下させる', desc: '反乱勢力 -12 / 軍事力 -4（地上部隊が多いほど有利）', run: async () => { const w = Math.min(0.92, groundPower() / 500 + 0.5); const win = Math.random() < w; await siegeCine(planet('hoth'), { enemy: true, win, result: win ? 'エコー基地、陥落' : '反乱軍、脱出', sub: 'ホスの戦い' }); add('military', -4); S.rebels.strength = Math.max(0, S.rebels.strength - (win ? 12 : 6)); return fx({ fear: 4 }, win ? 'AT-ATがシールド発生装置を破壊し、反乱同盟は多大な犠牲を払ってホスから撤退した。' : '反乱軍の輸送船の多くは、イオン砲の援護で逃げ延びた。〈ミレニアム・ファルコン〉は小惑星帯に消えた。'); } },
      { label: '軌道から爆撃する', desc: '反乱勢力 -6 / 恐怖 +3', run: () => { S.rebels.strength = Math.max(0, S.rebels.strength - 6); return fx({ fear: 3 }, 'シールドが爆撃を阻んだ。オゼル提督は早すぎる出現の責任を問われた。'); } },
    ] },
  { id: 'cloud_city', once: true, prio: 44, cond: () => impY(3) && S.seen.hoth && act('anakin'), portrait: 'vader', speaker: 'ダース・ヴェイダー', title: 'クラウド・シティの罠',
    text: 'ベスピンのクラウド・シティに罠を張りました。若きスカイウォーカーは、友を救いに必ず来ます。',
    choices: [
      { label: '「捕らえて余のもとへ連れてまいれ」', desc: 'ルークの暗黒面への誘惑 +10 / ヴェイダーの忠誠 -5（息子への執着）', run: () => { const l = P('luke'); if (l) l.susc = Math.min(100, (l.susc || 0) + 10); const v = act('anakin'); if (v) v.loyalty -= 5; S.flags.cloudCity = true; return fx({ fear: 3 }, 'ヴェイダーはルークに「わたしがお前の父だ」と明かした。ルークは奈落へ身を投げて逃れた。ベスピンは帝国に占領され、カーボン凍結されたハン・ソロはボバ・フェットに引き渡された。'); } },
      { label: '「殺してしまえ」', desc: 'ヴェイダーの忠誠 -10', run: () => { const v = act('anakin'); if (v) v.loyalty -= 10; return 'ヴェイダーは命令に従わなかった。ルークは逃げ延びた。'; } },
    ] },
  { id: 'bothan_spies', once: true, prio: 50, cond: () => S.flags.ds2 === 1 && S.rebels.active && !S.rebels.crushed && !S.flags.endorDone, portrait: 'emperor', speaker: '皇帝', title: 'ボサンのスパイ',
    text: '第二デス・スターの情報が、ボサンのスパイの手で反乱軍に渡ろうとしている。……いや、渡るように仕向けたのだ。「余がエンドアにいる」と知れば、奴らは全艦隊で押し寄せよう。',
    choices: [
      { label: '情報をわざと流す', desc: 'エンドアの罠が有利になる', run: () => { S.flags.bothanLeak = true; return '多くのボサン人が命を落として持ち帰った情報は、陛下の書いた筋書きどおりだった。'; } },
      { label: 'スパイを始末する', desc: '諜報 +4', run: () => fx({ intel: 4 }) },
    ] },
  { id: 'mimban', once: true, prio: 34, cond: () => S.flags.empire && S.year >= S.flags.empireYear + 9, portrait: 'clone', speaker: '帝国軍最高司令部', title: 'ミンバン戦役',
    text: '泥の惑星ミンバンで、帝国地上軍が現地勢力との消耗戦に陥っています。',
    choices: [
      { label: '増援を送って制圧する', desc: '軍事力 -4 / クレジット +30（鉱物資源）', run: () => fx({ military: -4, credits: 30 }, 'ミンバンは制圧された。（戦場からは、チューバッカという名のウーキーと若い兵士が脱走したという）') },
      { label: '撤退する', desc: '支持 -2', run: () => fx({ support: -2 }) },
    ] },
  /* ── 銀河内戦（ヤヴィン以後） ── */
  { id: 'tagge_supreme', once: true, prio: 78, cond: () => S.flags.ds === 3, portrait: 'officer2', speaker: 'カシオ・タッグ将軍', title: '大将軍の任命',
    text: 'デス・スターは失われ、グランド・モフ・ターキンら多くの将校も戦死しました。単一兵器への依存を戒めていたタッグ将軍を、軍事問題全般を統括する<b>大将軍</b>に任じますか？',
    choices: [
      { label: 'タッグを大将軍に任じ、ヴェイダーをその下に置く', desc: '軍事力 +12 / タッグ（統率82）が最高司令官に / ヴェイダーは一階級下へ（忠誠 -10）。のちに陛下が戻すこともできる', run: () => { const tk = P('tarkin'); if (tk && tk.status === 'active') { tk.status = 'dead'; tk.role = null; tk.post = null; } const t = P('tagge'); appoint(t, 'military'); setRank(t, RANKS.TOP); const v = act('anakin'); let note = ''; if (v) { v.loyalty = clamp100(v.loyalty - 10); if (v.rank >= RANKS.TOP) { setRank(v, RANKS.TOP - 1); note = `<br>${dn(v)}は${rankNameOf(RANKS.TOP - 1)}に降格された。`; } } return fx({ military: 12 }, '大将軍タッグが帝国軍最高司令官に就き、アウター・リムの海賊と犯罪組織の討伐を始めた。' + note + '<br><small>※階級と役職はいつでも陛下の意向で変えられます（「シスの系譜」「人事」の▲▼・任命）。</small>'); } },
      { label: 'ヴェイダーに挽回の機会を与える', desc: '弟子の忠誠 +5 / 反乱勢力 +5（サイムーン1で兵器廠アルファが破壊される）', run: () => { const v = act('anakin'); if (v) v.loyalty = clamp100(v.loyalty + 5); S.rebels.strength = Math.min(95, S.rebels.strength + 5); return 'ヴェイダーは黙して頭を垂れた。'; } },
    ] },
  { id: 'hutt_pact', once: true, prio: 60, cond: () => S.flags.empire && (S.flags.yavinDone || S.year >= 0) && fac('hutt'), portrait: 'officer', speaker: '帝国軍最高司令部', title: 'ハットとの協定',
    text: '軍需品の原料を適正な価格で供給できるのはハットだけです。ジャバ・ザ・ハットとの協定のため、ヴェイダーをタトゥイーンへ送りますか？',
    choices: [
      { label: '協定を結び、裏社会での地位を認める', desc: 'ハット・カルテルとの関係 +30 / 毎年クレジット +6 / 競合する犯罪組織を討つ', run: () => { rel('hutt', 30); S.flags.huttPact = true; return 'ハットは帝国と手を結んだ。ソン＝トゥール・プライドは帝国軍に滅ぼされた。'; } },
      { label: '犯罪組織はすべて潰す', desc: '恐怖 +5 / ハット・カルテルとの関係 -30', run: () => { rel('hutt', -30); return fx({ fear: 5 }); } },
    ] },
  { id: 'empire_org', once: true, prio: 96, cond: () => S.flags.empire, ...SEC, title: '帝国の組織',
    text: '帝国は樹立されました。ですが、まだ器にすぎません。<br>艦隊、保安局、宣伝、財務──どのような部署を置き、誰を長官に任じ、何百万の人員を動かすか。<br><b>陛下ご自身が組織を設計なさいませ。</b>最初の3つの部署は勅命・クレジットなしで創設できます。<br><br>（「組織」タブで、名称・長官と補佐・人員の規模・目的を選びます）',
    choices: [{ label: '「余の帝国を、余の手で形づくる」', desc: '組織タブを開く', run: () => { UI.goTab('org'); return '組織の設計に取りかかる。'; } }, { label: '「後でよい」', run: () => '組織の設計は後回しにした（いつでも「組織」タブから）。' }] },

  { id: 'exegol_ready', once: true, prio: 88, cond: () => S.exegol && S.exegol.progress >= 100, portrait: 'sith', speaker: 'シス・エターナル', title: '不死の器',
    text: '「我らが主よ。エグゼゴルにて、御身の魂を受け入れる器──クローンの肉体が完成いたしました」<br><br>陛下がいかなる形で斃れようとも、魂はこの器へと移り、再び立ち上がるでしょう（一度だけ）。',
    choices: [{ label: '「死など、余にとっては通過点にすぎぬ」', run: () => '不死への備えは整った。' }] },

  /* ---- 亡命ルート：帝国の衰退とファースト・オーダー ---- */
  { id: 'exile_jakku', once: true, prio: 82, cond: () => S.flags.exile && S.year >= S.exileYear + 1, portrait: 'officer', speaker: 'ガリアス・ラックス（陛下の密命を受けた将校）', title: 'ジャクーの戦い',
    text: () => `皇帝なき帝国は分裂し、${S.fo.rulerName}のもとに残った勢力も、新共和国に押されて砂漠の惑星ジャクーへ追い詰められております。<br>陛下が遺された「コンティンジェンシー計画」を発動いたしますか。`,
    choices: [
      { label: 'コンティンジェンシー計画を発動する', desc: '忠実な将兵と艦を未知領域へ逃がす。残存勢力 -20 / のちのファースト・オーダーの種となる', run: () => { S.fo.remnant = Math.max(3, S.fo.remnant - 20); S.fo.first = Math.min(100, (S.fo.first || 0) + 25); S.fo.contingency = true; S.rebels.strength = Math.max(0, S.rebels.strength - 5); return 'ジャクーで帝国艦隊は壊滅し、残存勢力は新共和国と「銀河協約」を結んで降伏した。だが選ばれた艦と将兵は、未知領域の奥へと消えた。'; } },
      { label: '最後まで戦わせる', desc: '反乱勢力 -12 / 残存勢力 -12', run: () => { S.fo.remnant = Math.max(3, S.fo.remnant - 12); S.rebels.strength = Math.max(0, S.rebels.strength - 12); return '帝国はジャクーで新共和国に大きな傷を負わせた。だが、それだけだった。'; } },
    ] },
  { id: 'first_order_founded', once: true, prio: 80, cond: () => S.flags.exile && S.year >= S.exileYear + 3, portrait: 'sith', speaker: 'シス・エターナル', title: 'ファースト・オーダー',
    text: '未知領域に逃れた帝国の将兵が、新たな軍事国家「ファースト・オーダー」を築こうとしています。表向きは帝国とも陛下とも無関係の、別の勢力として。<br>誰を表の指導者に据えますか。',
    choices: [
      { label: 'スノークを傀儡の最高指導者に据える', desc: 'エグゼゴルで造ったフォース感応者の器。陛下の声のままに動く（ファースト・オーダー +15）', run: () => { S.fo.founded = true; S.fo.leader = 'スノーク'; S.fo.first = Math.min(100, (S.fo.first || 10) + 15); return '最高指導者スノークのもとに、ファースト・オーダーが誕生した。銀河の誰も、その背後に皇帝がいるとは知らない。'; } },
      { label: '帝国の将校に任せる', desc: 'ブレンドル・ハックスら軍人が率いる。忠実だが力は劣る（ファースト・オーダー +8・クレジット +30）', run: () => { S.fo.founded = true; S.fo.leader = 'ブレンドル・ハックス'; S.fo.first = Math.min(100, (S.fo.first || 10) + 8); return fx({ credits: 30 }, 'ハックス将軍のもとに、ファースト・オーダーが誕生した。'); } },
    ] },
  { id: 'remnant_rivalry', once: true, prio: 70, cond: () => S.flags.exile && S.fo && S.fo.founded && S.fo.remnant >= 10 && S.year >= S.exileYear + 4, portrait: 'officer', speaker: () => `${S.fo.leader || 'ファースト・オーダー'}`, title: '帝国残存勢力との確執',
    text: () => `${S.fo.rulerName}が率いる帝国の残存勢力は、ファースト・オーダーへの合流を拒んでおります。「真の帝国はこちらだ」と。`,
    choices: [
      { label: '脅して吸収する', desc: '残存勢力の半分がファースト・オーダーに加わる', run: () => { const k = Math.round(S.fo.remnant / 2); S.fo.first = Math.min(100, S.fo.first + k); S.fo.remnant = Math.max(3, S.fo.remnant - k); return `残存勢力の将兵の多くが、ファースト・オーダーへ移った（+${k}）。`; } },
      { label: 'ファースト・オーダーの艦隊で討つ', desc: '勝てば残存勢力をすべて吸収。負ければファースト・オーダーが傷つく', run: async () => { const win = S.fo.first + R(0, 40) >= S.fo.remnant + R(0, 40); await Cine.siege({ place: '未知領域の境界', theme: 'ice', sd: Math.round(S.fo.first / 3), fighters: Math.round(S.fo.first / 4), troops: S.fo.first * 2, atat: 4, atst: 6, enemy: true, rebels: S.fo.remnant, win, result: win ? '残存勢力、降伏' : '討伐失敗', sub: 'ファースト・オーダー対帝国残存勢力' });
        if (win) { S.fo.first = Math.min(100, S.fo.first + S.fo.remnant); S.fo.remnant = 3; const r = S.fo.ruler && P(S.fo.ruler); if (r && r.status === 'active') kill(r); return '帝国の残存勢力は、ファースト・オーダーに呑み込まれた。'; }
        S.fo.first = Math.max(5, S.fo.first - 15); return 'ファースト・オーダーの艦隊は退けられた。'; } },
      { label: '放っておく', desc: '何も起こらない（いずれ自然に崩れる）', run: () => '崩れゆく帝国など、捨て置けばよい。' },
    ] },
  { id: 'starkiller', once: true, prio: 72, cond: () => S.flags.exile && S.fo && S.fo.founded && S.fo.first >= 45 && S.year >= S.exileYear + 7 && S.rebels.active && !S.rebels.crushed, portrait: 'officer', speaker: () => S.fo.leader || 'ファースト・オーダー', title: 'スターキラー基地',
    text: '惑星をまるごと改造した超兵器「スターキラー基地」が完成しました。新共和国の首都、ホズニアン・プライム星系を一撃で消し去れます。',
    choices: [
      { label: '発射させる', desc: '反乱勢力（新共和国）-30 / 恐怖 +15 / ファースト・オーダー +10', run: () => { S.rebels.strength = Math.max(0, S.rebels.strength - 30); S.fo.first = Math.min(100, S.fo.first + 10); S.flags.starkiller = true; return fx({ fear: 15 }, 'ホズニアン・プライムは消滅し、新共和国の元老院とその艦隊は失われた。（だがやがて、レジスタンスがスターキラー基地を破壊した）'); } },
      { label: 'まだ隠しておく', desc: '諜報 +6', run: () => fx({ intel: 6 }) },
    ] },
  { id: 'exile_vessel', once: true, prio: 75, cond: () => S.flags.exile && S.year >= S.exileYear + 6 && !(S.fo && S.fo.revealed), portrait: 'sith', speaker: 'シス・エターナル', title: '衰える器',
    text: 'クローンの器が崩れ始めております。生命維持装置につなげば延命はできますが、そのぶん艦隊の建造に回す力が削がれます。',
    choices: [
      { label: '器を延命させる', desc: '器の寿命が3年延びる / ファイナル・オーダー艦隊 -10%', run: () => { S.rebornYear += 3; S.fo.fleet = Math.max(0, S.fo.fleet - 10); return '陛下の体は、機械の腕に支えられることになった。'; } },
      { label: '艦隊を優先する', desc: 'ファイナル・オーダー艦隊 +8%', run: () => { S.fo.fleet = Math.min(100, S.fo.fleet + 8); return '「余の体など、どうでもよい」'; } },
    ] },
  { id: 'fo_kylo', once: true, prio: 70, cond: () => S.flags.exile && S.fo && S.fo.founded && S.fo.leader === 'スノーク' && S.year >= S.exileYear + 5, portrait: 'sith', speaker: '最高指導者スノーク', title: 'スカイウォーカーの血',
    text: 'レイア・オーガナとハン・ソロの息子、ベン・ソロ。ヴェイダーの孫にあたるこの若者の心に、私は闇を囁き続けてまいりました。',
    choices: [
      { label: '「その者を手に入れよ」', desc: 'ファースト・オーダー +10 / 暗黒面 +3', run: () => { S.fo.first = Math.min(100, S.fo.first + 10); add('darkside', 3); S.flags.kylo = true; return 'ルークの寺院は燃え、ベン・ソロは「カイロ・レン」となった。'; } },
      { label: '捨て置け', desc: '何も起こらない', run: () => 'スカイウォーカーの血など、もう要らぬ。' },
    ] },
  { id: 'fo_rey', once: true, prio: 68, cond: () => S.flags.exile && S.fo && S.fo.founded && S.year >= S.exileYear + 9, portrait: 'sith', speaker: 'シス・エターナル', title: 'ジャクーの少女',
    text: '砂漠の惑星ジャクーに、強いフォースを持つ少女がいるようです。陛下の血を引く者──ご子息が遺した娘でございます。',
    choices: [
      { label: '連れてこさせる', desc: '暗黒面 +4（彼女が闇に落ちれば、陛下の新たな器となるかもしれない）', run: () => { add('darkside', 4); S.flags.reyHunted = true; return 'ファースト・オーダーは少女の行方を追い始めた。'; } },
      { label: 'いまは泳がせる', desc: '諜報 +4', run: () => fx({ intel: 4 }) },
    ] },
  { id: 'final_order_exile', once: true, prio: 85, cond: () => S.flags.exile && S.fo && S.fo.fleet >= 100 && !S.fo.revealed, portrait: 'sith', speaker: 'シス・エターナル', title: 'ファイナル・オーダー',
    text: () => `ジストン級スター・デストロイヤーの大艦隊が完成しました。${S.fo.founded ? `ファースト・オーダー（${S.fo.first}）も陛下の号令を待っております。` : ''}<br>いまこそ、銀河に皇帝の帰還を告げる時です。`,
    choices: [
      { label: '「銀河に知らしめよ。皇帝は還った」', desc: 'ファイナル・オーダーを放ち、最後の決戦へ', run: async () => {
        S.fo.revealed = true; S.flags.finalOrder = true; S.res.fear = Math.min(100, S.res.fear + 30);
        await Cine.card([{ text: '銀河中のホロネットに、ひとつの声が響いた。' }, { text: '「ついに報いの時が来た。ファイナル・オーダーの時が」', cls: 'red' }], { glow: '#6a1a1a', sound: Sound.doom });
        await Cine.siege({ place: 'キジーミ', theme: 'ice', sd: 60, ssd: 4, fighters: 40, troops: 200, atat: 6, atst: 10, enemy: true, rebels: 40, win: true, result: '惑星キジーミ、消滅', sub: 'ファイナル・オーダー出撃', ground: false });
        const power = S.fo.fleet + (S.fo.first || 0) + S.res.darkside / 2 + R(0, 40), foe = (S.rebels.active && !S.rebels.crushed ? S.rebels.strength : 20) + S.fo.remnant / 2 + 80 + R(0, 40);
        const win = power >= foe;
        await Cine.siege({ place: 'エグゼゴル', theme: 'mustafar', sd: 60, ssd: 2, fighters: 30, enemy: true, rebels: 90, win, result: win ? '抵抗勢力、全滅' : 'ファイナル・オーダー、敗れる', sub: 'エグゼゴルの戦い' });
        if (win) { await eternalVictory(); return null; }
        S.over = true; S.cause = 'exegol'; return '銀河中から集まった艦隊が、ファイナル・オーダーを打ち破った。';
      } },
      { label: '「まだだ」', desc: 'さらに力を蓄える（ファースト・オーダー +10）', run: () => { S.fo.fleet = 90; if (S.fo.founded) S.fo.first = Math.min(100, S.fo.first + 10); return '艦隊は、なお闇の中で待つ。'; } },
    ] },
  { id: 'final_order', once: true, prio: 80, cond: () => S.flags.reborn && !S.flags.exile && S.year >= S.rebornYear + 3 && S.exegol && S.exegol.started, portrait: 'sith', speaker: 'シス・エターナル', title: 'ファイナル・オーダー',
    text: 'エグゼゴルの地下で、惑星破壊砲を備えたスター・デストロイヤーの大艦隊が完成いたしました。陛下のご命令ひとつで、銀河中へ放たれます。',
    choices: [
      { label: '「銀河に知らしめよ。皇帝は還った」', desc: '軍事力 +40 / 恐怖 +25 / 反乱勢力 -20 / 支持 -10', run: () => { S.flags.finalOrder = true; if (S.rebels.active) S.rebels.strength = Math.max(0, S.rebels.strength - 20); return fx({ military: 40, fear: 25, support: -10 }, 'ファイナル・オーダー艦隊が銀河の空を覆った。'); } },
      { label: '「まだだ。影から操る」', desc: '諜報 +15', run: () => fx({ intel: 15 }) },
    ] },

  { id: 'rebel_alliance', once: true, prio: 70, cond: () => S.flags.empire && S.year >= S.flags.empireYear + (S.flags.empireRoute === 'legal' ? 3 : 2), portrait: 'rebel', speaker: '帝国保安局', title: '反乱同盟の結成',
    text: '元老院議員の一部が秘密裏に結託し、「反乱同盟」を結成したとの報告です。彼らは辺境で兵と艦を集めております。<br><br><b>反乱勢力が100に達すれば帝国は崩壊します。</b>',
    choices: [{ label: '「芽のうちに摘み取れ」', run: () => { if (!S.rebels.active) { S.rebels.active = true; S.rebels.strength = 28; } return '反乱同盟との長い戦いが始まった。'; } }] },

  { id: 'jedi_resist', once: true, prio: 75, cond: () => S.flags.empire && !S.flags.order66, portrait: 'jedi', speaker: 'ジェダイ評議会', title: 'ジェダイの抵抗',
    text: 'ジェダイ評議会は帝国の樹立を「共和国への反逆」と断じ、陛下への服従を拒んでおります。<br>彼らが健在である限り、疑念は消えず、いずれ陛下に刃を向けるでしょう。<br><br>「ジェダイ粛清令（オーダー66）」の発令をご検討ください。',
    choices: [{ label: '「愚か者どもめ」', run: () => fx({ exposure: 15 }) }] },

  { id: 'ds_plans', once: true, prio: 60, cond: () => S.flags.ds === 1 && S.ds.progress >= 50 && !S.flags.galenSabotage, portrait: 'krennic', speaker: '兵器開発局', title: '設計上の小さな懸念',
    text: '陛下、デス・スターの設計に関して一点ご報告が。排熱口の一つが反応炉に直結しております。ただ、幅わずか2メートル──戦闘機で狙えるような代物ではございません。',
    choices: [
      { label: '「塞げ。余は小さな穴も許さぬ」', desc: 'クレジット -80 / 建造 -10%', run: () => { S.flags.exhaustFixed = true; S.ds.progress -= 10; return fx({ credits: -80 }, '排熱口には防護シールドが追加された。'); } },
      { label: '「捨て置け。完成を急げ」', run: () => '工事は予定どおり進む。' },
    ] },

  { id: 'ds2_complete', once: true, prio: 75, cond: () => S.flags.ds2 === 1 && S.ds2.progress >= 100, portrait: 'tarkin', speaker: '第二デス・スター司令部', title: '第二デス・スター完成',
    text: () => `エンドアの軌道上で、第二デス・スターが完全な稼働状態に入りました。${S.flags.ds === 2 ? '初代デス・スターと合わせ、帝国は2基の要塞を手にしたことになります。' : ''}`,
    choices: [{ label: '「この要塞の力を、銀河に示せ」', run: () => { S.flags.ds2 = 2; return fx({ fear: S.flags.ds === 2 ? 25 : 15, military: 25 }, S.flags.ds === 2 ? '2基のデス・スターが銀河を見下ろしている。主砲は年2回まで撃てる。' : '第二デス・スターが完成した。「惑星破壊」の勅命が可能となった。'); } }] },
  { id: 'ds_complete', once: true, prio: 75, cond: () => S.flags.ds === 1 && S.ds.progress >= 100, portrait: 'tarkin', speaker: 'デス・スター司令部', title: 'デス・スター完成',
    text: '「陛下、究極兵器デス・スターは完全に稼働いたしました。いかなる星系も、もはや帝国に逆らうことはできますまい」',
    choices: [{ label: '「見事だ」', run: () => { S.flags.ds = 2; S.flags.dsYear = S.year; return fx({ fear: 15, military: 20 }, 'デス・スターが完成した！「惑星破壊」の勅命が可能となった。'); } }] },

  { id: 'yavin_attack', once: true, prio: 80, cond: () => S.flags.ds === 2 && !S.flags.plansSafe && S.rebels.active && !S.rebels.crushed && (S.flags.planetKilled || S.year >= S.flags.dsYear + 2), portrait: 'tarkin', speaker: 'デス・スター司令部', title: 'ヤヴィンの戦い',
    text: '反乱軍が盗み出した設計図を元に、小型戦闘機の部隊でデス・スターに攻撃を仕掛けてきました！',
    choices: [{ label: '「迎え撃て」', run: async () => {
      S.flags.yavinDone = true;
      if (S.flags.exhaustFixed) { S.rebels.strength = Math.max(0, S.rebels.strength - 35); S.rebels.baseFound = true; return fx({ fear: 10 }, '排熱口は塞がれていた！ 反乱軍の攻撃は完全に失敗した（反乱勢力 -35 / 秘密基地の所在が判明）。'); }
      const v = act('anakin'); const mil = holder('military');
      const p = 0.6 - S.res.military / 400 - (v && v.lastMission === 'rebels' ? 0.15 : 0) - (mil ? mil.s.command / 600 : 0);
      if (Math.random() < p) {
        S.flags.ds = 3; S.rebels.strength += 15; add('fear', -15); add('military', -15);
        await Cine.card([{ text: '一機の戦闘機が放った魚雷が、排熱口に吸い込まれた──' }, { text: 'デス・スター、爆散。', cls: 'big red' }], { glow: '#ff6a00', sound: Sound.boom });
        return 'デス・スターは破壊された……（反乱勢力 +15 / 恐怖 -15 / 軍事力 -15）<br>「第二デス・スター建造」の勅命が可能となった。';
      }
      S.rebels.strength = Math.max(0, S.rebels.strength - 25); S.rebels.baseFound = true;
      return fx({ fear: 8 }, '反乱軍戦闘機隊は全滅した。デス・スターは健在だ（反乱勢力 -25）。');
    } }] },

  { id: 'luke_appears', once: true, prio: 65, cond: () => S.flags.empire && S.rebels.active && (S.flags.yavinDone || S.year >= 0), portrait: 'vader', speaker: () => act('anakin') ? 'ダース・ベイダー' : '帝国保安局', title: 'スカイウォーカーの息子',
    text: () => act('anakin') ? '「我が主よ……フォースに大きな乱れがあります。反乱軍に、強いフォースを持つ若者がいる。名はスカイウォーカー。……私の息子です」'
      : '反乱軍に、強いフォースを持つ若きジェダイが現れたとの報告です。名はルーク・スカイウォーカー。',
    choices: () => {
      const add_ = () => { S.jedi.masters.push({ id: 'luke', name: 'ルーク・スカイウォーカー', power: 62, alive: true, found: false, loc: S.rebels.base }); };
      if (!act('anakin')) return [{ label: '「芽のうちに摘み取れ」', run: () => { add_(); return '新たなジェダイが標的に加わった。'; } }];
      return [
        { label: '「生け捕りにせよ。我らの側に引き込むのだ」', desc: '玉座の間で誘惑できる。ベイダーの野心 +8', run: () => { add_(); S.flags.lukeCapture = true; P('anakin').ambition += 8; return 'ベイダーは「御意のままに」と頭を垂れた。だがその仮面の奥で、何を思うのか……。'; } },
        { label: '「始末せよ。危険の芽は残さぬ」', desc: 'ベイダーの忠誠 -5', run: () => { add_(); P('anakin').loyalty -= 5; return 'ベイダーは沈黙のまま頷いた。'; } },
      ];
    } },

  { id: 'luke_throne', once: true, prio: 95, cond: () => S.flags.lukeCaptured, portrait: 'luke', speaker: 'ルーク・スカイウォーカー', title: '玉座の間',
    text: 'ベイダーに伴われ、若きジェダイが玉座の前に立った。',
    choices: [{ label: '「ようこそ、若きスカイウォーカー」', run: async () => { await lukeThrone(); return null; } }] },

  { id: 'maul_returns', once: true, prio: 60, cond: () => { const a = P('maul'); return a.status === 'lost' && S.year >= a.back; }, portrait: 'maul', speaker: 'モール', title: '亡霊の帰還',
    text: () => `「……生き延びたぞ、我が師よ。憎しみが私を生かした。機械の脚でな」<br><br>両断されたはずのモールが、陛下の前に姿を現した。その眼には主への恨みも宿っている。${apprentice() ? `<br>弟子の座には今、${dn(apprentice())}がいる。` : ''}`,
    choices: () => {
      const a = P('maul');
      const c = [
        { label: apprentice() ? '手駒として迎え入れる' : '再び弟子として迎え入れる', desc: '忠誠30 / 野心80の危険な男', run: () => recruitSith('maul', apprentice() ? 'agent' : 'apprentice') },
        { label: '「もはやお前は不要だ」と追放する', run: () => { a.status = 'dead'; return 'モールは呪詛を吐き、銀河の闇に消えた。'; } },
      ];
      const v = siths()[0];
      if (v) c.push({ label: `${dn(v)}に始末させる`, run: () => {
        a.status = 'dead';
        if (v.s.force + R(0, 30) >= a.s.force + R(0, 30)) { v.loyalty += 5; return `${dn(v)}はモールを討ち果たした（忠誠 +5）。`; }
        v.status = 'wounded'; v.back = S.year + 1; return `${dn(v)}は苦戦の末モールを退けたが、深手を負った。`;
      } });
      return c;
    } },

  { id: 'heir_needed', once: true, prio: 40, cond: () => S.age >= 76 && !S.heir, ...SEC, title: '継承の問題',
    text: '陛下……恐れながら申し上げます。御身もお歳を召されました。帝国を永遠のものとするには、<b>後継者</b>をお定めにならねばなりません。<br>シスの弟子に玉座を継がせるか、あるいは宰相・軍最高司令官に「人の帝国」を託すか──',
    choices: [{ label: '「わかっておる」', run: () => null }] },

  /* ---------- ランダムイベント ---------- */
  { id: 'r_suspicion', cond: () => !S.flags.order66 && S.flags.chancellor, portrait: 'jedi', speaker: 'ジェダイ評議会', title: '評議会の疑念',
    text: 'ジェダイ評議会が、議長の権限拡大に懸念を表明しています。陛下の周囲を探っている者がいるようです。',
    choices: [
      { label: '民主主義の守護者を演じる', desc: '支持 +3 / 疑念 -6', run: () => fx({ support: 3, exposure: -6 }) },
      { label: '忠実な議員を使い圧力をかける', desc: 'クレジット -20 / 疑念 -12', cond: () => S.res.credits >= 20, run: () => fx({ credits: -20, exposure: -12 }) },
    ] },
  { id: 'r_assassin', cond: () => S.turn > 2, ...SEC, title: '暗殺者の影',
    text: () => S.guarded && act(S.guarded) ? `暗殺者が宮殿に侵入しましたが、${dn(act(S.guarded))}がこれを斬り伏せました。` : guardPower('emperor') >= 150 ? `暗殺者が宮殿に侵入しましたが、${guardTitle()}がこれを討ち取りました。陛下の寝所に近づくことすらできなかったようです。` : '何者かが放った暗殺者が、陛下の寝所に迫っております!',
    choices: () => S.guarded && act(S.guarded) ? [{ label: '「よくやった」と褒めてつかわす', desc: '護衛の忠誠 +5', run: () => { act(S.guarded).loyalty += 5; return '護衛は誇らしげに頭を垂れた。'; } }]
      : guardPower('emperor') >= 150 ? [{ label: '「よくやった」', desc: `${guardTitle()}の忠誠 +5`, run: () => { guardsOf('emperor').forEach(g => g.loyalty = Math.min(100, g.loyalty + 5)); return `${guardTitle()}は無言で一礼した。`; } }]
      : [
        { label: 'フォースの稲妻で迎え撃つ', desc: '腕次第で無傷 / 恐怖 +5', run: async () => { const ls = await MG.lightning({ foe: '暗殺者', portrait: 'rebel', title: '寝所の暗殺者' }); const h = Math.round((1 - ls) * 10); hurt(h); return fx({ fear: 5, darkside: 2 }, `暗殺者は黒焦げとなって崩れ落ちた${h ? `（健康 -${h}）` : '。陛下は傷ひとつ負わなかった'}。`); } },
        { label: '近衛兵を盾にする', desc: guardsOf('emperor').length ? `${guardTitle()}1名が犠牲になる` : '恐怖 -2', run: () => { if (guardsOf('emperor').length) { const n = guardLoss('emperor', 1); return `${guardTitle()}の${n}が身代わりとなって斃れた。`; } return fx({ fear: -2 }, '衛兵が身代わりとなった。'); } },
      ] },
  { id: 'r_tribute', cond: () => S.flags.chancellor, portrait: 'officer', speaker: '星系総督', title: '献上品',
    text: '辺境の星系総督が、莫大な献上品を携えて謁見を願い出ております。',
    choices: [
      { label: '受け取る', desc: 'クレジット +45 / 支持 -2', run: () => fx({ credits: 45, support: -2 }) },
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
      ...(act('anakin') ? [{ label: 'ベイダーに処分を任せる', desc: '恐怖 +6 / 軍事力 -2', run: () => { Sound.zap(); P('anakin').loyalty += 2; return fx({ fear: 6, military: -2 }, '提督は喉を押さえて崩れ落ちた。後任はただちに任命された。'); } }] : []),
      { label: '降格処分にとどめる', desc: '支持 +2 / 恐怖 -2', run: () => fx({ support: 2, fear: -2 }) },
    ] },
  { id: 'r_unrest', cond: () => S.flags.empire, ...SEC, title: '星系の不穏',
    text: () => `${lowestControl().name}で反帝国の暴動が起きております。`,
    choices: () => { const p = lowestControl(); return [
      { label: '軍を派遣して鎮圧', desc: '軍事力 -3 / 支配 +12 / 恐怖 +3', run: () => { p.control = Math.min(100, p.control + 12); return fx({ military: -3, fear: 3 }); } },
      { label: '放置する', desc: '反乱勢力 +5', run: () => { if (S.rebels.active) S.rebels.strength += 5; return '暴動は反乱軍の募兵につながった。'; } },
    ]; } },
  { id: 'r_budget', cond: () => S.res.credits < 50, ...SEC, title: '国庫の窮乏',
    text: '国庫が心許ない状況です。新たな税を課しましょうか。<br>（予算のクレジット25すら払えない年が3年続くと、軍が反乱を起こします）',
    choices: [
      { label: '臨時税を課す', desc: 'クレジット +60 / 支持 -6', run: () => fx({ credits: 60, support: -6 }) },
      { label: '銀行グループから借り入れる', desc: 'クレジット +50 / 銀行グループとの関係 -10', run: () => { rel('bank', -10); return fx({ credits: 50 }); } },
      { label: '倹約を命じる', desc: 'クレジット +20', run: () => fx({ credits: 20 }) },
    ] },
  { id: 'r_academy', cond: () => S.flags.empire, portrait: 'officer', speaker: '帝国アカデミー', title: 'アカデミー卒業式',
    text: '帝国アカデミーの卒業式に、陛下のお言葉を賜りたいとのことです。',
    choices: [
      { label: '臨席して訓示を与える', desc: '軍事力 +6 / 支持 +2', run: () => fx({ military: 6, support: 2 }) },
      { label: 'ホロ映像で済ませる', desc: '軍事力 +2', run: () => fx({ military: 2 }) },
    ] },
  { id: 'r_challenge', cond: () => { const ap = apprentice(); return ap && agents().some(g => g.ambition >= 50 && g.s.force >= ap.s.force - 8); }, ...SEC, title: '弟子の座を巡る挑戦',
    text: () => { const ap = apprentice(); const g = agents().filter(g => g.ambition >= 50).sort((a, b) => b.s.force - a.s.force)[0]; return `手駒の<b>${dn(g)}</b>が、弟子<b>${dn(ap)}</b>に決闘を挑もうとしております。<br>「真に強き者こそが、陛下の弟子にふさわしい」と。<br>（${dn(g)}：武勇${g.s.force} ／ ${dn(ap)}：武勇${ap.s.force}）`; },
    choices: () => { const ap = apprentice(); const g = agents().filter(g => g.ambition >= 50).sort((a, b) => b.s.force - a.s.force)[0]; return [
      { label: '決闘を許す。勝者が弟子だ', desc: '敗者は死ぬ', run: () => {
        if (g.s.force + R(0, 30) >= ap.s.force + R(0, 30)) { kill(ap); promote(g); g.ambition -= 15; return `${g.name}は${dn(ap)}を斃し、新たな弟子<b>${dn(g)}</b>となった。シスの掟は守られた。`; }
        kill(g); ap.s.force += 2; ap.loyalty += 5; return `${dn(ap)}は挑戦者を返り討ちにした。弟子の座は揺るがない（忠誠 +5）。`;
      } },
      { label: '「控えよ。弟子を決めるのは余だ」', desc: `${dn(g)}の野心 -12 / 忠誠 -5`, run: () => { g.ambition -= 12; g.loyalty -= 5; return `${dn(g)}は唇を噛み、引き下がった。`; } },
      { label: `${dn(ap)}に命じ、身の程知らずを処断させる`, run: () => { if (ap.s.force + R(0, 30) >= g.s.force + R(0, 20)) { kill(g); return `${dn(ap)}は${dn(g)}を処断した。`; } ap.status = 'wounded'; ap.back = S.year + 1; g.loyalty -= 10; return `${dn(g)}は逃げ延び、${dn(ap)}は手傷を負った。`; } },
    ]; } },
  { id: 'r_holocron', cond: () => S.turn > 3, ...SEC, title: 'シスのホロクロン',
    text: '古代シスのホロクロンが発見され、献上されました。',
    choices: () => [
      { label: '自ら研究する', desc: '暗黒面 +8', run: () => fx({ darkside: 8 }) },
      ...siths().map(a => ({ label: `${dn(a)}に与える`, desc: '武勇 +5 / 忠誠 +4', run: () => { a.s.force += 5; a.loyalty += 4; return `${dn(a)}は深く感謝した。`; } })),
    ] },
  { id: 'r_immortal', cond: () => S.age >= 68, portrait: 'emperor', speaker: '皇帝（内なる声）', title: '不死の探求',
    text: '我が師プレイガスは死を欺く術を探求していた。その研究を、余が引き継ぐべきか……。',
    choices: [
      { label: 'シスの秘術を研究させる', desc: 'クレジット -60 / 健康 +12', cond: () => S.res.credits >= 60, run: () => { S.res.health = Math.min(maxHealth(), S.res.health + 12); return fx({ credits: -60 }, '秘術はわずかながら老いを押し留めた（健康 +12）。'); } },
      { label: '今はよい', run: () => null },
    ] },
  { id: 'r_faction', cond: () => S.flags.chancellor, ...SEC, title: '諸勢力の陳情',
    text: () => { const f = S.factions[R(0, S.factions.length - 1)]; S.tmpFaction = f.id; return `${f.name}の代表が、特権の拡大を求めて陳情に来ております。`; },
    choices: () => { const f = S.factions.find(x => x.id === S.tmpFaction) || S.factions[0]; return [
      { label: '要求を呑む', desc: `クレジット -25 / ${f.name}との関係 +15`, run: () => { rel(f.id, 15); return fx({ credits: -25 }); } },
      { label: '突っぱねる', desc: `${f.name}との関係 -10 / 恐怖 +2`, run: () => { rel(f.id, -10); return fx({ fear: 2 }); } },
    ]; } },
  { id: 'r_official', cond: () => S.people.some(p => p.role === 'official' && p.post), ...SEC, title: '臣下の献策',
    text: () => { const o = S.people.filter(p => p.role === 'official' && p.post).sort(() => Math.random() - .5)[0]; S.tmpOfficial = o.id; return `${POSTS[o.post].name()}の<b>${o.name}</b>が献策を携えて参りました。「陛下、私に更なる権限をお与えくだされば、必ずや成果を」`; },
    choices: () => { const o = P(S.tmpOfficial); return [
      { label: '権限を与える', desc: '能力 +4 / 野心 +8', run: () => { const k = POSTS[o.post].stat; o.s[k] = Math.min(100, o.s[k] + 4); o.ambition += 8; return `${o.name}は意気揚々と下がった。`; } },
      { label: '「分をわきまえよ」', desc: '野心 -8 / 忠誠 -3', run: () => { o.ambition -= 8; o.loyalty -= 3; return `${o.name}は顔を伏せた。`; } },
    ]; } },
];
