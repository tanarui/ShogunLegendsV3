// Translations for Shogun Legends V3
// Supports English (en) and Japanese (ja)

// Import quiz questions for translation
import { MBTI_DEF, FACTOR_DEF, LIKERT } from './quiz.js';
import { CHARACTERS } from '../data/gameData.js';

// Helper to get translated quiz questions
const getQuizTranslations = () => {
  const en = {};
  const ja = {};
  
  // MBTI questions
  MBTI_DEF.forEach(([id, text]) => {
    en[`quiz_${id}`] = text;
    // Japanese translations for MBTI questions
    const jaTranslations = {
      "EI1": "初対面の人と話したあとは、かえって気力が湧いてくる。",
      "EI2": "集団で動くより、一人でじっくり集中する方が力を発揮できる。",
      "EI3": "考えを整理するとき、声に出して話しながらまとめることが多い。",
      "EI4": "静かに一人で過ごす時間がないと、気力が回復しない。",
      "EI5": "自分から話題を振って場を盛り上げるのが好きだ。",
      "EI6": "大人数の宴や集まりは、終わる頃にはどっと疲れてしまう。",
      "EI7": "新しい環境でも、すぐに周囲と打ち解けられる。",
      "EI8": "急な口頭でのやり取りより、文面で落ち着いて伝える方を好む。",
      "SN1": "勘やひらめきより、確かな事実や実績を重んじる。",
      "SN2": "目の前の現実よりも、将来の大きな可能性を思い描くことが多い。",
      "SN3": "手順がはっきり決まっている方が動きやすい。",
      "SN4": "細かい部分より、全体の流れや法則性を見抜くのが楽しい。",
      "SN5": "前例のない奇策より、実証された堅実な手を好む。",
      "SN6": "今の姿より、これからどう変わるかに目を向ける。",
      "SN7": "他の人が見落としがちな細かな実用面に気づきやすい。",
      "SN8": "抽象的な理論や仕組みを考えることに面白みを感じる。",
      "TF1": "利害や損得を冷静に分析して決断を下す。",
      "TF2": "理屈が通らなくとも、場の和を優先することがある。",
      "TF3": "個人的な情よりも、公平さや筋を通すことを重んじる。",
      "TF4": "決断するとき、関わる人の気持ちを重く受け止める。",
      "TF5": "相手のためになるなら、率直で厳しい意見もためらわず言える。",
      "TF6": "意見が食い違っても、無用な衝突はできるだけ避けたい。",
      "TF7": "判断するときは、場の空気より明確な基準を優先する。",
      "TF8": "最終的には理屈よりも、自分の心が納得する方を選ぶ。",
      "JP1": "予定や段取りをあらかじめ決めておくと安心する。",
      "JP2": "計画はガチガチに固めず、状況に応じて柔軟に変えたい。",
      "JP3": "方針がきっちり決まると、気持ちがすっきりする。",
      "JP4": "より確かな情報を集めるためなら、決断を先送りしても構わない。",
      "JP5": "その場のノリより、秩序や仕組みが整っている方を好む。",
      "JP6": "動きながら臨機応変に軌道修正する方がうまくいく。",
      "JP7": "まず綿密な計画を立て、その通りにやり抜く。",
      "JP8": "ギリギリまで選択肢を残しておき、最善の瞬間を待ちたい。"
    };
    ja[`quiz_${id}`] = jaTranslations[id] || text;
  });
  
  // Factor questions
  FACTOR_DEF.forEach(([id, text]) => {
    en[`quiz_${id}`] = text;
    const jaTranslations = {
      "FQ1": "抜け漏れや矛盾がないよう、念入りに確認する。",
      "FQ2": "勢いが出てきた好機を見たら、すかさず飛び乗る。",
      "FQ3": "周囲が見過ごしている、隠れた逸材や好機を探し出す。",
      "FQ4": "目先の勝ち負けより、長期的な天下の大計を見据える。",
      "FQ5": "無謀な賭けは避け、着実な積み上げを重んじる。",
      "FQ6": "周りに流されず、大胆な先手を打つことを好む。",
      "FQ7": "安定した後ろ盾として、仲間を支えることにやりがいを感じる。",
      "FQ8": "仲間と連携し、力を合わせるときに最も真価を発揮する。",
      "FQ9": "目まぐるしく戦況が変わる激戦の場ほど燃える。",
      "FQ10": "万一の敗北に備え、守りの備えを欠かさない。",
      "FQ11": "日々の小さな積み重ねが、後に大きな差を生むと考えている。",
      "FQ12": "ブレない堅実さと信頼感を何よりの誇りとしている。",
      "FQ13": "状況に応じて役割や戦法を自在に切り替えられる。"
    };
    ja[`quiz_${id}`] = jaTranslations[id] || text;
  });
  
  return { en, ja };
};

