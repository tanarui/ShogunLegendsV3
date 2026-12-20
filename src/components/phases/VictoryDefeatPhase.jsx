
import React from 'react';
import { Trophy, Skull, RefreshCw, Repeat, Sword, Crown, Map, Home } from 'lucide-react';
import { t } from '../../modules/translations';

const VictoryDefeatPhase = ({
  phase,
  battleStats,
  units,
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
  if (phase !== 'victory' && phase !== 'defeat') return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-black/90 text-center animate-in zoom-in duration-300 overflow-y-auto">
      {phase === 'victory' ? <Trophy size={72} className="text-yellow-400 mb-3 animate-bounce" /> : <Skull size={72} className="text-gray-500 mb-3" />}
      <h2 className="text-5xl font-black mb-3">{phase.toUpperCase()}</h2>

      {/* Campaign Conquest Reward Summary */}
      {isCampaignMode && lastBattleReward && (
        <div className={`w-full max-w-md mb-4 p-4 rounded-xl border ${lastBattleReward.isVictory ? 'bg-emerald-950/60 border-emerald-500/50' : 'bg-red-950/50 border-red-500/40'}`}>
          <div className={`font-black text-base mb-1 ${lastBattleReward.isVictory ? 'text-emerald-300' : 'text-red-300'}`}>
            {lastBattleReward.isVictory
              ? `🚩 Conquered ${lastBattleReward.nodeName}!`
              : `Failed to capture ${lastBattleReward.nodeName}`}
          </div>
          {lastBattleReward.isVictory ? (
            <div className="flex flex-wrap justify-center gap-3 text-xs font-mono text-white mt-2">
              <span className="bg-black/40 px-2 py-1 rounded text-yellow-300">+{lastBattleReward.gold} 🪙 Gold</span>
              <span className="bg-black/40 px-2 py-1 rounded text-blue-300">+{lastBattleReward.koku} 🍚 Koku</span>
              <span className="bg-black/40 px-2 py-1 rounded text-green-300">+{lastBattleReward.teaLeaves} 🍵 Tea</span>
              <span className="bg-black/40 px-2 py-1 rounded text-purple-300">+{lastBattleReward.expGained} EXP</span>
            </div>
          ) : (
            <div className="text-xs text-slate-300 mt-1">
              Your heroes still gained <span className="text-purple-300 font-bold">+{lastBattleReward.expGained} EXP</span> from combat experience. Regroup at your Castle or train your Captain!
            </div>
          )}
          {lastBattleReward.levelUps && lastBattleReward.levelUps.length > 0 && (
            <div className="mt-2 pt-2 border-t border-white/10 text-xs text-amber-300 font-bold">
              ⬆️ LEVEL UP: {lastBattleReward.levelUps.map(l => `${l.name} (Lv.${l.newLevel})`).join(' · ')}
            </div>
          )}
        </div>
      )}

      <div className="bg-slate-800 p-5 rounded-xl w-full max-w-md mb-6 border border-slate-700 relative">
        <h3 className="text-gray-400 uppercase text-xs font-bold tracking-widest mb-3">Battle Report</h3>
        <div className="grid grid-cols-2 gap-4 text-sm mb-4">
          <div>
            <div className="text-gray-400 text-xs">Turns Taken</div>
            <div className="text-2xl font-bold">{battleStats.turns}</div>
          </div>
          <div>
            <div className="text-gray-400 text-xs">MVP Damage</div>
            <div className="text-2xl font-bold text-red-400">
              {Math.max(...units.filter(u => u.isPlayer).map(u => u.totalDmgDealt || 0), 0)}
            </div>
          </div>
        </div>
        <div className="text-left">
          <div className="text-xs text-gray-400 mb-2">Unit Performance</div>
          {units.filter(u => u.isPlayer).map(u => (
            <div key={u.id} className="flex justify-between text-xs py-1 border-b border-slate-700 last:border-0">
              <span>{u.name} {u.level > 1 ? <span className="text-amber-400 font-mono">Lv.{u.level}</span> : ''}</span>
              <span className="text-red-400 font-mono">{u.totalDmgDealt || 0} DMG</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 justify-center w-full max-w-lg px-4">
        {isPvPMode ? (
          <>
            <button onClick={handlePvPRematch} className="bg-blue-600 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base sm:px-8">
              <Repeat size={18} /> {t('rematch', language)}
            </button>
            <button onClick={() => setPhase('pvp_entry')} className="bg-purple-600 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base sm:px-8">
              <RefreshCw size={18} /> Back to PvP Entry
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
                <Crown size={22} /> Claim the Shogunate!
              </button>
            ) : (
              <>
                <button
                  onClick={() => handleCampaignTurn('conquest_map')}
                  className="bg-amber-600 hover:bg-amber-500 text-white px-7 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base shadow-lg shadow-amber-900/50"
                >
                  <Map size={18} /> Return to Map
                </button>
                <button
                  onClick={() => handleCampaignTurn('economy')}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm sm:text-base"
                >
                  <Home size={18} /> Visit Castle
                </button>
                <button
                  onClick={() => setPhase('intro')}
                  className="bg-slate-700 hover:bg-slate-600 text-white px-5 py-3 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2 text-sm"
                >
                  <RefreshCw size={16} /> {t('backToTitle', language)}
                </button>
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
  );
};

export default VictoryDefeatPhase;
