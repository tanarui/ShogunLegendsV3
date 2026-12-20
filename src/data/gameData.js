// Game data constants

export const SHAPES = {
  S_CROSS: [[0,0], [0,1], [0,-1], [1,0], [-1,0]],
  S_LINE: [[0,0], [0,1], [0,2], [0,-1], [0,-2]],
  S_L: [[0,0], [0,1], [0,2], [1,0], [2,0]],
  A_SQUARE: [[0,0], [0,1], [1,0], [1,1]],
  A_T: [[0,0], [-1,0], [1,0], [0,1]],
  A_Z: [[0,0], [1,0], [0,1], [-1,1]],
  B_CORNER: [[0,0], [1,0], [0,1]],
  B_LINE: [[0,0], [0,1], [0,-1]]
};

export const CHARACTERS = {
  // === FAMOUS SENGOKU LEGENDS (16) ===
  // WARLORDS
  ENTJ: { name: "Oda Nobunaga", title: "Demon King", role: "Warlord", rank: 'S', tierTag: 'legend', clan: 'Oda', mbtiType: 'ENTJ', shape: 'S_CROSS', hp: 82, mp: 40, atk: 66, def: 12, spd: 11, skillName: "Tenka Fubu", skillCost: 20, desc: "Deal 1.8x DMG to target.", type: "single", heroId: '0', quote: "Ambition shapes the realm — and the tea bowl alike." },
  ENFP: { name: "Toyotomi Hideyoshi", title: "Great Unifier", role: "Warlord", rank: 'S', tierTag: 'legend', clan: 'Toyotomi', mbtiType: 'ENFP', shape: 'S_LINE', hp: 80, mp: 50, atk: 56, def: 12, spd: 11, skillName: "Sunomata", skillCost: 25, desc: "Party Atk +7.", type: "aoe", heroId: '1', quote: "A golden tea room wins more castles than spears!" },
  ENTP: { name: "Date Masamune", title: "One-Eyed Dragon", role: "Warlord", rank: 'A', tierTag: 'legend', clan: 'Date', mbtiType: 'ENTP', shape: 'A_Z', hp: 78, mp: 40, atk: 62, def: 12, spd: 10, skillName: "Dragon Roar", skillCost: 25, desc: "1.45x DMG + Lower Enemy Def.", type: "single", heroId: '2', quote: "Born twenty years too late? Then we ride twice as fast!" },
  ENFJ: { name: "Sanada Yukimura", title: "Crimson Demon", role: "Warlord", rank: 'A', tierTag: 'legend', clan: 'Takeda', mbtiType: 'ENFJ', shape: 'A_T', hp: 84, mp: 40, atk: 58, def: 13, spd: 11, skillName: "Death Charge", skillCost: 25, desc: "Dmg scales with missing HP.", type: "single", heroId: '3', quote: "Six coins for the crossing, and courage for the living!" },

  // DUELISTS
  ISFP: { name: "Miyamoto Musashi", title: "Sword Saint", role: "Duelist", rank: 'S', tierTag: 'legend', clan: 'Independent', mbtiType: 'ISFP', shape: 'S_CROSS', hp: 95, mp: 20, atk: 55, def: 9, spd: 19, skillName: "Two Heavens", skillCost: 20, desc: "Attack twice (80% DMG each).", type: "single", heroId: '4', quote: "Carve wood, paint ink, hold the blade — all are one Way." },
  INFJ: { name: "Uesugi Kenshin", title: "War God", role: "Duelist", rank: 'A', tierTag: 'legend', clan: 'Uesugi', mbtiType: 'INFJ', shape: 'A_T', hp: 105, mp: 60, atk: 24, def: 14, spd: 15, skillName: "Bishamonten", skillCost: 20, desc: "2.0x Holy DMG (Ignores DEF).", type: "single", heroId: '5', quote: "Even to a rival, I send salt before steel." },
  ESFP: { name: "Maeda Keiji", title: "Kabukimono", role: "Duelist", rank: 'B', tierTag: 'legend', clan: 'Maeda', mbtiType: 'ESFP', shape: 'B_CORNER', hp: 95, mp: 30, atk: 24, def: 8, spd: 18, skillName: "Matsuri Beat", skillCost: 25, desc: "Party Spd +5.", type: "aoe", heroId: '6', quote: "Why brood over maps when the cherry blossoms are out?" },
  ISTP: { name: "Hattori Hanzo", title: "Shadow", role: "Duelist", rank: 'B', tierTag: 'legend', clan: 'Tokugawa', mbtiType: 'ISTP', shape: 'B_LINE', hp: 85, mp: 40, atk: 24, def: 10, spd: 20, skillName: "Assassinate", skillCost: 20, desc: "Guaranteed Crit, Ignores 50% Def.", type: "single", heroId: '7', quote: "The sharpest blade leaves no echo." },

  // GUARDIANS
  INTJ: { name: "Tokugawa Ieyasu", title: "The Patient", role: "Guardian", rank: 'S', tierTag: 'legend', clan: 'Tokugawa', mbtiType: 'INTJ', shape: 'S_L', hp: 130, mp: 30, atk: 14, def: 22, spd: 10, skillName: "Great Peace", skillCost: 15, desc: "Self Def +15 & Guard.", type: "single", heroId: '8', quote: "Wait for the cuckoo to sing, and compound your patience." },
  ESTJ: { name: "Minamoto Yoritomo", title: "First Shogun", role: "Guardian", rank: 'A', tierTag: 'legend', clan: 'Kamakura', mbtiType: 'ESTJ', shape: 'A_SQUARE', hp: 120, mp: 25, atk: 16, def: 18, spd: 11, skillName: "Kamakura Law", skillCost: 15, desc: "Heal Self 40+ HP & Def +6.", type: "single", heroId: '9', quote: "Order in the castle yields strength in the field." },
  ESTP: { name: "Takeda Shingen", title: "Tiger of Kai", role: "Guardian", rank: 'A', tierTag: 'legend', clan: 'Takeda', mbtiType: 'ESTP', shape: 'A_SQUARE', hp: 125, mp: 30, atk: 17, def: 16, spd: 12, skillName: "Furinkazan", skillCost: 20, desc: "Party Def +5.", type: "aoe", heroId: 'a', quote: "The people are the castle, the people are the walls." },

  // TACTICIANS
  ISTJ: { name: "Akechi Mitsuhide", title: "The Scholar", role: "Tactician", rank: 'S', tierTag: 'legend', clan: 'Oda', mbtiType: 'ISTJ', shape: 'S_CROSS', hp: 90, mp: 70, atk: 14, def: 10, spd: 13, skillName: "Honno-ji Fire", skillCost: 35, desc: "Fire DMG to ALL enemies.", type: "aoe", heroId: 'b', quote: "Poetry and precision alike demand discipline." },
  INTP: { name: "Takenaka Hanbei", title: "Genius Strategist", role: "Tactician", rank: 'B', tierTag: 'legend', clan: 'Toyotomi', mbtiType: 'INTP', shape: 'B_LINE', hp: 80, mp: 80, atk: 12, def: 10, spd: 14, skillName: "Eight Gates", skillCost: 25, desc: "DMG + Stun target 1 turn.", type: "single", heroId: 'c', quote: "Victory is decided three seasons before the march." },
  ISFJ: { name: "Ishida Mitsunari", title: "Loyal Admin", role: "Tactician", rank: 'B', tierTag: 'legend', clan: 'Toyotomi', mbtiType: 'ISFJ', shape: 'B_CORNER', hp: 95, mp: 60, atk: 12, def: 14, spd: 13, skillName: "Supply Lines", skillCost: 30, desc: "Heal Party 30+ HP.", type: "aoe", heroId: 'd', quote: "Three cups of tea, each warmer than the last." },
  ESFJ: { name: "Nene", title: "Kodai-in", role: "Tactician", rank: 'B', tierTag: 'legend', clan: 'Toyotomi', mbtiType: 'ESFJ', shape: 'B_CORNER', hp: 90, mp: 70, atk: 10, def: 12, spd: 14, skillName: "Mother's Love", skillCost: 25, desc: "Heal Single Ally 60+ HP.", type: "single", heroId: 'e', quote: "A warm hearth keeps even fierce generals smiling." },
  INFP: { name: "Sen no Rikyu", title: "Tea Master", role: "Tactician", rank: 'B', tierTag: 'legend', clan: 'Independent', mbtiType: 'INFP', shape: 'B_LINE', hp: 85, mp: 90, atk: 8, def: 12, spd: 12, skillName: "Wabi-Sabi", skillCost: 35, desc: "Heal Party HP & +15 MP.", type: "aoe", heroId: 'f', quote: "Ichigo ichie — treasure every single gathering." },

  // === LESSER-KNOWN SENGOKU DAIMYOS, STRATEGISTS & WARRIORS (16) ===
  ENTJ_2: { name: "Tachibana Muneshige", title: "Peerless of the West", role: "Warlord", rank: 'A', tierTag: 'daimyo', clan: 'Tachibana', mbtiType: 'ENTJ', shape: 'A_T', hp: 82, mp: 40, atk: 58, def: 13, spd: 12, skillName: "Thunder Cut", skillCost: 22, desc: "1.75x Strike + Self SPD +3.", type: "single", heroId: 'g', quote: "Honor shines brightest when the odds are darkest." },
  ENFP_2: { name: "Chosokabe Motochika", title: "Hero of Tosa", role: "Warlord", rank: 'A', tierTag: 'daimyo', clan: 'Chosokabe', mbtiType: 'ENFP', shape: 'A_Z', hp: 80, mp: 45, atk: 52, def: 12, spd: 11, skillName: "Shikoku Rally", skillCost: 24, desc: "Party ATK +5 & +10 MP.", type: "aoe", heroId: 'h', quote: "Farmers by morning, fierce retainers by noon!" },
  ENTP_2: { name: "Matsunaga Hisahide", title: "Master of Intrigue", role: "Tactician", rank: 'A', tierTag: 'daimyo', clan: 'Independent', mbtiType: 'ENTP', shape: 'A_Z', hp: 86, mp: 65, atk: 18, def: 10, spd: 13, skillName: "Teakettle Blast", skillCost: 30, desc: "Fire DMG to ALL + Lower DEF.", type: "aoe", heroId: 'i', quote: "My Hiragumo tea kettle is worth more than three provinces!" },
  ENFJ_2: { name: "Ii Naotora", title: "Lady of Ii Valley", role: "Guardian", rank: 'A', tierTag: 'daimyo', clan: 'Tokugawa', mbtiType: 'ENFJ', shape: 'A_SQUARE', hp: 115, mp: 45, atk: 18, def: 17, spd: 12, skillName: "Red Guard Vow", skillCost: 25, desc: "Heal Party 22+ HP & Party DEF +4.", type: "aoe", heroId: 'j', quote: "A wise lord protects the harvest before drawing the blade." },
  ISFP_2: { name: "Mochizuki Chiyome", title: "Kunoichi Matriarch", role: "Duelist", rank: 'B', tierTag: 'warrior', clan: 'Takeda', mbtiType: 'ISFP', shape: 'B_LINE', hp: 82, mp: 40, atk: 28, def: 10, spd: 19, skillName: "Phantom Veil", skillCost: 20, desc: "1.6x Ignores 50% DEF + Guard.", type: "single", heroId: 'k', quote: "Whispers from the tea house travel faster than cavalry." },
  INFJ_2: { name: "Otani Yoshitsugu", title: "Devoted General", role: "Tactician", rank: 'A', tierTag: 'daimyo', clan: 'Uesugi', mbtiType: 'INFJ', shape: 'A_T', hp: 96, mp: 65, atk: 20, def: 13, spd: 14, skillName: "Loyal Insight", skillCost: 24, desc: "1.9x Holy DMG + Heal Weakest Ally.", type: "single", heroId: 'l', quote: "Friendship tested in hardship never fades." },
  ESFP_2: { name: "Maeda Toshiie", title: "Spear Mataza", role: "Duelist", rank: 'A', tierTag: 'daimyo', clan: 'Uesugi', mbtiType: 'ESFP', shape: 'A_Z', hp: 98, mp: 35, atk: 44, def: 11, spd: 17, skillName: "Crimson Spear", skillCost: 20, desc: "Strike twice (75% ATK each).", type: "single", heroId: 'm', quote: "A bold spear and an honest abacus keep a clan thriving!" },
  ISTP_2: { name: "Honda Tadakatsu", title: "Unscratched Warrior", role: "Guardian", rank: 'S', tierTag: 'warrior', clan: 'Hojo', mbtiType: 'ISTP', shape: 'S_L', hp: 126, mp: 35, atk: 32, def: 21, spd: 13, skillName: "Tonbogiri", skillCost: 20, desc: "1.7x Strike + Self DEF +10.", type: "single", heroId: 'n', quote: "Fifty-seven battles, and not a scratch on my armor." },
  INTJ_2: { name: "Mori Motonari", title: "Three Arrows", role: "Tactician", rank: 'S', tierTag: 'daimyo', clan: 'Mori', mbtiType: 'INTJ', shape: 'S_LINE', hp: 100, mp: 70, atk: 18, def: 15, spd: 13, skillName: "Three Arrows", skillCost: 28, desc: "Party ATK +5 & DEF +5.", type: "aoe", heroId: 'o', quote: "One arrow snaps easily; three bound in Wa are unbreakable." },
  ESTJ_2: { name: "Hojo Ujiyasu", title: "Lion of Sagami", role: "Guardian", rank: 'A', tierTag: 'daimyo', clan: 'Hojo', mbtiType: 'ESTJ', shape: 'A_SQUARE', hp: 124, mp: 35, atk: 18, def: 19, spd: 11, skillName: "Odawara Wall", skillCost: 22, desc: "Party DEF +6 + Self Heal 30 HP.", type: "aoe", heroId: 'p', quote: "Fair taxes and sturdy walls win the century." },
  ESTP_2: { name: "Shimazu Yoshihiro", title: "Demon Shimazu", role: "Warlord", rank: 'A', tierTag: 'daimyo', clan: 'Takeda', mbtiType: 'ESTP', shape: 'A_T', hp: 72, mp: 35, atk: 60, def: 13, spd: 12, skillName: "Satsuma Charge", skillCost: 22, desc: "1.9x Breakthrough Strike.", type: "single", heroId: 'q', quote: "Forward through the center — never turn your back!" },
  ISTJ_2: { name: "Yagyu Munenori", title: "Shogun's Instructor", role: "Duelist", rank: 'B', tierTag: 'warrior', clan: 'Independent', mbtiType: 'ISTJ', shape: 'B_CORNER', hp: 92, mp: 45, atk: 30, def: 14, spd: 16, skillName: "Life-Giving Sword", skillCost: 22, desc: "1.5x Strike + Stun 1 turn.", type: "single", heroId: 'r', quote: "The true sword preserves peace rather than destroying it." },
  INTP_2: { name: "Kuroda Kanbei", title: "Black Strategist", role: "Tactician", rank: 'A', tierTag: 'daimyo', clan: 'Toyotomi', mbtiType: 'INTP', shape: 'A_T', hp: 86, mp: 75, atk: 16, def: 11, spd: 14, skillName: "Water Siege", skillCost: 30, desc: "Flood DMG to ALL enemies.", type: "aoe", heroId: 's', quote: "Redirect the river and the fortress yields without blood." },
  ISFJ_2: { name: "Oichi", title: "Flower of Odani", role: "Tactician", rank: 'B', tierTag: 'warrior', clan: 'Oda', mbtiType: 'ISFJ', shape: 'B_CORNER', hp: 92, mp: 70, atk: 10, def: 13, spd: 13, skillName: "Azai Blessing", skillCost: 28, desc: "Heal Party 35+ HP.", type: "aoe", heroId: 't', quote: "May gentle blossoms bloom across every province." },
  ESFJ_2: { name: "Katakura Kojuro", title: "Right Eye of Date", role: "Guardian", rank: 'B', tierTag: 'warrior', clan: 'Hojo', mbtiType: 'ESFJ', shape: 'B_CORNER', hp: 108, mp: 50, atk: 16, def: 16, spd: 12, skillName: "Shield of Sendai", skillCost: 22, desc: "Heal Ally 55+ HP & DEF +6.", type: "single", heroId: 'u', quote: "A steady retainer catches every storm before his lord feels rain." },
  INFP_2: { name: "Hosokawa Gracia", title: "Steadfast Spirit", role: "Tactician", rank: 'B', tierTag: 'warrior', clan: 'Independent', mbtiType: 'INFP', shape: 'B_LINE', hp: 88, mp: 85, atk: 10, def: 12, spd: 13, skillName: "Graceful Prayer", skillCost: 30, desc: "Heal Party HP & +18 MP.", type: "aoe", heroId: 'v', quote: "Grace and serenity outlast every tempest." },

  // HELL MODE CHARACTERS
  TRUMP: { name: "Donald Trump", title: "The Leader", role: "Warlord", rank: 'S', tierTag: 'boss', clan: 'Boss', mbtiType: 'ENTJ', shape: 'S_CROSS', hp: 200, mp: 100, atk: 100, def: 30, spd: 15, skillName: "Make America Great Again", skillCost: 40, desc: "40 DMG to ALL enemies, Heal Self 30 HP.", type: "aoe", heroId: 'Z' },
  DROID: { name: "Droid", title: "Protector", role: "Guardian", rank: 'A', tierTag: 'boss', clan: 'Boss', mbtiType: 'ISTJ', shape: 'A_SQUARE', hp: 100, mp: 30, atk: 40, def: 20, spd: 12, skillName: "Guard Protocol", skillCost: 0, desc: "Passive: Guards attacks on Trump.", type: "passive", heroId: 'Y' },
};

