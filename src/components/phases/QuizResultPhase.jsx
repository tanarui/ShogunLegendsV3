import React, { useState } from 'react';
import { Save, GraduationCap, ArrowLeft } from 'lucide-react';
import { CHARACTERS } from '../../data/gameData.js';
import { getHeroName, getSkillName, getSkillDesc } from '../../modules/translations.js';
import { getElementInfo, getPersonalityBadge, getRoleExplainer, getRoleName, getShortHeroName } from '../../data/kidFriendly.js';
import { SamuraiSprite } from '../SamuraiArt.jsx';

const QuizResultPhase = ({
  phase,
  userMBTI,
  factorScores,
  profileHashcode,
  language,
  setPhase,
  startRecruit,
  startCampaignWithHero,
  handleSaveProfile
}) => {
  const [scholarView, setScholarView] = useState(false);

  if (phase !== 'quiz_result' || !userMBTI) return null;

  const isJa = language === 'ja';
  const char = CHARACTERS[userMBTI];
  const badge = getPersonalityBadge(userMBTI, language);
  const roleInfo = getRoleExplainer(char?.role, language);
  const shortName = getShortHeroName(userMBTI, char?.name, language);

  const sortedElements = Object.entries(factorScores || {})
    .sort((a, b) => b[1] - a[1]);
  const topElements = sortedElements.slice(0, 4);

  return (
    <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col items-center max-w-3xl mx-auto w-full">
      <div className="bg-slate-900/95 border-2 border-amber-400/50 rounded-3xl p-4 sm:p-8 text-center space-y-4 sm:space-y-5 w-full shadow-2xl my-auto">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setPhase('intro')}
            className="text-xs px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1 border border-slate-700"
          >
            <ArrowLeft size={14} /> {isJa ? 'タイトル' : 'Title'}
          </button>
          <span className="text-xs uppercase tracking-widest text-amber-300 font-black">
            {isJa ? '✨ あなたの守護武将' : '✨ Your Samurai Match!'}
          </span>
          <button
            onClick={() => setScholarView(!scholarView)}
            className={`text-xs px-3 py-1.5 rounded-xl font-bold flex items-center gap-1 border ${scholarView ? 'bg-indigo-600 border-indigo-300 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'}`}
          >
            <GraduationCap size={14} /> {scholarView ? (isJa ? '簡易表示' : 'Kid View') : (isJa ? '詳細分析' : 'Scholar View')}
          </button>
        </div>

        {/* Hero Reveal Showcase */}
        <div className="bg-gradient-to-b from-slate-800/90 to-slate-950/90 rounded-2xl p-6 border border-slate-700 flex flex-col items-center gap-2">
          <SamuraiSprite role={char?.role} heroKey={userMBTI} isPlayer={true} size={86} />
          <div className="text-xs font-bold px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200">
            {badge.icon} {badge.label} {scholarView ? `(${userMBTI})` : ''}
          </div>
          <h2 className="text-3xl font-black text-white">{getHeroName(userMBTI, language)}</h2>
          <div className="text-xs text-emerald-300 font-bold">
            {roleInfo.icon} {getRoleName(char?.role, language)} — {roleInfo.short}
          </div>
          <div className="mt-1 bg-black/40 px-4 py-2 rounded-xl border border-slate-800 text-xs text-slate-200 max-w-md">
            <span className="text-amber-300 font-bold">★ {getSkillName(userMBTI, language)}：</span> {getSkillDesc(userMBTI, language)}
          </div>
        </div>

        {/* Elemental Powers (Kid-Friendly by default, full 8 Scholar factors when toggled) */}
        <div className="bg-slate-800/70 rounded-2xl p-4 border border-slate-700">
          <h3 className="text-sm font-black mb-2 text-amber-300">
            {scholarView
              ? (isJa ? '陰陽適性値（0〜10）' : 'Factor Exposure Profile (0–10)')
              : (isJa ? '⚡ 得意な陰陽属性' : '⚡ Your Top Elemental Powers')}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {(scholarView ? sortedElements : topElements).map(([factor, score]) => {
              const elem = getElementInfo(factor, language);
              return (
                <div key={factor} className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-700">
                  <div className={`font-bold ${elem.color}`}>
                    {elem.icon} {scholarView ? elem.scholarLabel : elem.name}
                  </div>
                  <div className="text-emerald-400 font-black mt-0.5">
                    {scholarView ? `${score.toFixed(1)} / 10` : elem.effect}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 justify-center items-center pt-1">
          {startCampaignWithHero && (
            <button
              onClick={() => startCampaignWithHero(userMBTI)}
              className="bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-black px-7 py-3.5 rounded-full font-black text-sm sm:text-base shadow-lg transition-transform hover:scale-105"
            >
              {isJa ? `🗺️ ${shortName}で天下統一へ` : `🗺️ Start Adventure with ${shortName}!`}
            </button>
          )}
          <button
            onClick={startRecruit}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3.5 rounded-full font-black text-sm sm:text-base shadow-lg transition-transform hover:scale-105"
          >
            {isJa ? `⚔️ ${shortName}でフリー合戦` : `⚔️ Quick Battle with ${shortName}!`}
          </button>
          <button
            onClick={() => handleSaveProfile(false)}
            className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-3 rounded-full font-bold text-xs flex items-center gap-1.5"
          >
            <Save size={14} /> {isJa ? 'セーブ' : 'Save'}
          </button>
        </div>
        {profileHashcode && (
          <div className="text-[11px] text-slate-400">
            {isJa ? `セーブコード：#${profileHashcode}` : `Save Code: #${profileHashcode}`}
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizResultPhase;
