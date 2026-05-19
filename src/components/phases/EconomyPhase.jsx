import React, { useState } from 'react';
import { Home, Trash2, Plus, TrendingUp, AlertTriangle, Coins, Shield, Activity } from 'lucide-react';
import ResourcePanel from '../shared/ResourcePanel';
import { t } from '../../modules/translations';
import { CHARACTERS } from '../../data/gameData';
import { getRelationScore, getWaLevel } from '../../modules/profile';

const TILE_SIZE = 40;

const EconomyPhase = ({
    language,
    setPhase,
    resources = { gold: 0, koku: 0, teaLeaves: 0 },
    setResources = () => { },
    conquest = { stability: 100, taxRate: 1.0, captainLevel: 1 },
    setConquest = () => { },
    castle = { buildings: [], grid: [], unlockedSlots: 10 },
    setCastle = () => { },
    placedUnits = [],
    availablePool = [],
    relations = { scores: {} }
}) => {
    const [draggedHero, setDraggedHero] = useState(null);
    const [tradeMultiplier, setTradeMultiplier] = useState(1);
    const [tradeLog, setTradeLog] = useState([]);

    // Only show heroes that were actually recruited (placed during recruitment phase)
    // availablePool contains ALL possible heroes, but placedUnits contains only recruited ones
    const myHeroes = placedUnits.filter(hero => hero && hero.mbti);

    // Debug: log hero pool on mount
    React.useEffect(() => {
        console.log('EconomyPhase - Recruited Heroes (placedUnits):', myHeroes.length, myHeroes);
        console.log('EconomyPhase - Full Pool (availablePool - should be 11):', availablePool.length);
    }, []);

    const addToLog = (message, type = 'info') => {
        const timestamp = new Date().toLocaleTimeString();
        setTradeLog(prev => [...prev, { message, type, timestamp }].slice(-20)); // Keep last 20 entries
    };

    const handleContinueToMap = () => {
        setPhase('conquest_map');
    };

    const handleTeaHouse = () => {
        addToLog("Tea House - Coming Soon!", 'info');
    };

    // Sell Koku for Gold (10 Koku → 5 Gold)
    const handleSellKoku = () => {
        const kokuToSell = 10 * tradeMultiplier;
        const goldGained = 5 * tradeMultiplier;

        if (resources.koku < kokuToSell) {
            addToLog(`Not enough Koku! Need ${kokuToSell} Koku to trade.`, 'error');
            return;
        }

        setResources({
            ...resources,
            koku: resources.koku - kokuToSell,
            gold: resources.gold + goldGained
        });

        addToLog(`Traded ${kokuToSell} Koku for ${goldGained} Gold`, 'success');
    };

    // Increase Tax Rate (more Koku income but reduces stability)
    const handleIncreaseTax = () => {
        const stabilityPenalty = 10;

        if (conquest.stability <= 20) {
            addToLog("Stability too low! Cannot increase taxes further.", 'error');
            return;
        }

        setConquest({
            ...conquest,
            stability: Math.max(0, conquest.stability - stabilityPenalty),
            taxRate: (conquest.taxRate || 1.0) + 0.1
        });

        addToLog(`Tax rate increased! -${stabilityPenalty}% Stability. Koku income will increase next turn.`, 'success');
    };

    // Buy Tea Leaves with Gold (50 Gold → 1 Tea)
    const handleBuyTea = () => {
        const goldCost = 50 * tradeMultiplier;
        const teaGained = 1 * tradeMultiplier;

        if (resources.gold < goldCost) {
            addToLog(`Not enough Gold! Need ${goldCost} Gold to buy tea.`, 'error');
            return;
        }

        setResources({
            ...resources,
            gold: resources.gold - goldCost,
            teaLeaves: resources.teaLeaves + teaGained
        });

        addToLog(`Purchased ${teaGained} Tea Leaf for ${goldCost} Gold`, 'success');
    };

    // Handle dropping a hero onto the castle grid
    const handleDrop = (x, y) => {
        if (!draggedHero) return;

        // Check if already has a house
        const alreadyHoused = castle.buildings.some(b => b.id === draggedHero.mbti);
        if (alreadyHoused) {
            addToLog(`${draggedHero.name} already has a house!`, 'error');
            setDraggedHero(null);
            return;
        }

        // Check if cell is occupied
        const occupied = castle.buildings.some(b => b.x === x && b.y === y);
        if (occupied) {
            addToLog('Cell already occupied!', 'error');
            setDraggedHero(null);
            return;
        }

        // Add house to castle
        setCastle({
            ...castle,
            buildings: [...castle.buildings, {
                type: 'House',
                id: draggedHero.mbti,
                x,
                y
            }]
        });

        addToLog(`Built house for ${draggedHero.name} at (${x}, ${y})`, 'success');
        setDraggedHero(null);
    };

    return (
        <div 
            className="flex-1 flex flex-col bg-slate-900 text-white min-h-0 bg-cover bg-center relative"
            style={{ backgroundImage: `url('${import.meta.env.BASE_URL}castle_bg.png')` }}
        >
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm pointer-events-none"></div>
            <div className="relative z-10 flex-1 flex flex-col h-full">
            {/* Resource Stats HUD */}
            <div className="h-16 bg-black/80 flex items-center px-6 justify-between z-10 border-b border-white/10">
                <div className="flex gap-6 text-white font-mono">
                    <div className="flex items-center gap-2 text-yellow-400">
                        <Coins size={18} /> {resources.gold} Gold
                    </div>
                    <div className="flex items-center gap-2 text-blue-300">
                        <span className="text-xl">🍚</span> {resources.koku} Koku <span className="text-sm text-green-400 font-bold ml-1">(+{Math.floor((conquest.nodes?.filter(n => n.status === 'owned').length || 0) * 10 * (conquest.taxRate || 1.0))} / turn)</span>
                    </div>
                    <div className="flex items-center gap-2 text-green-400">
                        <span className="text-xl">🍵</span> {resources.teaLeaves} Tea
                    </div>
                    <div className="flex items-center gap-2 text-purple-400">
                        <Shield size={18} /> Cap. Lvl {conquest.captainLevel}
                    </div>
                    <div className="flex items-center gap-2 text-red-400">
                        <Activity size={18} /> Stab. {conquest.stability}%
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        className="bg-green-600 hover:bg-green-500 px-4 py-1 rounded text-sm text-white transition-colors"
                        onClick={() => {
                            if (!onEndTurn) return;
                            const { kokuIncome, ownedCount, aiNotifications } = onEndTurn();
                            let msg = `Turn Ended! +${kokuIncome} Koku from ${ownedCount} provinces.`;
                            if (aiNotifications && aiNotifications.length > 0) {
                                msg += ` ${aiNotifications.join(' ')}`;
                            }
                            addToLog(msg, 'success');
                        }}>
                        End Turn
                    </button>
                    <button
                        className="bg-slate-700 hover:bg-slate-600 px-4 py-1 rounded text-sm text-white transition-colors"
                        onClick={() => setPhase('conquest_map')}>
                        Continue to Map
                    </button>
                </div>
            </div>

            {/* Content */}
            {/* Resource Trading Section */}
            <div className="p-6 bg-slate-800 border-b border-slate-700">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-white">Resource Management</h2>

                    {/* Multiplier Selector */}
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 mr-2">Quantity:</span>
                        {[1, 10, 100, 1000].map(mult => (
                            <button
                                key={mult}
                                onClick={() => setTradeMultiplier(mult)}
                                className={`px-3 py-1 rounded text-xs font-bold transition-all ${tradeMultiplier === mult
                                    ? 'bg-blue-600 text-white border-2 border-blue-400'
                                    : 'bg-slate-700 text-gray-300 border-2 border-slate-600 hover:bg-slate-600'
                                    }`}>
                                x{mult}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex gap-4">
                    {/* Trading Buttons */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 max-w-3xl">
                        {/* Sell Koku */}
                        <button
                            onClick={handleSellKoku}
                            disabled={resources.koku < 10 * tradeMultiplier}
                            className={`p-4 rounded-lg border-2 transition-all ${resources.koku >= 10 * tradeMultiplier
                                ? 'bg-blue-900/30 border-blue-500 hover:bg-blue-800/50 cursor-pointer'
                                : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50'
                                }`}>
                            <div className="text-sm text-gray-400 mb-2">Sell Koku</div>
                            <div className="text-xl font-bold text-white mb-2">
                                {10 * tradeMultiplier} 🍚 → {5 * tradeMultiplier} 🪙
                            </div>
                            <div className="text-xs text-gray-500">Trade rice for gold</div>
                        </button>

                        {/* Buy Tea */}
                        <button
                            onClick={handleBuyTea}
                            disabled={resources.gold < 50 * tradeMultiplier}
                            className={`p-4 rounded-lg border-2 transition-all ${resources.gold >= 50 * tradeMultiplier
                                ? 'bg-green-900/30 border-green-500 hover:bg-green-800/50 cursor-pointer'
                                : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50'
                                }`}>
                            <div className="text-sm text-gray-400 mb-2">Buy Tea</div>
                            <div className="text-xl font-bold text-white mb-2">
                                {50 * tradeMultiplier} 🪙 → {1 * tradeMultiplier} 🍵
                            </div>
                            <div className="text-xs text-gray-500">Purchase tea leaves</div>
                        </button>
                    </div>

                    {/* Trade Log */}
                    <div className="w-80 bg-slate-900/50 rounded-lg border-2 border-slate-600 p-3">
                        <h3 className="text-sm font-bold text-gray-300 mb-2">Trade Log</h3>
                        <div className="h-32 overflow-y-auto space-y-1 text-xs font-mono">
                            {tradeLog.length === 0 ? (
                                <div className="text-gray-500 text-center py-4">No trades yet</div>
                            ) : (
                                tradeLog.map((entry, idx) => (
                                    <div
                                        key={idx}
                                        className={`p-1 rounded ${entry.type === 'error' ? 'text-red-400 bg-red-900/20' :
                                            entry.type === 'success' ? 'text-green-400 bg-green-900/20' :
                                                'text-gray-400 bg-slate-800/20'
                                            }`}>
                                        <span className="text-gray-500">[{entry.timestamp}]</span> {entry.message}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Current Status */}
                <div className="mt-4 pt-4 border-t border-slate-700 grid grid-cols-2 gap-4 text-sm max-w-4xl">
                    <div>
                        <span className="text-gray-400">Current Stability:</span>
                        <span className={`ml-2 font-bold ${conquest.stability > 60 ? 'text-green-400' :
                            conquest.stability > 30 ? 'text-yellow-400' : 'text-red-400'
                            }`}>{conquest.stability}%</span>
                    </div>
                    <div>
                        <span className="text-gray-400">Tax Rate:</span>
                        <span className="ml-2 font-bold text-blue-400">{((conquest.taxRate || 1.0) * 100).toFixed(0)}%</span>
                    </div>
                </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
                {/* Sidebar: Unhoused Heroes */}
                <div className="w-64 bg-slate-800 border-r border-slate-700 p-4 overflow-y-auto">
                    <h3 className="text-gray-400 uppercase text-xs font-bold mb-4">
                        Heroes ({myHeroes.length})
                    </h3>
                    {myHeroes.length === 0 ? (
                        <div className="text-gray-500 text-xs text-center py-4">
                            No heroes available.<br />Complete recruitment first.
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-2">
                            {myHeroes.map(hero => {
                                const isHoused = castle.buildings.some(b => b.id === hero.mbti);
                                return (
                                    <div
                                        key={hero.mbti}
                                        draggable
                                        onDragStart={() => setDraggedHero(hero)}
                                        className={`p-2 rounded bg-slate-700 border border-slate-600 cursor-grab active:cursor-grabbing ${isHoused ? 'opacity-50' : 'hover:bg-slate-600'
                                            }`}>
                                        <div className="text-xs font-bold truncate">{hero.name}</div>
                                        <div className="text-[10px] text-gray-400">{hero.mbti}</div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Main: Grid */}
                <div className="flex-1 p-8 bg-slate-900 overflow-auto flex justify-center items-center">
                    <div
                        className="relative bg-green-900/20 border-2 border-slate-700 rounded-lg shadow-2xl"
                        style={{ width: 10 * TILE_SIZE, height: 10 * TILE_SIZE }}
                    >
                        {/* Grid Lines */}
                        <div className="absolute inset-0 grid grid-cols-10 grid-rows-10 pointer-events-none">
                            {Array.from({ length: 100 }).map((_, i) => (
                                <div key={i} className="border border-white/5" />
                            ))}
                        </div>

                        {/* Drop Zones */}
                        {Array.from({ length: 100 }).map((_, i) => {
                            const x = i % 10;
                            const y = Math.floor(i / 10);
                            return (
                                <div
                                    key={i}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={() => handleDrop(x, y)}
                                    className="absolute hover:bg-white/10 transition-colors z-10"
                                    style={{ left: x * TILE_SIZE, top: y * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE }}
                                />
                            );
                        })}

                        {/* Placed Buildings */}
                        {castle.buildings.map((b, i) => {
                            if (b.type === 'House') {
                                const hero = CHARACTERS[b.id];
                                return (
                                    <div
                                        key={i}
                                        className="absolute bg-blue-800 rounded-sm border border-blue-400 flex items-center justify-center text-[8px] overflow-hidden z-20 shadow-md"
                                        style={{ left: b.x * TILE_SIZE + 2, top: b.y * TILE_SIZE + 2, width: TILE_SIZE - 4, height: TILE_SIZE - 4 }}
                                        title={hero.name}
                                    >
                                        {hero.mbti}
                                    </div>
                                );
                            }
                            return null;
                        })}

                        {/* Wa Lines (Visualization) */}
                        <svg className="absolute inset-0 pointer-events-none z-0 opacity-50">
                            {/* Iterating all pairs to draw lines? Too expensive? 
                                 Only draw for adjacent? */}
                            {castle.buildings.map((b1, i) =>
                                castle.buildings.map((b2, j) => {
                                    if (i >= j) return null; // Avoid duplicates
                                    // Check adjacency
                                    const dist = Math.abs(b1.x - b2.x) + Math.abs(b1.y - b2.y);
                                    if (dist === 1) { // Adjacent
                                        const score = getRelationScore(relations, b1.id, b2.id);
                                        const level = getWaLevel(score);
                                        let color = 'gray';
                                        if (level === 'GOOD') color = '#4ade80'; // green-400
                                        if (level === 'BAD') color = '#f87171'; // red-400

                                        return (
                                            <line
                                                key={`${i}-${j}`}
                                                x1={b1.x * TILE_SIZE + TILE_SIZE / 2}
                                                y1={b1.y * TILE_SIZE + TILE_SIZE / 2}
                                                x2={b2.x * TILE_SIZE + TILE_SIZE / 2}
                                                y2={b2.y * TILE_SIZE + TILE_SIZE / 2}
                                                stroke={color}
                                                strokeWidth="2"
                                            />
                                        );
                                    }
                                    return null;
                                })
                            )}
                        </svg>
                    </div>
                </div>
            </div>
            </div>
        </div>
    );
};

export default EconomyPhase;
