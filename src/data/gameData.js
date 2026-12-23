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
  ISFP: { name: "Miyamoto Musashi", title: "Sword Saint", role: "Duelist", rank: 'S', tierTag: 'legend', clan: 'Independent', mbtiType: 'ISFP', shape: 'S_CROSS', hp: 88, mp: 20, atk: 56, def: 9, spd: 19, skillName: "Two Heavens", skillCost: 20, desc: "Attack twice (80% DMG each).", type: "single", heroId: '4', quote: "Carve wood, paint ink, hold the blade — all are one Way." },
  INFJ: { name: "Uesugi Kenshin", title: "War God", role: "Duelist", rank: 'A', tierTag: 'legend', clan: 'Uesugi', mbtiType: 'INFJ', shape: 'A_T', hp: 96, mp: 60, atk: 38, def: 13, spd: 15, skillName: "Bishamonten", skillCost: 20, desc: "2.0x Holy DMG (Ignores DEF).", type: "single", heroId: '5', quote: "Even to a rival, I send salt before steel." },
  ESFP: { name: "Maeda Keiji", title: "Kabukimono", role: "Duelist", rank: 'B', tierTag: 'legend', clan: 'Maeda', mbtiType: 'ESFP', shape: 'B_CORNER', hp: 88, mp: 30, atk: 40, def: 8, spd: 18, skillName: "Matsuri Beat", skillCost: 25, desc: "Party Spd +5.", type: "aoe", heroId: '6', quote: "Why brood over maps when the cherry blossoms are out?" },
  ISTP: { name: "Hattori Hanzo", title: "Shadow", role: "Duelist", rank: 'B', tierTag: 'legend', clan: 'Tokugawa', mbtiType: 'ISTP', shape: 'B_LINE', hp: 80, mp: 40, atk: 42, def: 9, spd: 20, skillName: "Assassinate", skillCost: 20, desc: "Guaranteed Crit, Ignores 50% Def.", type: "single", heroId: '7', quote: "The sharpest blade leaves no echo." },

  // GUARDIANS
  INTJ: { name: "Tokugawa Ieyasu", title: "The Patient", role: "Guardian", rank: 'S', tierTag: 'legend', clan: 'Tokugawa', mbtiType: 'INTJ', shape: 'S_L', hp: 112, mp: 30, atk: 28, def: 19, spd: 10, skillName: "Great Peace", skillCost: 15, desc: "Self Def +15 & Guard.", type: "single", heroId: '8', quote: "Wait for the cuckoo to sing, and compound your patience." },
  ESTJ: { name: "Minamoto Yoritomo", title: "First Shogun", role: "Guardian", rank: 'A', tierTag: 'legend', clan: 'Kamakura', mbtiType: 'ESTJ', shape: 'A_SQUARE', hp: 106, mp: 25, atk: 30, def: 16, spd: 11, skillName: "Kamakura Law", skillCost: 15, desc: "Heal Self 35+ HP & Def +6.", type: "single", heroId: '9', quote: "Order in the castle yields strength in the field." },
  ESTP: { name: "Takeda Shingen", title: "Tiger of Kai", role: "Guardian", rank: 'A', tierTag: 'legend', clan: 'Takeda', mbtiType: 'ESTP', shape: 'A_SQUARE', hp: 108, mp: 30, atk: 32, def: 15, spd: 12, skillName: "Furinkazan", skillCost: 20, desc: "Party Def +5.", type: "aoe", heroId: 'a', quote: "The people are the castle, the people are the walls." },

  // TACTICIANS
  ISTJ: { name: "Akechi Mitsuhide", title: "The Scholar", role: "Tactician", rank: 'S', tierTag: 'legend', clan: 'Oda', mbtiType: 'ISTJ', shape: 'S_CROSS', hp: 84, mp: 70, atk: 28, def: 10, spd: 13, skillName: "Honno-ji Fire", skillCost: 35, desc: "Fire DMG to ALL enemies.", type: "aoe", heroId: 'b', quote: "Poetry and precision alike demand discipline." },
  INTP: { name: "Takenaka Hanbei", title: "Genius Strategist", role: "Tactician", rank: 'B', tierTag: 'legend', clan: 'Toyotomi', mbtiType: 'INTP', shape: 'B_LINE', hp: 76, mp: 80, atk: 26, def: 9, spd: 14, skillName: "Eight Gates", skillCost: 25, desc: "DMG + Stun target 1 turn.", type: "single", heroId: 'c', quote: "Victory is decided three seasons before the march." },
  ISFJ: { name: "Ishida Mitsunari", title: "Loyal Admin", role: "Tactician", rank: 'B', tierTag: 'legend', clan: 'Toyotomi', mbtiType: 'ISFJ', shape: 'B_CORNER', hp: 86, mp: 60, atk: 24, def: 12, spd: 13, skillName: "Supply Lines", skillCost: 30, desc: "Heal Party 28+ HP.", type: "aoe", heroId: 'd', quote: "Three cups of tea, each warmer than the last." },
  ESFJ: { name: "Nene", title: "Kodai-in", role: "Tactician", rank: 'B', tierTag: 'legend', clan: 'Toyotomi', mbtiType: 'ESFJ', shape: 'B_CORNER', hp: 84, mp: 70, atk: 22, def: 11, spd: 14, skillName: "Mother's Love", skillCost: 25, desc: "Heal Single Ally 50+ HP.", type: "single", heroId: 'e', quote: "A warm hearth keeps even fierce generals smiling." },
  INFP: { name: "Sen no Rikyu", title: "Tea Master", role: "Tactician", rank: 'B', tierTag: 'legend', clan: 'Independent', mbtiType: 'INFP', shape: 'B_LINE', hp: 80, mp: 90, atk: 22, def: 11, spd: 12, skillName: "Wabi-Sabi", skillCost: 35, desc: "Heal Party HP & +15 MP.", type: "aoe", heroId: 'f', quote: "Ichigo ichie — treasure every single gathering." },

  // === LESSER-KNOWN SENGOKU DAIMYOS, STRATEGISTS & WARRIORS (16) ===
  ENTJ_2: { name: "Tachibana Muneshige", title: "Peerless of the West", role: "Warlord", rank: 'A', tierTag: 'daimyo', clan: 'Tachibana', mbtiType: 'ENTJ', shape: 'A_T', hp: 80, mp: 40, atk: 60, def: 12, spd: 12, skillName: "Thunder Cut", skillCost: 22, desc: "1.75x Strike + Self SPD +3.", type: "single", heroId: 'g', quote: "Honor shines brightest when the odds are darkest." },
  ENFP_2: { name: "Chosokabe Motochika", title: "Hero of Tosa", role: "Warlord", rank: 'A', tierTag: 'daimyo', clan: 'Chosokabe', mbtiType: 'ENFP', shape: 'A_Z', hp: 78, mp: 45, atk: 54, def: 11, spd: 11, skillName: "Shikoku Rally", skillCost: 24, desc: "Party ATK +5 & +10 MP.", type: "aoe", heroId: 'h', quote: "Farmers by morning, fierce retainers by noon!" },
  ENTP_2: { name: "Matsunaga Hisahide", title: "Master of Intrigue", role: "Tactician", rank: 'A', tierTag: 'daimyo', clan: 'Independent', mbtiType: 'ENTP', shape: 'A_Z', hp: 82, mp: 65, atk: 30, def: 10, spd: 13, skillName: "Teakettle Blast", skillCost: 30, desc: "Fire DMG to ALL + Lower DEF.", type: "aoe", heroId: 'i', quote: "My Hiragumo tea kettle is worth more than three provinces!" },
  ENFJ_2: { name: "Ii Naotora", title: "Lady of Ii Valley", role: "Guardian", rank: 'A', tierTag: 'daimyo', clan: 'Tokugawa', mbtiType: 'ENFJ', shape: 'A_SQUARE', hp: 102, mp: 45, atk: 30, def: 15, spd: 12, skillName: "Red Guard Vow", skillCost: 25, desc: "Heal Party 22+ HP & Party DEF +4.", type: "aoe", heroId: 'j', quote: "A wise lord protects the harvest before drawing the blade." },
  ISFP_2: { name: "Mochizuki Chiyome", title: "Kunoichi Matriarch", role: "Duelist", rank: 'B', tierTag: 'warrior', clan: 'Takeda', mbtiType: 'ISFP', shape: 'B_LINE', hp: 78, mp: 40, atk: 42, def: 9, spd: 19, skillName: "Phantom Veil", skillCost: 20, desc: "1.6x Ignores 50% DEF + Guard.", type: "single", heroId: 'k', quote: "Whispers from the tea house travel faster than cavalry." },
  INFJ_2: { name: "Otani Yoshitsugu", title: "Devoted General", role: "Tactician", rank: 'A', tierTag: 'daimyo', clan: 'Uesugi', mbtiType: 'INFJ', shape: 'A_T', hp: 88, mp: 65, atk: 32, def: 12, spd: 14, skillName: "Loyal Insight", skillCost: 24, desc: "1.9x Holy DMG + Heal Weakest Ally.", type: "single", heroId: 'l', quote: "Friendship tested in hardship never fades." },
  ESFP_2: { name: "Maeda Toshiie", title: "Spear Mataza", role: "Duelist", rank: 'A', tierTag: 'daimyo', clan: 'Uesugi', mbtiType: 'ESFP', shape: 'A_Z', hp: 90, mp: 35, atk: 48, def: 10, spd: 17, skillName: "Crimson Spear", skillCost: 20, desc: "Strike twice (75% ATK each).", type: "single", heroId: 'm', quote: "A bold spear and an honest abacus keep a clan thriving!" },
  ISTP_2: { name: "Honda Tadakatsu", title: "Unscratched Warrior", role: "Guardian", rank: 'S', tierTag: 'warrior', clan: 'Hojo', mbtiType: 'ISTP', shape: 'S_L', hp: 108, mp: 35, atk: 40, def: 18, spd: 13, skillName: "Tonbogiri", skillCost: 20, desc: "1.7x Strike + Self DEF +10.", type: "single", heroId: 'n', quote: "Fifty-seven battles, and not a scratch on my armor." },
  INTJ_2: { name: "Mori Motonari", title: "Three Arrows", role: "Tactician", rank: 'S', tierTag: 'daimyo', clan: 'Mori', mbtiType: 'INTJ', shape: 'S_LINE', hp: 90, mp: 70, atk: 30, def: 13, spd: 13, skillName: "Three Arrows", skillCost: 28, desc: "Party ATK +5 & DEF +5.", type: "aoe", heroId: 'o', quote: "One arrow snaps easily; three bound in Wa are unbreakable." },
  ESTJ_2: { name: "Hojo Ujiyasu", title: "Lion of Sagami", role: "Guardian", rank: 'A', tierTag: 'daimyo', clan: 'Hojo', mbtiType: 'ESTJ', shape: 'A_SQUARE', hp: 108, mp: 35, atk: 31, def: 17, spd: 11, skillName: "Odawara Wall", skillCost: 22, desc: "Party DEF +6 + Self Heal 30 HP.", type: "aoe", heroId: 'p', quote: "Fair taxes and sturdy walls win the century." },
  ESTP_2: { name: "Shimazu Yoshihiro", title: "Demon Shimazu", role: "Warlord", rank: 'A', tierTag: 'daimyo', clan: 'Takeda', mbtiType: 'ESTP', shape: 'A_T', hp: 72, mp: 35, atk: 62, def: 12, spd: 12, skillName: "Satsuma Charge", skillCost: 22, desc: "1.9x Breakthrough Strike.", type: "single", heroId: 'q', quote: "Forward through the center — never turn your back!" },
  ISTJ_2: { name: "Yagyu Munenori", title: "Shogun's Instructor", role: "Duelist", rank: 'B', tierTag: 'warrior', clan: 'Independent', mbtiType: 'ISTJ', shape: 'B_CORNER', hp: 86, mp: 45, atk: 42, def: 12, spd: 16, skillName: "Life-Giving Sword", skillCost: 22, desc: "1.5x Strike + Stun 1 turn.", type: "single", heroId: 'r', quote: "The true sword preserves peace rather than destroying it." },
  INTP_2: { name: "Kuroda Kanbei", title: "Black Strategist", role: "Tactician", rank: 'A', tierTag: 'daimyo', clan: 'Toyotomi', mbtiType: 'INTP', shape: 'A_T', hp: 82, mp: 75, atk: 28, def: 10, spd: 14, skillName: "Water Siege", skillCost: 30, desc: "Flood DMG to ALL enemies.", type: "aoe", heroId: 's', quote: "Redirect the river and the fortress yields without blood." },
  ISFJ_2: { name: "Oichi", title: "Flower of Odani", role: "Tactician", rank: 'B', tierTag: 'warrior', clan: 'Oda', mbtiType: 'ISFJ', shape: 'B_CORNER', hp: 84, mp: 70, atk: 23, def: 12, spd: 13, skillName: "Azai Blessing", skillCost: 28, desc: "Heal Party 30+ HP.", type: "aoe", heroId: 't', quote: "May gentle blossoms bloom across every province." },
  ESFJ_2: { name: "Katakura Kojuro", title: "Right Eye of Date", role: "Guardian", rank: 'B', tierTag: 'warrior', clan: 'Hojo', mbtiType: 'ESFJ', shape: 'B_CORNER', hp: 98, mp: 50, atk: 29, def: 14, spd: 12, skillName: "Shield of Sendai", skillCost: 22, desc: "Heal Ally 45+ HP & DEF +6.", type: "single", heroId: 'u', quote: "A steady retainer catches every storm before his lord feels rain." },
  INFP_2: { name: "Hosokawa Gracia", title: "Steadfast Spirit", role: "Tactician", rank: 'B', tierTag: 'warrior', clan: 'Independent', mbtiType: 'INFP', shape: 'B_LINE', hp: 82, mp: 85, atk: 23, def: 11, spd: 13, skillName: "Graceful Prayer", skillCost: 30, desc: "Heal Party HP & +18 MP.", type: "aoe", heroId: 'v', quote: "Grace and serenity outlast every tempest." },

  // SANZOKU (ROGUE MOUNTAIN BANDITS — tougher than commoner garrison squads, with Rat / Dirty Dog / Dirty Cat avatars!)
  SANZOKU_1: { name: "Bandit Chief Onikuma", title: "Sanzoku Rat Boss", role: "Warlord", rank: 'A', tierTag: 'bandit', clan: 'Sanzoku', mbtiType: 'ESTP', spriteAlias: 'SANZOKU_RAT', shape: 'A_T', hp: 98, mp: 40, atk: 64, def: 14, spd: 13, skillName: "Mountain Cleave", skillCost: 22, desc: "1.75x Savage Strike.", type: "single", heroId: 'S1', quote: "No lord rules these hills — hand over your rice!" },
  SANZOKU_2: { name: "Outlaw Kurogane", title: "Dirty Dog Guard", role: "Guardian", rank: 'A', tierTag: 'bandit', clan: 'Sanzoku', mbtiType: 'ESTJ', spriteAlias: 'SANZOKU_DOG', shape: 'A_SQUARE', hp: 118, mp: 35, atk: 38, def: 18, spd: 12, skillName: "Bandit Barricade", skillCost: 20, desc: "Party DEF +5 & Guard.", type: "aoe", heroId: 'S2', quote: "Your Guard Captain couldn't hold this pass!" },
  SANZOKU_3: { name: "Raider Hayate", title: "Alley Cat Rogue", role: "Duelist", rank: 'A', tierTag: 'bandit', clan: 'Sanzoku', mbtiType: 'ISTP', spriteAlias: 'SANZOKU_CAT', shape: 'B_LINE', hp: 92, mp: 40, atk: 52, def: 12, spd: 20, skillName: "Shadow Snatch", skillCost: 20, desc: "1.6x Strike ignoring 50% DEF.", type: "single", heroId: 'S3', quote: "Strike from the fog and vanish!" },
  SANZOKU_4: { name: "Brute Iwakudaki", title: "Stray Hound Brute", role: "Guardian", rank: 'A', tierTag: 'bandit', clan: 'Sanzoku', mbtiType: 'INTJ', spriteAlias: 'SANZOKU_DOG', shape: 'B_CORNER', hp: 120, mp: 40, atk: 44, def: 17, spd: 12, skillName: "Rockfall Smash", skillCost: 22, desc: "Heavy Smash + Self DEF +8.", type: "single", heroId: 'S4', quote: "Smash their gates, keep the gold!" },
  SANZOKU_5: { name: "Bandit Hexer Karasu", title: "Alley Cat Hexer", role: "Tactician", rank: 'A', tierTag: 'bandit', clan: 'Sanzoku', mbtiType: 'ENTP', spriteAlias: 'SANZOKU_CAT', shape: 'B_LINE', hp: 94, mp: 75, atk: 36, def: 13, spd: 15, skillName: "Wildfire Ambush", skillCost: 28, desc: "Fire DMG to ALL enemies.", type: "aoe", heroId: 'S5', quote: "Smoke in the pines — our fortress now!" },

  // GENERIC COMMONER GARRISON ARMY (spawns on unattended/independent red provinces with random common names!)
  COMMONER_1: { name: "Ashigaru Captain", title: "Local Garrison", role: "Warlord", rank: 'B', tierTag: 'commoner', clan: 'Commoner', mbtiType: 'ESTJ', spriteAlias: 'DEFAULT', shape: 'B_LINE', hp: 66, mp: 30, atk: 44, def: 9, spd: 10, skillName: "Ashigaru Charge", skillCost: 22, desc: "1.45x Spear Strike.", type: "single", heroId: 'C1', quote: "Hold the village gate!" },
  COMMONER_2: { name: "Shield Footman", title: "Town Watch", role: "Guardian", rank: 'B', tierTag: 'commoner', clan: 'Commoner', mbtiType: 'ISTJ', spriteAlias: 'DEFAULT', shape: 'B_CORNER', hp: 82, mp: 25, atk: 24, def: 12, spd: 9, skillName: "Wooden Wall", skillCost: 20, desc: "Party DEF +4 & Guard.", type: "aoe", heroId: 'C2', quote: "Raise the wooden shields!" },
  COMMONER_3: { name: "Village Scout", title: "Local Militia", role: "Duelist", rank: 'B', tierTag: 'commoner', clan: 'Commoner', mbtiType: 'ISTP', spriteAlias: 'DEFAULT', shape: 'B_LINE', hp: 64, mp: 25, atk: 34, def: 7, spd: 15, skillName: "Quick Thrust", skillCost: 20, desc: "1.35x Fast Strike.", type: "single", heroId: 'C3', quote: "Spotted 'em on the road!" },
  COMMONER_4: { name: "Spear Levy", title: "Province Levy", role: "Warlord", rank: 'B', tierTag: 'commoner', clan: 'Commoner', mbtiType: 'ESTP', spriteAlias: 'DEFAULT', shape: 'B_LINE', hp: 74, mp: 25, atk: 38, def: 10, spd: 11, skillName: "Pike Volley", skillCost: 22, desc: "1.4x Spear Thrust.", type: "single", heroId: 'C4', quote: "Form up the pikes!" },
  COMMONER_5: { name: "Field Scribe", title: "Town Steward", role: "Tactician", rank: 'B', tierTag: 'commoner', clan: 'Commoner', mbtiType: 'ISFJ', spriteAlias: 'DEFAULT', shape: 'B_CORNER', hp: 64, mp: 50, atk: 20, def: 8, spd: 11, skillName: "Field Ration", skillCost: 26, desc: "Heal Party 18+ HP.", type: "aoe", heroId: 'C5', quote: "Pass out the rice balls!" },

  // HELL MODE CHARACTERS
  TRUMP: { name: "Donald Trump", title: "The Leader", role: "Warlord", rank: 'S', tierTag: 'boss', clan: 'Boss', mbtiType: 'ENTJ', shape: 'S_CROSS', hp: 200, mp: 100, atk: 100, def: 30, spd: 15, skillName: "Make America Great Again", skillCost: 40, desc: "40 DMG to ALL enemies, Heal Self 30 HP.", type: "aoe", heroId: 'Z' },
  DROID: { name: "Droid", title: "Protector", role: "Guardian", rank: 'A', tierTag: 'boss', clan: 'Boss', mbtiType: 'ISTJ', shape: 'A_SQUARE', hp: 100, mp: 30, atk: 40, def: 20, spd: 12, skillName: "Guard Protocol", skillCost: 0, desc: "Passive: Guards attacks on Trump.", type: "passive", heroId: 'Y' },
};

