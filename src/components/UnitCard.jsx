import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sword, Shield, Zap, Skull, Star, Crown, Flame, Target, TrendingUp, TrendingDown
} from 'lucide-react';
import { getRoleColor } from '../utils/gameUtils';
import { getHeroName } from '../modules/translations';
import { getSkillTargetMode, calculateDamage } from '../utils/battleUtils';
import { SamuraiSprite } from './SamuraiArt.jsx';

const UnitCard = ({ unit, onClick, currentActorId, selectedAction, processing, units, showAura = false, activeUnit = null, language }) => {
  if (!unit) return <div className="w-1/5"></div>;
  const isActor = unit.id === currentActorId;
  const isDead = unit.currentHp <= 0 || unit.isDead;
  const hpRatio = Math.max(0, unit.currentHp / Math.max(1, unit.maxHp));
  const mpRatio = Math.max(0, (unit.currentMp || 0) / Math.max(1, unit.maxMp || 1));

  // Sentinel Locking & Valid Target Determination
  const isEnemy = !unit.isPlayer;
  const activeSentinel = units.find(u => !u.isPlayer && u.isSentinel && u.currentHp > 0 && !u.isDead);
  const skillMode = selectedAction === 'skill' && activeUnit ? getSkillTargetMode(activeUnit.skillName) : null;

  const isValidForAction = (() => {
    if (!selectedAction || processing || isDead) return false;
    if (selectedAction === 'attack') return isEnemy;
    if (selectedAction === 'skill') {
      if (skillMode === 'ally') return !isEnemy;
      if (skillMode === 'enemy') return isEnemy;
      return false;
    }
    return false;
  })();

  const isLocked = selectedAction === 'attack' && !processing && activeSentinel && isEnemy && unit.id !== activeSentinel.id;
  const isTargetable = isValidForAction && !isLocked;

  const allies = units.filter(u => u.isPlayer === unit.isPlayer);
  const idx = allies.findIndex(u => u.id === unit.id);
  const protectedByGuard = !unit.isGuarding && !isDead && (
    (idx > 0 && allies[idx - 1].isGuarding && allies[idx - 1].role === 'Guardian' && allies[idx - 1].currentHp > 0) ||
    (idx < allies.length - 1 && allies[idx + 1].isGuarding && allies[idx + 1].role === 'Guardian' && allies[idx + 1].currentHp > 0)
  );

  // Damage & Kill preview when selecting target
  let previewDmg = null;
  let wouldKill = false;
  if (selectedAction === 'attack' && activeUnit && activeUnit.isPlayer && isEnemy && !isDead && !processing && !isLocked) {
    const preview = calculateDamage(activeUnit, unit, units, { deterministic: true });
    previewDmg = preview.damage;
    wouldKill = (unit.currentHp - preview.damage) <= 0;
  }

  // Factor Resonance summary (clean ▲/▼ instead of 7px spreadsheet lines!)
  let factorImpact = 0;
  if (unit.factorMods) {
    factorImpact = (unit.factorMods.atk || 0) + (unit.factorMods.def || 0) + (unit.factorMods.spd || 0) + ((unit.factorMods.hp || 0) / 10);
  }

  const displayName = unit.mbti
    ? (unit.name.startsWith('Elite ') ? `Elite ${getHeroName(unit.mbti, language)}` : unit.name.startsWith('👹 ') ? `👹 ${getHeroName(unit.mbti, language)}` : getHeroName(unit.mbti, language))
    : unit.name;

  return (
    <motion.div
      onClick={isLocked ? undefined : onClick}
      animate={
        unit.anim === 'slash'
          ? { x: [0, -8, 8, -4, 0], scale: [1, 0.94, 1] }
          : unit.anim === 'shake'
            ? { y: unit.isPlayer ? [0, -14, 0] : [0, 14, 0] }
            : unit.anim === 'heal'
              ? { scale: [1, 1.08, 1] }
              : { x: 0, y: 0, scale: isActor ? 1.04 : 1 }
      }
      transition={{ duration: 0.28 }}
      className={`
        relative w-1/5 min-w-[110px] max-w-[210px] h-36 sm:h-40 border-2 rounded-xl flex flex-col items-center justify-between p-2 transition-colors select-none
        ${unit.isPlayer ? 'bg-gradient-to-b from-slate-800/95 to-slate-950/95 border-blue-800/80' : 'bg-gradient-to-b from-slate-800/95 to-red-950/50 border-red-900/80'}
        ${isActor ? 'ring-2 ring-amber-400 border-amber-300 z-10 shadow-[0_0_20px_rgba(251,191,36,0.45)]' : 'shadow-lg'}
        ${isTargetable ? (skillMode === 'ally' ? 'cursor-pointer ring-2 ring-emerald-400 border-emerald-300 bg-emerald-950/40 shadow-[0_0_18px_rgba(52,211,153,0.6)]' : 'cursor-pointer ring-2 ring-red-400 border-red-300 bg-red-950/40 shadow-[0_0_18px_rgba(248,113,113,0.6)]') : ''}
        ${isLocked ? 'opacity-35 cursor-not-allowed grayscale' : ''}
        ${isDead ? 'opacity-25 grayscale' : ''}
        ${unit.status === 'stun' ? 'ring-2 ring-yellow-300' : ''}
        ${unit.isSentinel ? 'ring-2 ring-orange-400' : ''}
      `}
    >
      {/* Floating Damage / Heal / Chance Step Popup! */}
      <AnimatePresence>
        {unit.floatingText && (
          <motion.div
            key={unit.floatingText.id}
            initial={{ y: 8, opacity: 0, scale: 0.6 }}
            animate={{ y: -22, opacity: 1, scale: 1.15 }}
            exit={{ y: -36, opacity: 0 }}
            transition={{ duration: 0.55 }}
            className={`absolute -top-2 left-1/2 -translate-x-1/2 z-40 font-black text-base sm:text-lg whitespace-nowrap drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] pointer-events-none ${unit.floatingText.color}`}
          >
            {unit.floatingText.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clear Targeting Reticle Banner when player is selecting a target! */}
      {isTargetable && (
        <div className={`absolute -top-3 left-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap shadow-lg flex items-center gap-1 border ${wouldKill ? 'bg-red-600 border-yellow-300 text-white animate-bounce' : skillMode === 'ally' ? 'bg-emerald-600 border-emerald-200 text-white animate-pulse' : 'bg-red-700 border-red-300 text-white animate-pulse'}`}>
          {wouldKill ? <><Skull size={11} /> KILL (~{previewDmg})</> : skillMode === 'ally' ? '💚 HEAL' : previewDmg !== null ? <>🎯 HIT (~{previewDmg})</> : <>🎯 TARGET</>}
        </div>
      )}

      {/* Crown / Demon Lord / Sentinel Badges */}
      {unit.isSentinel && (
        <div className="absolute -top-2.5 left-2 z-20 text-orange-400 bg-slate-950 rounded-full px-1.5 py-0.5 text-[9px] font-black border border-orange-500 flex items-center gap-0.5">
          <Target size={10} /> TAUNT
        </div>
      )}
      {unit.isDemonLord ? (
        <div className="absolute -top-2.5 right-1 z-20 text-red-500"><Skull size={16} fill="currentColor" /></div>
      ) : unit.isLeader && (
        <div className="absolute -top-2.5 right-1 z-20 text-amber-400"><Crown size={15} fill="currentColor" /></div>
      )}

      {/* Top Row: Role Badge, Level, Omyo Trend */}
      <div className="flex w-full justify-between items-center text-[9px] z-10">
        <span className={`px-1.5 py-0.5 rounded font-bold border border-current ${getRoleColor(unit.role, false)} bg-black/40`}>
          {unit.role.slice(0, 4).toUpperCase()}
        </span>
        <div className="flex items-center gap-1">
          {unit.level > 1 && <span className="font-mono bg-amber-950 text-amber-300 px-1 rounded border border-amber-500/40">Lv.{unit.level}</span>}
          {factorImpact > 6 && <span className="text-emerald-400 font-bold" title="Boosted by Field Omyo">▲</span>}
          {factorImpact < -6 && <span className="text-red-400 font-bold" title="Weakened by Field Omyo">▼</span>}
          {unit.hasHyped && <Flame size={12} className="text-amber-400 animate-pulse" />}
        </div>
      </div>

      {/* Center: SD Samurai Tactical Sprite! */}
      <div className="relative flex flex-col items-center justify-center my-0.5">
        <SamuraiSprite
          role={unit.role}
          isPlayer={unit.isPlayer}
          size={50}
          flip={!unit.isPlayer}
          isDead={isDead}
        />
        {/* Status Chips */}
        <div className="flex items-center gap-1 -mt-1">
          {unit.isGuarding && !isDead && <span className="text-[8px] bg-blue-900/90 text-blue-200 px-1 rounded border border-blue-400/50 font-bold">🛡️ GUARD</span>}
          {protectedByGuard && !isDead && <span className="text-[8px] bg-blue-950/90 text-blue-300 px-1 rounded">Protected</span>}
          {unit.status === 'stun' && !isDead && <span className="text-[8px] bg-yellow-400 text-black px-1 rounded font-black">⚡ STUN</span>}
          {unit.buffs?.length > 0 && !isDead && <TrendingUp size={11} className="text-emerald-400" />}
        </div>
      </div>

      {/* Bottom: Clean Name + Bold HP & MP Bars */}
      <div className="w-full space-y-1">
        <div className="text-[11px] font-bold text-white text-center truncate leading-tight">
          {displayName}
        </div>
        <div className="space-y-0.5">
          <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-700/80 relative">
            <div
              className={`h-full transition-all duration-300 ${hpRatio < 0.3 ? 'bg-red-500' : (hpRatio < 0.6 ? 'bg-amber-400' : 'bg-emerald-500')}`}
              style={{ width: `${hpRatio * 100}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[9px] font-mono px-0.5">
            <span className="text-slate-300 font-bold">{unit.currentHp}/{unit.maxHp}</span>
            <span className="text-sky-400">{unit.currentMp} MP</span>
          </div>
          <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden">
            <div className="bg-sky-500 h-full transition-all duration-300" style={{ width: `${mpRatio * 100}%` }} />
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default UnitCard;