const quizTranslations = getQuizTranslations();

export const translations = {
  en: {
    // Title Screen
    title: "SHOGUN LEGENDS V3",
    subtitle: "Factor-Based Strategy Battle",
    newGame: "New Game",
    iKnowMyType: "I Know My Personality Type",
    savedProfile: "Saved Profile",
    personalityType: "Personality Type",
    teamFormation: "Team Formation",
    notSet: "Not Set",
    continueGame: "Continue Game",
    personalityOnly: "Personality Only",
    loadProfile: "Load Profile",
    pvpMode: "PvP Mode",
    enterEnemyHashcode: "Enter Enemy Team Hashcode",
    enterHashcodePlaceholder: "Enter Hashcode (e.g. ENTJ01234)",
    startPvPBattle: "Start PvP Battle",
    invalidHashcode: "Invalid team hashcode",
    unitsPlaced: "units placed",
    
    // Quiz
    quizTitle: "Personality Assessment",
    question: "Question",
    of: "of",
    back: "Back",
    stronglyDisagree: "Strongly Disagree",
    disagree: "Disagree",
    neutral: "Neutral",
    agree: "Agree",
    stronglyAgree: "Strongly Agree",
    
    // Quiz Result
    yourPersonality: "Your Personality Type",
    factorExposureScores: "Factor Exposure Scores",
    factorExposureDescription: "Your strategic exposure to each factor. The battlefield environment (Omyo) will reveal how these factors manifest when you deploy.",
    enterWarCouncil: "Enter War Council",
    saveProfile: "Save Profile",
    profile: "Profile",
    
    // Recruit - War Council Guide
    warCouncil: "WAR COUNCIL",
    units: "UNITS",
    formationGuide: "Formation Guide",
    activeUnit: "ACTIVE UNIT",
    formation: "FORMATION",
    selectHero: "Select hero to view tactical data",
    placeLeaderFirst: "Place Leader First!",
    save: "Save",
    deploy: "DEPLOY",
    teamHashcode: "Team Hashcode (for PvP):",
    ranks: "Ranks:",
    sRank: "S-Rank",
    sRankDesc: "Highest stats, strongest abilities",
    aRank: "A-Rank",
    aRankDesc: "Strong stats, good abilities",
    bRank: "B-Rank",
    bRankDesc: "Balanced stats, supportive abilities",
    placementStrategy: "Placement Strategy:",
    guardianPlacement: "Guardians should be placed in center columns (columns 1-3) to protect adjacent heroes",
    guardianEffect: "When a Guardian is Guarding, adjacent heroes take 40% less damage",
    warlordDesc: "Warlords excel at dealing damage and counter-attacking",
    duelistDesc: "Duelists are fast attackers, weak against Guardians/Tacticians",
    tacticianDesc: "Tacticians provide support, healing, and crowd control",
    formationTips: "Formation Tips:",
    leaderFirst: "Place your Leader first (required)",
    rotateShapes: "Rotate shapes by clicking on them to fit better",
    perfectWa: "Units with same MBTI type as leader get Perfect Wa bonus (+15 HP, +3 ATK/DEF)",
    fillAllSlots: "Fill all 5 slots before deploying to battle",
    guardians: "Guardians",
    guarding: "Guarding",
    warlords: "Warlords",
    duelists: "Duelists",
    tacticians: "Tacticians",
    leader: "Leader",
    perfectWaBonus: "Perfect Wa",
    
    // Omyo
    omyoRevelation: "OMYO REVELATION",
    omyoSubtitle: "陰陽の気が現れる",
    omyoStory1: "As your forces deploy to the battlefield, the Omyo — the natural balance of yin and yang — begins to manifest. The very elements respond to your strategic exposure, revealing how the forces of nature will favor or challenge your formation.",
    omyoStory2: "The winds shift, the earth trembles, and the spiritual energies align. Your heroes' connection to the fundamental forces of the world becomes clear as the environmental elements reveal their influence...",
    environmentalForcesManifest: "Environmental Forces Manifest",
    earthStability: "Earth's Stability",
    windSwiftness: "Wind's Swiftness",
    stoneEndurance: "Stone's Endurance",
    flameAmbition: "Flame's Ambition",
    waterCalm: "Water's Calm",
    thunderBoldness: "Thunder's Boldness",
    lightNurturing: "Light's Nurturing",
    mistFlow: "Mist's Flow",
    favorable: "Favorable",
    challenging: "Challenging",
    impactOnFormation: "Impact on Your Formation",
    statImpact: "stat impact",
    elementsNeutral: "The elements remain neutral to your current exposure.",
    enterBattlefield: "Enter Battlefield",
    omyoForcesImpacting: "OMYO FORCES IMPACTING BATTLEFIELD",
    omyoForcesSubtitle: "How today's Omyo winds boost or weaken each hero's stats",
    factorReturnsExposures: "Factor Returns & Exposures",
    yourTeamExposure: "Your Team Exposure",
    enemyTeamExposure: "Enemy Team Exposure",
    factorReturn: "Factor Return",
    statImpactSummary: "Stat Impact Summary",
    omyoHedgeActive: "Enemy: Omyo Hedge Active",
    heroFactorImpactMatrix: "Hero Factor Impact Matrix",
    beginBattle: "Return to Battle",
    
    // Battle
    battleStart: "BATTLE START",
    challengeMode: "CHALLENGE MODE",
    hellMode: "HELL MODE",
    tapToBegin: "Tap to Begin",
    turn: "Turn",
    hp: "HP",
    mp: "MP",
    attack: "Attack",
    skill: "Skill",
    guard: "Defend",
    wait: "Wait",
    battleLog: "Battle Log",
    
    // Victory/Defeat
    victory: "VICTORY",
    defeat: "DEFEAT",
    backToTitle: "Back to Title",
    rematch: "Rematch",
    newSkirmish: "New Skirmish",
    challengeModeButton: "Challenge Mode",
    hellModeButton: "Hell Mode",
    
    // Errors
    noSavedProfile: "No saved profile found or saved data is incompatible with the current version.\n\nPlease start a new game.",
    errorLoadingProfile: "Error loading saved profile. The saved data may be incompatible with the current version.\n\nPlease start a new game.",
    failedToLoadProfile: "Failed to load saved profile. Please try starting a new game.",
    clearProfileConfirm: "Clear saved profile? This cannot be undone.",
    profileSaved: "Profile saved! Hashcode:",
    
    // Common
    language: "Language",
    english: "English",
    japanese: "日本語",
    
    // War Council
    tapToRotate: "Tap to Rotate",
    tacticalAnalysis: "TACTICAL ANALYSIS",
    teamImpact: "TEAM IMPACT",
    
    // Battle Log Messages
    rematchStarted: "REMATCH STARTED!",
    rematchChallengeMode: "REMATCH: CHALLENGE MODE!",
    rematchHellMode: "REMATCH: HELL MODE!",
    challengeModeStart: "CHALLENGE MODE START!",
    defeatDemonLord: "Defeat the Demon Lord!",
    hellModeActivated: "🔥 HELL MODE ACTIVATED! 🔥",
    defeatTrump: "Defeat Donald Trump and his Droids!",
    isStunned: "is Stunned!",
    interceptsAttack: "intercepts the attack on Trump!",
    isDestroyed: "is destroyed!",
    leaderFallen: "💔 LEADER FALLEN!",
    armyDemoralized: "'s army demoralized!",
    attacksFor: "attacks",
    attacksForDmg: "for",
    damage: "!",
    counters: "⚔️",
    countersExclamation: "COUNTERS!",
    hypeAttacksAgain: "🔥 HYPE!",
    attacksAgain: "attacks again!",
    skillUsed: ":",
    hitFor: "Hit for",
    doubleSlash: "Double Slash!",
    burnsAllEnemies: "Burns all enemies!",
    dmgToAllEnemies: "40 DMG to all enemies, Trump heals 30 HP!",
    armyUp: "Army",
    up: "Up!",
    vitalityRestored: "Vitality restored!",
    teaCalms: "Tea calms the soul (HP/MP Up)!",
    stunned: "Stunned",
    
    // Hero Names and Skills (will be populated below)
    ...quizTranslations.en
  },
  
  ja: {
    // Title Screen
    title: "将軍レジェンド V3",
    subtitle: "戦国シミュレーションRPG",
    newGame: "武将診断",
    iKnowMyType: "武将を選択",
    savedProfile: "セーブデータ",
    personalityType: "気質タイプ",
    teamFormation: "部隊編成",
    notSet: "未編成",
    continueGame: "続きから",
    personalityOnly: "大将のみ",
    loadProfile: "データ読込",
    pvpMode: "部隊対抗戦",
    enterEnemyHashcode: "対戦相手の部隊コードを入力",
    enterHashcodePlaceholder: "部隊コード（例：ENTJ01234）",
    startPvPBattle: "対抗戦開始！",
    invalidHashcode: "部隊コードが正しくありません",
    unitsPlaced: "名編成済",
    
    // Quiz
    quizTitle: "武将診断",
    question: "第",
    of: "/",
    back: "戻る",
    stronglyDisagree: "まったく当てはまらない",
    disagree: "あまり当てはまらない",
    neutral: "どちらでもない",
    agree: "やや当てはまる",
    stronglyAgree: "とても当てはまる",
    
    // Quiz Result
    yourPersonality: "あなたの守護武将",
    factorExposureScores: "陰陽適性スコア",
    factorExposureDescription: "各陰陽属性との相性値です。出陣すると戦場の「陰陽の気」が部隊の能力を大きく左右します。",
    enterWarCouncil: "軍議へ進む",
    saveProfile: "記録を保存",
    profile: "戦績",
    
    // Recruit - War Council Guide
    warCouncil: "軍議",
    units: "武将",
    formationGuide: "編成の手引き",
    activeUnit: "選択中の武将",
    formation: "陣形",
    selectHero: "武将を選択して能力を確認",
    placeLeaderFirst: "まず総大将を配置してください",
    save: "セーブ",
    deploy: "出陣！",
    teamHashcode: "対戦用部隊コード：",
    ranks: "格付け：",
    sRank: "Sランク",
    sRankDesc: "伝説級の能力と強力な奥義",
    aRank: "Aランク",
    aRankDesc: "高い実力と頼れる奥義",
    bRank: "Bランク",
    bRankDesc: "堅実な能力と優れた支援力",
    placementStrategy: "陣形の心得：",
    guardianPlacement: "「守護」を中央列に置くと、隣接する味方をかばいやすくなります。",
    guardianEffect: "守護が防御中のとき、隣接する味方への通常攻撃ダメージを30%軽減！",
    warlordDesc: "猛将：高い攻撃力で敵陣を突破する主力",
    duelistDesc: "剣豪：高い素早さで先手を取る速攻役",
    tacticianDesc: "軍師：回復・気絶・全体奥義で戦局を操る参謀",
    formationTips: "編成の心得：",
    leaderFirst: "最初に総大将を配置（必須）",
    rotateShapes: "陣形ブロックをクリックして回転可能",
    perfectWa: "総大将と相性が良い武将は「和の絆」でHP+15・攻撃/防御+3！",
    fillAllSlots: "5名すべて配置すると出陣できます",
    guardians: "守護",
    guarding: "防御中",
    warlords: "猛将",
    duelists: "剣豪",
    tacticians: "軍師",
    leader: "総大将",
    perfectWaBonus: "相性抜群",
    
    // Omyo
    omyoRevelation: "戦場の陰陽",
    omyoSubtitle: "戦場に陰陽の気が満ちる",
    omyoStory1: "出陣とともに戦場へ陰陽の気が立ちこめ、時勢と土地の気によって有利・不利な属性が現れます。",
    omyoStory2: "風が変わり、大地が震え、各武将が秘める陰陽の力が目覚めていく……",
    environmentalForcesManifest: "戦場の陰陽",
    earthStability: "大地の守り",
    windSwiftness: "疾風の勢い",
    stoneEndurance: "鉄山の堅牢",
    flameAmbition: "龍炎の気迫",
    waterCalm: "静水の落ち着き",
    thunderBoldness: "迅雷の瞬発",
    lightNurturing: "陽恵の癒やし",
    mistFlow: "清流の巡り",
    favorable: "有利",
    challenging: "不利",
    impactOnFormation: "部隊への影響",
    statImpact: "能力補正",
    elementsNeutral: "戦場の気は穏やかで、大きな偏りはありません。",
    enterBattlefield: "開戦！",
    omyoForcesImpacting: "戦場陰陽・詳細分析",
    omyoForcesSubtitle: "陰陽の気が各武将の能力に与える補正",
    factorReturnsExposures: "陰陽補正と部隊適性",
    yourTeamExposure: "自軍適性",
    enemyTeamExposure: "敵軍適性",
    factorReturn: "戦場の陰陽",
    statImpactSummary: "能力補正合計",
    omyoHedgeActive: "敵軍：陰陽結界 発動中",
    heroFactorImpactMatrix: "武将別・陰陽補正一覧",
    beginBattle: "合戦へ戻る",
    
    // Battle
    battleStart: "開戦！",
    challengeMode: "強敵挑戦",
    hellMode: "修羅モード",
    tapToBegin: "クリックで開戦",
    turn: "ターン",
    hp: "HP",
    mp: "MP",
    attack: "攻撃",
    skill: "奥義",
    guard: "防御",
    wait: "待機",
    battleLog: "戦況ログ",
    
    // Victory/Defeat
    victory: "勝利！",
    defeat: "敗北…",
    backToTitle: "タイトルへ戻る",
    rematch: "再戦する",
    newSkirmish: "別の相手と戦う",
    challengeModeButton: "強敵挑戦へ",
    hellModeButton: "修羅モードに挑む",
    
    // Errors
    noSavedProfile: "セーブデータが見つからないか、旧バージョンのデータです。\n\n新しく開始してください。",
    errorLoadingProfile: "セーブデータの読み込みに失敗しました。\n\n新しく開始してください。",
    failedToLoadProfile: "データの読み込みに失敗しました。新しく開始してください。",
    clearProfileConfirm: "保存されたセーブデータを消去しますか？この操作は取り消せません。",
    profileSaved: "セーブしました！部隊コード：",
    
    // Common
    language: "言語",
    english: "English",
    japanese: "日本語",
    
    // War Council
    tapToRotate: "クリックで回転",
    tacticalAnalysis: "戦術分析",
    teamImpact: "部隊補正",
    
    // Battle Log Messages
    rematchStarted: "再戦開始！",
    rematchChallengeMode: "再戦：強敵挑戦！",
    rematchHellMode: "再戦：修羅モード！",
    challengeModeStart: "強敵挑戦・開戦！",
    defeatDemonLord: "魔王を討ち取れ！",
    hellModeActivated: "🔥 修羅モード突入！ 🔥",
    defeatTrump: "ドナルド・トランプと機兵軍団を撃破せよ！",
    isStunned: "は気絶して動けない！",
    interceptsAttack: "がトランプへの攻撃をかばった！",
    isDestroyed: "を撃破した！",
    leaderFallen: "💔 総大将が討ち取られた！",
    armyDemoralized: "の士気が大きく低下！",
    attacksFor: "が",
    attacksForDmg: "に",
    damage: "のダメージ！",
    counters: "⚔️",
    countersExclamation: "の反撃！",
    hypeAttacksAgain: "🔥 再行動！",
    attacksAgain: "が連続行動！",
    skillUsed: "奥義発動：",
    hitFor: "命中！",
    doubleSlash: "二連撃！",
    burnsAllEnemies: "敵全体を炎が包む！",
    dmgToAllEnemies: "敵全体に40ダメージ！さらに自身を回復！",
    armyUp: "味方全体の",
    up: "が上昇！",
    vitalityRestored: "HPを回復した！",
    teaCalms: "一服の茶でHP・MPが回復！",
    stunned: "気絶付与：",
    
    // Hero Names and Skills (will be populated below)
    ...quizTranslations.ja
  }
};