// Random common Japanese peasant/soldier names for unattended (red) province generic armies
export const COMMONER_RANDOM_NAMES = [
  { en: 'Taro', ja: '太郎' }, { en: 'Jiro', ja: '次郎' }, { en: 'Saburo', ja: '三郎' }, { en: 'Goro', ja: '五郎' },
  { en: 'Heisuke', ja: '平助' }, { en: 'Gonbei', ja: '権兵衛' }, { en: 'Yosuke', ja: '与助' }, { en: 'Matasuke', ja: '又助' },
  { en: 'Kichizo', ja: '吉蔵' }, { en: 'Shichibei', ja: '七兵衛' }, { en: 'Tomekichi', ja: '留吉' }, { en: 'Sukezo', ja: '助蔵' },
  { en: 'Chobei', ja: '長兵衛' }, { en: 'Hachiro', ja: '八郎' }, { en: 'Mosuke', ja: '茂助' }, { en: 'Rokuro', ja: '六郎' },
  { en: 'Katsuzo', ja: '勝蔵' }, { en: 'Genzo', ja: '源蔵' }, { en: 'Tasuke', ja: '太助' }, { en: 'Shinpei', ja: '新平' },
  { en: 'Kumakichi', ja: '熊吉' }, { en: 'Denbei', ja: '伝兵衛' }, { en: 'Sanpei', ja: '三平' }, { en: 'Juzo', ja: '重蔵' }
];

