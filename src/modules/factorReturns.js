// Factor Returns & Compounding Omyo Engine
// Models persistent multi-turn macro regimes, regional field tilts, decisive Omyo stat buffs/debuffs,
// and long-run portfolio compounding.

import { getFactorScoresFromMBTI } from '../utils/gameUtils.js';
import { REGION_OMYO_AFFINITY } from '../data/mapData.js';
import { CLAN_ROSTERS } from '../data/gameData.js';

export const FACTORS = ['Quality', 'Momentum', 'Value', 'Growth', 'LowVol', 'Size', 'Yield', 'Liquidity'];

export const OMYO_REGIMES = [
  {
    id: 'spring_awakening',
    name: 'Spring Awakening',
    jpName: '春雷の陣',
    icon: '🌸',
    desc: 'Rapid expansion favors Growth & Momentum warlords.',
    jaDesc: '春一番の勢いが、龍炎（成長）と疾風（勢い）の武将を大幅強化！静水は逆風。',
    favored: ['Growth', 'Momentum'],
    disfavored: ['LowVol', 'Value']
  },
  {
    id: 'iron_discipline',
    name: 'Iron Discipline',
    jpName: '鉄壁の規律',
    icon: '🏯',
    desc: 'Defensive mastery rewards Quality & Low Volatility guardians.',
    jaDesc: '揺るがぬ備えが、鉄山（堅実）と静水（安定）の守護陣を鉄壁化！迅雷・疾風は逆風。',
    favored: ['Quality', 'LowVol'],
    disfavored: ['Size', 'Momentum']
  },
  {
    id: 'golden_harvest',
    name: 'Golden Harvest',
    jpName: '黄金の実り',
    icon: '🌾',
    desc: 'Bountiful harvests empower Value & Yield stewards.',
    jaDesc: '豊作の恵みが、大地（底力）と陽恵（実り）の武将を大幅強化！疾風・迅雷は逆風。',
    favored: ['Value', 'Yield'],
    disfavored: ['Momentum', 'Size']
  },
  {
    id: 'warring_winds',
    name: 'Warring Winds',
    jpName: '疾風の乱世',
    icon: '⚡',
    desc: 'Turbulent battlefields favor Size & Momentum duelists.',
    jaDesc: '荒れ狂う乱世の風が、迅雷（機動力）と疾風の剣豪を覚醒させる！鉄山・静水は逆風。',
    favored: ['Size', 'Momentum'],
    disfavored: ['Quality', 'LowVol']
  },
  {
    id: 'age_of_culture',
    name: 'Age of Culture',
    jpName: '茶の湯の栄華',
    icon: '🍵',
    desc: 'Cultural renaissance amplifies Yield & Liquidity tacticians.',
    jaDesc: '雅な文化の風が、陽恵と清流の軍師たちの秘術を強化！大地・鉄山は逆風。',
    favored: ['Yield', 'Liquidity'],
    disfavored: ['Value', 'Quality']
  },
  {
    id: 'imperial_equilibrium',
    name: 'Imperial Equilibrium',
    jpName: '天下泰平',
    icon: '🌕',
    desc: 'Balanced prosperity compounds Quality, Value & Liquidity.',
    jaDesc: '調和のとれた泰平の世が、鉄山・大地・清流の力を底上げ！龍炎はやや逆風。',
    favored: ['Quality', 'Value', 'Liquidity'],
    disfavored: ['Growth']
  }
];

export const getRegimeDisplayName = (regime, lang = 'en') => {
  if (!regime) return lang === 'ja' ? '春雷の陣' : 'Spring Awakening';
  return lang === 'ja' ? (regime.jpName || regime.name) : regime.name;
};

export const getRegimeDesc = (regime, lang = 'en') => {
  if (!regime) return '';
  return lang === 'ja' ? (regime.jaDesc || regime.desc) : regime.desc;
};

