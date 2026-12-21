// Kid-friendly fantasy labels, personality badges, 5-question adventure quiz,
// cozy town speech bubbles, and 2-person Tea House banter!

import { getPureMBTI } from './gameData.js';

export const ELEMENT_META = {
  Momentum: {
    name: 'Swift Wind',
    short: 'Wind',
    icon: '💨',
    effect: 'Boosts Speed & Strike',
    scholarLabel: 'Momentum',
    color: 'text-cyan-300'
  },
  Growth: {
    name: 'Dragon Fire',
    short: 'Fire',
    icon: '🔥',
    effect: 'Boosts Attack & Magic',
    scholarLabel: 'Growth',
    color: 'text-orange-300'
  },
  Quality: {
    name: 'Iron Mountain',
    short: 'Mountain',
    icon: '🏔️',
    effect: 'Boosts Armor & Health',
    scholarLabel: 'Quality',
    color: 'text-slate-200'
  },
  Value: {
    name: 'Earth Core',
    short: 'Earth',
    icon: '🪨',
    effect: 'Boosts Health & Shield',
    scholarLabel: 'Value',
    color: 'text-amber-300'
  },
  LowVol: {
    name: 'Calm Water',
    short: 'Water',
    icon: '💧',
    effect: 'Boosts Steady Defense',
    scholarLabel: 'Low Volatility',
    color: 'text-blue-300'
  },
  Size: {
    name: 'Flash Bolt',
    short: 'Lightning',
    icon: '⚡',
    effect: 'Boosts Speed & Power',
    scholarLabel: 'Size (Small)',
    color: 'text-yellow-300'
  },
  Yield: {
    name: 'Sun Harvest',
    short: 'Sun',
    icon: '☀️',
    effect: 'Boosts Magic & Health',
    scholarLabel: 'Yield',
    color: 'text-emerald-300'
  },
  Liquidity: {
    name: 'River Flow',
    short: 'River',
    icon: '🌊',
    effect: 'Boosts Speed & Magic',
    scholarLabel: 'Liquidity',
    color: 'text-teal-300'
  }
};

export const getElementInfo = (factorKey) =>
  ELEMENT_META[factorKey] || {
    name: factorKey,
    short: factorKey,
    icon: '✨',
    effect: 'Elemental boost',
    scholarLabel: factorKey,
    color: 'text-purple-300'
  };

export const PERSONALITY_BADGES = {
  ENTJ: { label: 'Fierce Commander', icon: '👑' },
  ENFP: { label: 'Cheerful Dreamer', icon: '🌟' },
  ENTP: { label: 'Bold Trickster', icon: '🐉' },
  ENFJ: { label: 'Brave Inspirer', icon: '🔥' },
  ISFP: { label: 'Free-Spirit Blade', icon: '⚔️' },
  INFJ: { label: 'Noble Mystic', icon: '🌙' },
  ESFP: { label: 'Festival Star', icon: '🎉' },
  ISTP: { label: 'Cool Shadow', icon: '🥷' },
  INTJ: { label: 'Master Planner', icon: '🧠' },
  ESTJ: { label: 'Iron Captain', icon: '🛡️' },
  ESTP: { label: 'Fearless Charger', icon: '⚡' },
  ISTJ: { label: 'Strict Scholar', icon: '📜' },
  INTP: { label: 'Clever Inventor', icon: '🔮' },
  ISFJ: { label: 'Caring Helper', icon: '💚' },
  ESFJ: { label: 'Warm Host', icon: '🍵' },
  INFP: { label: 'Gentle Poet', icon: '🌸' }
};

export const getPersonalityBadge = (heroKey) => {
  const pure = getPureMBTI(heroKey);
  return PERSONALITY_BADGES[pure] || { label: 'Samurai Hero', icon: '⚔️' };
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
  TRUMP: 'Boss', DROID: 'Droid'
};