export const COMMONER_ROLE_PREFIX = {
  COMMONER_1: { en: 'Ashigaru', ja: '足軽' },
  COMMONER_2: { en: 'Guard', ja: '番兵' },
  COMMONER_3: { en: 'Scout', ja: '斥候' },
  COMMONER_4: { en: 'Spearman', ja: '槍兵' },
  COMMONER_5: { en: 'Scribe', ja: '目付' }
};

// All playable hero keys (excludes Hell Mode bosses, Sanzoku bandits & Generic Commoner garrisons)
export const PLAYABLE_HERO_KEYS = Object.keys(CHARACTERS).filter(
  k => k !== 'TRUMP' && k !== 'DROID' && !k.startsWith('SANZOKU_') && !k.startsWith('COMMONER_')
);

// Extract pure 4-letter MBTI type for any hero key (e.g. 'ENTJ_2' -> 'ENTJ')
export const getPureMBTI = (heroKey) => {
  if (!heroKey) return '';
  return CHARACTERS[heroKey]?.mbtiType || heroKey.slice(0, 4);
};

// Thematic clan rosters so enemy armies feel distinct and never clone player heroes
export const CLAN_ROSTERS = {
  ai_takeda: ['ESTP', 'ENFJ', 'ISFP_2', 'ESTP_2', 'ENTJ_2'],
  ai_uesugi: ['INFJ', 'INFJ_2', 'ESFP_2', 'ESFP', 'ENFP_2'],
  ai_hojo: ['ESTJ_2', 'ISTP_2', 'ESFJ_2', 'ESTJ', 'ENTP_2'],
  ai_oda: ['ENTJ', 'ISTJ', 'ISFJ_2', 'ENFP', 'INTP_2'],
  ai_tokugawa: ['INTJ', 'ISTP', 'ENFJ_2', 'INTJ_2', 'ISTJ_2'],
  rogue: ['SANZOKU_1', 'SANZOKU_2', 'SANZOKU_3', 'SANZOKU_4', 'SANZOKU_5'],
  hostile: ['COMMONER_1', 'COMMONER_2', 'COMMONER_3', 'COMMONER_4', 'COMMONER_5']
};

