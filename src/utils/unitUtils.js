
// Unit creation and management utilities

import { CHARACTERS } from '../data/gameData.js';

export const createUnit = (mbtiKey, isPlayer, idOverride, waStats = {}, isLeader = false, factorMods = {}, level = 1, adjacencyBonuses = {}, captainLevel = 1) => {
  const template = CHARACTERS[mbtiKey];

  if (!template) {
    console.error(`createUnit: Character not found for MBTI ${mbtiKey}`);
    return null;
  }

  // Sentinel Charges logic
  const isGuardian = template.role === 'Guardian';
  const isTokugawa = template.name.includes("Tokugawa");
  const maxSentinelCharges = isGuardian ? (isTokugawa ? 3 : 2) : 0;

  // --- Leveling & Captain Command Scaling ---
  // Hero level grants +6% per level above 1; Captain level grants +5% per level above 1 (player only)
  const levelMultiplier = Math.pow(1.06, Math.max(0, level - 1));
  const captainMultiplier = isPlayer ? (1 + Math.max(0, captainLevel - 1) * 0.05) : 1.0;
  const totalMultiplier = levelMultiplier * captainMultiplier;

  // Calculate base stats (including Wa bonuses and Castle Adjacency bonuses)
  const adjAtk = adjacencyBonuses.atk || 0;
  const adjDef = adjacencyBonuses.def || 0;
  const adjHp = adjacencyBonuses.hp || 0;
  const adjMp = adjacencyBonuses.mp || 0;

  // Apply Multiplier to (Base + Wa + Adj)
  const baseHp = Math.max(10, Math.floor((template.hp + (waStats.hp || 0) + adjHp) * totalMultiplier));
  const baseAtk = Math.max(1, Math.floor((template.atk + (waStats.atk || 0) + adjAtk) * totalMultiplier));
  const baseDef = Math.max(0, Math.floor((template.def + (waStats.def || 0) + adjDef) * totalMultiplier));
  const baseSpd = template.spd;
  const baseMp = Math.max(10, template.mp + adjMp);

  // Apply factor modifications AFTER scaling (environmental Omyo)
  const finalHp = Math.max(10, baseHp + (factorMods.hp || 0));
  const finalAtk = Math.max(1, baseAtk + (factorMods.atk || 0));
  const finalDef = Math.max(0, baseDef + (factorMods.def || 0));
  const finalSpd = Math.max(1, baseSpd + (factorMods.spd || 0));
  const finalMp = Math.max(10, baseMp + (factorMods.mp || 0));

  // Sen no Rikyu Special Logic
  const isRikyu = mbtiKey === 'INFP' && template.name.includes("Rikyu");

  return {
    ...template,
    id: idOverride || `${isPlayer ? 'p' : 'e'}_${Math.random().toString(36).substr(2, 9)}`,
    mbti: mbtiKey,
    level, // Store level
    maxHp: finalHp,
    currentHp: finalHp,
    maxMp: finalMp,
    currentMp: finalMp,
    baseHp: baseHp,
    baseMp: baseMp,
    baseAtk: baseAtk,
    baseDef: baseDef,
    baseSpd: baseSpd,
    atk: finalAtk,
    def: finalDef,
    spd: finalSpd,
    isPlayer,
    isLeader,
    isDemonLord: false,
    isGuarding: false,
    isSentinel: false,
    maxSentinelCharges,
    currentSentinelCharges: maxSentinelCharges,
    hasHyped: false,
    status: null,
    buffs: [],
    totalDmgDealt: 0,
    anim: null,
    isChanting: false,
    factorMods,
    cooldowns: {},
    shield: 0,
    regen: 0,
    isDead: false,
    // Special Flags
    isRikyu,
    teaLeavesGenerated: 0
  };
};

export const getEffectiveStats = (unit) => {
  if (!unit || unit.currentHp === undefined || unit.maxHp === undefined) {
    console.error('getEffectiveStats called with invalid unit:', unit);
    // Return default stats to prevent crash
    return { atk: 0, def: 0, spd: 0, hp: 0, mp: 0 };
  }
  const hpRatio = unit.currentHp / unit.maxHp;
  let multiplier = 0.5 + (0.5 * hpRatio);

  const isPerceiver = unit.mbti.endsWith('P');
  const isBerserker = unit.name.includes("Sanada");

  if (isBerserker) {
    multiplier = 1.0 + (0.5 * (1 - hpRatio));
  } else if (isPerceiver) {
    multiplier = 0.8 + (0.2 * hpRatio);
  }

  let def = Math.floor(unit.def * multiplier);

  if (unit.isSentinel) {
    def = Math.floor(def * 0.5);
  }

  return {
    atk: Math.floor(unit.atk * multiplier),
    def: def,
    spd: unit.spd,
    multiplier
  };
};
