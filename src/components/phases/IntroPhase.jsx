import React, { useState } from 'react';
import { Sword, Sparkles, Bot, Trash2, Play, Compass, Lightbulb, ChevronDown, BarChart3 } from 'lucide-react';
import { CHARACTERS, MBTI_TYPES, HERO_HOME_PROVINCE } from '../../data/gameData.js';
import { getShortProvinceName } from '../../data/mapData.js';
import { hasProfile, loadProfile } from '../../modules/profile.js';
import { getRoleColor } from '../../utils/gameUtils.js';
import { t, getHeroName, getSkillName, getSkillDesc } from '../../modules/translations.js';
import { getPersonalityBadge, ROLE_EXPLAINER, getRoleExplainer, getRoleName } from '../../data/kidFriendly.js';
import { triggerSound } from '../../utils/battleUtils.js';
import { SamuraiSprite } from '../SamuraiArt.jsx';

const IntroPhase = ({
  phase,
  language,
  setLanguage,
  setPhase,
  userMBTI,
  conquest,
  handleLoadProfile,
  handleClearProfile,
  handleMBTISelect,
  startRecruit,
  startNewConquest,
  startExtraTrumpMap,
  conquestCleared = false,
  beginnerMode = true,
  setBeginnerMode,
  onStartBeginnerCampaign
}) => {
  const [showMoreModes, setShowMoreModes] = useState(false);
  const [showHeroStats, setShowHeroStats] = useState(false);
  if (!['intro', 'select_mbti', 'test', 'result'].includes(phase)) return null;

  const isJa = language === 'ja';
  const isConquestSetup = Boolean(conquest?.isSettingUp || conquest?.nodes?.some(n => n.status === 'owned'));

  return (
    <div
      className="flex-1 overflow-y-auto p-3 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col items-center w-full bg-cover bg-center relative"
      style={{ backgroundImage: `url('${import.meta.env.BASE_URL}castle_bg.png')` }}
    >
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm pointer-events-none" />

      {phase === 'intro' && (() => {
        const savedExists = hasProfile();
        const profile = savedExists ? loadProfile() : null;
        const hasTeam = profile?.placedUnits && profile.placedUnits.length >= 5;
        const ownedCount = profile?.conquest?.nodes?.filter(n => n.status === 'owned').length || 0;

        return (
          <div className="relative z-10 w-full max-w-4xl bg-slate-900/90 p-4 sm:p-8 rounded-3xl shadow-2xl border border-amber-500/35 space-y-4 sm:space-y-5 my-auto">
            {/* Top Bar: Language Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-amber-400">
                {isJa ? '⚔️ 戦国シミュレーションRPG ＆ 城下町育成' : '⚔️ Samurai Adventure & Cozy Castle Game'}
              </div>
              <div className="flex items-center gap-1 bg-slate-950/90 rounded-full p-1 border border-slate-700/60">
                <button
                  onClick={() => setLanguage('en')}
                  className={`px-3.5 py-1 rounded-full text-xs font-bold transition-all ${language === 'en' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  {t('english', language)}
                </button>
                <button
                  onClick={() => setLanguage('ja')}
                  className={`px-3.5 py-1 rounded-full text-xs font-bold transition-all ${language === 'ja' ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  {t('japanese', language)}
                </button>
              </div>
            </div>

            {/* Hero Header with Iconic Unique Samurai Sprites! */}
            <div className="text-center py-1">
              <div className="flex justify-center gap-4 mb-2">
                <SamuraiSprite role="Warlord" heroKey="ENTP" isPlayer={true} size={60} />
                <SamuraiSprite role="Guardian" heroKey="ESTP" isPlayer={true} size={60} />
                <SamuraiSprite role="Duelist" heroKey="ISTP" isPlayer={true} size={60} />
                <SamuraiSprite role="Tactician" heroKey="ESFJ" isPlayer={true} size={60} />
              </div>
              <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-orange-400 to-red-500 tracking-tight mb-1">
                {t('title', language)}
              </h1>
            </div>

            {/* Main Action Grid */}
            <div className={`grid grid-cols-1 ${savedExists ? 'md:grid-cols-2' : ''} gap-4 items-stretch`}>
              {/* Primary New Campaign Card */}
              <div className="bg-gradient-to-br from-amber-950/70 via-slate-900 to-red-950/50 border-2 border-amber-500/60 rounded-2xl p-5 flex flex-col justify-between gap-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-0.5">
                      {isJa ? '天下統一モード' : 'Campaign Mode'}
                    </div>
                    <h2 className="text-2xl font-black text-white">
                      {isJa ? '天下統一を目指す' : 'UNITE JAPAN!'}
                    </h2>
                  </div>
                  {setBeginnerMode && (
                    <button
                      onClick={() => { triggerSound('click'); setBeginnerMode(!beginnerMode); }}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-black border flex items-center gap-1 transition-all ${
                        beginnerMode
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                          : 'bg-slate-800/90 border-slate-600 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Lightbulb size={12} className={beginnerMode ? 'text-amber-300' : 'text-slate-400'} />
                      {isJa ? `ガイド: ${beginnerMode ? 'ON' : 'OFF'}` : `Guide: ${beginnerMode ? 'ON' : 'OFF'}`}
                    </button>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={() => {
                      triggerSound('click');
                      (startNewConquest ? () => startNewConquest('normal') : () => setPhase('conquest_start_select'))();
                    }}
                    className="flex-1 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-black font-black text-base sm:text-lg py-3.5 rounded-xl shadow-lg shadow-amber-900/40 transition-transform hover:scale-[1.02] flex items-center justify-center gap-2"
                  >
                    <Sword size={20} /> {isJa ? '新たに始める' : 'Start Adventure'}
                  </button>
                  {onStartBeginnerCampaign && (
                    <button
                      onClick={() => { triggerSound('click'); onStartBeginnerCampaign(); }}
                      className="sm:w-auto px-4 py-3.5 bg-emerald-700 hover:bg-emerald-600 border border-emerald-300/60 text-white font-black text-xs sm:text-sm rounded-xl shadow-lg transition-transform hover:scale-[1.02] flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Lightbulb size={16} className="text-amber-300" /> {isJa ? '初心者モード' : 'Beginner Mode'}
                    </button>
                  )}
                </div>
              </div>

              {/* Saved Campaign Card (if present) */}
              {savedExists && (
                <div className="bg-slate-800/85 border border-blue-500/40 rounded-2xl p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-300">{t('savedProfile', language)}</span>
                      <span className="text-xs font-mono text-yellow-400">#{profile?.hashcode || 'N/A'}</span>
                    </div>
                    <div className="text-lg font-bold text-white flex items-center gap-2">
                      {profile?.mbti && <SamuraiSprite role={CHARACTERS[profile.mbti]?.role} heroKey={profile.mbti} size={32} />}
                      <span>{profile?.mbti ? getHeroName(profile.mbti, language) : (isJa ? 'セーブデータ' : 'Saved Adventure')}</span>
                    </div>
                    <div className="text-xs text-slate-300 mt-1 space-x-3">
                      {ownedCount > 0 && (
                        <span className="text-emerald-400 font-bold">
                          {isJa ? `${ownedCount}/27領国 制圧済` : `${ownedCount}/27 Lands United`}
                        </span>
                      )}
                      {hasTeam && (
                        <span>{isJa ? `武将 ${profile.placedUnits.length}名 編成済` : `${profile.placedUnits.length} Heroes Ready`}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { triggerSound('click'); handleLoadProfile(); }}
                      className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Play size={16} /> {isJa ? '続きから再開' : 'Continue Adventure'}
                    </button>
                    <button
                      onClick={handleClearProfile}
                      className="px-3 py-3 bg-slate-700 hover:bg-red-700 text-slate-300 hover:text-white rounded-xl transition-colors"
                      title={isJa ? 'セーブデータを消去' : 'Delete Saved Game'}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* POST-CONQUEST UNLOCKS: Super Hard Mode & Secret Trump + Droids Extra Map! */}
            {conquestCleared ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  onClick={() => { triggerSound('click'); if (startNewConquest) startNewConquest('super_hard'); }}
                  className="p-3.5 rounded-2xl bg-gradient-to-r from-red-900/90 via-rose-900/90 to-orange-900/80 hover:from-red-800 hover:to-orange-800 border-2 border-amber-400/70 text-left flex items-center justify-between gap-2 transition-transform hover:scale-[1.01] shadow-lg"
                >
                  <div>
                    <div className="text-xs font-black text-amber-300 uppercase tracking-wider">
                      🔥 {isJa ? 'クリア特典：超高難度' : 'Post-Conquest Unlock'}
                    </div>
                    <div className="text-sm sm:text-base font-black text-white">
                      {isJa ? '修羅モード（天下統一・超難関）' : 'Super Hard Mode (Shura)'}
                    </div>
                    <div className="text-[11px] text-rose-200">
                      {isJa ? '敵全軍強化・陰陽耐性・苛烈な連合反撃！' : 'Stronger rivals, Omyo Hedge & relentless counter-attacks!'}
                    </div>
                  </div>
                  <span className="text-2xl shrink-0">👹</span>
                </button>
                <button
                  onClick={() => { triggerSound('click'); if (startExtraTrumpMap) startExtraTrumpMap(); }}
                  className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-900/90 via-purple-900/90 to-amber-900/80 hover:from-indigo-800 hover:to-amber-800 border-2 border-cyan-400/70 text-left flex items-center justify-between gap-2 transition-transform hover:scale-[1.01] shadow-lg"
                >
                  <div>
                    <div className="text-xs font-black text-cyan-300 uppercase tracking-wider">
                      🛸 {isJa ? 'クリア特典：隠し外伝マップ' : 'Secret Extra Map'}
                    </div>
                    <div className="text-sm sm:text-base font-black text-white">
                      {isJa ? '黒船要塞：トランプ＆ドロイド軍団' : 'Black Ship: Trump & Droids Boss!'}
                    </div>
                    <div className="text-[11px] text-cyan-100">
                      {isJa ? '隠しボスが待つ7つの要塞を攻略せよ！' : 'Storm 7 cyber fortresses & face Hidden Boss Trump + Droids!'}
                    </div>
                  </div>
                  <span className="text-2xl shrink-0">🗽</span>
                </button>
              </div>
            ) : (
              <div className="text-center text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-1.5">
                🔒 {isJa
                  ? '天下統一を達成すると「🔥 修羅モード」＆「🛸 隠し外伝マップ（トランプ＆ドロイド要塞）」が解放！'
                  : 'Beat Conquest Mode once to unlock 🔥 Super Hard Mode & 🛸 Secret Extra Map (Trump & Droids)!'}
              </div>
            )}

            {/* Compact Secondary Modes Drawer */}
            <div className="flex flex-col items-center gap-2 pt-0.5">
              <button
                onClick={() => { triggerSound('click'); setShowMoreModes(v => !v); }}
                className="text-xs font-bold text-slate-400 hover:text-amber-200 flex items-center gap-1 px-3 py-1 rounded-full hover:bg-slate-800/70 transition-colors"
              >
                <span>{isJa ? 'その他のモード（診断・フリー合戦・観戦）' : 'More Modes (Quiz · Quick Battle · PvP)'}</span>
                <ChevronDown size={13} className={`transition-transform ${showMoreModes ? 'rotate-180' : ''}`} />
              </button>
              {showMoreModes && (
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    onClick={() => { triggerSound('click'); setPhase('quiz'); }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-900/70 hover:bg-emerald-800 border border-emerald-500/50 text-xs font-bold text-emerald-100 flex items-center gap-1.5 transition-colors"
                  >
                    <Sparkles size={13} className="text-amber-300" /> {isJa ? '武将診断（5問）' : '5-Q Quiz'}
                  </button>
                  <button
                    onClick={() => { triggerSound('click'); setPhase('select_mbti'); }}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors"
                  >
                    <Compass size={13} className="text-purple-400" /> {isJa ? 'フリー合戦' : 'Quick Battle'}
                  </button>
                  <button
                    onClick={() => { triggerSound('click'); setPhase('pvp_entry'); }}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors"
                  >
                    <Bot size={13} className="text-pink-400" /> {isJa ? '部隊対抗観戦' : 'Team vs Team'}
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {phase === 'select_mbti' && (
        <div className="relative z-10 w-full max-w-5xl space-y-3 sm:space-y-4 my-auto">
          <div className="bg-slate-900/95 border border-amber-500/40 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                {isConquestSetup && (
                  <div className="text-xs uppercase tracking-widest text-amber-400 font-bold">
                    {conquest?.isSettingUp
                      ? (isJa ? '出陣準備（1 / 2）— 総大将＆本拠地を選択' : 'Adventure Setup — Step 1 of 2 (Hero & Historical Home)')
                      : (isJa ? '出陣準備（2 / 3）' : 'Adventure Setup — Step 2 of 3')}
                  </div>
                )}
                <h2 className="text-2xl font-black text-white">
                  {isJa ? '総大将を選択' : 'Choose Your Leader'}
                </h2>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPhase(conquest?.isSettingUp ? 'intro' : (isConquestSetup ? 'conquest_start_select' : 'intro'))}
                  className="text-xs text-slate-300 hover:text-white px-3.5 py-2 rounded-lg bg-slate-800 border border-slate-600 font-bold"
                >
                  {isJa ? '← 戻る' : '← Back'}
                </button>
                <button
                  onClick={() => { triggerSound('click'); setShowHeroStats(v => !v); }}
                  className={`text-xs px-3 py-2 rounded-lg border font-bold flex items-center gap-1 ${showHeroStats ? 'bg-indigo-600 border-indigo-300 text-white' : 'bg-slate-800 border-slate-600 text-slate-300 hover:text-white'}`}
                >
                  <BarChart3 size={13} /> {isJa ? '能力値' : 'Stats'}
                </button>
                <button
                  data-guide="quiz-btn"
                  onClick={() => setPhase('quiz')}
                  className="text-xs text-amber-200 hover:text-white px-3.5 py-2 rounded-lg bg-amber-900/60 border border-amber-500/50 font-bold"
                >
                  {isJa ? '✨ 武将診断（5問）' : '✨ 5-Q Quiz'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {MBTI_TYPES.map((typeKey, idx) => {
              const char = CHARACTERS[typeKey];
              const badge = getPersonalityBadge(typeKey, language);
              const homeId = HERO_HOME_PROVINCE[typeKey] || 'yamashiro';
              const homeName = getShortProvinceName(homeId, language);
              return (
                <button
                  key={typeKey}
                  data-guide={idx === 0 ? 'leader-card-0' : undefined}
                  onClick={() => { triggerSound('click'); handleMBTISelect(typeKey); }}
                  className="p-3 bg-slate-900/95 rounded-xl hover:bg-slate-800 border border-slate-700 hover:border-amber-400 transition-all text-left flex flex-col justify-between gap-2 group hover:scale-[1.02]"
                >
                  <div className="flex items-center gap-2.5">
                    <SamuraiSprite role={char.role} heroKey={typeKey} isPlayer={true} size={46} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border border-current ${getRoleColor(char.role, false)}`}>
                          {ROLE_EXPLAINER[char.role]?.icon} {getRoleName(char.role, language)}
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-500/40 text-amber-200">
                          🏯 {homeName}
                        </span>
                      </div>
                      <div className="font-bold text-sm text-white truncate group-hover:text-amber-300 mt-0.5">
                        {getHeroName(typeKey, language)}
                      </div>
                      <div className="text-[10px] text-amber-300/90 truncate">★ {getSkillName(typeKey, language)}</div>
                    </div>
                  </div>
                  {showHeroStats && (
                    <>
                      <div className="text-[10px] bg-black/40 rounded-lg px-2 py-1.5 border border-slate-800 text-slate-300 truncate">
                        {badge.icon} {badge.label} · {getSkillDesc(typeKey, language)}
                      </div>
                      <div className="flex justify-between text-[10px] font-mono text-slate-400 px-1">
                        <span>HP <b className="text-green-400">{char.hp}</b></span>
                        <span>{isJa ? '攻' : 'ATK'} <b className="text-red-400">{char.atk}</b></span>
                        <span>{isJa ? '防' : 'DEF'} <b className="text-blue-400">{char.def}</b></span>
                        <span>{isJa ? '速' : 'SPD'} <b className="text-cyan-300">{char.spd}</b></span>
                      </div>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {phase === 'result' && userMBTI && (
        <div className="relative z-10 text-center bg-slate-900/90 p-8 rounded-2xl border border-slate-700">
          <h2 className="text-4xl font-black mb-4">{getHeroName(userMBTI, language)}</h2>
          <button onClick={startRecruit} className="bg-amber-500 text-black px-8 py-3 rounded-full font-black">{t('enterWarCouncil', language)}</button>
        </div>
      )}
    </div>
  );
};

export default IntroPhase;