// Rival AI Clan definitions for dynamic faction-matched campaigns
export const AI_FACTION_INFO = {
  ai_takeda: { id: 'ai_takeda', clan: 'Takeda', homeNodeId: 'kai', leaderKey: 'ESTP', role: 'Guardian', en: 'Takeda', ja: '武田家', leaderEn: 'Takeda Shingen', leaderJa: '武田信玄' },
  ai_uesugi: { id: 'ai_uesugi', clan: 'Uesugi', homeNodeId: 'echigo', leaderKey: 'INFJ', role: 'Duelist', en: 'Uesugi', ja: '上杉家', leaderEn: 'Uesugi Kenshin', leaderJa: '上杉謙信' },
  ai_hojo: { id: 'ai_hojo', clan: 'Hojo', homeNodeId: 'sagami', leaderKey: 'ESTJ_2', role: 'Guardian', en: 'Hojo', ja: '北条家', leaderEn: 'Hojo Ujiyasu', leaderJa: '北条氏康' },
  ai_oda: { id: 'ai_oda', clan: 'Oda', homeNodeId: 'owari', leaderKey: 'ENTJ', role: 'Warlord', en: 'Oda', ja: '織田家', leaderEn: 'Oda Nobunaga', leaderJa: '織田信長' },
  ai_tokugawa: { id: 'ai_tokugawa', clan: 'Tokugawa', homeNodeId: 'mikawa', leaderKey: 'INTJ', role: 'Guardian', en: 'Tokugawa', ja: '徳川家', leaderEn: 'Tokugawa Ieyasu', leaderJa: '徳川家康' }
};

