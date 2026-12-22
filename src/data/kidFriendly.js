// Kid-friendly fantasy labels, personality badges, 5-question adventure quiz,
// cozy town speech bubbles, and 2-person Tea House banter (Full EN & natural JRPG JA!)

import { getPureMBTI } from './gameData.js';

export const ELEMENT_META = {
  Momentum: {
    name: 'Swift Wind', jaName: '疾風',
    short: 'Wind', jaShort: '風',
    icon: '💨',
    effect: 'Boosts Speed & Strike', jaEffect: '素早さ・攻撃アップ',
    scholarLabel: 'Momentum', jaScholarLabel: 'モメンタム（勢い）',
    color: 'text-cyan-300'
  },
  Growth: {
    name: 'Dragon Fire', jaName: '龍炎',
    short: 'Fire', jaShort: '炎',
    icon: '🔥',
    effect: 'Boosts Attack & Magic', jaEffect: '攻撃・奥義アップ',
    scholarLabel: 'Growth', jaScholarLabel: 'グロース（成長）',
    color: 'text-orange-300'
  },
  Quality: {
    name: 'Iron Mountain', jaName: '鉄山',
    short: 'Mountain', jaShort: '山',
    icon: '🏔️',
    effect: 'Boosts Armor & Health', jaEffect: '防御・HPアップ',
    scholarLabel: 'Quality', jaScholarLabel: 'クオリティ（堅実）',
    color: 'text-slate-200'
  },
  Value: {
    name: 'Earth Core', jaName: '大地',
    short: 'Earth', jaShort: '土',
    icon: '🪨',
    effect: 'Boosts Health & Shield', jaEffect: 'HP・鉄壁アップ',
    scholarLabel: 'Value', jaScholarLabel: 'バリュー（底力）',
    color: 'text-amber-300'
  },
  LowVol: {
    name: 'Calm Water', jaName: '静水',
    short: 'Water', jaShort: '水',
    icon: '💧',
    effect: 'Boosts Steady Defense', jaEffect: '守りの安定感アップ',
    scholarLabel: 'Low Volatility', jaScholarLabel: '低ボラ（安定）',
    color: 'text-blue-300'
  },
  Size: {
    name: 'Flash Bolt', jaName: '迅雷',
    short: 'Lightning', jaShort: '雷',
    icon: '⚡',
    effect: 'Boosts Speed & Power', jaEffect: '素早さ・突破力アップ',
    scholarLabel: 'Size (Small)', jaScholarLabel: 'サイズ（機動力）',
    color: 'text-yellow-300'
  },
  Yield: {
    name: 'Sun Harvest', jaName: '陽恵',
    short: 'Sun', jaShort: '陽',
    icon: '☀️',
    effect: 'Boosts Magic & Health', jaEffect: '奥義・HPアップ',
    scholarLabel: 'Yield', jaScholarLabel: 'イールド（恵み）',
    color: 'text-emerald-300'
  },
  Liquidity: {
    name: 'River Flow', jaName: '清流',
    short: 'River', jaShort: '流',
    icon: '🌊',
    effect: 'Boosts Speed & Magic', jaEffect: '素早さ・奥義アップ',
    scholarLabel: 'Liquidity', jaScholarLabel: '流動性（巡り）',
    color: 'text-teal-300'
  }
};

export const getElementInfo = (factorKey, lang = 'en') => {
  const base = ELEMENT_META[factorKey] || {
    name: factorKey, jaName: factorKey,
    short: factorKey, jaShort: factorKey,
    icon: '✨',
    effect: 'Elemental boost', jaEffect: '属性アップ',
    scholarLabel: factorKey, jaScholarLabel: factorKey,
    color: 'text-purple-300'
  };
  if (lang !== 'ja') return base;
  return {
    ...base,
    name: base.jaName,
    short: base.jaShort,
    effect: base.jaEffect,
    scholarLabel: base.jaScholarLabel
  };
};

export const PERSONALITY_BADGES = {
  ENTJ: { label: 'Fierce Commander', jaLabel: '覇道の総大将', icon: '👑' },
  ENFP: { label: 'Cheerful Dreamer', jaLabel: '天下の夢追い人', icon: '🌟' },
  ENTP: { label: 'Bold Trickster', jaLabel: '破天荒な風雲児', icon: '🐉' },
  ENFJ: { label: 'Brave Inspirer', jaLabel: '熱血の旗頭', icon: '🔥' },
  ISFP: { label: 'Free-Spirit Blade', jaLabel: '孤高の剣士', icon: '⚔️' },
  INFJ: { label: 'Noble Mystic', jaLabel: '義を貫く軍神', icon: '🌙' },
  ESFP: { label: 'Festival Star', jaLabel: '粋な傾奇者', icon: '🎉' },
  ISTP: { label: 'Cool Shadow', jaLabel: '沈着なる忍び', icon: '🥷' },
  INTJ: { label: 'Master Planner', jaLabel: '百年の大計', icon: '🧠' },
  ESTJ: { label: 'Iron Captain', jaLabel: '厳格なる鉄壁', icon: '🛡️' },
  ESTP: { label: 'Fearless Charger', jaLabel: '電光石火の猛将', icon: '⚡' },
  ISTJ: { label: 'Strict Scholar', jaLabel: '律儀な名参謀', icon: '📜' },
  INTP: { label: 'Clever Inventor', jaLabel: '稀代の奇策師', icon: '🔮' },
  ISFJ: { label: 'Caring Helper', jaLabel: '誠実な支え手', icon: '💚' },
  ESFJ: { label: 'Warm Host', jaLabel: '気配りの名手', icon: '🍵' },
  INFP: { label: 'Gentle Poet', jaLabel: '風流なる茶人', icon: '🌸' }
};

