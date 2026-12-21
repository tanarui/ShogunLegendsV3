
// Economy Module - Handles persistent campaign economy, cozy castle farming, edicts,
// province domestic affairs, Omyo compounding prosperity, and hero progression

import { CHARACTERS, getPureMBTI } from '../data/gameData.js';
import { getNodeTier } from '../data/mapData.js';
import { getRelationScore, getWaLevel } from './profile.js';

// Buildable Castle Town structures
export const BUILDING_COSTS = {
    House: {
        gold: 0, koku: 0,
        label: 'Hero House', jaLabel: '武将屋敷',
        icon: '🏠',
        yieldBadge: '+Stats w/ Friends', jaYieldBadge: '隣接で絆強化',
        desc: 'A cozy home for a hero! Neighbors become friends and gain battle buffs.',
        jaDesc: '武将の屋敷。隣接する屋敷同士で絆が深まり、合戦時の能力が上昇。'
    },
    RicePaddy: {
        gold: 30, koku: 0,
        label: 'Rice Paddy', jaLabel: '水田',
        icon: '🌾',
        yieldBadge: '+20🍚 every turn', jaYieldBadge: '毎ターン +20🍚',
        desc: 'Golden rice farm! Harvest +20 Rice every single turn.',
        jaDesc: '豊かな水田。毎ターン兵糧を+20収穫できる。'
    },
    TeaGarden: {
        gold: 45, koku: 0,
        label: 'Tea Garden', jaLabel: '茶畑',
        icon: '🍃',
        yieldBadge: '+1🍵 · +6✨/turn', jaYieldBadge: '毎ターン +1🍵 +6✨',
        desc: 'Pick +1 Tea Leaf & +6 Sparkles every turn for the Tea House!',
        jaDesc: '茶室や外交に使う茶葉+1と、威信+6を毎ターン獲得。'
    },
    SakuraGarden: {
        gold: 60, koku: 0,
        label: 'Sakura Tree', jaLabel: '桜並木',
        icon: '🌸',
        yieldBadge: '+12✨ · +Friends', jaYieldBadge: '+12✨・絆上昇',
        desc: '+12 Sparkles/turn & boosts Friendship (+5) for nearby houses!',
        jaDesc: '毎ターン威信+12。隣接する屋敷の武将たちの絆も深まる。'
    },
    Shrine: {
        gold: 80, koku: 40,
        label: 'Magic Shrine', jaLabel: '陰陽の社',
        icon: '⛩️',
        yieldBadge: '+10% All +Buffs', jaYieldBadge: '収入増＋隣接強化',
        desc: '+10% Rice, +5% Gold, faster Magic Season growth & buffs adjacent heroes!',
        jaDesc: '兵糧+10%・小判+5%。陰陽の成長を早め、隣接する武将を大きく強化。'
    }
};

export const getBuildingInfo = (type, lang = 'en') => {
    const b = BUILDING_COSTS[type];
    if (!b) return null;
    if (lang !== 'ja') return b;
    return {
        ...b,
        label: b.jaLabel || b.label,
        yieldBadge: b.jaYieldBadge || b.yieldBadge,
        desc: b.jaDesc || b.desc
    };
};