// Historical starting castle on Japan's map for each playable hero
export const HERO_HOME_PROVINCE = {
  ENTJ: 'owari',      // Oda Nobunaga -> Owari
  ENFP: 'omi',        // Toyotomi Hideyoshi -> Omi
  ENTP: 'mutsu',      // Date Masamune -> Mutsu (Sendai)
  ENFJ: 'shinano',    // Sanada Yukimura -> Shinano (Ueda)
  ISFP: 'harima',     // Miyamoto Musashi -> Harima
  INFJ: 'echigo',     // Uesugi Kenshin -> Echigo
  ESFP: 'kaga',       // Maeda Keiji -> Kaga
  ISTP: 'ise',        // Hattori Hanzo -> Ise/Iga
  INTJ: 'mikawa',     // Tokugawa Ieyasu -> Mikawa
  ESTJ: 'sagami',     // Minamoto Yoritomo -> Sagami (Kamakura)
  ESTP: 'kai',        // Takeda Shingen -> Kai
  ISTJ: 'yamashiro',  // Akechi Mitsuhide -> Yamashiro (Kyoto)
  INTP: 'mino',       // Takenaka Hanbei -> Mino
  ISFJ: 'omi',        // Ishida Mitsunari -> Omi
  ESFJ: 'owari',      // Nene -> Owari
  INFP: 'settsu',     // Sen no Rikyu -> Settsu (Sakai)
  ENTJ_2: 'harima',
  ENFP_2: 'awa',
  ENTP_2: 'yamato',
  ENFJ_2: 'totomi',
  ISFP_2: 'shinano',
  INFJ_2: 'echizen',
  ESFP_2: 'kaga',
  ISTP_2: 'mikawa',
  INTJ_2: 'harima',
  ESTJ_2: 'sagami',
  ESTP_2: 'kii',
  ISTJ_2: 'yamato',
  INTP_2: 'harima',
  ISFJ_2: 'omi',
  ESFJ_2: 'mutsu',
  INFP_2: 'yamashiro'
};

