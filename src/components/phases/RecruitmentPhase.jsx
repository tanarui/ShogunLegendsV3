
import React, { useState } from 'react';
import { Info, ChevronRight, AlertCircle, Star, Save, Sparkles, Shield, Flame } from 'lucide-react';
import { SHAPES } from '../../data/gameData.js';
import { getRoleColor, getWaBonus } from '../../utils/gameUtils.js';
import { canPlace, getRotatedPoints } from '../../utils/gridUtils.js';
import { evaluateSquadFieldFit } from '../../modules/factorReturns.js';
import { encodeTeamHashcode } from '../../modules/profile.js';
import { t, getHeroName, getSkillName, getSkillDesc } from '../../modules/translations.js';
import ShapePreview from '../ShapePreview.jsx';
import { SamuraiSprite } from '../SamuraiArt.jsx';

const RecruitmentPhase = ({
  phase,
  language,
  userMBTI,
  placedUnits,
  factorScores,
  selectedRecruit,
  rotation,
  setRotation,
  recruitGrid,
  hoverCell,
  setHoverCell,
  availablePool,
  showRecruitExplanation,
  setShowRecruitExplanation,
  hasLeader,
  handleGridClick,
  removeUnit,
  handleDeploy,
  setSelectedRecruit,
  handleSaveProfile,
  autoFillTeam,
  omyoState
}) => {
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);
  const [roleFilter, setRoleFilter] = useState('All');

  if (phase !== 'recruit') return null;

  const squadFit = omyoState?.currentReturns
    ? evaluateSquadFieldFit(placedUnits, omyoState.currentReturns)
    : null;

  const filteredPool = roleFilter === 'All'
    ? availablePool
    : availablePool.filter(c => c.role === roleFilter || c.isLeader);

  const onSaveClick = () => {
    handleSaveProfile(true);
    setShowSavedFeedback(true);
    setTimeout(() => setShowSavedFeedback(false), 2000);
  };

  return (
    <div
      className="flex flex-col h-full bg-cover bg-center relative"
      style={{ backgroundImage: `url('${import.meta.env.BASE_URL}war_council_bg.png')` }}
    >
      <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm pointer-events-none z-0"></div>

      <div className="relative z-10 flex flex-col h-full min-h-0">
        {/* Top Action Bar */}
        <div className="bg-slate-900/95 border-b border-slate-700 shrink-0 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">War Council</div>
              <h2 className="font-black text-white text-base sm:text-lg leading-tight">Build Your 5-Hero Squad</h2>
            </div>
            <div className="text-xs text-slate-300 flex flex-wrap gap-2 items-center">
              <span className="bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                Squad: <b className={placedUnits.length >= 5 ? 'text-emerald-400' : 'text-amber-300'}>{placedUnits.length}/5</b>
              </span>
              {omyoState?.currentRegime && (
                <span className="bg-indigo-950/80 border border-indigo-500/40 px-2.5 py-1 rounded-lg text-xs text-indigo-200">
                  {omyoState.currentRegime.icon} {omyoState.currentRegime.name}
                  {placedUnits.length > 0 && squadFit && (
                    <b className={`ml-1.5 ${squadFit.color}`}>· {squadFit.label}</b>
                  )}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 1-Click Smart Squad Presets */}
            {autoFillTeam && (
              <div className="flex items-center gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-slate-700">
                <button
                  onClick={() => autoFillTeam('balanced')}
                  className="px-2.5 py-1.5 bg-blue-700 hover:bg-blue-600 rounded-lg font-bold text-xs text-white flex items-center gap-1 transition-colors"
                  title="Auto-pick a well-balanced squad (Warlord + Guardian + Duelist + Tactician)"
                >
                  <Shield size={13} /> Balanced
                </button>
                <button
                  onClick={() => autoFillTeam('omyo')}
                  className="px-2.5 py-1.5 bg-indigo-700 hover:bg-indigo-600 rounded-lg font-bold text-xs text-white flex items-center gap-1 transition-colors"
                  title="Auto-pick heroes best aligned with the active Omyo Season"
                >
                  <Flame size={13} /> Best Omyo
                </button>
                <button
                  onClick={() => autoFillTeam('wa')}
                  className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 rounded-lg font-bold text-xs text-white flex items-center gap-1 transition-colors"
                  title="Auto-pick high-Wa allies for strong Castle & Link-Up synergy"
                >
                  <Sparkles size={13} /> Cozy Wa
                </button>
              </div>
            )}

            <button
              onClick={() => setShowRecruitExplanation(!showRecruitExplanation)}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs text-slate-300 border border-slate-700 flex items-center gap-1"
            >
              <Info size={13} /> Guide
            </button>

            <button
              onClick={onSaveClick}
              className="relative px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg font-bold text-xs flex items-center gap-1"
            >
              <Save size={13} /> Save
              {showSavedFeedback && (
                <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 bg-green-600 text-white text-[10px] px-2 py-0.5 rounded shadow-lg whitespace-nowrap z-50">
                  Saved!
                </span>
              )}
            </button>

            <button
              disabled={placedUnits.length < 5 || !hasLeader}
              onClick={handleDeploy}
              className="px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 text-black rounded-xl font-black text-sm shadow-lg transition-all"
            >
              {t('deploy', language)} →
            </button>
          </div>
        </div>

        {/* Collapsible Guide (collapsed by default!) */}
        {showRecruitExplanation && (
          <div className="bg-slate-900/95 border-b border-slate-700 px-5 py-3 text-xs text-slate-300 grid grid-cols-1 md:grid-cols-3 gap-3 shrink-0">
            <div><b className="text-amber-300">Quick Start:</b> Click <b>Balanced</b>, <b>Best Omyo</b>, or <b>Cozy Wa</b> above to instantly assemble a strong 5-hero team — or place shapes manually on the 5×5 board!</div>
            <div><b className="text-blue-300">Roles:</b> Guardians protect adjacent allies; Warlords deal heavy strikes; Duelists act fast; Tacticians heal &amp; buff.</div>
            <div><b className="text-emerald-300">Wa &amp; Omyo:</b> Matching MBTI letters grant Wa bonuses; matching the active Omyo Season compounds your empire's power every turn!</div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col md:flex-row p-4 gap-4 overflow-hidden min-h-0">
          {/* Left: Formation Grid + Active Hero Inspector */}
          <div className="flex-1 flex flex-col items-center justify-center bg-slate-900/65 rounded-2xl border border-slate-800 p-4 gap-4 overflow-y-auto">
            {!hasLeader && (
              <div className="text-xs text-amber-300 bg-amber-950/60 border border-amber-500/40 px-4 py-1.5 rounded-full font-bold flex items-center gap-1.5">
                <AlertCircle size={14} /> Place your Leader on the 5×5 board first — or click a Smart Squad preset above!
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Selected Hero Card */}
              <div className="flex flex-col items-center gap-2 w-44">
                <div className="text-[11px] font-bold uppercase text-slate-400">Selected Hero</div>
                {selectedRecruit ? (
                  <div className="w-full bg-slate-800/90 p-3 rounded-xl border border-slate-600 flex flex-col items-center gap-2">
                    <SamuraiSprite role={selectedRecruit.role} isPlayer={true} size={48} />
                    <div className="text-center">
                      <div className="font-bold text-xs text-white">{getHeroName(selectedRecruit.mbti, language)}</div>
                      <div className="text-[10px] text-amber-300">★ {getSkillName(selectedRecruit.mbti, language)}</div>
                    </div>
                    <ShapePreview
                      shapeName={selectedRecruit.shape}
                      role={selectedRecruit.role}
                      rotation={rotation}
                      isInteractive={true}
                      onRotate={() => setRotation((r) => (r + 1) % 4)}
                      shapes={SHAPES}
                    />
                    <button
                      onClick={() => setRotation((r) => (r + 1) % 4)}
                      className="w-full bg-slate-700 hover:bg-slate-600 text-amber-300 text-[11px] py-1 rounded font-bold"
                    >
                      ↻ {t('tapToRotate', language)}
                    </button>
                    <div className="text-[10px] text-slate-300 text-center italic leading-snug">
                      "{selectedRecruit.mbti ? getSkillDesc(selectedRecruit.mbti, language) : selectedRecruit.desc}"
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-40 border border-dashed border-slate-700 rounded-xl flex items-center justify-center text-xs text-slate-500 text-center p-3">
                    Pick a hero from the right, or click a Smart Squad button above
                  </div>
                )}
              </div>

              {/* 5x5 Formation Grid */}
              <div className="flex flex-col items-center gap-2">
                <div className="text-[11px] font-bold uppercase text-slate-400">5×5 Formation (Click tile to place / remove)</div>
                <div
                  className="grid grid-cols-5 gap-1 bg-slate-950 p-2 rounded-xl border-2 border-slate-700 shadow-2xl"
                  onMouseLeave={() => setHoverCell(null)}
                >
                  {recruitGrid.map((row, y) => row.map((cellMBTI, x) => {
                    const unit = placedUnits.find(u => u.mbti === cellMBTI);
                    const isOccupied = !!unit;
                    const isCore = unit && unit.coreX === x && unit.coreY === y;

                    let isGhost = false;
                    let isGhostCore = false;
                    let isGhostValid = false;

                    if (selectedRecruit && hoverCell) {
                      const points = getRotatedPoints(selectedRecruit, rotation, SHAPES);
                      isGhost = points.some(([dx, dy]) => (hoverCell.x + dx) === x && (hoverCell.y + dy) === y);
                      isGhostCore = hoverCell.x === x && hoverCell.y === y;
                      if (isGhost || isGhostCore) {
                        isGhostValid = canPlace(recruitGrid, points, hoverCell.x, hoverCell.y);
                      }
                    }

                    return (
                      <div
                        key={`${x}-${y}`}
                        onClick={() => handleGridClick(x, y)}
                        onMouseEnter={() => setHoverCell({ x, y })}
                        className={`
                          w-11 h-11 md:w-12 md:h-12 rounded-md flex items-center justify-center relative transition-all cursor-pointer
                          ${isOccupied ? getRoleColor(unit.role) : 'bg-slate-800/90 border border-slate-700'}
                          ${!isOccupied && isGhost ? (isGhostValid ? 'bg-emerald-500/30 border-emerald-400' : 'bg-red-900/50 border-red-500') : ''}
                          ${!isOccupied && !isGhost && selectedRecruit ? 'hover:bg-slate-700' : ''}
                        `}
                      >
                        {isCore && <Star size={14} className="text-white fill-white drop-shadow" />}
                        {isOccupied && !isCore && <div className="w-2 h-2 bg-black/25 rounded-full" />}
                        {!isOccupied && isGhostCore && <Star size={14} className={`opacity-60 ${isGhostValid ? 'text-white' : 'text-red-400'}`} />}
                      </div>
                    );
                  }))}
                </div>

                {/* Current Squad Row Preview */}
                {placedUnits.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-2 mt-2">
                    {placedUnits.map(u => (
                      <button
                        key={u.mbti}
                        onClick={() => removeUnit(u)}
                        className="flex items-center gap-1.5 bg-blue-950/70 hover:bg-red-900/70 border border-blue-500/50 px-2.5 py-1 rounded-lg text-xs transition-colors"
                        title="Click to remove from squad"
                      >
                        <SamuraiSprite role={u.role} isPlayer={true} size={22} />
                        <span className="font-bold text-white">{u.name.split(' ')[0]}</span>
                        <span className="text-red-300 text-[10px]">✕</span>
                      </button>
                    ))}
                  </div>
                )}

                {placedUnits.length >= 5 && (() => {
                  const teamHashcode = encodeTeamHashcode({ placedUnits, mbti: userMBTI, factorScores });
                  return teamHashcode ? (
                    <div className="text-[11px] text-slate-400 mt-1">
                      PvP Code: <span className="text-amber-300 font-mono font-bold select-all">{teamHashcode}</span>
                    </div>
                  ) : null;
                })()}
              </div>
            </div>
          </div>

          {/* Right: Clean Filterable Hero Roster */}
          <div className="md:w-[420px] flex flex-col gap-2 h-full overflow-hidden bg-slate-900/70 rounded-2xl border border-slate-800 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-xs text-slate-300 uppercase tracking-wider">Clan Roster ({filteredPool.length})</h3>
              <div className="flex gap-1">
                {['All', 'Warlord', 'Guardian', 'Duelist', 'Tactician'].map(r => (
                  <button
                    key={r}
                    onClick={() => setRoleFilter(r)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${roleFilter === r ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-2 pb-4">
                {filteredPool.map(c => {
                  const wa = getWaBonus(userMBTI, c.mbti);
                  const isSelected = selectedRecruit?.mbti === c.mbti;
                  const isWaitingLeader = !hasLeader && !c.isLeader;
                  return (
                    <div
                      key={c.mbti}
                      onClick={() => {
                        if (!isWaitingLeader) {
                          setSelectedRecruit(c);
                          setRotation(0);
                        }
                      }}
                      className={`
                        flex flex-col p-2 rounded-xl border transition-all relative
                        ${isSelected ? 'bg-slate-700 border-amber-400 ring-1 ring-amber-400' : 'bg-slate-800/90 border-slate-700'}
                        ${isWaitingLeader ? 'opacity-50 cursor-not-allowed' : 'hover:border-slate-400 cursor-pointer'}
                      `}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${getRoleColor(c.role, false)} border border-current`}>{c.role}</span>
                        <span className={`text-[9px] font-bold ${wa.color}`}>{wa.text}</span>
                      </div>
                      <div className="flex gap-2 items-center mb-1.5">
                        <SamuraiSprite role={c.role} isPlayer={true} size={32} />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs text-white truncate leading-tight">
                            {c.isLeader ? '👑 ' : ''}{getHeroName(c.mbti, language)}
                          </div>
                          <div className="text-[10px] text-amber-300 truncate">{getSkillName(c.mbti, language)}</div>
                        </div>
                      </div>
                      <div className="flex justify-between text-[9px] font-mono bg-black/30 px-2 py-1 rounded">
                        <span className="text-green-400">HP {c.hp}</span>
                        <span className="text-red-400">ATK {c.atk}</span>
                        <span className="text-blue-400">DEF {c.def}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecruitmentPhase;