export const getShortHeroName = (heroKey, fallbackName = '') => {
  if (heroKey && SHORT_NAME_OVERRIDES[heroKey]) return SHORT_NAME_OVERRIDES[heroKey];
  if (!fallbackName) return heroKey || 'Hero';
  const parts = fallbackName.trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0];
};

// Unique 2-letter initials for the 5x5 Team Puzzle grid (e.g. MT = Maeda Toshiie, MK = Maeda Keiji)
export const getHeroInitials = (heroKey, fallbackName = '') => {
  if (!fallbackName) return (heroKey || 'HR').slice(0, 2).toUpperCase();
  const parts = fallbackName.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
};

export const getKidRoleLabel = (role) => ({
  Warlord: '⚔️ Warlord',
  Duelist: '⚡ Duelist',
  Guardian: '🛡️ Guardian',
  Tactician: '✨ Magic'
}[role] || role);

export const ROLE_EXPLAINER = {
  Warlord: {
    icon: '⚔️',
    short: 'Heavy Hitter',
    tip: 'Super high Attack! Crushes tough foes with big strikes.'
  },
  Duelist: {
    icon: '⚡',
    short: 'Speed Ninja',
    tip: 'Super fast! Acts first, lands crits, and dodges danger.'
  },
  Guardian: {
    icon: '🛡️',
    short: 'Shield Wall',
    tip: 'Huge HP & Defense! Shields teammates standing next to them.'
  },
  Tactician: {
    icon: '✨',
    short: 'Magic & Healer',
    tip: 'Lower basic Attack, but casts awesome healing, stuns & team spells!'
  }
};

export const KID_REGIME_DESC = {
  spring_awakening: 'Warm spring winds power up 🔥 Dragon Fire & 💨 Swift Wind heroes!',
  iron_discipline: 'Clear mountain skies power up 🏔️ Iron Mountain & 💧 Calm Water shields!',
  golden_harvest: 'Sunny golden fields power up 🪨 Earth Core & ☀️ Sun Harvest heroes!',
  warring_winds: 'Crackling thunderclouds power up ⚡ Flash Bolt & 💨 Swift Wind speedsters!',
  age_of_culture: 'Peaceful lantern nights power up ☀️ Sun Harvest & 🌊 River Flow magic!',
  imperial_equilibrium: 'Harmony across Japan boosts 🏔️ Mountain, 🪨 Earth & 🌊 River heroes!'
};

export const KID_REGION_DESC = {
  Kansai: '🏯 Palace Gardens — Powers up 🏔️ Mountain & ☀️ Sun heroes',
  Kinki: '⛰️ Mystic Shrines — Powers up 🪨 Earth & 💧 Water heroes',
  Hokuriku: '❄️ Snowy Peaks — Powers up 💧 Water & 🏔️ Mountain heroes',
  Chubu: '🌋 Crossroads of War — Powers up 💨 Wind & 🔥 Fire heroes',
  Kanto: '⚡ Eastern Plains — Powers up ⚡ Lightning & 🌊 River heroes'
};