export const getPersonalityBadge = (heroKey, lang = 'en') => {
  const pure = getPureMBTI(heroKey);
  const b = PERSONALITY_BADGES[pure] || { label: 'Samurai Hero', jaLabel: '戦国の英傑', icon: '⚔️' };
  return { icon: b.icon, label: lang === 'ja' ? b.jaLabel : b.label };
};

// Unique short given-name / nickname for every hero so "Maeda Toshiie" & "Maeda Keiji" never collide!
const SHORT_NAME_OVERRIDES = {
  ENTJ: 'Nobunaga', ENFP: 'Hideyoshi', ENTP: 'Masamune', ENFJ: 'Yukimura',
  ISFP: 'Musashi', INFJ: 'Kenshin', ESFP: 'Keiji', ISTP: 'Hanzo',
  INTJ: 'Ieyasu', ESTJ: 'Yoritomo', ESTP: 'Shingen',
  ISTJ: 'Mitsuhide', INTP: 'Hanbei', ISFJ: 'Mitsunari', ESFJ: 'Nene', INFP: 'Rikyu',
  ENTJ_2: 'Muneshige', ENFP_2: 'Motochika', ENTP_2: 'Hisahide', ENFJ_2: 'Naotora',
  ISFP_2: 'Chiyome', INFJ_2: 'Yoshitsugu', ESFP_2: 'Toshiie', ISTP_2: 'Tadakatsu',
  INTJ_2: 'Motonari', ESTJ_2: 'Ujiyasu', ESTP_2: 'Yoshihiro',
  ISTJ_2: 'Munenori', INTP_2: 'Kanbei', ISFJ_2: 'Oichi', ESFJ_2: 'Kojuro', INFP_2: 'Gracia',
  SANZOKU_1: 'Onikuma', SANZOKU_2: 'Kurogane', SANZOKU_3: 'Hayate', SANZOKU_4: 'Iwakudaki', SANZOKU_5: 'Karasu',
  TRUMP: 'Boss', DROID: 'Droid'
};

const SHORT_NAME_JA_OVERRIDES = {
  ENTJ: '信長', ENFP: '秀吉', ENTP: '政宗', ENFJ: '幸村',
  ISFP: '武蔵', INFJ: '謙信', ESFP: '慶次', ISTP: '半蔵',
  INTJ: '家康', ESTJ: '頼朝', ESTP: '信玄',
  ISTJ: '光秀', INTP: '半兵衛', ISFJ: '三成', ESFJ: 'ねね', INFP: '利休',
  ENTJ_2: '宗茂', ENFP_2: '元親', ENTP_2: '久秀', ENFJ_2: '直虎',
  ISFP_2: '千代女', INFJ_2: '吉継', ESFP_2: '利家', ISTP_2: '忠勝',
  INTJ_2: '元就', ESTJ_2: '氏康', ESTP_2: '義弘',
  ISTJ_2: '宗矩', INTP_2: '官兵衛', ISFJ_2: 'お市', ESFJ_2: '小十郎', INFP_2: 'ガラシャ',
  SANZOKU_1: '鬼熊', SANZOKU_2: '黒鉄', SANZOKU_3: '疾風', SANZOKU_4: '岩砕き', SANZOKU_5: '鴉',
  TRUMP: 'トランプ', DROID: 'ドロイド'
};

const JA_INITIALS_OVERRIDES = {
  ENTJ: '信長', ENFP: '秀吉', ENTP: '政宗', ENFJ: '幸村',
  ISFP: '武蔵', INFJ: '謙信', ESFP: '慶次', ISTP: '半蔵',
  INTJ: '家康', ESTJ: '頼朝', ESTP: '信玄',
  ISTJ: '光秀', INTP: '半兵', ISFJ: '三成', ESFJ: 'ねね', INFP: '利休',
  ENTJ_2: '宗茂', ENFP_2: '元親', ENTP_2: '久秀', ENFJ_2: '直虎',
  ISFP_2: '千代', INFJ_2: '吉継', ESFP_2: '利家', ISTP_2: '忠勝',
  INTJ_2: '元就', ESTJ_2: '氏康', ESTP_2: '義弘',
  ISTJ_2: '宗矩', INTP_2: '官兵', ISFJ_2: 'お市', ESFJ_2: '小十', INFP_2: 'ガラ',
  TRUMP: 'ボス', DROID: '機兵'
};

export const getShortHeroName = (heroKey, fallbackName = '', lang = 'en') => {
  if (lang === 'ja') {
    if (heroKey && SHORT_NAME_JA_OVERRIDES[heroKey]) return SHORT_NAME_JA_OVERRIDES[heroKey];
    return fallbackName || heroKey || '武将';
  }
  if (heroKey && SHORT_NAME_OVERRIDES[heroKey]) return SHORT_NAME_OVERRIDES[heroKey];
  if (!fallbackName) return heroKey || 'Hero';
  const parts = fallbackName.trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0];
};

const EN_INITIALS_OVERRIDES = {
  ESFJ_2: 'KJ', // Katakura Kojuro (distinct from Kuroda Kanbei)
  INTP_2: 'KB'  // Kuroda Kanbei
};

