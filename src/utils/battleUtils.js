// Battle utilities - damage calculation, skill targeting, guard & Wa Link-Up helpers

import { getEffectiveStats } from './unitUtils.js';
import { getRelationScore, getWaLevel } from '../modules/profile.js';

// Determine targeting mode for every hero skill (all 32 heroes + bosses)
export const getSkillTargetMode = (skillName) => {
    switch (skillName) {
        case "Sunomata":
        case "Furinkazan":
        case "Matsuri Beat":
        case "Supply Lines":
        case "Wabi-Sabi":
        case "Shikoku Rally":
        case "Red Guard Vow":
        case "Three Arrows":
        case "Odawara Wall":
        case "Azai Blessing":
        case "Graceful Prayer":
            return 'all_allies';
        case "Great Peace":
        case "Kamakura Law":
            return 'self';
        case "Honno-ji Fire":
        case "Teakettle Blast":
        case "Water Siege":
        case "Make America Great Again":
            return 'all_enemies';
        case "Mother's Love":
        case "Shield of Sendai":
            return 'ally';
        case "Guard Protocol":
            return 'passive';
        default:
            return 'enemy';
    }
};

// Find a living teammate with GOOD Wa (61+) to trigger a Gundam-Eternal-style Wa Link-Up Support Attack!
// Prioritizes adjacent squadmates first, then any bonded squadmate on the battlefield.
export const findWaSupportPartner = (attacker, allUnits = [], relations = { scores: {} }) => {
    if (!attacker || !attacker.mbti) return null;
    const allies = allUnits.filter(u => u.isPlayer === attacker.isPlayer);
    const idx = allies.findIndex(u => u.id === attacker.id);
    if (idx === -1) return null;

    let bestPartner = null;
    let bestWeight = 0;

    allies.forEach((ally, aIdx) => {
        if (!ally || ally.id === attacker.id || ally.isDead || ally.currentHp <= 0 || ally.status === 'stun') return;
        const score = getRelationScore(relations, attacker.mbti, ally.mbti);
        if (getWaLevel(score) === 'GOOD') {
            const isAdj = Math.abs(aIdx - idx) === 1;
            const weight = score + (isAdj ? 25 : 0);
            if (weight > bestWeight) {
                bestWeight = weight;
                bestPartner = ally;
            }
        }
    });
    return bestPartner;
};

// Check if a unit is protected by an adjacent guarding Guardian on their team
export const isProtectedByGuard = (target, allUnits = []) => {
    if (!target || target.isGuarding || target.currentHp <= 0 || target.isDead) return false;
    const allies = allUnits.filter(u => u.isPlayer === target.isPlayer);
    const idx = allies.findIndex(u => u.id === target.id);
    if (idx === -1) return false;
    const left = idx > 0 ? allies[idx - 1] : null;
    const right = idx < allies.length - 1 ? allies[idx + 1] : null;
    return Boolean(
        (left && left.isGuarding && left.role === 'Guardian' && left.currentHp > 0 && !left.isDead) ||
        (right && right.isGuarding && right.role === 'Guardian' && right.currentHp > 0 && !right.isDead)
    );
};

// Calculate damage based on effective attacker and target stats, roles, and guard states
export const calculateDamage = (attacker, target, allUnits = [], options = {}) => {
    const {
        multiplier = 1.0,
        ignoreDefRatio = 0,
        isSkill = false,
        guaranteedCrit = false,
        flatDamage = null,
        deterministic = false
    } = options;

    const actorStats = getEffectiveStats(attacker);
    const targetStats = getEffectiveStats(target);

    let rawDmg;
    if (flatDamage !== null) {
        rawDmg = flatDamage;
    } else {
        const variance = deterministic ? 1.0 : (0.92 + Math.random() * 0.16);
        const effDef = targetStats.def * (1 - ignoreDefRatio);
        rawDmg = (actorStats.atk * multiplier * variance) - (effDef * 0.4);
    }

    // Role-based multipliers (apply to normal attacks and physical skills)
    if (flatDamage === null) {
        if (target.role === 'Duelist' && (attacker.role === 'Guardian' || attacker.role === 'Tactician')) {
            rawDmg *= 1.5;
        }
        if (attacker.role === 'Duelist' && target.role === 'Warlord') {
            rawDmg *= 0.7;
        }
    }

    // Guard / adjacent protection reductions
    const protectedByGuard = !isSkill && isProtectedByGuard(target, allUnits);
    if (target.isSentinel) {
        // Sentinel already halves DEF in getEffectiveStats and takes full hit to protect allies
    } else if (target.isGuarding && flatDamage === null) {
        rawDmg *= 0.5;
    } else if (protectedByGuard) {
        rawDmg *= 0.6;
    }

    // Critical hit
    const isCrit = guaranteedCrit || (!deterministic && Math.random() < 0.12);
    if (isCrit && flatDamage === null) {
        rawDmg *= 1.5;
    }

    const finalDamage = Math.max(1, Math.floor(rawDmg));

    return {
        damage: finalDamage,
        isCrit,
        protectedByGuard
    };
};

// Trigger sound effects (stub for now - requires audio implementation)
export const triggerSound = (soundType) => {
    // Future implementation could use Web Audio API or HTML5 audio
};