// Snappy 5-Question Adventure Quiz ("Which Samurai Hero Are You?")
export const KID_QUIZ_QUESTIONS = [
  {
    id: 'KQ1',
    title: 'Before a Big Battle',
    prompt: 'A rival clan challenges your castle at sunrise! What do you do first?',
    options: [
      { emoji: '📣', label: 'Rally everyone with a loud, heroic speech!', effects: { EI: 2, TF: -1, Growth: 2, Momentum: 1 } },
      { emoji: '🗺️', label: 'Quietly draw a clever secret battle plan.', effects: { EI: -2, SN: -1, Quality: 2, LowVol: 1 } },
      { emoji: '⚔️', label: 'Charge right out the gate — action beats waiting!', effects: { EI: 1, JP: -2, Size: 2, Momentum: 2 } },
      { emoji: '🍵', label: 'Invite their captain over for tea to talk it out.', effects: { EI: -1, TF: -2, Yield: 2, Liquidity: 1 } }
    ]
  },
  {
    id: 'KQ2',
    title: 'Mystery in the Bamboo Forest',
    prompt: 'You discover a glowing ancient shrine hidden in the bamboo woods. What catches your eye?',
    options: [
      { emoji: '🔮', label: 'Imagine the wild magic legends behind it!', effects: { SN: -2, Growth: 2, Liquidity: 1 } },
      { emoji: '🔍', label: 'Check the carvings carefully for clues and traps.', effects: { SN: 2, Quality: 2, Value: 1 } },
      { emoji: '🛡️', label: 'Test how sturdy the stone walls are for defense.', effects: { SN: 2, JP: 1, LowVol: 2, Value: 1 } },
      { emoji: '⚡', label: 'Touch the glowing orb right away to see what happens!', effects: { SN: -1, JP: -2, Size: 2, Momentum: 1 } }
    ]
  },
  {
    id: 'KQ3',
    title: 'Helping a Teammate',
    prompt: 'Your best friend is nervous before their very first duel. How do you cheer them up?',
    options: [
      { emoji: '💚', label: 'Give them a big hug and say you believe in them!', effects: { TF: -2, Yield: 2, Liquidity: 2 } },
      { emoji: '🎯', label: 'Show them the exact enemy weak spot so they win.', effects: { TF: 2, Quality: 2, Momentum: 1 } },
      { emoji: '😄', label: 'Crack a goofy joke and race them to the arena!', effects: { EI: 2, TF: -1, JP: -1, Size: 2 } },
      { emoji: '🛡️', label: 'Promise to stand right beside them and block hits.', effects: { TF: 1, JP: 2, LowVol: 2, Value: 2 } }
    ]
  },
  {
    id: 'KQ4',
    title: 'Your Dream Castle Town',
    prompt: 'You have a free afternoon in your Castle Town! How do you spend it?',
    options: [
      { emoji: '🌸', label: 'Plant cherry blossoms and decorate cozy hero houses!', effects: { TF: -2, JP: 1, Yield: 2, Value: 1 } },
      { emoji: '📋', label: 'Organize the rice farms and upgrade every market!', effects: { SN: 1, TF: 2, JP: 2, Quality: 2 } },
      { emoji: '🥷', label: 'Explore rooftops and invent wild new ninja gadgets!', effects: { EI: -1, SN: -2, JP: -2, Size: 2 } },
      { emoji: '🎉', label: 'Throw a huge festival for visitors from every land!', effects: { EI: 2, JP: -1, Liquidity: 2, Growth: 1 } }
    ]
  },
  {
    id: 'KQ5',
    title: 'Pick Your Signature Move!',
    prompt: 'It is the final clash! Which ultimate move feels most like YOU?',
    options: [
      { emoji: '🐉', label: 'Dragon Roar — a fiery superpower blast!', effects: { EI: 1, SN: -1, TF: 1, Growth: 2, Momentum: 2 } },
      { emoji: '🛡️', label: 'Unbreakable Fortress — protect the whole squad!', effects: { SN: 1, JP: 2, LowVol: 2, Quality: 2 } },
      { emoji: '⚡', label: 'Twin Lightning Slash — strike twice in a blink!', effects: { EI: -1, JP: -2, Size: 2, Momentum: 2 } },
      { emoji: '✨', label: 'Golden Blossom Heal — restore friends & turn the tide!', effects: { TF: -2, SN: -1, Yield: 2, Liquidity: 2 } }
    ]
  }
];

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

export const getHeroTownBubble = (hero, seed = 0) => {
  const list = TOWN_GREETINGS_BY_ROLE[hero?.role] || TOWN_GREETINGS_BY_ROLE.Warlord;
  const idx = Math.abs((hero?.name?.length || 0) + seed) % list.length;
  return list[idx];
};

