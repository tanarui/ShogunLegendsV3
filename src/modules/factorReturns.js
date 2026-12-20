
// Factor Returns & Compounding Omyo Engine
// Models persistent multi-turn macro regimes, regional field tilts, and long-run portfolio compounding

import { getFactorScoresFromMBTI } from '../utils/gameUtils.js';
import { REGION_OMYO_AFFINITY } from '../data/mapData.js';

export const FACTORS = ['Quality', 'Momentum', 'Value', 'Growth', 'LowVol', 'Size', 'Yield', 'Liquidity'];

export const OMYO_REGIMES = [
  {
    id: 'spring_awakening',
    name: 'Spring Awakening',
    jpName: '春雷の陣',
    icon: '🌸',
    desc: 'Rapid expansion favors Growth & Momentum warlords.',
    favored: ['Growth', 'Momentum'],
    disfavored: ['LowVol']
  },
  {
    id: 'iron_discipline',
    name: 'Iron Discipline',
    jpName: '鉄壁の規律',
    icon: '🏯',
    desc: 'Defensive mastery rewards Quality & Low Volatility guardians.',
    favored: ['Quality', 'LowVol'],
    disfavored: ['Size']
  },
  {
    id: 'golden_harvest',
    name: 'Golden Harvest',
    jpName: '黄金の実り',
    icon: '🌾',
    desc: 'Bountiful harvests empower Value & Yield stewards.',
    favored: ['Value', 'Yield'],
    disfavored: ['Momentum']
  },
  {
    id: 'warring_winds',
    name: 'Warring Winds',
    jpName: '疾風の乱世',
    icon: '⚡',
    desc: 'Turbulent battlefields favor Size & Momentum duelists.',
    favored: ['Size', 'Momentum'],
    disfavored: ['Quality']
  },
  {
    id: 'age_of_culture',
    name: 'Age of Culture',
    jpName: '茶の湯の栄華',
    icon: '🍵',
    desc: 'Cultural renaissance amplifies Yield & Liquidity tacticians.',
    favored: ['Yield', 'Liquidity'],
    disfavored: ['Value']
  },
  {
    id: 'imperial_equilibrium',
    name: 'Imperial Equilibrium',
    jpName: '天下泰平',
    icon: '🌕',
    desc: 'Balanced prosperity compounds Quality, Value & Liquidity.',
    favored: ['Quality', 'Value', 'Liquidity'],
    disfavored: []
  }
];

// Generate factor returns tilted by a macro regime and optional province region
export const generateFactorReturns = (regime = null, region = null, edict = 'balanced') => {
  const result = {};
  const regionTilt = region ? REGION_OMYO_AFFINITY[region] : null;

  FACTORS.forEach(factor => {
    // Realistic positive drift (+3.5% average) + macro/regional signal + moderate noise
    let mean = 0.035;
    if (regime?.favored?.includes(factor)) mean += 0.085;
    if (regime?.disfavored?.includes(factor)) mean -= 0.07;

    if (regionTilt?.favored?.includes(factor)) mean += 0.055;
    if (regionTilt?.disfavored?.includes(factor)) mean -= 0.045;

    // Edict subtle tilts
    if (edict === 'free_markets' && (factor === 'Liquidity' || factor === 'Growth')) mean += 0.035;
    if (edict === 'standing_army' && (factor === 'Momentum' || factor === 'Quality')) mean += 0.035;
    if (edict === 'way_of_tea' && (factor === 'Yield' || factor === 'LowVol')) mean += 0.035;

    const noise = (Math.random() * 2 - 1) * 0.055;
    const clamped = Math.max(-0.14, Math.min(0.22, mean + noise));
    result[factor] = clamped.toFixed(3);
  });

  return result;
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
    lastTurnPortfolioReturn: 0,
    history: [
      {
        turn: 1,
        portfolio: 1.00,
        benchmark: 1.00,
        regime: regime.name
      }
    ]
  };
};

// Compute average factor exposure (0-10) for a squad of placedUnits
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

