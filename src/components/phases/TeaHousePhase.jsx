
import React, { useState } from 'react';
import { Coffee, ArrowLeft, Star, Sparkles } from 'lucide-react';
import { CHARACTERS } from '../../data/gameData';
import { getRelationScore, getRelationKey, getWaLevel } from '../../modules/profile';

const TeaHousePhase = ({
    setPhase,
    availablePool = [],
    placedUnits = [],
    relations,
    setRelations,
    resources,
    setResources
}) => {
    // Show recruited squad first, followed by other heroes
    const squadSet = new Set(placedUnits.map(h => h.mbti));
    const allGuestsMap = new Map();
    [...placedUnits, ...availablePool].forEach(h => {
        if (h?.mbti && !allGuestsMap.has(h.mbti)) {
            allGuestsMap.set(h.mbti, { ...CHARACTERS[h.mbti], ...h });
        }
    });
    // Fallback if entered directly from dev mode
    if (allGuestsMap.size === 0) {
        Object.keys(CHARACTERS)
            .filter(k => k !== 'TRUMP' && k !== 'DROID')
            .forEach(k => allGuestsMap.set(k, { ...CHARACTERS[k], mbti: k }));
    }
    const allGuests = Array.from(allGuestsMap.values());

    const [selectedHeroes, setSelectedHeroes] = useState([]);
    const [isPlaying, setIsPlaying] = useState(false);
    const [result, setResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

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
        if ((resources.teaLeaves || 0) < 1) {
            setErrorMsg("Not enough Tea Leaves! Earn leaves from battles or buy them in the Castle.");
            return;
        }

        setErrorMsg('');
        setResources({ ...resources, teaLeaves: resources.teaLeaves - 1 });
        setIsPlaying(true);
        setResult(null);

        const h1 = selectedHeroes[0].mbti;
        const h2 = selectedHeroes[1].mbti;
        const current = getRelationScore(relations, h1, h2);
        const key = getRelationKey(h1, h2);

        setTimeout(() => {
            const scoreGain = Math.floor(Math.random() * 8) + 15; // +15 to +22 points
            const newScore = Math.min(100, current + scoreGain);

            const newScores = { ...(relations?.scores || {}) };
            newScores[key] = newScore;

            setRelations({ ...(relations || {}), scores: newScores });
            setResult({ scoreGain, newScore, newLevel: getWaLevel(newScore), pairNames: [selectedHeroes[0].name, selectedHeroes[1].name] });
            setIsPlaying(false);
        }, 800);
    };

    const currentRelScore = selectedHeroes.length === 2
        ? getRelationScore(relations, selectedHeroes[0].mbti, selectedHeroes[1].mbti)
        : 0;
    const currentWaLevel = selectedHeroes.length === 2 ? getWaLevel(currentRelScore) : null;

    return (
        <div className="flex-1 flex flex-col bg-slate-900 text-white items-center justify-center p-8 relative overflow-y-auto">
            <h2 className="text-3xl font-serif text-green-400 mb-2 flex items-center gap-3">
                <Coffee size={32} /> The Tea House
            </h2>
            <p className="text-sm text-slate-400 mb-6 text-center max-w-xl">
                Host tea ceremonies to deepen <span className="text-green-400 font-bold">Wa (Harmony)</span> between heroes. Pairs with <span className="text-green-400 font-bold">GOOD Wa (61+)</span> living in adjacent Castle houses gain <span className="text-yellow-300">+12 HP, +4 ATK, +3 DEF</span> in battle!
            </p>

            {errorMsg && (
                <div className="mb-4 px-4 py-2 rounded-lg bg-red-900/60 border border-red-500 text-red-200 text-sm">
                    {errorMsg}
                </div>
            )}

            {!isPlaying && !result && (
                <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Selection Panel */}
                    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
                        <h3 className="text-center mb-4 font-bold text-gray-300">Select 2 Guests</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-2">
                            {allGuests.map(hero => {
                                const isSelected = selectedHeroes.some(h => h.mbti === hero.mbti);
                                const inSquad = squadSet.has(hero.mbti);
                                return (
                                    <button
                                        key={hero.mbti}
                                        onClick={() => toggleHero(hero)}
                                        className={`p-2 rounded border text-left transition-all ${isSelected
                                            ? 'bg-green-800 border-green-400 ring-2 ring-green-400/50'
                                            : inSquad
                                                ? 'bg-blue-950/60 border-blue-500/50 hover:bg-blue-900/60'
                                                : 'bg-slate-700 border-slate-600 hover:bg-slate-600'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-1">
                                            <span className="text-[10px] font-mono text-gray-400">{hero.mbti}</span>
                                            {inSquad && <span className="text-[8px] px-1 rounded bg-blue-600 text-white font-bold">SQUAD</span>}
                                        </div>
                                        <div className="text-xs font-bold truncate mt-0.5">{hero.name}</div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Ceremony Panel */}
                    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 flex flex-col items-center justify-center relative overflow-hidden">
                        {selectedHeroes.length === 2 ? (
                            <>
                                <div className="flex items-center gap-6 mb-6">
                                    <div className="text-center">
                                        <div className="text-4xl mb-2">🍵</div>
                                        <div className="font-bold text-sm">{selectedHeroes[0].name}</div>
                                        <div className="text-xs text-slate-400 font-mono">{selectedHeroes[0].mbti}</div>
                                    </div>
                                    <div className="text-green-400 font-serif italic text-xl">&amp;</div>
                                    <div className="text-center">
                                        <div className="text-4xl mb-2">🍵</div>
                                        <div className="font-bold text-sm">{selectedHeroes[1].name}</div>
                                        <div className="text-xs text-slate-400 font-mono">{selectedHeroes[1].mbti}</div>
                                    </div>
                                </div>

                                <div className="bg-black/40 px-6 py-3 rounded-full mb-6 flex items-center gap-3">
                                    <span>Current Wa:</span>
                                    <span className={`font-bold text-lg ${currentWaLevel === 'GOOD' ? 'text-green-400' : currentWaLevel === 'BAD' ? 'text-red-400' : 'text-yellow-300'}`}>
                                        {currentRelScore}/100 ({currentWaLevel})
                                    </span>
                                </div>

                                <button
                                    onClick={handleStartCeremony}
                                    disabled={(resources.teaLeaves || 0) < 1 || currentRelScore >= 100}
                                    className="bg-green-700 hover:bg-green-600 disabled:bg-slate-700 disabled:text-slate-500 text-white px-8 py-4 rounded-full font-bold text-lg shadow-lg shadow-green-900/50 transition-transform hover:scale-105 flex items-center gap-2">
                                    <Sparkles size={20} /> {currentRelScore >= 100 ? 'Max Harmony Reached' : 'Begin Ceremony (1 Leaf)'}
                                </button>
                                <div className="mt-4 text-sm text-gray-300">🍵 Leaves Available: <b className="text-green-400">{resources.teaLeaves}</b></div>
                            </>
                        ) : (
                            <div className="text-gray-400 italic text-center">
                                Select 2 heroes from the left to share matcha...
                                <div className="mt-3 text-sm not-italic text-gray-300">🍵 Leaves Available: <b className="text-green-400">{resources.teaLeaves}</b></div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {isPlaying && (
                <div className="animate-pulse flex flex-col items-center">
                    <div className="text-6xl mb-4">🍵</div>
                    <div className="text-green-300 font-serif text-xl">Whisking the matcha...</div>
                </div>
            )}

            {result && (
                <div className="bg-slate-800 p-8 rounded-2xl border border-green-500/50 text-center animate-in zoom-in max-w-md w-full">
                    <Star size={48} className="text-yellow-400 mx-auto mb-4 animate-bounce" />
                    <h3 className="text-2xl font-bold mb-2">Ceremony Complete!</h3>
                    <p className="text-gray-300 mb-2">
                        {result.pairNames[0]} &amp; {result.pairNames[1]} deepened their bond by <span className="text-green-400 font-bold">+{result.scoreGain}</span>!
                    </p>
                    <p className="text-sm text-slate-300 mb-6">
                        New Wa Score: <span className={`font-bold ${result.newLevel === 'GOOD' ? 'text-green-400' : 'text-yellow-300'}`}>{result.newScore}/100 ({result.newLevel})</span>
                    </p>
                    <div className="flex flex-col gap-3 items-center">
                        <button
                            onClick={() => { setResult(null); }}
                            className="bg-green-700 hover:bg-green-600 px-6 py-2 rounded-full font-bold">
                            Host Another Ceremony
                        </button>
                        <button
                            onClick={() => setPhase('economy')}
                            className="text-sm text-gray-300 hover:text-white underline">
                            Return to Castle
                        </button>
                    </div>
                </div>
            )}

            {!isPlaying && !result && (
                <button onClick={() => setPhase('economy')} className="absolute top-6 left-6 px-4 py-2 bg-slate-800 rounded-full hover:bg-slate-700 transition-colors flex items-center gap-2 text-sm font-bold border border-slate-600">
                    <ArrowLeft size={16} /> Return to Castle
                </button>
            )}
        </div>
    );
};

export default TeaHousePhase;
