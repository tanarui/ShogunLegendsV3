import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getHeroVisual, getKidRoleLabel, getShortHeroName } from '../data/kidFriendly.js';

/**
 * Crisp SD/Chibi Samurai Tactical Unit Sprite with UNIQUE Hero Armor, Crests & Accessories!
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
  const vis = getHeroVisual(heroKey, role);
  const primary = isPlayer ? vis.armor : (heroKey ? vis.armor : '#b91c1c');
  const secondary = isPlayer ? vis.accent : '#f59e0b';
  const cape = isPlayer ? vis.trim : '#450a0a';
  const crest = vis.crest || 'demon_horns';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`select-none ${isDead ? 'grayscale opacity-35' : ''} ${className}`}
      style={{ transform: flip ? 'scaleX(-1)' : undefined }}
    >
      {/* Subtle ground shadow + subtle team ring */}
      <ellipse cx="32" cy="58" rx="18" ry="4" fill={isPlayer ? 'rgba(59,130,246,0.35)' : 'rgba(239,68,68,0.4)'} />

      {/* Flowing cloak / Sashimono banner */}
      {role === 'Guardian' ? (
        <g>
          <rect x="44" y="10" width="3" height="36" fill="#94a3b8" />
          <path d="M47 12 L58 14 L56 30 L47 28 Z" fill={primary} stroke={secondary} strokeWidth="1.5" />
          <circle cx="52" cy="21" r="2.5" fill={secondary} />
        </g>
      ) : (
        <path d="M18 32 Q10 42 14 54 L26 50 Z" fill={cape} opacity="0.9" />
      )}

      {/* Body Armor (O-Yoroi) */}
      <rect x="21" y="33" width="22" height="19" rx="5" fill={primary} stroke={secondary} strokeWidth="2" />
      <line x1="23" y1="40" x2="41" y2="40" stroke={secondary} strokeWidth="1.2" opacity="0.75" />
      <line x1="23" y1="46" x2="41" y2="46" stroke={secondary} strokeWidth="1.2" opacity="0.75" />
      {/* Shoulder Sode plates */}
      <rect x="14" y="33" width="8" height="11" rx="2" fill={cape} stroke={secondary} strokeWidth="1.5" />
      <rect x="42" y="33" width="8" height="11" rx="2" fill={cape} stroke={secondary} strokeWidth="1.5" />

      {/* Head & Expressive Eyes */}
      <circle cx="32" cy="24" r="11" fill="#fde68a" stroke="#1e293b" strokeWidth="1.5" />
      <circle cx="28.5" cy="24.5" r="1.7" fill="#0f172a" />
      {vis.eyepatch ? (
        <g>
          <line x1="23" y1="21" x2="41" y2="25" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="35.5" cy="24.5" r="2.6" fill="#0f172a" stroke={secondary} strokeWidth="0.8" />
        </g>
      ) : (
        <circle cx="35.5" cy="24.5" r="1.7" fill="#0f172a" />
      )}
      {/* Cute little blush / smile */}
      <path d="M29.5 29 Q32 30.8 34.5 29" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />

      {/* UNIQUE HERO HEADGEAR / CRESTS */}
      {crest === 'crescent' && (
        <g>
          <path d="M19 22 Q20 10 32 10 Q44 10 45 22 Z" fill={cape} stroke={secondary} strokeWidth="1.8" />
          {/* Iconic Date Masamune golden crescent moon! */}
          <path d="M28 15 Q42 12 48 3 Q42 18 28 17 Z" fill="#facc15" stroke="#fef08a" strokeWidth="0.8" />
        </g>
      )}

      {crest === 'antlers' && (
        <g>
          <path d="M19 22 Q20 10 32 10 Q44 10 45 22 Z" fill={primary} stroke={secondary} strokeWidth="1.8" />
          {/* Crimson Deer Antlers (Sanada / Honda / Ii) */}
          <path d="M26 12 L20 3 M23 8 L17 7 M38 12 L44 3 M41 8 L47 7" stroke={secondary} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="14" r="2.4" fill={secondary} />
        </g>
      )}

      {crest === 'demon_horns' && (
        <g>
          <path d="M19 23 Q20 11 32 11 Q44 11 45 23 Z" fill={cape} stroke={secondary} strokeWidth="1.8" />
          <path d="M32 14 L20 3 L27 14 Z" fill={secondary} />
          <path d="M32 14 L44 3 L37 14 Z" fill={secondary} />
          <circle cx="32" cy="14" r="2.6" fill={secondary} />
        </g>
      )}

      {crest === 'sun_fan' && (
        <g>
          <path d="M19 22 Q20 11 32 11 Q44 11 45 22 Z" fill={cape} stroke={secondary} strokeWidth="1.8" />
          {/* Hideyoshi Golden Sunburst Crest */}
          <path d="M22 14 L32 3 L42 14" fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="32" y1="3" x2="32" y2="14" stroke="#fde047" strokeWidth="2.5" />
          <circle cx="32" cy="14" r="3" fill="#facc15" />
        </g>
      )}

      {crest === 'golden_horns' && (
        <g>
          <path d="M18 22 Q20 10 32 10 Q44 10 46 22 Z" fill={primary} stroke={secondary} strokeWidth="2" />
          <path d="M24 14 Q32 4 40 14" stroke="#facc15" strokeWidth="2.5" fill="none" />
          <circle cx="32" cy="13" r="2.5" fill="#facc15" />
        </g>
      )}

      {crest === 'white_mane' && (
        <g>
          <path d="M16 23 Q18 7 32 7 Q46 7 48 23 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M22 15 L32 8 L42 15" stroke="#facc15" strokeWidth="2.2" fill="none" />
        </g>
      )}

      {crest === 'white_hood' && (
        <g>
          {/* Uesugi Kenshin / Otani iconic flowing white battle cowl */}
          <path d="M18 27 Q18 9 32 9 Q46 9 46 27 Q42 20 32 19 Q22 20 18 27 Z" fill="#f8fafc" stroke={secondary} strokeWidth="1.5" />
          <circle cx="32" cy="14" r="2.5" fill={secondary} />
        </g>
      )}

      {crest === 'ninja' && (
        <g>
          {/* Shinobi Hood + Mask */}
          <path d="M20 23 Q21 11 32 11 Q43 11 44 23 Z" fill="#0f172a" stroke={secondary} strokeWidth="1.5" />
          <rect x="22" y="27" width="20" height="6" rx="2" fill="#0f172a" />
          <path d="M22 31 Q11 31 7 39 Q15 40 23 35 Z" fill={secondary} />
        </g>
      )}

      {crest === 'headband' && (
        <g>
          {/* Ronin Hair + Hachimaki Headband */}
          <path d="M20 20 Q22 10 32 10 Q42 10 44 20 Z" fill="#1e293b" />
          <rect x="20" y="16" width="24" height="4" rx="1.5" fill={secondary} />
          <path d="M43 18 L52 14 L50 22 Z" fill={secondary} />
        </g>
      )}

      {crest === 'plume' && (
        <g>
          <path d="M13 20 Q32 7 51 20 Q32 23 13 20 Z" fill={primary} stroke={secondary} strokeWidth="1.5" />
          <path d="M32 11 Q39 2 46 7" stroke={secondary} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {crest === 'bamboo' && (
        <g>
          {/* Bamboo Sage Hat (Takenaka Hanbei) */}
          <path d="M11 20 Q32 6 53 20 Q32 24 11 20 Z" fill="#0f766e" stroke="#fde047" strokeWidth="1.6" />
          <circle cx="32" cy="11" r="2.5" fill="#fde047" />
        </g>
      )}

      {crest === 'blossom' && (
        <g>
          <path d="M20 20 Q22 10 32 10 Q42 10 44 20 Z" fill="#1e293b" />
          {/* Sakura Hairpin */}
          <circle cx="24" cy="15" r="3.5" fill="#f472b6" />
          <circle cx="24" cy="15" r="1.4" fill="#fef08a" />
          <circle cx="40" cy="15" r="3.5" fill="#f472b6" />
          <circle cx="40" cy="15" r="1.4" fill="#fef08a" />
        </g>
      )}

      {crest === 'tea_hat' && (
        <g>
          <path d="M21 20 Q22 9 32 9 Q42 9 43 20 Z" fill={cape} stroke={secondary} strokeWidth="1.5" />
          <ellipse cx="32" cy="19" rx="14" ry="3" fill={primary} stroke={secondary} strokeWidth="1.2" />
        </g>
      )}

      {crest === 'scholar' && (
        <g>
          <path d="M23 19 L27 7 Q32 4 37 7 L41 19 Z" fill={cape} stroke={secondary} strokeWidth="1.6" />
        </g>
      )}

      {/* ROLE WEAPONS */}
      {role === 'Warlord' && (
        <g>
          <path d="M46 42 L60 17 L57 15 L43 40 Z" fill="#f1f5f9" stroke="#ffffff" strokeWidth="1" />
          <rect x="42" y="39" width="7" height="3" rx="1" fill={secondary} transform="rotate(-58 45 40)" />
        </g>
      )}

      {role === 'Duelist' && (
        <g>
          <line x1="16" y1="44" x2="5" y2="27" stroke="#f8fafc" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="48" y1="44" x2="59" y2="27" stroke="#f8fafc" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}

      {role === 'Guardian' && (
        <g>
          <path d="M9 32 L21 32 L21 48 Q15 54 9 48 Z" fill="#1e293b" stroke={secondary} strokeWidth="2" />
          <circle cx="15" cy="40" r="3" fill={secondary} />
        </g>
      )}

      {role === 'Tactician' && (
        <g>
          <ellipse cx="52" cy="36" rx="8" ry="6" fill={secondary} stroke="#ffffff" strokeWidth="1.5" transform="rotate(-25 52 36)" />
          <line x1="45" y1="42" x2="55" y2="33" stroke="#1e293b" strokeWidth="2" />
          <circle cx="12" cy="27" r="4" fill={secondary} opacity="0.95" />
          <circle cx="12" cy="27" r="6.5" stroke="#ffffff" strokeWidth="1" strokeDasharray="2 2" opacity="0.7" />
        </g>
      )}
    </svg>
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
export const TeaRoomScene = ({ hero1, hero2, banter = null, isWhisking = false, blendIcon = '🍵' }) => {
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
        🌸 Cozy Tatami Tea Room
      </div>

      {/* Speech Bubbles when ceremony completes! */}
      {banter && (
        <div className="relative z-20 grid grid-cols-1 sm:grid-cols-2 gap-3 mt-7 mb-2">
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 6 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            className="bg-white text-slate-900 rounded-2xl rounded-bl-sm px-3.5 py-2 text-xs font-semibold shadow-lg border-2 border-amber-300"
          >
            <div className="text-[10px] font-black text-blue-700 uppercase">{hero1?.name}</div>
            "{banter[0]}"
          </motion.div>
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 6 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white text-slate-900 rounded-2xl rounded-br-sm px-3.5 py-2 text-xs font-semibold shadow-lg border-2 border-emerald-300"
          >
            <div className="text-[10px] font-black text-emerald-700 uppercase">{hero2?.name}</div>
            "{banter[1]}"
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
              <span className="text-xs font-bold text-amber-100 mt-1">{getShortHeroName(hero1.mbti, hero1.name)}</span>
            </>
          ) : (
            <div className="w-16 h-16 rounded-full border-2 border-dashed border-amber-400/40 flex items-center justify-center text-xs text-amber-200/60">
              Guest 1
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
              <span className="text-xs font-bold text-emerald-100 mt-1">{getShortHeroName(hero2.mbti, hero2.name)}</span>
            </>
          ) : (
            <div className="w-16 h-16 rounded-full border-2 border-dashed border-amber-400/40 flex items-center justify-center text-xs text-amber-200/60">
              Guest 2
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
export const BattleClashStage = ({ battleFx, battleLog = [] }) => {
  const isPlayerAttack = battleFx?.attacker?.isPlayer ?? true;

  return (
    <div className="relative h-32 sm:h-36 bg-gradient-to-b from-slate-950 via-indigo-950/70 to-slate-950 border-y border-indigo-500/35 overflow-hidden shrink-0 flex items-center justify-center">
      {/* Subtle tactical battlefield grid & horizon glow */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(to right, rgba(148,163,184,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.25) 1px, transparent 1px)',
          backgroundSize: '36px 24px'
        }}
      />
      <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-amber-400/45 to-transparent pointer-events-none" />

      {/* Readable 4-line scrollable battle feed (hidden when empty, tucked away during active clash FX!) */}
      {battleLog.length > 0 && (
        <div className={`absolute left-3 bottom-1.5 z-10 max-w-[46%] sm:max-w-[38%] space-y-0.5 bg-slate-950/80 px-2.5 py-1 rounded-lg border border-slate-800/90 transition-opacity duration-150 max-h-20 overflow-y-auto ${battleFx ? 'opacity-20 pointer-events-none' : 'opacity-95'}`}>
          {battleLog.slice(-4).map((line, idx, arr) => (
            <div
              key={`${idx}-${line.slice(0, 14)}`}
              className={`text-[10px] sm:text-[11px] font-medium truncate ${idx === arr.length - 1 ? 'text-amber-200 font-bold' : 'text-slate-400/90'}`}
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
            className="relative z-20 flex items-center justify-center w-full h-full px-6"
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
                  <div className="text-xs font-black tracking-widest text-amber-950 uppercase">🔥 CHANCE STEP!</div>
                  <div className="text-lg font-black text-white drop-shadow">{battleFx.attacker?.name} — BONUS TURN!</div>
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
                    <div className="text-[10px] font-black text-emerald-300 uppercase tracking-wider">🤝 TEAM COMBO!</div>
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
                    {battleFx.skillName || (battleFx.type === 'heal' ? 'Healing Light' : 'Team Power-Up')}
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
                  <div className="hidden sm:block text-left">
                    <div className="text-[11px] font-black uppercase text-amber-300">{battleFx.skillName || 'Strike'}</div>
                    <div className="text-xs font-black text-white">{battleFx.attacker?.name}</div>
                  </div>
                </motion.div>

                {/* Center Slash Arc & High-Contrast Floating Damage Burst */}
                <div className="relative flex items-center justify-center min-w-[130px]">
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
                    className={`absolute font-black text-2xl sm:text-3xl px-2.5 py-0.5 rounded-full bg-black/70 border whitespace-nowrap shadow-xl ${battleFx.isCrit ? 'text-yellow-300 border-yellow-400' : 'text-white border-red-400/70'}`}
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
                      <div className="text-[10px] text-slate-300 uppercase font-bold">{getKidRoleLabel(battleFx.target.role)}</div>
                      <div className="text-xs font-bold text-slate-100">{battleFx.target.name}</div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="text-xs font-black uppercase text-orange-200 bg-orange-950/90 border border-orange-400 px-3 py-1 rounded-full">
                    🔥 ALL ENEMIES!
                  </div>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          <div className="text-xs uppercase tracking-widest text-indigo-300/60 font-bold pointer-events-none">
            ⚔️ Samurai Battle Arena
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