// Generate sharp, decisive factor returns tilted by a macro regime, optional region, and edict
export const generateFactorReturns = (regime = null, region = null, edict = 'balanced') => {
  const result = {};
  const regionTilt = region ? REGION_OMYO_AFFINITY[region] : null;

  FACTORS.forEach(factor => {
    // Near-neutral drift so disfavored factors create genuine, felt debuffs while favored factors surge!
    let mean = 0.012;
    if (regime?.favored?.includes(factor)) mean += 0.125;
    if (regime?.disfavored?.includes(factor)) mean -= 0.115;

    if (regionTilt?.favored?.includes(factor)) mean += 0.075;
    if (regionTilt?.disfavored?.includes(factor)) mean -= 0.07;

    if (edict === 'free_markets' && (factor === 'Liquidity' || factor === 'Growth')) mean += 0.04;
    if (edict === 'standing_army' && (factor === 'Momentum' || factor === 'Quality')) mean += 0.04;
    if (edict === 'way_of_tea' && (factor === 'Yield' || factor === 'LowVol')) mean += 0.04;

    const noise = (Math.random() * 2 - 1) * 0.045;
    const clamped = Math.max(-0.22, Math.min(0.26, mean + noise));
    result[factor] = clamped.toFixed(3);
  });

  return result;
};

// Deterministic effective Omyo field for a specific province node (Turn Omyo + Region Tilt)
// Used on BOTH Conquest Map previews AND live Battle launch so what you see on the map IS what happens in battle!
export const getNodeEffectiveReturns = (currentReturns = {}, region = null) => {
  const effective = {};
  const regionTilt = region ? REGION_OMYO_AFFINITY[region] : null;

  FACTORS.forEach(f => {
    let val = parseFloat(currentReturns?.[f] || 0);
    if (regionTilt?.favored?.includes(f)) val += 0.075;
    if (regionTilt?.disfavored?.includes(f)) val -= 0.07;
    effective[f] = Math.max(-0.28, Math.min(0.32, val)).toFixed(3);
  });

  return effective;
};

// Create initial persistent Omyo compounding state for a new campaign
export const createInitialOmyoState = () => {
  const regime = OMYO_REGIMES[0];
  const initialReturns = generateFactorReturns(regime);
  const cumulativeIndices = {};
  FACTORS.forEach(f => { cumulativeIndices[f] = 1.00; });

  return {
    seasonIndex: 0,
    currentRegime: regime,
    currentReturns: initialReturns,
    cumulativeIndices,
    portfolioIndex: 1.00,
    benchmarkIndex: 1.00,
    enemyIndices: {
      ai_takeda: 1.00,
      ai_uesugi: 1.00,
      ai_hojo: 1.00,
      avg: 1.00
    },
    lastTurnPortfolioReturn: 0,
    lastTurnEnemyReturn: 0,
    history: [
      {
        turn: 1,
        portfolio: 1.00,
        benchmark: 1.00,
        enemyAvg: 1.00,
        takeda: 1.00,
        uesugi: 1.00,
        hojo: 1.00,
        bandLow: 0.96,
        bandHigh: 1.04,
        regime: regime.name
      }
    ]
  };
};

// Compute average factor exposure (0-10) for a squad of placedUnits or hero keys
export const getSquadFactorExposure = (placedUnits = []) => {
  const totals = {};
  FACTORS.forEach(f => { totals[f] = 0; });
  if (!placedUnits || placedUnits.length === 0) {
    FACTORS.forEach(f => { totals[f] = 5.0; });
    return totals;
  }

  placedUnits.forEach(u => {
    const scores = getFactorScoresFromMBTI(u.mbti || u);
    FACTORS.forEach(f => { totals[f] += scores[f] || 0; });
  });

  FACTORS.forEach(f => {
    totals[f] = Math.round((totals[f] / placedUnits.length) * 10) / 10;
  });
  return totals;
};

// Map factor returns to BIG, decisive battle stat buffs & debuffs!
export const applyFactorReturns = (unit, factorReturns, factorScores, cumulativeIndices = null) => {
  const mods = { hp: 0, atk: 0, def: 0, spd: 0, mp: 0 };

  FACTORS.forEach(factor => {
    const score = factorScores[factor] || 0; // 0-10 scale
    const fieldReturn = parseFloat(factorReturns?.[factor] || 0);
    const compoundedDrift = cumulativeIndices ? ((cumulativeIndices[factor] || 1.0) - 1.0) * 0.45 : 0;
    const totalSignal = fieldReturn + compoundedDrift;

    // Amplified Omyo resonance so favored heroes surge (+20..+45 HP, +12..+26 ATK/DEF, +5..+10 SPD)
    // and disfavored heroes genuinely feel the headwind (-15..-30 HP, -8..-18 ATK/DEF, -3..-6 SPD)!
    const impact = (score / 10) * totalSignal * 340;

    switch (factor) {
      case 'Quality':
        mods.def += impact * 0.44;
        mods.hp += impact * 0.68;
        break;
      case 'Momentum':
        mods.spd += impact * 0.16;
        mods.atk += impact * 0.46;
        break;
      case 'Value':
        mods.hp += impact * 0.82;
        mods.def += impact * 0.30;
        break;
      case 'Growth':
        mods.atk += impact * 0.52;
        mods.mp += impact * 0.35;
        break;
      case 'LowVol':
        mods.def += impact * 0.42;
        mods.hp += impact * 0.58;
        break;
      case 'Size':
        mods.spd += impact * 0.18;
        mods.atk += impact * 0.38;
        break;
      case 'Yield':
        mods.mp += impact * 0.52;
        mods.hp += impact * 0.64;
        break;
      case 'Liquidity':
        mods.spd += impact * 0.15;
        mods.mp += impact * 0.42;
        mods.atk += impact * 0.22;
        break;
    }
  });

  return {
    hp: Math.round(mods.hp),
    atk: Math.round(mods.atk),
    def: Math.round(mods.def),
    spd: Math.round(mods.spd),
    mp: Math.round(mods.mp)
  };
};

