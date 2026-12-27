// BattlePhase.jsx - Battle phase component
// Note: This is a large component (~740 lines). Consider splitting into sub-components if it grows further.
import React, { useState, useEffect, useRef } from 'react';
import { 
  Sword, Shield, Star, HelpCircle, HeartCrack, Bot, GraduationCap, Play, Pause, Volume2, VolumeX, LogOut
} from 'lucide-react';
import { isSoundMuted, toggleSoundMuted } from '../../utils/soundFx.js';
import { getShortHeroName, getElementInfo } from '../../data/kidFriendly.js';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine } from 'recharts';
import { AXIS_META } from '../../modules/quiz.js';
import { getFactorScoresFromMBTI } from '../../utils/gameUtils.js';
import { getSkillTargetMode } from '../../utils/battleUtils.js';
import { t, getHeroName, getSkillName, getSkillDesc } from '../../modules/translations.js';
import UnitCard from '../UnitCard.jsx';
import { BattleClashStage, SamuraiSprite } from '../SamuraiArt.jsx';

const BattlePhase = ({
  phase,
  units,
  factorReturns,
  factorScores,
  showOmyoImpact,
  setShowOmyoImpact,
  showStartOverlay,
  setShowStartOverlay,
  showHelp,
  setShowHelp,
  isChallengeMode,
  isHellMode,
  selectedAction,
  handleAction,
  battleLog,
  turnQueue,
  activeUnit,
  activeEff,
  isPlayerDemoralized,
  isAutoBattle,
  setIsAutoBattle,
  battleSpeed = 1,
  setBattleSpeed,
  currentActorId,
  battleStats,
  isPvPMode,
  language,
  processing,
  battleFx,
  screenShake = false,
  onExitBattle
}) => {
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [confirmExit, setConfirmExit] = useState(false);
  const [showMoreControls, setShowMoreControls] = useState(false);
  // Sequential aura animation - show each unit's aura one by one (one-time at battle start)
  const [auraSequence, setAuraSequence] = useState({});
  const battleStartTime = battleStats?.startTime || 0;
  const auraSequenceRef = useRef(null);

  // If showOmyoImpact is true but factorReturns is missing/empty, auto-transition to startOverlay
  useEffect(() => {
    if (showOmyoImpact && (!factorReturns || Object.keys(factorReturns).length === 0)) {
      setShowOmyoImpact(false);
      setShowStartOverlay(true);
    }
  }, [showOmyoImpact, factorReturns, setShowOmyoImpact, setShowStartOverlay]);

  useEffect(() => {
    // Reset if battle hasn't started
    if (battleStartTime === 0) {
      setAuraSequence({});
      auraSequenceRef.current = null;
      return;
    }

    // Don't start sequence while overlays are showing
    if (showOmyoImpact || showStartOverlay) {
      return;
    }

    // Only run once per battle start (after overlays close)
    const sequenceKey = `${battleStartTime}_${showOmyoImpact}_${showStartOverlay}`;
    if (auraSequenceRef.current === sequenceKey) {
      return;
    }
    auraSequenceRef.current = sequenceKey;

    // Wait a bit for units to be ready, then start sequence
    const startSequence = () => {
      // Get all units (player first, then enemy) sorted by position (top-left to bottom-right)
      const playerUnits = units.filter(u => u.isPlayer && u.currentHp > 0);
      const enemyUnits = units.filter(u => !u.isPlayer && u.currentHp > 0);
      const allUnits = [...playerUnits, ...enemyUnits];
      
      if (allUnits.length === 0) return;
      
      // Reset and start sequence
      setAuraSequence({});
      
      // Show aura for each unit sequentially with 0.3s delay
      allUnits.forEach((unit, index) => {
        setTimeout(() => {
          setAuraSequence(prev => ({ ...prev, [unit.id]: true }));
          
          // Hide after showing (for the "Up"/"Down" text)
          setTimeout(() => {
            setAuraSequence(prev => ({ ...prev, [unit.id]: false }));
          }, 1500); // Show for 1.5 seconds total
        }, index * 300); // 0.3 seconds between each
      });
    };

    // Small delay to ensure units are ready and overlays are closed
    const timer = setTimeout(startSequence, 200);
    return () => clearTimeout(timer);
  }, [battleStartTime, units, showOmyoImpact, showStartOverlay]);

  if (phase !== 'battle') return null;

  const isJa = language === 'ja';

  return (
    <div className={`flex-col h-full relative flex transition-transform duration-75 ${screenShake ? 'translate-x-1 -translate-y-0.5' : ''}`}>
      {/* Omyo Impact Sequence - This could be extracted to a separate component */}
      {showOmyoImpact && units.length > 0 && factorReturns && (
        <div className="absolute inset-0 z-50 bg-black/95 overflow-y-auto">
          <div className="max-w-5xl w-full mx-auto p-4 space-y-4 min-h-full">
            <div className="text-center mb-4">
              <div className="text-5xl mb-2">⚡</div>
              <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-blue-400 to-emerald-400 mb-1">
                {t('omyoForcesImpacting', language)}
              </h1>
              <p className="text-slate-400 italic text-sm">{t('omyoForcesSubtitle', language)}</p>
              <p className="text-[11px] text-indigo-300/90 mt-1">
                {isJa
                  ? '鉄山・静水→防御/HP · 疾風・迅雷→攻撃/素早さ · 龍炎・陽恵・清流→攻撃/MP/HP · 大地→HP/防御'
                  : 'Quality/LowVol → DEF & HP · Momentum/Size → ATK & SPD · Growth/Yield/Liquidity → ATK, MP & HP · Value → HP & DEF'}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Factor Returns Radar Chart */}
              <div className="bg-slate-900 rounded-xl p-4 border border-purple-500/30">
                <h2 className="text-lg font-bold mb-3 text-purple-400">{t('factorReturnsExposures', language)}</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={(() => {
                    const playerUnits = units.filter(u => u.isPlayer);
                    const enemyUnits = units.filter(u => !u.isPlayer);
                    
                    const playerExposureTotals = {
                      Quality: 0, Momentum: 0, Value: 0, Growth: 0,
                      LowVol: 0, Size: 0, Yield: 0, Liquidity: 0
                    };
                    
                    playerUnits.forEach(u => {
                      const scores = getFactorScoresFromMBTI(u.mbti);
                      Object.keys(playerExposureTotals).forEach(factor => {
                        playerExposureTotals[factor] += scores[factor] || 0;
                      });
                    });
                    
                    const playerCount = playerUnits.length || 1;
                    const playerExposure = {
                      Quality: playerExposureTotals.Quality / playerCount,
                      Momentum: playerExposureTotals.Momentum / playerCount,
                      Value: playerExposureTotals.Value / playerCount,
                      Growth: playerExposureTotals.Growth / playerCount,
                      LowVol: playerExposureTotals.LowVol / playerCount,
                      Size: playerExposureTotals.Size / playerCount,
                      Yield: playerExposureTotals.Yield / playerCount,
                      Liquidity: playerExposureTotals.Liquidity / playerCount
                    };
                    
                    const enemyExposureTotals = {
                      Quality: 0, Momentum: 0, Value: 0, Growth: 0,
                      LowVol: 0, Size: 0, Yield: 0, Liquidity: 0
                    };
                    
                    enemyUnits.forEach(u => {
                      const scores = getFactorScoresFromMBTI(u.mbti);
                      Object.keys(enemyExposureTotals).forEach(factor => {
                        enemyExposureTotals[factor] += scores[factor] || 0;
                      });
                    });
                    
                    const enemyCount = enemyUnits.length || 1;
                    const enemyExposure = {
                      Quality: enemyExposureTotals.Quality / enemyCount,
                      Momentum: enemyExposureTotals.Momentum / enemyCount,
                      Value: enemyExposureTotals.Value / enemyCount,
                      Growth: enemyExposureTotals.Growth / enemyCount,
                      LowVol: enemyExposureTotals.LowVol / enemyCount,
                      Size: enemyExposureTotals.Size / enemyCount,
                      Yield: enemyExposureTotals.Yield / enemyCount,
                      Liquidity: enemyExposureTotals.Liquidity / enemyCount
                    };
                    
                    return Object.entries(factorReturns).map(([factor, ret]) => {
                      const returnPercent = parseFloat(ret) * 100;
                      const returnScaled = ((returnPercent + 15) / 35) * 10;
                      
                      return {
                        factor: isJa ? getElementInfo(factor, 'ja').name : (AXIS_META[factor]?.label || factor),
                        returnValue: returnScaled,
                        returnPercent: returnPercent,
                        playerExposure: playerExposure[factor] || 0,
                        enemyExposure: enemyExposure[factor] || 0,
                        zero: 0
                      };
                    });
                  })()}>
                    <PolarGrid stroke="#374151" />
                    <PolarAngleAxis 
                      dataKey="factor" 
                      tick={{ fill: '#9CA3AF', fontSize: 10 }}
                      className="text-xs"
                    />
                    <PolarRadiusAxis 
                      angle={90} 
                      domain={[0, 10]}
                      tick={{ fill: '#6B7280', fontSize: 9 }}
                    />
                    <Radar
                      name={t('yourTeamExposure', language)}
                      dataKey="playerExposure"
                      stroke="#3B82F6"
                      fill="#3B82F6"
                      fillOpacity={0.2}
                      strokeWidth={2}
                      strokeDasharray="5 3"
                    />
                    <Radar
                      name={t('enemyTeamExposure', language)}
                      dataKey="enemyExposure"
                      stroke="#EF4444"
                      fill="#EF4444"
                      fillOpacity={0.2}
                      strokeWidth={2}
                      strokeDasharray="3 5"
                    />
                    <Radar
                      name={t('factorReturn', language)}
                      dataKey="returnValue"
                      stroke="none"
                      fill="none"
                      strokeWidth={0}
                      dot={(props) => {
                        const { payload, cx, cy } = props;
                        const returnPercent = payload.returnPercent;
                        const isPositive = returnPercent > 0.5;
                        const isNegative = returnPercent < -0.5;
                        const color = isPositive ? '#10B981' : isNegative ? '#EF4444' : '#6B7280';
                        return (
                          <circle
                            cx={cx}
                            cy={cy}
                            r={5}
                            fill={color}
                            stroke={color}
                            strokeWidth={2}
                          />
                        );
                      }}
                      connectNulls={false}
                    />
                    <Tooltip 
                      formatter={(value, name, props) => {
                        if (name === t('factorReturn', language) || name === 'Factor Return') {
                          const percent = props.payload?.returnPercent;
                          return percent !== undefined ? `${percent > 0 ? '+' : ''}${percent.toFixed(1)}%` : `${value.toFixed(1)}`;
                        }
                        return `${value.toFixed(1)} / 10`;
                      }}
                      contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563', borderRadius: '8px' }}
                    />
                    <Legend 
                      wrapperStyle={{ paddingTop: '10px' }}
                      iconType="line"
                      formatter={(value, entry) => (
                        <span style={{ 
                          color: entry.color, 
                          fontSize: '12px'
                        }}>
                          {value}
                        </span>
                      )}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              {/* Stat Impact Horizontal Bar Chart */}
              <div className="bg-slate-900 rounded-xl p-4 border border-slate-700">
                <h2 className="text-lg font-bold mb-3 text-yellow-300">
                  {t('statImpactSummary', language)}
                  {isChallengeMode && <span className="text-xs text-purple-400 ml-2">({t('omyoHedgeActive', language)})</span>}
                </h2>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart 
                    layout="vertical"
                    data={(() => {
                      const playerUnits = units.filter(u => u.isPlayer);
                      const enemyUnits = units.filter(u => !u.isPlayer);
                      
                      const playerTotals = { atk: 0, def: 0, spd: 0, hp: 0, mp: 0 };
                      const enemyTotals = { atk: 0, def: 0, spd: 0, hp: 0, mp: 0 };
                      
                      playerUnits.forEach(u => {
                        if (u.factorMods) {
                          playerTotals.atk += u.factorMods.atk || 0;
                          playerTotals.def += u.factorMods.def || 0;
                          playerTotals.spd += u.factorMods.spd || 0;
                          playerTotals.hp += u.factorMods.hp || 0;
                          playerTotals.mp += u.factorMods.mp || 0;
                        }
                      });
                      
                      enemyUnits.forEach(u => {
                        if (u.factorMods) {
                          const atk = isChallengeMode ? Math.max(0, u.factorMods.atk || 0) : (u.factorMods.atk || 0);
                          const def = isChallengeMode ? Math.max(0, u.factorMods.def || 0) : (u.factorMods.def || 0);
                          const spd = isChallengeMode ? Math.max(0, u.factorMods.spd || 0) : (u.factorMods.spd || 0);
                          const hp = isChallengeMode ? Math.max(0, u.factorMods.hp || 0) : (u.factorMods.hp || 0);
                          const mp = isChallengeMode ? Math.max(0, u.factorMods.mp || 0) : (u.factorMods.mp || 0);
                          
                          enemyTotals.atk += atk;
                          enemyTotals.def += def;
                          enemyTotals.spd += spd;
                          enemyTotals.hp += hp;
                          enemyTotals.mp += mp;
                        }
                      });
                      
                      return [
                        { stat: isJa ? '攻撃' : 'ATK', player: playerTotals.atk, enemy: enemyTotals.atk, zero: 0 },
                        { stat: isJa ? '防御' : 'DEF', player: playerTotals.def, enemy: enemyTotals.def, zero: 0 },
                        { stat: isJa ? '素早さ' : 'SPD', player: playerTotals.spd, enemy: enemyTotals.spd, zero: 0 },
                        { stat: 'HP', player: playerTotals.hp, enemy: enemyTotals.hp, zero: 0 },
                        { stat: 'MP', player: playerTotals.mp, enemy: enemyTotals.mp, zero: 0 }
                      ];
                    })()}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis 
                      type="number"
                      tick={{ fill: '#6B7280', fontSize: 10 }}
                      domain={['auto', 'auto']}
                    />
                    <YAxis 
                      type="category"
                      dataKey="stat"
                      tick={{ fill: '#9CA3AF', fontSize: 11 }}
                      width={60}
                    />
                    <ReferenceLine x={0} stroke="#6B7280" strokeWidth={2} />
                    <Tooltip 
                      formatter={(value, name) => {
                        if (name === 'zero') return '0';
                        return `${value > 0 ? '+' : ''}${value}`;
                      }}
                      contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563', borderRadius: '8px' }}
                    />
                    <Legend 
                      wrapperStyle={{ paddingTop: '10px' }}
                      iconType="square"
                    />
                    <Bar 
                      name={isJa ? '自軍' : 'Your Forces'} 
                      dataKey="player" 
                      fill="#3B82F6" 
                      radius={[0, 4, 4, 0]}
                    />
                    <Bar 
                      name={isChallengeMode ? (isJa ? '敵軍（陰陽防御）' : 'Enemy Forces (Hedged)') : (isJa ? '敵軍' : 'Enemy Forces')} 
                      dataKey="enemy" 
                      fill="#EF4444" 
                      radius={[0, 4, 4, 0]}
                    />
                    <Bar 
                      name="0" 
                      dataKey="zero" 
                      fill="#6B7280" 
                      radius={0}
                      barSize={2}
                      legendType="none"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Active Factors Quick View */}
            <div className="bg-slate-900 rounded-xl p-4 border border-slate-700">
              <h2 className="text-sm font-bold mb-2 text-slate-300">{isJa ? '発動中の陰陽属性' : 'Active Factors'}</h2>
              <div className="flex flex-wrap gap-2">
                {Object.entries(factorReturns)
                  .filter(([_, ret]) => parseFloat(ret) !== 0)
                  .map(([factor, ret]) => {
                    const value = parseFloat(ret) * 100;
                    const isPositive = value >= 0;
                    return (
                      <div 
                        key={factor}
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          isPositive 
                            ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                            : 'bg-red-500/20 text-red-400 border border-red-500/30'
                        }`}
                      >
                        {isJa ? getElementInfo(factor, 'ja').name : (AXIS_META[factor]?.label || factor)}: {isPositive ? '+' : ''}{value.toFixed(1)}%
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Hero Factor Impact Matrix */}
            {units.filter(u => u.isPlayer).length > 0 && (
              <div className="bg-slate-900 rounded-xl p-4 border border-emerald-500/30">
                <h2 className="text-lg font-bold mb-4 text-emerald-400">{t('heroFactorImpactMatrix', language) || 'Hero Factor Impact Matrix'}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {units.filter(u => u.isPlayer).map((unit) => {
                    const heroScores = getFactorScoresFromMBTI(unit.mbti);
                    const radarData = Object.entries(factorReturns).map(([factor, ret]) => {
                      const returnPercent = parseFloat(ret) * 100;
                      const returnScaled = ((returnPercent + 15) / 35) * 10;
                      const exposure = heroScores[factor] || 0;
                      return {
                        factor: isJa ? getElementInfo(factor, 'ja').name : (AXIS_META[factor]?.label || factor),
                        returnValue: returnScaled,
                        returnPercent: returnPercent,
                        heroExposure: exposure,
                        zero: 0
                      };
                    });

                    return (
                      <div key={unit.id} className="bg-slate-800 rounded-lg p-3 border border-slate-700">
                        <h3 className="text-sm font-bold mb-2 text-center text-white truncate">
                          {unit.mbti ? getHeroName(unit.mbti, language) : unit.name}
                        </h3>
                        <ResponsiveContainer width="100%" height={200}>
                          <RadarChart data={radarData}>
                            <PolarGrid stroke="#374151" />
                            <PolarAngleAxis 
                              dataKey="factor" 
                              tick={{ fill: '#9CA3AF', fontSize: 8 }}
                            />
                            <PolarRadiusAxis 
                              angle={90} 
                              domain={[0, 10]}
                              tick={{ fill: '#6B7280', fontSize: 7 }}
                            />
                            <Radar
                              name={isJa ? '適性' : 'Exposure'}
                              dataKey="heroExposure"
                              stroke="#3B82F6"
                              fill="#3B82F6"
                              fillOpacity={0.3}
                              strokeWidth={1.5}
                            />
                            <Radar
                              name={t('factorReturn', language)}
                              dataKey="returnValue"
                              stroke="#10B981"
                              fill="none"
                              strokeWidth={1.5}
                              strokeDasharray="3 3"
                              dot={(props) => {
                                const { payload, cx, cy } = props;
                                const returnPercent = payload.returnPercent;
                                const isPositive = returnPercent > 0.5;
                                const isNegative = returnPercent < -0.5;
                                const color = isPositive ? '#10B981' : isNegative ? '#EF4444' : '#6B7280';
                                return (
                                  <circle
                                    cx={cx}
                                    cy={cy}
                                    r={4}
                                    fill={color}
                                    stroke={color}
                                    strokeWidth={1.5}
                                  />
                                );
                              }}
                              connectNulls={false}
                            />
                            <Tooltip 
                              formatter={(value, name, props) => {
                                if (name === t('factorReturn', language) || name === 'Factor Return') {
                                  const percent = props.payload?.returnPercent;
                                  return percent !== undefined ? `${percent > 0 ? '+' : ''}${percent.toFixed(1)}%` : `${value.toFixed(1)}`;
                                }
                                return `${value.toFixed(1)} / 10`;
                              }}
                              contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563', borderRadius: '8px', fontSize: '10px' }}
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                        {/* Stat Modifications */}
                        {unit.factorMods && (unit.factorMods.hp !== 0 || unit.factorMods.atk !== 0 || unit.factorMods.def !== 0 || unit.factorMods.spd !== 0 || unit.factorMods.mp !== 0) && (
                          <div className="mt-2 pt-2 border-t border-slate-600 space-y-1">
                            <div className="text-[9px] font-bold text-slate-400 mb-1">{isJa ? '能力変化：' : 'Stat Modifications:'}</div>
                            <div className="flex flex-wrap gap-1 text-[8px]">
                              {unit.factorMods.atk !== 0 && (
                                <span className={`px-1.5 py-0.5 rounded ${unit.factorMods.atk > 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                  {isJa ? '攻' : 'ATK'} {unit.factorMods.atk > 0 ? '+' : ''}{unit.factorMods.atk}
                                </span>
                              )}
                              {unit.factorMods.def !== 0 && (
                                <span className={`px-1.5 py-0.5 rounded ${unit.factorMods.def > 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                  {isJa ? '防' : 'DEF'} {unit.factorMods.def > 0 ? '+' : ''}{unit.factorMods.def}
                                </span>
                              )}
                              {unit.factorMods.spd !== 0 && (
                                <span className={`px-1.5 py-0.5 rounded ${unit.factorMods.spd > 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                  {isJa ? '速' : 'SPD'} {unit.factorMods.spd > 0 ? '+' : ''}{unit.factorMods.spd}
                                </span>
                              )}
                              {unit.factorMods.hp !== 0 && (
                                <span className={`px-1.5 py-0.5 rounded ${unit.factorMods.hp > 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                  HP {unit.factorMods.hp > 0 ? '+' : ''}{unit.factorMods.hp}
                                </span>
                              )}
                              {unit.factorMods.mp !== 0 && (
                                <span className={`px-1.5 py-0.5 rounded ${unit.factorMods.mp > 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                  MP {unit.factorMods.mp > 0 ? '+' : ''}{unit.factorMods.mp}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Continue Button */}
            <div className="sticky bottom-0 bg-slate-900/95 backdrop-blur-sm border-t border-purple-500/30 -mx-4 sm:-mx-8 px-4 sm:px-8 py-3 text-center mt-4">
              <button
                onClick={() => {
                  setShowOmyoImpact(false);
                }}
                className="bg-gradient-to-r from-purple-600 to-emerald-600 hover:from-purple-700 hover:to-emerald-700 text-white px-8 sm:px-12 py-3 rounded-full font-bold text-base sm:text-lg shadow-lg transform hover:scale-105 transition-all w-full sm:w-auto"
              >
                {t('beginBattle', language)}
              </button>
            </div>
          </div>
        </div>
      )}

      {showStartOverlay && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center cursor-pointer" onClick={() => setShowStartOverlay(false)}>
          <div className="text-center animate-bounce">
            <h1 className="text-6xl font-black text-red-600 mb-2">
              {isHellMode ? t('hellMode', language) : (isChallengeMode ? t('challengeMode', language) : t('battleStart', language))}
            </h1>
            <p className="text-white text-xl blink">{t('tapToBegin', language)}</p>
          </div>
        </div>
      )}

      {/* KID-FRIENDLY BATTLE GUIDE POPUP */}
      {showHelp && (
        <div className="absolute inset-0 z-40 bg-black/90 flex items-center justify-center p-4 text-xs text-gray-200" onClick={() => setShowHelp(false)}>
          <div className="max-w-md bg-slate-900 border-2 border-amber-400/40 rounded-2xl p-5 space-y-3 shadow-2xl">
            <h3 className="font-black text-amber-300 text-lg border-b border-slate-700 pb-2">
              {isJa ? '⚔️ 合戦指南' : '⚔️ Battle Guide'}
            </h3>
            {isJa ? (
              <>
                <p><b className="text-orange-400">🔥 再行動：</b>敵を撃破すると、その武将が即座にもう1回行動できます。</p>
                <p><b className="text-emerald-400">🤝 連携攻撃：</b>茶室で絆が61以上になった味方が、自動で追撃を行います。</p>
                <p><b className="text-sky-400">🛡️ 守護のかばう＆挑発：</b>守護は隣接する味方を自動でかばいます。「防御」を選ぶと敵の攻撃を引きつけ、MP+15。</p>
                <p><b className="text-yellow-300">⚡ 防御無視＆気絶奥義：</b>防御無視攻撃は硬い敵にも有効。気絶は敵の行動を1ターン封じます。</p>
                <p><b className="text-emerald-300">🔥 / ❄️ 陰陽アイコン：</b>🔥の武将はこの戦場の陰陽で強化中、❄️は弱体中です。</p>
                <p><b className="text-red-400">💔 総大将を守れ：</b>王冠の総大将が倒れると、部隊全体の士気が下がり攻防-15%となります。</p>
                <div className="text-center pt-2 text-amber-300 font-bold">画面をクリックして合戦へ戻る</div>
              </>
            ) : (
              <>
                <p><b className="text-orange-400">🔥 Bonus Turn (Chance Step):</b> Knocking out an enemy gives that hero 1 extra action right away!</p>
                <p><b className="text-emerald-400">🤝 Team Combo (Wa Link-Up):</b> Best friends (61+ Friendship from Tea House!) automatically jump in for a bonus combo hit!</p>
                <p><b className="text-sky-400">🛡️ Tank Cover &amp; Defend:</b> Tanks automatically cover adjacent teammates (-30% basic attack DMG). Click <b>Defend</b> for -40% DMG &amp; +15 MP!</p>
                <p><b className="text-yellow-300">⚡ Holy &amp; Stun Skills:</b> Holy attacks ignore enemy armor. Stun makes an enemy skip their next turn!</p>
                <p><b className="text-emerald-300">🔥 / ❄️ Omyo Icons:</b> 🔥 means today&apos;s Omyo winds boost this hero; ❄️ means they face a stat headwind.</p>
                <p><b className="text-red-400">💔 Protect Your Leader:</b> If a team&apos;s Crown Leader falls, their squad loses a bit of Attack &amp; Defense.</p>
                <div className="text-center pt-2 text-amber-300 font-bold">Tap anywhere to jump back in!</div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Compact Top Bar + Turn Order */}
      <div className="battle-top-bar bg-slate-950/95 border-b border-slate-800 px-2 sm:px-4 py-1.5 sm:py-2 shrink-0 flex items-center justify-between gap-1.5 sm:gap-2">
        <div data-guide="battle-turn-order" className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar min-w-0 flex-1">
          <span className="hidden sm:inline text-[10px] text-slate-400 font-bold uppercase shrink-0">{isJa ? '行動順：' : 'Next Up:'}</span>
          {activeUnit && !activeUnit.isDead && (
            <span className="px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] font-black border whitespace-nowrap bg-amber-400 border-yellow-200 text-black shadow-md flex items-center gap-1 shrink-0">
              {activeUnit.hasHyped ? (isJa ? '🔥 再行動：' : '🔥 BONUS:') : (isJa ? '▶' : '▶')} {isJa && activeUnit.customShortJaName ? activeUnit.customShortJaName : (!isJa && activeUnit.customShortName) ? activeUnit.customShortName : getShortHeroName(activeUnit.mbti, activeUnit.name, language)}
            </span>
          )}
          {turnQueue
            .filter(id => id !== currentActorId)
            .slice(0, 5)
            .map((id, i) => {
              const u = units.find(x => x.id === id);
              if (!u || u.isDead) return null;
              return (
                <span
                  key={`${id}-${i}`}
                  className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold border whitespace-nowrap shrink-0 ${u.isPlayer ? 'bg-blue-950/90 border-blue-500/60 text-blue-200' : 'bg-red-950/90 border-red-500/60 text-red-200'}`}
                >
                  {isJa && u.customShortJaName ? u.customShortJaName : (!isJa && u.customShortName) ? u.customShortName : getShortHeroName(u.mbti, u.name, language)}
                </span>
              );
            })}
        </div>
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <div data-guide="battle-auto-btn" className="flex items-center gap-1">
          {!isPlayerDemoralized && !isPvPMode && (
            <button
              onClick={() => setIsAutoBattle(!isAutoBattle)}
              className={`px-2 sm:px-3 py-1 rounded-lg font-black text-[10px] sm:text-[11px] flex items-center gap-1 transition-all border ${
                isAutoBattle
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-300 shadow-[0_0_10px_rgba(34,197,94,0.45)]'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
              }`}
            >
              {isAutoBattle ? <Pause size={11} /> : <Play size={11} />}
              <span>{isAutoBattle ? (isJa ? 'オートON' : 'AUTO') : (isJa ? 'オート' : 'AUTO')}</span>
            </button>
          )}
          {setBattleSpeed && (
            <button
              onClick={() => setBattleSpeed(battleSpeed === 1 ? 2 : 1)}
              className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-black border transition-colors ${battleSpeed >= 2 ? 'bg-amber-400 text-black border-yellow-200' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'}`}
              title={isJa ? '2倍速を切り替え' : 'Toggle 2x Battle Speed'}
            >
              {battleSpeed >= 2 ? (isJa ? '2倍' : '2x') : (isJa ? '等速' : '1x')}
            </button>
          )}
          </div>
          <div className="relative">
            <button
              onClick={() => setShowMoreControls(v => !v)}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300 border border-slate-700"
              title={isJa ? '詳細メニュー' : 'More'}
            >
              ⋯
            </button>
            {showMoreControls && (
              <div className="absolute right-0 top-8 z-40 w-40 bg-slate-900 border border-slate-600 rounded-xl p-1.5 shadow-2xl space-y-1">
                <button
                  onClick={() => { setMuted(toggleSoundMuted()); setShowMoreControls(false); }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1.5"
                >
                  {muted ? <VolumeX size={13} className="text-red-400" /> : <Volume2 size={13} className="text-emerald-400" />}
                  {muted ? (isJa ? '音オン' : 'Unmute') : (isJa ? 'ミュート' : 'Mute')}
                </button>
                {factorReturns && (
                  <button
                    onClick={() => { setShowOmyoImpact(true); setShowMoreControls(false); }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs font-bold text-indigo-200 flex items-center gap-1.5"
                  >
                    <GraduationCap size={13} /> {isJa ? '陰陽チャート' : 'Omyo Charts'}
                  </button>
                )}
                <button
                  onClick={() => { setShowHelp(true); setShowMoreControls(false); }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs font-bold text-amber-200 flex items-center gap-1.5"
                >
                  <HelpCircle size={13} /> {isJa ? '合戦ヘルプ' : 'Battle Help'}
                </button>
              </div>
            )}
          </div>
          {onExitBattle && (
            <button
              onClick={() => {
                if (confirmExit) {
                  setConfirmExit(false);
                  onExitBattle();
                } else {
                  setConfirmExit(true);
                  setTimeout(() => setConfirmExit(false), 3000);
                }
              }}
              className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold border flex items-center gap-1 transition-colors ${confirmExit ? 'bg-red-600 border-red-300 text-white animate-pulse' : 'bg-slate-800 hover:bg-red-900/70 text-slate-300 border-slate-700'}`}
              title={isJa ? '撤退する' : 'Retreat / Exit Battle'}
            >
              <LogOut size={12} /> <span className={confirmExit ? '' : 'hidden sm:inline'}>{confirmExit ? (isJa ? '撤退確認' : 'Confirm?') : (isJa ? '撤退' : 'Exit')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Enemy Vanguard Row */}
      <div className="flex-1 min-h-0 bg-gradient-to-b from-slate-950 via-slate-900/90 to-slate-950/80 px-1.5 sm:px-3 py-1 sm:py-2 flex items-center justify-center gap-1 sm:gap-2.5 relative">
        {activeUnit?.isPlayer && !isAutoBattle && !processing && !isPvPMode && !isPlayerDemoralized && (
          <div className="battle-hint-pill absolute top-1 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full bg-amber-950/90 border border-amber-400/50 text-[9px] sm:text-[10px] font-bold text-amber-200 pointer-events-none whitespace-nowrap max-w-[95vw] truncate">
            {selectedAction === 'skill'
              ? (getSkillTargetMode(activeUnit.skillName) === 'ally'
                  ? (isJa ? '💚 味方をタップ' : '💚 Tap an ally')
                  : (isJa ? '⭐ 敵をタップ' : '⭐ Tap an enemy'))
              : (isJa ? '👆 敵をタップで攻撃' : '👆 Tap an enemy to attack')}
          </div>
        )}
        {units.filter(u => !u.isPlayer).map((u) => (
          <UnitCard
            key={u.id}
            unit={u}
            onClick={() => {
              if (!processing && activeUnit?.isPlayer && !isAutoBattle) {
                handleAction(selectedAction || 'attack', u.id);
              }
            }}
            currentActorId={currentActorId}
            selectedAction={selectedAction}
            processing={processing}
            units={units}
            showAura={auraSequence[u.id] || false}
            activeUnit={activeUnit}
            language={language}
          />
        ))}
      </div>

      {/* Center Battle Clash Arena! */}
      <BattleClashStage battleFx={battleFx} battleLog={battleLog} language={language} />

      {/* Player Vanguard Row */}
      <div className="flex-1 min-h-0 bg-gradient-to-t from-slate-950 via-slate-900/90 to-slate-950/80 px-1.5 sm:px-3 py-1 sm:py-2 flex items-center justify-center gap-1 sm:gap-2.5 relative">
        {units.filter(u => u.isPlayer).map((u) => (
          <UnitCard key={u.id} unit={u} onClick={() => { if(selectedAction && u.isPlayer && !processing && activeUnit?.isPlayer && !isAutoBattle) handleAction(selectedAction, u.id); }} currentActorId={currentActorId} selectedAction={selectedAction} processing={processing} units={units} showAura={auraSequence[u.id] || false} activeUnit={activeUnit} language={language} />
        ))}
      </div>

      {/* Clean Command Tray */}
      <div className="battle-cmd-tray min-h-[108px] sm:h-32 bg-slate-900/95 border-t border-slate-700 px-2 sm:px-4 py-1.5 sm:py-2.5 shrink-0 pb-[max(0.4rem,env(safe-area-inset-bottom))]">
        {isPvPMode ? (
          <div className="h-full flex flex-col items-center justify-center text-purple-400 border border-purple-900 bg-black/50 rounded-xl">
            <Bot size={28} className="mb-1" />
            <div className="font-black text-lg">{isJa ? '観戦モード' : 'SPECTATOR MODE'}</div>
            <div className="text-xs text-gray-400">{isJa ? '部隊対抗・自動観戦' : 'PvP Auto Battle'}</div>
          </div>
        ) : isPlayerDemoralized && activeUnit?.isPlayer ? (
          <div className="h-full flex flex-col items-center justify-center text-red-500 animate-pulse border border-red-900 bg-black/50 rounded-xl">
            <HeartCrack size={28} className="mb-1" />
            <div className="font-black text-lg">{isJa ? '総大将討死・士気低下！' : 'DEMORALIZED'}</div>
          </div>
        ) : isAutoBattle && activeUnit?.isPlayer ? (
          <div className="h-full flex items-center justify-center gap-4 text-emerald-300 border border-emerald-800/70 bg-emerald-950/30 rounded-xl px-4">
            <Bot size={28} className="animate-pulse shrink-0" />
            <div>
              <div className="font-black text-base">{isJa ? 'おまかせ指揮中' : 'AUTO-GENERAL IN COMMAND'}</div>
              <div className="text-xs text-slate-300">
                {isJa ? '自動で戦闘中…' : 'AI fighting automatically…'}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => setIsAutoBattle(false)} className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold border border-slate-600">
                {isJa ? '手動指揮へ切替' : 'Take Control'}
              </button>
            </div>
          </div>
        ) : activeUnit?.isPlayer ? (
          <div className="h-full flex gap-2 sm:gap-3 max-w-3xl mx-auto items-stretch">
            {/* Active Hero Portrait & Stats */}
            <div className="battle-cmd-hero w-24 sm:w-44 bg-slate-800/90 rounded-xl p-1.5 sm:p-2.5 flex items-center gap-1.5 sm:gap-2.5 border border-amber-500/40 shrink-0">
              <div className="battle-cmd-hero-sprite hidden sm:block shrink-0">
                <SamuraiSprite role={activeUnit.role} heroKey={activeUnit.mbti} isPlayer={true} size={48} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[11px] sm:text-xs text-white truncate" title={activeUnit.mbti ? getHeroName(activeUnit.mbti, language) : activeUnit.name}>
                  {getShortHeroName(activeUnit.mbti, activeUnit.name, language)}
                </div>
                <div className="text-[10px] sm:text-[11px] font-mono text-sky-400 font-bold">{activeUnit.currentMp}/{activeUnit.maxMp} MP</div>
                <div className="flex flex-wrap gap-x-1.5 sm:gap-x-2 text-[9px] sm:text-[10px] font-mono text-slate-300 mt-0.5 sm:mt-1">
                  <span>{isJa ? '攻' : 'ATK'}<b className="text-red-300 ml-0.5">{activeEff.atk}</b></span>
                  <span>{isJa ? '防' : 'DEF'}<b className="text-blue-300 ml-0.5">{activeEff.def}</b></span>
                  <span className="hidden sm:inline">{isJa ? '速' : 'SPD'}<b className="text-cyan-300 ml-0.5">{activeUnit.spd}</b></span>
                </div>
              </div>
            </div>

            {/* Crisp Tactical Command Buttons */}
            <div data-guide="battle-actions" className="battle-cmd-grid flex-1 grid grid-cols-2 grid-rows-2 gap-1.5 sm:gap-2 min-w-0">
              <button
                disabled={processing || !activeUnit?.isPlayer || isAutoBattle}
                onClick={() => handleAction('attack')}
                className={`rounded-xl bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 font-black text-xs sm:text-sm py-1.5 sm:py-0 flex items-center justify-center gap-1 sm:gap-1.5 disabled:opacity-45 transition-all ${selectedAction === 'attack' ? 'ring-2 ring-white scale-[1.02]' : ''}`}
              >
                <Sword size={15} /> {selectedAction === 'attack'
                  ? (isJa ? '🎯 対象選択' : '🎯 Enemy!')
                  : <>{t('attack', language)} <span className="hidden sm:inline text-[10px] font-normal text-red-200">(+15 MP)</span></>}
              </button>
              <button
                disabled={processing || !activeUnit?.isPlayer || isAutoBattle}
                onClick={() => handleAction('defend')}
                className="rounded-xl bg-gradient-to-r from-blue-800 to-blue-700 hover:from-blue-700 hover:to-blue-600 font-black text-xs sm:text-sm py-1.5 sm:py-0 flex items-center justify-center gap-1 sm:gap-2 disabled:opacity-45 transition-all"
              >
                <Shield size={15} /> {t('guard', language)} <span className="hidden sm:inline text-[10px] font-normal text-blue-200">{isJa ? '(被ダメ40%減 +15MP)' : '(-40% DMG +15MP)'}</span>
              </button>
              <button
                onClick={() => { if (activeUnit.currentMp >= activeUnit.skillCost) handleAction('skill'); }}
                disabled={processing || !activeUnit?.isPlayer || isAutoBattle || activeUnit.currentMp < activeUnit.skillCost || getSkillTargetMode(activeUnit.skillName) === 'passive'}
                className={`battle-cmd-skill col-span-2 rounded-xl bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-600 hover:to-indigo-600 font-bold text-xs sm:text-sm py-1 sm:py-0 flex flex-col items-center justify-center disabled:opacity-40 transition-all ${selectedAction === 'skill' ? 'ring-2 ring-white scale-[1.01]' : ''}`}
              >
                <div className="flex items-center gap-1.5 sm:gap-2 max-w-full px-2">
                  <Star size={14} className="text-amber-300 shrink-0" />
                  <span className="truncate">{activeUnit.mbti ? getSkillName(activeUnit.mbti, language) : activeUnit.skillName}</span>
                  <span className="text-[10px] bg-black/40 px-1.5 py-0.5 rounded-full text-sky-300 font-mono shrink-0">{activeUnit.skillCost} MP</span>
                </div>
                <span className="text-[9px] sm:text-[10px] text-purple-100/90 font-normal truncate max-w-full px-2">
                  {selectedAction === 'skill'
                    ? (getSkillTargetMode(activeUnit.skillName) === 'ally'
                        ? (isJa ? '💚 回復する味方を選択してください' : '💚 Click a glowing ALLY card to heal')
                        : (isJa ? '🎯 奥義の対象となる敵を選択してください' : '🎯 Click a glowing ENEMY card'))
                    : (activeUnit.mbti ? getSkillDesc(activeUnit.mbti, language) : activeUnit.desc)}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm font-semibold animate-pulse">
            {activeUnit
              ? <><Bot size={16} className="mr-2 text-red-400" /> {isJa ? `${activeUnit.customJaName || (activeUnit.mbti ? getHeroName(activeUnit.mbti, 'ja') : activeUnit.name)} 行動中…` : `${activeUnit.customName || activeUnit.name}'s Turn...`}</>
              : (isJa ? '次の行動へ…' : 'Advancing Turn...')}
          </div>
        )}
      </div>
    </div>
  );
};

export default BattlePhase;
