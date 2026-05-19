
import React, { useState } from 'react';
import { Coffee, ArrowLeft, Star, Sparkles } from 'lucide-react';
import { CHARACTERS } from '../../data/gameData';
import { getRelationScore } from '../../modules/profile';

const TeaHousePhase = ({
    setPhase,
    availablePool,
    placedUnits = [],
    relations,
    setRelations,
    resources,
    setResources
}) => {
    // Combine placedUnits and availablePool, removing duplicates just in case
    const allGuestsMap = new Map();
    [...placedUnits, ...availablePool].forEach(h => {
        if (!allGuestsMap.has(h.mbti)) {
            allGuestsMap.set(h.mbti, h);
        }
    });
    const allGuests = Array.from(allGuestsMap.values());
    const [selectedHeroes, setSelectedHeroes] = useState([]);
    const [isPlaying, setIsPlaying] = useState(false);
    const [result, setResult] = useState(null);

    const toggleHero = (hero) => {
        if (selectedHeroes.some(h => h.mbti === hero.mbti)) {
            setSelectedHeroes(selectedHeroes.filter(h => h.mbti !== hero.mbti));
        } else {
            if (selectedHeroes.length < 2) {
                setSelectedHeroes([...selectedHeroes, hero]);
            }
        }
    };

    const handleStartCeremony = () => {
        if (resources.teaLeaves < 1) {
            alert("Not enough Tea Leaves!");
            return;
        }

        setResources({ ...resources, teaLeaves: resources.teaLeaves - 1 });
        setIsPlaying(true);
        setResult(null);

        // Simulating Mini-game for now (Success based on MBTI compatibility?)
        setTimeout(() => {
            const scoreGain = Math.floor(Math.random() * 10) + 5; // 5-15 points

            // Update relations
            const h1 = selectedHeroes[0].mbti;
            const h2 = selectedHeroes[1].mbti;
            const key = `${h1}_${h2}`; // Just use one key convention for simplicty, map handles both?
            // Actually profile.js helper handles read, but we need to write.
            // Let's standardise key: Alphabetical order? Or bi-directional?
            // Let's use bi-directional write to be safe or profile module update

            const newScores = { ...relations.scores };
            const current = newScores[key] || 0;
            newScores[key] = Math.min(100, current + scoreGain);
            // Also set reverse for consistency if needed, but getRelationScore handles it.

            setRelations({ ...relations, scores: newScores });

            setResult({ scoreGain });
            setIsPlaying(false);
        }, 2000);
    };

    const currentRelScore = selectedHeroes.length === 2
        ? getRelationScore(relations, selectedHeroes[0].mbti, selectedHeroes[1].mbti)
        : 0;

    return (
        <div className="flex-1 flex flex-col bg-slate-900 text-white items-center justify-center p-8">
            <h2 className="text-3xl font-serif text-green-400 mb-8 flex items-center gap-3">
                <Coffee size={32} /> The Tea House
            </h2>

            {!isPlaying && !result && (
                <div className="w-full max-w-4xl grid grid-cols-2 gap-8">
                    {/* Selection Panel */}
                    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
                        <h3 className="text-center mb-4 font-bold text-gray-400">Select 2 Guests</h3>
                        <div className="grid grid-cols-4 gap-2 h-64 overflow-y-auto pr-2">
                            {allGuests.map(hero => {
                                const isSelected = selectedHeroes.some(h => h.mbti === hero.mbti);
                                return (
                                    <button
                                        key={hero.mbti}
                                        onClick={() => toggleHero(hero)}
                                        className={`p-2 rounded border transition-all ${isSelected ? 'bg-green-800 border-green-500 scale-105' : 'bg-slate-700 border-slate-600 hover:bg-slate-600'}`}
                                    >
                                        <div className="text-xs font-bold truncate">{hero.name}</div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Ceremony Panel */}
                    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 flex flex-col items-center justify-center relative overflow-hidden">
                        {selectedHeroes.length === 2 ? (
                            <>
                                <div className="flex items-center gap-8 mb-6">
                                    <div className="text-center">
                                        <div className="text-4xl mb-2">👤</div>
                                        <div className="font-bold">{selectedHeroes[0].name}</div>
                                    </div>
                                    <div className="text-green-500 font-serif italic">vs</div>
                                    <div className="text-center">
                                        <div className="text-4xl mb-2">👤</div>
                                        <div className="font-bold">{selectedHeroes[1].name}</div>
                                    </div>
                                </div>

                                <div className="bg-black/30 px-6 py-3 rounded-full mb-8">
                                    Current Wa: <span className="text-green-400 font-bold">{currentRelScore}</span>
                                </div>

                                <button
                                    onClick={handleStartCeremony}
                                    className="bg-green-700 hover:bg-green-600 text-white px-8 py-4 rounded-full font-bold text-lg shadow-lg shadow-green-900/50 transition-transform hover:scale-105 flex items-center gap-2">
                                    <Sparkles size={20} /> Begin Ceremony (1 Leaf)
                                </button>
                                <div className="mt-4 text-sm text-gray-400">Leaves Available: {resources.teaLeaves}</div>
                            </>
                        ) : (
                            <div className="text-gray-500 italic">Select guests to begin...</div>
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
                <div className="bg-slate-800 p-8 rounded-2xl border border-green-500/50 text-center animate-in zoom-in">
                    <Star size={48} className="text-yellow-400 mx-auto mb-4 animate-bounce" />
                    <h3 className="text-2xl font-bold mb-2">Ceremony Complete!</h3>
                    <p className="text-gray-300 mb-6">Relationships deepened by <span className="text-green-400 font-bold">+{result.scoreGain}</span> points.</p>
                    <button
                        onClick={() => { setSelectedHeroes([]); setResult(null); }}
                        className="bg-slate-700 hover:bg-slate-600 px-6 py-2 rounded-full">
                        Another Ceremony
                    </button>
                    <button
                        onClick={() => setPhase('economy')}
                        className="block mt-4 text-sm text-gray-500 hover:text-white underline">
                        Return to Castle
                    </button>
                </div>
            )}

            {!isPlaying && !result && (
                <button onClick={() => setPhase('economy')} className="absolute top-8 left-8 p-3 bg-slate-800 rounded-full hover:bg-slate-700 transition-colors">
                    <ArrowLeft />
                </button>
            )}
        </div>
    );
};

export default TeaHousePhase;
