import React from 'react';
import { Sword, Sparkles, Bot, Trash2, Play, Compass } from 'lucide-react';
import { CHARACTERS, MBTI_TYPES } from '../../data/gameData.js';
import { hasProfile, loadProfile } from '../../modules/profile.js';
import { getRoleColor } from '../../utils/gameUtils.js';
import { t, getHeroName, getHeroTitle, getSkillName } from '../../modules/translations.js';
import { getPersonalityBadge, ROLE_EXPLAINER } from '../../data/kidFriendly.js';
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
  startNewConquest
}) => {
  if (!['intro', 'select_mbti', 'test', 'result'].includes(phase)) return null;

  const isConquestSetup = Boolean(conquest?.nodes?.some(n => n.status === 'owned'));

  return (
    <div
      className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center w-full bg-cover bg-center relative"
      style={{ backgroundImage: `url('${import.meta.env.BASE_URL}castle_bg.png')` }}
    >
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm pointer-events-none" />

      {phase === 'intro' && (() => {
        const savedExists = hasProfile();
        const profile = savedExists ? loadProfile() : null;
        const hasTeam = profile?.placedUnits && profile.placedUnits.length >= 5;
        const ownedCount = profile?.conquest?.nodes?.filter(n => n.status === 'owned').length || 0;

        return (
          <div className="relative z-10 w-full max-w-4xl bg-slate-900/90 p-6 sm:p-8 rounded-3xl shadow-2xl border border-amber-500/35 space-y-5">
            {/* Top Bar: Language Toggle */}
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold uppercase tracking-widest text-amber-400">
                ⚔️ Samurai Adventure &amp; Cozy Castle Game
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
              <h1 className="text-5xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-orange-400 to-red-500 tracking-tight mb-2">
                {t('title', language)}
              </h1>
              <p className="text-slate-200 text-base sm:text-lg max-w-2xl mx-auto">
                Build your dream squad of samurai heroes! Unite all 20 lands of Japan through awesome battles — or grow a cozy village &amp; win friends with tea!
              </p>
            </div>

            {/* 3-Panel Mini Comic Story Hook */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="bg-slate-800/80 border border-amber-500/25 rounded-xl p-3 flex items-center gap-2.5">
                <span className="text-2xl shrink-0">🏯</span>
                <div>
                  <div className="font-black text-amber-300">1. Divided Land</div>
                  <div className="text-slate-300">20 castles &amp; 3 rival clans are racing to rule Japan!</div>
                </div>
              </div>
              <div className="bg-slate-800/80 border border-blue-500/25 rounded-xl p-3 flex items-center gap-2.5">
                <span className="text-2xl shrink-0">⚔️</span>
                <div>
                  <div className="font-black text-sky-300">2. Epic Battles</div>
                  <div className="text-slate-300">Unleash super moves, Team Combos &amp; Bonus Turns!</div>
                </div>
              </div>
              <div className="bg-slate-800/80 border border-pink-500/25 rounded-xl p-3 flex items-center gap-2.5">
                <span className="text-2xl shrink-0">🍵</span>
                <div>
                  <div className="font-black text-pink-300">3. Or Cozy Peace!</div>
                  <div className="text-slate-300">Farm rice, share tea &amp; invite neighbors peacefully!</div>
                </div>
              </div>
            </div>

            {/* Main Action Grid */}
            <div className={`grid grid-cols-1 ${savedExists ? 'md:grid-cols-2' : ''} gap-4 items-stretch`}>
              {/* Primary New Campaign Card */}
              <div className="bg-gradient-to-br from-amber-950/70 via-slate-900 to-red-950/50 border-2 border-amber-500/60 rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">Grand Adventure</div>
                  <h2 className="text-2xl font-black text-white mb-1">UNITE JAPAN!</h2>
                  <p className="text-xs text-slate-300">
                    Pick your home castle, choose your hero leader, and play your way — fight tactical battles, let Auto-General battle for you, or run a cozy village!
                  </p>
                </div>
                <button
                  onClick={() => {
                    triggerSound('click');
                    (startNewConquest || (() => setPhase('conquest_start_select')))();
                  }}
                  className="w-full bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-black font-black text-lg py-3.5 rounded-xl shadow-lg shadow-amber-900/40 transition-transform hover:scale-[1.02] flex items-center justify-center gap-2"
                >
                  <Sword size={20} /> {language === 'ja' ? '冒険をはじめる' : 'Start Adventure'}
                </button>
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
                      <span>{profile?.mbti ? getHeroName(profile.mbti, language) : 'Saved Adventure'}</span>
                    </div>
                    <div className="text-xs text-slate-300 mt-1 space-x-3">
                      {ownedCount > 0 && <span className="text-emerald-400 font-bold">{ownedCount}/20 Lands United</span>}
                      {hasTeam && <span>{profile.placedUnits.length} Heroes Ready</span>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { triggerSound('click'); handleLoadProfile(); }}
                      className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Play size={16} /> {language === 'ja' ? '冒険をつづける' : 'Continue Adventure'}
                    </button>
                    <button
                      onClick={handleClearProfile}
                      className="px-3 py-3 bg-slate-700 hover:bg-red-700 text-slate-300 hover:text-white rounded-xl transition-colors"
                      title="Delete Saved Game"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Secondary Modes Strip */}
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                onClick={() => { triggerSound('click'); setPhase('quiz'); }}
                className="px-4 py-2 rounded-xl bg-emerald-900/70 hover:bg-emerald-800 border border-emerald-500/50 text-xs font-bold text-emerald-100 flex items-center gap-1.5 transition-colors"
              >
                <Sparkles size={14} className="text-amber-300" /> {language === 'ja' ? '5問・武将しんだんクイズ！' : '5-Question Hero Quiz!'}
              </button>
              <button
                onClick={() => { triggerSound('click'); setPhase('select_mbti'); }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors"
              >
                <Compass size={14} className="text-purple-400" /> {language === 'ja' ? 'クイックバトル' : 'Quick Battle'}
              </button>
              <button
                onClick={() => { triggerSound('click'); setPhase('pvp_entry'); }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors"
              >
                <Bot size={14} className="text-pink-400" /> {language === 'ja' ? 'チーム対抗かんせん' : 'Watch Team vs Team'}
              </button>
            </div>
          </div>
        );
      })()}

      {phase === 'select_mbti' && (
        <div className="relative z-10 w-full max-w-5xl space-y-4">
          <div className="bg-slate-900/95 border border-amber-500/40 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                {isConquestSetup && (
                  <div className="text-xs uppercase tracking-widest text-amber-400 font-bold">
                    Adventure Setup — Step 2 of 3
                  </div>
                )}
                <h2 className="text-2xl font-black text-white">Choose Your Hero Leader!</h2>
                <p className="text-xs text-slate-300">Pick who leads your 5-hero squad! Every role plays differently — even low-ATK heroes cast super strong spells or protect the team.</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPhase(isConquestSetup ? 'conquest_start_select' : 'intro')}
                  className="text-xs text-slate-300 hover:text-white px-3.5 py-2 rounded-lg bg-slate-800 border border-slate-600 font-bold"
                >
                  ← Back
                </button>
                <button
                  onClick={() => setPhase('quiz')}
                  className="text-xs text-amber-200 hover:text-white px-3.5 py-2 rounded-lg bg-amber-900/60 border border-amber-500/50 font-bold"
                >
                  ✨ 5-Question Quiz
                </button>
              </div>
            </div>

            {/* Crystal-Clear Role Guide explaining why ATK differs! */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
              {Object.entries(ROLE_EXPLAINER).map(([roleName, info]) => (
                <div key={roleName} className="bg-slate-950/75 border border-slate-800 rounded-xl px-2.5 py-1.5">
                  <div className="font-bold text-white">{info.icon} {roleName} <span className="text-amber-300">· {info.short}</span></div>
                  <div className="text-slate-400 text-[10px] leading-snug">{info.tip}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {MBTI_TYPES.map(typeKey => {
              const char = CHARACTERS[typeKey];
              const badge = getPersonalityBadge(typeKey);
              return (
                <button
                  key={typeKey}
                  onClick={() => { triggerSound('click'); handleMBTISelect(typeKey); }}
                  className="p-3 bg-slate-900/95 rounded-xl hover:bg-slate-800 border border-slate-700 hover:border-amber-400 transition-all text-left flex flex-col justify-between gap-2 group hover:scale-[1.02]"
                >
                  <div className="flex items-center gap-2.5">
                    <SamuraiSprite role={char.role} heroKey={typeKey} isPlayer={true} size={46} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border border-current ${getRoleColor(char.role, false)}`}>
                          {ROLE_EXPLAINER[char.role]?.icon} {char.role}
                        </span>
                      </div>
                      <div className="font-bold text-sm text-white truncate group-hover:text-amber-300 mt-0.5">
                        {getHeroName(typeKey, language)}
                      </div>
                      <div className="text-[10px] text-amber-200/80 truncate">{badge.icon} {badge.label}</div>
                    </div>
                  </div>
                  <div className="text-[11px] bg-black/40 rounded-lg p-2 border border-slate-800">
                    <div className="text-amber-300 font-bold truncate">★ {getSkillName(typeKey, language)}</div>
                    <div className="text-slate-300 text-[10px] truncate">{char.desc}</div>
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 px-1">
                    <span>HP <b className="text-green-400">{char.hp}</b></span>
                    <span>ATK <b className="text-red-400">{char.atk}</b></span>
                    <span>DEF <b className="text-blue-400">{char.def}</b></span>
                    <span>SPD <b className="text-cyan-300">{char.spd}</b></span>
                  </div>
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