// Unique 2-letter initials (or 2 Japanese chars) for the 5x5 Team Puzzle grid
export const getHeroInitials = (heroKey, fallbackName = '', lang = 'en') => {
  if (lang === 'ja') {
    if (heroKey && JA_INITIALS_OVERRIDES[heroKey]) return JA_INITIALS_OVERRIDES[heroKey];
    return (fallbackName || heroKey || '武将').slice(0, 2);
  }
  if (heroKey && EN_INITIALS_OVERRIDES[heroKey]) return EN_INITIALS_OVERRIDES[heroKey];
  if (!fallbackName) return (heroKey || 'HR').slice(0, 2).toUpperCase();
  const parts = fallbackName.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
};

export const getRoleName = (role, lang = 'en') => {
  if (lang !== 'ja') return role;
  return {
    Warlord: '猛将',
    Duelist: '剣豪',
    Guardian: '守護',
    Tactician: '軍師'
  }[role] || role;
};

export const getKidRoleLabel = (role, lang = 'en') => {
  if (lang === 'ja') {
    return {
      Warlord: '⚔️ 猛将',
      Duelist: '⚡ 剣豪',
      Guardian: '🛡️ 守護',
      Tactician: '✨ 軍師'
    }[role] || role;
  }
  return {
    Warlord: '⚔️ Warlord',
    Duelist: '⚡ Duelist',
    Guardian: '🛡️ Guardian',
    Tactician: '✨ Magic'
  }[role] || role;
};

export const ROLE_EXPLAINER = {
  Warlord: {
    icon: '⚔️',
    short: 'Heavy Hitter', jaShort: '一撃必殺の主力',
    tip: 'Super high Attack! Crushes tough foes with big strikes.',
    jaTip: '高い攻撃力で敵陣を押し切る主力。強敵を豪快な一撃で討ち取る。'
  },
  Duelist: {
    icon: '⚡',
    short: 'Speed Ninja', jaShort: '電光石火の先制役',
    tip: 'Super fast! Acts first, lands crits, and dodges danger.',
    jaTip: '圧倒的な素早さで先手を取り、会心や連撃で敵を仕留める。'
  },
  Guardian: {
    icon: '🛡️',
    short: 'Shield Wall', jaShort: '鉄壁の守り手',
    tip: 'Huge HP & Defense! Shields teammates standing next to them.',
    jaTip: '高いHPと防御を誇り、隣接する味方への攻撃をかばって守る。'
  },
  Tactician: {
    icon: '✨',
    short: 'Magic & Healer', jaShort: '回復・秘術の要',
    tip: 'Lower basic Attack, but casts awesome healing, stuns & team spells!',
    jaTip: '通常攻撃は控えめだが、回復・気絶・全体奥義で戦局を覆す。'
  }
};

export const getRoleExplainer = (role, lang = 'en') => {
  const info = ROLE_EXPLAINER[role] || ROLE_EXPLAINER.Warlord;
  if (lang !== 'ja') return info;
  return {
    icon: info.icon,
    short: info.jaShort,
    tip: info.jaTip
  };
};

export const KID_REGIME_DESC = {
  spring_awakening: 'Warm spring winds power up 🔥 Dragon Fire & 💨 Swift Wind heroes!',
  iron_discipline: 'Clear mountain skies power up 🏔️ Iron Mountain & 💧 Calm Water shields!',
  golden_harvest: 'Sunny golden fields power up 🪨 Earth Core & ☀️ Sun Harvest heroes!',
  warring_winds: 'Crackling thunderclouds power up ⚡ Flash Bolt & 💨 Swift Wind speedsters!',
  age_of_culture: 'Peaceful lantern nights power up ☀️ Sun Harvest & 🌊 River Flow magic!',
  imperial_equilibrium: 'Harmony across Japan boosts 🏔️ Mountain, 🪨 Earth & 🌊 River heroes!'
};

export const KID_REGIME_DESC_JA = {
  spring_awakening: '春雷の気が満ちる！🔥龍炎と💨疾風の武将が大きく強化。',
  iron_discipline: '厳格な規律の気配！🏔️鉄山と💧静水の守りが鉄壁に。',
  golden_harvest: '豊穣の気が溢れる！🪨大地と☀️陽恵の武将が絶好調。',
  warring_winds: '乱世の嵐が吹き荒れる！⚡迅雷と💨疾風の速攻型が覚醒。',
  age_of_culture: '雅な文化の風！☀️陽恵と🌊清流の奥義・回復が冴え渡る。',
  imperial_equilibrium: '天下泰平の調和！🏔️鉄山・🪨大地・🌊清流の武将が安定強化。'
};

export const getKidRegimeDesc = (regimeId, lang = 'en') => {
  if (lang === 'ja') return KID_REGIME_DESC_JA[regimeId] || '';
  return KID_REGIME_DESC[regimeId] || '';
};

export const KID_REGION_DESC = {
  Kansai: '🏯 Palace Gardens — Powers up 🏔️ Mountain & ☀️ Sun heroes',
  Kinki: '⛰️ Mystic Shrines — Powers up 🪨 Earth & 💧 Water heroes',
  Shikoku: '🌊 Seto Sea Winds — Powers up 🌊 River & ☀️ Sun heroes',
  Hokuriku: '❄️ Snowy Peaks — Powers up 💧 Water & 🏔️ Mountain heroes',
  Chubu: '🌋 Crossroads of War — Powers up 💨 Wind & 🔥 Fire heroes',
  Kanto: '⚡ Eastern Plains — Powers up ⚡ Lightning & 🌊 River heroes',
  Tohoku: '🐉 Northern Frontier — Powers up 🔥 Fire & ⚡ Lightning heroes'
};

