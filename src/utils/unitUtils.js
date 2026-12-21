
// Unit creation and management utilities

import { CHARACTERS, getPureMBTI } from '../data/gameData.js';

export const createUnit = (mbtiKey, isPlayer, idOverride, waStats = {}, isLeader = false, factorMods = {}, level = 1, adjacencyBonuses = {}, captainLevel = 1, omyoPortfolioMultiplier = 1.0) => {
  const template = CHARACTERS[mbtiKey];

  if (!template) {
    console.error(`createUnit: Character not found for MBTI ${mbtiKey}`);
    return null;
  }

  // Sentinel Charges logic
  const isGuardian = template.role === 'Guardian';
  const isTokugawa = template.name.includes("Tokugawa") || template.name.includes("Honda");
  const maxSentinelCharges = isGuardian ? (isTokugawa ? 3 : 2) : 0;

  // --- Leveling, Captain Command & Compounded Omyo Portfolio Scaling ---
  const levelMultiplier = Math.pow(1.06, Math.max(0, level - 1));
  const captainMultiplier = isPlayer ? (1 + Math.max(0, captainLevel - 1) * 0.05) : 1.0;
  // Compounding Omyo portfolio bonus applies gently and meaningfully in the long run (clamped 0.85x .. 1.55x)
  const portfolioMult = isPlayer ? Math.max(0.85, Math.min(1.55, omyoPortfolioMultiplier || 1.0)) : 1.0;
  const totalMultiplier = levelMultiplier * captainMultiplier * portfolioMult;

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

  // Apply factor modifications AFTER scaling (decisive environmental Omyo field resonance, safely bounded -45%..+65%)
  const clampOmyo = (base, delta, minFloor) => {
    const lo = Math.max(minFloor, Math.floor(base * 0.55));
    const hi = Math.max(minFloor, Math.ceil(base * 1.65));
    return Math.max(lo, Math.min(hi, base + delta));
  };
  const finalHp = clampOmyo(baseHp, factorMods.hp || 0, 25);
  const finalAtk = clampOmyo(baseAtk, factorMods.atk || 0, 4);
  const finalDef = clampOmyo(baseDef, factorMods.def || 0, 1);
  const finalSpd = clampOmyo(baseSpd, factorMods.spd || 0, 4);
  const finalMp = Math.max(10, Math.min(Math.ceil(baseMp * 1.6), baseMp + (factorMods.mp || 0)));

  // Sen no Rikyu Special Logic
  const isRikyu = mbtiKey === 'INFP' && template.name.includes("Rikyu");

  return {
    ...template,
    id: idOverride || `${isPlayer ? 'p' : 'e'}_${Math.random().toString(36).substr(2, 9)}`,
    mbti: mbtiKey,
    pureMbti: getPureMBTI(mbtiKey),
    level,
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
    chanceStepsThisTurn: 0,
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
    isRikyu,
    teaLeavesGenerated: 0
  };
};

export const getEffectiveStats = (unit) => {
  if (!unit || unit.currentHp === undefined || unit.maxHp === undefined) {
    console.error('getEffectiveStats called with invalid unit:', unit);
    return { atk: 0, def: 0, spd: 0, hp: 0, mp: 0 };
  }
  const hpRatio = unit.currentHp / Math.max(1, unit.maxHp);
  // Gentle wounded curve (85%-100%) so late-battle fights stay snappy instead of stalling!
  let multiplier = 0.85 + (0.15 * hpRatio);

  const pureMbti = getPureMBTI(unit.mbti);
  const isPerceiver = pureMbti.endsWith('P');
  const isBerserker = unit.name.includes("Sanada") || unit.name.includes("Shimazu");

  if (isBerserker) {
    multiplier = 1.0 + (0.45 * (1 - hpRatio));
  } else if (isPerceiver) {
    multiplier = 0.92 + (0.08 * hpRatio);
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