// Fresh visitor chat lines (different from their card bio quote!)
export const getVisitorChatReply = (visitor) => {
  const replies = [
    `Whoa, ${visitor?.name || 'your guest'} loves the cozy vibes in your village! "I'm telling everyone how nice it is here!"`,
    `${visitor?.name || 'Your guest'} waves happily! "Those blossoms and rice fields make this the best castle in Japan!"`,
    `${visitor?.name || 'Your guest'} laughs over a snack! "If you ever need a friend on the road, count on me!"`
  ];
  return replies[(visitor?.name?.length || 0) % replies.length];
};

// Real 2-person Tea House banter tailored to the pair!
export const getTeaBanter = (h1, h2) => {
  if (!h1 || !h2) {
    return [
      'Mmm, this tea is super warm and tasty!',
      'Let’s team up and win the next battle together!'
    ];
  }
  const names = [h1.name, h2.name].sort().join('|');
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
    // Match order of h1, h2
    const isAlphabetical = h1.name <= h2.name;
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
  ENTJ: { armor: '#b91c1c', accent: '#facc15', trim: '#450a0a', crest: 'demon_horns', tileBg: 'bg-red-700 border-yellow-400' }, // Oda Nobunaga
  ENFP: { armor: '#d97706', accent: '#fef08a', trim: '#78350f', crest: 'sun_fan', tileBg: 'bg-amber-600 border-yellow-300' }, // Toyotomi Hideyoshi
  ENTP: { armor: '#1d4ed8', accent: '#facc15', trim: '#0f172a', crest: 'crescent', eyepatch: true, tileBg: 'bg-blue-700 border-yellow-300' }, // Date Masamune!
  ENFJ: { armor: '#dc2626', accent: '#fde047', trim: '#7f1d1d', crest: 'antlers', tileBg: 'bg-rose-700 border-amber-300' }, // Sanada Yukimura!
  ISFP: { armor: '#92400e', accent: '#38bdf8', trim: '#451a03', crest: 'headband', tileBg: 'bg-orange-700 border-sky-300' }, // Miyamoto Musashi
  INFJ: { armor: '#e2e8f0', accent: '#38bdf8', trim: '#334155', crest: 'white_hood', tileBg: 'bg-sky-700 border-white' }, // Uesugi Kenshin
  ESFP: { armor: '#ec4899', accent: '#fde047', trim: '#831843', crest: 'plume', tileBg: 'bg-pink-600 border-yellow-300' }, // Maeda Keiji
  ISTP: { armor: '#1e293b', accent: '#38bdf8', trim: '#020617', crest: 'ninja', tileBg: 'bg-slate-700 border-cyan-400' }, // Hattori Hanzo
  INTJ: { armor: '#1e3a8a', accent: '#fbbf24', trim: '#0f172a', crest: 'golden_horns', tileBg: 'bg-indigo-800 border-amber-300' }, // Tokugawa Ieyasu
  ESTJ: { armor: '#0369a1', accent: '#e2e8f0', trim: '#0c4a6e', crest: 'plume', tileBg: 'bg-sky-800 border-slate-200' }, // Minamoto Yoritomo
  ESTP: { armor: '#991b1b', accent: '#f8fafc', trim: '#450a0a', crest: 'white_mane', tileBg: 'bg-red-800 border-white' }, // Takeda Shingen
  ISTJ: { armor: '#4338ca', accent: '#60a5fa', trim: '#1e1b4b', crest: 'scholar', tileBg: 'bg-indigo-700 border-sky-300' }, // Akechi Mitsuhide
  INTP: { armor: '#0d9488', accent: '#fde047', trim: '#134e4a', crest: 'bamboo', tileBg: 'bg-teal-700 border-yellow-300' }, // Takenaka Hanbei (Teal!)
  ISFJ: { armor: '#2563eb', accent: '#34d399', trim: '#1e3a8a', crest: 'scholar', tileBg: 'bg-blue-600 border-emerald-300' }, // Ishida Mitsunari
  ESFJ: { armor: '#db2777', accent: '#fbcfe8', trim: '#831843', crest: 'blossom', tileBg: 'bg-pink-700 border-pink-200' }, // Nene
  INFP: { armor: '#15803d', accent: '#bbf7d0', trim: '#14532d', crest: 'tea_hat', tileBg: 'bg-emerald-700 border-green-200' }, // Sen no Rikyu

  // Lesser-known 16 (all distinct colors!)
  ENTJ_2: { armor: '#eab308', accent: '#fef08a', trim: '#713f12', crest: 'crescent', tileBg: 'bg-yellow-600 border-white' }, // Tachibana Muneshige
  ENFP_2: { armor: '#059669', accent: '#facc15', trim: '#064e3b', crest: 'sun_fan', tileBg: 'bg-emerald-600 border-yellow-300' }, // Chosokabe Motochika
  ENTP_2: { armor: '#9333ea', accent: '#fb923c', trim: '#3b0764', crest: 'demon_horns', tileBg: 'bg-purple-700 border-orange-300' }, // Matsunaga Hisahide
  ENFJ_2: { armor: '#e11d48', accent: '#fecdd3', trim: '#881337', crest: 'antlers', tileBg: 'bg-rose-600 border-pink-200' }, // Ii Naotora
  ISFP_2: { armor: '#6d28d9', accent: '#f472b6', trim: '#2e1065', crest: 'ninja', tileBg: 'bg-violet-700 border-pink-300' }, // Mochizuki Chiyome
  INFJ_2: { armor: '#6366f1', accent: '#f8fafc', trim: '#312e81', crest: 'white_hood', tileBg: 'bg-indigo-600 border-white' }, // Otani Yoshitsugu (Indigo + White hood!)
  ESFP_2: { armor: '#ea580c', accent: '#fde047', trim: '#7c2d12', crest: 'plume', tileBg: 'bg-orange-600 border-yellow-300' }, // Maeda Toshiie
  ISTP_2: { armor: '#0f172a', accent: '#f59e0b', trim: '#020617', crest: 'antlers', tileBg: 'bg-zinc-800 border-amber-400' }, // Honda Tadakatsu
  INTJ_2: { armor: '#166534', accent: '#fbbf24', trim: '#052e16', crest: 'scholar', tileBg: 'bg-green-800 border-amber-300' }, // Mori Motonari
  ESTJ_2: { armor: '#7e22ce', accent: '#e9d5ff', trim: '#3b0764', crest: 'golden_horns', tileBg: 'bg-purple-800 border-purple-200' }, // Hojo Ujiyasu
  ESTP_2: { armor: '#be123c', accent: '#fca5a5', trim: '#4c0519', crest: 'demon_horns', tileBg: 'bg-red-700 border-rose-300' }, // Shimazu Yoshihiro
  ISTJ_2: { armor: '#0284c7', accent: '#bae6fd', trim: '#0c4a6e', crest: 'headband', tileBg: 'bg-sky-600 border-sky-200' }, // Yagyu Munenori
  INTP_2: { armor: '#334155', accent: '#38bdf8', trim: '#0f172a', crest: 'tea_hat', tileBg: 'bg-slate-600 border-sky-300' }, // Kuroda Kanbei
  ISFJ_2: { armor: '#f43f5e', accent: '#fbcfe8', trim: '#881337', crest: 'blossom', tileBg: 'bg-rose-500 border-pink-100' }, // Oichi
  ESFJ_2: { armor: '#0891b2', accent: '#a5f3fc', trim: '#164e63', crest: 'golden_horns', tileBg: 'bg-cyan-700 border-cyan-200' }, // Katakura Kojuro
  INFP_2: { armor: '#a855f7', accent: '#fef08a', trim: '#581c87', crest: 'blossom', tileBg: 'bg-fuchsia-700 border-yellow-200' } // Hosokawa Gracia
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
