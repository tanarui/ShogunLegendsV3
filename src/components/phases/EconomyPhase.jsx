import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Coins, Shield, Activity, Coffee, Sparkles, Users, ScrollText, MessageCircle, Sprout } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CHARACTERS, getPureMBTI } from '../../data/gameData';
import { getRelationScore, getRelationKey, getWaLevel } from '../../modules/profile';
import { BUILDING_COSTS, CLAN_EDICTS, calculateTurnIncome, computeCastleAdjacencyBonuses, getExpForNextLevel } from '../../modules/economy';
import { FACTORS, getSquadFactorExposure } from '../../modules/factorReturns';

const TILE_SIZE = 42;

const EconomyPhase = ({
    language,
    setPhase,
    resources = { gold: 0, koku: 0, teaLeaves: 0, socialCapital: 0 },
    setResources = () => { },
    conquest = { stability: 100, taxRate: 1.0, captainLevel: 1, nodes: [], edict: 'balanced' },
    setConquest = () => { },
    castle = { buildings: [], grid: [], unlockedSlots: 10, talkedToday: [], visitorKey: null, visitorGreeted: false },
    setCastle = () => { },
    placedUnits = [],
    availablePool = [],
    relations = { scores: {} },
    setRelations = () => { },
    heroStats = {},
    omyoState = null,
    onEndTurn,
    startRecruit,
    onRecruitVisitor
}) => {
    const [activeTab, setActiveTab] = useState('village'); // 'village' | 'omyo' | 'edicts'
    const [draggedHero, setDraggedHero] = useState(null);
    const [selectedPlacement, setSelectedPlacement] = useState(null); // { type, hero? }
    const [selectedBuilding, setSelectedBuilding] = useState(null); // clicked building for Chat / Harvest / Remove
    const [tradeMultiplier, setTradeMultiplier] = useState(1);
    const [tradeLog, setTradeLog] = useState([]);

    const myHeroes = placedUnits.filter(hero => hero && hero.mbti);
    const incomePreview = calculateTurnIncome(conquest, castle, omyoState);
    const adjacencyBonuses = computeCastleAdjacencyBonuses(castle, relations);
    const squadExposure = getSquadFactorExposure(placedUnits);
    const portfolioIndex = omyoState?.portfolioIndex || 1.0;
    const benchmarkIndex = omyoState?.benchmarkIndex || 1.0;

    const visitorChar = castle.visitorKey ? CHARACTERS[castle.visitorKey] : null;
    const talkedToday = castle.talkedToday || [];

    const addToLog = (message, type = 'info') => {
        setTradeLog(prev => [...prev, { message, type }].slice(-20));
    };

    const handleSellKoku = () => {
        const kokuToSell = 10 * tradeMultiplier;
        const goldGained = 5 * tradeMultiplier;
        if (resources.koku < kokuToSell) {
            addToLog(`Not enough Koku! Need ${kokuToSell} Koku.`, 'error');
            return;
        }
        setResources(prev => ({ ...prev, koku: prev.koku - kokuToSell, gold: prev.gold + goldGained }));
        addToLog(`Traded ${kokuToSell} Koku → ${goldGained} Gold`, 'success');
    };

    const handleBuyTea = () => {
        const goldCost = 30 * tradeMultiplier;
        const teaGained = 1 * tradeMultiplier;
        if (resources.gold < goldCost) {
            addToLog(`Not enough Gold! Need ${goldCost} Gold.`, 'error');
            return;
        }
        setResources(prev => ({ ...prev, gold: prev.gold - goldCost, teaLeaves: (prev.teaLeaves || 0) + teaGained }));
        addToLog(`Purchased ${teaGained} Tea Leaf for ${goldCost} Gold`, 'success');
    };

    const handleIncreaseTax = () => {
        const currentTaxRate = conquest.taxRate || 1.0;
        if (currentTaxRate >= 2.0) { addToLog("Tax rate already at max (200%)!", 'error'); return; }
        if (conquest.stability <= 20) { addToLog("Stability too low to raise taxes!", 'error'); return; }
        const nextTax = Math.min(2.0, Math.round((currentTaxRate + 0.1) * 10) / 10);
        setConquest(prev => ({ ...prev, stability: Math.max(0, prev.stability - 10), taxRate: nextTax }));
        addToLog(`Tax increased to ${Math.round(nextTax * 100)}% (-10% Stability)`, 'success');
    };

    const handleLowerTax = () => {
        const currentTaxRate = conquest.taxRate || 1.0;
        if (currentTaxRate <= 0.5) { addToLog("Tax rate already at min (50%)!", 'error'); return; }
        const nextTax = Math.max(0.5, Math.round((currentTaxRate - 0.1) * 10) / 10);
        setConquest(prev => ({ ...prev, stability: Math.min(100, prev.stability + 5), taxRate: nextTax }));
        addToLog(`Tax lowered to ${Math.round(nextTax * 100)}% (+5% Stability)`, 'success');
    };

    const handleSelectEdict = (edictId) => {
        setConquest(prev => ({ ...prev, edict: edictId }));
        addToLog(`Adopted Clan Edict: ${CLAN_EDICTS[edictId].name}!`, 'success');
    };

    // Place a hero house, farm, garden, or shrine on (x, y)
    const placeOnGrid = (x, y, placementItem) => {
        if (!placementItem) return;

        const occupied = castle.buildings.some(b => b.x === x && b.y === y);
        if (occupied) {
            addToLog('Tile occupied! Click an existing building to interact or remove it.', 'error');
            return;
        }

        if (placementItem.type !== 'House') {
            const cost = BUILDING_COSTS[placementItem.type];
            if (!cost) return;
            if (resources.gold < cost.gold || resources.koku < cost.koku) {
                addToLog(`${cost.label} costs ${cost.gold}g${cost.koku ? ` & ${cost.koku}🍚` : ''}!`, 'error');
                return;
            }
            setResources(prev => ({
                ...prev,
                gold: prev.gold - cost.gold,
                koku: prev.koku - cost.koku
            }));
            setCastle(prev => ({
                ...prev,
                buildings: [...prev.buildings, {
                    type: placementItem.type,
                    id: `${placementItem.type}_${Date.now()}`,
                    x,
                    y,
                    readyToHarvest: placementItem.type === 'RicePaddy' || placementItem.type === 'TeaGarden'
                }]
            }));
            addToLog(`Built ${cost.icon} ${cost.label} at (${x}, ${y})!`, 'success');
            setSelectedPlacement(null);
            return;
        }

        const hero = placementItem.hero;
        if (!hero) return;

        const alreadyHoused = castle.buildings.some(b => b.type === 'House' && b.id === hero.mbti);
        if (alreadyHoused) {
            setCastle(prev => ({
                ...prev,
                buildings: prev.buildings.map(b => (b.type === 'House' && b.id === hero.mbti) ? { ...b, x, y } : b)
            }));
            addToLog(`Relocated ${hero.name}'s house to (${x}, ${y})`, 'success');
        } else {
            setCastle(prev => ({
                ...prev,
                buildings: [...prev.buildings, {
                    type: 'House',
                    id: hero.mbti,
                    x,
                    y
                }]
            }));
            addToLog(`Built house for ${hero.name} at (${x}, ${y})`, 'success');
        }
        setSelectedPlacement(null);
        setDraggedHero(null);
    };

    const handleDrop = (x, y) => {
        if (!draggedHero) return;
        placeOnGrid(x, y, { type: 'House', hero: draggedHero });
    };

    // Cozy Click Interaction on Existing Castle Building
    const handleBuildingClick = (building) => {
        // 1. Harvestable Rice Paddy / Tea Garden: 1-click cozy harvest!
        if ((building.type === 'RicePaddy' || building.type === 'TeaGarden') && building.readyToHarvest) {
            if (building.type === 'RicePaddy') {
                setResources(prev => ({ ...prev, koku: prev.koku + 25, socialCapital: (prev.socialCapital || 0) + 2 }));
                addToLog(`🌾 Harvested fresh rice! +25 Koku, +2 Prestige`, 'success');
            } else {
                setResources(prev => ({ ...prev, teaLeaves: (prev.teaLeaves || 0) + 1, socialCapital: (prev.socialCapital || 0) + 6 }));
                addToLog(`🍃 Picked tender tea leaves! +1 Tea Leaf, +6 Prestige`, 'success');
            }
            setCastle(prev => ({
                ...prev,
                buildings: prev.buildings.map(b => b.id === building.id ? { ...b, readyToHarvest: false } : b)
            }));
            setSelectedBuilding(null);
            return;
        }

        // 2. Otherwise select building to Chat (for Houses) or Demolish/Relocate
        setSelectedBuilding(selectedBuilding?.id === building.id ? null : building);
    };

    // Cozy Animal-Crossing-style Chat with a housed warrior (1/turn per hero!)
    const handleChatWithHero = (houseBuilding) => {
        const heroKey = houseBuilding.id;
        const hero = CHARACTERS[heroKey];
        if (!hero) return;
        if (talkedToday.includes(heroKey)) {
            addToLog(`You already chatted with ${hero.name} this turn!`, 'info');
            return;
        }

        // Boost Wa with adjacent housed neighbors too!
        const newScores = { ...(relations?.scores || {}) };
        let neighborCount = 0;
        castle.buildings.forEach(other => {
            if (other.type === 'House' && other.id !== heroKey) {
                const dist = Math.abs(houseBuilding.x - other.x) + Math.abs(houseBuilding.y - other.y);
                if (dist === 1) {
                    const key = getRelationKey(heroKey, other.id);
                    const cur = getRelationScore(relations, heroKey, other.id);
                    newScores[key] = Math.min(100, cur + 6);
                    neighborCount += 1;
                }
            }
        });

        setRelations({ ...(relations || {}), scores: newScores });
        setResources(prev => ({ ...prev, socialCapital: (prev.socialCapital || 0) + 8 }));
        setCastle(prev => ({ ...prev, talkedToday: [...(prev.talkedToday || []), heroKey] }));
        addToLog(`💬 ${hero.name}: "${hero.quote || 'May Wa guide our clan.'}" (+8 Prestige${neighborCount > 0 ? `, +6 Wa with ${neighborCount} neighbor(s)` : ''})`, 'success');
    };

    const handleRemoveBuilding = (building) => {
        setCastle(prev => ({
            ...prev,
            buildings: prev.buildings.filter(b => !(b.x === building.x && b.y === building.y))
        }));
        setSelectedBuilding(null);
        const label = building.type === 'House' ? (CHARACTERS[building.id]?.name || building.id) : (BUILDING_COSTS[building.type]?.label || building.type);
        addToLog(`Removed ${label} from Castle Town.`, 'info');
    };

    // Cozy Daily Visitor interaction
    const handleGreetVisitor = (inviteWithTea = false) => {
        if (!visitorChar || castle.visitorGreeted) return;
        if (inviteWithTea) {
            if ((resources.teaLeaves || 0) < 1) {
                addToLog("Need 1 Tea Leaf to invite this visitor!", 'error');
                return;
            }
            setResources(prev => ({ ...prev, teaLeaves: prev.teaLeaves - 1, socialCapital: (prev.socialCapital || 0) + 25 }));
            if (onRecruitVisitor) onRecruitVisitor(castle.visitorKey);
            setCastle(prev => ({ ...prev, visitorGreeted: true }));
            addToLog(`🍵 Shared tea with ${visitorChar.name}! They joined your Clan Roster & granted +25 Cultural Prestige!`, 'success');
        } else {
            setResources(prev => ({ ...prev, socialCapital: (prev.socialCapital || 0) + 12 }));
            setCastle(prev => ({ ...prev, visitorGreeted: true }));
            addToLog(`🌸 Chatted with visiting ${visitorChar.name}: "${visitorChar.quote}" (+12 Cultural Prestige)`, 'success');
        }
    };

    const buildableTypes = ['RicePaddy', 'TeaGarden', 'SakuraGarden', 'Shrine'];

    return (
        <div
            className="flex-1 flex flex-col bg-slate-900 text-white min-h-0 bg-cover bg-center relative"
            style={{ backgroundImage: `url('${import.meta.env.BASE_URL}castle_bg.png')` }}
        >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm pointer-events-none"></div>
            <div className="relative z-10 flex-1 flex flex-col h-full min-h-0">
                {/* Resource Stats HUD */}
                <div className="min-h-16 py-2 bg-black/90 flex flex-wrap items-center px-5 justify-between gap-2 z-10 border-b border-white/10 shrink-0">
                    <div className="flex flex-wrap gap-4 text-white font-mono text-xs sm:text-sm items-center">
                        <div className="flex items-center gap-1 text-yellow-400">
                            <Coins size={15} /> {resources.gold}g <span className="text-[11px] text-yellow-300/80">(+{incomePreview.goldIncome}/t)</span>
                        </div>
                        <div className="flex items-center gap-1 text-blue-300">
                            <span>🍚</span> {resources.koku} <span className="text-[11px] text-green-400 font-bold">(+{incomePreview.kokuIncome}/t)</span>
                        </div>
                        <div className="flex items-center gap-1 text-green-400">
                            <span>🍵</span> {resources.teaLeaves} {incomePreview.teaIncome > 0 && <span className="text-[11px]">(+{incomePreview.teaIncome}/t)</span>}
                        </div>
                        <div className="flex items-center gap-1 text-pink-300 font-bold">
                            <Sparkles size={14} /> {resources.socialCapital || 0} <span className="text-[11px] text-pink-200/80">(+{incomePreview.prestigeIncome}/t)</span>
                        </div>
                        <div className="flex items-center gap-1 text-red-400">
                            <Activity size={14} /> {conquest.stability}%
                        </div>
                        {omyoState?.currentRegime && (
                            <button
                                onClick={() => setActiveTab('omyo')}
                                className="flex items-center gap-1 bg-indigo-950/90 hover:bg-indigo-900 border border-indigo-400/50 px-2 py-0.5 rounded text-xs"
                                title="View Omyo Compounding Portfolio"
                            >
                                <span>{omyoState.currentRegime.icon}</span>
                                <span className={`font-bold ${portfolioIndex >= 1 ? 'text-emerald-400' : 'text-red-400'}`}>
                                    Omyo {portfolioIndex.toFixed(2)}x
                                </span>
                            </button>
                        )}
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
                                const res = onEndTurn();
                                let msg = `Turn Ended! +${res.kokuIncome}🍚, +${res.goldIncome}🪙, +${res.prestigeIncome || 0}✨`;
                                if (res.omyoReturn !== undefined) msg += ` · Portfolio ${res.omyoReturn >= 0 ? '+' : ''}${res.omyoReturn}%`;
                                if (res.aiNotifications && res.aiNotifications.length > 0) msg += ` | ${res.aiNotifications[0]}`;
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

                {/* Tab Selector Bar */}
                <div className="px-5 py-2 bg-slate-900/95 border-b border-slate-700 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex gap-2">
                        <button
                            onClick={() => setActiveTab('village')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${activeTab === 'village' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                        >
                            <Sprout size={14} /> Cozy Village &amp; Trade
                        </button>
                        <button
                            onClick={() => setActiveTab('omyo')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${activeTab === 'omyo' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                        >
                            <TrendingUp size={14} /> Omyo Portfolio ({portfolioIndex.toFixed(2)}x)
                        </button>
                        <button
                            onClick={() => setActiveTab('edicts')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${activeTab === 'edicts' ? 'bg-amber-600 text-white shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                        >
                            <ScrollText size={14} /> Clan Edicts ({CLAN_EDICTS[conquest.edict || 'balanced']?.name})
                        </button>
                    </div>
                    <div className="text-[11px] text-slate-400">
                        Compounded Omyo Prosperity: <b className="text-emerald-400">{(portfolioIndex * 100).toFixed(0)}%</b> · Tax: <b className="text-blue-300">{((conquest.taxRate || 1.0) * 100).toFixed(0)}%</b>
                    </div>
                </div>

                {/* TAB 1: COZY VILLAGE & TRADE */}
                {activeTab === 'village' && (
                    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                        {/* Compact Trade + Daily Visitor + Log Strip */}
                        <div className="px-5 py-3 bg-slate-800/90 border-b border-slate-700 shrink-0">
                            <div className="flex flex-col lg:flex-row gap-3 items-stretch">
                                {/* Quick Trade & Tax Controls */}
                                <div className="flex-1 flex flex-col justify-between gap-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-300 uppercase">Market &amp; Tax</span>
                                        <div className="flex items-center gap-1">
                                            {[1, 5, 10].map(m => (
                                                <button key={m} onClick={() => setTradeMultiplier(m)} className={`px-2 py-0.5 rounded text-[11px] font-bold ${tradeMultiplier === m ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300'}`}>x{m}</button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        <button onClick={handleSellKoku} disabled={resources.koku < 10 * tradeMultiplier} className="px-2.5 py-2 rounded border border-blue-500/60 bg-blue-950/50 hover:bg-blue-900/60 disabled:opacity-40 text-xs font-bold">
                                            {10 * tradeMultiplier}🍚 → {5 * tradeMultiplier}🪙
                                        </button>
                                        <button onClick={handleBuyTea} disabled={resources.gold < 30 * tradeMultiplier} className="px-2.5 py-2 rounded border border-green-500/60 bg-green-950/50 hover:bg-green-900/60 disabled:opacity-40 text-xs font-bold">
                                            {30 * tradeMultiplier}🪙 → {1 * tradeMultiplier}🍵
                                        </button>
                                        <button onClick={handleIncreaseTax} disabled={conquest.stability <= 20 || (conquest.taxRate || 1.0) >= 2.0} className="px-2.5 py-2 rounded border border-yellow-500/60 bg-yellow-950/40 hover:bg-yellow-900/50 disabled:opacity-40 text-xs font-bold flex items-center justify-center gap-1">
                                            <TrendingUp size={12} /> Tax+
                                        </button>
                                        <button onClick={handleLowerTax} disabled={(conquest.taxRate || 1.0) <= 0.5} className="px-2.5 py-2 rounded border border-emerald-500/60 bg-emerald-950/40 hover:bg-emerald-900/50 disabled:opacity-40 text-xs font-bold flex items-center justify-center gap-1">
                                            <TrendingDown size={12} /> Tax-
                                        </button>
                                    </div>
                                </div>

                                {/* Daily Cozy Castle Visitor */}
                                {visitorChar && (
                                    <div className="lg:w-72 bg-gradient-to-br from-pink-950/60 to-purple-950/60 border border-pink-400/40 rounded-lg p-2.5 flex flex-col justify-between">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-bold text-pink-300">🌸 Visitor: {visitorChar.name}</span>
                                            <span className="text-[10px] text-slate-300">{visitorChar.role}</span>
                                        </div>
                                        <div className="text-[11px] text-slate-200 italic truncate my-1">"{visitorChar.quote}"</div>
                                        {castle.visitorGreeted ? (
                                            <div className="text-[11px] text-emerald-300 font-bold">✓ Enjoying your Castle Town!</div>
                                        ) : (
                                            <div className="flex gap-1.5">
                                                <button onClick={() => handleGreetVisitor(false)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white text-[11px] font-bold py-1 rounded">
                                                    Chat (+12✨)
                                                </button>
                                                <button onClick={() => handleGreetVisitor(true)} disabled={(resources.teaLeaves || 0) < 1} className="flex-1 bg-pink-600 hover:bg-pink-500 disabled:opacity-40 text-white text-[11px] font-bold py-1 rounded">
                                                    🍵 Invite &amp; Recruit
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Castle Log */}
                                <div className="lg:w-72 bg-slate-900/75 rounded-lg border border-slate-600 p-2">
                                    <div className="text-[11px] font-bold text-slate-400 mb-1">Village Diary</div>
                                    <div className="h-14 overflow-y-auto space-y-0.5 text-[11px] font-mono">
                                        {tradeLog.length === 0 ? (
                                            <div className="text-slate-500">Plant farms, place houses, &amp; chat with heroes!</div>
                                        ) : (
                                            tradeLog.map((e, idx) => (
                                                <div key={idx} className={e.type === 'error' ? 'text-red-400' : e.type === 'success' ? 'text-emerald-300' : 'text-slate-300'}>
                                                    {e.message}
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Main Castle Grid + Sidebar */}
                        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
                            {/* Left Sidebar: Cozy Buildings + Squad Houses */}
                            <div className="md:w-72 bg-slate-800/95 border-r border-slate-700 p-3.5 overflow-y-auto shrink-0 space-y-4">
                                <div>
                                    <h3 className="text-gray-400 uppercase text-[11px] font-bold mb-2">Build Castle Town</h3>
                                    <div className="space-y-1.5">
                                        {buildableTypes.map(type => {
                                            const info = BUILDING_COSTS[type];
                                            const isSel = selectedPlacement?.type === type;
                                            return (
                                                <button
                                                    key={type}
                                                    onClick={() => { setSelectedBuilding(null); setSelectedPlacement(isSel ? null : { type }); }}
                                                    className={`w-full p-2 rounded-lg border text-left transition-all flex items-center justify-between ${isSel
                                                        ? 'bg-emerald-800/60 border-emerald-400 ring-2 ring-emerald-400/40'
                                                        : 'bg-slate-700/80 border-slate-600 hover:bg-slate-700'
                                                        }`}
                                                >
                                                    <div className="pr-2">
                                                        <div className="text-xs font-bold text-white">{info.icon} {info.label}</div>
                                                        <div className="text-[10px] text-slate-300 leading-tight">{info.desc}</div>
                                                    </div>
                                                    <div className="text-[10px] font-mono text-right shrink-0">
                                                        <div className="text-yellow-400">{info.gold}g</div>
                                                        {info.koku > 0 && <div className="text-blue-300">{info.koku}🍚</div>}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div>
                                    <h3 className="text-gray-400 uppercase text-[11px] font-bold mb-2">Squad Quarters ({myHeroes.length})</h3>
                                    <div className="space-y-1.5">
                                        {myHeroes.map(hero => {
                                            const isHoused = castle.buildings.some(b => b.type === 'House' && b.id === hero.mbti);
                                            const isSel = selectedPlacement?.type === 'House' && selectedPlacement.hero?.mbti === hero.mbti;
                                            const stats = heroStats[hero.mbti] || { level: 1, exp: 0 };
                                            const bonus = adjacencyBonuses[hero.mbti];
                                            return (
                                                <div
                                                    key={hero.mbti}
                                                    draggable
                                                    onDragStart={() => setDraggedHero(hero)}
                                                    onClick={() => { setSelectedBuilding(null); setSelectedPlacement(isSel ? null : { type: 'House', hero }); }}
                                                    className={`p-2 rounded-lg border cursor-pointer transition-all ${isSel
                                                        ? 'bg-blue-800/60 border-blue-400 ring-2 ring-blue-400/50'
                                                        : isHoused
                                                            ? 'bg-slate-700/75 border-green-500/40 hover:bg-slate-700'
                                                            : 'bg-slate-700 border-slate-600 hover:bg-slate-600'
                                                        }`}>
                                                    <div className="flex items-center justify-between">
                                                        <div className="text-xs font-bold truncate text-white">{hero.name}</div>
                                                        <span className="text-[10px] font-mono text-amber-300 bg-black/40 px-1.5 py-0.5 rounded">Lv.{stats.level}</span>
                                                    </div>
                                                    <div className="flex items-center justify-between text-[10px] text-gray-400 mt-0.5">
                                                        <span>{getPureMBTI(hero.mbti)} · {hero.role}</span>
                                                        <span className={isHoused ? 'text-green-400' : 'text-amber-300'}>{isHoused ? '🏠 Housed' : 'Place House'}</span>
                                                    </div>
                                                    {bonus && (bonus.hp !== 0 || bonus.atk !== 0 || bonus.def !== 0 || bonus.mp !== 0) && (
                                                        <div className="mt-1 flex flex-wrap gap-1.5 text-[9px] font-mono">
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
                                </div>
                            </div>

                            {/* Center: 10x10 Cozy Castle Town Grid */}
                            <div className="flex-1 p-4 bg-slate-900/70 overflow-auto flex flex-col justify-center items-center gap-3">
                                <div className="text-xs text-slate-300 flex flex-wrap items-center justify-center gap-3">
                                    <span>
                                        {selectedPlacement
                                            ? `Click any empty tile to place ${selectedPlacement.type === 'House' ? `${selectedPlacement.hero.name}'s House` : BUILDING_COSTS[selectedPlacement.type]?.label}`
                                            : 'Click sparkling 🌾/🍃 farms to harvest, click a 🏠 House to Chat, or build from the left!'}
                                    </span>
                                </div>

                                {/* Selected Building Quick Action Bar (Chat / Remove) */}
                                {selectedBuilding && (
                                    <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-2 flex flex-wrap items-center gap-3 text-xs shadow-lg">
                                        <span className="font-bold text-white">
                                            {selectedBuilding.type === 'House'
                                                ? `🏠 ${CHARACTERS[selectedBuilding.id]?.name || selectedBuilding.id}`
                                                : `${BUILDING_COSTS[selectedBuilding.type]?.icon || ''} ${BUILDING_COSTS[selectedBuilding.type]?.label || selectedBuilding.type}`}
                                        </span>
                                        {selectedBuilding.type === 'House' && (
                                            <button
                                                onClick={() => handleChatWithHero(selectedBuilding)}
                                                disabled={talkedToday.includes(selectedBuilding.id)}
                                                className="bg-pink-600 hover:bg-pink-500 disabled:bg-slate-700 disabled:text-slate-400 px-3 py-1 rounded font-bold text-white flex items-center gap-1"
                                            >
                                                <MessageCircle size={13} /> {talkedToday.includes(selectedBuilding.id) ? 'Chatted This Turn' : 'Chat (+8✨ & +6 Wa)'}
                                            </button>
                                        )}
                                        <button
                                            onClick={() => handleRemoveBuilding(selectedBuilding)}
                                            className="bg-red-800 hover:bg-red-700 px-3 py-1 rounded font-bold text-white"
                                        >
                                            Remove
                                        </button>
                                        <button onClick={() => setSelectedBuilding(null)} className="text-slate-400 hover:text-white">✕</button>
                                    </div>
                                )}

                                <div
                                    className="relative bg-green-950/45 border-2 border-slate-600 rounded-xl shadow-2xl shrink-0"
                                    style={{ width: 10 * TILE_SIZE, height: 10 * TILE_SIZE }}
                                >
                                    <div className="absolute inset-0 grid grid-cols-10 grid-rows-10 pointer-events-none">
                                        {Array.from({ length: 100 }).map((_, i) => (
                                            <div key={i} className="border border-white/10" />
                                        ))}
                                    </div>

                                    {Array.from({ length: 100 }).map((_, i) => {
                                        const x = i % 10;
                                        const y = Math.floor(i / 10);
                                        return (
                                            <div
                                                key={i}
                                                onDragOver={(e) => e.preventDefault()}
                                                onDrop={() => handleDrop(x, y)}
                                                onClick={() => selectedPlacement && placeOnGrid(x, y, selectedPlacement)}
                                                className={`absolute transition-colors z-10 ${selectedPlacement ? 'hover:bg-emerald-400/25 cursor-pointer' : 'hover:bg-white/10'}`}
                                                style={{ left: x * TILE_SIZE, top: y * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE }}
                                            />
                                        );
                                    })}

                                    {castle.buildings.map((b, i) => {
                                        const isSel = selectedBuilding?.id === b.id;
                                        if (b.type === 'House') {
                                            const hero = CHARACTERS[b.id];
                                            const canChat = !talkedToday.includes(b.id);
                                            return (
                                                <button
                                                    key={`${b.id}-${i}`}
                                                    onClick={() => handleBuildingClick(b)}
                                                    className={`absolute bg-blue-800/95 hover:bg-blue-700 rounded-sm border ${isSel ? 'border-yellow-300 ring-2 ring-yellow-400' : 'border-blue-400'} flex flex-col items-center justify-center text-[8px] overflow-hidden z-20 shadow-md transition-colors`}
                                                    style={{ left: b.x * TILE_SIZE + 2, top: b.y * TILE_SIZE + 2, width: TILE_SIZE - 4, height: TILE_SIZE - 4 }}
                                                    title={`${hero?.name || b.id} — Click to Chat or Remove`}
                                                >
                                                    <span className="font-bold text-white leading-none">{getPureMBTI(b.id)}</span>
                                                    <span className="text-[7px] text-blue-200 truncate w-full px-0.5 text-center">
                                                        {(hero?.name || '').split(' ')[0]}
                                                    </span>
                                                    {canChat && <span className="absolute top-0 right-0.5 text-[8px] text-pink-300">💬</span>}
                                                </button>
                                            );
                                        }
                                        const styles = {
                                            RicePaddy: 'bg-amber-800/90 border-amber-400',
                                            TeaGarden: 'bg-emerald-800/90 border-emerald-400',
                                            SakuraGarden: 'bg-pink-800/90 border-pink-400',
                                            Shrine: 'bg-purple-800/95 border-purple-400'
                                        };
                                        const icons = { RicePaddy: '🌾', TeaGarden: '🍃', SakuraGarden: '🌸', Shrine: '⛩️' };
                                        return (
                                            <button
                                                key={`${b.id}-${i}`}
                                                onClick={() => handleBuildingClick(b)}
                                                className={`absolute rounded-sm border ${styles[b.type] || 'bg-slate-700 border-slate-400'} ${isSel ? 'ring-2 ring-yellow-400' : ''} ${b.readyToHarvest ? 'ring-2 ring-yellow-300 animate-pulse' : ''} flex flex-col items-center justify-center text-base z-20 shadow-md transition-all`}
                                                style={{ left: b.x * TILE_SIZE + 2, top: b.y * TILE_SIZE + 2, width: TILE_SIZE - 4, height: TILE_SIZE - 4 }}
                                                title={b.readyToHarvest ? 'Ready! Click to harvest!' : (BUILDING_COSTS[b.type]?.label || b.type)}
                                            >
                                                <span>{icons[b.type] || '🏯'}</span>
                                                {b.readyToHarvest && <span className="absolute -top-1 -right-1 text-[9px] bg-yellow-400 text-black font-black rounded-full px-1 leading-tight">!</span>}
                                            </button>
                                        );
                                    })}

                                    {/* Wa, Sakura & Shrine Connection Lines */}
                                    <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 15 }} width={10 * TILE_SIZE} height={10 * TILE_SIZE}>
                                        {castle.buildings.map((b1, i) =>
                                            castle.buildings.map((b2, j) => {
                                                if (i >= j) return null;
                                                const dist = Math.abs(b1.x - b2.x) + Math.abs(b1.y - b2.y);
                                                if (dist !== 1) return null;

                                                let color = null;
                                                if (b1.type === 'House' && b2.type === 'House') {
                                                    const score = getRelationScore(relations, b1.id, b2.id);
                                                    const level = getWaLevel(score);
                                                    color = level === 'GOOD' ? '#4ade80' : (level === 'BAD' ? '#f87171' : '#94a3b8');
                                                } else if ((b1.type === 'House' && b2.type === 'Shrine') || (b2.type === 'House' && b1.type === 'Shrine')) {
                                                    color = '#c084fc';
                                                } else if ((b1.type === 'House' && b2.type === 'SakuraGarden') || (b2.type === 'House' && b1.type === 'SakuraGarden')) {
                                                    color = '#f472b6';
                                                }
                                                if (!color) return null;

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
                )}

                {/* TAB 2: COMPOUNDING OMYO PORTFOLIO DASHBOARD */}
                {activeTab === 'omyo' && (
                    <div className="flex-1 overflow-y-auto p-6">
                        <div className="max-w-5xl mx-auto space-y-5">
                            {/* Current Omyo Regime Banner */}
                            <div className="bg-gradient-to-r from-indigo-950/90 via-purple-950/90 to-slate-900/90 border border-indigo-400/40 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                                <div>
                                    <div className="text-xs uppercase tracking-widest text-indigo-300 font-bold mb-1">Active Omyo Season</div>
                                    <h2 className="text-2xl font-black text-white flex items-center gap-2">
                                        <span>{omyoState?.currentRegime?.icon || '🌸'}</span>
                                        {omyoState?.currentRegime?.name || 'Spring Awakening'}
                                        <span className="text-sm font-normal text-indigo-300">({omyoState?.currentRegime?.jpName || '春雷の陣'})</span>
                                    </h2>
                                    <p className="text-sm text-slate-300 mt-1">{omyoState?.currentRegime?.desc}</p>
                                </div>
                                <div className="flex gap-4 shrink-0">
                                    <div className="bg-black/40 border border-emerald-500/40 rounded-xl px-4 py-2.5 text-center">
                                        <div className="text-[10px] uppercase text-slate-400">Your Portfolio</div>
                                        <div className={`text-2xl font-black font-mono ${portfolioIndex >= 1 ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {portfolioIndex.toFixed(2)}x
                                        </div>
                                        <div className="text-[10px] text-emerald-300">Economy &amp; Army Mult</div>
                                    </div>
                                    <div className="bg-black/40 border border-slate-600 rounded-xl px-4 py-2.5 text-center">
                                        <div className="text-[10px] uppercase text-slate-400">Realm Benchmark</div>
                                        <div className="text-2xl font-black font-mono text-slate-300">
                                            {benchmarkIndex.toFixed(2)}x
                                        </div>
                                        <div className={`text-[10px] font-bold ${portfolioIndex >= benchmarkIndex ? 'text-emerald-400' : 'text-amber-400'}`}>
                                            Alpha: {portfolioIndex >= benchmarkIndex ? '+' : ''}{((portfolioIndex - benchmarkIndex) * 100).toFixed(1)}%
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                {/* Compounding Growth Chart */}
                                <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4">
                                    <h3 className="text-sm font-bold text-indigo-300 mb-1">Long-Run Compounding Curve (Turn by Turn)</h3>
                                    <p className="text-xs text-slate-400 mb-3">Your squad's factor exposures compound every turn, scaling both Castle income and battlefield strength.</p>
                                    <ResponsiveContainer width="100%" height={240}>
                                        <LineChart data={omyoState?.history || [{ turn: 1, portfolio: 1.0, benchmark: 1.0 }]}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                            <XAxis dataKey="turn" tick={{ fill: '#94a3b8', fontSize: 11 }} label={{ value: 'Turn', position: 'insideBottomRight', fill: '#64748b', fontSize: 10 }} />
                                            <YAxis domain={['auto', 'auto']} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                            <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #475569', borderRadius: 8, fontSize: 12 }} />
                                            <Legend />
                                            <Line type="monotone" dataKey="portfolio" name="Your Squad Portfolio" stroke="#10b981" strokeWidth={3} dot={{ r: 3 }} isAnimationActive={false} />
                                            <Line type="monotone" dataKey="benchmark" name="Neutral Benchmark" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth={2} dot={false} isAnimationActive={false} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>

                                {/* 8-Factor Cumulative Index & Squad Exposure */}
                                <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <h3 className="text-sm font-bold text-amber-300">8 Factor Indices &amp; Your Squad Exposure</h3>
                                        {startRecruit && (
                                            <button onClick={startRecruit} className="text-xs bg-amber-700 hover:bg-amber-600 px-3 py-1 rounded font-bold text-white">
                                                Rebalance Squad →
                                            </button>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        {FACTORS.map(f => {
                                            const cumIdx = omyoState?.cumulativeIndices?.[f] ?? 1.0;
                                            const curRet = parseFloat(omyoState?.currentReturns?.[f] || 0) * 100;
                                            const myExp = squadExposure[f] || 0;
                                            const isFav = omyoState?.currentRegime?.favored?.includes(f);
                                            return (
                                                <div key={f} className={`p-2.5 rounded-lg border ${isFav ? 'bg-emerald-950/40 border-emerald-500/50' : 'bg-slate-800/80 border-slate-700'}`}>
                                                    <div className="flex justify-between items-center font-bold">
                                                        <span className="text-white">{f} {isFav ? '🔥' : ''}</span>
                                                        <span className={`font-mono ${cumIdx >= 1 ? 'text-emerald-400' : 'text-red-400'}`}>{cumIdx.toFixed(2)}x</span>
                                                    </div>
                                                    <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                                                        <span>Season: <b className={curRet >= 0 ? 'text-green-400' : 'text-red-400'}>{curRet >= 0 ? '+' : ''}{curRet.toFixed(1)}%</b></span>
                                                        <span>Squad: <b className="text-blue-300">{myExp.toFixed(1)}/10</b></span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: CLAN EDICTS (NOBUNAGA'S AMBITION POLICIES) */}
                {activeTab === 'edicts' && (
                    <div className="flex-1 overflow-y-auto p-6">
                        <div className="max-w-4xl mx-auto">
                            <h2 className="text-xl font-black text-amber-300 mb-1">Clan Edicts &amp; Governance Policies (政策)</h2>
                            <p className="text-sm text-slate-300 mb-5">Shape your campaign playstyle — switch freely between economic markets, military strength, or cultural Tea House unification.</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {Object.values(CLAN_EDICTS).map(e => {
                                    const isActive = (conquest.edict || 'balanced') === e.id;
                                    return (
                                        <button
                                            key={e.id}
                                            onClick={() => handleSelectEdict(e.id)}
                                            className={`p-5 rounded-2xl border-2 text-left transition-all ${isActive
                                                ? 'bg-amber-950/60 border-amber-400 shadow-lg shadow-amber-900/30'
                                                : 'bg-slate-900/85 border-slate-700 hover:border-slate-500'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="text-lg font-black text-white flex items-center gap-2">
                                                    <span className="text-2xl">{e.icon}</span> {e.name}
                                                </div>
                                                {isActive && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500 text-black font-black">ACTIVE</span>}
                                            </div>
                                            <div className="text-xs font-bold text-emerald-300 mb-1.5">{e.short}</div>
                                            <div className="text-xs text-slate-300">{e.desc}</div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default EconomyPhase;
