
// Economy Module - Handles persistent campaign notices
// Income, Upkeep, Stability, Stamina, Wa Decay

import { CHARACTERS } from '../data/gameData.js';
import { getWaLevel } from './profile.js';

// Configuration
const INCOME_PER_NODE = 10;
const SHRINE_UPKEEP = 5;
const CAPTAIN_UPKEEP_PER_LEVEL = 0.5;
const STAMINA_RECOVERY_REST = 10;
const STAMINA_RECOVERY_SHRINE = 20;
const WA_DECAY_CHANCE = 0.1; // 10% chance per turn to decay a relation
const WA_DECAY_AMOUNT = 1;
const INVASION_CHANCE_BASE = 0.05; // 5% chance per hostile neighbor

export const processTurn = (state) => {
    const { resources, heroStats, conquest, castle, relations, placedUnits } = state;
    let newResources = { ...resources };
    let newConquest = { ...conquest };
    let newHeroStats = { ...heroStats };
    let newRelations = { ...relations };
    const notifications = [];

    // 1. Income (Koku)
    const ownedNodesCount = conquest.nodes.filter(n => n.status === 'owned').length;
    // Base income + node income
    const grossIncome = 50 + (ownedNodesCount * INCOME_PER_NODE);

    // Calculate Multipliers from Shrines
    const shrineCount = castle.buildings.filter(b => b.type === 'Shrine').length;
    const shrineMultiplier = 1 + (shrineCount * 0.1); // +10% per shrine

    const finalIncome = Math.floor(grossIncome * shrineMultiplier);

    // 2. Upkeep
    const captainCost = Math.floor(conquest.captainLevel * CAPTAIN_UPKEEP_PER_LEVEL * ownedNodesCount); // Cost per node or global? Let's say global for now to keep it simple, or maybe per node? 
    // Plan said: "Deduct koku for Captains and Shrines"
    // Let's assume Captain Level applies to all nodes, so upkeep is proportional to nodes * level
    const totalCaptainCost = Math.floor(ownedNodesCount * conquest.captainLevel * 0.2);
    const totalShrineCost = shrineCount * SHRINE_UPKEEP;

    const totalUpkeep = totalCaptainCost + totalShrineCost;
    const netIncome = finalIncome - totalUpkeep;

    newResources.koku = (newResources.koku || 0) + netIncome;

    notifications.push(`Turn Report: Income ${finalIncome} - Upkeep ${totalUpkeep} = ${netIncome} Koku.`);

    // 3. Stability Check
    if (newResources.koku < 0) {
        newConquest.stability = Math.max(0, newConquest.stability - 10);
        notifications.push("Stability decreased due to deficit!");

        // Risk of Ikki (Revolt)
        if (Math.random() < 0.3) { // 30% chance if broke
            const ownedNodes = newConquest.nodes.filter(n => n.status === 'owned');
            if (ownedNodes.length > 0) {
                const victimIndex = Math.floor(Math.random() * ownedNodes.length);
                ownedNodes[victimIndex].status = 'revolting';
                notifications.push(`Revolt! Uprising in ${ownedNodes[victimIndex].name || 'a province'}!`);
            }
        }
    } else {
        // Recover stability slowly if solvent
        newConquest.stability = Math.min(100, newConquest.stability + 1);
    }

    // 4. Stamina Recovery
    // Identify deployed heroes from state (passed in placedUnits are strictly "current squad", but we need to track all)
    // Actually, 'processTurn' usually happens AFTER a battle or manually advancing time.
    // We assume 'placedUnits' passed here are the ones who JUST fought (consumed stamina). 
    // But wait, processTurn usually implies "End of Month/Turn".

    const deployedIds = new Set(placedUnits.map(u => u.mbti));

    Object.keys(CHARACTERS).forEach(mbti => {
        // Initialize stats if missing
        if (!newHeroStats[mbti]) newHeroStats[mbti] = { level: 1, exp: 0, stamina: 100 };

        if (deployedIds.has(mbti)) {
            // They just fought/deployed? Or are they currently in the squad?
            // Assuming processTurn is "Advance Time":
            // Deployed units DO NOT recover stamina (or recover less).
            // Undeployed units recover.

            // If this trigger follows a battle, stamina reduction happened elsewhere.
            // If this is "Wait/Train", everyone recovers.
            // Let's assume this is "Economy Phase -> Next Month".
            // Everyone recovers some.
        }

        let recovery = STAMINA_RECOVERY_REST;

        // Shrine Bonus (Check if hero is Spiritual - NF types?)
        const isSpiritual = ['INFJ', 'INFP', 'ENFJ', 'ENFP'].includes(mbti);
        // Determine if adjacent to Shrine?
        // For now, simpler: Global Shrine bonus if Spiritual
        if (isSpiritual && shrineCount > 0) {
            recovery = STAMINA_RECOVERY_SHRINE;
        }

        newHeroStats[mbti].stamina = Math.min(100, newHeroStats[mbti].stamina + recovery);
    });

    // 5. Wa Decay
    Object.keys(newRelations.scores).forEach(key => {
        if (Math.random() < WA_DECAY_CHANCE) {
            // Don't decay if "Native Good Wa" (e.g. historical friends)? 
            // For now just decay everything slightly
            newRelations.scores[key] = Math.max(0, newRelations.scores[key] - WA_DECAY_AMOUNT);
        }
    });

    // 6. Invasion Logic
    // Check border nodes (owned nodes with hostile neighbors)
    // This requires the node map structure.

    return {
        resources: newResources,
        conquest: newConquest,
        heroStats: newHeroStats,
        relations: newRelations,
        notifications
    };
};

export const checkStability = (conquest) => {
    return conquest.stability < 30; // Crisis threshold
};

export const canBuild = (type, resources) => {
    const costs = {
        'Shrine': { gold: 500, koku: 100 },
        'TeaHouse': { gold: 300, koku: 50 },
        'House': { gold: 100, koku: 0 }
    };
    const cost = costs[type];
    if (!cost) return false;
    return resources.gold >= cost.gold && resources.koku >= cost.koku;
};
