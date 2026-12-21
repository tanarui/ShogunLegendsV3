import React, { useState } from 'react';
import { ArrowLeft, Bot, Sparkles, Swords } from 'lucide-react';
import { hasProfile, loadProfile, encodeTeamHashcode, loadTeamByHashcode } from '../../modules/profile.js';
import { generateFactorReturns, applyFactorReturns } from '../../modules/factorReturns.js';
import { getWaBonus, getFactorScoresFromMBTI } from '../../utils/gameUtils.js';
import { createUnit } from '../../utils/unitUtils.js';
import { t } from '../../modules/translations.js';
import { triggerSound } from '../../utils/battleUtils.js';
import { SamuraiSprite } from '../SamuraiArt.jsx';

const SAMPLE_MATCHES = [
  {
    id: 'oda_vs_takeda',
    title: '⚔️ Oda vs Takeda Showdown!',
    jaTitle: '⚔️ 織田軍 vs 武田軍・夢の決戦！',
    desc: 'Nobunaga & Hideyoshi clash against Shingen & Yukimura!',
    jaDesc: '信長＆秀吉の天下軍と、信玄＆幸村の赤備え軍団が激突！',
    teamA: ['ENTJ', 'ENFP', 'ISTJ', 'ESFJ', 'ISFJ_2'],
    teamB: ['ESTP', 'ENFJ', 'ISFP_2', 'ESTP_2', 'ISTP_2'],
    leaderA: 'ENTJ',
    leaderB: 'ESTP'
  },
  {
    id: 'ninjas_vs_shields',
    title: '🥷 Speed Ninjas vs Iron Shields!',
    jaTitle: '🥷 疾風くノ一軍団 vs 鉄壁の守護陣！',
    desc: 'Lightning-fast duelists vs an unbreakable Guardian wall!',
    jaDesc: '神速の忍者＆剣豪チームは、家康と忠勝の鉄壁を崩せるか！？',
    teamA: ['ISTP', 'ISFP', 'ISFP_2', 'ESFP', 'ESFP_2'],
    teamB: ['INTJ', 'ESTJ_2', 'ENFJ_2', 'ISTP_2', 'ESFJ_2'],
    leaderA: 'ISTP',
    leaderB: 'INTJ'
  },
  {
    id: 'tea_vs_warlords',
    title: '🍵 Cozy Tea Masters vs Fierce Warlords!',
    jaTitle: '🍵 雅な茶会チーム vs 戦国猛将オールスター！',
    desc: 'Can healing magic & teamwork outlast Japan’s toughest fighters?',
    jaDesc: 'ねね＆利休の癒やしパワーは、政宗ら猛将軍団に耐えきれるか！？',
    teamA: ['ESFJ', 'INFP', 'ISFJ_2', 'INFP_2', 'ISFJ'],
    teamB: ['ENTP', 'ENTJ_2', 'ENFP_2', 'ESTP_2', 'ENTJ'],
    leaderA: 'ESFJ',
    leaderB: 'ENTP'
  }
];

