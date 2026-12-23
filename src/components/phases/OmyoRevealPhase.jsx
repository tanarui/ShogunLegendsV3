import React, { useState } from 'react';
import { Sword, GraduationCap, ArrowLeft } from 'lucide-react';
import { AXIS_META } from '../../modules/quiz.js';
import { t } from '../../modules/translations.js';
import { getElementInfo, getShortHeroName } from '../../data/kidFriendly.js';
import { triggerSound } from '../../utils/battleUtils.js';
import { SamuraiSprite } from '../SamuraiArt.jsx';

const getUnitElementSummary = (u, rankAmongTeam = 99, lang = 'en') => {
  const isJa = lang === 'ja';
  const m = u?.factorMods || {};
  const score = (m.atk || 0) * 1.15 + (m.def || 0) + (m.spd || 0) * 1.8 + ((m.hp || 0) * 0.35);
  const statPairs = [
    { k: isJa ? '攻' : 'ATK', v: m.atk || 0, icon: '⚔️' },
    { k: isJa ? '防' : 'DEF', v: m.def || 0, icon: '🛡️' },
    { k: isJa ? '速' : 'SPD', v: m.spd || 0, icon: '💨' },
    { k: 'HP', v: m.hp || 0, icon: '❤️' }
  ].sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  const topStat = statPairs[0];
  const secondStat = statPairs[1];
  const statChip = topStat && Math.abs(topStat.v) >= 2
    ? `${topStat.icon}${topStat.v > 0 ? '+' : ''}${topStat.v} ${topStat.k}`
    : (isJa ? '✓ 平常' : '✓ Normal');
  const subChip = secondStat && Math.abs(secondStat.v) >= 3
    ? `${secondStat.icon}${secondStat.v > 0 ? '+' : ''}${secondStat.v} ${secondStat.k}`
    : '';
  const isDebuffed = score <= -8;

  if (rankAmongTeam === 0 && score >= 20) {
    return { score, label: isJa ? '🔥 陰陽覚醒!' : '🔥 Omyo Surge!', statChip, subChip, isDebuffed: false, badgeClass: 'bg-amber-400/95 text-black border-yellow-200' };
  }
  if (score >= 10) {
    return { score, label: isJa ? '🔥 追い風' : '🔥 Boosted', statChip, subChip, isDebuffed: false, badgeClass: 'bg-emerald-900/90 text-emerald-300 border-emerald-400/60' };
  }
  if (isDebuffed) {
    return { score, label: isJa ? '❄️ 陰陽逆風' : '❄️ Weakened', statChip, subChip, isDebuffed: true, badgeClass: 'bg-rose-950/95 text-rose-300 border-rose-400/70' };
  }
  return { score, label: isJa ? '✓ 互角' : '✓ Steady', statChip, subChip, isDebuffed: false, badgeClass: 'bg-slate-800 text-slate-300 border-slate-700' };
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

  const isJa = language === 'ja';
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

  // Tactical Battle Difficulty & Omyo Power Analysis!
  const calcArmyPower = (team) => team.reduce((s, u) => s + (u.atk || 0) * 1.4 + (u.def || 0) * 1.1 + (u.spd || 0) * 1.3 + (u.maxHp || 0) * 0.25, 0);
  const calcOmyoNet = (team) => Math.round(team.reduce((s, u) => {
    const m = u.factorMods || {};
    return s + (m.atk || 0) * 1.15 + (m.def || 0) + (m.spd || 0) * 1.8 + (m.hp || 0) * 0.35;
  }, 0) / Math.max(1, team.length));

  const myPower = Math.round(calcArmyPower(playerUnits));
  const foePower = Math.round(calcArmyPower(enemyUnits));
  const powerRatio = foePower > 0 ? myPower / foePower : 1;
  const myAvgLv = (playerUnits.reduce((s, u) => s + (u.level || 1), 0) / Math.max(1, playerUnits.length)).toFixed(1);
  const foeAvgLv = (enemyUnits.reduce((s, u) => s + (u.level || 1), 0) / Math.max(1, enemyUnits.length)).toFixed(1);
  const myOmyoNet = calcOmyoNet(playerUnits);
  const foeOmyoNet = calcOmyoNet(enemyUnits);
  const omyoEdge = myOmyoNet - foeOmyoNet;

  const isHardFight = powerRatio < 0.88;
  const isFavorableFight = powerRatio >= 1.08;
  const verdictBadge = isHardFight
    ? { cls: 'bg-rose-950/90 border-rose-400 text-rose-200', tag: isJa ? '🔴 苦戦必至！撤退も視野に' : '🔴 HARD BATTLE — Tough Odds!' }
    : isFavorableFight
      ? { cls: 'bg-emerald-950/85 border-emerald-400 text-emerald-200', tag: isJa ? '🟢 自軍優勢！一気に押し切れ！' : '🟢 FAVORABLE — Strong Advantage!' }
      : { cls: 'bg-amber-950/85 border-amber-400 text-amber-200', tag: isJa ? '🟡 互角の接戦！手動采配が鍵' : '🟡 CLOSE FIGHT — Strategy Matters!' };

  const tacticalHint = (() => {
    if (isHardFight) {
      if (omyoEdge <= -12 && parseFloat(foeAvgLv) > parseFloat(myAvgLv) + 0.8) {
        return isJa ? '💡 敵Lvが高く陰陽も不利。「戻る（全額返還）」で編成を見直すか、周囲の城で鍛えてから挑もう。' : '💡 Outleveled AND Omyo favors enemy! Click Cancel (full refund) to swap squad or level up on easier castles.';
      }
      if (omyoEdge <= -10) {
        return isJa ? '💡 陰陽が敵に有利。一度戻って有利属性の武将へ入れ替えると戦況が大きく好転する。' : '💡 Omyo favors the enemy! Cancel (full refund) and swap in heroes matching today’s boosted elements.';
      }
      return isJa ? '💡 敵の戦力・Lvが上。無理せず戻って他の城を攻めるか、手動指揮で敵総大将を集中攻撃しよう。' : '💡 Enemy outpowers your squad! Cancel to attack an easier castle first, or focus-fire the enemy Leader manually.';
    }
    if (!isFavorableFight && omyoEdge < 0) {
      return isJa ? '💡 陰陽はやや敵寄り。手動指揮で回復や奥義を的確に使えば勝機あり。' : '💡 Slight Omyo edge to enemy — use manual skills & guard smartly to win!';
    }
    return isJa ? '✨ 戦力・陰陽ともに好条件！勢いに乗って一気に制圧しよう。' : '✨ Great power & Omyo position — press the attack!';
  })();

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col items-center max-w-4xl mx-auto w-full relative">
      <div className="relative z-10 bg-slate-900/95 rounded-3xl shadow-2xl p-3.5 sm:p-6 border border-purple-500/40 w-full space-y-3 sm:space-y-3.5 my-auto">
        {/* Compact Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-purple-300 font-bold">
              {isJa ? '🔮 陰陽師・開戦前予測' : '🔮 Omyo-ji Pre-Battle Forecast'}
            </div>
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-sky-300 to-emerald-300">
              {scholarView ? t('omyoRevelation', language) : (isJa ? '戦場の陰陽予測' : 'Battlefield Elements!')}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {onCancel && (
              <button
                onClick={() => { triggerSound('click'); onCancel(); }}
                className={`px-3.5 py-2 rounded-full text-xs font-black border flex items-center gap-1 transition-colors ${isHardFight ? 'bg-rose-700 hover:bg-rose-600 border-rose-300 text-white animate-pulse' : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200'}`}
              >
                <ArrowLeft size={14} /> {isJa ? (isHardFight ? '戻る（全額返還）' : '戻る') : (isHardFight ? 'Retreat (Refund)' : 'Cancel')}
              </button>
            )}
            <button
              onClick={() => setScholarView(!scholarView)}
              className={`px-3 py-2 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-colors ${scholarView ? 'bg-indigo-600 border-indigo-300 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'}`}
            >
              <GraduationCap size={14} /> {scholarView ? (isJa ? '簡易表示' : 'Simple') : (isJa ? '詳細分析' : 'Scholar')}
            </button>
            <button
              onClick={() => {
                triggerSound('click');
                setShowOmyoReveal(false);
                proceedToBattle();
              }}
              className="bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-black px-6 py-2.5 rounded-full font-black text-sm sm:text-base shadow-lg shadow-amber-900/40 transform hover:scale-105 transition-all flex items-center gap-2"
            >
              <Sword size={17} /> {isJa ? '開戦！' : 'Start Battle!'}
            </button>
          </div>
        </div>

        {/* Tactical Difficulty & Omyo Hint Banner */}
        {playerUnits.length > 0 && enemyUnits.length > 0 && (
          <div className={`rounded-2xl border-2 px-4 py-2.5 space-y-1.5 ${verdictBadge.cls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-black">{verdictBadge.tag}</span>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono font-bold">
                <span className="bg-black/40 px-2 py-0.5 rounded border border-white/15">
                  ⚔️ {isJa ? `戦力 ${myPower} vs ${foePower}` : `Power ${myPower} vs ${foePower}`}
                </span>
                <span className={`bg-black/40 px-2 py-0.5 rounded border ${parseFloat(myAvgLv) < parseFloat(foeAvgLv) - 0.8 ? 'border-rose-400 text-rose-200' : 'border-white/15 text-slate-100'}`}>
                  ⭐ Lv.{myAvgLv} vs Lv.{foeAvgLv}
                </span>
                <span className={`bg-black/40 px-2 py-0.5 rounded border ${omyoEdge >= 8 ? 'border-emerald-400 text-emerald-200' : omyoEdge <= -8 ? 'border-rose-400 text-rose-200' : 'border-white/15 text-slate-200'}`}>
                  ☯️ {isJa ? `陰陽差 ${omyoEdge >= 0 ? '+' : ''}${omyoEdge}` : `Omyo Edge ${omyoEdge >= 0 ? '+' : ''}${omyoEdge}`}
                </span>
              </div>
            </div>
            <div className="text-xs font-bold text-white/95">{tacticalHint}</div>
          </div>
        )}

        {/* Squad Matchup Preview */}
        {playerUnits.length > 0 && enemyUnits.length > 0 && (
          <div className="bg-slate-950/80 rounded-2xl p-3.5 border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-[11px] font-black uppercase text-sky-400 mb-2">
                {isJa ? '自軍の陰陽補正' : 'Your Team — Weather Boosts'}
              </div>
              <div className="flex justify-between gap-1.5">
                {playerUnits.map(u => {
                  const boost = getUnitElementSummary(u, playerRanks[u.id], language);
                  return (
                    <div key={u.id} className="flex flex-col items-center w-1/5 text-center bg-slate-900/80 rounded-xl p-1.5 border border-slate-800">
                      <SamuraiSprite role={u.role} heroKey={u.mbti} isPlayer={true} size={42} />
                      <span className="text-[10px] font-bold text-white truncate w-full mt-0.5">
                        {getShortHeroName(u.mbti, u.name, language)}
                      </span>
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full border mt-1 whitespace-nowrap ${boost.badgeClass}`}>
                        {boost.label}
                      </span>
                      <span className={`text-[9px] font-mono font-bold mt-0.5 whitespace-nowrap ${boost.isDebuffed ? 'text-rose-300' : 'text-emerald-300'}`}>{boost.statChip}</span>
                      {boost.subChip && (
                        <span className={`text-[8px] font-mono whitespace-nowrap ${boost.isDebuffed ? 'text-rose-400/90' : 'text-emerald-400/85'}`}>{boost.subChip}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="border-t md:border-t-0 md:border-l border-slate-800 pt-2 md:pt-0 md:pl-4">
              <div className="text-[11px] font-black uppercase text-red-400 mb-2">
                {isJa ? '敵の守備隊' : 'Rival Defenders'}
              </div>
              <div className="flex justify-between gap-1.5">
                {enemyUnits.map(u => {
                  const boost = getUnitElementSummary(u, enemyRanks[u.id], language);
                  return (
                    <div key={u.id} className="flex flex-col items-center w-1/5 text-center bg-slate-900/80 rounded-xl p-1.5 border border-slate-800">
                      <SamuraiSprite role={u.role} heroKey={u.mbti} isPlayer={false} size={42} flip={true} />
                      <span className="text-[10px] font-bold text-red-200 truncate w-full mt-0.5">
                        {isJa && u.customShortJaName ? u.customShortJaName : (!isJa && u.customShortName) ? u.customShortName : getShortHeroName(u.mbti, u.name, language)}
                      </span>
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full border mt-1 whitespace-nowrap ${boost.badgeClass}`}>
                        {boost.label}
                      </span>
                      <span className={`text-[9px] font-mono font-bold mt-0.5 whitespace-nowrap ${boost.isDebuffed ? 'text-rose-300' : 'text-amber-200'}`}>{boost.statChip}</span>
                      {boost.subChip && (
                        <span className={`text-[8px] font-mono whitespace-nowrap ${boost.isDebuffed ? 'text-rose-400/90' : 'text-amber-300/80'}`}>{boost.subChip}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Elemental Forecast OR Scholar Grid */}
        {!scholarView ? (
          <div className="bg-gradient-to-br from-indigo-950/60 to-emerald-950/35 rounded-2xl p-3.5 border border-indigo-500/30">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-emerald-950/45 border border-emerald-500/40 rounded-xl p-3 space-y-2">
                <div className="text-xs font-black text-emerald-300 uppercase">
                  {isJa ? '🔥 有利な陰陽属性' : '🔥 Strong Elements Today'}
                </div>
                <div className="space-y-1.5">
                  {(boostedElements.length > 0 ? boostedElements : sortedFactors.slice(0, 3)).map(({ factor }) => {
                    const elem = getElementInfo(factor, language);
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
                <div className="text-xs font-black text-red-300 uppercase">
                  {isJa ? '❄️ 不利な陰陽属性' : '❄️ Chilly Elements Today'}
                </div>
                <div className="space-y-1.5">
                  {weakElements.length > 0 ? weakElements.map(({ factor }) => {
                    const elem = getElementInfo(factor, language);
                    return (
                      <div key={factor} className="flex items-center justify-between bg-black/30 px-2.5 py-1.5 rounded-lg text-xs">
                        <span className="font-bold text-slate-200">{elem.icon} {elem.name}</span>
                        <span className="text-[11px] text-red-300">{isJa ? '能力がやや低下' : 'Slightly weaker today'}</span>
                      </div>
                    );
                  }) : (
                    <div className="text-xs text-slate-300 italic py-2">
                      {isJa ? '快晴。不利な属性はありません。' : 'Clear skies — no weak elements today!'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-br from-purple-900/25 to-emerald-900/20 rounded-2xl p-4 border border-purple-500/25">
            <div className="text-xs font-bold uppercase tracking-wider text-yellow-300 mb-2.5 text-center">
              {isJa ? '陰陽詳細分析（緑＝強化・赤＝弱体）' : 'Scholar Factor Returns (Green boosts aligned heroes · Red weakens)'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {sortedFactors.map(({ factor, ret }) => {
                const isPositive = ret >= 0;
                const elem = getElementInfo(factor, language);
                return (
                  <div
                    key={factor}
                    className={`p-2.5 rounded-xl border ${isPositive ? 'border-emerald-500/50 bg-emerald-950/35' : 'border-red-500/50 bg-red-950/35'}`}
                  >
                    <div className="text-[10px] text-slate-400 truncate">{elem.icon} {elem.name}</div>
                    <div className="flex items-baseline justify-between mt-0.5">
                      <span className="font-bold text-xs text-slate-200 truncate">{isJa ? elem.scholarLabel : (AXIS_META[factor]?.label || factor)}</span>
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