export const KID_REGION_DESC_JA = {
  Kansai: '🏯 京の都 — 🏔️鉄山・☀️陽恵の武将が強化',
  Kinki: '⛰️ 霊峰の社 — 🪨大地・💧静水の武将が強化',
  Shikoku: '🌊 瀬戸の潮風 — 🌊清流・☀️陽恵の武将が強化',
  Hokuriku: '❄️ 雪国の要衝 — 💧静水・🏔️鉄山の武将が強化',
  Chubu: '🌋 天下分け目の地 — 💨疾風・🔥龍炎の武将が強化',
  Kanto: '⚡ 関東平野 — ⚡迅雷・🌊清流の武将が強化',
  Tohoku: '🐉 奥羽の龍風 — 🔥龍炎・⚡迅雷の武将が強化'
};

export const getKidRegionDesc = (region, lang = 'en') => {
  if (lang === 'ja') return KID_REGION_DESC_JA[region] || '';
  return KID_REGION_DESC[region] || '';
};

// Snappy 5-Question Adventure Quiz ("Which Samurai Hero Are You?")
export const KID_QUIZ_QUESTIONS = [
  {
    id: 'KQ1',
    title: 'Before a Big Battle',
    jaTitle: 'いざ、開戦の朝',
    prompt: 'A rival clan challenges your castle at sunrise! What do you do first?',
    jaPrompt: '夜明けとともに敵軍が城へ迫ってきた。まず取るべき一手は？',
    options: [
      { emoji: '📣', label: 'Rally everyone with a loud, heroic speech!', jaLabel: '「皆の者、出陣じゃ！」力強い号令で全軍の士気を高める', effects: { EI: 2, TF: -1, Growth: 2, Momentum: 1 } },
      { emoji: '🗺️', label: 'Quietly draw a clever secret battle plan.', jaLabel: '静かに絵図を広げ、敵の裏をかく奇策を練る', effects: { EI: -2, SN: -1, Quality: 2, LowVol: 1 } },
      { emoji: '⚔️', label: 'Charge right out the gate — action beats waiting!', jaLabel: '待つより先手！城門を開いて一番槍で切り込む', effects: { EI: 1, JP: -2, Size: 2, Momentum: 2 } },
      { emoji: '🍵', label: 'Invite their captain over for tea to talk it out.', jaLabel: '敵将を茶室へ招き、まずは一服交えて和議を探る', effects: { EI: -1, TF: -2, Yield: 2, Liquidity: 1 } }
    ]
  },
  {
    id: 'KQ2',
    title: 'Mystery in the Bamboo Forest',
    jaTitle: '竹林の古き祠',
    prompt: 'You discover a glowing ancient shrine hidden in the bamboo woods. What catches your eye?',
    jaPrompt: '竹林の奥で神秘的に光る古い祠を見つけた。最初に目が留まるのは？',
    options: [
      { emoji: '🔮', label: 'Imagine the wild magic legends behind it!', jaLabel: 'そこに眠る古の伝説や秘術に思いを馳せる', effects: { SN: -2, Growth: 2, Liquidity: 1 } },
      { emoji: '🔍', label: 'Check the carvings carefully for clues and traps.', jaLabel: '罠や手がかりがないか、石の彫刻を丹念に調べる', effects: { SN: 2, Quality: 2, Value: 1 } },
      { emoji: '🛡️', label: 'Test how sturdy the stone walls are for defense.', jaLabel: 'いざという時の砦に使えるか、石垣の堅牢さを確かめる', effects: { SN: 2, JP: 1, LowVol: 2, Value: 1 } },
      { emoji: '⚡', label: 'Touch the glowing orb right away to see what happens!', jaLabel: '迷わず光る宝玉に触れ、何が起きるか試してみる', effects: { SN: -1, JP: -2, Size: 2, Momentum: 1 } }
    ]
  },
  {
    id: 'KQ3',
    title: 'Helping a Teammate',
    jaTitle: '初陣を控えた仲間へ',
    prompt: 'Your best friend is nervous before their very first duel. How do you cheer them up?',
    jaPrompt: '初陣の一騎打ちを前に、仲間が緊張している。どう声をかける？',
    options: [
      { emoji: '💚', label: 'Give them a big hug and say you believe in them!', jaLabel: '「おぬしなら必ず勝てる」と穏やかに背中を押す', effects: { TF: -2, Yield: 2, Liquidity: 2 } },
      { emoji: '🎯', label: 'Show them the exact enemy weak spot so they win.', jaLabel: '相手の癖と弱点を見抜き、必勝の策を授ける', effects: { TF: 2, Quality: 2, Momentum: 1 } },
      { emoji: '😄', label: 'Crack a goofy joke and race them to the arena!', jaLabel: '軽口で笑わせ、「陣まで駆け比べだ！」と緊張を吹き飛ばす', effects: { EI: 2, TF: -1, JP: -1, Size: 2 } },
      { emoji: '🛡️', label: 'Promise to stand right beside them and block hits.', jaLabel: '「背中は任せろ」と隣で守り抜くことを誓う', effects: { TF: 1, JP: 2, LowVol: 2, Value: 2 } }
    ]
  },
  {
    id: 'KQ4',
    title: 'Your Dream Castle Town',
    jaTitle: '理想の城下町',
    prompt: 'You have a free afternoon in your Castle Town! How do you spend it?',
    jaPrompt: '戦のない穏やかな午後。自分の城下町でどう過ごす？',
    options: [
      { emoji: '🌸', label: 'Plant cherry blossoms and decorate cozy hero houses!', jaLabel: '桜並木を植え、武将たちの屋敷を美しく整える', effects: { TF: -2, JP: 1, Yield: 2, Value: 1 } },
      { emoji: '📋', label: 'Organize the rice farms and upgrade every market!', jaLabel: '新田と楽市を整備し、領国の財を盤石にする', effects: { SN: 1, TF: 2, JP: 2, Quality: 2 } },
      { emoji: '🥷', label: 'Explore rooftops and invent wild new ninja gadgets!', jaLabel: '城下を巡り、新たな忍具やからくりの工夫を凝らす', effects: { EI: -1, SN: -2, JP: -2, Size: 2 } },
      { emoji: '🎉', label: 'Throw a huge festival for visitors from every land!', jaLabel: '諸国から旅人を招き、盛大な城下祭りを催す', effects: { EI: 2, JP: -1, Liquidity: 2, Growth: 1 } }
    ]
  },
  {
    id: 'KQ5',
    title: 'Pick Your Signature Move!',
    jaTitle: '己の必殺奥義',
    prompt: 'It is the final clash! Which ultimate move feels most like YOU?',
    jaPrompt: '決着の刻！自分の戦い方に最もふさわしい奥義は？',
    options: [
      { emoji: '🐉', label: 'Dragon Roar — a fiery superpower blast!', jaLabel: '龍の咆哮 — 烈火の一撃で敵陣を焼き払う', effects: { EI: 1, SN: -1, TF: 1, Growth: 2, Momentum: 2 } },
      { emoji: '🛡️', label: 'Unbreakable Fortress — protect the whole squad!', jaLabel: '不動の鉄壁 — あらゆる猛攻から味方を守り抜く', effects: { SN: 1, JP: 2, LowVol: 2, Quality: 2 } },
      { emoji: '⚡', label: 'Twin Lightning Slash — strike twice in a blink!', jaLabel: '迅雷二連撃 — 瞬きする間に二刀で斬り伏せる', effects: { EI: -1, JP: -2, Size: 2, Momentum: 2 } },
      { emoji: '✨', label: 'Golden Blossom Heal — restore friends & turn the tide!', jaLabel: '桜花の癒やし — 味方を癒やし、戦況を一気に覆す', effects: { TF: -2, SN: -1, Yield: 2, Liquidity: 2 } }
    ]
  }
];

