// Stat-Driven RPG Battle Simulator for Conquest Quick Battle, Omyo Council Auto-Conquest,
// and honest tactical previews. Uses the EXACT same unit stats, skills, Omyo field resonance,
// Wa Link-Ups, Guardian cover, Chance Steps, and Battle Climax rules as live battles!

import { CHARACTERS, PLAYABLE_HERO_KEYS, CLAN_ROSTERS, COMMONER_RANDOM_NAMES, COMMONER_ROLE_PREFIX } from '../data/gameData.js';
import { MAP_NODES, getNodeTier, getActiveMapNodes } from '../data/mapData.js';
import { createUnit, getEffectiveStats } from '../utils/unitUtils.js';
import { calculateDamage, getSkillTargetMode, findWaSupportPartner } from '../utils/battleUtils.js';
import { shuffleArray, getWaBonus, getFactorScoresFromMBTI } from '../utils/gameUtils.js';
import { applyFactorReturns, generateFactorReturns, getNodeEffectiveReturns } from './factorReturns.js';
import { computeCastleAdjacencyBonuses } from './economy.js';

const HEAL_SKILLS = new Set([
  "Supply Lines", "Mother's Love", "Wabi-Sabi", "Kamakura Law",
  "Azai Blessing", "Shield of Sendai", "Graceful Prayer", "Red Guard Vow", "Field Ration"
]);

const BUFF_SKILLS = new Set([
  "Sunomata", "Furinkazan", "Matsuri Beat", "Shikoku Rally",
  "Three Arrows", "Odawara Wall", "Red Guard Vow", "Bandit Barricade", "Wooden Wall", "Great Peace"
]);

const AOE_OFFENSE_SKILLS = new Set([
  "Honno-ji Fire", "Teakettle Blast", "Water Siege", "Wildfire Ambush", "Make America Great Again"
]);

// Pick 5 unique enemy unit keys tailored to the province/clan
export const pickEnemyRosterKeys = (nodeStatus = 'hostile', playerSquadKeys = [], allowGenericCommoners = true, deterministic = false) => {
  const orderFn = deterministic ? (arr) => [...arr] : shuffleArray;
  if (nodeStatus === 'rogue') {
    return orderFn([...CLAN_ROSTERS.rogue]).slice(0, 5);
  }
  if (nodeStatus === 'hostile' && allowGenericCommoners) {
    return orderFn([...CLAN_ROSTERS.hostile]).slice(0, 5);
  }
  const playerSet = new Set(playerSquadKeys);
  const baseRoster = (nodeStatus !== 'hostile' && CLAN_ROSTERS[nodeStatus]) ? CLAN_ROSTERS[nodeStatus] : PLAYABLE_HERO_KEYS;
  const preferred = orderFn(baseRoster.filter(k => !playerSet.has(k)));
  const fallbackDaimyos = orderFn(PLAYABLE_HERO_KEYS.filter(k => k.includes('_2') && !playerSet.has(k) && !preferred.includes(k)));
  const fallbackAll = orderFn(PLAYABLE_HERO_KEYS.filter(k => !playerSet.has(k) && !preferred.includes(k) && !fallbackDaimyos.includes(k)));
  return [...preferred, ...fallbackDaimyos, ...fallbackAll].slice(0, 5);
};

// Assign randomized common Japanese names to generic commoner garrison units (unattended red lands)
export const attachRandomCommonerNames = (enemyUnits) => {
  const pickedNames = shuffleArray([...COMMONER_RANDOM_NAMES]);
  return enemyUnits.map((u, idx) => {
    if (!u?.mbti?.startsWith('COMMONER_')) return u;
    const nm = pickedNames[idx % pickedNames.length];
    const pref = COMMONER_ROLE_PREFIX[u.mbti] || { en: 'Ashigaru', ja: '足軽' };
    return {
      ...u,
      name: `${pref.en} ${nm.en}`,
      customName: `${pref.en} ${nm.en}`,
      customJaName: `${pref.ja}・${nm.ja}`,
      customShortName: nm.en,
      customShortJaName: nm.ja
    };
  });
};