// Clan Rules (National Policies)
export const CLAN_EDICTS = {
    balanced: {
        id: 'balanced',
        name: 'Balanced Rule', jaName: '調和の政',
        jpSub: 'Steady Governance', jaSub: '民と実りの安定策',
        icon: '⚖️',
        short: '+6% All Income & +3% 😊 Happiness/turn',
        jaShort: '全収入+6%・毎ターン民心+3%',
        desc: 'Keeps farms, gold, and townsfolk happy and growing steadily.',
        jaDesc: '兵糧と小判をバランスよく伸ばし、民心を安定させる堅実な国策。'
    },
    free_markets: {
        id: 'free_markets',
        name: 'Open Markets', jaName: '楽市楽座',
        jpSub: 'Rakuichi Rakuza', jaSub: '商業振興策',
        icon: '🪙',
        short: '+32% Gold Income & boosts 🔥 Fire / 🌊 River',
        jaShort: '小判収入+32%・🔥龍炎／🌊清流が有利',
        desc: 'Bustling town markets bring in tons of shiny Gold every turn!',
        jaDesc: '商いを活性化させ、毎ターンの小判収入を大きく伸ばす国策。'
    },
    standing_army: {
        id: 'standing_army',
        name: 'Super Training', jaName: '兵農分離',
        jpSub: 'Heino Bunri', jaSub: '常備軍の強化',
        icon: '⚔️',
        short: '+10% Battle Power & -12% March Cost',
        jaShort: '合戦戦力+10%・出陣費用12%軽減',
        desc: 'Extra dojo training makes your 5-hero squad hit harder for less Rice & Gold!',
        jaDesc: '精鋭部隊を常備し、少ない兵糧と小判で高い戦力を発揮する国策。'
    },
    way_of_tea: {
        id: 'way_of_tea',
        name: 'Way of Tea', jaName: '茶の湯の道',
        jpSub: 'Peaceful Harmony', jaSub: '威信と外交策',
        icon: '🍵',
        short: '+30% ✨ Sparkles, +1🍵/turn & -15% Peaceful Invite Cost',
        jaShort: '威信+30%・毎ターン+1🍵・帰順勧告15%軽減',
        desc: 'Spread cozy charm across Japan so rival castles join you without fighting!',
        jaDesc: '威信と茶の湯の評判を高め、戦わずして近隣領国を帰順させやすくする国策。'
    }
};

export const getClanEdictInfo = (edictId, lang = 'en') => {
    const e = CLAN_EDICTS[edictId] || CLAN_EDICTS.balanced;
    if (lang !== 'ja') return e;
    return {
        ...e,
        name: e.jaName || e.name,
        jpSub: e.jaSub || e.jpSub,
        short: e.jaShort || e.short,
        desc: e.jaDesc || e.desc
    };
};

export const SHRINE_UPKEEP_KOKU = 5;

// Higher-tier castles yield growing prosperity the longer you hold them!
export const getProvinceTenureYield = (tier = 1, tenure = 1) => {
    const t = Math.max(1, Math.min(7, tier || 1));
    const held = Math.max(1, Math.min(8, tenure || 1));
    return {
        koku: Math.floor(t * (1.2 + (held - 1) * 0.55)),
        gold: Math.floor(t * (0.75 + (held - 1) * 0.35)),
        prestige: Math.floor(t * (0.25 + (held - 1) * 0.15))
    };
};

