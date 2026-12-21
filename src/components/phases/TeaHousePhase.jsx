import React, { useState } from 'react';
import { Coffee, ArrowLeft, Star, Sparkles } from 'lucide-react';
import { CHARACTERS, PLAYABLE_HERO_KEYS } from '../../data/gameData';
import { getRelationScore, getRelationKey, getWaLevel } from '../../modules/profile';
import { grantHeroExp } from '../../modules/economy';
import { getHeroName } from '../../modules/translations.js';
import { getPersonalityBadge, getTeaBanter, getShortHeroName } from '../../data/kidFriendly.js';
import { triggerSound } from '../../utils/battleUtils.js';
import { SamuraiSprite, TeaRoomScene } from '../SamuraiArt.jsx';

const TEA_BLENDS = [
    {
        id: 'matcha',
        name: 'Matcha of Harmony', jaName: '和の極上抹茶',
        icon: '🍵', cost: 1, waGain: 20, prestige: 18, exp: 0, stability: 0,
        desc: '+20 Friendship & +18 ✨ Sparkles',
        jaDesc: '絆+20・威信+18✨'
    },
    {
        id: 'sencha',
        name: 'Sencha of Wisdom', jaName: '知恵の薫り煎茶',
        icon: '🌿', cost: 1, waGain: 14, prestige: 12, exp: 35, stability: 0,
        desc: '+14 Friendship, +35 ⭐ EXP each & +12 ✨',
        jaDesc: '絆+14・両名に経験値+35⭐・威信+12✨'
    },
    {
        id: 'gyokuro',
        name: 'Golden Gyokuro', jaName: '黄金の特選玉露',
        icon: '✨', cost: 2, waGain: 30, prestige: 45, exp: 20, stability: 8,
        desc: '+30 Friendship, +45 ✨, +20 EXP & +8% 😊 Happy',
        jaDesc: '絆+30・威信+45✨・経験値+20・民心+8%'
    }
];

