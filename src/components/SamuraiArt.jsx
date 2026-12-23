import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CHARACTERS } from '../data/gameData.js';
import { getHeroName } from '../modules/translations.js';
import { getKidRoleLabel, getShortHeroName } from '../data/kidFriendly.js';

const VALID_SPRITE_KEYS = new Set([
  ...Object.keys(CHARACTERS),
  'DEFAULT',
  'SANZOKU_RAT',
  'SANZOKU_DOG',
  'SANZOKU_CAT'
]);

/**
 * Authentic JRPG Pixel-Art (Dot Art) Samurai Sprite!
 * Stronger S/A-rank legends feature grander, fancier armor, crests & sparkles;
 * lesser-known regional daimyos and B-rank retainers have grounded, simpler designs.
 */
export const SamuraiSprite = ({
  role = 'Warlord',
  heroKey = null,
  isPlayer = true,
  size = 48,
  flip = false,
  isDead = false,
  className = ''
}) => {
  const charMeta = heroKey ? CHARACTERS[heroKey] : null;
  const resolvedKey = charMeta?.spriteAlias || heroKey;
  const spriteKey = resolvedKey && VALID_SPRITE_KEYS.has(resolvedKey) ? resolvedKey : 'DEFAULT';
  const isSRank = charMeta?.rank === 'S';
  const isCustomBanditArt = resolvedKey === 'SANZOKU_RAT' || resolvedKey === 'SANZOKU_DOG' || resolvedKey === 'SANZOKU_CAT';
  const spriteSrc = `${import.meta.env.BASE_URL}sprites/${spriteKey}.png`;

  return (
    <span
      className={`relative inline-flex items-end justify-center shrink-0 select-none ${isDead ? 'grayscale opacity-35' : ''} ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Subtle ground shadow + team ring */}
      {size >= 28 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full"
          style={{
            width: Math.round(size * 0.62),
            height: Math.max(4, Math.round(size * 0.14)),
            backgroundColor: isPlayer ? 'rgba(59, 130, 246, 0.35)' : 'rgba(239, 68, 68, 0.42)',
            boxShadow: isSRank && !isDead
              ? '0 0 8px rgba(250, 204, 21, 0.45)'
              : undefined
          }}
        />
      )}

      <img
        src={spriteSrc}
        alt={charMeta?.name || role}
        width={size}
        height={size}
        draggable={false}
        className="pixel-art relative z-10 w-full h-full object-contain pointer-events-none"
        style={{
          imageRendering: 'pixelated',
          transform: flip ? 'scaleX(-1)' : undefined,
          filter: isCustomBanditArt && !isDead
            ? 'drop-shadow(0 1px 3px rgba(239, 68, 68, 0.55))'
            : isSRank && !isDead
              ? 'drop-shadow(0 0 3px rgba(250, 204, 21, 0.45))'
              : 'drop-shadow(0 1px 1px rgba(0, 0, 0, 0.45))'
        }}
      />
    </span>
  );
};

/**
 * Cozy Miniature SVG Building Sprites for the Sunny Castle Town Map
 */
export const CastleTileIcon = ({ type = 'House', size = 34 }) => {
  if (type === 'House') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <path d="M4 19 L20 7 L36 19 L33 21 L20 12 L7 21 Z" fill="#2563eb" stroke="#dbeafe" strokeWidth="1.5" />
        <rect x="9" y="19" width="22" height="16" rx="2" fill="#fffbeb" stroke="#78350f" strokeWidth="1.5" />
        <rect x="17" y="24" width="6" height="11" rx="1" fill="#92400e" />
        <rect x="11" y="23" width="4" height="4" rx="0.5" fill="#fde047" stroke="#b45309" strokeWidth="0.7" />
        <rect x="25" y="23" width="4" height="4" rx="0.5" fill="#fde047" stroke="#b45309" strokeWidth="0.7" />
      </svg>
    );
  }
  if (type === 'RicePaddy') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <rect x="3" y="6" width="34" height="28" rx="5" fill="#15803d" stroke="#86efac" strokeWidth="1.5" />
        <path d="M9 28 Q12 16 15 12 M16 28 Q19 16 22 12 M23 28 Q26 16 29 12" stroke="#facc15" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="15" cy="12" r="2.2" fill="#fef08a" />
        <circle cx="22" cy="12" r="2.2" fill="#fef08a" />
        <circle cx="29" cy="12" r="2.2" fill="#fef08a" />
      </svg>
    );
  }
  if (type === 'TeaGarden') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <rect x="3" y="6" width="34" height="28" rx="5" fill="#166534" stroke="#86efac" strokeWidth="1.5" />
        <ellipse cx="14" cy="16" rx="7" ry="4" fill="#4ade80" />
        <ellipse cx="26" cy="18" rx="7" ry="4" fill="#22c55e" />
        <ellipse cx="15" cy="26" rx="8" ry="4.5" fill="#86efac" />
        <ellipse cx="27" cy="27" rx="7" ry="4" fill="#4ade80" />
      </svg>
    );
  }
  if (type === 'SakuraGarden') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <ellipse cx="20" cy="35" rx="11" ry="3" fill="rgba(244,114,182,0.35)" />
        <rect x="18" y="23" width="4" height="13" rx="1.5" fill="#78350f" />
        <circle cx="20" cy="16" r="10.5" fill="#f472b6" />
        <circle cx="13" cy="19" r="6.5" fill="#f9a8d4" />
        <circle cx="27" cy="19" r="6.5" fill="#fbcfe8" />
        <circle cx="20" cy="12" r="5" fill="#fdf2f8" opacity="0.85" />
      </svg>
    );
  }
  // Shrine (Vermilion Torii Gate)
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <path d="M5 10 Q20 14 35 10 L34 14 Q20 17 6 14 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
      <rect x="8" y="17" width="24" height="3" fill="#dc2626" />
      <rect x="12" y="14" width="3.5" height="21" fill="#dc2626" />
      <rect x="24.5" y="14" width="3.5" height="21" fill="#dc2626" />
      <rect x="18.5" y="14" width="3" height="5" fill="#facc15" />
    </svg>
  );
};

/**
 * Cozy Illustrated Tatami Tea Room Scene with Sitting Samurai Buddies!
 */
export const TeaRoomScene = ({ hero1, hero2, banter = null, isWhisking = false, blendIcon = '🍵', language = 'en' }) => {
  const isJa = language === 'ja';
  const hero1Name = hero1 ? (hero1.mbti ? getHeroName(hero1.mbti, language) : hero1.name) : '';
  const hero2Name = hero2 ? (hero2.mbti ? getHeroName(hero2.mbti, language) : hero2.name) : '';

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border-2 border-amber-500/40 bg-gradient-to-b from-amber-950/90 via-stone-900 to-emerald-950/90 p-4 shadow-xl">
      {/* Warm Shoji Paper Window Backdrop */}
      <div className="absolute inset-x-6 top-3 h-24 rounded-xl bg-gradient-to-b from-amber-200/20 to-orange-200/10 border border-amber-300/25 pointer-events-none grid grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="border-r border-amber-200/15 last:border-r-0" />
        ))}
      </div>
      {/* Hanging Paper Lanterns */}
      <div className="absolute top-2 left-8 text-lg pointer-events-none opacity-85">🏮</div>
      <div className="absolute top-2 right-8 text-lg pointer-events-none opacity-85">🏮</div>
      <div className="absolute top-3 left-1/2 -translate-x-1/2 text-xs font-bold text-amber-200/80 bg-black/30 px-3 py-0.5 rounded-full border border-amber-400/30">
        {isJa ? '🌸 茶室' : '🌸 Cozy Tatami Tea Room'}
      </div>

      {/* Speech Bubbles when ceremony completes! */}
      {banter && (
        <div className="relative z-20 grid grid-cols-1 sm:grid-cols-2 gap-3 mt-7 mb-2">
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 6 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            className="bg-white text-slate-900 rounded-2xl rounded-bl-sm px-3.5 py-2 text-xs font-semibold shadow-lg border-2 border-amber-300"
          >
            <div className="text-[10px] font-black text-blue-700 uppercase">{hero1Name}</div>
            {isJa ? `「${banter[0]}」` : `"${banter[0]}"`}
          </motion.div>
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 6 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white text-slate-900 rounded-2xl rounded-br-sm px-3.5 py-2 text-xs font-semibold shadow-lg border-2 border-emerald-300"
          >
            <div className="text-[10px] font-black text-emerald-700 uppercase">{hero2Name}</div>
            {isJa ? `「${banter[1]}」` : `"${banter[1]}"`}
          </motion.div>
        </div>
      )}

      {/* Tatami Floor + Two Heroes Sitting Face-to-Face across Tea Table */}
      <div className={`relative z-10 flex items-end justify-around ${banter ? 'pt-1' : 'pt-10'} pb-2`}>
        {/* Guest 1 */}
        <motion.div
          animate={isWhisking ? { y: [0, -4, 0] } : { y: 0 }}
          transition={{ repeat: isWhisking ? Infinity : 0, duration: 0.6 }}
          className="flex flex-col items-center"
        >
          {hero1 ? (
            <>
              <SamuraiSprite role={hero1.role} heroKey={hero1.mbti} isPlayer={true} size={64} />
              <div className="w-14 h-3 rounded-full bg-red-800/90 border border-amber-400/60 -mt-2" />
              <span className="text-xs font-bold text-amber-100 mt-1">{getShortHeroName(hero1.mbti, hero1.name, language)}</span>
            </>
          ) : (
            <div className="w-16 h-16 rounded-full border-2 border-dashed border-amber-400/40 flex items-center justify-center text-xs text-amber-200/60">
              {isJa ? '武将①' : 'Guest 1'}
            </div>
          )}
        </motion.div>

        {/* Low Wooden Chabudai Tea Table */}
        <div className="flex flex-col items-center mb-3">
          <motion.div
            animate={isWhisking ? { rotate: [-8, 8, -8], scale: [1, 1.15, 1] } : {}}
            transition={{ repeat: isWhisking ? Infinity : 0, duration: 0.45 }}
            className="text-3xl mb-0.5 drop-shadow"
          >
            {blendIcon}
          </motion.div>
          <div className="w-24 h-4 rounded-t-lg bg-amber-800 border-t-2 border-amber-500 shadow-lg flex items-center justify-around px-2">
            <span className="text-[10px]">🍵</span>
            <span className="text-[10px]">🍡</span>
            <span className="text-[10px]">🍵</span>
          </div>
          <div className="w-20 flex justify-between">
            <div className="w-2 h-3 bg-amber-950" />
            <div className="w-2 h-3 bg-amber-950" />
          </div>
        </div>

        {/* Guest 2 */}
        <motion.div
          animate={isWhisking ? { y: [0, -4, 0] } : { y: 0 }}
          transition={{ repeat: isWhisking ? Infinity : 0, duration: 0.6, delay: 0.2 }}
          className="flex flex-col items-center"
        >
          {hero2 ? (
            <>
              <SamuraiSprite role={hero2.role} heroKey={hero2.mbti} isPlayer={true} size={64} flip={true} />
              <div className="w-14 h-3 rounded-full bg-emerald-800/90 border border-amber-400/60 -mt-2" />
              <span className="text-xs font-bold text-emerald-100 mt-1">{getShortHeroName(hero2.mbti, hero2.name, language)}</span>
            </>
          ) : (
            <div className="w-16 h-16 rounded-full border-2 border-dashed border-amber-400/40 flex items-center justify-center text-xs text-amber-200/60">
              {isJa ? '武将②' : 'Guest 2'}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

/**
 * Gundam G Generation Eternal-style Central Icon Battle Clash Stage!
 * Animates unique hero dashes, bright weapon slashes, AoE bursts, Wa Link-Up cut-ins, and Chance Step banners.
 */
export const BattleClashStage = ({ battleFx, battleLog = [], language = 'en' }) => {
  const isJa = language === 'ja';
  const isPlayerAttack = battleFx?.attacker?.isPlayer ?? true;

  return (
    <div className="battle-clash-stage relative h-24 sm:h-32 md:h-36 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950 border-y border-indigo-500/35 overflow-hidden shrink-0 flex items-center justify-center">
      {/* Subtle tactical battlefield grid & horizon glow */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(to right, rgba(148,163,184,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.25) 1px, transparent 1px)',
          backgroundSize: '36px 24px'
        }}
      />
      <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-amber-400/45 to-transparent pointer-events-none" />

      {/* Readable scrollable battle feed (fully hidden during active clash FX so animations never collide with text!) */}
      {battleLog.length > 0 && (
        <div className={`absolute left-2 sm:left-3 bottom-1 sm:bottom-1.5 z-10 max-w-[94%] sm:max-w-[44%] space-y-0.5 bg-slate-950/85 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border border-slate-800/90 transition-opacity duration-150 max-h-16 sm:max-h-20 overflow-y-auto ${battleFx ? 'opacity-0 pointer-events-none' : 'opacity-95'}`}>
          {battleLog.slice(-4).map((line, idx, arr) => (
            <div
              key={`${idx}-${line.slice(0, 14)}`}
              className={`text-[9px] sm:text-[11px] font-medium truncate ${idx === arr.length - 1 ? 'text-amber-200 font-bold' : 'text-slate-400/90'}`}
            >
              {line}
            </div>
          ))}
        </div>
      )}

      {/* Animated Gundam-Eternal-style Icon Clash */}
      <AnimatePresence mode="wait">
        {battleFx ? (
          <motion.div
            key={battleFx.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="relative z-20 flex items-center justify-center w-full h-full px-2 sm:px-6 scale-[0.85] sm:scale-100"
          >
            {/* CHANCE STEP GOLDEN BANNER */}
            {battleFx.type === 'chancestep' && (
              <motion.div
                initial={{ scaleX: 0.2, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="flex items-center gap-4 px-8 py-2.5 rounded-full bg-gradient-to-r from-amber-600/95 via-yellow-500/95 to-orange-600/95 border-2 border-yellow-200 shadow-[0_0_35px_rgba(250,204,21,0.9)]"
              >
                <SamuraiSprite role={battleFx.attacker?.role} heroKey={battleFx.attacker?.mbti} isPlayer={battleFx.attacker?.isPlayer} size={52} />
                  <div className="text-left">
                  <div className="text-xs font-black tracking-widest text-amber-950 uppercase">
                    {isJa ? '🔥 再行動！' : '🔥 CHANCE STEP!'}
                  </div>
                  <div className="text-lg font-black text-white drop-shadow">
                    {battleFx.attacker?.name}{isJa ? ' — 連続行動！' : ' — BONUS TURN!'}
                  </div>
                </div>
              </motion.div>
            )}

            {/* WA LINK-UP SUPPORT ATTACK CUT-IN */}
            {battleFx.type === 'linkup' && (
              <div className="flex items-center justify-center gap-6 w-full max-w-xl">
                <motion.div
                  initial={{ x: isPlayerAttack ? -80 : 80, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className="flex items-center gap-2 bg-emerald-900/95 border-2 border-emerald-400 px-4 py-1.5 rounded-xl shadow-[0_0_26px_rgba(52,211,153,0.8)]"
                >
                  <SamuraiSprite role={battleFx.partner?.role} heroKey={battleFx.partner?.mbti} isPlayer={battleFx.attacker?.isPlayer} size={48} />
                  <div className="text-left">
                    <div className="text-[10px] font-black text-emerald-300 uppercase tracking-wider">
                      {isJa ? '🤝 連携攻撃！' : '🤝 TEAM COMBO!'}
                    </div>
                    <div className="text-xs font-bold text-white">{battleFx.partner?.name}</div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: [0.6, 1.35, 1], opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="text-3xl font-black text-emerald-300 drop-shadow-[0_0_12px_rgba(52,211,153,1)]"
                >
                  ⚡ {battleFx.label}
                </motion.div>

                {battleFx.target && (
                  <motion.div animate={{ x: [0, 8, -8, 4, 0] }} transition={{ duration: 0.32 }}>
                    <SamuraiSprite role={battleFx.target.role} heroKey={battleFx.target.mbti} isPlayer={battleFx.target.isPlayer} size={52} flip={!battleFx.target.isPlayer} />
                  </motion.div>
                )}
              </div>
            )}

            {/* HEAL / BUFF WAVE */}
            {(battleFx.type === 'heal' || battleFx.type === 'buff') && (
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`flex items-center gap-4 px-6 py-2 rounded-2xl border-2 shadow-xl ${battleFx.type === 'heal'
                  ? 'bg-emerald-950/95 border-emerald-400 shadow-emerald-500/40'
                  : 'bg-indigo-950/95 border-cyan-400 shadow-cyan-500/40'
                }`}
              >
                <SamuraiSprite role={battleFx.attacker?.role} heroKey={battleFx.attacker?.mbti} isPlayer={battleFx.attacker?.isPlayer} size={54} />
                <div className="text-left">
                  <div className={`text-xs font-black uppercase tracking-wider ${battleFx.type === 'heal' ? 'text-emerald-300' : 'text-cyan-300'}`}>
                    {battleFx.skillName || (battleFx.type === 'heal' ? (isJa ? '癒やしの光' : 'Healing Light') : (isJa ? '全軍強化！' : 'Team Power-Up'))}
                  </div>
                  <div className="text-lg font-black text-white">{battleFx.label}</div>
                </div>
              </motion.div>
            )}

            {/* ATTACK / SKILL / AOE / STUN ICON CLASH */}
            {['attack', 'skill', 'aoe', 'stun'].includes(battleFx.type) && (
              <div className="flex items-center justify-center gap-4 sm:gap-8 w-full max-w-2xl relative">
                {/* Attacker Icon Lunge */}
                <motion.div
                  initial={{ x: isPlayerAttack ? -75 : 75, scale: 0.9 }}
                  animate={{ x: isPlayerAttack ? 22 : -22, scale: 1.15 }}
                  transition={{ type: 'spring', stiffness: 340, damping: 18 }}
                  className="flex items-center gap-2"
                >
                  <SamuraiSprite
                    role={battleFx.attacker?.role}
                    heroKey={battleFx.attacker?.mbti}
                    isPlayer={battleFx.attacker?.isPlayer}
                    size={62}
                    flip={!isPlayerAttack}
                  />
                  <div className="hidden sm:block text-left max-w-[125px]">
                    <div className="text-[11px] font-black uppercase text-amber-300 truncate">{battleFx.skillName || (isJa ? '攻撃' : 'Strike')}</div>
                    <div className="text-xs font-black text-white truncate">{battleFx.attacker?.name}</div>
                  </div>
                </motion.div>

                {/* Center Slash Arc & High-Contrast Floating Damage Burst */}
                <div className="relative flex items-center justify-center min-w-[148px]">
                  <motion.svg
                    width="96"
                    height="68"
                    viewBox="0 0 90 64"
                    initial={{ scale: 0.3, rotate: -25, opacity: 0 }}
                    animate={{ scale: 1.2, rotate: 0, opacity: [0, 1, 0.8] }}
                    transition={{ duration: 0.32 }}
                  >
                    {battleFx.type === 'aoe' ? (
                      <>
                        <circle cx="45" cy="32" r="26" fill="rgba(249,115,22,0.45)" stroke="#fb923c" strokeWidth="3.5" />
                        <path d="M22 44 L45 10 L68 44 Z" fill="rgba(250,204,21,0.65)" stroke="#fde047" strokeWidth="2.5" />
                      </>
                    ) : battleFx.type === 'stun' ? (
                      <polygon points="48,6 26,34 44,34 38,58 64,28 46,28" fill="#fde047" stroke="#ffffff" strokeWidth="2.5" />
                    ) : (
                      <>
                        <path d="M12 52 Q45 8 80 14 Q48 26 24 56 Z" fill={battleFx.isCrit ? '#facc15' : '#f87171'} />
                        <path d="M20 56 Q50 18 82 22" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                      </>
                    )}
                  </motion.svg>
                  <motion.div
                    initial={{ y: 12, scale: 0.6, opacity: 0 }}
                    animate={{ y: -6, scale: battleFx.isCrit ? 1.32 : 1.12, opacity: 1 }}
                    transition={{ duration: 0.25 }}
                    className={`absolute font-black px-2.5 py-0.5 rounded-full bg-black/80 border whitespace-nowrap shadow-xl ${battleFx.type === 'aoe' ? 'text-sm sm:text-lg' : 'text-2xl sm:text-3xl'} ${battleFx.isCrit ? 'text-yellow-300 border-yellow-400' : 'text-white border-red-400/70'}`}
                  >
                    {battleFx.label}
                  </motion.div>
                </div>

                {/* Defender Icon Recoil */}
                {battleFx.target ? (
                  <motion.div
                    initial={{ x: 0 }}
                    animate={{ x: [0, isPlayerAttack ? 16 : -16, isPlayerAttack ? -8 : 8, 0] }}
                    transition={{ duration: 0.32 }}
                    className="flex items-center gap-2"
                  >
                    <SamuraiSprite
                      role={battleFx.target.role}
                      heroKey={battleFx.target.mbti}
                      isPlayer={battleFx.target.isPlayer}
                      size={58}
                      flip={isPlayerAttack}
                    />
                    <div className="hidden sm:block text-left">
                      <div className="text-[10px] text-slate-300 uppercase font-bold">{getKidRoleLabel(battleFx.target.role, language)}</div>
                      <div className="text-xs font-bold text-slate-100">{battleFx.target.name}</div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="text-xs font-black uppercase text-orange-200 bg-orange-950/90 border border-orange-400 px-3 py-1 rounded-full">
                    {isJa ? '🔥 敵全体攻撃！' : '🔥 ALL ENEMIES!'}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          <div className="text-xs uppercase tracking-widest text-indigo-300/60 font-bold pointer-events-none">
            {isJa ? '⚔️ 戦国合戦場' : '⚔️ Samurai Battle Arena'}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