// Compute balanced enemy level and stat scale for a Conquest province node
// Includes:
// - Late-Game AI Catch-Up when player holds majority (50%+, 65%+, 80%+) of the map!
// - Super Hard Mode (Shura) bonus scaling & Omyo Hedge!
// - Secret Extra Map (Trump & Droids) fortress scaling!
export const getProvinceEnemyScaling = (node, conquest = {}) => {
  const tier = getNodeTier(node, conquest?.nodeTiers);
  const status = node?.status || 'hostile';
  const isRogue = status === 'rogue';
  const isHostileCommoner = status === 'hostile';
  const isRivalClan = status.startsWith('ai_');
  const isSecretBoss = Boolean(node?.isSecretBoss || node?.id === 'trump_citadel');
  const isExtraMap = conquest?.mapMode === 'trump_extra';
  const isSuperHard = conquest?.difficulty === 'super_hard';
  const gameTime = conquest?.gameTime || 0;
  const rogueLv = conquest?.rogueLevels?.[node?.id] || Math.max(1, Math.min(6, tier));
  const isCoalition = Boolean(!isRogue && conquest?.coalitionActive && (isRivalClan || isExtraMap));

  // Late-game player dominance catch-up (prevents runaway effortless late-game sweeps!)
  const activeMap = getActiveMapNodes(conquest);
  const ownedCount = (conquest?.nodes || []).filter(n => n.status === 'owned').length;
  const playerShare = activeMap.length > 0 ? (ownedCount / activeMap.length) : 0;

  let dominanceLvBonus = 0;
  let dominanceStatMult = 1.0;
  let omyoHedgeRatio = 0; // 0 = normal, 0.5 = halve negative Omyo, 1.0 = full Omyo Hedge!

  if (!isExtraMap) {
    if (playerShare >= 0.80) {
      dominanceLvBonus = 3;
      dominanceStatMult = 1.38;
      omyoHedgeRatio = 1.0;
    } else if (playerShare >= 0.65) {
      dominanceLvBonus = 2;
      dominanceStatMult = 1.24;
      omyoHedgeRatio = 0.65;
    } else if (playerShare >= 0.50) {
      dominanceLvBonus = 1;
      dominanceStatMult = 1.12;
      omyoHedgeRatio = 0.35;
    }
  }

  if (isSuperHard) {
    dominanceLvBonus += 2;
    dominanceStatMult *= 1.26;
    omyoHedgeRatio = 1.0;
  }

  // Rival clans gradually train their generals over long campaigns
  const rivalTimeLv = isRivalClan ? Math.floor(gameTime / 8) : 0;
  const enemyLevel = isSecretBoss
    ? Math.max(8, 8 + (isSuperHard ? 3 : 0))
    : isExtraMap
      ? Math.max(4, tier + 2 + (isSuperHard ? 2 : 0))
      : isRogue
        ? Math.max(2, rogueLv + 1 + Math.floor(dominanceLvBonus / 2))
        : isHostileCommoner
          ? Math.max(1, tier + Math.floor(dominanceLvBonus / 2))
          : Math.max(1, Math.min(14, tier + rivalTimeLv + (isCoalition ? 1 : 0) + dominanceLvBonus));

  const baseStatScale = isSecretBoss
    ? (isSuperHard ? 1.25 : 1.0)
    : isExtraMap
      ? (0.98 + (tier * 0.055)) * (isSuperHard ? 1.22 : 1.0)
      : isRogue
        ? (0.875 + (rogueLv * 0.041)) * (1 + (dominanceStatMult - 1) * 0.55)
        : isHostileCommoner
          ? (0.915 + (tier * 0.051)) * (1 + (dominanceStatMult - 1) * 0.55)
          : ((0.88 + (tier * 0.042) + Math.min(0.20, gameTime * 0.0065)) * (isCoalition ? 1.12 : 1.0) * dominanceStatMult);

  return {
    tier,
    status,
    isRogue,
    isHostileCommoner,
    isRivalClan,
    isCoalition,
    isSecretBoss,
    isExtraMap,
    isSuperHard,
    playerShare,
    omyoHedgeRatio,
    enemyLevel,
    statScale: baseStatScale
  };
};

// Construct Player Battle Units with all persistent Campaign bonuses
export const buildCampaignPlayerUnits = ({
  placedUnits = [],
  leaderMBTI,
  returns,
  castle = { buildings: [] },
  relations = { scores: {} },
  heroStats = {},
  conquest = {},
  omyoState = null,
  applyCampaignBonuses = true,
  fortBonusDef = 0
}) => {
  const sortedTeam = [...placedUnits].sort((a, b) => (a.coreX || 0) - (b.coreX || 0));
  const adjBonuses = applyCampaignBonuses
    ? computeCastleAdjacencyBonuses(castle, relations, sortedTeam.map(u => u.mbti))
    : {};
  const capLevel = applyCampaignBonuses ? (conquest.captainLevel || 1) : 1;
  const edictMult = applyCampaignBonuses && conquest.edict === 'standing_army' ? 1.10 : 1.0;
  const portfolioMult = applyCampaignBonuses ? ((omyoState?.portfolioIndex || 1.0) * edictMult) : 1.0;
  const cumIndices = applyCampaignBonuses ? omyoState?.cumulativeIndices : null;

  return sortedTeam.map(u => {
    const wa = getWaBonus(leaderMBTI, u.mbti);
    const heroFactorScores = getFactorScoresFromMBTI(u.mbti);
    const factorMods = returns ? applyFactorReturns(u, returns, heroFactorScores, cumIndices) : {};
    const heroLevel = applyCampaignBonuses ? (heroStats[u.mbti]?.level || 1) : 1;
    const heroAdj = adjBonuses[u.mbti] || {};
    const unit = createUnit(u.mbti, true, null, wa.stats, u.isLeader || u.mbti === leaderMBTI, factorMods, heroLevel, heroAdj, capLevel, portfolioMult);
    if (fortBonusDef > 0) unit.def += fortBonusDef;
    if (unit.role === 'Guardian') unit.isGuarding = true;
    return unit;
  });
};