export const getKidQuizQuestions = (lang = 'en') => {
  if (lang !== 'ja') return KID_QUIZ_QUESTIONS;
  return KID_QUIZ_QUESTIONS.map(q => ({
    ...q,
    title: q.jaTitle,
    prompt: q.jaPrompt,
    options: q.options.map(o => ({ ...o, label: o.jaLabel }))
  }));
};

export const scoreKidQuiz = (selectedOptionIndices = {}) => {
  const margins = {
    EI: 0, SN: 0, TF: 0, JP: 0,
    Quality: 3, Momentum: 3, Value: 3, Growth: 3,
    LowVol: 3, Size: 3, Yield: 3, Liquidity: 3
  };

  KID_QUIZ_QUESTIONS.forEach((q, idx) => {
    const optIdx = selectedOptionIndices[idx];
    const opt = optIdx !== undefined ? q.options[optIdx] : null;
    if (opt?.effects) {
      Object.entries(opt.effects).forEach(([k, v]) => {
        margins[k] = (margins[k] || 0) + v;
      });
    }
  });

  const mbti =
    (margins.EI >= 0 ? 'E' : 'I') +
    (margins.SN >= 0 ? 'S' : 'N') +
    (margins.TF >= 0 ? 'T' : 'F') +
    (margins.JP >= 0 ? 'J' : 'P');

  const factorKeys = ['Quality', 'Momentum', 'Value', 'Growth', 'LowVol', 'Size', 'Yield', 'Liquidity'];
  const maxVal = Math.max(...factorKeys.map(k => margins[k]), 1);
  const factorScores = {};
  factorKeys.forEach(k => {
    factorScores[k] = Math.round(((margins[k] / maxVal) * 8.5 + 1.0) * 10) / 10;
  });

  return { mbti, factorScores };
};

// Cute village speech bubbles when greeting heroes in Castle Town!
const TOWN_GREETINGS_BY_ROLE = {
  Warlord: [
    'Ready for adventure! ⚔️',
    'Our town looks awesome! 🏯',
    'Let’s go win a battle! 🔥',
    'My armor is super shiny!'
  ],
  Duelist: [
    'Zoom! Beat you here! ⚡',
    'Spotted a cool koi fish! 🐟',
    'My blades are ready! 🗡️',
    'Race you to the sakura tree!'
  ],
  Guardian: [
    'Town is safe with me! 🛡️',
    'Nice breeze today! 🌿',
    'I’ve got your back, boss!',
    'Those rice paddies look great!'
  ],
  Tactician: [
    'Tea time soon? 🍵',
    'I thought of a clever trick! ✨',
    'Look at those blossoms! 🌸',
    'Our teamwork is unstoppable!'
  ]
};

