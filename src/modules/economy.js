
// Economy Module - Handles persistent campaign economy, castle bonuses, and hero progression

import { CHARACTERS } from '../data/gameData.js';
import { getRelationScore, getWaLevel } from './profile.js';

// Building costs
export const BUILDING_COSTS = {
    House: { gold: 0, koku: 0 },
    Shrine: { gold: 80, koku: 40 },
    TeaHouse: { gold: 150, koku: 50 }
};

export const SHRINE_UPKEEP_KOKU = 5;

// Calculate turn income from owned provinces, tax rate, and castle shrines
export const calculateTurnIncome = (conquest = {}, castle = {}) => {
    const ownedCount = (conquest.nodes || []).filter(n => n.status === 'owned').length;
    const shrineCount = (castle.buildings || []).filter(b => b.type === 'Shrine').length;
    const taxRate = conquest.taxRate || 1.0;

    const baseKoku = 30 + (ownedCount * 15);
    const grossKoku = Math.floor(baseKoku * taxRate * (1 + shrineCount * 0.10));
    const shrineUpkeep = shrineCount * SHRINE_UPKEEP_KOKU;
    const kokuIncome = Math.max(0, grossKoku - shrineUpkeep);

    const baseGold = 10 + (ownedCount * 5);
    const goldIncome = Math.floor(baseGold * (1 + shrineCount * 0.05));

    return {
        ownedCount,
        shrineCount,
        taxRate,
        grossKoku,
        shrineUpkeep,
        kokuIncome,
        goldIncome
    };
};

// Compute combat stat bonuses for every housed hero from Castle Grid adjacency & Wa relations
export const computeCastleAdjacencyBonuses = (castle = {}, relations = { scores: {} }) => {
    const bonuses = {};
    const buildings = castle.buildings || [];
    const houses = buildings.filter(b => b.type === 'House' && b.id);

    houses.forEach(house => {
        const mbti = house.id;
        const statBonus = { hp: 0, atk: 0, def: 0, mp: 0, goodLinks: 0, neutralLinks: 0, badLinks: 0, shrineLinks: 0 };

        buildings.forEach(other => {
            if (other === house) return;
            const dist = Math.abs(house.x - other.x) + Math.abs(house.y - other.y);
            if (dist !== 1) return;

            if (other.type === 'House' && other.id) {
                const score = getRelationScore(relations, mbti, other.id);
                const level = getWaLevel(score);
                if (level === 'GOOD') {
                    statBonus.hp += 12;
                    statBonus.atk += 4;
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
                const isSpiritual = ['INFJ', 'INFP', 'ENFJ', 'ENFP'].includes(mbti);
                statBonus.hp += 12;
                statBonus.def += 3;
                statBonus.mp += 10;
                if (isSpiritual) statBonus.atk += 4;
                statBonus.shrineLinks += 1;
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

// Grant EXP to a list of hero MBTIs, returning updated heroStats and level-up report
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
    const { resources, heroStats, conquest, castle, relations } = state;
    const income = calculateTurnIncome(conquest, castle);
    const newResources = {
        ...resources,
        koku: (resources.koku || 0) + income.kokuIncome,
        gold: (resources.gold || 0) + income.goldIncome
    };
    const newConquest = {
        ...conquest,
        stability: Math.min(100, (conquest.stability ?? 100) + ((conquest.taxRate || 1.0) <= 1.0 ? 3 : 0))
    };
    const notifications = [
        `Turn Report: +${income.kokuIncome} Koku, +${income.goldIncome} Gold.`
    ];
    return {
        resources: newResources,
        conquest: newConquest,
        heroStats: { ...heroStats },
        relations: { ...relations },
        notifications
    };
};