const TeaHousePhase = ({
    language = 'en',
    setPhase,
    availablePool = [],
    placedUnits = [],
    relations,
    setRelations,
    resources,
    setResources,
    setConquest,
    heroStats = {},
    setHeroStats
}) => {
    const isJa = language === 'ja';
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
    const [selectedBlendId, setSelectedBlendId] = useState(TEA_BLENDS[0].id);
    const [showAllClan, setShowAllClan] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [result, setResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

    const selectedBlend = TEA_BLENDS.find(b => b.id === selectedBlendId) || TEA_BLENDS[0];
    const getBlendName = (b) => (isJa ? b.jaName : b.name);
    const getBlendDesc = (b) => (isJa ? b.jaDesc : b.desc);

    const visibleGuests = showAllClan || placedUnits.length === 0
        ? allGuests
        : allGuests.filter(h => squadSet.has(h.mbti));

    const toggleHero = (hero) => {
        triggerSound('click');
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
            setErrorMsg(isJa
                ? `茶葉が${selectedBlend.cost}🍵必要です。城下町の茶畑で収穫するか、商いで仕入れてください。`
                : `Need ${selectedBlend.cost} Tea Leaf(ves)! Pick leaves at your Tea Garden or buy at the Market.`);
            return;
        }

        triggerSound('cozy');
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

            triggerSound('heal');
            setResult({
                blend,
                scoreGain: newScore - current,
                newScore,
                newLevel: getWaLevel(newScore),
                pair: [h1Obj, h2Obj],
                banter: getTeaBanter(h1Obj, h2Obj, language),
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
        <div className="flex-1 flex flex-col bg-gradient-to-b from-stone-950 via-amber-950/35 to-slate-950 text-white items-center p-3 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] relative overflow-y-auto">
            <div className="w-full max-w-4xl flex flex-col items-center my-auto">
            {!isPlaying && !result && (
                <div className="w-full flex justify-start mb-2">
                    <button onClick={() => setPhase('economy')} className="px-3.5 py-1.5 bg-slate-800/90 rounded-full hover:bg-slate-700 transition-colors flex items-center gap-1.5 text-xs font-bold border border-slate-600">
                        <ArrowLeft size={14} /> {isJa ? '城下町へ戻る' : 'Back to Village'}
                    </button>
                </div>
            )}
            <h2 className="text-2xl sm:text-3xl font-black text-amber-200 mb-1 flex items-center gap-2.5">
                <Coffee size={24} className="text-emerald-400" /> {isJa ? '茶室' : 'The Cozy Tea House'}
            </h2>
            <p className="text-xs sm:text-sm text-amber-100/80 mb-3 sm:mb-4 text-center max-w-xl">
                {isJa ? (
                    <>2名の武将で茶を囲み <b className="text-emerald-300">絆 61以上</b> にすると <b className="text-yellow-300">🤝 連携攻撃</b> が発動！帰順勧告用の <b className="text-pink-300">✨ 威信</b> も獲得できます。</>
                ) : (
                    <>Share tea so two heroes reach <b className="text-emerald-300">61+ Friendship</b> and unlock <b className="text-yellow-300">🤝 Team Combo Attacks</b> in battle — plus earn <b className="text-pink-300">✨ Sparkles</b> to invite castles peacefully!</>
                )}
            </p>

            {errorMsg && (
                <div className="mb-3 px-4 py-2 rounded-lg bg-red-900/70 border border-red-400 text-red-100 text-xs font-bold">
                    {errorMsg}
                </div>
            )}

            {/* LIVE COZY TATAMI TEA ROOM SCENE */}
            <div className="w-full max-w-4xl mb-4">
                <TeaRoomScene
                    hero1={result ? result.pair[0] : selectedHeroes[0]}
                    hero2={result ? result.pair[1] : selectedHeroes[1]}
                    banter={result ? result.banter : null}
                    isWhisking={isPlaying}
                    blendIcon={selectedBlend.icon}
                    language={language}
                />
            </div>

            {!isPlaying && !result && (
                <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Selection Panel */}
                    <div className="bg-slate-900/90 p-4 rounded-2xl border border-amber-500/30">
                        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                            <h3 className="font-bold text-amber-200 text-sm">
                                {isJa ? '1. 茶会に招く武将を2名選択' : '1. Pick 2 Buddies'}
                            </h3>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-pink-300 font-mono">✨ {resources.socialCapital || 0} · 🍵 {resources.teaLeaves}</span>
                                {placedUnits.length > 0 && (
                                    <button
                                        onClick={() => setShowAllClan(!showAllClan)}
                                        className="text-[10px] px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold"
                                    >
                                        {showAllClan
                                            ? (isJa ? '出陣部隊（5）' : 'My Team (5)')
                                            : (isJa ? `全武将（${allGuests.length}）` : `All Heroes (${allGuests.length})`)}
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                            {visibleGuests.map(hero => {
                                const isSelected = selectedHeroes.some(h => h.mbti === hero.mbti);
                                const firstSel = selectedHeroes.length === 1 && !isSelected ? selectedHeroes[0] : null;
                                const pairWa = firstSel ? getRelationScore(relations, firstSel.mbti, hero.mbti) : null;
                                const pairLv = pairWa !== null ? getWaLevel(pairWa) : null;
                                const bestSquadWa = !firstSel && placedUnits.length > 1
                                    ? Math.max(...placedUnits.filter(p => p.mbti !== hero.mbti).map(p => getRelationScore(relations, hero.mbti, p.mbti)), 0)
                                    : null;
                                const badge = getPersonalityBadge(hero.mbti, language);
                                return (
                                    <button
                                        key={hero.mbti}
                                        onClick={() => toggleHero(hero)}
                                        className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 ${isSelected
                                            ? 'bg-emerald-800/85 border-emerald-300 ring-2 ring-emerald-400/50'
                                            : 'bg-slate-800/90 border-slate-700 hover:border-amber-400/60'
                                        }`}
                                    >
                                        <SamuraiSprite role={hero.role} heroKey={hero.mbti} isPlayer={true} size={34} />
                                        <div className="min-w-0 flex-1">
                                            <div className="text-xs font-bold text-white truncate">{getShortHeroName(hero.mbti, hero.name, language)}</div>
                                            <div className="text-[9px] text-amber-200/80 truncate">{badge.icon} {badge.label}</div>
                                            {pairWa !== null ? (
                                                <div className={`text-[10px] font-bold font-mono ${pairLv === 'GOOD' ? 'text-emerald-300' : pairLv === 'BAD' ? 'text-red-300' : 'text-amber-300'}`}>
                                                    ❤️ {pairWa}/100 {pairWa >= 61 ? '🤝' : ''}
                                                </div>
                                            ) : bestSquadWa !== null && (
                                                <div className={`text-[9px] font-mono ${bestSquadWa >= 61 ? 'text-emerald-300' : 'text-slate-400'}`}>
                                                    {isJa ? '最高絆' : 'Best'} ❤️ {bestSquadWa}/100
                                                </div>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Blend & Ceremony Panel */}
                    <div className="bg-slate-900/90 p-4 rounded-2xl border border-amber-500/30 flex flex-col justify-between gap-3">
                        <div>
                            <h3 className="font-bold text-amber-200 text-sm mb-2">
                                {isJa ? '2. 振る舞う銘茶を選択' : '2. Pick a Tasty Tea Blend'}
                            </h3>
                            <div className="grid grid-cols-1 gap-2">
                                {TEA_BLENDS.map(b => (
                                    <button
                                        key={b.id}
                                        onClick={() => { triggerSound('click'); setSelectedBlendId(b.id); }}
                                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${selectedBlend.id === b.id
                                            ? 'bg-emerald-900/70 border-emerald-400'
                                            : 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                                        }`}
                                    >
                                        <div>
                                            <div className="text-xs font-bold text-white">{b.icon} {getBlendName(b)}</div>
                                            <div className="text-[11px] text-emerald-300">{getBlendDesc(b)}</div>
                                        </div>
                                        <span className="text-xs font-mono text-green-300 font-bold shrink-0 ml-2">{b.cost} 🍵</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="border-t border-slate-700 pt-3 flex flex-col items-center">
                            {selectedHeroes.length === 2 ? (
                                <>
                                    <div className="bg-black/45 px-4 py-1.5 rounded-full mb-3 text-xs">
                                        {isJa ? '❤️ 2名の絆：' : '❤️ Friendship: '}
                                        <span className={`font-black ${currentWaLevel === 'GOOD' ? 'text-emerald-400' : currentWaLevel === 'BAD' ? 'text-red-400' : 'text-amber-300'}`}>{currentRelScore}/100</span>
                                        {currentRelScore >= 61
                                            ? <span className="text-emerald-300 ml-1.5 font-bold">{isJa ? '・🤝 連携攻撃 発動可' : '· 🤝 Team Combo Ready!'}</span>
                                            : <span className="text-slate-400 ml-1.5">{isJa ? '（61以上で連携攻撃解放）' : '(61+ unlocks Team Combo!)'}</span>}
                                    </div>
                                    <button
                                        onClick={handleStartCeremony}
                                        disabled={(resources.teaLeaves || 0) < selectedBlend.cost}
                                        className="bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 text-black px-7 py-2.5 rounded-full font-black text-sm shadow-lg transition-transform hover:scale-105 flex items-center gap-2">
                                        <Sparkles size={17} /> {isJa ? `${getBlendName(selectedBlend)}を点てる（${selectedBlend.cost} 🍵）` : `Serve ${getBlendName(selectedBlend)} (${selectedBlend.cost} 🍵)`}
                                    </button>
                                </>
                            ) : (
                                <div className="text-amber-200/70 italic text-xs text-center py-3">
                                    {isJa ? '左の一覧から武将を2名選択してください。' : 'Tap 2 heroes on the left to invite them into the tatami room!'}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {isPlaying && (
                <div className="animate-pulse text-amber-200 font-black text-lg py-3">
                    {isJa ? `✨ ${getBlendName(selectedBlend)}を点て、茶菓子を添えています…` : `✨ Whisking ${getBlendName(selectedBlend)} & serving dango sweets...`}
                </div>
            )}

            {result && (
                <div className="bg-slate-900/95 p-5 rounded-2xl border-2 border-emerald-400/50 text-center max-w-lg w-full space-y-3 shadow-2xl">
                    <div className="flex items-center justify-center gap-2 text-xl font-black text-amber-300">
                        <Star size={24} className="text-yellow-400 animate-bounce" /> {isJa ? `${getBlendName(result.blend)}・盛況！` : `${getBlendName(result.blend)} Complete!`}
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 text-xs font-mono">
                        <span className="bg-emerald-950/80 border border-emerald-400/50 px-3 py-1 rounded-full text-emerald-300 font-bold">
                            {isJa
                                ? `❤️ 絆 ${result.newScore}/100 ${result.newScore >= 61 ? '🤝 連携攻撃解放！' : ''}`
                                : `❤️ Friendship ${result.newScore}/100 ${result.newScore >= 61 ? '🤝 COMBO UNLOCKED!' : ''}`}
                        </span>
                        <span className="bg-pink-950/80 border border-pink-400/50 px-3 py-1 rounded-full text-pink-300 font-bold">
                            +{result.blend.prestige} ✨{isJa ? ' 威信' : ' Sparkles'}
                        </span>
                        {result.blend.exp > 0 && (
                            <span className="bg-purple-950/80 border border-purple-400/50 px-3 py-1 rounded-full text-purple-300 font-bold">
                                +{result.blend.exp} ⭐ {isJa ? '経験値' : 'EXP each'}
                            </span>
                        )}
                        {result.blend.stability > 0 && (
                            <span className="bg-amber-950/80 border border-amber-400/50 px-3 py-1 rounded-full text-amber-300 font-bold">
                                +{result.blend.stability}% 😊 {isJa ? '民心' : 'Happy'}
                            </span>
                        )}
                    </div>
                    {result.levelUps && result.levelUps.length > 0 && (
                        <div className="text-xs text-amber-300 font-black animate-pulse">
                            🎉 {isJa ? 'レベルアップ：' : 'LEVEL UP: '}
                            {result.levelUps.map(l => `${getHeroName(l.mbti, language)} Lv.${l.newLevel}！`).join(' · ')}
                        </div>
                    )}
                    <div className="flex justify-center gap-3 pt-1">
                        <button onClick={() => setResult(null)} className="bg-emerald-600 hover:bg-emerald-500 px-5 py-2 rounded-full font-bold text-sm text-white">
                            {isJa ? 'もう一服点てる' : 'Serve Another Cup!'}
                        </button>
                        <button onClick={() => setPhase('economy')} className="bg-slate-700 hover:bg-slate-600 px-5 py-2 rounded-full font-bold text-sm text-white">
                            {isJa ? '城下町へ戻る' : 'Back to Village'}
                        </button>
                    </div>
                </div>
            )}

            </div>
        </div>
    );
};

export default TeaHousePhase;