// Evaluate a single hero's exact Omyo fit on a node (returns mods + concise rating & stat tag)
export const evaluateHeroNodeFit = (heroOrKey, currentReturns = {}, region = null, lang = 'en') => {
  const mbti = typeof heroOrKey === 'string' ? heroOrKey : heroOrKey?.mbti;
  const effectiveReturns = getNodeEffectiveReturns(currentReturns, region);
  const scores = getFactorScoresFromMBTI(mbti);
  const mods = applyFactorReturns({ mbti }, effectiveReturns, scores);

  // Net combat power score
  const netScore = (mods.atk || 0) * 1.15 + (mods.def || 0) * 1.0 + (mods.spd || 0) * 1.8 + (mods.hp || 0) * 0.35 + (mods.mp || 0) * 0.2;
  const isJa = lang === 'ja';

  const statList = [
    { k: isJa ? '攻' : 'ATK', v: mods.atk || 0 },
    { k: isJa ? '防' : 'DEF', v: mods.def || 0 },
    { k: isJa ? '速' : 'SPD', v: mods.spd || 0 },
    { k: 'HP', v: mods.hp || 0 }
  ].sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  const top = statList[0];
  const topDelta = top && Math.abs(top.v) >= 2 ? `${top.v > 0 ? '+' : ''}${top.v}${top.k}` : '±0';

  let rating = 'NEUTRAL';
  if (netScore >= 24) rating = 'STRONG';
  else if (netScore >= 9) rating = 'GOOD';
  else if (netScore <= -8) rating = 'WEAK';

  return {
    mbti,
    mods,
    netScore: Math.round(netScore),
    rating,
    topDelta
  };
};

// Evaluate how well a squad (or AI clan roster) fits the current Omyo state + optional province region!
export const evaluateSquadFieldFit = (placedUnits = [], currentReturns = {}, region = null, lang = 'en') => {
  const effectiveReturns = getNodeEffectiveReturns(currentReturns, region);

  if (!placedUnits || placedUnits.length === 0) {
    return {
      scorePct: 0,
      powerDeltaPct: 0,
      rating: 'NEUTRAL',
      color: 'text-slate-300',
      label: lang === 'ja' ? '陰陽互角' : 'Neutral',
      heroFits: [],
      effectiveReturns
    };
  }

  const squadExp = getSquadFactorExposure(placedUnits);
  let weightedSum = 0;
  let weightTotal = 0;
  FACTORS.forEach(f => {
    const w = Math.max(0.5, squadExp[f] || 0);
    weightedSum += w * parseFloat(effectiveReturns[f] || 0);
    weightTotal += w;
  });

  const avgRet = weightTotal > 0 ? weightedSum / weightTotal : 0;
  const scorePct = Math.round(avgRet * 100);
  const heroFits = placedUnits.map(u => evaluateHeroNodeFit(u, currentReturns, region, lang));
  const avgNetScore = heroFits.reduce((s, h) => s + h.netScore, 0) / Math.max(1, heroFits.length);
  const powerDeltaPct = Math.max(-40, Math.min(55, Math.round(avgNetScore * 0.95)));

  const isJa = lang === 'ja';
  if (scorePct >= 7 || powerDeltaPct >= 18) {
    return {
      scorePct,
      powerDeltaPct,
      rating: 'STRONG',
      color: 'text-emerald-300',
      label: isJa ? '🔥 陰陽大吉' : '🔥 Strong Fit',
      heroFits,
      effectiveReturns
    };
  }
  if (scorePct >= 2 || powerDeltaPct >= 7) {
    return {
      scorePct,
      powerDeltaPct,
      rating: 'GOOD',
      color: 'text-green-300',
      label: isJa ? '✨ 陰陽有利' : '✨ Good Fit',
      heroFits,
      effectiveReturns
    };
  }
  if (scorePct <= -2 || powerDeltaPct <= -7) {
    return {
      scorePct,
      powerDeltaPct,
      rating: 'WEAK',
      color: 'text-red-400',
      label: isJa ? '❄️ 陰陽不利' : '⚠️ Headwind',
      heroFits,
      effectiveReturns
    };
  }
  return {
    scorePct,
    powerDeltaPct,
    rating: 'NEUTRAL',
    color: 'text-slate-300',
    label: isJa ? '⚖️ 陰陽互角' : '⚖️ Neutral Fit',
    heroFits,
    effectiveReturns
  };
};