// Construct Province Defender Units matching live battle spawns
export const buildProvinceEnemyUnits = ({
  node,
  conquest = {},
  returns,
  playerSquadKeys = [],
  deterministic = false
}) => {
  const scaling = getProvinceEnemyScaling(node, conquest);

  // HIDDEN BOSS ENCOUNTER: Donald Trump & 4 Guard Droids at Trump Citadel!
  if (scaling.isSecretBoss) {
    const trump = createUnit('TRUMP', false, 'trump', {}, true, {}, scaling.enemyLevel);
    trump.name = 'Donald Trump';
    trump.isTrump = true;
    trump.isDemonLord = true;
    trump.maxHp = Math.floor(trump.maxHp * (scaling.isSuperHard ? 1.45 : 1.25));
    trump.currentHp = trump.maxHp;
    trump.atk = Math.floor(trump.atk * (scaling.isSuperHard ? 1.15 : 1.0));

    const droids = [0, 1, 2, 3].map((i) => {
      const d = createUnit('DROID', false, `droid_${i}`, {}, false, {}, scaling.enemyLevel);
      d.name = `Droid-${i + 1}`;
      d.isDroid = true;
      d.guardsTrump = true;
      d.isGuarding = true;
      d.maxHp = Math.floor(d.maxHp * (scaling.isSuperHard ? 1.25 : 1.05));
      d.currentHp = d.maxHp;
      return d;
    });

    const bossEnemies = [droids[0], droids[1], trump, droids[2], droids[3]];
    return {
      enemies: bossEnemies,
      enemyKeys: ['DROID', 'DROID', 'TRUMP', 'DROID', 'DROID'],
      scaling
    };
  }

  // SECRET EXTRA MAP FORTRESS GARRISONS: Droid Squads + Elite Guards!
  if (scaling.isExtraMap) {
    const elitePool = pickEnemyRosterKeys('ai_takeda', playerSquadKeys, false, deterministic);
    const isFoundry = node?.id === 'droid_foundry';
    const extraKeys = isFoundry
      ? ['DROID', 'DROID', 'DROID', 'DROID', 'DROID']
      : ['DROID', elitePool[0], 'DROID', elitePool[1], elitePool[2]];

    const extraEnemies = extraKeys.map((k, i) => {
      const heroFactorScores = getFactorScoresFromMBTI(k);
      let factorMods = returns ? applyFactorReturns({ mbti: k }, returns, heroFactorScores) : {};
      // Black Ship tech ignores negative Omyo!
      factorMods = {
        hp: Math.max(0, factorMods.hp || 0),
        atk: Math.max(0, factorMods.atk || 0),
        def: Math.max(0, factorMods.def || 0),
        spd: Math.max(0, factorMods.spd || 0),
        mp: Math.max(0, factorMods.mp || 0)
      };
      const unit = createUnit(k, false, `enemy_${i}`, {}, i === 2, factorMods, scaling.enemyLevel);
      if (k === 'DROID') {
        unit.name = `Cyber Droid-${i + 1}`;
        unit.isDroid = true;
        unit.isGuarding = true;
      }
      unit.maxHp = Math.max(40, Math.floor(unit.maxHp * scaling.statScale));
      unit.currentHp = unit.maxHp;
      unit.atk = Math.max(10, Math.floor(unit.atk * scaling.statScale));
      unit.def = Math.max(2, Math.floor(unit.def * scaling.statScale));
      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });

    return {
      enemies: extraEnemies,
      enemyKeys: extraKeys,
      scaling
    };
  }

  const enemyKeys = pickEnemyRosterKeys(scaling.status, playerSquadKeys, true, deterministic);
  const hedge = scaling.omyoHedgeRatio || 0;

  const rawEnemies = enemyKeys.map((k, i) => {
    const heroFactorScores = getFactorScoresFromMBTI(k);
    let factorMods = returns ? applyFactorReturns({ mbti: k }, returns, heroFactorScores) : {};
    if (hedge > 0) {
      const damp = (v) => (v < 0 ? Math.round(v * (1 - hedge)) : v);
      factorMods = {
        hp: damp(factorMods.hp || 0),
        atk: damp(factorMods.atk || 0),
        def: damp(factorMods.def || 0),
        spd: damp(factorMods.spd || 0),
        mp: damp(factorMods.mp || 0)
      };
    }
    const unit = createUnit(k, false, `enemy_${i}`, {}, i === 2, factorMods, scaling.enemyLevel);

    unit.maxHp = Math.max(20, Math.floor(unit.maxHp * scaling.statScale));
    unit.currentHp = unit.maxHp;
    unit.atk = Math.max(5, Math.floor(unit.atk * scaling.statScale));
    unit.def = Math.max(0, Math.floor(unit.def * scaling.statScale));
    if (scaling.isHostileCommoner && scaling.tier <= 2 && !scaling.isSuperHard) {
      unit.currentMp = Math.min(unit.currentMp, 15);
    }
    if (unit.role === 'Guardian') unit.isGuarding = true;
    return unit;
  });

  return {
    enemies: (scaling.isHostileCommoner && !deterministic) ? attachRandomCommonerNames(rawEnemies) : rawEnemies,
    enemyKeys,
    scaling
  };
};

