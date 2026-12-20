import React, { useState } from 'react';
import { TrendingUp, Coins, Activity, Coffee, Sparkles, Users, ScrollText, MessageCircle, Sprout, Home } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CHARACTERS, getPureMBTI } from '../../data/gameData';
import { getRelationScore, getRelationKey, getWaLevel } from '../../modules/profile';
import { BUILDING_COSTS, CLAN_EDICTS, calculateTurnIncome, computeCastleAdjacencyBonuses } from '../../modules/economy';
import { FACTORS, getSquadFactorExposure } from '../../modules/factorReturns';
import { CastleTileIcon, SamuraiSprite } from '../SamuraiArt.jsx';

const TILE_SIZE = 44;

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
    relations = { scores: {} },
    setRelations = () => { },
    heroStats = {},
    omyoState = null,
    onEndTurn,
    startRecruit,
    onRecruitVisitor
}) => {
    const [activeTab, setActiveTab] = useState('village');
    const [draggedHero, setDraggedHero] = useState(null);
    const [selectedPlacement, setSelectedPlacement] = useState(null);
    const [selectedBuilding, setSelectedBuilding] = useState(null);
    const [toastMsg, setToastMsg] = useState('');

    const myHeroes = placedUnits.filter(hero => hero && hero.mbti);
    const incomePreview = calculateTurnIncome(conquest, castle, omyoState);
    const adjacencyBonuses = computeCastleAdjacencyBonuses(castle, relations);
    const squadExposure = getSquadFactorExposure(placedUnits);
    const portfolioIndex = omyoState?.portfolioIndex || 1.0;
    const benchmarkIndex = omyoState?.benchmarkIndex || 1.0;

    const visitorChar = castle.visitorKey ? CHARACTERS[castle.visitorKey] : null;
    const talkedToday = castle.talkedToday || [];
    const ripeFarmsCount = (castle.buildings || []).filter(b => (b.type === 'RicePaddy' || b.type === 'TeaGarden') && b.readyToHarvest).length;
    const unchattedHousesCount = (castle.buildings || []).filter(b => b.type === 'House' && !talkedToday.includes(b.id)).length;
    const unhousedHeroes = myHeroes.filter(h => !(castle.buildings || []).some(b => b.type === 'House' && b.id === h.mbti));
    const cozyReadyCount = ripeFarmsCount + unchattedHousesCount;

    const notify = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(prev => prev === msg ? '' : prev), 3500);
    };

    // 1-CLICK COZY ACTION: Harvest all ripe crops + chat with every housed hero at once!
    const handleHarvestAndGreetAll = () => {
        let gainedKoku = 0;
        let gainedTea = 0;
        let gainedPrestige = 0;
        let chatted = 0;
        let harvested = 0;

        const nextBuildings = (castle.buildings || []).map(b => {
            if (b.type === 'RicePaddy' && b.readyToHarvest) {
                gainedKoku += 25;
                gainedPrestige += 2;
                harvested++;
                return { ...b, readyToHarvest: false };
            }
            if (b.type === 'TeaGarden' && b.readyToHarvest) {
                gainedTea += 1;
                gainedPrestige += 6;
                harvested++;
                return { ...b, readyToHarvest: false };
            }
            return b;
        });

        const newTalked = [...talkedToday];
        const newScores = { ...(relations?.scores || {}) };

        nextBuildings.forEach(b => {
            if (b.type === 'House' && !newTalked.includes(b.id)) {
                newTalked.push(b.id);
                gainedPrestige += 8;
                chatted++;
                nextBuildings.forEach(other => {
                    if (other.type === 'House' && other.id !== b.id && (Math.abs(b.x - other.x) + Math.abs(b.y - other.y) === 1)) {
                        const key = getRelationKey(b.id, other.id);
                        const cur = newScores[key] ?? getRelationScore(relations, b.id, other.id);
                        newScores[key] = Math.min(100, cur + 4);
                    }
                });
            }
        });

        if (harvested === 0 && chatted === 0) {
            notify("Everyone is happy and fields are harvested! End Turn to grow fresh crops.");
            return;
        }

        setCastle(prev => ({ ...prev, buildings: nextBuildings, talkedToday: newTalked }));
        setRelations({ ...(relations || {}), scores: newScores });
        setResources(prev => ({
            ...prev,
            koku: prev.koku + gainedKoku,
            teaLeaves: (prev.teaLeaves || 0) + gainedTea,
            socialCapital: (prev.socialCapital || 0) + gainedPrestige
        }));

        const parts = [];
        if (gainedKoku > 0) parts.push(`+${gainedKoku}🍚`);
        if (gainedTea > 0) parts.push(`+${gainedTea}🍵`);
        if (gainedPrestige > 0) parts.push(`+${gainedPrestige}✨ Prestige`);
        notify(`✨ Town Tended! (${harvested} harvested, ${chatted} heroes greeted: ${parts.join(' · ')})`);
    };

    // 1-CLICK AUTO-ARRANGE: Place all unhoused squad heroes in a charming connected cluster
    const handleAutoArrangeHouses = () => {
        if (unhousedHeroes.length === 0) {
            notify("All 5 squad heroes already have houses in your town!");
            return;
        }
        const preferredSpots = [
            [4, 4], [5, 4], [4, 5], [5, 5], [3, 4], [6, 4], [4, 3], [5, 3], [3, 5], [6, 5]
        ];
        const nextBuildings = [...(castle.buildings || [])];
        let placed = 0;

        unhousedHeroes.forEach(hero => {
            let spot = preferredSpots.find(([sx, sy]) => !nextBuildings.some(b => b.x === sx && b.y === sy));
            if (!spot) {
                for (let y = 0; y < 10 && !spot; y++) {
                    for (let x = 0; x < 10 && !spot; x++) {
                        if (!nextBuildings.some(b => b.x === x && b.y === y)) spot = [x, y];
                    }
                }
            }
            if (spot) {
                nextBuildings.push({ type: 'House', id: hero.mbti, x: spot[0], y: spot[1] });
                placed++;
            }
        });

        setCastle(prev => ({ ...prev, buildings: nextBuildings }));
        notify(`🏠 Built ${placed} hero manor(s) in a connected courtyard for instant Wa bonuses!`);
    };

    const handleSellKoku = () => {
        if (resources.koku < 20) { notify("Need 20 Rice to trade for 10 Gold."); return; }
        setResources(prev => ({ ...prev, koku: prev.koku - 20, gold: prev.gold + 10 }));
        notify("Traded 20🍚 → 10🪙 Gold");
    };

    const handleBuyTea = () => {
        if (resources.gold < 30) { notify("Need 30 Gold to buy 1 Tea Leaf."); return; }
        setResources(prev => ({ ...prev, gold: prev.gold - 30, teaLeaves: (prev.teaLeaves || 0) + 1 }));
        notify("Purchased 1🍵 Tea Leaf");
    };

    const handleSetTaxPreset = (rate) => {
        const current = conquest.taxRate || 1.0;
        const stabChange = rate < current ? 5 : (rate > current ? -8 : 0);
        setConquest(prev => ({
            ...prev,
            taxRate: rate,
            stability: Math.max(20, Math.min(100, (prev.stability ?? 100) + stabChange))
        }));
        notify(`Tax Policy set to ${Math.round(rate * 100)}%`);
    };

    const placeOnGrid = (x, y, placementItem) => {
        if (!placementItem) return;
        if (castle.buildings.some(b => b.x === x && b.y === y)) {
            notify('Tile occupied! Click an existing building to interact or remove it.');
            return;
        }

        if (placementItem.type !== 'House') {
            const cost = BUILDING_COSTS[placementItem.type];
            if (!cost) return;
            if (resources.gold < cost.gold || resources.koku < cost.koku) {
                notify(`${cost.label} costs ${cost.gold}g${cost.koku ? ` & ${cost.koku}🍚` : ''}.`);
                return;
            }
            setResources(prev => ({ ...prev, gold: prev.gold - cost.gold, koku: prev.koku - cost.koku }));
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
            notify(`Built ${cost.icon} ${cost.label}!`);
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
            notify(`Moved ${hero.name}'s manor!`);
        } else {
            setCastle(prev => ({
                ...prev,
                buildings: [...prev.buildings, { type: 'House', id: hero.mbti, x, y }]
            }));
            notify(`Built manor for ${hero.name}!`);
        }
        setSelectedPlacement(null);
        setDraggedHero(null);
    };

    const handleBuildingClick = (building) => {
        if ((building.type === 'RicePaddy' || building.type === 'TeaGarden') && building.readyToHarvest) {
            if (building.type === 'RicePaddy') {
                setResources(prev => ({ ...prev, koku: prev.koku + 25, socialCapital: (prev.socialCapital || 0) + 2 }));
                notify(`🌾 Harvested +25🍚 Rice & +2✨ Prestige!`);
            } else {
                setResources(prev => ({ ...prev, teaLeaves: (prev.teaLeaves || 0) + 1, socialCapital: (prev.socialCapital || 0) + 6 }));
                notify(`🍃 Picked +1🍵 Tea Leaf & +6✨ Prestige!`);
            }
            setCastle(prev => ({
                ...prev,
                buildings: prev.buildings.map(b => b.id === building.id ? { ...b, readyToHarvest: false } : b)
            }));
            setSelectedBuilding(null);
            return;
        }
        setSelectedBuilding(selectedBuilding?.id === building.id ? null : building);
    };

    const handleChatWithHero = (houseBuilding) => {
        const heroKey = houseBuilding.id;
        const hero = CHARACTERS[heroKey];
        if (!hero || talkedToday.includes(heroKey)) return;

        const newScores = { ...(relations?.scores || {}) };
        castle.buildings.forEach(other => {
            if (other.type === 'House' && other.id !== heroKey && (Math.abs(houseBuilding.x - other.x) + Math.abs(houseBuilding.y - other.y) === 1)) {
                const key = getRelationKey(heroKey, other.id);
                newScores[key] = Math.min(100, getRelationScore(relations, heroKey, other.id) + 6);
            }
        });
        setRelations({ ...(relations || {}), scores: newScores });
        setResources(prev => ({ ...prev, socialCapital: (prev.socialCapital || 0) + 8 }));
        setCastle(prev => ({ ...prev, talkedToday: [...(prev.talkedToday || []), heroKey] }));
        notify(`💬 ${hero.name}: "${hero.quote}" (+8✨ Prestige & +6 Wa)`);
    };

    const handleRemoveBuilding = (building) => {
        setCastle(prev => ({ ...prev, buildings: prev.buildings.filter(b => !(b.x === building.x && b.y === building.y)) }));
        setSelectedBuilding(null);
    };

    const handleGreetVisitor = (inviteWithTea = false) => {
        if (!visitorChar || castle.visitorGreeted) return;
        if (inviteWithTea) {
            if ((resources.teaLeaves || 0) < 1) { notify("Need 1 Tea Leaf to invite!"); return; }
            setResources(prev => ({ ...prev, teaLeaves: prev.teaLeaves - 1, socialCapital: (prev.socialCapital || 0) + 25 }));
            if (onRecruitVisitor) onRecruitVisitor(castle.visitorKey);
            setCastle(prev => ({ ...prev, visitorGreeted: true }));
            notify(`🍵 Shared tea with ${visitorChar.name}! (+25✨ Prestige)`);
        } else {
            setResources(prev => ({ ...prev, socialCapital: (prev.socialCapital || 0) + 12 }));
            setCastle(prev => ({ ...prev, visitorGreeted: true }));
            notify(`🌸 ${visitorChar.name}: "${visitorChar.quote}" (+12✨ Prestige)`);
        }
    };

    const buildableTypes = ['RicePaddy', 'TeaGarden', 'SakuraGarden', 'Shrine'];
    const currentTax = conquest.taxRate || 1.0;

    return (
        <div
            className="flex-1 flex flex-col bg-slate-900 text-white min-h-0 bg-cover bg-center relative"
            style={{ backgroundImage: `url('${import.meta.env.BASE_URL}castle_bg.png')` }}
        >
            <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm pointer-events-none" />

            {/* Clean Floating Toast */}
            {toastMsg && (
                <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-emerald-900/95 border border-emerald-400 text-emerald-100 text-xs sm:text-sm font-bold shadow-2xl">
                    {toastMsg}
                </div>
            )}

            <div className="relative z-10 flex-1 flex flex-col h-full min-h-0">
                {/* Clean Top HUD */}
                <div className="py-2.5 bg-black/90 flex flex-wrap items-center px-5 justify-between gap-2 border-b border-white/10 shrink-0">
                    <div className="flex flex-wrap gap-4 text-white font-mono text-xs sm:text-sm items-center">
                        <span className="text-yellow-400 font-bold" title="Gold (income/turn)">🪙 {resources.gold} <span className="text-[11px] font-normal text-yellow-300/75">(+{incomePreview.goldIncome})</span></span>
                        <span className="text-blue-300 font-bold" title="Rice / Koku">🍚 {resources.koku} <span className="text-[11px] font-normal text-emerald-300">(+{incomePreview.kokuIncome})</span></span>
                        <span className="text-green-400 font-bold" title="Tea Leaves">🍵 {resources.teaLeaves}</span>
                        <span className="text-pink-300 font-bold" title="Cultural Prestige (used for Peaceful Unification)">✨ {resources.socialCapital || 0} <span className="text-[11px] font-normal text-pink-200/80">(+{incomePreview.prestigeIncome})</span></span>
                        {omyoState?.currentRegime && (
                            <button
                                onClick={() => setActiveTab('omyo')}
                                className="flex items-center gap-1 bg-indigo-950/90 hover:bg-indigo-900 border border-indigo-400/50 px-2.5 py-0.5 rounded-full text-xs"
                            >
                                <span>{omyoState.currentRegime.icon}</span>
                                <span className="font-bold text-emerald-300">Omyo {portfolioIndex.toFixed(2)}x</span>
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button onClick={() => setPhase('tea_house')} className="bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5">
                            <Coffee size={14} /> Tea House ({resources.teaLeaves}🍵)
                        </button>
                        {startRecruit && (
                            <button onClick={startRecruit} className="bg-amber-700 hover:bg-amber-600 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5">
                                <Users size={14} /> Squad
                            </button>
                        )}
                        <button
                            onClick={() => {
                                if (!onEndTurn) return;
                                const res = onEndTurn();
                                notify(`Turn Complete! +${res.kokuIncome}🍚, +${res.goldIncome}🪙, +${res.prestigeIncome || 0}✨ · Fresh crops ready!`);
                            }}
                            className="bg-green-600 hover:bg-green-500 px-3.5 py-1.5 rounded-lg text-xs font-bold"
                        >
                            End Turn
                        </button>
                        <button
                            onClick={() => setPhase('conquest_map')}
                            className="bg-blue-600 hover:bg-blue-500 px-4 py-1.5 rounded-lg text-xs font-bold shadow"
                        >
                            World Map →
                        </button>
                    </div>
                </div>

                {/* Clean 3-Tab Bar + One-Click Cozy Controls */}
                <div className="px-5 py-2 bg-slate-900/95 border-b border-slate-700 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex gap-2">
                        <button onClick={() => setActiveTab('village')} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${activeTab === 'village' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                            <Sprout size={14} /> Cozy Village
                        </button>
                        <button onClick={() => setActiveTab('omyo')} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${activeTab === 'omyo' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                            <TrendingUp size={14} /> Omyo Portfolio
                        </button>
                        <button onClick={() => setActiveTab('edicts')} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${activeTab === 'edicts' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                            <ScrollText size={14} /> Clan Edict: {CLAN_EDICTS[conquest.edict || 'balanced']?.name}
                        </button>
                    </div>

                    {activeTab === 'village' && (
                        <div className="flex flex-wrap items-center gap-2">
                            {unhousedHeroes.length > 0 && (
                                <button
                                    onClick={handleAutoArrangeHouses}
                                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white flex items-center gap-1.5 shadow"
                                >
                                    <Home size={13} /> Auto-Place {unhousedHeroes.length} Hero Houses
                                </button>
                            )}
                            <button
                                onClick={handleHarvestAndGreetAll}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${cozyReadyCount > 0
                                    ? 'bg-gradient-to-r from-pink-600 to-amber-500 hover:from-pink-500 hover:to-amber-400 text-white shadow-lg'
                                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                                }`}
                            >
                                <Sparkles size={13} /> Harvest &amp; Greet All {cozyReadyCount > 0 ? `(${cozyReadyCount})` : '✓'}
                            </button>
                        </div>
                    )}
                </div>

                {/* TAB 1: COZY VILLAGE */}
                {activeTab === 'village' && (
                    <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
                        {/* Left Compact Cozy Palette */}
                        <div className="md:w-72 bg-slate-900/90 border-r border-slate-700 p-3.5 overflow-y-auto shrink-0 space-y-4">
                            {/* Daily Visitor Card */}
                            {visitorChar && (
                                <div className="bg-gradient-to-br from-pink-950/70 to-purple-950/70 border border-pink-400/40 rounded-xl p-3 space-y-2">
                                    <div className="flex items-center gap-2">
                                        <SamuraiSprite role={visitorChar.role} isPlayer={true} size={34} />
                                        <div className="min-w-0">
                                            <div className="text-[10px] uppercase font-bold text-pink-300">🌸 Daily Visitor</div>
                                            <div className="text-xs font-bold text-white truncate">{visitorChar.name}</div>
                                        </div>
                                    </div>
                                    <div className="text-[11px] text-slate-200 italic leading-snug">"{visitorChar.quote}"</div>
                                    {castle.visitorGreeted ? (
                                        <div className="text-[11px] text-emerald-300 font-bold">✓ Relaxing in your Castle Town!</div>
                                    ) : (
                                        <div className="flex gap-1.5">
                                            <button onClick={() => handleGreetVisitor(false)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white text-[11px] font-bold py-1.5 rounded-lg">
                                                Chat (+12✨)
                                            </button>
                                            <button onClick={() => handleGreetVisitor(true)} disabled={(resources.teaLeaves || 0) < 1} className="flex-1 bg-pink-600 hover:bg-pink-500 disabled:opacity-40 text-white text-[11px] font-bold py-1.5 rounded-lg">
                                                🍵 Tea (+25✨)
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Build Cozy Structures */}
                            <div>
                                <div className="text-[11px] uppercase font-bold text-slate-400 mb-2">Build Village</div>
                                <div className="grid grid-cols-2 gap-2">
                                    {buildableTypes.map(type => {
                                        const info = BUILDING_COSTS[type];
                                        const isSel = selectedPlacement?.type === type;
                                        return (
                                            <button
                                                key={type}
                                                onClick={() => { setSelectedBuilding(null); setSelectedPlacement(isSel ? null : { type }); }}
                                                className={`p-2 rounded-xl border text-left transition-all flex flex-col items-center text-center gap-1 ${isSel
                                                    ? 'bg-emerald-800/70 border-emerald-400 ring-2 ring-emerald-400/40'
                                                    : 'bg-slate-800/80 border-slate-700 hover:border-slate-500'
                                                }`}
                                                title={info.desc}
                                            >
                                                <CastleTileIcon type={type} size={28} />
                                                <div className="text-[11px] font-bold text-white leading-tight">{info.label}</div>
                                                <div className="text-[10px] font-mono text-amber-300">{info.gold}g{info.koku ? ` · ${info.koku}🍚` : ''}</div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Simple Quick Trade & Tax (No spreadsheet clutter!) */}
                            <div className="bg-slate-800/70 rounded-xl p-3 border border-slate-700 space-y-2">
                                <div className="text-[11px] uppercase font-bold text-slate-400">Market &amp; Tax</div>
                                <div className="flex gap-1.5">
                                    <button onClick={handleSellKoku} disabled={resources.koku < 20} className="flex-1 py-1.5 rounded-lg bg-blue-950/70 hover:bg-blue-900 border border-blue-500/50 disabled:opacity-40 text-[11px] font-bold">
                                        20🍚 → 10🪙
                                    </button>
                                    <button onClick={handleBuyTea} disabled={resources.gold < 30} className="flex-1 py-1.5 rounded-lg bg-green-950/70 hover:bg-green-900 border border-green-500/50 disabled:opacity-40 text-[11px] font-bold">
                                        30🪙 → 1🍵
                                    </button>
                                </div>
                                <div className="flex items-center gap-1 text-[10px]">
                                    <span className="text-slate-400 mr-1">Tax:</span>
                                    {[{ label: 'Low', val: 0.8 }, { label: 'Normal', val: 1.0 }, { label: 'High', val: 1.3 }].map(opt => (
                                        <button
                                            key={opt.label}
                                            onClick={() => handleSetTaxPreset(opt.val)}
                                            className={`flex-1 py-1 rounded font-bold ${Math.abs(currentTax - opt.val) < 0.08 ? 'bg-amber-500 text-black' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Squad Heroes */}
                            <div>
                                <div className="text-[11px] uppercase font-bold text-slate-400 mb-2">Squad Manors ({myHeroes.length})</div>
                                <div className="space-y-1.5">
                                    {myHeroes.map(hero => {
                                        const isHoused = castle.buildings.some(b => b.type === 'House' && b.id === hero.mbti);
                                        const isSel = selectedPlacement?.type === 'House' && selectedPlacement.hero?.mbti === hero.mbti;
                                        const bonus = adjacencyBonuses[hero.mbti];
                                        return (
                                            <button
                                                key={hero.mbti}
                                                onClick={() => { setSelectedBuilding(null); setSelectedPlacement(isSel ? null : { type: 'House', hero }); }}
                                                className={`w-full p-2 rounded-xl border text-left flex items-center gap-2 transition-all ${isSel
                                                    ? 'bg-blue-800/70 border-blue-400'
                                                    : isHoused
                                                        ? 'bg-slate-800/70 border-emerald-500/40 hover:bg-slate-800'
                                                        : 'bg-slate-800 border-slate-700 hover:border-slate-500'
                                                }`}
                                            >
                                                <SamuraiSprite role={hero.role} isPlayer={true} size={28} />
                                                <div className="min-w-0 flex-1">
                                                    <div className="text-xs font-bold text-white truncate">{hero.name}</div>
                                                    <div className="text-[10px] text-slate-400 flex items-center justify-between">
                                                        <span>Lv.{heroStats[hero.mbti]?.level || 1}</span>
                                                        {bonus && (bonus.hp > 0 || bonus.atk > 0) ? (
                                                            <span className="text-emerald-400 font-mono">+{bonus.hp}HP +{bonus.atk}ATK</span>
                                                        ) : (
                                                            <span className={isHoused ? 'text-emerald-400' : 'text-amber-300'}>{isHoused ? '🏠 Housed' : 'Click to place'}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Right: Scenic 10x10 Cozy Castle Courtyard */}
                        <div className="flex-1 p-4 overflow-auto flex flex-col items-center justify-center gap-3">
                            {selectedBuilding && (
                                <div className="bg-slate-800/95 border border-amber-400/50 rounded-full px-4 py-1.5 flex items-center gap-3 text-xs shadow-xl">
                                    <span className="font-bold text-white">
                                        {selectedBuilding.type === 'House' ? `🏠 ${CHARACTERS[selectedBuilding.id]?.name}` : BUILDING_COSTS[selectedBuilding.type]?.label}
                                    </span>
                                    {selectedBuilding.type === 'House' && (
                                        <button
                                            onClick={() => handleChatWithHero(selectedBuilding)}
                                            disabled={talkedToday.includes(selectedBuilding.id)}
                                            className="bg-pink-600 hover:bg-pink-500 disabled:bg-slate-700 disabled:text-slate-400 px-3 py-1 rounded-full font-bold text-white flex items-center gap-1"
                                        >
                                            <MessageCircle size={12} /> {talkedToday.includes(selectedBuilding.id) ? 'Greeted ✓' : 'Chat (+8✨)'}
                                        </button>
                                    )}
                                    <button onClick={() => handleRemoveBuilding(selectedBuilding)} className="text-red-400 hover:text-red-300 font-bold">Remove</button>
                                    <button onClick={() => setSelectedBuilding(null)} className="text-slate-400 hover:text-white">✕</button>
                                </div>
                            )}

                            <div
                                className="relative rounded-2xl border-4 border-amber-700/60 shadow-2xl shrink-0 overflow-hidden"
                                style={{
                                    width: 10 * TILE_SIZE,
                                    height: 10 * TILE_SIZE,
                                    background: 'radial-gradient(circle at center, #14532d 0%, #052e16 100%)'
                                }}
                            >
                                {/* Cozy tile grid */}
                                <div className="absolute inset-0 grid grid-cols-10 grid-rows-10 pointer-events-none">
                                    {Array.from({ length: 100 }).map((_, i) => (
                                        <div key={i} className="border border-emerald-300/10" />
                                    ))}
                                </div>

                                {Array.from({ length: 100 }).map((_, i) => {
                                    const x = i % 10;
                                    const y = Math.floor(i / 10);
                                    return (
                                        <div
                                            key={i}
                                            onDragOver={(e) => e.preventDefault()}
                                            onDrop={() => draggedHero && placeOnGrid(x, y, { type: 'House', hero: draggedHero })}
                                            onClick={() => selectedPlacement && placeOnGrid(x, y, selectedPlacement)}
                                            className={`absolute transition-colors z-10 ${selectedPlacement ? 'hover:bg-amber-400/25 cursor-pointer' : 'hover:bg-white/5'}`}
                                            style={{ left: x * TILE_SIZE, top: y * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE }}
                                        />
                                    );
                                })}

                                {/* Connection Lines (Wa, Sakura, Shrine) */}
                                <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 15 }} width={10 * TILE_SIZE} height={10 * TILE_SIZE}>
                                    {castle.buildings.map((b1, i) =>
                                        castle.buildings.map((b2, j) => {
                                            if (i >= j) return null;
                                            if (Math.abs(b1.x - b2.x) + Math.abs(b1.y - b2.y) !== 1) return null;
                                            let color = null;
                                            if (b1.type === 'House' && b2.type === 'House') {
                                                const lv = getWaLevel(getRelationScore(relations, b1.id, b2.id));
                                                color = lv === 'GOOD' ? '#4ade80' : (lv === 'BAD' ? '#f87171' : '#94a3b8');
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

                                {/* Cozy SVG Village Buildings */}
                                {castle.buildings.map((b, i) => {
                                    const isSel = selectedBuilding?.id === b.id;
                                    const hero = b.type === 'House' ? CHARACTERS[b.id] : null;
                                    return (
                                        <button
                                            key={`${b.id}-${i}`}
                                            onClick={() => handleBuildingClick(b)}
                                            className={`absolute rounded-lg flex flex-col items-center justify-center z-20 transition-transform hover:scale-105 ${isSel ? 'ring-2 ring-yellow-300 bg-black/30' : ''} ${b.readyToHarvest ? 'ring-2 ring-amber-300 animate-pulse bg-amber-500/20' : ''}`}
                                            style={{ left: b.x * TILE_SIZE + 2, top: b.y * TILE_SIZE + 2, width: TILE_SIZE - 4, height: TILE_SIZE - 4 }}
                                            title={hero ? `${hero.name} — Click to Chat` : (b.readyToHarvest ? 'Ready! Click to Harvest' : BUILDING_COSTS[b.type]?.label)}
                                        >
                                            <CastleTileIcon type={b.type} size={b.type === 'House' ? 28 : 34} />
                                            {hero && (
                                                <span className="text-[7px] font-bold text-white bg-slate-950/80 px-1 rounded truncate max-w-full leading-tight -mt-1">
                                                    {hero.name.split(' ')[0]}
                                                </span>
                                            )}
                                            {b.readyToHarvest && (
                                                <span className="absolute -top-1 -right-1 text-[9px] bg-amber-400 text-black font-black rounded-full px-1 leading-tight shadow">!</span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="text-[11px] text-slate-400 flex flex-wrap gap-3 justify-center">
                                <span>{selectedPlacement ? '👆 Click any empty grass tile to place' : 'Tip: Click "Harvest & Greet All" above to tend your entire town in 1 click!'}</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: COMPOUNDING OMYO PORTFOLIO */}
                {activeTab === 'omyo' && (
                    <div className="flex-1 overflow-y-auto p-6">
                        <div className="max-w-5xl mx-auto space-y-5">
                            <div className="bg-gradient-to-r from-indigo-950/90 via-purple-950/90 to-slate-900/90 border border-indigo-400/40 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                                <div>
                                    <div className="text-xs uppercase tracking-widest text-indigo-300 font-bold mb-1">Active Omyo Season</div>
                                    <h2 className="text-2xl font-black text-white flex items-center gap-2">
                                        <span>{omyoState?.currentRegime?.icon || '🌸'}</span>
                                        {omyoState?.currentRegime?.name || 'Spring Awakening'}
                                    </h2>
                                    <p className="text-sm text-slate-300 mt-1">{omyoState?.currentRegime?.desc}</p>
                                </div>
                                <div className="flex gap-4 shrink-0">
                                    <div className="bg-black/40 border border-emerald-500/40 rounded-xl px-4 py-2.5 text-center">
                                        <div className="text-[10px] uppercase text-slate-400">Your Portfolio</div>
                                        <div className={`text-2xl font-black font-mono ${portfolioIndex >= 1 ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {portfolioIndex.toFixed(2)}x
                                        </div>
                                        <div className="text-[10px] text-emerald-300">Income &amp; Army Mult</div>
                                    </div>
                                    <div className="bg-black/40 border border-slate-600 rounded-xl px-4 py-2.5 text-center">
                                        <div className="text-[10px] uppercase text-slate-400">Realm Benchmark</div>
                                        <div className="text-2xl font-black font-mono text-slate-300">{benchmarkIndex.toFixed(2)}x</div>
                                        <div className={`text-[10px] font-bold ${portfolioIndex >= benchmarkIndex ? 'text-emerald-400' : 'text-amber-400'}`}>
                                            Alpha: {portfolioIndex >= benchmarkIndex ? '+' : ''}{((portfolioIndex - benchmarkIndex) * 100).toFixed(1)}%
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4">
                                    <h3 className="text-sm font-bold text-indigo-300 mb-1">Long-Run Compounding Curve</h3>
                                    <p className="text-xs text-slate-400 mb-3">A well-balanced or season-aligned squad compounds both your economy and army strength every turn.</p>
                                    <ResponsiveContainer width="100%" height={240}>
                                        <LineChart data={omyoState?.history || [{ turn: 1, portfolio: 1.0, benchmark: 1.0 }]}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                            <XAxis dataKey="turn" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                            <YAxis domain={['auto', 'auto']} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                            <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #475569', borderRadius: 8, fontSize: 12 }} />
                                            <Legend />
                                            <Line type="monotone" dataKey="portfolio" name="Your Squad Portfolio" stroke="#10b981" strokeWidth={3} dot={{ r: 3 }} isAnimationActive={false} />
                                            <Line type="monotone" dataKey="benchmark" name="Neutral Benchmark" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth={2} dot={false} isAnimationActive={false} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>

                                <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <h3 className="text-sm font-bold text-amber-300">8 Omyo Elements &amp; Squad Alignment</h3>
                                        {startRecruit && (
                                            <button onClick={startRecruit} className="text-xs bg-amber-600 hover:bg-amber-500 px-3 py-1 rounded-lg font-bold text-black">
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

                {/* TAB 3: CLAN EDICTS */}
                {activeTab === 'edicts' && (
                    <div className="flex-1 overflow-y-auto p-6">
                        <div className="max-w-4xl mx-auto">
                            <h2 className="text-xl font-black text-amber-300 mb-1">Clan Edicts (政策)</h2>
                            <p className="text-sm text-slate-300 mb-5">Pick one policy to match your playstyle — switch anytime for free.</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {Object.values(CLAN_EDICTS).map(e => {
                                    const isActive = (conquest.edict || 'balanced') === e.id;
                                    return (
                                        <button
                                            key={e.id}
                                            onClick={() => { setConquest(prev => ({ ...prev, edict: e.id })); notify(`Adopted ${e.name}!`); }}
                                            className={`p-5 rounded-2xl border-2 text-left transition-all ${isActive
                                                ? 'bg-amber-950/60 border-amber-400 shadow-lg'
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