const TOWN_GREETINGS_BY_ROLE_JA = {
  Warlord: [
    'いざ出陣だ！血がさわぐぜ！⚔️',
    '立派な城下町になったな！🏯',
    '次の合戦、大暴れしてやるぜ！🔥',
    '鎧をみがいて準備万端だ！'
  ],
  Duelist: [
    'おっ、一番乗りだぜ！⚡',
    '池の鯉が元気よく泳いでるな！🐟',
    '刀の切れ味はバッチリだ！🗡️',
    '桜の木までかけっこ勝負だ！'
  ],
  Guardian: [
    'この町はワシが守りぬくぞ！🛡️',
    'いい風がふいておるな〜🌿',
    '背中はまかせろ、大将！',
    '見事な田んぼだ！豊作だな！'
  ],
  Tactician: [
    'そろそろ一服いかがかな？🍵',
    'おもしろい策を思いついたよ！✨',
    '桜がきれいに咲いているねぇ🌸',
    'みんなの絆があれば無敵だよ！'
  ]
};

export const getHeroTownBubble = (hero, seed = 0, lang = 'en') => {
  const dict = lang === 'ja' ? TOWN_GREETINGS_BY_ROLE_JA : TOWN_GREETINGS_BY_ROLE;
  const list = dict[hero?.role] || dict.Warlord;
  const idx = Math.abs((hero?.name?.length || 0) + seed) % list.length;
  return list[idx];
};

// Fresh visitor chat lines (different from their card bio quote!)
export const getVisitorChatReply = (visitor, lang = 'en', translatedName = null) => {
  const displayName = translatedName || visitor?.name || (lang === 'ja' ? '旅の武将' : 'your guest');
  if (lang === 'ja') {
    const repliesJa = [
      `${displayName}は城下町のにぎわいに大喜び！「こんな居心地のいい城は初めてだ。諸国にも広めておこう！」`,
      `${displayName}が笑顔で手を振った！「桜も田んぼも実に見事！まさに天下の名城じゃな！」`,
      `${displayName}は茶菓子をつまみながら笑った！「旅の途中で困ったときは、いつでも声をかけてくれ！」`
    ];
    return repliesJa[(visitor?.name?.length || 0) % repliesJa.length];
  }
  const replies = [
    `Whoa, ${displayName} loves the cozy vibes in your village! "I'm telling everyone how nice it is here!"`,
    `${displayName} waves happily! "Those blossoms and rice fields make this the best castle in Japan!"`,
    `${displayName} laughs over a snack! "If you ever need a friend on the road, count on me!"`
  ];
  return replies[(visitor?.name?.length || 0) % replies.length];
};

