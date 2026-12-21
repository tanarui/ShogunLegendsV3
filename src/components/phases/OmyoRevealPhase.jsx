import React, { useState } from 'react';
import { Sword, GraduationCap, ArrowLeft } from 'lucide-react';
import { AXIS_META } from '../../modules/quiz.js';
import { t, getHeroName } from '../../modules/translations.js';
import { getElementInfo, getShortHeroName } from '../../data/kidFriendly.js';
import { triggerSound } from '../../utils/battleUtils.js';
import { SamuraiSprite } from '../SamuraiArt.jsx';

const getUnitElementSummary = (u, rankAmongTeam = 99) => {
  const m = u?.factorMods || {};
  const score = (m.atk || 0) + (m.def || 0) + (m.spd || 0) + ((m.hp || 0) / 10);
  // Find their biggest positive stat delta to display!
  const statPairs = [
    { k: 'ATK', v: m.atk || 0, icon: '⚔️' },
    { k: 'DEF', v: m.def || 0, icon: '🛡️' },
    { k: 'SPD', v: m.spd || 0, icon: '💨' },
    { k: 'HP', v: m.hp || 0, icon: '❤️' }
  ].sort((a, b) => b.v - a.v);
  const topStat = statPairs[0];
  const statChip = topStat && topStat.v >= 2 ? `${topStat.icon}+${topStat.v} ${topStat.k}` : (score < 0 ? '❄️ Slowed' : '✓ Normal');

  if (rankAmongTeam === 0 && score >= 8) {
    return { score, label: '⭐ MVP!', statChip, badgeClass: 'bg-amber-400/95 text-black border-yellow-200' };
  }
  if (rankAmongTeam <= 2 && score >= 6) {
    return { score, label: '🔥 Boosted', statChip, badgeClass: 'bg-emerald-900/90 text-emerald-300 border-emerald-400/60' };
  }
  if (score <= -3) {
    return { score, label: '❄️ Chilly', statChip, badgeClass: 'bg-red-950/90 text-red-300 border-red-400/60' };
  }
  return { score, label: '✓ Steady', statChip, badgeClass: 'bg-slate-800 text-slate-300 border-slate-700' };
};