// Compute total combat power metric of a battle squad
export const computeSquadCombatPower = (team = []) => {
  return Math.round(team.reduce((sum, u) => {
    if (!u) return sum;
    return sum + (u.atk || 0) * 1.4 + (u.def || 0) * 1.15 + (u.spd || 0) * 1.25 + (u.maxHp || 0) * 0.28 + (u.maxMp || 0) * 0.12;
  }, 0));
};

// Full turn-by-turn RPG combat simulation mirroring useBattleLogic.js
export const simulateBattle = (playerUnits = [], enemyUnits = [], relations = { scores: {} }, options = {}) => {
  const { deterministic = false, maxRounds = 18 } = options;

  const units = [
    ...playerUnits.map((u, idx) => ({ ...u, id: u.id || `sim_p_${idx}`, buffs: [...(u.buffs || [])] })),
    ...enemyUnits.map((u, idx) => ({ ...u, id: u.id || `sim_e_${idx}`, buffs: [...(u.buffs || [])] }))
  ];

  const startPlayerPower = computeSquadCombatPower(playerUnits);
  const startEnemyPower = computeSquadCombatPower(enemyUnits);
  const startPlayerHp = Math.max(1, playerUnits.reduce((s, u) => s + (u.maxHp || 0), 0));
  const startEnemyHp = Math.max(1, enemyUnits.reduce((s, u) => s + (u.maxHp || 0), 0));

  const capDef = (u, add) => Math.min(Math.ceil((u.baseDef || u.def || 10) * 1.45) + 8, (u.def || 0) + add);

  const applyHit = (attacker, target, rawDmg) => {
    if (!target || target.isDead || target.currentHp <= 0) return { damage: 0, killed: false };
    const dmg = Math.max(0, Math.floor(rawDmg));
    target.currentHp = Math.max(0, target.currentHp - dmg);
    attacker.totalDmgDealt = (attacker.totalDmgDealt || 0) + dmg;
    const killed = target.currentHp <= 0;
    if (killed) {
      target.isDead = true;
      if (target.isLeader) {
        units.forEach(u => {
          if (u.isPlayer === target.isPlayer && !u.isDead && u.currentHp > 0) {
            u.atk = Math.max(1, Math.floor(u.atk * 0.85));
            u.def = Math.max(0, Math.floor(u.def * 0.85));
          }
        });
      }
    }
    return { damage: dmg, killed };
  };

  const tryWaFollowUp = (attacker, target) => {
    if (!target || target.isDead || target.currentHp <= 0) return false;
    const partner = findWaSupportPartner(attacker, units, relations);
    if (!partner) return false;
    const calc = calculateDamage(partner, target, units, { multiplier: 0.45, isSkill: true, deterministic });
    return applyHit(partner, target, calc.damage).killed;
  };

  const performAction = (actor, roundNum) => {
    if (actor.isDead || actor.currentHp <= 0) return false;
    const opponents = units.filter(u => u.isPlayer !== actor.isPlayer && !u.isDead && u.currentHp > 0);
    const allies = units.filter(u => u.isPlayer === actor.isPlayer && !u.isDead && u.currentHp > 0);
    if (opponents.length === 0) return false;

    const healMult = roundNum >= 7 ? 0.30 : roundNum >= 5 ? 0.50 : 1.0;
    const skillName = actor.skillName;
    const targetMode = getSkillTargetMode(skillName);
    const canUseSkill = targetMode !== 'passive' && (actor.currentMp || 0) >= (actor.skillCost || 0);
    let scoredKill = false;

    // 1. Smart Healing
    const allowHeal = !(allies.length === 1 && roundNum >= 5);
    if (allowHeal && canUseSkill && HEAL_SKILLS.has(skillName)) {
      const injured = allies.filter(u => (u.currentHp / Math.max(1, u.maxHp)) < 0.72);
      if (skillName === "Kamakura Law" && (actor.currentHp / Math.max(1, actor.maxHp)) < 0.70) {
        actor.currentMp -= actor.skillCost;
        const healAmt = Math.max(12, Math.floor(Math.max(30, Math.floor(actor.maxHp * 0.28)) * healMult));
        actor.currentHp = Math.min(actor.maxHp, actor.currentHp + healAmt);
        actor.def = capDef(actor, 5);
        return false;
      } else if (skillName !== "Kamakura Law" && injured.length > 0) {
        actor.currentMp -= actor.skillCost;
        if (skillName === "Mother's Love" || skillName === "Shield of Sendai") {
          const low = [...injured].sort((a, b) => (a.currentHp / a.maxHp) - (b.currentHp / b.maxHp))[0];
          const healAmt = Math.max(14, Math.floor(Math.max(38, Math.floor(low.maxHp * 0.36)) * healMult));
          low.currentHp = Math.min(low.maxHp, low.currentHp + healAmt);
          if (skillName === "Shield of Sendai") low.def = capDef(low, 5);
        } else if (skillName === "Wabi-Sabi" || skillName === "Graceful Prayer") {
          const mpGain = skillName === "Graceful Prayer" ? 18 : 15;
          allies.forEach(a => {
            const hAmt = Math.max(10, Math.floor(Math.max(22, Math.floor(a.maxHp * 0.24)) * healMult));
            a.currentHp = Math.min(a.maxHp, a.currentHp + hAmt);
            a.currentMp = Math.min(a.maxMp || 100, (a.currentMp || 0) + mpGain);
          });
        } else if (skillName === "Red Guard Vow") {
          allies.forEach(a => {
            const hAmt = Math.max(10, Math.floor(Math.max(20, Math.floor(a.maxHp * 0.20)) * healMult));
            a.currentHp = Math.min(a.maxHp, a.currentHp + hAmt);
            a.def = capDef(a, 4);
          });
        } else {
          const pct = skillName === "Azai Blessing" ? 0.30 : (skillName === "Field Ration" ? 0.20 : 0.26);
          const minH = skillName === "Azai Blessing" ? 30 : (skillName === "Field Ration" ? 18 : 26);
          allies.forEach(a => {
            const hAmt = Math.max(10, Math.floor(Math.max(minH, Math.floor(a.maxHp * pct)) * healMult));
            a.currentHp = Math.min(a.maxHp, a.currentHp + hAmt);
          });
        }
        return false;
      }
    }

    // 2. Offensive / Buff Skills
    const useSkillNow = canUseSkill && !HEAL_SKILLS.has(skillName) && (
      deterministic
        ? true
        : Math.random() < (targetMode === 'all_enemies' ? 0.72 : 0.55)
    );

    if (useSkillNow) {
      actor.currentMp -= actor.skillCost;
      if (AOE_OFFENSE_SKILLS.has(skillName)) {
        const eff = getEffectiveStats(actor);
        const baseAoE = skillName === "Honno-ji Fire" ? 24 : 20;
        const aoeDmg = Math.max(baseAoE, Math.floor(baseAoE + eff.atk * 0.65));
        opponents.forEach(e => {
          const res = applyHit(actor, e, aoeDmg);
          if (res.killed) scoredKill = true;
          if (skillName === "Teakettle Blast" && !res.killed) e.def = Math.max(0, e.def - 4);
        });
        return scoredKill;
      }

      if (BUFF_SKILLS.has(skillName)) {
        if (skillName === "Great Peace") {
          actor.def = capDef(actor, 12);
          actor.isGuarding = true;
        } else if (skillName === "Bandit Barricade" || skillName === "Wooden Wall") {
          const dg = skillName === "Wooden Wall" ? 4 : 5;
          allies.forEach(a => { a.def = capDef(a, dg); });
          actor.isGuarding = true;
        } else if (skillName === "Three Arrows") {
          allies.forEach(a => { a.atk += 5; a.def = capDef(a, 5); });
        } else if (skillName === "Shikoku Rally") {
          allies.forEach(a => { a.atk += 5; a.currentMp = Math.min(a.maxMp || 100, (a.currentMp || 0) + 10); });
        } else if (skillName === "Odawara Wall") {
          const sh = Math.max(10, Math.floor(24 * healMult));
          allies.forEach(a => { a.def = capDef(a, 6); });
          actor.currentHp = Math.min(actor.maxHp, actor.currentHp + sh);
        } else if (skillName === "Sunomata") {
          allies.forEach(a => { a.atk += 7; });
        } else if (skillName === "Matsuri Beat") {
          allies.forEach(a => { a.spd += 5; });
        } else {
          allies.forEach(a => { a.def = capDef(a, 5); });
        }
        return false;
      }

      // Single-target skill
      const sortedOpp = [...opponents].sort((a, b) => a.currentHp - b.currentHp);
      const target = sortedOpp[0];
      if (skillName === "Two Heavens" || skillName === "Crimson Spear") {
        const hm = skillName === "Crimson Spear" ? 0.75 : 0.80;
        const c1 = calculateDamage(actor, target, units, { multiplier: hm, isSkill: true, deterministic });
        const r1 = applyHit(actor, target, c1.damage);
        scoredKill = r1.killed;
        if (!target.isDead && target.currentHp > 0) {
          const c2 = calculateDamage(actor, target, units, { multiplier: hm, isSkill: true, deterministic });
          if (applyHit(actor, target, c2.damage).killed) scoredKill = true;
        }
      } else if (skillName === "Bishamonten" || skillName === "Loyal Insight") {
        const mult = skillName === "Loyal Insight" ? 1.9 : 2.0;
        const calc = calculateDamage(actor, target, units, { multiplier: mult, ignoreDefRatio: 1.0, isSkill: true, deterministic });
        scoredKill = applyHit(actor, target, calc.damage).killed;
        if (skillName === "Loyal Insight") {
          const weak = [...allies].sort((a, b) => (a.currentHp / a.maxHp) - (b.currentHp / b.maxHp))[0];
          if (weak) weak.currentHp = Math.min(weak.maxHp, weak.currentHp + Math.max(10, Math.floor(28 * healMult)));
        }
      } else if (skillName === "Assassinate" || skillName === "Phantom Veil" || skillName === "Shadow Snatch") {
        const isAssassinate = skillName === "Assassinate";
        const mult = isAssassinate ? 1.5 : 1.6;
        const calc = calculateDamage(actor, target, units, { multiplier: mult, ignoreDefRatio: 0.5, guaranteedCrit: isAssassinate, isSkill: true, deterministic });
        scoredKill = applyHit(actor, target, calc.damage).killed;
        if (skillName === "Phantom Veil") actor.isGuarding = true;
      } else if (skillName === "Eight Gates" || skillName === "Life-Giving Sword") {
        const mult = skillName === "Life-Giving Sword" ? 1.5 : 0.9;
        const calc = calculateDamage(actor, target, units, { multiplier: mult, isSkill: true, deterministic });
        const r = applyHit(actor, target, calc.damage);
        scoredKill = r.killed;
        if (!r.killed) target.status = 'stun';
      } else if (skillName === "Death Charge") {
        const missingRatio = 1 - (actor.currentHp / Math.max(1, actor.maxHp));
        const calc = calculateDamage(actor, target, units, { multiplier: 1.4 + missingRatio * 1.1, isSkill: true, deterministic });
        scoredKill = applyHit(actor, target, calc.damage).killed;
      } else {
        const multMap = {
          "Satsuma Charge": 1.9, "Tenka Fubu": 1.8, "Thunder Cut": 1.75, "Mountain Cleave": 1.75,
          "Tonbogiri": 1.7, "Rockfall Smash": 1.55, "Dragon Roar": 1.45,
          "Ashigaru Charge": 1.45, "Pike Volley": 1.4, "Quick Thrust": 1.35
        };
        const mult = multMap[skillName] || 1.5;
        const calc = calculateDamage(actor, target, units, { multiplier: mult, isSkill: true, deterministic });
        const r = applyHit(actor, target, calc.damage);
        scoredKill = r.killed;
        if (skillName === "Thunder Cut") actor.spd += 3;
        if (skillName === "Tonbogiri") { actor.def = capDef(actor, 8); actor.isGuarding = true; }
        if (skillName === "Rockfall Smash") actor.def = capDef(actor, 8);
        if (skillName === "Dragon Roar" && !r.killed) target.def = Math.max(0, target.def - 6);
        if (!scoredKill && (skillName === "Tenka Fubu" || skillName === "Satsuma Charge" || skillName === "Thunder Cut" || skillName === "Mountain Cleave")) {
          if (tryWaFollowUp(actor, target)) scoredKill = true;
        }
      }
      return scoredKill;
    }

    // 3. Basic Attack
    const sortedOpp = [...opponents].sort((a, b) => a.currentHp - b.currentHp);
    const target = deterministic ? sortedOpp[0] : (Math.random() < 0.70 ? sortedOpp[0] : opponents[Math.floor(Math.random() * opponents.length)]);
    const calc = calculateDamage(actor, target, units, { deterministic });
    scoredKill = applyHit(actor, target, calc.damage).killed;
    actor.currentMp = Math.min(actor.maxMp || 100, (actor.currentMp || 0) + 15);
    if (!scoredKill) {
      if (tryWaFollowUp(actor, target)) scoredKill = true;
    }
    return scoredKill;
  };

  let roundsPlayed = 0;
  for (let round = 1; round <= maxRounds; round++) {
    roundsPlayed = round;
    if (round >= 5) {
      units.forEach(u => {
        if (!u.isDead && u.currentHp > 0) {
          u.atk = Math.ceil((u.atk || 10) * 1.22);
          u.def = Math.max(0, Math.floor((u.def || 0) * 0.90));
        }
      });
    }

    const order = units
      .filter(u => !u.isDead && u.currentHp > 0)
      .sort((a, b) => b.spd - a.spd);

    for (const actor of order) {
      if (actor.isDead || actor.currentHp <= 0) continue;
      if (actor.status === 'stun') {
        actor.status = null;
        continue;
      }

      const killed = performAction(actor, round);
      const enemiesLeft = units.filter(u => !u.isPlayer && !u.isDead && u.currentHp > 0).length;
      const playersLeft = units.filter(u => u.isPlayer && !u.isDead && u.currentHp > 0).length;
      if (enemiesLeft === 0 || playersLeft === 0) break;

      // Chance Step bonus action on kill (max 1 per turn)
      if (killed && !actor.isDead && actor.currentHp > 0) {
        performAction(actor, round);
        const e2 = units.filter(u => !u.isPlayer && !u.isDead && u.currentHp > 0).length;
        const p2 = units.filter(u => u.isPlayer && !u.isDead && u.currentHp > 0).length;
        if (e2 === 0 || p2 === 0) break;
      }
    }

    const enemiesLeft = units.filter(u => !u.isPlayer && !u.isDead && u.currentHp > 0).length;
    const playersLeft = units.filter(u => u.isPlayer && !u.isDead && u.currentHp > 0).length;
    if (enemiesLeft === 0 || playersLeft === 0) break;

    // End of round MP regen
    units.forEach(u => {
      if (!u.isDead && u.currentHp > 0) {
        u.currentMp = Math.min(u.maxMp || 100, (u.currentMp || 0) + 10);
      }
    });
  }

  const alivePlayers = units.filter(u => u.isPlayer && !u.isDead && u.currentHp > 0);
  const aliveEnemies = units.filter(u => !u.isPlayer && !u.isDead && u.currentHp > 0);
  const remPlayerHp = alivePlayers.reduce((s, u) => s + u.currentHp, 0);
  const remEnemyHp = aliveEnemies.reduce((s, u) => s + u.currentHp, 0);
  const playerHpPct = Math.round((remPlayerHp / startPlayerHp) * 100);
  const enemyHpPct = Math.round((remEnemyHp / startEnemyHp) * 100);
  const isVictory = aliveEnemies.length === 0 || (alivePlayers.length > 0 && playerHpPct > enemyHpPct);

  // Honest estimated win probability derived purely from simulated battle margin & stat ratio
  const powerRatio = startEnemyPower > 0 ? startPlayerPower / startEnemyPower : 1.5;
  const marginScore = isVictory
    ? (0.56 + (playerHpPct / 100) * 0.34 + (alivePlayers.length / 5) * 0.08)
    : (0.44 - (enemyHpPct / 100) * 0.34 - (aliveEnemies.length / 5) * 0.08);
  const blended = marginScore * 0.72 + Math.max(0.05, Math.min(0.95, 0.5 + (powerRatio - 1) * 0.85)) * 0.28;
  const estimatedWinRate = Math.max(0.05, Math.min(0.95, blended));

  return {
    isVictory,
    rounds: roundsPlayed,
    playerSurvivors: alivePlayers.length,
    enemySurvivors: aliveEnemies.length,
    playerHpPct,
    enemyHpPct,
    playerPower: startPlayerPower,
    enemyPower: startEnemyPower,
    estimatedWinRate
  };
};