// Real 2-person Tea House banter tailored to the pair!
export const getTeaBanter = (h1, h2, lang = 'en') => {
  if (!h1 || !h2) {
    return lang === 'ja'
      ? ['ふぅ〜、あたたかくていい香りのお茶だな！', 'よし、次の合戦も息を合わせて勝とうぜ！']
      : ['Mmm, this tea is super warm and tasty!', 'Let’s team up and win the next battle together!'];
  }
  const names = [h1.name, h2.name].sort().join('|');
  const isAlphabetical = h1.name <= h2.name;

  if (lang === 'ja') {
    const n1 = getShortHeroName(h1.mbti, h1.name, 'ja');
    const n2 = getShortHeroName(h2.mbti, h2.name, 'ja');

    const SPECIAL_PAIRS_JA = {
      'Date Masamune|Katakura Kojuro': [
        'おい小十郎！この抹茶、どっちが早く飲み干せるか勝負だ！',
        'はは、政宗様、急ぐと舌をやけどしますぞ！次の出陣にひびきますゆえ！'
      ],
      'Nene|Toyotomi Hideyoshi': [
        'まあまあ、まぶしい黄金の茶わん！畳にこぼさないでくださいね、あなた♪',
        'わはは、ねね！黄金の茶室で飲む一服こそ天下人のたしなみよ！'
      ],
      'Oda Nobunaga|Toyotomi Hideyoshi': [
        'うむ、悪くない茶だ。夕餉までに天下を平らげるとするか、秀吉よ！',
        'お任せあれ、殿！殿が切りこめば、わしが茶菓子もろとも城をいただきやす！'
      ],
      'Sanada Yukimura|Takeda Shingen': [
        'お館様の不動の守り、まさに山の如し！間近で学べて光栄に存じます！',
        'ふぉっふぉ、幸村よ、おぬしの赤備えの突撃こそ全軍に火をつけるわい！'
      ]
    };

    if (SPECIAL_PAIRS_JA[names]) {
      return isAlphabetical ? SPECIAL_PAIRS_JA[names] : [SPECIAL_PAIRS_JA[names][1], SPECIAL_PAIRS_JA[names][0]];
    }

    const pairRoles = `${h1.role}-${h2.role}`;
    if (h1.role === 'Warlord' && h2.role === 'Tactician') {
      return [
        `おお${n2}、おぬしの奥義は実に見事だな！今度コツを教えてくれ！`,
        `ふふ、喜んで${n1}殿！前線はお任せしましたよ、回復は私に任せて！`
      ];
    }
    if (h1.role === 'Tactician' && h2.role === 'Warlord') {
      return [
        `さあ${n2}殿、出陣の前にもう一服どうぞ！`,
        `かたじけない、${n1}！おぬしが後ろにいれば百人力だぜ！`
      ];
    }
    if (pairRoles.includes('Guardian')) {
      return h1.role === 'Guardian'
        ? [
            `よく戦ったな${n2}！甘い団子とお茶でひと休みしよう！`,
            `いつも盾になってくれてありがとう、${n1}！次の戦は絆コンボを決めよう！`
          ]
        : [
            `いつも仲間を守ってくれてありがとう、${n2}！温かいお茶をどうぞ！`,
            `おう、まかせとけ${n1}！次の合戦も息ぴったりで行くぞ！`
          ];
    }
    if (pairRoles.includes('Duelist')) {
      return [
        `ふぅ…正座して茶を飲むのは、矢をかわすより難しいな、${n2}！`,
        `はは、たしかにな${n1}！でも一服したら足がもっと軽くなった気がするぜ！`
      ];
    }
    return [
      `いい香りのお茶だな、${n2}！俺たちの部隊なら天下もすぐそこだ！`,
      `まったくだな、${n1}！次の合戦ではバッチリ援護するからな！`
    ];
  }

  const first1 = h1.name.split(' ')[0];
  const first2 = h2.name.split(' ')[0];

  const SPECIAL_PAIRS = {
    'Date Masamune|Katakura Kojuro': [
      `Hey ${first2}! Bet I can drink this matcha faster than you!`,
      `Haha, slow down ${first1}—you’ll burn your tongue before our next big charge!`
    ],
    'Nene|Toyotomi Hideyoshi': [
      `Look ${first2}, I brought shiny golden teacups for everyone!`,
      `They’re dazzling, ${first1}, just don’t spill tea on the tatami mats!`
    ],
    'Oda Nobunaga|Toyotomi Hideyoshi': [
      `Not bad tea! Think we can take the whole map before dinner, ${first2}?`,
      `Easy! You lead the charge and I’ll bring the snacks, ${first1}!`
    ],
    'Sanada Yukimura|Takeda Shingen': [
      `Watching you block hits like a mountain is awesome, ${first2}!`,
      `And your crimson charge fires up the whole team, ${first1}!`
    ]
  };

  if (SPECIAL_PAIRS[names]) {
    return isAlphabetical ? SPECIAL_PAIRS[names] : [SPECIAL_PAIRS[names][1], SPECIAL_PAIRS[names][0]];
  }

  const pairRoles = `${h1.role}-${h2.role}`;
  if (h1.role === 'Warlord' && h2.role === 'Tactician') {
    return [
      `Whoa ${first2}, your magic skills are so cool! Teach me a spell sometime!`,
      `Deal, ${first1}! You smash the front line and I’ll keep you healed up!`
    ];
  }
  if (h1.role === 'Tactician' && h2.role === 'Warlord') {
    return [
      `Here, ${first2}—drink up before you charge into battle again!`,
      `Haha thanks ${first1}! With you backing me up, nobody can stop us!`
    ];
  }
  if (pairRoles.includes('Guardian')) {
    return h1.role === 'Guardian'
      ? [
          `Here, ${first2}—have a cup of sweet tea after that awesome fight!`,
          `Thanks for always shielding the team, ${first1}! Let’s pull off a Team Combo next battle!`
        ]
      : [
          `Thanks for always shielding the team, ${first2}! This sweet tea is for you!`,
          `Anytime, ${first1}! Let’s pull off a Team Combo next battle!`
        ];
  }
  if (pairRoles.includes('Duelist')) {
    return [
      `Whew! Sitting still for tea is harder than dodging arrows, right ${first2}?`,
      `Haha totally, ${first1}! One more sip and we’ll be twice as fast in battle!`
    ];
  }
  return [
    `This tea smells amazing, ${first2}! Our team is going to be unstoppable!`,
    `Cheers, ${first1}! Next time we’re in battle, I’ve got your back with a Team Combo!`
  ];
};