// Calculate turn income from owned provinces, tier × tenure prosperity, domestic development, castle buildings, edict, and Omyo portfolio compounding!
export const calculateTurnIncome = (conquest = {}, castle = {}, omyoState = null) => {
    const ownedNodes = (conquest.nodes || []).filter(n => n.status === 'owned');
    const ownedCount = ownedNodes.length;
    const buildings = castle.buildings || [];
    const shrineCount = buildings.filter(b => b.type === 'Shrine').length;
    const ricePaddyCount = buildings.filter(b => b.type === 'RicePaddy').length;
    const teaGardenCount = buildings.filter(b => b.type === 'TeaGarden').length;
    const sakuraCount = buildings.filter(b => b.type === 'SakuraGarden').length;
    const houseCount = buildings.filter(b => b.type === 'House').length;

    const taxRate = conquest.taxRate || 1.0;
    const edict = conquest.edict || 'balanced';
    const portfolioMult = Math.max(0.85, Math.min(1.55, omyoState?.portfolioIndex || 1.0));

    // Province domestic development + Tier × Tenure prosperity totals!
    const devMap = conquest.provinceDev || {};
    const tenureMap = conquest.ownedTenure || {};
    const nodeTiers = conquest.nodeTiers || null;
    let totalFarms = 0;
    let totalMarkets = 0;
    let totalForts = 0;
    let tenureKokuBonus = 0;
    let tenureGoldBonus = 0;
    let tenurePrestigeBonus = 0;
    ownedNodes.forEach(n => {
        const d = devMap[n.id];
        if (d) {
            totalFarms += d.farms || 0;
            totalMarkets += d.markets || 0;
            totalForts += d.forts || 0;
        }
        const tier = getNodeTier(n.id, nodeTiers);
        const held = tenureMap[n.id] || 1;
        const y = getProvinceTenureYield(tier, held);
        tenureKokuBonus += y.koku;
        tenureGoldBonus += y.gold;
        tenurePrestigeBonus += y.prestige;
    });

    const balancedMult = edict === 'balanced' ? 1.06 : 1.0;
    const goldEdictMult = edict === 'free_markets' ? 1.32 : balancedMult;
    const prestigeEdictMult = edict === 'way_of_tea' ? 1.30 : balancedMult;

    // Koku income (Provinces + Tier×Tenure Growth + Farms + Rice Paddies + Shrines + Omyo Portfolio Compounding!)
    const baseKoku = 22 + (ownedCount * 9) + tenureKokuBonus + (totalFarms * 10) + (ricePaddyCount * 20);
    const grossKoku = Math.floor(baseKoku * taxRate * (1 + shrineCount * 0.10) * portfolioMult * balancedMult);
    const shrineUpkeep = shrineCount * SHRINE_UPKEEP_KOKU;
    const kokuIncome = Math.max(0, grossKoku - shrineUpkeep);

    // Gold income (Provinces + Tier×Tenure Growth + Markets + Shrines + Edict + Omyo Portfolio Compounding!)
    const baseGold = 16 + (ownedCount * 5) + tenureGoldBonus + (totalMarkets * 10);
    const goldIncome = Math.floor(baseGold * (1 + shrineCount * 0.05) * portfolioMult * goldEdictMult);

    // Tea & Cultural Prestige (Social Capital) for Cozy / Peaceful Unification Path
    const isNearKoiPond = (b) => (b.x === 7 && b.y <= 1) || (b.y === 2 && b.x >= 8);
    const koiBonusCount = buildings.filter(b => (b.type === 'House' || b.type === 'TeaGarden' || b.type === 'SakuraGarden') && isNearKoiPond(b)).length;
    const teaIncome = teaGardenCount + (edict === 'way_of_tea' ? 1 : 0);
    const basePrestige = 7 + (ownedCount * 2) + tenurePrestigeBonus + (houseCount * 2) + (sakuraCount * 12) + (teaGardenCount * 6) + (shrineCount * 5) + (totalForts * 2) + (koiBonusCount * 5);
    const prestigeIncome = Math.floor(basePrestige * prestigeEdictMult * Math.max(1.0, portfolioMult));

    return {
        ownedCount,
        shrineCount,
        ricePaddyCount,
        teaGardenCount,
        sakuraCount,
        totalFarms,
        totalMarkets,
        totalForts,
        tenureKokuBonus,
        tenureGoldBonus,
        tenurePrestigeBonus,
        taxRate,
        edict,
        portfolioMult,
        grossKoku,
        shrineUpkeep,
        kokuIncome,
        goldIncome,
        teaIncome,
        prestigeIncome
    };
};