// High-level helper: simulate a Conquest invasion on `node` using live team & province stats!
export const simulateProvinceInvasion = ({
  node,
  placedUnits = [],
  leaderMBTI,
  castle = { buildings: [] },
  relations = { scores: {} },
  heroStats = {},
  conquest = {},
  omyoState = null,
  deterministic = false,
  includeOmyoVision = true
}) => {
  if (!placedUnits || placedUnits.length === 0 || !node) {
    return { isVictory: false, rounds: 1, playerSurvivors: 0, enemySurvivors: 5, playerHpPct: 0, enemyHpPct: 100, playerPower: 0, enemyPower: 100, estimatedWinRate: 0.05 };
  }

  const returns = (includeOmyoVision && omyoState?.currentReturns)
    ? getNodeEffectiveReturns(omyoState.currentReturns, node.region)
    : (omyoState?.currentReturns
      ? getNodeEffectiveReturns(omyoState.currentReturns, node.region)
      : generateFactorReturns(omyoState?.currentRegime, node.region, conquest?.edict));

  const playerUnits = buildCampaignPlayerUnits({
    placedUnits,
    leaderMBTI,
    returns,
    castle,
    relations,
    heroStats,
    conquest,
    omyoState,
    applyCampaignBonuses: true
  });

  const { enemies } = buildProvinceEnemyUnits({
    node,
    conquest,
    returns,
    playerSquadKeys: placedUnits.map(u => u.mbti),
    deterministic
  });

  return simulateBattle(playerUnits, enemies, relations, { deterministic });
};