const PvPEntryPhase = ({
  phase,
  language,
  pvpHashcode,
  setPvpHashcode,
  pvpPlayerHashcode,
  setPvpPlayerHashcode,
  setIsPvPMode,
  setFactorReturns,
  setUnits,
  setShowOmyoReveal,
  handleLoadProfile,
  setPhase
}) => {
  const [errorMsg, setErrorMsg] = useState('');

  if (phase !== 'pvp_entry') return null;

  const isJa = language === 'ja';
  const profile = hasProfile() ? loadProfile() : null;
  const hasTeam = profile?.placedUnits && profile.placedUnits.length >= 5;

  const launchMatchFromKeys = (teamAKeys, leaderA, teamBKeys, leaderB) => {
    triggerSound('click');
    setErrorMsg('');
    const returns = generateFactorReturns();
    setFactorReturns(returns);
    setIsPvPMode(true);

    const playerUnits = teamAKeys.map((k, i) => {
      const wa = getWaBonus(leaderA, k);
      const fs = getFactorScoresFromMBTI(k);
      const fm = applyFactorReturns({ mbti: k }, returns, fs);
      const u = createUnit(k, true, `pvp_a_${i}`, wa.stats, k === leaderA, fm);
      if (u.role === 'Guardian') u.isGuarding = true;
      return u;
    });

    const enemyUnits = teamBKeys.map((k, i) => {
      const wa = getWaBonus(leaderB, k);
      const fs = getFactorScoresFromMBTI(k);
      const fm = applyFactorReturns({ mbti: k }, returns, fs);
      const u = createUnit(k, false, `enemy_${i}`, wa.stats, k === leaderB, fm);
      if (u.role === 'Guardian') u.isGuarding = true;
      return u;
    });

    setUnits([...playerUnits, ...enemyUnits]);
    setPhase('omyo_reveal');
    setShowOmyoReveal(true);
  };

  const handleStartCodeMatch = () => {
    setErrorMsg('');
    const normalizedEnemyHashcode = (pvpHashcode || '').trim();
    if (!normalizedEnemyHashcode || normalizedEnemyHashcode.length !== 9) {
      setErrorMsg(isJa
        ? '9文字の部隊コードを入力してください。上の名勝負ならワンクリックで観戦できます。'
        : 'Please enter a 9-letter Friend Team Code — or tap a Watch Dream Match button above!');
      return;
    }

    const enemyTeamData = loadTeamByHashcode(normalizedEnemyHashcode);
    if (!enemyTeamData || !enemyTeamData.placedUnits || enemyTeamData.placedUnits.length < 5) {
      setErrorMsg(isJa
        ? `部隊コード「${normalizedEnemyHashcode}」を読み込めませんでした。9文字を再度ご確認ください。`
        : `Could not read team code "${normalizedEnemyHashcode}". Double-check all 9 letters!`);
      return;
    }

    const normalizedPlayerHashcode = (pvpPlayerHashcode || '').trim();
    let playerTeamData = null;
    if (normalizedPlayerHashcode) {
      if (normalizedPlayerHashcode.length !== 9) {
        setErrorMsg(isJa
          ? '自軍の部隊コードは9文字で入力してください（空欄でセーブ済み部隊を使用）。'
          : 'Your Team Code must be 9 letters (or leave it empty to use your Saved Adventure team).');
        return;
      }
      playerTeamData = loadTeamByHashcode(normalizedPlayerHashcode);
      if (!playerTeamData || !playerTeamData.placedUnits || playerTeamData.placedUnits.length < 5) {
        setErrorMsg(isJa
          ? `自軍の部隊コード「${normalizedPlayerHashcode}」を読み込めませんでした。`
          : `Could not read your team code "${normalizedPlayerHashcode}".`);
        return;
      }
    } else {
      playerTeamData = loadProfile();
      if (!playerTeamData || !playerTeamData.placedUnits || playerTeamData.placedUnits.length < 5) {
        setErrorMsg(isJa
          ? '保存された自軍部隊がありません。先に部隊を編成してセーブするか、上の名勝負を観戦してください。'
          : 'No saved team found! Play a quick battle or click a Dream Match above!');
        return;
      }
      if (handleLoadProfile) handleLoadProfile();
    }

    setPvpHashcode(normalizedEnemyHashcode);
    setPvpPlayerHashcode(normalizedPlayerHashcode);
    const pKeys = [...playerTeamData.placedUnits].sort((a, b) => a.coreX - b.coreX).map(u => u.mbti);
    const eKeys = [...enemyTeamData.placedUnits].sort((a, b) => a.coreX - b.coreX).map(u => u.mbti);
    launchMatchFromKeys(pKeys, playerTeamData.mbti, eKeys, enemyTeamData.mbti);
  };

  return (
    <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col items-center max-w-3xl mx-auto w-full">
      <div className="w-full space-y-4 sm:space-y-5 my-auto">
        {/* Back Button */}
        <button
          onClick={() => { triggerSound('click'); setPhase('intro'); }}
          className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors text-xs font-bold bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-700"
        >
          <ArrowLeft size={16} />
          <span>{t('backToTitle', language)}</span>
        </button>

        {/* Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 mb-2">
            <Bot size={32} className="text-pink-400" />
            <h1 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-pink-400 to-purple-400">
              {isJa ? '部隊対抗戦' : 'Watch Team vs Team!'}
            </h1>
          </div>
          <p className="text-slate-300 text-sm">
            {isJa
              ? '5名 vs 5名の自動合戦を観戦できます。下の名勝負を選ぶか、部隊コードを入力して対戦してください。'
              : "Sit back and cheer as two 5-hero Samurai squads battle automatically! Pick a Dream Match below or enter a friend's Team Code."}
          </p>
        </div>

        {/* 1-CLICK DREAM MATCHES */}
        <div className="bg-slate-900/95 border-2 border-amber-500/40 rounded-2xl p-4 space-y-3">
          <div className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Sparkles size={14} /> {isJa ? '今すぐ観戦できる名勝負' : 'Instant Dream Matches (1 Click!)'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {SAMPLE_MATCHES.map(m => (
              <button
                key={m.id}
                onClick={() => launchMatchFromKeys(m.teamA, m.leaderA, m.teamB, m.leaderB)}
                className="p-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-600 hover:border-amber-400 text-left flex flex-col justify-between gap-2.5 transition-all hover:scale-[1.02]"
              >
                <div className="flex items-center justify-center gap-2 py-1">
                  <SamuraiSprite heroKey={m.leaderA} isPlayer={true} size={42} />
                  <span className="text-xs font-black text-amber-300">VS</span>
                  <SamuraiSprite heroKey={m.leaderB} isPlayer={false} size={42} flip={true} />
                </div>
                <div>
                  <div className="font-black text-sm text-white leading-tight">{isJa ? m.jaTitle : m.title}</div>
                  <div className="text-[11px] text-slate-300 mt-1 leading-snug">{isJa ? m.jaDesc : m.desc}</div>
                </div>
                <div className="text-xs font-black text-amber-300 flex items-center gap-1">
                  <Swords size={13} /> {isJa ? '観戦する →' : 'Watch Now →'}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Optional Friend Team Code Battle */}
        <div className="bg-slate-900/90 border border-slate-700 p-5 rounded-2xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-black text-purple-300">
                {isJa ? '🤝 部隊コード対戦' : "🤝 Battle a Friend's Team Code"}
              </div>
              <div className="text-[11px] text-slate-400">
                {isJa ? '軍議画面の「対戦用部隊コードを表示」から9文字のコードを共有できます。' : 'Find your 9-letter code inside War Council → "Share Team Code for PvP".'}
              </div>
            </div>
            {hasTeam && (() => {
              const teamHashcode = encodeTeamHashcode({
                placedUnits: profile.placedUnits,
                mbti: profile.mbti,
                factorScores: profile.factorScores
              });
              return teamHashcode ? (
                <span className="text-xs bg-slate-950 px-2.5 py-1 rounded-lg border border-amber-500/40 text-amber-300 font-mono font-bold select-all">
                  {isJa ? '自軍コード：' : 'Your Code: '}{teamHashcode}
                </span>
              ) : null;
            })()}
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-red-950/80 border border-red-400 text-red-200 text-xs font-bold">
              ⚠️ {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="text-[11px] text-slate-300 mb-1">
                {isJa ? '自軍コード' : 'Team 1 Code'} <span className="text-slate-500">{isJa ? '（空欄＝セーブ済み部隊）' : '(optional — uses your saved team)'}</span>
              </div>
              <input
                type="text"
                value={pvpPlayerHashcode || ''}
                onChange={(e) => setPvpPlayerHashcode(e.target.value)}
                placeholder={isJa ? '空欄で自軍部隊を使用' : 'Leave blank for your team'}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-sm font-mono text-center focus:border-purple-400 focus:outline-none"
                maxLength={9}
              />
            </div>
            <div>
              <div className="text-[11px] text-slate-300 mb-1">
                {isJa ? '対戦相手の部隊コード（9文字）' : "Friend's Team Code (9 letters)"}
              </div>
              <input
                type="text"
                value={pvpHashcode || ''}
                onChange={(e) => setPvpHashcode(e.target.value)}
                placeholder={isJa ? '例：ENTJ01234' : 'e.g. ENTJ01234'}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-sm font-mono text-center focus:border-purple-400 focus:outline-none"
                maxLength={9}
              />
            </div>
          </div>

          <button
            onClick={handleStartCodeMatch}
            className="w-full bg-purple-600 hover:bg-purple-500 px-4 py-2.5 rounded-xl text-sm font-black transition-colors"
          >
            {isJa ? '⚔️ 対抗戦を開始！' : '⚔️ Start Friend Team Showdown!'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PvPEntryPhase;
