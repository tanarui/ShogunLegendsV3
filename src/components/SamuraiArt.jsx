import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Role color palettes for SD Samurai tactical sprites
const ROLE_PALETTES = {
  Warlord: { armor: '#dc2626', accent: '#facc15', trim: '#991b1b', glow: 'rgba(239,68,68,0.55)' },
  Duelist: { armor: '#ea580c', accent: '#38bdf8', trim: '#9a3412', glow: 'rgba(249,115,22,0.55)' },
  Guardian: { armor: '#2563eb', accent: '#cbd5e1', trim: '#1e3a8a', glow: 'rgba(59,130,246,0.55)' },
  Tactician: { armor: '#7c3aed', accent: '#34d399', trim: '#4c1d95', glow: 'rgba(139,92,246,0.55)' }
};

/**
 * Crisp SD/Chibi Samurai Tactical Unit Sprite (Gundam G-Gen Eternal map-icon inspired)
 */
export const SamuraiSprite = ({ role = 'Warlord', isPlayer = true, size = 48, flip = false, isDead = false, className = '' }) => {
  const pal = ROLE_PALETTES[role] || ROLE_PALETTES.Warlord;
  const primary = isPlayer ? pal.armor : '#b91c1c';
  const secondary = isPlayer ? pal.accent : '#f59e0b';
  const cape = isPlayer ? pal.trim : '#450a0a';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`select-none ${isDead ? 'grayscale opacity-35' : ''} ${className}`}
      style={{ transform: flip ? 'scaleX(-1)' : undefined }}
    >
      {/* Subtle ground shadow */}
      <ellipse cx="32" cy="58" rx="18" ry="4" fill="rgba(0,0,0,0.45)" />

      {/* Flowing cloak / Sashimono banner */}
      {role === 'Guardian' ? (
        <g>
          <rect x="44" y="10" width="3" height="36" fill="#94a3b8" />
          <path d="M47 12 L58 14 L56 30 L47 28 Z" fill={primary} stroke={secondary} strokeWidth="1.5" />
          <circle cx="52" cy="21" r="2.5" fill={secondary} />
        </g>
      ) : (
        <path d="M18 32 Q10 42 14 54 L26 50 Z" fill={cape} opacity="0.85" />
      )}

      {/* Body Armor (O-Yoroi) */}
      <rect x="21" y="33" width="22" height="19" rx="5" fill={primary} stroke={secondary} strokeWidth="2" />
      {/* Armor lamellae lines */}
      <line x1="23" y1="40" x2="41" y2="40" stroke={secondary} strokeWidth="1.2" opacity="0.7" />
      <line x1="23" y1="46" x2="41" y2="46" stroke={secondary} strokeWidth="1.2" opacity="0.7" />
      {/* Shoulder Sode plates */}
      <rect x="14" y="33" width="8" height="11" rx="2" fill={cape} stroke={secondary} strokeWidth="1.5" />
      <rect x="42" y="33" width="8" height="11" rx="2" fill={cape} stroke={secondary} strokeWidth="1.5" />

      {/* Head & Role-Specific Headgear */}
      <circle cx="32" cy="24" r="11" fill="#fde68a" stroke="#1e293b" strokeWidth="1.5" />
      {/* Eyes */}
      <circle cx="28.5" cy="24.5" r="1.6" fill="#0f172a" />
      <circle cx="35.5" cy="24.5" r="1.6" fill="#0f172a" />

      {role === 'Warlord' && (
        <g>
          {/* Horned Kabuto Helmet */}
          <path d="M19 23 Q20 11 32 11 Q44 11 45 23 Z" fill={cape} stroke={secondary} strokeWidth="1.8" />
          {/* Golden Maedate Crescent Horns */}
          <path d="M32 14 L21 4 L27 14 Z" fill={secondary} />
          <path d="M32 14 L43 4 L37 14 Z" fill={secondary} />
          <circle cx="32" cy="14" r="2.6" fill={secondary} />
          {/* Blazing Katana */}
          <path d="M46 42 L60 18 L57 16 L43 40 Z" fill="#e2e8f0" stroke="#ffffff" strokeWidth="1" />
          <rect x="42" y="39" width="7" height="3" rx="1" fill={secondary} transform="rotate(-58 45 40)" />
        </g>
      )}

      {role === 'Duelist' && (
        <g>
          {/* Ronin Kasa Conical Hat */}
          <path d="M12 20 Q32 7 52 20 Q32 23 12 20 Z" fill="#d97706" stroke="#fde047" strokeWidth="1.5" />
          {/* Flowing Scarf */}
          <path d="M22 31 Q12 31 8 38 Q15 39 23 35 Z" fill={secondary} />
          {/* Twin Blades */}
          <line x1="16" y1="44" x2="5" y2="27" stroke="#f1f5f9" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="48" y1="44" x2="59" y2="27" stroke="#f1f5f9" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}

      {role === 'Guardian' && (
        <g>
          {/* Heavy Domaru Kabuto + Face Guard */}
          <path d="M18 22 Q20 10 32 10 Q44 10 46 22 Z" fill={primary} stroke={secondary} strokeWidth="2" />
          <rect x="25" y="27" width="14" height="5" rx="2" fill="#334155" />
          {/* Heavy Shield */}
          <path d="M9 32 L21 32 L21 48 Q15 54 9 48 Z" fill="#1e293b" stroke={secondary} strokeWidth="2" />
          <circle cx="15" cy="40" r="3" fill={secondary} />
        </g>
      )}

      {role === 'Tactician' && (
        <g>
          {/* Scholar Eboshi Cap */}
          <path d="M23 19 L27 7 Q32 4 37 7 L41 19 Z" fill="#312e81" stroke={secondary} strokeWidth="1.5" />
          {/* Gunbai War Fan */}
          <ellipse cx="52" cy="36" rx="8" ry="6" fill={secondary} stroke="#ffffff" strokeWidth="1.5" transform="rotate(-25 52 36)" />
          <line x1="45" y1="42" x2="55" y2="33" stroke="#1e293b" strokeWidth="2" />
          {/* Floating Omyo Orb */}
          <circle cx="13" cy="26" r="4" fill="#34d399" opacity="0.9" />
          <circle cx="13" cy="26" r="6.5" stroke="#a78bfa" strokeWidth="1" strokeDasharray="2 2" />
        </g>
      )}
    </svg>
  );
};

