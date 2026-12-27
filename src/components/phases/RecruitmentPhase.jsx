import React, { useState } from 'react';
import { Info, AlertCircle, Star, Save, Sparkles, Shield, Flame, Share2, ArrowLeft, ChevronDown, BarChart3 } from 'lucide-react';
import { SHAPES, CHARACTERS, AI_FACTION_INFO } from '../../data/gameData.js';
import { getProvinceName } from '../../data/mapData.js';
import { getRoleColor, getWaBonus } from '../../utils/gameUtils.js';
import { canPlace, getRotatedPoints } from '../../utils/gridUtils.js';
import { evaluateSquadFieldFit, getRegimeDisplayName } from '../../modules/factorReturns.js';
import { encodeTeamHashcode } from '../../modules/profile.js';
import { getHeroName, getSkillName, getSkillDesc } from '../../modules/translations.js';
import { getPersonalityBadge, getHeroVisual, ROLE_EXPLAINER, getRoleExplainer, getRoleName, getHeroInitials, getShortHeroName } from '../../data/kidFriendly.js';
import { triggerSound } from '../../utils/battleUtils.js';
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
  omyoState,
  conquest = null,
  hasOmyoji = true,
  isMidCampaign = false,
  isCampaignSetup = false,
  onBack
}) => {
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);
  const [showShareCode, setShowShareCode] = useState(false);
  const [roleFilter, setRoleFilter] = useState('All');
  const [showStats, setShowStats] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);

  if (phase !== 'recruit') return null;

  const isJa = language === 'ja';

  const squadFit = omyoState?.currentReturns
    ? evaluateSquadFieldFit(placedUnits, omyoState.currentReturns, null, language)
    : null;

  const filteredPool = roleFilter === 'All'
    ? availablePool
    : availablePool.filter(c => c.role === roleFilter || c.isLeader);

  const onSaveClick = () => {
    triggerSound('click');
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
        <div className="bg-slate-900/95 border-b border-slate-700 shrink-0 px-2.5 sm:px-4 py-2 sm:py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {onBack && (
              <button
                onClick={() => { triggerSound('click'); onBack(); }}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs text-slate-200 border border-slate-600 font-bold flex items-center gap-1"
              >
                <ArrowLeft size={13} /> {isMidCampaign ? (isJa ? '全国マップ' : 'Map') : (isJa ? '戻る' : 'Back')}
              </button>
            )}
            {userMBTI && CHARACTERS[userMBTI] && (
              <div className="flex items-center gap-2 bg-gradient-to-r from-amber-950/90 to-slate-900 border-2 border-amber-400/75 rounded-xl px-2.5 py-1 shadow-lg">
                <SamuraiSprite role={CHARACTERS[userMBTI].role} heroKey={userMBTI} isPlayer={true} size={36} />
                <div className="min-w-0">
                  <div className="text-[9px] font-black uppercase tracking-wider text-amber-300 leading-none">
                    👑 {isJa ? 'あなた（総大将）' : 'YOU · LEADER'}
                  </div>
                  <div className="text-xs sm:text-sm font-black text-white truncate leading-tight">
                    {getHeroName(userMBTI, language)}
                  </div>
                  {isCampaignSetup && conquest?.generalNodeId && (
                    <div className="text-[10px] text-emerald-300 font-bold truncate leading-tight">
                      🏯 {getProvinceName(conquest.generalNodeId, language)}
                    </div>
                  )}
                </div>
              </div>
            )}
            <div>
              <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
                {isMidCampaign
                  ? (isJa ? '軍議・部隊編成' : 'War Council · Manage Team')
                  : isCampaignSetup
                    ? (isJa ? '出陣準備（2 / 2）' : 'Adventure Setup — Step 2 of 2')
                    : (isJa ? 'フリー合戦・部隊編成' : 'Quick Battle · Team Builder')}
              </div>
              <h2 className="font-black text-white text-base sm:text-lg leading-tight">
                {isMidCampaign
                  ? (isJa ? '出陣部隊を編成' : 'Manage Your 5-Hero Squad')
                  : (isJa ? '5名の部隊を編成' : 'Build Your 5-Hero Squad!')}
              </h2>
            </div>
            <div className="text-xs text-slate-300 flex flex-wrap gap-2 items-center">
              <span className="bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                {isJa ? '編成：' : 'Team: '}
                <b className={placedUnits.length >= 5 ? 'text-emerald-400' : 'text-amber-300'}>{placedUnits.length}/5</b>
              </span>
              {omyoState?.currentRegime && hasOmyoji && (
                <span className="bg-indigo-950/80 border border-indigo-500/40 px-2.5 py-1 rounded-lg text-xs text-indigo-200">
                  🔮 {omyoState.currentRegime.icon} {getRegimeDisplayName(omyoState.currentRegime, language)}
                  {placedUnits.length > 0 && squadFit && (
                    <b className={`ml-1.5 ${squadFit.color}`}>· {squadFit.label}</b>
                  )}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Primary 1-Click Auto-Fill + Compact More Menu */}
            {autoFillTeam && (
              <div className="relative flex items-center gap-1">
                <button
                  data-guide="autofill-balanced"
                  onClick={() => { triggerSound('cozy'); autoFillTeam('balanced'); }}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg font-bold text-xs text-white flex items-center gap-1 shadow transition-colors"
                >
                  <Shield size={13} /> {isJa ? '自動編成' : 'Balanced'}
                </button>
                <button
                  onClick={() => { triggerSound('click'); setShowMoreActions(v => !v); }}
                  className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg font-bold text-xs text-slate-200 border border-slate-600 flex items-center gap-0.5"
                  title={isJa ? 'その他の編成・セーブ' : 'More Presets & Save'}
                >
                  <span>⋯</span> <ChevronDown size={12} />
                </button>
                {showMoreActions && (
                  <div className="absolute right-0 top-9 z-40 w-44 bg-slate-900 border border-slate-600 rounded-xl p-1.5 shadow-2xl space-y-1">
                    {hasOmyoji && (
                      <button
                        onClick={() => { triggerSound('cozy'); autoFillTeam('omyo'); setShowMoreActions(false); }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg bg-indigo-950/70 hover:bg-indigo-800 text-xs font-bold text-indigo-200 flex items-center gap-1.5"
                      >
                        <Flame size={12} /> {isJa ? '陰陽重視編成' : 'Best Elements'}
                      </button>
                    )}
                    <button
                      onClick={() => { triggerSound('cozy'); autoFillTeam('wa'); setShowMoreActions(false); }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg bg-emerald-950/70 hover:bg-emerald-800 text-xs font-bold text-emerald-200 flex items-center gap-1.5"
                    >
                      <Sparkles size={12} /> {isJa ? '絆重視編成' : 'Best Friends'}
                    </button>
                    <button
                      onClick={() => { onSaveClick(); setShowMoreActions(false); }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1.5"
                    >
                      <Save size={12} /> {isJa ? 'セーブ' : 'Save'}
                    </button>
                    <button
                      onClick={() => { setShowRecruitExplanation(v => !v); setShowMoreActions(false); }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs font-bold text-slate-300 flex items-center gap-1.5"
                    >
                      <Info size={12} /> {isJa ? '編成のコツ' : 'Tips'}
                    </button>
                  </div>
                )}
              </div>
            )}
            {showSavedFeedback && (
              <span className="bg-green-600 text-white text-[10px] font-bold px-2 py-1 rounded-lg shadow">
                {isJa ? 'セーブ完了！' : 'Saved!'}
              </span>
            )}

            <button
              data-guide="deploy-btn"
              disabled={placedUnits.length < 5 || !hasLeader}
              onClick={() => { triggerSound('click'); handleDeploy(); }}
              className="px-5 py-2 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 text-black rounded-xl font-black text-sm shadow-lg transition-all"
            >
              {isMidCampaign ? (isJa ? 'マップへ戻る →' : 'Back to Map →') : (isJa ? '出陣！ →' : "Let's Go! →")}
            </button>
          </div>
        </div>

        {/* Collapsible Kid-Friendly Guide */}
        {showRecruitExplanation && (
          <div className="bg-slate-900/95 border-b border-slate-700 px-5 py-3 text-xs text-slate-300 grid grid-cols-1 md:grid-cols-3 gap-3 shrink-0">
            <div>
              <b className="text-amber-300">{isJa ? '自動編成：' : 'Fastest Start:'}</b>{' '}
              {isJa
                ? (hasOmyoji ? '「バランス編成」「陰陽重視」「絆重視」を押せば、ワンクリックで5名の部隊を自動編成できます。' : '「バランス編成」「絆重視」を押せば、ワンクリックで5名の部隊を自動編成できます。')
                : (hasOmyoji ? 'Tap Balanced, Best Elements, or Best Friends above to build a 5-hero squad in 1 click!' : 'Tap Balanced or Best Friends above to build a 5-hero squad in 1 click!')}
            </div>
            <div>
              <b className="text-blue-300">{isJa ? '4兵種の特徴：' : 'Team Roles:'}</b>{' '}
              {isJa
                ? '⚔️ 猛将＝高火力・🛡️ 守護＝味方をかばう・⚡ 剣豪＝先手必勝・✨ 軍師＝回復と気絶。'
                : '⚔️ Warlords hit hardest · 🛡️ Guardians shield allies · ⚡ Duelists act first · ✨ Tacticians heal & stun!'}
            </div>
            <div>
              <b className="text-emerald-300">{isJa ? '絆と陰陽：' : 'Friendship & Seasons:'}</b>{' '}
              {isJa
                ? '絆が高い味方同士は「連携攻撃」が発動。今期の陰陽に合う武将を揃えると能力が大きく上昇します。'
                : 'Heroes with high Friendship unleash Team Combo Attacks, and matching the Magic Season powers up your whole clan!'}
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col md:flex-row p-2.5 sm:p-4 gap-3 sm:gap-4 overflow-y-auto md:overflow-hidden min-h-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {/* Left: Formation Grid + Active Hero Inspector */}
          <div className="md:flex-1 flex flex-col items-center justify-center bg-slate-900/70 rounded-2xl border border-slate-800 p-3 sm:p-4 gap-3 sm:gap-4 md:overflow-y-auto shrink-0 md:shrink">
            {!hasLeader && (
              <div className="text-xs text-amber-200 bg-amber-950/80 border border-amber-400/60 px-3 py-1 rounded-full font-bold flex items-center gap-2">
                <AlertCircle size={13} />
                <span>{isJa ? '★マスに配置' : 'Place on ★'}</span>
                {autoFillTeam && (
                  <button
                    onClick={() => { triggerSound('cozy'); autoFillTeam('balanced'); }}
                    className="px-2 py-0.5 rounded-full bg-amber-400 hover:bg-amber-300 text-black font-black text-[11px]"
                  >
                    ⚡ {isJa ? '自動編成' : 'Auto-Fill'}
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Selected Hero Card */}
              <div className="flex flex-col items-center gap-2 w-48">
                <div className="text-[11px] font-bold uppercase text-slate-400">
                  {isJa ? '選択中の武将' : 'Selected Hero'}
                </div>
                {selectedRecruit ? (() => {
                  const badge = getPersonalityBadge(selectedRecruit.mbti, language);
                  const roleInfo = getRoleExplainer(selectedRecruit.role, language);
                  return (
                    <div className="w-full bg-slate-800/95 p-3 rounded-xl border border-slate-600 flex flex-col items-center gap-2">
                      <SamuraiSprite role={selectedRecruit.role} heroKey={selectedRecruit.mbti} isPlayer={true} size={52} />
                      <div className="text-center">
                        <div className="font-bold text-xs text-white">{getHeroName(selectedRecruit.mbti, language)}</div>
                        <div className="text-[10px] text-amber-200/80">{badge.icon} {badge.label}</div>
                        <div className="text-[10px] text-sky-300 mt-0.5">{roleInfo?.icon} {roleInfo?.short}</div>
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
                        {isJa ? '↻ ブロックを回転' : '↻ Rotate Block'}
                      </button>
                      <div className="text-[10px] text-slate-300 text-center bg-black/30 rounded-lg p-1.5 w-full">
                        <div className="text-amber-300 font-bold">★ {getSkillName(selectedRecruit.mbti, language)}</div>
                        <div className="leading-snug">{selectedRecruit.mbti ? getSkillDesc(selectedRecruit.mbti, language) : selectedRecruit.desc}</div>
                      </div>
                    </div>
                  );
                })() : (
                  <div className="w-full h-44 border border-dashed border-slate-700 rounded-xl flex items-center justify-center text-xs text-slate-400 text-center p-3">
                    {isJa ? '右の一覧から武将を選択するか、上の自動編成ボタンを押してください。' : 'Pick a hero on the right, or tap a 1-click Team button above!'}
                  </div>
                )}
              </div>

              {/* 5x5 Formation Grid with UNIQUE Hero Tile Colors & Initials! */}
              <div className="flex flex-col items-center gap-2">
                <div className="text-center">
                  <div className="text-[11px] font-bold uppercase text-slate-300">
                    {isJa ? '5×5 陣形（クリックで配置／解除）' : '5×5 Squad Grid (Click to Place / Remove)'}
                  </div>
                </div>
                <div
                  className="grid grid-cols-5 gap-1.5 bg-slate-950 p-2.5 rounded-xl border-2 border-slate-700 shadow-2xl"
                  onMouseLeave={() => setHoverCell(null)}
                >
                  {recruitGrid.map((row, y) => row.map((cellMBTI, x) => {
                    const unit = placedUnits.find(u => u.mbti === cellMBTI);
                    const isOccupied = !!unit;
                    const isCore = unit && unit.coreX === x && unit.coreY === y;
                    const heroVis = unit ? getHeroVisual(unit.mbti, unit.role) : null;
                    const initials = unit ? getHeroInitials(unit.mbti, unit.name, language) : '';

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
                        onClick={() => { triggerSound('click'); handleGridClick(x, y); }}
                        onMouseEnter={() => setHoverCell({ x, y })}
                        title={unit
                          ? (isJa ? `${getHeroName(unit.mbti, 'ja')}（${getRoleName(unit.role, 'ja')}）— クリックで解除` : `${unit.name} (${unit.role}) — Click to remove`)
                          : (isJa ? '空きマス' : 'Empty tile')}
                        className={`
                          w-11 h-11 md:w-12 md:h-12 rounded-lg flex flex-col items-center justify-center relative transition-all cursor-pointer border-2
                          ${isOccupied ? heroVis.tileBg : (!hasLeader && x === 2 && y === 2 ? 'bg-amber-900/45 border-amber-400 animate-pulse' : 'bg-slate-800/90 border-slate-700')}
                          ${!isOccupied && isGhost ? (isGhostValid ? 'bg-emerald-500/35 border-emerald-400' : 'bg-red-900/50 border-red-500') : ''}
                          ${!isOccupied && !isGhost && selectedRecruit ? 'hover:bg-slate-700' : ''}
                        `}
                      >
                        {!isOccupied && !isGhost && !hasLeader && x === 2 && y === 2 && (
                          <Star size={16} className="text-amber-300/80" />
                        )}
                        {isCore && (
                          <div className="flex flex-col items-center leading-none">
                            <Star size={12} className="text-yellow-300 fill-yellow-300 drop-shadow" />
                            <span className="text-[9px] font-black text-white drop-shadow">{initials}</span>
                          </div>
                        )}
                        {isOccupied && !isCore && (
                          <span className="text-[8px] font-bold text-white/75">{initials}</span>
                        )}
                        {!isOccupied && isGhostCore && <Star size={14} className={`opacity-70 ${isGhostValid ? 'text-white' : 'text-red-400'}`} />}
                      </div>
                    );
                  }))}
                </div>

                {/* Current Squad Row Preview with Unique Sprites */}
                {placedUnits.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-2 mt-2">
                    {placedUnits.map(u => {
                      const vis = getHeroVisual(u.mbti, u.role);
                      return (
                        <button
                          key={u.mbti}
                          onClick={() => removeUnit(u)}
                          className={`flex items-center gap-1.5 ${vis.tileBg} bg-opacity-80 hover:bg-red-800 border px-2.5 py-1 rounded-lg text-xs transition-colors shadow`}
                          title={isJa ? 'クリックで部隊から外す' : 'Click to remove from team'}
                        >
                          <SamuraiSprite role={u.role} heroKey={u.mbti} isPlayer={true} size={24} />
                          <span className="font-bold text-white drop-shadow">{getShortHeroName(u.mbti, u.name, language)}</span>
                          <span className="text-white/80 text-[10px]">✕</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Optional Share Team Code */}
                {placedUnits.length >= 5 && (() => {
                  const teamHashcode = encodeTeamHashcode({ placedUnits, mbti: userMBTI, factorScores });
                  if (!teamHashcode) return null;
                  return (
                    <div className="mt-1 flex items-center gap-2">
                      <button
                        onClick={() => setShowShareCode(!showShareCode)}
                        className="text-[11px] text-slate-400 hover:text-amber-300 flex items-center gap-1 font-bold"
                      >
                        <Share2 size={11} /> {showShareCode ? (isJa ? '部隊コードを隠す' : 'Hide Share Code') : (isJa ? '対戦用部隊コードを表示' : 'Share Team Code for PvP')}
                      </button>
                      {showShareCode && (
                        <span className="text-xs text-amber-300 font-mono font-bold bg-slate-950 px-2 py-0.5 rounded border border-amber-500/40 select-all">
                          {teamHashcode}
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Right: Clean Filterable Hero Roster */}
          <div className="md:w-[420px] flex flex-col gap-2 min-h-[280px] md:min-h-0 md:h-full md:overflow-hidden bg-slate-900/75 rounded-2xl border border-slate-800 p-2.5 sm:p-3 shrink-0 md:shrink">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-xs text-slate-300 uppercase tracking-wider">
                  {isJa ? `武将 (${filteredPool.length})` : `Heroes (${filteredPool.length})`}
                </h3>
                <button
                  onClick={() => setShowStats(v => !v)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold border flex items-center gap-0.5 ${showStats ? 'bg-indigo-600 border-indigo-300 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
                >
                  <BarChart3 size={10} /> {isJa ? '能力' : 'Stats'}
                </button>
              </div>
              <div className="flex gap-1">
                {['All', 'Warlord', 'Guardian', 'Duelist', 'Tactician'].map(r => (
                  <button
                    key={r}
                    onClick={() => setRoleFilter(r)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${roleFilter === r ? 'bg-amber-400 text-black' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                  >
                    {r === 'All' ? (isJa ? '全員' : 'All') : (ROLE_EXPLAINER[r]?.icon || '')}
                  </button>
                ))}
              </div>
            </div>

            {isCampaignSetup && !isMidCampaign && conquest?.activeRivals?.length > 0 && (
              <div className="bg-amber-950/50 border border-amber-500/35 rounded-lg px-2.5 py-1 text-[10px] text-amber-200 truncate">
                🔒 {isJa
                  ? `敵勢力（${conquest.activeRivals.map(r => AI_FACTION_INFO[r]?.ja || r).join('・')}）は制圧後に登用可`
                  : `Rivals (${conquest.activeRivals.map(r => AI_FACTION_INFO[r]?.en || r).join(', ')}) unlock on conquest`}
              </div>
            )}

            <div className="flex-1 overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-2 pb-4">
                {filteredPool.map(c => {
                  const wa = getWaBonus(userMBTI, c.mbti);
                  const isSelected = selectedRecruit?.mbti === c.mbti;
                  const isWaitingLeader = !hasLeader && !c.isLeader;
                  const badge = getPersonalityBadge(c.mbti, language);
                  const waLabel = c.isLeader || c.mbti === userMBTI
                    ? (isJa ? '👑 総大将' : '👑 Leader')
                    : wa.text.includes('Perfect')
                      ? (isJa ? '💚 相性抜群' : '💚 Best Buddy')
                      : wa.text.includes('Great')
                        ? (isJa ? '✨ 相性良好' : '✨ Good Friend')
                        : wa.text.includes('Bad')
                          ? (isJa ? '💢 好敵手' : '💢 Rival')
                          : (isJa ? '🙂 普通' : '🙂 Neutral');
                  return (
                    <div
                      key={c.mbti}
                      onClick={() => {
                        if (!isWaitingLeader) {
                          triggerSound('click');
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
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${getRoleColor(c.role, false)} border border-current`}>
                          {ROLE_EXPLAINER[c.role]?.icon} {getRoleName(c.role, language)}
                        </span>
                        <span
                          className={`text-[9px] font-bold ${wa.color}`}
                          title={isJa ? '総大将との相性。良いほど合戦時のHP・攻撃が上昇！' : 'Friendship with your Leader — Best Buddies get bonus HP & ATK in battle!'}
                        >
                          {waLabel}
                        </span>
                      </div>
                      <div className="flex gap-2 items-center">
                        <SamuraiSprite role={c.role} heroKey={c.mbti} isPlayer={true} size={36} />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs text-white truncate leading-tight">
                            {c.isLeader ? '👑 ' : ''}{getHeroName(c.mbti, language)}
                          </div>
                          <div className="text-[10px] text-amber-300 truncate">★ {getSkillName(c.mbti, language)}</div>
                          {showStats && (
                            <div className="text-[9px] text-slate-400 truncate">{badge.icon} {badge.label} · {c.skillCost}MP</div>
                          )}
                        </div>
                      </div>
                      {showStats && (
                        <div className="flex justify-between text-[9px] font-mono bg-black/30 px-1.5 py-1 rounded mt-1">
                          <span className="text-green-400">HP {c.hp}</span>
                          <span className="text-red-400">{isJa ? '攻' : 'ATK'} {c.atk}</span>
                          <span className="text-blue-400">{isJa ? '防' : 'DEF'} {c.def}</span>
                          <span className="text-amber-300">{isJa ? '速' : 'SPD'} {c.spd}</span>
                        </div>
                      )}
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
