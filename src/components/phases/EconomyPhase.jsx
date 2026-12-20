import React, { useState } from 'react';
import { Home, Trash2, TrendingUp, TrendingDown, Coins, Shield, Activity, Coffee, Sparkles, Users } from 'lucide-react';
import { CHARACTERS } from '../../data/gameData';
import { getRelationScore, getWaLevel } from '../../modules/profile';
import { BUILDING_COSTS, calculateTurnIncome, computeCastleAdjacencyBonuses, getExpForNextLevel } from '../../modules/economy';

const TILE_SIZE = 40;

const EconomyPhase = ({
    language,
    setPhase,
    resources = { gold: 0, koku: 0, teaLeaves: 0 },
    setResources = () => { },
    conquest = { stability: 100, taxRate: 1.0, captainLevel: 1, nodes: [] },
    setConquest = () => { },
    castle = { buildings: [], grid: [], unlockedSlots: 10 },
    setCastle = () => { },
    placedUnits = [],
    availablePool = [],
    relations = { scores: {} },
    heroStats = {},
    onEndTurn,
    startRecruit
}) => {
    const [draggedHero, setDraggedHero] = useState(null);
    const [selectedPlacement, setSelectedPlacement] = useState(null); // { type: 'House', hero } or { type: 'Shrine' }
    const [tradeMultiplier, setTradeMultiplier] = useState(1);
    const [tradeLog, setTradeLog] = useState([]);

    const myHeroes = placedUnits.filter(hero => hero && hero.mbti);
    const incomePreview = calculateTurnIncome(conquest, castle);
    const adjacencyBonuses = computeCastleAdjacencyBonuses(castle, relations);

    const addToLog = (message, type = 'info') => {
        const timestamp = new Date().toLocaleTimeString();
        setTradeLog(prev => [...prev, { message, type, timestamp }].slice(-20));
    };

    // Sell Koku for Gold (10 Koku → 5 Gold)
    const handleSellKoku = () => {
        const kokuToSell = 10 * tradeMultiplier;
        const goldGained = 5 * tradeMultiplier;

        if (resources.koku < kokuToSell) {
            addToLog(`Not enough Koku! Need ${kokuToSell} Koku.`, 'error');
            return;
        }

        setResources({
            ...resources,
            koku: resources.koku - kokuToSell,
            gold: resources.gold + goldGained
        });

        addToLog(`Traded ${kokuToSell} Koku for ${goldGained} Gold`, 'success');
    };

    // Buy Tea Leaves with Gold (30 Gold → 1 Tea)
    const handleBuyTea = () => {
        const goldCost = 30 * tradeMultiplier;
        const teaGained = 1 * tradeMultiplier;

        if (resources.gold < goldCost) {
            addToLog(`Not enough Gold! Need ${goldCost} Gold.`, 'error');
            return;
        }

        setResources({
            ...resources,
            gold: resources.gold - goldCost,
            teaLeaves: resources.teaLeaves + teaGained
        });

        addToLog(`Purchased ${teaGained} Tea Leaf for ${goldCost} Gold`, 'success');
    };

    const handleIncreaseTax = () => {
        const currentTaxRate = conquest.taxRate || 1.0;
        if (currentTaxRate >= 2.0) {
            addToLog("Tax rate already at maximum (200%)!", 'error');
            return;
        }
        if (conquest.stability <= 20) {
            addToLog("Stability too low to raise taxes!", 'error');
            return;
        }
        const nextTax = Math.min(2.0, Math.round((currentTaxRate + 0.1) * 10) / 10);
        setConquest({
            ...conquest,
            stability: Math.max(0, conquest.stability - 10),
            taxRate: nextTax
        });
        addToLog(`Tax increased to ${Math.round(nextTax * 100)}% (-10% Stability)`, 'success');
    };

    const handleLowerTax = () => {
        const currentTaxRate = conquest.taxRate || 1.0;
        if (currentTaxRate <= 0.5) {
            addToLog("Tax rate already at minimum (50%)!", 'error');
            return;
        }
        const nextTax = Math.max(0.5, Math.round((currentTaxRate - 0.1) * 10) / 10);
        setConquest({
            ...conquest,
            stability: Math.min(100, conquest.stability + 5),
            taxRate: nextTax
        });
        addToLog(`Tax lowered to ${Math.round(nextTax * 100)}% (+5% Stability)`, 'success');
    };

    // Place a hero house or shrine on (x, y)
    const placeOnGrid = (x, y, placementItem) => {
        if (!placementItem) return;

        const occupied = castle.buildings.some(b => b.x === x && b.y === y);
        if (occupied) {
            addToLog('Cell already occupied! Click an existing building to remove it.', 'error');
            return;
        }

        if (placementItem.type === 'Shrine') {
            const cost = BUILDING_COSTS.Shrine;
            if (resources.gold < cost.gold || resources.koku < cost.koku) {
                addToLog(`Shrine costs ${cost.gold} Gold & ${cost.koku} Koku!`, 'error');
                return;
            }
            setResources({
                ...resources,
                gold: resources.gold - cost.gold,
                koku: resources.koku - cost.koku
            });
            setCastle({
                ...castle,
                buildings: [...castle.buildings, {
                    type: 'Shrine',
                    id: `shrine_${Date.now()}`,
                    x,
                    y
                }]
            });
            addToLog(`Built Shrine at (${x}, ${y})! (+10% Koku, +5% Gold, buffs adjacent houses)`, 'success');
            setSelectedPlacement(null);
            return;
        }

        const hero = placementItem.hero;
        if (!hero) return;

        const alreadyHoused = castle.buildings.some(b => b.type === 'House' && b.id === hero.mbti);
        if (alreadyHoused) {
            // Relocate existing house
            setCastle({
                ...castle,
                buildings: castle.buildings.map(b => (b.type === 'House' && b.id === hero.mbti) ? { ...b, x, y } : b)
            });
            addToLog(`Relocated ${hero.name}'s house to (${x}, ${y})`, 'success');
        } else {
            setCastle({
                ...castle,
                buildings: [...castle.buildings, {
                    type: 'House',
                    id: hero.mbti,
                    x,
                    y
                }]
            });
            addToLog(`Built house for ${hero.name} at (${x}, ${y})`, 'success');
        }
        setSelectedPlacement(null);
        setDraggedHero(null);
    };

    const handleDrop = (x, y) => {
        if (!draggedHero) return;
        placeOnGrid(x, y, { type: 'House', hero: draggedHero });
    };

    const handleRemoveBuilding = (building) => {
        setCastle({
            ...castle,
            buildings: castle.buildings.filter(b => !(b.x === building.x && b.y === building.y))
        });
        if (building.type === 'House') {
            const heroName = CHARACTERS[building.id]?.name || building.id;
            addToLog(`Removed ${heroName}'s house. You can place it elsewhere.`, 'info');
        } else {
            addToLog(`Demolished Shrine at (${building.x}, ${building.y}).`, 'info');
        }
    };

    return (
        <div
            className="flex-1 flex flex-col bg-slate-900 text-white min-h-0 bg-cover bg-center relative"
            style={{ backgroundImage: `url('${import.meta.env.BASE_URL}castle_bg.png')` }}
        >
            <div className="absolute inset-0 bg-black/55 backdrop-blur-sm pointer-events-none"></div>
            <div className="relative z-10 flex-1 flex flex-col h-full min-h-0">
                {/* Resource Stats HUD */}
                <div className="min-h-16 py-2 bg-black/85 flex flex-wrap items-center px-6 justify-between gap-3 z-10 border-b border-white/10 shrink-0">
                    <div className="flex flex-wrap gap-5 text-white font-mono text-sm">
                        <div className="flex items-center gap-1.5 text-yellow-400">
                            <Coins size={16} /> {resources.gold} Gold
                            <span className="text-xs text-yellow-300/80">(+{incomePreview.goldIncome}/t)</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-blue-300">
                            <span>🍚</span> {resources.koku} Koku
                            <span className="text-xs text-green-400 font-bold">(+{incomePreview.kokuIncome}/t)</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-green-400">
                            <span>🍵</span> {resources.teaLeaves} Tea
                        </div>
                        <div className="flex items-center gap-1.5 text-purple-400">
                            <Shield size={16} /> Cap. Lv.{conquest.captainLevel || 1}
                        </div>
                        <div className="flex items-center gap-1.5 text-red-400">
                            <Activity size={16} /> Stab. {conquest.stability}%
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            className="bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 rounded text-xs font-bold text-white transition-colors flex items-center gap-1.5"
                            onClick={() => setPhase('tea_house')}>
                            <Coffee size={14} /> Tea House ({resources.teaLeaves} 🍵)
                        </button>
                        {startRecruit && (
                            <button
                                className="bg-amber-700 hover:bg-amber-600 px-3 py-1.5 rounded text-xs font-bold text-white transition-colors flex items-center gap-1.5"
                                onClick={startRecruit}>
                                <Users size={14} /> War Council
                            </button>
                        )}
                        <button
                            className="bg-green-600 hover:bg-green-500 px-3 py-1.5 rounded text-xs font-bold text-white transition-colors"
                            onClick={() => {
                                if (!onEndTurn) return;
                                const { kokuIncome, goldIncome = 0, ownedCount, aiNotifications } = onEndTurn();
                                let msg = `Turn Ended! +${kokuIncome} Koku, +${goldIncome} Gold from ${ownedCount} provinces.`;
                                if (aiNotifications && aiNotifications.length > 0) {
                                    msg += ` ${aiNotifications.join(' ')}`;
                                }
                                addToLog(msg, 'success');
                            }}>
                            End Turn
                        </button>
                        <button
                            className="bg-blue-600 hover:bg-blue-500 px-4 py-1.5 rounded text-xs font-bold text-white transition-colors shadow-md"
                            onClick={() => setPhase('conquest_map')}>
                            Continue to Map →
                        </button>
                    </div>
                </div>

                {/* Resource Trading & Tax Section */}
                <div className="px-6 py-4 bg-slate-800/90 border-b border-slate-700 shrink-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <h2 className="text-lg font-bold text-white">Castle Economy &amp; Trade</h2>

                        <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-400">Quantity:</span>
                            {[1, 5, 10, 50].map(mult => (
                                <button
                                    key={mult}
                                    onClick={() => setTradeMultiplier(mult)}
                                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${tradeMultiplier === mult
                                        ? 'bg-blue-600 text-white border border-blue-400'
                                        : 'bg-slate-700 text-gray-300 border border-slate-600 hover:bg-slate-600'
                                        }`}>
                                    x{mult}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-col lg:flex-row gap-4">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
                            {/* Sell Koku */}
                            <button
                                onClick={handleSellKoku}
                                disabled={resources.koku < 10 * tradeMultiplier}
                                className={`p-3 rounded-lg border transition-all text-left ${resources.koku >= 10 * tradeMultiplier
                                    ? 'bg-blue-900/30 border-blue-500 hover:bg-blue-800/50 cursor-pointer'
                                    : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50'
                                    }`}>
                                <div className="text-xs text-gray-400">Sell Koku</div>
                                <div className="text-sm font-bold text-white mt-1">
                                    {10 * tradeMultiplier} 🍚 → {5 * tradeMultiplier} 🪙
                                </div>
                            </button>

                            {/* Buy Tea */}
                            <button
                                onClick={handleBuyTea}
                                disabled={resources.gold < 30 * tradeMultiplier}
                                className={`p-3 rounded-lg border transition-all text-left ${resources.gold >= 30 * tradeMultiplier
                                    ? 'bg-green-900/30 border-green-500 hover:bg-green-800/50 cursor-pointer'
                                    : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50'
                                    }`}>
                                <div className="text-xs text-gray-400">Buy Tea</div>
                                <div className="text-sm font-bold text-white mt-1">
                                    {30 * tradeMultiplier} 🪙 → {1 * tradeMultiplier} 🍵
                                </div>
                            </button>

                            {/* Tax+ */}
                            <button
                                onClick={handleIncreaseTax}
                                disabled={conquest.stability <= 20 || (conquest.taxRate || 1.0) >= 2.0}
                                className={`p-3 rounded-lg border transition-all text-left ${conquest.stability > 20 && (conquest.taxRate || 1.0) < 2.0
                                    ? 'bg-yellow-900/30 border-yellow-500 hover:bg-yellow-800/50 cursor-pointer'
                                    : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50'
                                    }`}>
                                <div className="text-xs text-yellow-300 flex items-center gap-1"><TrendingUp size={12} /> Raise Tax</div>
                                <div className="text-xs text-gray-300 mt-1">+10% Tax / -10% Stab</div>
                            </button>

                            {/* Tax- */}
                            <button
                                onClick={handleLowerTax}
                                disabled={(conquest.taxRate || 1.0) <= 0.5}
                                className={`p-3 rounded-lg border transition-all text-left ${(conquest.taxRate || 1.0) > 0.5
                                    ? 'bg-emerald-900/30 border-emerald-500 hover:bg-emerald-800/50 cursor-pointer'
                                    : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50'
                                    }`}>
                                <div className="text-xs text-emerald-300 flex items-center gap-1"><TrendingDown size={12} /> Lower Tax</div>
                                <div className="text-xs text-gray-300 mt-1">-10% Tax / +5% Stab</div>
                            </button>
                        </div>

                        {/* Trade Log */}
                        <div className="lg:w-80 bg-slate-900/70 rounded-lg border border-slate-600 p-2.5">
                            <div className="flex justify-between items-center text-xs text-gray-400 mb-1">
                                <span className="font-bold text-gray-300">Castle Log</span>
                                <span>Tax: <b className="text-blue-400">{((conquest.taxRate || 1.0) * 100).toFixed(0)}%</b> · Shrines: <b className="text-purple-400">{incomePreview.shrineCount}</b></span>
                            </div>
                            <div className="h-20 overflow-y-auto space-y-1 text-[11px] font-mono">
                                {tradeLog.length === 0 ? (
                                    <div className="text-gray-500 text-center py-3">Click a hero or Shrine, then click the castle grid to build!</div>
                                ) : (
                                    tradeLog.map((entry, idx) => (
                                        <div
                                            key={idx}
                                            className={`px-1.5 py-0.5 rounded ${entry.type === 'error' ? 'text-red-400 bg-red-900/20' :
                                                entry.type === 'success' ? 'text-green-400 bg-green-900/20' :
                                                    'text-gray-300 bg-slate-800/30'
                                                }`}>
                                            {entry.message}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Castle Town Grid + Hero Quarters Sidebar */}
                <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
                    {/* Sidebar: Squad Heroes & Buildings */}
                    <div className="md:w-72 bg-slate-800/95 border-r border-slate-700 p-4 overflow-y-auto shrink-0">
                        <div className="mb-4">
                            <h3 className="text-gray-400 uppercase text-xs font-bold mb-2">
                                Castle Buildings
                            </h3>
                            <button
                                onClick={() => setSelectedPlacement(selectedPlacement?.type === 'Shrine' ? null : { type: 'Shrine' })}
                                className={`w-full p-2.5 rounded-lg border text-left transition-all flex items-center justify-between ${selectedPlacement?.type === 'Shrine'
                                    ? 'bg-purple-800/60 border-purple-400 ring-2 ring-purple-400/50'
                                    : 'bg-slate-700/80 border-slate-600 hover:bg-slate-700'
                                    }`}
                            >
                                <div>
                                    <div className="text-xs font-bold text-purple-300 flex items-center gap-1">
                                        <Sparkles size={13} /> Build Shrine (⛩️)
                                    </div>
                                    <div className="text-[10px] text-gray-300 mt-0.5">
                                        +10% Koku, +5% Gold, +12 HP/+3 DEF/+10 MP to adjacent houses
                                    </div>
                                </div>
                                <div className="text-[10px] font-mono text-right shrink-0 ml-2">
                                    <div className="text-yellow-400">{BUILDING_COSTS.Shrine.gold}g</div>
                                    <div className="text-blue-300">{BUILDING_COSTS.Shrine.koku}🍚</div>
                                </div>
                            </button>
                        </div>

                        <h3 className="text-gray-400 uppercase text-xs font-bold mb-2">
                            Squad Quarters ({myHeroes.length})
                        </h3>
                        <p className="text-[11px] text-gray-400 mb-3">
                            Click or drag heroes onto adjacent tiles to activate <span className="text-green-400">Wa</span> combat bonuses!
                        </p>

                        {myHeroes.length === 0 ? (
                            <div className="text-gray-500 text-xs text-center py-4">
                                No heroes recruited yet. Visit War Council first.
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {myHeroes.map(hero => {
                                    const isHoused = castle.buildings.some(b => b.type === 'House' && b.id === hero.mbti);
                                    const isSelected = selectedPlacement?.type === 'House' && selectedPlacement.hero?.mbti === hero.mbti;
                                    const stats = heroStats[hero.mbti] || { level: 1, exp: 0 };
                                    const bonus = adjacencyBonuses[hero.mbti];

                                    return (
                                        <div
                                            key={hero.mbti}
                                            draggable
                                            onDragStart={() => setDraggedHero(hero)}
                                            onClick={() => setSelectedPlacement(isSelected ? null : { type: 'House', hero })}
                                            className={`p-2.5 rounded-lg border cursor-pointer transition-all ${isSelected
                                                ? 'bg-blue-800/60 border-blue-400 ring-2 ring-blue-400/50'
                                                : isHoused
                                                    ? 'bg-slate-700/70 border-green-500/40 hover:bg-slate-700'
                                                    : 'bg-slate-700 border-slate-600 hover:bg-slate-600'
                                                }`}>
                                            <div className="flex items-center justify-between">
                                                <div className="text-xs font-bold truncate text-white">{hero.name}</div>
                                                <span className="text-[10px] font-mono text-amber-300 bg-black/40 px-1.5 py-0.5 rounded">
                                                    Lv.{stats.level}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-[10px] text-gray-400 mt-0.5">
                                                <span>{hero.mbti} · {hero.role}</span>
                                                <span className={isHoused ? 'text-green-400' : 'text-amber-400'}>
                                                    {isHoused ? '🏠 Housed' : 'Place House'}
                                                </span>
                                            </div>
                                            <div className="text-[9px] text-gray-400 mt-0.5">
                                                EXP: {stats.exp}/{getExpForNextLevel(stats.level)}
                                            </div>
                                            {bonus && (bonus.hp !== 0 || bonus.atk !== 0 || bonus.def !== 0 || bonus.mp !== 0) && (
                                                <div className="mt-1 flex flex-wrap gap-1 text-[9px] font-mono">
                                                    {bonus.hp !== 0 && <span className={bonus.hp > 0 ? 'text-green-400' : 'text-red-400'}>HP{bonus.hp > 0 ? '+' : ''}{bonus.hp}</span>}
                                                    {bonus.atk !== 0 && <span className={bonus.atk > 0 ? 'text-red-300' : 'text-red-500'}>ATK{bonus.atk > 0 ? '+' : ''}{bonus.atk}</span>}
                                                    {bonus.def !== 0 && <span className="text-blue-300">DEF+{bonus.def}</span>}
                                                    {bonus.mp !== 0 && <span className="text-purple-300">MP+{bonus.mp}</span>}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Main: 10x10 Castle Town Grid */}
                    <div className="flex-1 p-6 bg-slate-900/70 overflow-auto flex flex-col justify-center items-center">
                        <div className="mb-3 text-xs text-slate-300 flex flex-wrap items-center gap-4">
                            <span>
                                {selectedPlacement
                                    ? (selectedPlacement.type === 'Shrine'
                                        ? '⛩️ Click any empty tile to build a Shrine'
                                        : `🏠 Click any empty tile to place ${selectedPlacement.hero.name}'s house`)
                                    : 'Select a Hero or Shrine on the left, or click any building on the grid to remove it.'}
                            </span>
                            <span className="flex items-center gap-2 text-[11px]">
                                <span className="inline-block w-3 h-0.5 bg-green-400"></span> Good Wa
                                <span className="inline-block w-3 h-0.5 bg-slate-400"></span> Neutral
                                <span className="inline-block w-3 h-0.5 bg-red-400"></span> Bad Wa
                            </span>
                        </div>
                        <div
                            className="relative bg-green-950/40 border-2 border-slate-600 rounded-lg shadow-2xl shrink-0"
                            style={{ width: 10 * TILE_SIZE, height: 10 * TILE_SIZE }}
                        >
                            {/* Grid Lines */}
                            <div className="absolute inset-0 grid grid-cols-10 grid-rows-10 pointer-events-none">
                                {Array.from({ length: 100 }).map((_, i) => (
                                    <div key={i} className="border border-white/10" />
                                ))}
                            </div>

                            {/* Drop / Click Zones */}
                            {Array.from({ length: 100 }).map((_, i) => {
                                const x = i % 10;
                                const y = Math.floor(i / 10);
                                return (
                                    <div
                                        key={i}
                                        onDragOver={(e) => e.preventDefault()}
                                        onDrop={() => handleDrop(x, y)}
                                        onClick={() => selectedPlacement && placeOnGrid(x, y, selectedPlacement)}
                                        className={`absolute transition-colors z-10 ${selectedPlacement ? 'hover:bg-blue-400/25 cursor-pointer' : 'hover:bg-white/10'}`}
                                        style={{ left: x * TILE_SIZE, top: y * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE }}
                                    />
                                );
                            })}

                            {/* Placed Buildings */}
                            {castle.buildings.map((b, i) => {
                                if (b.type === 'House') {
                                    const hero = CHARACTERS[b.id];
                                    return (
                                        <button
                                            key={`${b.id}-${i}`}
                                            onClick={() => handleRemoveBuilding(b)}
                                            className="absolute bg-blue-800/95 hover:bg-blue-700 rounded-sm border border-blue-400 flex flex-col items-center justify-center text-[8px] overflow-hidden z-20 shadow-md transition-colors group"
                                            style={{ left: b.x * TILE_SIZE + 2, top: b.y * TILE_SIZE + 2, width: TILE_SIZE - 4, height: TILE_SIZE - 4 }}
                                            title={`${hero?.name || b.id} (${b.id}) — Click to remove`}
                                        >
                                            <span className="font-bold text-white leading-none">{b.id}</span>
                                            <span className="text-[7px] text-blue-200 truncate w-full px-0.5 text-center">
                                                {(hero?.name || '').split(' ')[0]}
                                            </span>
                                            <span className="absolute top-0 right-0.5 text-[8px] text-red-300 opacity-0 group-hover:opacity-100 leading-none">×</span>
                                        </button>
                                    );
                                }
                                if (b.type === 'Shrine') {
                                    return (
                                        <button
                                            key={`${b.id}-${i}`}
                                            onClick={() => handleRemoveBuilding(b)}
                                            className="absolute bg-purple-800/95 hover:bg-red-800/90 rounded-sm border border-purple-400 flex flex-col items-center justify-center text-sm z-20 shadow-md transition-colors"
                                            style={{ left: b.x * TILE_SIZE + 2, top: b.y * TILE_SIZE + 2, width: TILE_SIZE - 4, height: TILE_SIZE - 4 }}
                                            title="Shrine (+10% Koku, +5% Gold, adjacent hero buffs) — Click to demolish"
                                        >
                                            <span>⛩️</span>
                                        </button>
                                    );
                                }
                                return null;
                            })}

                            {/* Wa & Shrine Connection Lines */}
                            <svg className="absolute inset-0 pointer-events-none z-15" width={10 * TILE_SIZE} height={10 * TILE_SIZE}>
                                {castle.buildings.map((b1, i) =>
                                    castle.buildings.map((b2, j) => {
                                        if (i >= j) return null;
                                        const dist = Math.abs(b1.x - b2.x) + Math.abs(b1.y - b2.y);
                                        if (dist !== 1) return null;

                                        let color = '#94a3b8';
                                        if (b1.type === 'House' && b2.type === 'House') {
                                            const score = getRelationScore(relations, b1.id, b2.id);
                                            const level = getWaLevel(score);
                                            if (level === 'GOOD') color = '#4ade80';
                                            else if (level === 'BAD') color = '#f87171';
                                        } else if (b1.type === 'Shrine' || b2.type === 'Shrine') {
                                            color = '#c084fc';
                                        }

                                        return (
                                            <line
                                                key={`${i}-${j}`}
                                                x1={b1.x * TILE_SIZE + TILE_SIZE / 2}
                                                y1={b1.y * TILE_SIZE + TILE_SIZE / 2}
                                                x2={b2.x * TILE_SIZE + TILE_SIZE / 2}
                                                y2={b2.y * TILE_SIZE + TILE_SIZE / 2}
                                                stroke={color}
                                                strokeWidth="3"
                                                strokeOpacity="0.85"
                                            />
                                        );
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