// Compute weighted single-turn Omyo return for any squad or clan roster
const computeWeightedOmyoReturn = (roster, turnReturns, scale = 0.6) => {
  const exp = getSquadFactorExposure(roster);
  let weightedSum = 0;
  let weightTotal = 0;
  FACTORS.forEach(f => {
    const w = Math.max(0.5, exp[f] || 0);
    weightedSum += w * (parseFloat(turnReturns?.[f] || 0) * scale);
    weightTotal += w;
  });
  return weightTotal > 0 ? weightedSum / weightTotal : 0;
};

// Advance Omyo state by 1 turn: compound factor indices, squad portfolio vs enemy clans & growth bands, and shift regime periodically
export const advanceOmyoTurn = (prevOmyo, placedUnits = [], shrineCount = 0, edict = 'balanced', nextTurnNumber = 2) => {
  const base = prevOmyo || createInitialOmyoState();
  // Shift macro regime every 2 turns so players can actually plan & adapt their squad!
  const nextSeasonIndex = (base.seasonIndex || 0) + 1;
  const regimeIdx = Math.floor(nextSeasonIndex / 2) % OMYO_REGIMES.length;
  const nextRegime = OMYO_REGIMES[regimeIdx];

  const turnReturns = generateFactorReturns(nextRegime, null, edict);
  const nextIndices = { ...(base.cumulativeIndices || {}) };

  let benchmarkSum = 0;
  FACTORS.forEach(f => {
    const r = parseFloat(turnReturns[f] || 0);
    const prevIdx = nextIndices[f] ?? 1.00;
    // Scale down economic compounding gently (0.6x) so sharp battle swings don't wildly distort gold/rice economy
    nextIndices[f] = Math.round(prevIdx * (1 + r * 0.6) * 1000) / 1000;
    benchmarkSum += r * 0.6;
  });

  const benchmarkReturn = benchmarkSum / FACTORS.length;
  const shrineAlpha = shrineCount * 0.012;
  const portfolioReturn = (placedUnits && placedUnits.length > 0
    ? computeWeightedOmyoReturn(placedUnits, turnReturns, 0.6)
    : benchmarkReturn) + shrineAlpha;

  const prevEnemies = base.enemyIndices || { ai_takeda: 1.00, ai_uesugi: 1.00, ai_hojo: 1.00, ai_oda: 1.00, ai_tokugawa: 1.00, avg: 1.00 };
  const takedaRet = computeWeightedOmyoReturn(CLAN_ROSTERS.ai_takeda || [], turnReturns, 0.6);
  const uesugiRet = computeWeightedOmyoReturn(CLAN_ROSTERS.ai_uesugi || [], turnReturns, 0.6);
  const hojoRet = computeWeightedOmyoReturn(CLAN_ROSTERS.ai_hojo || [], turnReturns, 0.6);
  const odaRet = computeWeightedOmyoReturn(CLAN_ROSTERS.ai_oda || [], turnReturns, 0.6);
  const tokugawaRet = computeWeightedOmyoReturn(CLAN_ROSTERS.ai_tokugawa || [], turnReturns, 0.6);

  const nextTakeda = Math.max(0.75, Math.round((prevEnemies.ai_takeda || 1.0) * (1 + takedaRet) * 1000) / 1000);
  const nextUesugi = Math.max(0.75, Math.round((prevEnemies.ai_uesugi || 1.0) * (1 + uesugiRet) * 1000) / 1000);
  const nextHojo = Math.max(0.75, Math.round((prevEnemies.ai_hojo || 1.0) * (1 + hojoRet) * 1000) / 1000);
  const nextOda = Math.max(0.75, Math.round((prevEnemies.ai_oda || 1.0) * (1 + odaRet) * 1000) / 1000);
  const nextTokugawa = Math.max(0.75, Math.round((prevEnemies.ai_tokugawa || 1.0) * (1 + tokugawaRet) * 1000) / 1000);
  const nextEnemyAvg = Math.round(((nextTakeda + nextUesugi + nextHojo + nextOda + nextTokugawa) / 5) * 1000) / 1000;
  const enemyAvgRet = (takedaRet + uesugiRet + hojoRet + odaRet + tokugawaRet) / 5;

  const nextPortfolioIndex = Math.max(0.75, Math.round((base.portfolioIndex || 1.0) * (1 + portfolioReturn) * 1000) / 1000);
  const nextBenchmarkIndex = Math.max(0.75, Math.round((base.benchmarkIndex || 1.0) * (1 + benchmarkReturn) * 1000) / 1000);

  // Smooth long-term growth envelope (±1σ compounding band around neutral trajectory)
  const stepN = Math.max(1, nextTurnNumber - 1);
  const bandSpread = Math.min(0.32, 0.045 * Math.sqrt(stepN));
  const bandLow = Number(Math.max(0.72, nextBenchmarkIndex - bandSpread).toFixed(2));
  const bandHigh = Number((nextBenchmarkIndex + bandSpread).toFixed(2));

  const nextHistory = [
    ...(base.history || []),
    {
      turn: nextTurnNumber,
      portfolio: Number(nextPortfolioIndex.toFixed(2)),
      benchmark: Number(nextBenchmarkIndex.toFixed(2)),
      enemyAvg: Number(nextEnemyAvg.toFixed(2)),
      takeda: Number(nextTakeda.toFixed(2)),
      uesugi: Number(nextUesugi.toFixed(2)),
      hojo: Number(nextHojo.toFixed(2)),
      bandLow,
      bandHigh,
      regime: nextRegime.name
    }
  ].slice(-25);

  return {
    seasonIndex: nextSeasonIndex,
    currentRegime: nextRegime,
    currentReturns: turnReturns,
    cumulativeIndices: nextIndices,
    portfolioIndex: nextPortfolioIndex,
    benchmarkIndex: nextBenchmarkIndex,
    enemyIndices: {
      ai_takeda: nextTakeda,
      ai_uesugi: nextUesugi,
      ai_hojo: nextHojo,
      ai_oda: nextOda,
      ai_tokugawa: nextTokugawa,
      avg: nextEnemyAvg
    },
    lastTurnPortfolioReturn: Math.round(portfolioReturn * 1000) / 10,
    lastTurnEnemyReturn: Math.round(enemyAvgRet * 1000) / 10,
    history: nextHistory
  };
};

