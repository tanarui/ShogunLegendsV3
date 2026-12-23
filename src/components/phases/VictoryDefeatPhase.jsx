import React, { useEffect } from 'react';
import { Trophy, Skull, RefreshCw, Repeat, Sword, Crown, Map, Home } from 'lucide-react';
import { t, getHeroName } from '../../modules/translations';
import { getProvinceName } from '../../data/mapData.js';
import { getExpForNextLevel } from '../../modules/economy.js';
import { triggerSound } from '../../utils/battleUtils.js';
import { SamuraiSprite } from '../SamuraiArt.jsx';

const VictoryDefeatPhase = ({
  phase,
  battleStats,
  units,
  heroStats = {},
  isChallengeMode,
  isHellMode,
  isPvPMode,
  isCampaignMode,
  lastBattleReward,
  language,
  setPhase,
  handleRematch,
  handlePvPRematch,
  initBattle,
  startChallengeMode,
  startHellMode,
  handleCampaignTurn
}) => {
  useEffect(() => {
    if (phase === 'victory') triggerSound('victory');
    else if (phase === 'defeat') triggerSound('defeat');
  }, [phase]);

  if (phase !== 'victory' && phase !== 'defeat') return null;

  const isJa = language === 'ja';
  const levelUpSet = new Set((lastBattleReward?.levelUps || []).map(l => l.mbti));
  const rewardProvinceName = lastBattleReward?.nodeId
    ? getProvinceName(lastBattleReward.nodeId, language)
    : lastBattleReward?.nodeName;

  return (
    <div className="flex-1 flex flex-col items-center p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-black/90 text-center animate-in zoom-in duration-300 overflow-y-auto">
      <div className="w-full max-w-lg flex flex-col items-center my-auto">
      {phase === 'victory' ? <Trophy size={56} className="text-yellow-400 mb-2 animate-bounce" /> : <Skull size={56} className="text-gray-500 mb-2" />}
      <h2 className="text-4xl sm:text-5xl font-black mb-3 text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400">
        {phase === 'victory' ? (isJa ? '大勝利！' : 'VICTORY!') : (isJa ? '敗北…' : 'DEFEAT')}
      </h2>

      {/* Campaign Conquest Reward Summary */}
      {isCampaignMode && lastBattleReward && (() => {
        const clanNamesJa = { ai_takeda: '武田家', ai_uesugi: '上杉家', ai_hojo: '北条家', ai_oda: '織田家', ai_tokugawa: '徳川家' };
        const clanNamesEn = { ai_takeda: 'Takeda Clan', ai_uesugi: 'Uesugi Clan', ai_hojo: 'Hojo Clan', ai_oda: 'Oda Clan', ai_tokugawa: 'Tokugawa Clan' };
        const attackerName = lastBattleReward.attackerClan
          ? (isJa ? (clanNamesJa[lastBattleReward.attackerClan] || '敵軍') : (clanNamesEn[lastBattleReward.attackerClan] || 'Rivals'))
          : '';
        return (
        <div className={`w-full max-w-lg mb-4 p-4 rounded-2xl border ${lastBattleReward.isVictory ? 'bg-emerald-950/70 border-emerald-400/50' : 'bg-red-950/55 border-red-500/40'}`}>
          <div className={`font-black text-base mb-1 ${lastBattleReward.isVictory ? 'text-emerald-300' : 'text-red-300'}`}>
            {lastBattleReward.isDefense
              ? (lastBattleReward.isVictory
                  ? (isJa ? `🛡️ ${attackerName}の侵攻から${rewardProvinceName}を守り抜いた！` : `🛡️ Defended ${rewardProvinceName} from ${attackerName}!`)
                  : lastBattleReward.lostCastle
                    ? (isJa ? `🚨 ${rewardProvinceName}は${attackerName}に奪われた…` : `🚨 ${attackerName} captured ${rewardProvinceName}!`)
                    : (isJa ? `⚠️ ${rewardProvinceName}の本拠は持ちこたえたが、大きな損害を受けた…` : `⚠️ Capital ${rewardProvinceName} barely held against ${attackerName}...`))
              : (lastBattleReward.isVictory
                  ? (isJa ? `🚩 ${rewardProvinceName}を制圧！` : `🚩 You United ${rewardProvinceName}!`)
                  : (isJa ? `${rewardProvinceName}の戦いで撤退…` : `Tough fight at ${rewardProvinceName}!`))}
          </div>
          {lastBattleReward.isVictory ? (
            <div className="flex flex-wrap justify-center gap-2.5 text-xs font-mono text-white mt-2">
              <span className="bg-black/45 px-2.5 py-1 rounded-lg text-yellow-300 font-bold">+{lastBattleReward.gold} 🪙 {isJa ? '小判' : 'Gold'}</span>
              {lastBattleReward.koku > 0 && (
                <span className="bg-black/45 px-2.5 py-1 rounded-lg text-blue-300 font-bold">+{lastBattleReward.koku} 🍚 {isJa ? '兵糧' : 'Rice'}</span>
              )}
              <span className="bg-black/45 px-2.5 py-1 rounded-lg text-green-300 font-bold">+{lastBattleReward.teaLeaves} 🍵 {isJa ? '茶葉' : 'Tea'}</span>
              <span className="bg-black/45 px-2.5 py-1 rounded-lg text-purple-300 font-bold">+{lastBattleReward.expGained} ⭐ {isJa ? '経験値' : 'EXP'}</span>
            </div>
          ) : (
            <div className="text-xs text-slate-200 mt-1">
              {isJa ? (
                <>敗北しても武将たちは <span className="text-purple-300 font-bold">+{lastBattleReward.expGained} ⭐ 経験値</span> を獲得。レベル上げや城砦・城代の強化、茶の使者による停戦協定も活用しよう。</>
              ) : (
                <>Your heroes still gained <span className="text-purple-300 font-bold">+{lastBattleReward.expGained} ⭐ EXP</span>! Upgrade your Fortress &amp; Guard Captain, level up, or send a Tea Envoy for a truce!</>
              )}
            </div>
          )}
          {lastBattleReward.levelUps && lastBattleReward.levelUps.length > 0 && (
            <div className="mt-2.5 pt-2 border-t border-white/15 text-xs text-amber-300 font-black animate-pulse">
              🎉 {isJa ? 'レベルアップ！' : 'LEVEL UP!'}{' '}
              {lastBattleReward.levelUps.map(l => `${getHeroName(l.mbti, language)} → Lv.${l.newLevel}！`).join(' · ')}
            </div>
          )}
        </div>
        );
      })()}

      {/* Hero EXP Progress Bars & Damage Report */}
      <div className="bg-slate-900/95 p-5 rounded-2xl w-full max-w-lg mb-5 border border-slate-700 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-amber-300 uppercase text-xs font-black tracking-widest">
            {isJa ? '戦果報告・獲得経験値' : 'Hero Report & EXP'}
          </h3>
          <div className="flex gap-4 text-xs text-slate-300">
            <span>{isJa ? '経過ラウンド：' : 'Rounds: '}<b className="text-white">{Math.max(1, battleStats.turns + 1)}</b></span>
            <span>{isJa ? '最大与ダメ：' : 'MVP Damage: '}<b className="text-red-400">{Math.max(...units.filter(u => u.isPlayer).map(u => u.totalDmgDealt || 0), 0)}</b></span>
          </div>
        </div>

        <div className="space-y-2 text-left">
          {units.filter(u => u.isPlayer).map(u => {
            const st = heroStats[u.mbti] || { level: u.level || 1, exp: 0 };
            const nextNeed = getExpForNextLevel(st.level);
            const pct = Math.min(100, Math.round(((st.exp || 0) / Math.max(1, nextNeed)) * 100));
            const didLevelUp = levelUpSet.has(u.mbti);

            return (
              <div key={u.id} className={`flex items-center gap-3 p-2 rounded-xl border ${didLevelUp ? 'bg-amber-950/45 border-amber-400/70' : 'bg-slate-800/70 border-slate-700/80'}`}>
                <SamuraiSprite role={u.role} heroKey={u.mbti} isPlayer={true} size={36} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-white truncate flex items-center gap-1.5">
                      {u.mbti ? getHeroName(u.mbti, language) : u.name}
                      <span className="text-[10px] font-mono bg-amber-900/70 text-amber-300 px-1.5 py-0.5 rounded">Lv.{st.level}</span>
                      {u.isDead && <span className="text-[9px] bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded-full">{isJa ? '💤 離脱' : '💤 KO'}</span>}
                      {didLevelUp && <span className="text-[10px] bg-amber-400 text-black font-black px-1.5 py-0.5 rounded-full animate-bounce">{isJa ? '⬆️ 昇格!' : '⬆️ UP!'}</span>}
                    </span>
                    <span className="text-red-300 font-mono font-bold shrink-0">{u.totalDmgDealt || 0} {isJa ? '与ダメ' : 'DMG'}</span>
                  </div>
                  {isCampaignMode && (
                    <div className="mt-1 flex items-center gap-2">
                      <div className="flex-1 min-w-[90px] h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-700">
                        <div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-amber-400" style={{ width: `${Math.max(pct, (st.exp || 0) > 0 ? 4 : 0)}%` }} />
                      </div>
                      <span className="text-[10px] font-mono text-purple-300 shrink-0">{st.exp || 0}/{nextNeed} {isJa ? '経験値' : 'EXP'}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 justify-center w-full max-w-lg px-4">
        {isPvPMode ? (
          <>
            <button onClick={handlePvPRematch} className="bg-blue-600 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base sm:px-8">
              <Repeat size={18} /> {t('rematch', language)}
            </button>
            <button onClick={() => setPhase('pvp_entry')} className="bg-purple-600 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base sm:px-8">
              <RefreshCw size={18} /> {isJa ? '対抗戦メニューへ' : 'Back to PvP Entry'}
            </button>
            <button onClick={() => setPhase('intro')} className="bg-slate-700 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base sm:px-8">
              <RefreshCw size={18} /> {t('backToTitle', language)}
            </button>
          </>
        ) : isCampaignMode ? (
          <>
            {lastBattleReward?.isGrandVictory ? (
              <button
                onClick={() => setPhase('shogun_victory')}
                className="bg-gradient-to-r from-yellow-500 to-amber-600 text-black px-8 py-4 rounded-full font-black hover:scale-105 transition-transform flex items-center gap-2 text-lg shadow-lg shadow-yellow-600/50 animate-pulse"
              >
                <Crown size={22} /> {isJa ? '天下統一の戴冠へ！' : 'Claim the Shogunate!'}
              </button>
            ) : (
              <>
                <button
                  onClick={() => handleCampaignTurn('conquest_map')}
                  className="bg-amber-500 hover:bg-amber-400 text-black px-7 py-3 rounded-full font-black hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base shadow-lg shadow-amber-900/50"
                >
                  <Map size={18} /> {isJa ? '全国マップへ戻る' : 'Return to Map'}
                </button>
                <button
                  onClick={() => handleCampaignTurn('economy')}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base"
                >
                  <Home size={18} /> {isJa ? '城下町へ' : 'Visit Castle'}
                </button>
                <div className="w-full flex justify-center pt-1">
                  <button
                    onClick={() => setPhase('intro')}
                    className="text-slate-400 hover:text-white text-xs font-bold flex items-center gap-1 underline"
                  >
                    <RefreshCw size={12} /> {t('backToTitle', language)}
                  </button>
                </div>
              </>
            )}
          </>
        ) : (
          <>
            <button onClick={() => setPhase('intro')} className="bg-slate-700 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base sm:px-8">
              <RefreshCw size={18} /> {t('backToTitle', language)}
            </button>
            <button onClick={handleRematch} className="bg-blue-600 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base sm:px-8">
              <Repeat size={18} /> {t('rematch', language)}
            </button>
            <button onClick={initBattle} className="bg-green-600 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base sm:px-8">
              <Sword size={18} /> {t('newSkirmish', language)}
            </button>
            {phase === 'victory' && !isChallengeMode && !isHellMode && (
              <button onClick={startChallengeMode} className="bg-red-600 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform shadow-lg shadow-red-900/50 flex items-center gap-2 text-sm sm:text-base sm:px-8">
                <Crown size={18} className="text-yellow-400" /> {t('challengeModeButton', language)}
              </button>
            )}
            {phase === 'victory' && isChallengeMode && !isHellMode && (
              <button onClick={startHellMode} className="bg-gradient-to-r from-red-900 to-orange-900 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform shadow-lg shadow-red-900/50 flex items-center gap-2 text-sm sm:text-base sm:px-8">
                🔥 {t('hellModeButton', language)}
              </button>
            )}
          </>
        )}
      </div>
      </div>
    </div>
  );
};

export default VictoryDefeatPhase;
