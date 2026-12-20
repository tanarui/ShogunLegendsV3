import React from 'react';
import { Sword } from 'lucide-react';
import { AXIS_META } from '../../modules/quiz.js';
import { t } from '../../modules/translations.js';
import { SamuraiSprite } from '../SamuraiArt.jsx';

const OmyoRevealPhase = ({
  phase,
  factorReturns,
  factorScores,
  units = [],
  language,
  setShowOmyoReveal,
  proceedToBattle
}) => {
  if (phase !== 'omyo_reveal' || !factorReturns) return null;

  const sortedFactors = Object.entries(factorReturns)
    .map(([factor, val]) => ({ factor, ret: parseFloat(val) * 100 }))
    .sort((a, b) => b.ret - a.ret);

  const playerUnits = units.filter(u => u.isPlayer);
  const enemyUnits = units.filter(u => !u.isPlayer);

  return (
    <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center justify-center max-w-4xl mx-auto w-full relative">
      <div className="relative z-10 bg-slate-900/95 rounded-3xl shadow-2xl p-5 sm:p-6 border border-purple-500/40 w-full space-y-4">
        {/* Compact Omyo Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-purple-300 font-bold">⚡ Battlefield Forecast</div>
            <h1 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-blue-400 to-emerald-400">
              {t('omyoRevelation', language)}
            </h1>
          </div>
          <button
            onClick={() => {
              setShowOmyoReveal(false);
              proceedToBattle();
            }}
            className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-black px-7 py-3 rounded-full font-black text-base shadow-lg shadow-amber-900/40 transform hover:scale-105 transition-all flex items-center gap-2"
          >
            <Sword size={18} /> {t('enterBattlefield', language)}
          </button>
        </div>

        {/* Squad Matchup Preview (SD Samurai Icons!) */}
        {playerUnits.length > 0 && enemyUnits.length > 0 && (
          <div className="bg-slate-950/70 rounded-2xl p-3.5 border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase text-blue-400 mb-2">Your Vanguard</div>
              <div className="flex justify-between gap-1">
                {playerUnits.map(u => (
                  <div key={u.id} className="flex flex-col items-center w-1/5 text-center">
                    <SamuraiSprite role={u.role} isPlayer={true} size={38} />
                    <span className="text-[10px] font-bold text-white truncate w-full mt-0.5">{u.name.split(' ')[0]}</span>
                    {u.level > 1 && <span className="text-[9px] text-amber-300 font-mono">Lv.{u.level}</span>}
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t md:border-t-0 md:border-l border-slate-800 pt-2 md:pt-0 md:pl-3">
              <div className="text-[11px] font-bold uppercase text-red-400 mb-2">Opposing Garrison</div>
              <div className="flex justify-between gap-1">
                {enemyUnits.map(u => (
                  <div key={u.id} className="flex flex-col items-center w-1/5 text-center">
                    <SamuraiSprite role={u.role} isPlayer={false} size={38} flip={true} />
                    <span className="text-[10px] font-bold text-red-200 truncate w-full mt-0.5">{u.name.split(' ')[0]}</span>
                    {u.level > 1 && <span className="text-[9px] text-orange-300 font-mono">Lv.{u.level}</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Compact 8-Element Grid — fits comfortably above the fold! */}
        <div className="bg-gradient-to-br from-purple-900/25 to-emerald-900/20 rounded-2xl p-4 border border-purple-500/25">
          <div className="text-xs font-bold uppercase tracking-wider text-yellow-300 mb-2.5 text-center">
            Active Field Omyo Winds (Green boosts aligned heroes · Red weakens)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {sortedFactors.map(({ factor, ret }) => {
              const isPositive = ret >= 0;
              const elementDesc = {
                Quality: t('earthStability', language),
                Momentum: t('windSwiftness', language),
                Value: t('stoneEndurance', language),
                Growth: t('flameAmbition', language),
                LowVol: t('waterCalm', language),
                Size: t('thunderBoldness', language),
                Yield: t('lightNurturing', language),
                Liquidity: t('mistFlow', language)
              }[factor] || factor;

              return (
                <div
                  key={factor}
                  className={`p-2.5 rounded-xl border ${isPositive ? 'border-emerald-500/50 bg-emerald-950/35' : 'border-red-500/50 bg-red-950/35'}`}
                >
                  <div className="text-[10px] text-slate-400 truncate">{elementDesc}</div>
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
      </div>
    </div>
  );
};

export default OmyoRevealPhase;