// Build historically accurate starting home, rival AI clans, and curated faction-aligned starter retainers
// so enemy-clan heroes are NEVER recruitable at Turn 0 and your own faction is NEVER an enemy!
export const getCampaignFactionSetup = (leaderKey) => {
  const safeKey = CHARACTERS[leaderKey] ? leaderKey : 'ENTJ';
  const char = CHARACTERS[safeKey];
  const playerClan = char?.clan || 'Independent';
  const startNodeId = HERO_HOME_PROVINCE[safeKey] || 'yamashiro';

  const rivalPriority = ['ai_takeda', 'ai_uesugi', 'ai_hojo', 'ai_oda', 'ai_tokugawa'];
  const activeRivals = [];
  for (const rid of rivalPriority) {
    if (activeRivals.length >= 3) break;
    const info = AI_FACTION_INFO[rid];
    const roster = CLAN_ROSTERS[rid] || [];
    if (info.clan === playerClan) continue;
    if (info.homeNodeId === startNodeId) continue;
    if (roster.includes(safeKey)) continue;
    activeRivals.push(rid);
  }

  const aiBases = {};
  const enemyLockedSet = new Set();
  activeRivals.forEach(rid => {
    aiBases[rid] = AI_FACTION_INFO[rid].homeNodeId;
    (CLAN_ROSTERS[rid] || []).forEach(k => {
      if (k !== safeKey) enemyLockedSet.add(k);
    });
  });

  // Curated initial retainer pool (7 teammates max):
  // 1) Same-clan loyal allies first (excluding leader & enemy-locked)
  // 2) Humble/non-S-rank regional retainers covering all 4 roles (Warlord, Guardian, Duelist, Tactician)
  const sameClanAllies = PLAYABLE_HERO_KEYS.filter(k =>
    k !== safeKey &&
    !enemyLockedSet.has(k) &&
    CHARACTERS[k]?.clan === playerClan
  );

  // Exclude S-rank legends from other clans on Turn 0 so players earn legends through conquest & Tea Town!
  const humblePool = PLAYABLE_HERO_KEYS.filter(k =>
    k !== safeKey &&
    !enemyLockedSet.has(k) &&
    !sameClanAllies.includes(k) &&
    CHARACTERS[k]?.rank !== 'S'
  );

  const picked = [...sameClanAllies.slice(0, 4)];
  const rolesNeeded = ['Warlord', 'Guardian', 'Duelist', 'Tactician'];
  rolesNeeded.forEach(role => {
    const hasRole = [safeKey, ...picked].some(k => CHARACTERS[k]?.role === role);
    if (!hasRole) {
      const match = humblePool.find(k => CHARACTERS[k]?.role === role && !picked.includes(k));
      if (match) picked.push(match);
    }
  });

  // Prefer lesser-known retainers (_2) and Independent allies to round out to 7 total teammates
  const sortedFillers = humblePool
    .filter(k => !picked.includes(k))
    .sort((a, b) => {
      const aInd = CHARACTERS[a]?.clan === 'Independent' ? 1 : 0;
      const bInd = CHARACTERS[b]?.clan === 'Independent' ? 1 : 0;
      const aMinor = a.includes('_2') ? 1 : 0;
      const bMinor = b.includes('_2') ? 1 : 0;
      return (bInd + bMinor) - (aInd + aMinor);
    });

  for (const k of sortedFillers) {
    if (picked.length >= 7) break;
    picked.push(k);
  }

  return {
    leaderKey: safeKey,
    playerClan,
    startNodeId,
    activeRivals,
    aiBases,
    enemyLockedKeys: Array.from(enemyLockedSet),
    starterRecruitKeys: picked.slice(0, 7)
  };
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