// Build Recharts-ready series combining historical turns + 4-turn projected long-term growth bands
// plus current-turn 8-factor exposure comparison (Your Squad vs Active Enemy Clans)
export const buildOmyoChronicleChartData = (omyoState, placedUnits = [], activeRivals = ['ai_takeda', 'ai_uesugi', 'ai_hojo']) => {
  const base = omyoState || createInitialOmyoState();
  const rawHistory = base.history && base.history.length > 0 ? base.history : createInitialOmyoState().history;
  const rivals = activeRivals && activeRivals.length > 0 ? activeRivals : ['ai_takeda', 'ai_uesugi', 'ai_hojo'];

  // Historical points
  const growthSeries = rawHistory.map((h, idx) => {
    const bench = Number((h.benchmark ?? 1.0).toFixed(2));
    const stepN = Math.max(1, (h.turn || idx + 1) - 1);
    const spread = Math.min(0.32, 0.045 * Math.sqrt(stepN));
    const low = Number((h.bandLow ?? Math.max(0.72, bench - spread)).toFixed(2));
    const high = Number((h.bandHigh ?? (bench + spread)).toFixed(2));
    const enemyVal = Number((
      h.enemyAvg ??
      (((h.takeda ?? bench) + (h.uesugi ?? bench) + (h.hojo ?? bench)) / 3)
    ).toFixed(2));
    return {
      label: `T${h.turn}`,
      turn: h.turn,
      isForecast: false,
      you: Number((h.portfolio ?? 1.0).toFixed(2)),
      enemy: enemyVal,
      takeda: Number((h.takeda ?? enemyVal).toFixed(2)),
      uesugi: Number((h.uesugi ?? enemyVal).toFixed(2)),
      hojo: Number((h.hojo ?? enemyVal).toFixed(2)),
      benchmark: bench,
      bandBase: low,
      bandSpan: Number(Math.max(0.01, high - low).toFixed(2)),
      bandLow: low,
      bandHigh: high,
      youProj: idx === rawHistory.length - 1 ? Number((h.portfolio ?? 1.0).toFixed(2)) : null,
      enemyProj: idx === rawHistory.length - 1 ? enemyVal : null
    };
  });

  // Compute expected drift from current squad vs enemy exposure for the 4-turn long-term growth band projection
  const last = growthSeries[growthSeries.length - 1];
  const playerExp = getSquadFactorExposure(placedUnits);
  const enemyCombinedRoster = rivals.flatMap(cid => CLAN_ROSTERS[cid] || []);
  const enemyExp = getSquadFactorExposure(enemyCombinedRoster);

  const avgPlayerWeight = FACTORS.reduce((s, f) => s + (playerExp[f] || 5), 0) / FACTORS.length;
  const avgEnemyWeight = FACTORS.reduce((s, f) => s + (enemyExp[f] || 5), 0) / FACTORS.length;
  // Subtle long-run drift reflecting compounding advantage + current regime tilt
  const liveReturns = base.currentReturns || {};
  const livePlayerTilt = computeWeightedOmyoReturn(placedUnits, liveReturns, 0.35);
  const liveEnemyTilt = computeWeightedOmyoReturn(enemyCombinedRoster, liveReturns, 0.35);

  let pVal = last.you;
  let eVal = last.enemy;
  let bVal = last.benchmark;
  const baseStep = Math.max(1, last.turn - 1);

  for (let k = 1; k <= 4; k++) {
    const fTurn = last.turn + k;
    const decay = Math.pow(0.65, k); // Current season tilt fades as future seasons cycle
    const bStepDrift = 0.012;
    const pStepDrift = 0.012 + (livePlayerTilt * decay) + ((avgPlayerWeight - 5) * 0.002);
    const eStepDrift = 0.012 + (liveEnemyTilt * decay) + ((avgEnemyWeight - 5) * 0.002);

    bVal = Number((bVal * (1 + bStepDrift)).toFixed(2));
    pVal = Number(Math.max(0.75, pVal * (1 + pStepDrift)).toFixed(2));
    eVal = Number(Math.max(0.75, eVal * (1 + eStepDrift)).toFixed(2));

    const spread = Math.min(0.36, 0.048 * Math.sqrt(baseStep + k));
    const low = Number(Math.max(0.72, bVal - spread).toFixed(2));
    const high = Number((bVal + spread).toFixed(2));

    growthSeries.push({
      label: `T${fTurn}*`,
      turn: fTurn,
      isForecast: true,
      you: null,
      enemy: null,
      takeda: null,
      uesugi: null,
      hojo: null,
      benchmark: bVal,
      bandBase: low,
      bandSpan: Number(Math.max(0.01, high - low).toFixed(2)),
      bandLow: low,
      bandHigh: high,
      youProj: pVal,
      enemyProj: eVal
    });
  }

  // Factor-by-factor exposure & live turn impact comparison (Your Squad vs Enemy Avg)
  const exposureData = FACTORS.map(f => {
    const retPct = Math.round(parseFloat(liveReturns[f] || 0) * 100);
    const youExp = Number((playerExp[f] || 0).toFixed(1));
    const eneExp = Number((enemyExp[f] || 0).toFixed(1));
    return {
      factor: f,
      youExp,
      enemyExp: eneExp,
      returnPct: retPct,
      youImpact: Number(((youExp / 10) * retPct).toFixed(1)),
      enemyImpact: Number(((eneExp / 10) * retPct).toFixed(1))
    };
  });

  return {
    growthSeries,
    exposureData,
    latestYou: last.you,
    latestEnemy: last.enemy,
    latestBench: last.benchmark,
    spreadPct: Math.round((last.you - last.enemy) * 100),
    turnPlayerReturn: base.lastTurnPortfolioReturn || 0,
    turnEnemyReturn: base.lastTurnEnemyReturn || 0
  };
};