// Distinct visual color & accessory styles for all 32 heroes + bosses so NO two squadmates look like clones!
const HERO_VISUAL_OVERRIDES = {
  // Famous 16
  ENTJ: { armor: '#b91c1c', accent: '#facc15', trim: '#450a0a', crest: 'demon_horns', tileBg: 'bg-red-700 border-yellow-400' },
  ENFP: { armor: '#d97706', accent: '#fef08a', trim: '#78350f', crest: 'sun_fan', tileBg: 'bg-amber-600 border-yellow-300' },
  ENTP: { armor: '#1d4ed8', accent: '#facc15', trim: '#0f172a', crest: 'crescent', eyepatch: true, tileBg: 'bg-blue-700 border-yellow-300' },
  ENFJ: { armor: '#dc2626', accent: '#fde047', trim: '#7f1d1d', crest: 'antlers', tileBg: 'bg-rose-700 border-amber-300' },
  ISFP: { armor: '#92400e', accent: '#38bdf8', trim: '#451a03', crest: 'headband', tileBg: 'bg-orange-700 border-sky-300' },
  INFJ: { armor: '#e2e8f0', accent: '#38bdf8', trim: '#334155', crest: 'white_hood', tileBg: 'bg-sky-700 border-white' },
  ESFP: { armor: '#ec4899', accent: '#fde047', trim: '#831843', crest: 'plume', tileBg: 'bg-pink-600 border-yellow-300' },
  ISTP: { armor: '#1e293b', accent: '#38bdf8', trim: '#020617', crest: 'ninja', tileBg: 'bg-slate-700 border-cyan-400' },
  INTJ: { armor: '#1e3a8a', accent: '#fbbf24', trim: '#0f172a', crest: 'golden_horns', tileBg: 'bg-indigo-800 border-amber-300' },
  ESTJ: { armor: '#0369a1', accent: '#e2e8f0', trim: '#0c4a6e', crest: 'plume', tileBg: 'bg-sky-800 border-slate-200' },
  ESTP: { armor: '#991b1b', accent: '#f8fafc', trim: '#450a0a', crest: 'white_mane', tileBg: 'bg-red-800 border-white' },
  ISTJ: { armor: '#4338ca', accent: '#60a5fa', trim: '#1e1b4b', crest: 'scholar', tileBg: 'bg-indigo-700 border-sky-300' },
  INTP: { armor: '#0d9488', accent: '#fde047', trim: '#134e4a', crest: 'bamboo', tileBg: 'bg-teal-700 border-yellow-300' },
  ISFJ: { armor: '#2563eb', accent: '#34d399', trim: '#1e3a8a', crest: 'scholar', tileBg: 'bg-blue-600 border-emerald-300' },
  ESFJ: { armor: '#db2777', accent: '#fbcfe8', trim: '#831843', crest: 'blossom', tileBg: 'bg-pink-700 border-pink-200' },
  INFP: { armor: '#15803d', accent: '#bbf7d0', trim: '#14532d', crest: 'tea_hat', tileBg: 'bg-emerald-700 border-green-200' },

  // Lesser-known 16 (all distinct colors!)
  ENTJ_2: { armor: '#eab308', accent: '#fef08a', trim: '#713f12', crest: 'crescent', tileBg: 'bg-yellow-600 border-white' },
  ENFP_2: { armor: '#059669', accent: '#facc15', trim: '#064e3b', crest: 'sun_fan', tileBg: 'bg-emerald-600 border-yellow-300' },
  ENTP_2: { armor: '#9333ea', accent: '#fb923c', trim: '#3b0764', crest: 'demon_horns', tileBg: 'bg-purple-700 border-orange-300' },
  ENFJ_2: { armor: '#e11d48', accent: '#fecdd3', trim: '#881337', crest: 'antlers', tileBg: 'bg-rose-600 border-pink-200' },
  ISFP_2: { armor: '#6d28d9', accent: '#f472b6', trim: '#2e1065', crest: 'ninja', tileBg: 'bg-violet-700 border-pink-300' },
  INFJ_2: { armor: '#6366f1', accent: '#f8fafc', trim: '#312e81', crest: 'white_hood', tileBg: 'bg-indigo-600 border-white' },
  ESFP_2: { armor: '#ea580c', accent: '#fde047', trim: '#7c2d12', crest: 'plume', tileBg: 'bg-orange-600 border-yellow-300' },
  ISTP_2: { armor: '#0f172a', accent: '#f59e0b', trim: '#020617', crest: 'antlers', tileBg: 'bg-zinc-800 border-amber-400' },
  INTJ_2: { armor: '#166534', accent: '#fbbf24', trim: '#052e16', crest: 'scholar', tileBg: 'bg-green-800 border-amber-300' },
  ESTJ_2: { armor: '#7e22ce', accent: '#e9d5ff', trim: '#3b0764', crest: 'golden_horns', tileBg: 'bg-purple-800 border-purple-200' },
  ESTP_2: { armor: '#be123c', accent: '#fca5a5', trim: '#4c0519', crest: 'demon_horns', tileBg: 'bg-red-700 border-rose-300' },
  ISTJ_2: { armor: '#0284c7', accent: '#bae6fd', trim: '#0c4a6e', crest: 'headband', tileBg: 'bg-sky-600 border-sky-200' },
  INTP_2: { armor: '#334155', accent: '#38bdf8', trim: '#0f172a', crest: 'tea_hat', tileBg: 'bg-slate-600 border-sky-300' },
  ISFJ_2: { armor: '#f43f5e', accent: '#fbcfe8', trim: '#881337', crest: 'blossom', tileBg: 'bg-rose-500 border-pink-100' },
  ESFJ_2: { armor: '#0891b2', accent: '#a5f3fc', trim: '#164e63', crest: 'golden_horns', tileBg: 'bg-cyan-700 border-cyan-200' },
  INFP_2: { armor: '#a855f7', accent: '#fef08a', trim: '#581c87', crest: 'blossom', tileBg: 'bg-fuchsia-700 border-yellow-200' }
};

export const getHeroVisual = (heroKey, role = 'Warlord') => {
  if (heroKey && HERO_VISUAL_OVERRIDES[heroKey]) {
    return HERO_VISUAL_OVERRIDES[heroKey];
  }
  const fallback = {
    Warlord: { armor: '#dc2626', accent: '#facc15', trim: '#991b1b', crest: 'demon_horns', tileBg: 'bg-red-700 border-amber-400' },
    Duelist: { armor: '#ea580c', accent: '#38bdf8', trim: '#9a3412', crest: 'headband', tileBg: 'bg-orange-600 border-sky-300' },
    Guardian: { armor: '#2563eb', accent: '#cbd5e1', trim: '#1e3a8a', crest: 'golden_horns', tileBg: 'bg-blue-700 border-slate-200' },
    Tactician: { armor: '#7c3aed', accent: '#34d399', trim: '#4c1d95', crest: 'scholar', tileBg: 'bg-purple-700 border-emerald-300' }
  };
  return fallback[role] || fallback.Warlord;
};
