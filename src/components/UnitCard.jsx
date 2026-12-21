import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Skull, Crown, Flame, Target, TrendingUp
} from 'lucide-react';
import { getRoleColor } from '../utils/gameUtils';
import { getHeroName } from '../modules/translations';
import { getSkillTargetMode, calculateDamage, estimateSkillPreview } from '../utils/battleUtils';
import { ROLE_EXPLAINER } from '../data/kidFriendly.js';
import { SamuraiSprite } from './SamuraiArt.jsx';

const UnitCard = ({ unit, onClick, currentActorId, selectedAction, processing, units, activeUnit = null, language }) => {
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

  // Damage / Skill / Heal / Kill preview when selecting ANY target!
  let previewBadge = null;
  let wouldKill = false;
  if (isTargetable && activeUnit && activeUnit.isPlayer) {
    if (selectedAction === 'attack') {
      const preview = calculateDamage(activeUnit, unit, units, { deterministic: true });
      wouldKill = (unit.currentHp - preview.damage) <= 0;
      previewBadge = wouldKill ? `KILL (~${preview.damage})` : `HIT (~${preview.damage})`;
    } else if (selectedAction === 'skill') {
      const sp = estimateSkillPreview(activeUnit, unit, units);
      if (sp) {
        wouldKill = sp.wouldKill;
        previewBadge = sp.label;
      }
    }
  }

  // Weather Boost summary
  let factorImpact = 0;
  if (unit.factorMods) {
    factorImpact = (unit.factorMods.atk || 0) + (unit.factorMods.def || 0) + (unit.factorMods.spd || 0) + ((unit.factorMods.hp || 0) / 10);
  }

  const displayName = unit.mbti
    ? (unit.name.startsWith('Elite ') ? `Elite ${getHeroName(unit.mbti, language)}` : unit.name.startsWith('👹 ') ? `👹 ${getHeroName(unit.mbti, language)}` : getHeroName(unit.mbti, language))
    : unit.name;

  const roleShort = {
    Warlord: '⚔️ War',
    Duelist: '⚡ Duel',
    Guardian: '🛡️ Guard',
    Tactician: '✨ Magic'
  }[unit.role] || unit.role;

  return (
    <motion.div
      onClick={isLocked ? undefined : onClick}
      animate={
        unit.anim === 'slash'
          ? { x: [0, -10, 10, -5, 0], scale: [1, 0.92, 1] }
          : unit.anim === 'shake'
            ? { y: unit.isPlayer ? [0, -16, 0] : [0, 16, 0] }
            : unit.anim === 'heal'
              ? { scale: [1, 1.1, 1] }
              : { x: 0, y: 0, scale: isActor ? 1.05 : 1 }
      }
      transition={{ duration: 0.28 }}
      className={`
        relative w-1/5 min-w-[110px] max-w-[210px] h-36 sm:h-40 border-2 rounded-xl flex flex-col items-center justify-between p-2 transition-colors select-none
        ${unit.isPlayer ? 'bg-gradient-to-b from-slate-800/95 to-slate-950/95 border-blue-700/80' : 'bg-gradient-to-b from-slate-800/95 to-red-950/55 border-red-800/80'}
        ${isActor ? 'ring-2 ring-amber-400 border-amber-300 z-10 shadow-[0_0_24px_rgba(251,191,36,0.55)]' : 'shadow-lg'}
        ${isTargetable ? (skillMode === 'ally' ? 'cursor-pointer ring-2 ring-emerald-400 border-emerald-300 bg-emerald-950/45 shadow-[0_0_18px_rgba(52,211,153,0.65)]' : 'cursor-pointer ring-2 ring-red-400 border-red-300 bg-red-950/45 shadow-[0_0_18px_rgba(248,113,113,0.65)]') : ''}
        ${isLocked ? 'opacity-35 cursor-not-allowed grayscale' : ''}
        ${isDead ? 'opacity-25 grayscale' : ''}
        ${unit.status === 'stun' ? 'ring-2 ring-yellow-300' : ''}
        ${unit.isSentinel ? 'ring-2 ring-orange-400' : ''}
      `}
    >
      {/* Crisp Hit Flash / Heal Glow Overlay */}
      {unit.anim === 'slash' && (
        <div className="absolute inset-0 rounded-xl bg-red-400/35 pointer-events-none z-30 animate-ping" style={{ animationDuration: '0.28s' }} />
      )}
      {unit.anim === 'heal' && (
        <div className="absolute inset-0 rounded-xl bg-emerald-400/30 pointer-events-none z-30" />
      )}

      {/* High-Contrast Floating Damage / Heal / Chance Step Popup (auto-fades cleanly & never sticks on KO!) */}
      <AnimatePresence>
        {unit.floatingText && (
          <motion.div
            key={unit.floatingText.id}
            initial={{ y: 8, opacity: 0, scale: 0.6 }}
            animate={{ y: -14, opacity: [0, 1, 1, 0], scale: [0.7, 1.15, 1.1, 0.95] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.72, times: [0, 0.15, 0.75, 1] }}
            className={`absolute top-0 left-1/2 -translate-x-1/2 z-40 font-black text-base sm:text-lg px-2.5 py-0.5 rounded-full bg-slate-950/95 border border-white/35 whitespace-nowrap shadow-[0_4px_14px_rgba(0,0,0,0.95)] pointer-events-none ${unit.floatingText.color}`}
          >
            {unit.floatingText.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clear Targeting Reticle Banner (works for Attack AND ALL Skills!) */}
      {isTargetable && (
        <div className={`absolute -top-3.5 left-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap shadow-lg flex items-center gap-1 border ${wouldKill ? 'bg-red-600 border-yellow-300 text-white animate-bounce' : skillMode === 'ally' ? 'bg-emerald-600 border-emerald-200 text-white animate-pulse' : 'bg-red-700 border-red-200 text-white animate-pulse'}`}>
          {wouldKill ? <><Skull size={11} /> {previewBadge}</> : skillMode === 'ally' ? (previewBadge || '💚 HEAL') : previewBadge ? <>🎯 {previewBadge}</> : <>🎯 TARGET</>}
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

      {/* Top Row: Clear Role Badge, Level, Weather Boost */}
      <div className="flex w-full justify-between items-center text-[9px] z-10">
        <span
          className={`px-1.5 py-0.5 rounded font-bold border border-current ${getRoleColor(unit.role, false)} bg-black/50`}
          title={ROLE_EXPLAINER[unit.role]?.tip}
        >
          {roleShort}
        </span>
        <div className="flex items-center gap-1">
          <span className="font-mono bg-amber-950 text-amber-300 px-1 rounded border border-amber-500/40">Lv.{unit.level || 1}</span>
          {factorImpact > 5 && <span className="text-emerald-300 font-black bg-emerald-950/90 px-1 rounded border border-emerald-500/50" title="Powered up by today's Battlefield Elements!">🔥</span>}
          {factorImpact < -5 && <span className="text-sky-300 font-black bg-slate-900 px-1 rounded border border-sky-500/40" title="Slightly weakened by today's Battlefield Elements">❄️</span>}
          {unit.hasHyped && <Flame size={12} className="text-amber-400 animate-pulse" title="Bonus Turn!" />}
        </div>
      </div>

      {/* Center: UNIQUE SD Samurai Tactical Sprite! */}
      <div className="relative flex flex-col items-center justify-center my-0.5">
        <SamuraiSprite
          role={unit.role}
          heroKey={unit.mbti}
          isPlayer={unit.isPlayer}
          size={52}
          flip={!unit.isPlayer}
          isDead={isDead}
        />
        {/* Status Chips */}
        <div className="flex items-center gap-1 -mt-1">
          {unit.isGuarding && !isDead && <span className="text-[8px] bg-blue-900/95 text-blue-100 px-1.5 rounded border border-blue-400/60 font-bold" title="Blocking! Takes 50% less damage.">🛡️ BLOCK</span>}
          {protectedByGuard && !isDead && <span className="text-[8px] bg-blue-950/95 text-blue-300 px-1 rounded border border-blue-500/30" title="Adjacent Guardian reduces basic attacks by 40%!">Protected</span>}
          {unit.status === 'stun' && !isDead && <span className="text-[8px] bg-yellow-400 text-black px-1.5 rounded font-black">⚡ STUN</span>}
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
            <span className="text-slate-200 font-bold">{unit.currentHp}/{unit.maxHp}</span>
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