// Compute combat stat bonuses for every housed hero from Castle Grid adjacency & Wa relations
export const computeCastleAdjacencyBonuses = (castle = {}, relations = { scores: {} }) => {
    const bonuses = {};
    const buildings = castle.buildings || [];
    const houses = buildings.filter(b => b.type === 'House' && b.id);

    houses.forEach(house => {
        const mbti = house.id;
        const pureMbti = getPureMBTI(mbti);
        const statBonus = { hp: 0, atk: 0, def: 0, mp: 0, goodLinks: 0, neutralLinks: 0, badLinks: 0, shrineLinks: 0, sakuraLinks: 0, koiLink: false };

        if ((house.x === 7 && house.y <= 1) || (house.y === 2 && house.x >= 8)) {
            statBonus.hp += 8;
            statBonus.mp += 6;
            statBonus.koiLink = true;
        }

        buildings.forEach(other => {
            if (other === house) return;
            const dist = Math.abs(house.x - other.x) + Math.abs(house.y - other.y);
            if (dist !== 1) return;

            if (other.type === 'House' && other.id) {
                const score = getRelationScore(relations, mbti, other.id);
                const level = getWaLevel(score);
                if (level === 'GOOD') {
                    statBonus.hp += 14;
                    statBonus.atk += 5;
                    statBonus.def += 3;
                    statBonus.goodLinks += 1;
                } else if (level === 'NEUTRAL') {
                    statBonus.hp += 5;
                    statBonus.atk += 2;
                    statBonus.def += 1;
                    statBonus.neutralLinks += 1;
                } else {
                    statBonus.hp -= 3;
                    statBonus.atk -= 2;
                    statBonus.badLinks += 1;
                }
            } else if (other.type === 'Shrine') {
                const isSpiritual = ['INFJ', 'INFP', 'ENFJ', 'ENFP'].includes(pureMbti);
                statBonus.hp += 14;
                statBonus.def += 4;
                statBonus.mp += 12;
                if (isSpiritual) statBonus.atk += 5;
                statBonus.shrineLinks += 1;
            } else if (other.type === 'SakuraGarden') {
                statBonus.hp += 10;
                statBonus.mp += 8;
                statBonus.def += 2;
                statBonus.sakuraLinks += 1;
            }
        });

        bonuses[mbti] = statBonus;
    });

    return bonuses;
};

// EXP required to advance from current level to level + 1
export const getExpForNextLevel = (level = 1) => {
    return 100 + ((level - 1) * 45);
};

// Grant EXP to a list of hero keys, returning updated heroStats and level-up report
export const grantHeroExp = (heroStats = {}, heroMbtis = [], expGain = 0) => {
    const updated = { ...heroStats };
    const levelUps = [];

    heroMbtis.forEach(mbti => {
        const prev = updated[mbti] || { level: 1, exp: 0, stamina: 100 };
        let level = prev.level || 1;
        let exp = (prev.exp || 0) + expGain;
        const startLevel = level;

        while (exp >= getExpForNextLevel(level) && level < 20) {
            exp -= getExpForNextLevel(level);
            level += 1;
        }

        updated[mbti] = {
            ...prev,
            level,
            exp,
            stamina: prev.stamina ?? 100
        };

        if (level > startLevel) {
            levelUps.push({
                mbti,
                name: CHARACTERS[mbti]?.name || mbti,
                oldLevel: startLevel,
                newLevel: level
            });
        }
    });

    return { heroStats: updated, levelUps };
};

export const checkStability = (conquest) => {
    return (conquest?.stability ?? 100) < 30;
};

export const canBuild = (type, resources) => {
    const cost = BUILDING_COSTS[type];
    if (!cost) return false;
    return (resources.gold || 0) >= cost.gold && (resources.koku || 0) >= cost.koku;
};

// Legacy wrapper kept for backwards compatibility
export const processTurn = (state) => {
    const { resources, heroStats, conquest, castle, relations, omyoState } = state;
    const income = calculateTurnIncome(conquest, castle, omyoState);
    const newResources = {
        ...resources,
        koku: (resources.koku || 0) + income.kokuIncome,
        gold: (resources.gold || 0) + income.goldIncome,
        teaLeaves: (resources.teaLeaves || 0) + income.teaIncome,
        socialCapital: (resources.socialCapital || 0) + income.prestigeIncome
    };
    const newConquest = {
        ...conquest,
        stability: Math.min(100, (conquest.stability ?? 100) + ((conquest.taxRate || 1.0) <= 1.0 ? 3 : 0))
    };
    const notifications = [
        `Turn Report: +${income.kokuIncome} Koku, +${income.goldIncome} Gold, +${income.prestigeIncome} Prestige.`
    ];
    return {
        resources: newResources,
        conquest: newConquest,
        heroStats: { ...heroStats },
        relations: { ...relations },
        notifications
    };
};
