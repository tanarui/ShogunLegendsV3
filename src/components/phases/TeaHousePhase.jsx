
import React, { useState } from 'react';
import { Coffee, ArrowLeft, Star, Sparkles } from 'lucide-react';
import { CHARACTERS, PLAYABLE_HERO_KEYS, getPureMBTI } from '../../data/gameData';
import { getRelationScore, getRelationKey, getWaLevel } from '../../modules/profile';
import { grantHeroExp } from '../../modules/economy';

const TEA_BLENDS = [
    { id: 'matcha', name: 'Matcha of Harmony', icon: '🍵', cost: 1, waGain: 20, prestige: 18, exp: 0, stability: 0, desc: '+20 Wa & +18 Cultural Prestige' },
    { id: 'sencha', name: 'Sencha of Wisdom', icon: '🌿', cost: 1, waGain: 14, prestige: 12, exp: 35, stability: 0, desc: '+14 Wa, +35 EXP to both & +12 Prestige' },
    { id: 'gyokuro', name: 'Golden Gyokuro', icon: '✨', cost: 2, waGain: 30, prestige: 45, exp: 20, stability: 8, desc: '+30 Wa, +45 Prestige, +20 EXP & +8% Stab' }
];

const TeaHousePhase = ({
    setPhase,
    availablePool = [],
    placedUnits = [],
    relations,
    setRelations,
    resources,
    setResources,
    conquest,
    setConquest,
    heroStats = {},
    setHeroStats
}) => {
    const squadSet = new Set(placedUnits.map(h => h.mbti));
    const allGuestsMap = new Map();
    [...placedUnits, ...availablePool].forEach(h => {
        if (h?.mbti && !allGuestsMap.has(h.mbti)) {
            allGuestsMap.set(h.mbti, { ...CHARACTERS[h.mbti], ...h });
        }
    });
    if (allGuestsMap.size === 0) {
        PLAYABLE_HERO_KEYS.forEach(k => allGuestsMap.set(k, { ...CHARACTERS[k], mbti: k }));
    }
    const allGuests = Array.from(allGuestsMap.values());

    const [selectedHeroes, setSelectedHeroes] = useState([]);
    const [selectedBlend, setSelectedBlend] = useState(TEA_BLENDS[0]);
    const [showAllClan, setShowAllClan] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [result, setResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

    const visibleGuests = showAllClan || placedUnits.length === 0
        ? allGuests
        : allGuests.filter(h => squadSet.has(h.mbti));

    const toggleHero = (hero) => {
        setErrorMsg('');
        if (selectedHeroes.some(h => h.mbti === hero.mbti)) {
            setSelectedHeroes(selectedHeroes.filter(h => h.mbti !== hero.mbti));
        } else if (selectedHeroes.length < 2) {
            setSelectedHeroes([...selectedHeroes, hero]);
        }
    };

    const handleStartCeremony = () => {
        if (selectedHeroes.length !== 2) return;
        if ((resources.teaLeaves || 0) < selectedBlend.cost) {
            setErrorMsg(`Need ${selectedBlend.cost} Tea Leaf(ves)! Harvest Tea Gardens in Castle or buy leaves.`);
            return;
        }

        setErrorMsg('');
        const blend = selectedBlend;
        const h1Obj = selectedHeroes[0];
        const h2Obj = selectedHeroes[1];
        const h1 = h1Obj.mbti;
        const h2 = h2Obj.mbti;
        const current = getRelationScore(relations, h1, h2);
        const key = getRelationKey(h1, h2);

        setResources(prev => ({ ...prev, teaLeaves: prev.teaLeaves - blend.cost }));
        setIsPlaying(true);
        setResult(null);

        setTimeout(() => {
            const newScore = Math.min(100, current + blend.waGain);
            const newScores = { ...(relations?.scores || {}) };
            newScores[key] = newScore;
            setRelations({ ...(relations || {}), scores: newScores });

            setResources(prev => ({
                ...prev,
                socialCapital: (prev.socialCapital || 0) + blend.prestige
            }));

            if (blend.stability > 0 && setConquest) {
                setConquest(prev => ({ ...prev, stability: Math.min(100, (prev.stability ?? 100) + blend.stability) }));
            }

            let levelUps = [];
            if (blend.exp > 0 && setHeroStats) {
                const expRes = grantHeroExp(heroStats, [h1, h2], blend.exp);
                setHeroStats(expRes.heroStats);
                levelUps = expRes.levelUps;
            }

            setResult({
                blend,
                scoreGain: newScore - current,
                newScore,
                newLevel: getWaLevel(newScore),
                pair: [h1Obj, h2Obj],
                levelUps
            });
            setIsPlaying(false);
        }, 700);
    };

    const currentRelScore = selectedHeroes.length === 2
        ? getRelationScore(relations, selectedHeroes[0].mbti, selectedHeroes[1].mbti)
        : 0;
    const currentWaLevel = selectedHeroes.length === 2 ? getWaLevel(currentRelScore) : null;

    return (
        <div className="flex-1 flex flex-col bg-slate-900 text-white items-center justify-center p-6 relative overflow-y-auto">
            <h2 className="text-3xl font-serif text-green-400 mb-1 flex items-center gap-3">
                <Coffee size={30} /> The Tea House
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mb-5 text-center max-w-2xl">
                Deepen <b className="text-green-400">Wa</b> to unlock <b className="text-yellow-300">🤝 Wa Link-Up Support Attacks (+45% ATK)</b> &amp; Castle housing buffs — and earn <b className="text-pink-300">✨ Cultural Prestige</b> to unite provinces peacefully!
            </p>

            {errorMsg && (
                <div className="mb-4 px-4 py-2 rounded-lg bg-red-900/60 border border-red-500 text-red-200 text-sm">
                    {errorMsg}
                </div>
            )}

            {!isPlaying && !result && (
                <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Selection Panel */}
                    <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
                        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                            <h3 className="font-bold text-gray-200 text-sm">1. Pick 2 Guests</h3>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-pink-300 font-mono">✨ {resources.socialCapital || 0} · 🍵 {resources.teaLeaves}</span>
                                {placedUnits.length > 0 && (
                                    <button
                                        onClick={() => setShowAllClan(!showAllClan)}
                                        className="text-[10px] px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold"
                                    >
                                        {showAllClan ? 'Squad Only (5)' : `All Clan (${allGuests.length})`}
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
                            {visibleGuests.map(hero => {
                                const isSelected = selectedHeroes.some(h => h.mbti === hero.mbti);
                                const firstSel = selectedHeroes.length === 1 && !isSelected ? selectedHeroes[0] : null;
                                const pairWa = firstSel ? getRelationScore(relations, firstSel.mbti, hero.mbti) : null;
                                const pairLv = pairWa !== null ? getWaLevel(pairWa) : null;
                                return (
                                    <button
                                        key={hero.mbti}
                                        onClick={() => toggleHero(hero)}
                                        className={`p-2.5 rounded-xl border text-left transition-all ${isSelected
                                            ? 'bg-emerald-800 border-emerald-400 ring-2 ring-emerald-400/50'
                                            : 'bg-slate-700/90 border-slate-600 hover:border-emerald-400/60'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-1">
                                            <span className="text-[10px] text-slate-300">{hero.role}</span>
                                            {pairWa !== null && (
                                                <span className={`text-[10px] font-bold font-mono ${pairLv === 'GOOD' ? 'text-emerald-400' : pairLv === 'BAD' ? 'text-red-400' : 'text-amber-300'}`}>
                                                    Wa {pairWa}
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-xs font-bold text-white truncate mt-0.5">{hero.name}</div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Blend & Ceremony Panel */}
                    <div className="bg-slate-800 p-5 rounded-xl border border-slate-700 flex flex-col justify-between gap-4">
                        <div>
                            <h3 className="font-bold text-gray-300 text-sm mb-2">2. Choose Tea Blend</h3>
                            <div className="grid grid-cols-1 gap-2">
                                {TEA_BLENDS.map(b => (
                                    <button
                                        key={b.id}
                                        onClick={() => setSelectedBlend(b)}
                                        className={`p-2.5 rounded-lg border text-left flex items-center justify-between transition-all ${selectedBlend.id === b.id
                                            ? 'bg-emerald-900/60 border-emerald-400'
                                            : 'bg-slate-900/60 border-slate-700 hover:border-slate-500'
                                        }`}
                                    >
                                        <div>
                                            <div className="text-xs font-bold text-white">{b.icon} {b.name}</div>
                                            <div className="text-[11px] text-emerald-300">{b.desc}</div>
                                        </div>
                                        <span className="text-xs font-mono text-green-300 font-bold shrink-0 ml-2">{b.cost} 🍵</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="border-t border-slate-700 pt-4 flex flex-col items-center">
                            {selectedHeroes.length === 2 ? (
                                <>
                                    <div className="flex items-center gap-4 mb-3 text-center">
                                        <div>
                                            <div className="font-bold text-sm">{selectedHeroes[0].name}</div>
                                            <div className="text-[10px] text-slate-400 font-mono">{getPureMBTI(selectedHeroes[0].mbti)}</div>
                                        </div>
                                        <span className="text-green-400 font-serif italic">&amp;</span>
                                        <div>
                                            <div className="font-bold text-sm">{selectedHeroes[1].name}</div>
                                            <div className="text-[10px] text-slate-400 font-mono">{getPureMBTI(selectedHeroes[1].mbti)}</div>
                                        </div>
                                    </div>
                                    <div className="bg-black/40 px-4 py-1.5 rounded-full mb-4 text-xs">
                                        Current Wa: <span className={`font-bold ${currentWaLevel === 'GOOD' ? 'text-green-400' : currentWaLevel === 'BAD' ? 'text-red-400' : 'text-yellow-300'}`}>{currentRelScore}/100 ({currentWaLevel})</span>
                                    </div>
                                    <button
                                        onClick={handleStartCeremony}
                                        disabled={(resources.teaLeaves || 0) < selectedBlend.cost}
                                        className="bg-green-700 hover:bg-green-600 disabled:bg-slate-700 disabled:text-slate-500 text-white px-7 py-3 rounded-full font-bold text-sm shadow-lg shadow-green-900/50 transition-transform hover:scale-105 flex items-center gap-2">
                                        <Sparkles size={18} /> Host {selectedBlend.name} ({selectedBlend.cost} 🍵)
                                    </button>
                                </>
                            ) : (
                                <div className="text-gray-400 italic text-xs text-center py-4">
                                    Select 2 guests from the left to begin your cozy tea gathering...
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {isPlaying && (
                <div className="animate-pulse flex flex-col items-center py-12">
                    <div className="text-6xl mb-4">{selectedBlend.icon}</div>
                    <div className="text-green-300 font-serif text-xl">Whisking {selectedBlend.name}...</div>
                </div>
            )}

            {result && (
                <div className="bg-slate-800 p-7 rounded-2xl border border-green-500/50 text-center animate-in zoom-in max-w-lg w-full space-y-3">
                    <Star size={44} className="text-yellow-400 mx-auto animate-bounce" />
                    <h3 className="text-2xl font-bold">{result.blend.name} Complete!</h3>
                    <div className="bg-slate-900/70 rounded-xl p-3.5 text-left space-y-2 border border-slate-700 text-xs">
                        <p className="text-blue-200"><b>{result.pair[0].name}:</b> "{result.pair[0].quote || 'Fine tea warms the spirit.'}"</p>
                        <p className="text-emerald-200"><b>{result.pair[1].name}:</b> "{result.pair[1].quote || 'Our bond grows unbreakable.'}"</p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 text-xs font-mono">
                        <span className="bg-green-950/70 border border-green-500/40 px-2.5 py-1 rounded text-green-300">Wa {result.newScore}/100 ({result.newLevel})</span>
                        <span className="bg-pink-950/70 border border-pink-500/40 px-2.5 py-1 rounded text-pink-300">+{result.blend.prestige} ✨ Prestige</span>
                        {result.blend.exp > 0 && <span className="bg-purple-950/70 border border-purple-500/40 px-2.5 py-1 rounded text-purple-300">+{result.blend.exp} EXP each</span>}
                    </div>
                    {result.levelUps && result.levelUps.length > 0 && (
                        <div className="text-xs text-amber-300 font-bold">
                            ⬆️ LEVEL UP: {result.levelUps.map(l => `${l.name} Lv.${l.newLevel}`).join(' · ')}
                        </div>
                    )}
                    <div className="flex justify-center gap-3 pt-2">
                        <button onClick={() => setResult(null)} className="bg-green-700 hover:bg-green-600 px-5 py-2 rounded-full font-bold text-sm">
                            Host Another
                        </button>
                        <button onClick={() => setPhase('economy')} className="bg-slate-700 hover:bg-slate-600 px-5 py-2 rounded-full font-bold text-sm">
                            Return to Castle
                        </button>
                    </div>
                </div>
            )}

            {!isPlaying && !result && (
                <button onClick={() => setPhase('economy')} className="absolute top-5 left-5 px-4 py-2 bg-slate-800 rounded-full hover:bg-slate-700 transition-colors flex items-center gap-2 text-xs font-bold border border-slate-600">
                    <ArrowLeft size={15} /> Return to Castle
                </button>
            )}
        </div>
    );
};

export default TeaHousePhase;