// Add hero names and skills translations
Object.keys(CHARACTERS).forEach(mbti => {
  const char = CHARACTERS[mbti];
  translations.en[`hero_${mbti}_name`] = char.name;
  translations.en[`hero_${mbti}_title`] = char.title;
  translations.en[`hero_${mbti}_skill`] = char.skillName;
  translations.en[`hero_${mbti}_skillDesc`] = char.desc;
  
  // Japanese translations for hero names and skills
  const jaHeroNames = {
    "ENTJ": "織田信長", "ENFP": "豊臣秀吉", "ENTP": "伊達政宗", "ENFJ": "真田幸村",
    "ISFP": "宮本武蔵", "INFJ": "上杉謙信", "ESFP": "前田慶次", "ISTP": "服部半蔵",
    "INTJ": "徳川家康", "ESTJ": "源頼朝", "ESTP": "武田信玄",
    "ISTJ": "明智光秀", "INTP": "竹中半兵衛", "ISFJ": "石田三成", "ESFJ": "ねね", "INFP": "千利休",
    "ENTJ_2": "立花宗茂", "ENFP_2": "長宗我部元親", "ENTP_2": "松永久秀", "ENFJ_2": "井伊直虎",
    "ISFP_2": "望月千代女", "INFJ_2": "大谷吉継", "ESFP_2": "前田利家", "ISTP_2": "本多忠勝",
    "INTJ_2": "毛利元就", "ESTJ_2": "北条氏康", "ESTP_2": "島津義弘",
    "ISTJ_2": "柳生宗矩", "INTP_2": "黒田官兵衛", "ISFJ_2": "お市の方", "ESFJ_2": "片倉小十郎", "INFP_2": "細川ガラシャ",
    "SANZOKU_1": "山賊頭・鬼熊", "SANZOKU_2": "野武士・黒鉄", "SANZOKU_3": "夜盗・疾風", "SANZOKU_4": "荒武者・岩砕き", "SANZOKU_5": "妖術盗賊・鴉",
    "COMMONER_1": "足軽組頭", "COMMONER_2": "番兵・盾足軽", "COMMONER_3": "地侍・斥候", "COMMONER_4": "領国槍兵", "COMMONER_5": "陣中目付",
    "TRUMP": "ドナルド・トランプ", "DROID": "ドロイド"
  };
  
  const jaHeroTitles = {
    "ENTJ": "第六天魔王", "ENFP": "天下人", "ENTP": "独眼竜", "ENFJ": "日本一の兵",
    "ISFP": "剣聖", "INFJ": "越後の軍神", "ESFP": "天下の傾奇者", "ISTP": "伊賀の忍び",
    "INTJ": "泰平の祖", "ESTJ": "初代将軍", "ESTP": "甲斐の虎",
    "ISTJ": "知略の名将", "INTP": "稀代の天才軍師", "ISFJ": "義の奉行", "ESFJ": "高台院", "INFP": "茶聖",
    "ENTJ_2": "西国無双", "ENFP_2": "土佐の出来人", "ENTP_2": "乱世の梟雄", "ENFJ_2": "井伊谷の女城主",
    "ISFP_2": "くノ一の頭領", "INFJ_2": "義の智将", "ESFP_2": "槍の又左", "ISTP_2": "無傷の豪傑",
    "INTJ_2": "謀神・三本の矢", "ESTJ_2": "相模の獅子", "ESTP_2": "鬼島津",
    "ISTJ_2": "将軍家剣術指南", "INTP_2": "黒き軍師", "ISFJ_2": "戦国一の美女", "ESFJ_2": "伊達の右目", "INFP_2": "気高き祈り人",
    "SANZOKU_1": "山賊の頭領（大鼠）", "SANZOKU_2": "泥まみれの野犬番", "SANZOKU_3": "薄汚れた路地猫", "SANZOKU_4": "荒くれ野良犬", "SANZOKU_5": "山の黒猫呪術師",
    "COMMONER_1": "領国守備隊", "COMMONER_2": "城下見張り", "COMMONER_3": "地侍の斥候", "COMMONER_4": "徴兵槍足軽", "COMMONER_5": "小荷駄の目付",
    "TRUMP": "黄金の大将", "DROID": "鉄壁の機兵"
  };

  const jaHeroQuotes = {
    "ENTJ": "天下も茶わんも、志ひとつで形づくられるものよ。",
    "ENFP": "黄金の茶室ひとつあれば、槍千本より城が落ちるわい！",
    "ENTP": "二十年遅く生まれただと？ならば倍の速さで駆け抜けるまでよ！",
    "ENFJ": "六文銭を胸に、いざ真っ向勝負じゃ！",
    "ISFP": "木を彫るも、墨をひくも、剣を振るうも、すべて一つの道。",
    "INFJ": "敵であっても、義あらば塩を送るのが武士の道よ。",
    "ESFP": "桜が咲いているのに、地図とにらめっこなんてもったいないぜ！",
    "ISTP": "真に鋭き刃は、音すら残さぬ。",
    "INTJ": "鳴くまで待とうホトトギス。焦らぬ者こそ、最後に天下をつかむ。",
    "ESTJ": "城の規律あってこそ、戦場での強さが生まれるのだ。",
    "ESTP": "人は城、人は石垣、人は堀。民こそが国の宝じゃ！",
    "ISTJ": "連歌も戦も、礼と規律があってこそ美しく決まるもの。",
    "INTP": "勝敗は出陣の三季節前には、すでに決まっておりますよ。",
    "ISFJ": "三杯のお茶、一杯ごとに温かさを変えてお出しいたしましょう。",
    "ESFJ": "あたたかい囲炉裏があれば、こわもての武将も思わず笑顔になりますよ♪",
    "INFP": "一期一会――この一服の出会いを、どうか大切に。",
    "ENTJ_2": "逆境の闇が深いほど、武士の誇りはひときわ輝くものだ！",
    "ENFP_2": "朝は田畑を耕し、昼は槍を振るう――それが土佐の一領具足よ！",
    "ENTP_2": "わしの名物茶釜『平蜘蛛』は、三国にも代えがたい宝よのう！",
    "ENFJ_2": "よき領主は、刀を抜く前にまず民の実りを守るものです。",
    "ISFP_2": "茶屋のうわさ話は、騎馬隊よりも速く国中を駆けめぐるのですよ。",
    "INFJ_2": "苦難の中で確かめ合った友情は、決して色あせはせぬ。",
    "ESFP_2": "豪快な槍と正直なそろばん、両方そろってこその名家だぜ！",
    "ISTP_2": "五十七度の合戦を経て、かすり傷ひとつ負わぬわ！",
    "INTJ_2": "一本の矢はたやすく折れるが、和で束ねた三本の矢は決して折れぬ。",
    "ESTJ_2": "やさしい年貢と堅固な城壁――それが百年の安泰をつくるのだ。",
    "ESTP_2": "敵のど真ん中を突破あるのみ！決して背は見せるな！",
    "ISTJ_2": "真の剣とは、人を斬るためではなく泰平を守るための『活人剣』なり。",
    "INTP_2": "川の流れを変えれば、血を流さずとも城は開くものですよ。",
    "ISFJ_2": "すべての国に、やさしい桜の花が咲き誇りますように。",
    "ESFJ_2": "主君に一滴の雨も当てぬよう、嵐を先んじて防ぐのが家臣の務めです。",
    "INFP_2": "どのような嵐の中でも、気高き心と祈りは決して揺るぎません。",
    "SANZOKU_1": "殿様など知るものか！この峠の米はぜんぶ俺たちのものだ！",
    "SANZOKU_2": "城代が弱腰だから、この城は俺たちがいただいたぜ！",
    "SANZOKU_3": "霧の中から斬り込んで、宝だけ奪って消えるのさ！",
    "SANZOKU_4": "城門ごとぶち壊して、小判を山分けだぁ！",
    "SANZOKU_5": "山火事の煙があがれば、ここも俺たち山賊の砦よ！",
    "COMMONER_1": "この村の門は俺たちが守る！",
    "COMMONER_2": "木の盾を構えろ！",
    "COMMONER_3": "街道に敵影あり！",
    "COMMONER_4": "槍の穂先を揃えろ！",
    "COMMONER_5": "握り飯で元気を出すんだ！"
  };
  
  const jaSkillNames = {
    "ENTJ": "天下布武", "ENFP": "墨俣一夜城", "ENTP": "竜の咆哮", "ENFJ": "六文銭突撃",
    "ISFP": "二天一流", "INFJ": "毘沙門天", "ESFP": "傾奇祭り", "ISTP": "影縫い暗殺",
    "INTJ": "太平の世", "ESTJ": "御成敗式目", "ESTP": "風林火山",
    "ISTJ": "本能寺の炎", "INTP": "八門遁甲", "ISFJ": "兵站の計", "ESFJ": "慈母の癒やし", "INFP": "わびさびの一服",
    "ENTJ_2": "雷切", "ENFP_2": "四国号令", "ENTP_2": "平蜘蛛大爆発", "ENFJ_2": "赤備えの誓い",
    "ISFP_2": "幻影の帳", "INFJ_2": "義の洞察", "ESFP_2": "紅の豪槍", "ISTP_2": "蜻蛉切",
    "INTJ_2": "三本の矢", "ESTJ_2": "小田原鉄壁", "ESTP_2": "薩摩チェスト",
    "ISTJ_2": "活人剣", "INTP_2": "備中高松水攻め", "ISFJ_2": "浅井の祈り", "ESFJ_2": "仙台の盾", "INFP_2": "慈愛の祈り",
    "SANZOKU_1": "鬼熊の大鉈", "SANZOKU_2": "山賊の柵守り", "SANZOKU_3": "闇討ち一閃", "SANZOKU_4": "岩砕き落とし", "SANZOKU_5": "山火事の術",
    "COMMONER_1": "足軽突撃", "COMMONER_2": "木盾の陣", "COMMONER_3": "素早い突き", "COMMONER_4": "槍衾", "COMMONER_5": "兵糧配り",
    "TRUMP": "メイク・アメリカ・グレイト・アゲイン！", "DROID": "鉄壁ガードプロトコル"
  };
  
  const jaSkillDescs = {
    "ENTJ": "敵単体に1.8倍の大ダメージ。",
    "ENFP": "味方全体の攻撃+7。",
    "ENTP": "1.45倍ダメージ＋対象の防御低下。",
    "ENFJ": "自身の減少HPが多いほど大ダメージ。",
    "ISFP": "敵単体に2連続攻撃（各0.8倍）。",
    "INFJ": "防御無視の2.0倍極大ダメージ。",
    "ESFP": "味方全体の素早さ+5。",
    "ISTP": "防御50%無視・確定会心の一撃。",
    "INTJ": "自身の防御+12＆防御態勢。",
    "ESTJ": "自身のHPを30以上回復＆防御+5。",
    "ESTP": "味方全体の防御+5。",
    "ISTJ": "敵全体に炎ダメージ。",
    "INTP": "ダメージ＋対象を1ターン気絶。",
    "ISFJ": "味方全体のHPを26以上回復。",
    "ESFJ": "味方単体のHPを38以上大回復。",
    "INFP": "味方全体のHPとMP（+15）を回復。",
    "ENTJ_2": "1.75倍雷撃＋自身の素早さ+3。",
    "ENFP_2": "味方全体の攻撃+5＆MP+10。",
    "ENTP_2": "敵全体に炎ダメージ＋防御低下。",
    "ENFJ_2": "味方全体のHP回復＆防御+4。",
    "ISFP_2": "防御50%無視の1.6倍攻撃＋防御態勢。",
    "INFJ_2": "防御無視の1.9倍攻撃＋負傷した味方を回復。",
    "ESFP_2": "敵単体に2連続攻撃（各0.75倍）。",
    "ISTP_2": "1.7倍攻撃＋自身の防御+8＆防御態勢。",
    "INTJ_2": "味方全体の攻撃+5＆防御+5。",
    "ESTJ_2": "味方全体の防御+6＆自身のHP回復。",
    "ESTP_2": "敵単体に1.9倍の猛突撃ダメージ。",
    "ISTJ_2": "1.5倍攻撃＋対象を1ターン気絶。",
    "INTP_2": "敵全体に水攻めダメージ。",
    "ISFJ_2": "味方全体のHPを30以上回復。",
    "ESFJ_2": "味方単体のHPを38以上回復＆防御+5。",
    "INFP_2": "味方全体のHPとMP（+18）を回復。",
    "SANZOKU_1": "敵単体に1.75倍の剛撃。",
    "SANZOKU_2": "味方全体の防御+5＆自身は防御態勢。",
    "SANZOKU_3": "防御50%無視の1.6倍奇襲。",
    "SANZOKU_4": "強打＋自身の防御+8。",
    "SANZOKU_5": "敵全体に炎ダメージ。",
    "COMMONER_1": "敵単体に1.45倍の槍攻撃。",
    "COMMONER_2": "味方全体の防御+4＆自身は防御態勢。",
    "COMMONER_3": "敵単体に素早い1.35倍攻撃。",
    "COMMONER_4": "敵単体に1.4倍の槍突き。",
    "COMMONER_5": "味方全体のHPを18以上回復。",
    "TRUMP": "敵全体に40ダメージ＆自身を回復。",
    "DROID": "常時：ボスへの攻撃をかばう。"
  };
  
  translations.en[`hero_${mbti}_quote`] = char.quote || '';
  translations.ja[`hero_${mbti}_name`] = jaHeroNames[mbti] || char.name;
  translations.ja[`hero_${mbti}_title`] = jaHeroTitles[mbti] || char.title;
  translations.ja[`hero_${mbti}_skill`] = jaSkillNames[mbti] || char.skillName;
  translations.ja[`hero_${mbti}_skillDesc`] = jaSkillDescs[mbti] || char.desc;
  translations.ja[`hero_${mbti}_quote`] = jaHeroQuotes[mbti] || char.quote || '';
});

// Get translation for a key
export const t = (key, lang = 'en') => {
  return translations[lang]?.[key] || translations.en[key] || key;
};

// Get all translations for a language
export const getTranslations = (lang = 'en') => {
  return translations[lang] || translations.en;
};

// Get translated quiz question
export const getQuizQuestion = (questionId, lang = 'en') => {
  return t(`quiz_${questionId}`, lang);
};

// Get translated hero name
export const getHeroName = (mbti, lang = 'en') => {
  return t(`hero_${mbti}_name`, lang);
};

// Get translated hero title
export const getHeroTitle = (mbti, lang = 'en') => {
  return t(`hero_${mbti}_title`, lang);
};

// Get translated skill name
export const getSkillName = (mbti, lang = 'en') => {
  return t(`hero_${mbti}_skill`, lang);
};

// Get translated skill description
export const getSkillDesc = (mbti, lang = 'en') => {
  return t(`hero_${mbti}_skillDesc`, lang);
};

// Get translated hero quote
export const getHeroQuote = (mbti, lang = 'en') => {
  return t(`hero_${mbti}_quote`, lang);
};