// All playable hero keys (excludes Hell Mode bosses)
export const PLAYABLE_HERO_KEYS = Object.keys(CHARACTERS).filter(k => k !== 'TRUMP' && k !== 'DROID');

// Extract pure 4-letter MBTI type for any hero key (e.g. 'ENTJ_2' -> 'ENTJ')
export const getPureMBTI = (heroKey) => {
  if (!heroKey) return '';
  return CHARACTERS[heroKey]?.mbtiType || heroKey.slice(0, 4);
};

// Thematic clan rosters so enemy armies feel distinct and never clone player heroes
export const CLAN_ROSTERS = {
  ai_takeda: ['ESTP', 'ENFJ', 'ESTP_2', 'ISFP_2', 'ENTJ_2', 'ISTJ_2', 'INFP_2'],
  ai_uesugi: ['INFJ', 'INFJ_2', 'ESFP_2', 'ENFP_2', 'INTP_2', 'ISFJ_2', 'ESFP'],
  ai_hojo: ['ESTJ_2', 'ISTP_2', 'ESFJ_2', 'INTJ_2', 'ENFJ_2', 'ENTP_2', 'ESTJ'],
  hostile: ['ENTJ_2', 'ENFP_2', 'ENTP_2', 'ENFJ_2', 'ISFP_2', 'INFJ_2', 'ESFP_2', 'ISTP_2', 'INTJ_2', 'ESTJ_2', 'ESTP_2', 'ISTJ_2', 'INTP_2', 'ISFJ_2', 'ESFJ_2', 'INFP_2']
};

// Hero ID to MBTI mapping (for decoding hashcodes)
export const HERO_ID_TO_MBTI = {};
Object.keys(CHARACTERS).forEach(mbti => {
  HERO_ID_TO_MBTI[CHARACTERS[mbti].heroId] = mbti;
});

export const MBTI_TYPES = [
  "ENTJ", "INTJ", "ENTP", "INTP", "ESTJ", "ISTJ", "ESFJ", "ISFJ",
  "ENFJ", "INFJ", "ENFP", "INFP", "ESTP", "ISTP", "ESFP", "ISFP"
];

export const GRID_SIZE = 5;


