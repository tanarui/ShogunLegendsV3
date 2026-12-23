// Battle utilities - damage calculation, skill targeting & previews, guard, Wa Link-Up, and Web Audio SFX

import { getEffectiveStats } from './unitUtils.js';
import { getRelationScore, getWaLevel } from '../modules/profile.js';
import { playSoundFx } from './soundFx.js';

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
        case "Bandit Barricade":
        case "Wooden Wall":
        case "Field Ration":
            return 'all_allies';
        case "Great Peace":
        case "Kamakura Law":
            return 'self';
        case "Honno-ji Fire":
        case "Teakettle Blast":
        case "Water Siege":
        case "Wildfire Ambush":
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
        deterministic = false,
        minRoll = false
    } = options;

    const actorStats = getEffectiveStats(attacker);
    const targetStats = getEffectiveStats(target);

    let rawDmg;
    if (flatDamage !== null) {
        rawDmg = flatDamage;
    } else {
        const variance = minRoll ? 0.92 : (deterministic ? 1.0 : (0.92 + Math.random() * 0.16));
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
        rawDmg *= 0.6;
    } else if (protectedByGuard) {
        rawDmg *= 0.7;
    }

    // Critical hit
    const isCrit = guaranteedCrit || (!deterministic && Math.random() < 0.14);
    if (isCrit && flatDamage === null) {
        rawDmg *= 1.5;
    }

    const finalDamage = Math.max(6, Math.floor(rawDmg));

    return {
        damage: finalDamage,
        isCrit,
        protectedByGuard
    };
};

// Deterministic preview for single-target Skills so UnitCard shows exact ~DMG / KILL / STUN / HEAL badges!
export const estimateSkillPreview = (attacker, target, allUnits = [], lang = 'en') => {
    if (!attacker || !target) return null;
    const isJa = lang === 'ja';
    const skillName = attacker.skillName;
    const mode = getSkillTargetMode(skillName);

    if (mode === 'ally') {
        const healAmt = Math.max(38, Math.floor(target.maxHp * 0.36));
        return {
            kind: 'heal',
            amount: healAmt,
            label: isJa
                ? `💚 回復+${healAmt}${skillName === 'Shield of Sendai' ? ' 防御↑' : ''}`
                : `💚 +${healAmt} HP${skillName === 'Shield of Sendai' ? ' +DEF' : ''}`,
            wouldKill: false
        };
    }

    if (mode !== 'enemy') return null;

    let dmg = 0;
    let extraTag = '';

    if (skillName === "Tenka Fubu" || skillName === "Satsuma Charge") {
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: skillName === "Satsuma Charge" ? 1.9 : 1.8, isSkill: true, deterministic: true }).damage;
    } else if (skillName === "Thunder Cut") {
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: 1.75, isSkill: true, deterministic: true }).damage;
    } else if (skillName === "Tonbogiri") {
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: 1.7, isSkill: true, deterministic: true }).damage;
    } else if (skillName === "Dragon Roar") {
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: 1.45, isSkill: true, deterministic: true }).damage;
        extraTag = isJa ? ' 防御↓' : ' -DEF';
    } else if (skillName === "Death Charge") {
        const missingRatio = 1 - (attacker.currentHp / Math.max(1, attacker.maxHp));
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: 1.4 + (missingRatio * 1.1), isSkill: true, deterministic: true }).damage;
    } else if (skillName === "Two Heavens" || skillName === "Crimson Spear") {
        const hitMult = skillName === "Crimson Spear" ? 0.75 : 0.8;
        const perHit = calculateDamage(attacker, target, allUnits, { multiplier: hitMult, isSkill: true, deterministic: true }).damage;
        dmg = perHit * 2;
        extraTag = ` (${perHit}×2)`;
    } else if (skillName === "Bishamonten" || skillName === "Loyal Insight") {
        const mult = skillName === "Loyal Insight" ? 1.9 : 2.0;
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: mult, ignoreDefRatio: 1.0, isSkill: true, deterministic: true }).damage;
        extraTag = skillName === "Loyal Insight" ? (isJa ? ' +回復' : ' +HEAL') : (isJa ? ' 防御無視' : ' HOLY');
    } else if (skillName === "Assassinate" || skillName === "Phantom Veil") {
        const isPhantom = skillName === "Phantom Veil";
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: isPhantom ? 1.6 : 1.5, ignoreDefRatio: 0.5, guaranteedCrit: !isPhantom, isSkill: true, deterministic: true }).damage;
        extraTag = isPhantom ? '' : (isJa ? ' 会心！' : ' CRIT');
    } else if (skillName === "Eight Gates" || skillName === "Life-Giving Sword") {
        const mult = skillName === "Life-Giving Sword" ? 1.5 : 0.9;
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: mult, isSkill: true, deterministic: true }).damage;
        extraTag = isJa ? ' ⚡気絶' : ' ⚡STUN';
    } else if (skillName === "Mountain Cleave") {
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: 1.75, isSkill: true, deterministic: true }).damage;
    } else if (skillName === "Shadow Snatch") {
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: 1.6, ignoreDefRatio: 0.5, isSkill: true, deterministic: true }).damage;
    } else if (skillName === "Rockfall Smash") {
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: 1.55, isSkill: true, deterministic: true }).damage;
    } else if (skillName === "Ashigaru Charge") {
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: 1.45, isSkill: true, deterministic: true }).damage;
    } else if (skillName === "Pike Volley") {
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: 1.4, isSkill: true, deterministic: true }).damage;
    } else if (skillName === "Quick Thrust") {
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: 1.35, isSkill: true, deterministic: true }).damage;
    } else {
        dmg = calculateDamage(attacker, target, allUnits, { multiplier: 1.4, isSkill: true, deterministic: true }).damage;
    }

    const wouldKill = (target.currentHp - dmg) <= 0;
    return {
        kind: 'damage',
        amount: dmg,
        wouldKill,
        label: wouldKill
            ? (isJa ? `撃破！（約${dmg}）` : `KILL (~${dmg})`)
            : (isJa ? `奥義（約${dmg}${extraTag}）` : `SKILL (~${dmg}${extraTag})`)
    };
};

// Trigger synthesized Web Audio SFX
export const triggerSound = (soundType) => {
    playSoundFx(soundType);
};
