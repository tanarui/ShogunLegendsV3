
// Economy Module - Handles persistent campaign economy, cozy castle farming, edicts,
// province domestic affairs, Omyo compounding prosperity, and hero progression

import { CHARACTERS, getPureMBTI } from '../data/gameData.js';
import { getRelationScore, getWaLevel } from './profile.js';

// Buildable Castle Town structures
export const BUILDING_COSTS = {
    House: { gold: 0, koku: 0, label: 'Hero House', icon: '🏠', yieldBadge: '+Stats w/ Friends', desc: 'A cozy home for a hero! Neighbors become friends and gain battle buffs.' },
    RicePaddy: { gold: 30, koku: 0, label: 'Rice Paddy', icon: '🌾', yieldBadge: '+25🍚 every turn', desc: 'Golden rice farm! Harvest +25 Rice every single turn.' },
    TeaGarden: { gold: 45, koku: 0, label: 'Tea Garden', icon: '🍃', yieldBadge: '+1🍵 · +6✨/turn', desc: 'Pick +1 Tea Leaf & +6 Sparkles every turn for the Tea House!' },
    SakuraGarden: { gold: 60, koku: 0, label: 'Sakura Tree', icon: '🌸', yieldBadge: '+14✨ · +Friends', desc: '+14 Sparkles/turn & boosts Friendship (+5) for nearby houses!' },
    Shrine: { gold: 80, koku: 40, label: 'Magic Shrine', icon: '⛩️', yieldBadge: '+10% All +Buffs', desc: '+10% Rice, +5% Gold, faster Magic Season growth & buffs adjacent heroes!' }
};

// Clan Rules (National Policies)
export const CLAN_EDICTS = {
    balanced: {
        id: 'balanced',
        name: 'Balanced Rule',
        jpSub: 'Steady Governance',
        icon: '⚖️',
        short: '+5% All Income & +3% 😊 Happiness/turn',
        desc: 'Keeps farms, gold, and townsfolk happy and growing steadily.'
    },
    free_markets: {
        id: 'free_markets',
        name: 'Open Markets',
        jpSub: 'Rakuichi Rakuza',
        icon: '🪙',
        short: '+30% Gold Income & boosts 🔥 Fire / 🌊 River',
        desc: 'Bustling town markets bring in tons of shiny Gold every turn!'
    },
    standing_army: {
        id: 'standing_army',
        name: 'Super Training',
        jpSub: 'Heino Bunri',
        icon: '⚔️',
        short: '+12% Battle Power & -15% March Cost',
        desc: 'Extra dojo training makes your 5-hero squad hit harder for less Rice & Gold!'
    },
    way_of_tea: {
        id: 'way_of_tea',
        name: 'Way of Tea',
        jpSub: 'Peaceful Harmony',
        icon: '🍵',
        short: '+50% ✨ Sparkles, +1🍵/turn & -20% Peaceful Invite Cost',
        desc: 'Spread cozy charm across Japan so rival castles join you without fighting!'
    }
};

export const SHRINE_UPKEEP_KOKU = 5;

// Calculate turn income from owned provinces, domestic development, castle buildings, edict, and Omyo portfolio compounding!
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
    const portfolioMult = Math.max(0.85, Math.min(1.65, omyoState?.portfolioIndex || 1.0));

    // Province domestic development totals
    const devMap = conquest.provinceDev || {};
    let totalFarms = 0;
    let totalMarkets = 0;
    let totalForts = 0;
    ownedNodes.forEach(n => {
        const d = devMap[n.id];
        if (d) {
            totalFarms += d.farms || 0;
            totalMarkets += d.markets || 0;
            totalForts += d.forts || 0;
        }
    });

    const balancedMult = edict === 'balanced' ? 1.05 : 1.0;
    const goldEdictMult = edict === 'free_markets' ? 1.30 : balancedMult;
    const prestigeEdictMult = edict === 'way_of_tea' ? 1.50 : balancedMult;

    // Koku income (Provinces + Farms + Rice Paddies + Shrines + Omyo Portfolio Compounding!)
    const baseKoku = 30 + (ownedCount * 15) + (totalFarms * 12) + (ricePaddyCount * 25);
    const grossKoku = Math.floor(baseKoku * taxRate * (1 + shrineCount * 0.10) * portfolioMult * balancedMult);
    const shrineUpkeep = shrineCount * SHRINE_UPKEEP_KOKU;
    const kokuIncome = Math.max(0, grossKoku - shrineUpkeep);

    // Gold income (Provinces + Markets + Shrines + Edict + Omyo Portfolio Compounding!)
    const baseGold = 12 + (ownedCount * 6) + (totalMarkets * 10);
    const goldIncome = Math.floor(baseGold * (1 + shrineCount * 0.05) * portfolioMult * goldEdictMult);

    // Tea & Cultural Prestige (Social Capital) for Cozy / Peaceful Unification Path
    const isNearKoiPond = (b) => (b.x === 7 && b.y <= 1) || (b.y === 2 && b.x >= 8);
    const koiBonusCount = buildings.filter(b => (b.type === 'House' || b.type === 'TeaGarden' || b.type === 'SakuraGarden') && isNearKoiPond(b)).length;
    const teaIncome = teaGardenCount + (edict === 'way_of_tea' ? 1 : 0);
    const basePrestige = 8 + (ownedCount * 3) + (houseCount * 3) + (sakuraCount * 14) + (teaGardenCount * 6) + (shrineCount * 5) + (totalForts * 2) + (koiBonusCount * 6);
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
    return 80 + ((level - 1) * 35);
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