// Evaluate how well the current squad fits a given Omyo return environment / province region
export const evaluateSquadFieldFit = (placedUnits = [], currentReturns = {}, region = null) => {
  if (!placedUnits || placedUnits.length === 0) {
    return { scorePct: 0, rating: 'NEUTRAL', color: 'text-slate-300', label: 'Neutral' };
  }

  const effectiveReturns = { ...currentReturns };
  const regionTilt = region ? REGION_OMYO_AFFINITY[region] : null;
  if (regionTilt) {
    regionTilt.favored.forEach(f => {
      effectiveReturns[f] = (parseFloat(effectiveReturns[f] || 0) + 0.055).toFixed(3);
    });
    regionTilt.disfavored.forEach(f => {
      effectiveReturns[f] = (parseFloat(effectiveReturns[f] || 0) - 0.045).toFixed(3);
    });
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

  if (scorePct >= 6) return { scorePct, rating: 'STRONG', color: 'text-emerald-400', label: '🔥 Strong Fit' };
  if (scorePct >= 2) return { scorePct, rating: 'GOOD', color: 'text-green-300', label: '✨ Good Fit' };
  if (scorePct <= -2) return { scorePct, rating: 'WEAK', color: 'text-red-400', label: '⚠️ Headwind' };
  return { scorePct, rating: 'NEUTRAL', color: 'text-slate-300', label: 'Neutral Fit' };
};

// Advance Omyo state by 1 turn: compound factor indices, squad portfolio vs benchmark, and shift regime periodically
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
    nextIndices[f] = Math.round(prevIdx * (1 + r) * 1000) / 1000;
    benchmarkSum += r;
  });

  const benchmarkReturn = benchmarkSum / FACTORS.length;

  // Player's Portfolio Return = weighted by squad's factor exposures + Shrine compounding boost
  const squadExp = getSquadFactorExposure(placedUnits);
  let weightedSum = 0;
  let weightTotal = 0;
  FACTORS.forEach(f => {
    const w = Math.max(0.5, squadExp[f] || 0);
    weightedSum += w * parseFloat(turnReturns[f] || 0);
    weightTotal += w;
  });

  const shrineAlpha = shrineCount * 0.012; // Each Shrine adds +1.2% compounding alpha per turn
  const portfolioReturn = (weightTotal > 0 ? weightedSum / weightTotal : benchmarkReturn) + shrineAlpha;

  const nextPortfolioIndex = Math.max(0.75, Math.round((base.portfolioIndex || 1.0) * (1 + portfolioReturn) * 1000) / 1000);
  const nextBenchmarkIndex = Math.max(0.75, Math.round((base.benchmarkIndex || 1.0) * (1 + benchmarkReturn) * 1000) / 1000);

  const nextHistory = [
    ...(base.history || []),
    {
      turn: nextTurnNumber,
      portfolio: Number(nextPortfolioIndex.toFixed(2)),
      benchmark: Number(nextBenchmarkIndex.toFixed(2)),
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
    lastTurnPortfolioReturn: Math.round(portfolioReturn * 1000) / 10,
    history: nextHistory
  };
};

// Map factor returns to meaningful battle stat modifications
// Combines current field factor returns + optional long-run compounded factor index!
export const applyFactorReturns = (unit, factorReturns, factorScores, cumulativeIndices = null) => {
  const mods = { hp: 0, atk: 0, def: 0, spd: 0, mp: 0 };

  FACTORS.forEach(factor => {
    const score = factorScores[factor] || 0; // 0-10 scale
    const fieldReturn = parseFloat(factorReturns?.[factor] || 0);
    // Add long-run compounded drift bonus if cumulativeIndices is present!
    const compoundedDrift = cumulativeIndices ? ((cumulativeIndices[factor] || 1.0) - 1.0) * 0.45 : 0;
    const totalSignal = fieldReturn + compoundedDrift;
    // Meaningful impact so choosing the right team for the field visibly matters!
    const impact = (score / 10) * totalSignal * 220;

    switch (factor) {
      case 'Quality':
        mods.def += impact * 0.8;
        mods.hp += impact * 0.5;
        break;
      case 'Momentum':
        mods.spd += impact * 0.5;
        mods.atk += impact * 0.6;
        break;
      case 'Value':
        mods.hp += impact * 0.7;
        mods.def += impact * 0.35;
        break;
      case 'Growth':
        mods.atk += impact * 0.75;
        mods.mp += impact * 0.3;
        break;
      case 'LowVol':
        mods.def += impact * 0.65;
        mods.hp += impact * 0.45;
        break;
      case 'Size':
        mods.spd += impact * 0.6;
        mods.atk += impact * 0.4;
        break;
      case 'Yield':
        mods.mp += impact * 0.65;
        mods.hp += impact * 0.45;
        break;
      case 'Liquidity':
        mods.spd += impact * 0.45;
        mods.mp += impact * 0.55;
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