/**
 * Cozy Miniature SVG Building Sprites for the Castle Town Map
 */
export const CastleTileIcon = ({ type = 'House', size = 34 }) => {
  if (type === 'House') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <path d="M4 19 L20 7 L36 19 L33 21 L20 12 L7 21 Z" fill="#3b82f6" stroke="#bfdbfe" strokeWidth="1.5" />
        <rect x="9" y="19" width="22" height="16" rx="1.5" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
        <rect x="17" y="24" width="6" height="11" fill="#78350f" />
        <rect x="11" y="23" width="4" height="4" fill="#fde047" />
        <rect x="25" y="23" width="4" height="4" fill="#fde047" />
      </svg>
    );
  }
  if (type === 'RicePaddy') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <rect x="3" y="6" width="34" height="28" rx="4" fill="#065f46" stroke="#34d399" strokeWidth="1.5" />
        <path d="M9 28 Q12 16 15 12 M16 28 Q19 16 22 12 M23 28 Q26 16 29 12" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="15" cy="12" r="2" fill="#fde047" />
        <circle cx="22" cy="12" r="2" fill="#fde047" />
        <circle cx="29" cy="12" r="2" fill="#fde047" />
      </svg>
    );
  }
  if (type === 'TeaGarden') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <rect x="3" y="6" width="34" height="28" rx="4" fill="#064e3b" stroke="#4ade80" strokeWidth="1.5" />
        <ellipse cx="14" cy="16" rx="7" ry="4" fill="#22c55e" />
        <ellipse cx="26" cy="18" rx="7" ry="4" fill="#16a34a" />
        <ellipse cx="15" cy="26" rx="8" ry="4.5" fill="#4ade80" />
        <ellipse cx="27" cy="27" rx="7" ry="4" fill="#22c55e" />
      </svg>
    );
  }
  if (type === 'SakuraGarden') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <rect x="18" y="23" width="4" height="13" rx="1" fill="#78350f" />
        <circle cx="20" cy="16" r="10" fill="#f472b6" />
        <circle cx="13" cy="19" r="6.5" fill="#f9a8d4" />
        <circle cx="27" cy="19" r="6.5" fill="#fbcfe8" />
        <circle cx="20" cy="12" r="5" fill="#fdf2f8" opacity="0.7" />
      </svg>
    );
  }
  // Shrine (Vermilion Torii Gate)
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <path d="M5 10 Q20 14 35 10 L34 14 Q20 17 6 14 Z" fill="#ef4444" stroke="#fca5a5" strokeWidth="1" />
      <rect x="8" y="17" width="24" height="3" fill="#dc2626" />
      <rect x="12" y="14" width="3.5" height="21" fill="#dc2626" />
      <rect x="24.5" y="14" width="3.5" height="21" fill="#dc2626" />
      <rect x="18.5" y="14" width="3" height="5" fill="#facc15" />
    </svg>
  );
};