// High-level helper: simulate Guard Captain + Castle Garrison defense against an invading rival clan!
// Replaces coin-flip defense odds with a real stat-driven 5v5 castle siege simulation.
export const simulateGarrisonDefense = ({
  invasion,
  conquest = {},
  omyoState = null,
  deterministic = false
}) => {
  if (!invasion) {
    return { isVictory: true, rounds: 1, playerSurvivors: 5, enemySurvivors: 0, playerHpPct: 100, enemyHpPct: 0, playerPower: 600, enemyPower: 500, estimatedWinRate: 0.5 };
  }

  const targetNode = getActiveMapNodes(conquest).find(n => n.id === invasion.targetNodeId);
  const returns = omyoState?.currentReturns
    ? getNodeEffectiveReturns(omyoState.currentReturns, targetNode?.region)
    : generateFactorReturns(omyoState?.currentRegime, targetNode?.region, conquest?.edict);

  const captainLv = conquest.captainLevel || 1;
  const fortLv = invasion.fortLevel || 0;
  const fatigue = conquest.captainFatigue || 0;
  const stability = conquest.stability ?? 100;
  const stabMod = stability >= 60 ? 0.08 : (stability < 30 ? -0.12 : 0);
  const garrisonLv = Math.max(1, captainLv + fortLv);
  const garrisonScale = Math.max(0.70, 1.24 + (fortLv * 0.09) + stabMod - (fatigue * 0.075));

  const garrisonUnits = (CLAN_ROSTERS.hostile || ['COMMONER_1', 'COMMONER_2', 'COMMONER_3', 'COMMONER_4', 'COMMONER_5']).slice(0, 5).map((k, i) => {
    const fs = getFactorScoresFromMBTI(k);
    const fm = returns ? applyFactorReturns({ mbti: k }, returns, fs) : {};
    const u = createUnit(k, true, `gar_${i}`, {}, i === 0, fm, garrisonLv, {}, captainLv, 1.0);
    u.maxHp = Math.max(30, Math.floor(u.maxHp * garrisonScale));
    u.currentHp = u.maxHp;
    u.atk = Math.max(6, Math.floor(u.atk * garrisonScale));
    u.def = Math.max(2, Math.floor(u.def * garrisonScale) + (fortLv * 4) + 3); // Castle walls bolster garrison DEF
    if (u.role === 'Guardian') u.isGuarding = true;
    return u;
  });

  const invaderLevel = Math.max(1, invasion.enemyLevel || 2);
  const invaderScale = 0.88 + (invaderLevel * 0.032) + (conquest.coalitionActive ? 0.06 : 0);
  const attackerKeys = pickEnemyRosterKeys(invasion.attackerClan || 'ai_takeda', [], false, deterministic);
  const attackerUnits = attackerKeys.map((k, i) => {
    const fs = getFactorScoresFromMBTI(k);
    const fm = returns ? applyFactorReturns({ mbti: k }, returns, fs) : {};
    const u = createUnit(k, false, `inv_${i}`, {}, i === 2, fm, invaderLevel);
    u.maxHp = Math.max(25, Math.floor(u.maxHp * invaderScale));
    u.currentHp = u.maxHp;
    u.atk = Math.max(5, Math.floor(u.atk * invaderScale));
    u.def = Math.max(0, Math.floor(u.def * invaderScale));
    if (u.role === 'Guardian') u.isGuarding = true;
    return u;
  });

  return simulateBattle(garrisonUnits, attackerUnits, { scores: {} }, { deterministic });
};