const OmyoRevealPhase = ({
  phase,
  factorReturns,
  units = [],
  language,
  setShowOmyoReveal,
  proceedToBattle,
  onCancel
}) => {
  const [scholarView, setScholarView] = useState(false);

  if (phase !== 'omyo_reveal' || !factorReturns) return null;

  const sortedFactors = Object.entries(factorReturns)
    .map(([factor, val]) => ({ factor, ret: parseFloat(val) * 100 }))
    .sort((a, b) => b.ret - a.ret);

  const boostedElements = sortedFactors.filter(f => f.ret >= 1).slice(0, 3);
  const weakElements = sortedFactors.filter(f => f.ret <= -1).slice(-2);

  const playerUnits = units.filter(u => u.isPlayer);
  const enemyUnits = units.filter(u => !u.isPlayer);

  const rankTeam = (team) => {
    const scored = team.map(u => {
      const m = u?.factorMods || {};
      return { id: u.id, score: (m.atk || 0) + (m.def || 0) + (m.spd || 0) + ((m.hp || 0) / 10) };
    }).sort((a, b) => b.score - a.score);
    const map = {};
    scored.forEach((s, i) => { map[s.id] = i; });
    return map;
  };
  const playerRanks = rankTeam(playerUnits);
  const enemyRanks = rankTeam(enemyUnits);

  return (
    <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center justify-center max-w-4xl mx-auto w-full relative">
      <div className="relative z-10 bg-slate-900/95 rounded-3xl shadow-2xl p-5 sm:p-6 border border-purple-500/40 w-full space-y-4">
        {/* Compact Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-purple-300 font-bold">
              🌤️ Today&apos;s Battlefield Weather
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-sky-300 to-emerald-300">
              {scholarView ? t('omyoRevelation', language) : 'Battlefield Elements!'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {onCancel && (
              <button
                onClick={() => { triggerSound('click'); onCancel(); }}
                className="px-3.5 py-2 rounded-full text-xs font-bold border bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200 flex items-center gap-1 transition-colors"
              >
                <ArrowLeft size={14} /> Cancel
              </button>
            )}
            <button
              onClick={() => setScholarView(!scholarView)}
              className={`px-3 py-2 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-colors ${scholarView ? 'bg-indigo-600 border-indigo-300 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'}`}
            >
              <GraduationCap size={14} /> {scholarView ? 'Kid View' : 'Scholar View'}
            </button>
            <button
              onClick={() => {
                triggerSound('click');
                setShowOmyoReveal(false);
                proceedToBattle();
              }}
              className="bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-black px-7 py-2.5 rounded-full font-black text-base shadow-lg shadow-amber-900/40 transform hover:scale-105 transition-all flex items-center gap-2"
            >
              <Sword size={18} /> Start Battle!
            </button>
          </div>
        </div>

        {/* Squad Matchup Preview with WHO IS POWERED UP! */}
        {playerUnits.length > 0 && enemyUnits.length > 0 && (
          <div className="bg-slate-950/80 rounded-2xl p-3.5 border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-[11px] font-black uppercase text-sky-400 mb-2">Your Team — Weather Boosts</div>
              <div className="flex justify-between gap-1.5">
                {playerUnits.map(u => {
                  const boost = getUnitElementSummary(u, playerRanks[u.id]);
                  return (
                    <div key={u.id} className="flex flex-col items-center w-1/5 text-center bg-slate-900/80 rounded-xl p-1.5 border border-slate-800">
                      <SamuraiSprite role={u.role} heroKey={u.mbti} isPlayer={true} size={42} />
                      <span className="text-[10px] font-bold text-white truncate w-full mt-0.5">
                        {getShortHeroName(u.mbti, u.name)}
                      </span>
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full border mt-1 whitespace-nowrap ${boost.badgeClass}`}>
                        {boost.label}
                      </span>
                      <span className="text-[9px] font-mono text-emerald-300 mt-0.5 whitespace-nowrap">{boost.statChip}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="border-t md:border-t-0 md:border-l border-slate-800 pt-2 md:pt-0 md:pl-4">
              <div className="text-[11px] font-black uppercase text-red-400 mb-2">Rival Defenders</div>
              <div className="flex justify-between gap-1.5">
                {enemyUnits.map(u => {
                  const boost = getUnitElementSummary(u, enemyRanks[u.id]);
                  return (
                    <div key={u.id} className="flex flex-col items-center w-1/5 text-center bg-slate-900/80 rounded-xl p-1.5 border border-slate-800">
                      <SamuraiSprite role={u.role} heroKey={u.mbti} isPlayer={false} size={42} flip={true} />
                      <span className="text-[10px] font-bold text-red-200 truncate w-full mt-0.5">
                        {getShortHeroName(u.mbti, u.name)}
                      </span>
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full border mt-1 whitespace-nowrap ${boost.badgeClass}`}>
                        {boost.label}
                      </span>
                      <span className="text-[9px] font-mono text-amber-200/80 mt-0.5 whitespace-nowrap">{boost.statChip}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Kid-Friendly Elemental Forecast OR Full 8-Factor Scholar Grid */}
        {!scholarView ? (
          <div className="bg-gradient-to-br from-indigo-950/60 to-emerald-950/35 rounded-2xl p-4 border border-indigo-500/30 space-y-3">
            <div className="text-xs font-bold text-amber-200 text-center">
              ✨ Magical winds blow across the battlefield! Heroes matching today&apos;s bright elements get extra Attack, Defense &amp; Speed!
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-emerald-950/45 border border-emerald-500/40 rounded-xl p-3 space-y-2">
                <div className="text-xs font-black text-emerald-300 uppercase">🔥 Strong Elements Today</div>
                <div className="space-y-1.5">
                  {(boostedElements.length > 0 ? boostedElements : sortedFactors.slice(0, 3)).map(({ factor }) => {
                    const elem = getElementInfo(factor);
                    return (
                      <div key={factor} className="flex items-center justify-between bg-black/30 px-2.5 py-1.5 rounded-lg text-xs">
                        <span className="font-bold text-white">{elem.icon} {elem.name}</span>
                        <span className="text-[11px] text-emerald-300">{elem.effect}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="bg-slate-900/70 border border-red-500/30 rounded-xl p-3 space-y-2">
                <div className="text-xs font-black text-red-300 uppercase">❄️ Chilly Elements Today</div>
                <div className="space-y-1.5">
                  {weakElements.length > 0 ? weakElements.map(({ factor }) => {
                    const elem = getElementInfo(factor);
                    return (
                      <div key={factor} className="flex items-center justify-between bg-black/30 px-2.5 py-1.5 rounded-lg text-xs">
                        <span className="font-bold text-slate-200">{elem.icon} {elem.name}</span>
                        <span className="text-[11px] text-red-300">Slightly weaker today</span>
                      </div>
                    );
                  }) : (
                    <div className="text-xs text-slate-300 italic py-2">Clear skies — no weak elements today!</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-br from-purple-900/25 to-emerald-900/20 rounded-2xl p-4 border border-purple-500/25">
            <div className="text-xs font-bold uppercase tracking-wider text-yellow-300 mb-2.5 text-center">
              Scholar Factor Returns (Green boosts aligned heroes · Red weakens)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {sortedFactors.map(({ factor, ret }) => {
                const isPositive = ret >= 0;
                const elem = getElementInfo(factor);
                return (
                  <div
                    key={factor}
                    className={`p-2.5 rounded-xl border ${isPositive ? 'border-emerald-500/50 bg-emerald-950/35' : 'border-red-500/50 bg-red-950/35'}`}
                  >
                    <div className="text-[10px] text-slate-400 truncate">{elem.icon} {elem.name}</div>
                    <div className="flex items-baseline justify-between mt-0.5">
                      <span className="font-bold text-xs text-slate-200 truncate">{AXIS_META[factor]?.label || factor}</span>
                      <span className={`text-base font-black font-mono ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                        {isPositive ? '+' : ''}{ret.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OmyoRevealPhase;