/**
 * Gundam G Generation Eternal-style Central Icon Battle Clash Stage!
 * Animates unit dashes, weapon slashes, AoE bursts, Wa Link-Up cut-ins, and Chance Step banners.
 */
export const BattleClashStage = ({ battleFx, battleLog = [] }) => {
  const isPlayerAttack = battleFx?.attacker?.isPlayer ?? true;

  return (
    <div className="relative h-28 sm:h-32 bg-gradient-to-b from-slate-950 via-indigo-950/60 to-slate-950 border-y border-indigo-500/30 overflow-hidden shrink-0 flex items-center justify-center">
      {/* Subtle tactical battlefield grid & horizon glow */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(to right, rgba(148,163,184,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.25) 1px, transparent 1px)',
          backgroundSize: '36px 24px'
        }}
      />
      <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-amber-400/40 to-transparent pointer-events-none" />

      {/* Compact 2-line battle feed in bottom-left when idle or during combat */}
      <div className="absolute left-3 bottom-1.5 z-10 max-w-[65%] pointer-events-none space-y-0.5">
        {battleLog.slice(-2).map((line, idx) => (
          <div
            key={idx}
            className={`text-[11px] font-mono truncate ${idx === 1 ? 'text-emerald-300 font-semibold' : 'text-slate-400/80'}`}
          >
            {line}
          </div>
        ))}
      </div>

      {/* Animated Gundam-Eternal-style Icon Clash */}
      <AnimatePresence mode="wait">
        {battleFx ? (
          <motion.div
            key={battleFx.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="relative z-20 flex items-center justify-center w-full h-full px-6"
          >
            {/* CHANCE STEP GOLDEN BANNER */}
            {battleFx.type === 'chancestep' && (
              <motion.div
                initial={{ scaleX: 0.2, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="flex items-center gap-4 px-8 py-2.5 rounded-full bg-gradient-to-r from-amber-600/95 via-yellow-500/95 to-orange-600/95 border-2 border-yellow-200 shadow-[0_0_30px_rgba(250,204,21,0.8)]"
              >
                <SamuraiSprite role={battleFx.attacker?.role} isPlayer={battleFx.attacker?.isPlayer} size={50} />
                <div className="text-left">
                  <div className="text-xs font-black tracking-widest text-amber-950 uppercase">🔥 CHANCE STEP!</div>
                  <div className="text-lg font-black text-white drop-shadow">{battleFx.attacker?.name} — EXTRA ACTION!</div>
                </div>
              </motion.div>
            )}

            {/* WA LINK-UP SUPPORT ATTACK CUT-IN */}
            {battleFx.type === 'linkup' && (
              <div className="flex items-center justify-center gap-6 w-full max-w-xl">
                <motion.div
                  initial={{ x: isPlayerAttack ? -80 : 80, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className="flex items-center gap-2 bg-emerald-900/90 border-2 border-emerald-400 px-4 py-1.5 rounded-xl shadow-[0_0_24px_rgba(52,211,153,0.7)]"
                >
                  <SamuraiSprite role={battleFx.partner?.role} isPlayer={battleFx.attacker?.isPlayer} size={46} />
                  <div className="text-left">
                    <div className="text-[10px] font-black text-emerald-300 uppercase tracking-wider">🤝 WA LINK-UP</div>
                    <div className="text-xs font-bold text-white">{battleFx.partner?.name}</div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: [0.6, 1.3, 1], opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="text-3xl font-black text-emerald-300 drop-shadow-[0_0_12px_rgba(52,211,153,1)]"
                >
                  ⚡ {battleFx.label}
                </motion.div>

                {battleFx.target && (
                  <motion.div
                    animate={{ x: [0, 8, -8, 4, 0] }}
                    transition={{ duration: 0.32 }}
                  >
                    <SamuraiSprite role={battleFx.target.role} isPlayer={battleFx.target.isPlayer} size={50} flip={!battleFx.target.isPlayer} />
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
                  ? 'bg-emerald-950/90 border-emerald-400 shadow-emerald-500/30'
                  : 'bg-indigo-950/90 border-cyan-400 shadow-cyan-500/30'
                }`}
              >
                <SamuraiSprite role={battleFx.attacker?.role} isPlayer={battleFx.attacker?.isPlayer} size={52} />
                <div className="text-left">
                  <div className={`text-xs font-black uppercase tracking-wider ${battleFx.type === 'heal' ? 'text-emerald-300' : 'text-cyan-300'}`}>
                    {battleFx.skillName || (battleFx.type === 'heal' ? 'Restoration' : 'Tactical Buff')}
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
                  initial={{ x: isPlayerAttack ? -70 : 70, scale: 0.9 }}
                  animate={{ x: isPlayerAttack ? 20 : -20, scale: 1.12 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  className="flex items-center gap-2"
                >
                  <SamuraiSprite
                    role={battleFx.attacker?.role}
                    isPlayer={battleFx.attacker?.isPlayer}
                    size={60}
                    flip={!isPlayerAttack}
                  />
                  <div className="hidden sm:block text-left">
                    <div className="text-[10px] font-bold uppercase text-amber-300">{battleFx.skillName || 'Strike'}</div>
                    <div className="text-xs font-black text-white">{battleFx.attacker?.name}</div>
                  </div>
                </motion.div>

                {/* Center Slash Arc & Floating Damage Burst */}
                <div className="relative flex items-center justify-center min-w-[120px]">
                  <motion.svg
                    width="90"
                    height="64"
                    viewBox="0 0 90 64"
                    initial={{ scale: 0.3, rotate: -25, opacity: 0 }}
                    animate={{ scale: 1.15, rotate: 0, opacity: [0, 1, 0.7] }}
                    transition={{ duration: 0.32 }}
                  >
                    {battleFx.type === 'aoe' ? (
                      <>
                        <circle cx="45" cy="32" r="24" fill="rgba(249,115,22,0.35)" stroke="#fb923c" strokeWidth="3" />
                        <path d="M22 44 L45 10 L68 44 Z" fill="rgba(250,204,21,0.5)" stroke="#fde047" strokeWidth="2" />
                      </>
                    ) : battleFx.type === 'stun' ? (
                      <polygon points="48,6 26,34 44,34 38,58 64,28 46,28" fill="#fde047" stroke="#ffffff" strokeWidth="2" />
                    ) : (
                      <>
                        <path d="M12 52 Q45 8 80 14 Q48 26 24 56 Z" fill={battleFx.isCrit ? '#facc15' : '#f87171'} />
                        <path d="M20 56 Q50 18 82 22" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" fill="none" />
                      </>
                    )}
                  </motion.svg>
                  <motion.div
                    initial={{ y: 12, scale: 0.6, opacity: 0 }}
                    animate={{ y: -6, scale: battleFx.isCrit ? 1.25 : 1.05, opacity: 1 }}
                    transition={{ duration: 0.25 }}
                    className={`absolute font-black text-xl sm:text-2xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] whitespace-nowrap ${battleFx.isCrit ? 'text-yellow-300' : 'text-white'}`}
                  >
                    {battleFx.label}
                  </motion.div>
                </div>

                {/* Defender Icon Recoil */}
                {battleFx.target ? (
                  <motion.div
                    initial={{ x: 0 }}
                    animate={{ x: [0, isPlayerAttack ? 14 : -14, isPlayerAttack ? -6 : 6, 0] }}
                    transition={{ duration: 0.32 }}
                    className="flex items-center gap-2"
                  >
                    <SamuraiSprite
                      role={battleFx.target.role}
                      isPlayer={battleFx.target.isPlayer}
                      size={56}
                      flip={isPlayerAttack}
                    />
                    <div className="hidden sm:block text-left">
                      <div className="text-[10px] text-slate-400 uppercase">{battleFx.target.role}</div>
                      <div className="text-xs font-bold text-slate-200">{battleFx.target.name}</div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="text-xs font-black uppercase text-orange-300 bg-orange-950/80 border border-orange-500/50 px-3 py-1 rounded-full">
                    ALL ENEMIES!
                  </div>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          <div className="text-[11px] uppercase tracking-widest text-slate-500/80 font-bold pointer-events-none">
            ⚔️ Sengoku Tactical Arena
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
