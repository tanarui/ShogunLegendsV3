import React, { useState } from 'react';
import { Flag, Sword, Shield, Activity, Zap, Coins, Crown, X, Users } from 'lucide-react';
import { MAP_NODES } from '../../data/mapData';
import { getWaBonus } from '../../utils/gameUtils';
import { computeCastleAdjacencyBonuses, grantHeroExp } from '../../modules/economy';
import ResourcePanel from '../shared/ResourcePanel';

const FACTION_META = {
    owned: { label: 'Your Clan', color: 'bg-green-600/95 border-green-300', badge: 'text-green-400' },
    hostile: { label: 'Independent', color: 'bg-red-700/90 border-red-400', badge: 'text-red-400' },
    ai_takeda: { label: 'Takeda Clan', color: 'bg-amber-700/95 border-amber-300', badge: 'text-amber-400' },
    ai_uesugi: { label: 'Uesugi Clan', color: 'bg-cyan-700/95 border-cyan-300', badge: 'text-cyan-400' },
    ai_hojo: { label: 'Hojo Clan', color: 'bg-purple-700/95 border-purple-300', badge: 'text-purple-400' },
    revolting: { label: 'Revolting!', color: 'bg-yellow-500 border-yellow-200 animate-pulse', badge: 'text-yellow-300' }
};

const ConquestMapPhase = ({
    conquest,
    resources,
    setResources,
    setConquest,
    setPhase,
    language,
    isSelectingStart = false,
    userMBTI,
    placedUnits = [],
    heroStats = {},
    setHeroStats,
    castle = { buildings: [] },
    relations = { scores: {} },
    startInvasionBattle,
    onEndTurn,
    handleSaveProfile,
    startRecruit
}) => {
    const [selectedNode, setSelectedNode] = useState(null);
    const [toast, setToast] = useState(null);

    const showToast = (message, type = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    const getNodeStatus = (nodeId) => {
        const nodeData = (conquest.nodes || []).find(n => n.id === nodeId);
        return nodeData ? nodeData.status : 'hostile';
    };

    const ownedNodes = (conquest.nodes || []).filter(n => n.status === 'owned');
    const ownedCount = ownedNodes.length;

    // Check if a node is adjacent to any owned node
    const isAdjacentToOwnedTerritory = (targetNode) => {
        if (ownedNodes.length === 0) return false;
        return ownedNodes.some(ownedNode => {
            const ownedMapNode = MAP_NODES.find(n => n.id === ownedNode.id);
            if (!ownedMapNode) return false;
            const dx = targetNode.x - ownedMapNode.x;
            const dy = targetNode.y - ownedMapNode.y;
            return Math.sqrt(dx * dx + dy * dy) < 25;
        });
    };

    // Distance from NEAREST owned province (supply line extends as you conquer!)
    const getDistanceFromNearestOwned = (targetNode) => {
        if (ownedNodes.length === 0) return 0;
        let minDist = Infinity;
        ownedNodes.forEach(ownedNode => {
            const ownedMapNode = MAP_NODES.find(n => n.id === ownedNode.id);
            if (!ownedMapNode) return;
            const dx = targetNode.x - ownedMapNode.x;
            const dy = targetNode.y - ownedMapNode.y;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d < minDist) minDist = d;
        });
        return minDist === Infinity ? 0 : minDist;
    };

    // Scale map X coordinate slightly inward (5%..91%) so far-right province labels never clip
    const getDisplayX = (x) => 4 + (x * 0.89);

    // Invasion costs scale gently from nearest owned province + tier
    const getInvasionCosts = (targetNode) => {
        const distance = getDistanceFromNearestOwned(targetNode);
        const tier = targetNode.baseDifficulty || 1;
        return {
            koku: Math.floor(45 + (distance * 1.0) + (tier * 6)),
            gold: Math.floor(20 + (distance * 0.4) + (tier * 4))
        };
    };

    // Compute predicted Auto-Resolve win chance (factors in Hero Levels, Captain Level, Wa, Castle Bonuses, Difficulty)
    const getAutoResolveChance = (targetNode) => {
        if (!placedUnits || placedUnits.length === 0) return 0;

        let totalWaBonus = 0;
        let totalLevels = 0;
        const adjBonuses = computeCastleAdjacencyBonuses(castle, relations);
        let castlePower = 0;

        placedUnits.forEach(unit => {
            const wa = getWaBonus(userMBTI, unit.mbti);
            totalWaBonus += (wa.stats.hp || 0) + (wa.stats.atk || 0) * 2;
            totalLevels += (heroStats[unit.mbti]?.level || 1);
            const b = adjBonuses[unit.mbti];
            if (b) {
                castlePower += (b.hp || 0) * 0.2 + (b.atk || 0) * 1.2 + (b.def || 0) * 0.8;
            }
        });

        const avgWa = totalWaBonus / placedUnits.length;
        const avgLevel = totalLevels / placedUnits.length;
        const captainLevel = conquest.captainLevel || 1;

        let effectiveDifficulty = targetNode.baseDifficulty || 1;
        if (conquest.coalitionActive && (targetNode.status || '').startsWith('ai_')) {
            effectiveDifficulty += 1.5;
        }

        const baseChance = 0.56 - (effectiveDifficulty * 0.068);
        const levelBonus = (avgLevel - 1) * 0.038;
        const captainBonus = (captainLevel - 1) * 0.035;
        const waAndCastleBonus = (avgWa * 0.007) + (castlePower * 0.0035);

        return Math.max(0.15, Math.min(0.92, baseChance + levelBonus + captainBonus + waAndCastleBonus));
    };

    const getCaptainTrainCost = () => {
        const currentLevel = conquest.captainLevel || 1;
        return 60 + ((currentLevel - 1) * 45);
    };

    const handleNodeClick = (node) => {
        const status = getNodeStatus(node.id);
        setSelectedNode({ ...node, status });
    };

    // Initialize full 20-province map with 1 Player Capital + 3 Rival Clans + 16 Hostile Provinces
    const handleConfirmStart = () => {
        if (!selectedNode) return;
        const playerStartId = selectedNode.id;

        const takedaStart = playerStartId !== 'kai' ? 'kai' : 'shinano';
        const uesugiStart = playerStartId !== 'echizen' ? 'echizen' : 'kozuke';
        const hojoStart = playerStartId !== 'sagami' ? 'sagami' : 'musashi';

        const initializedNodes = MAP_NODES.map(n => {
            if (n.id === playerStartId) return { id: n.id, status: 'owned' };
            if (n.id === takedaStart) return { id: n.id, status: 'ai_takeda' };
            if (n.id === uesugiStart) return { id: n.id, status: 'ai_uesugi' };
            if (n.id === hojoStart) return { id: n.id, status: 'ai_hojo' };
            return { id: n.id, status: 'hostile' };
        });

        setConquest({
            ...conquest,
            nodes: initializedNodes,
            captainLevel: 1,
            stability: 100,
            taxRate: 1.0,
            gameTime: 0,
            coalitionActive: false,
            targetNodeId: null
        });
        setPhase('select_mbti');
    };

    const handleInvasion = (targetNode) => {
        if (!placedUnits || placedUnits.length < 5) {
            showToast("Recruit a full 5-hero squad in War Council before invading!", 'error');
            return;
        }
        const costs = getInvasionCosts(targetNode);
        if (resources.koku < costs.koku || resources.gold < costs.gold) {
            showToast(`Not enough resources! Need ${costs.koku} Koku and ${costs.gold} Gold.`, 'error');
            return;
        }

        const newKoku = resources.koku - costs.koku;
        const newGold = resources.gold - costs.gold;
        const winChance = getAutoResolveChance(targetNode);
        const isVictory = Math.random() < winChance;

        if (isVictory) {
            const newNodes = conquest.nodes.filter(n => n.id !== targetNode.id);
            newNodes.push({ id: targetNode.id, status: 'owned' });

            const goldReward = 35 + (targetNode.baseDifficulty * 12);
            const kokuReward = 10 + (targetNode.baseDifficulty * 3);
            setResources({
                ...resources,
                gold: newGold + goldReward,
                koku: newKoku + kokuReward,
                teaLeaves: (resources.teaLeaves || 0) + 1
            });

            const newOwnedCount = newNodes.filter(n => n.status === 'owned').length;
            setConquest({
                ...conquest,
                nodes: newNodes,
                coalitionActive: newOwnedCount >= 10 || conquest.coalitionActive
            });

            // Grant EXP on Auto-Resolve victory too
            let levelMsg = '';
            if (setHeroStats) {
                const expGain = 35 + (targetNode.baseDifficulty * 15);
                const expRes = grantHeroExp(heroStats, placedUnits.map(u => u.mbti), expGain);
                setHeroStats(expRes.heroStats);
                if (expRes.levelUps.length > 0) {
                    levelMsg = ` Level Up: ${expRes.levelUps.map(l => `${l.name} Lv.${l.newLevel}`).join(', ')}!`;
                }
            }

            setSelectedNode(null);
            if (newOwnedCount >= MAP_NODES.length) {
                setPhase('shogun_victory');
                return;
            }
            showToast(`Victory! Conquered ${targetNode.name}! +${goldReward} Gold, +${kokuReward} Koku, +1 Tea.${levelMsg}`, 'success');
        } else {
            const goldLoss = Math.min(newGold, 15);
            setResources({ ...resources, gold: Math.max(0, newGold - goldLoss), koku: newKoku });
            if (setHeroStats) {
                const expRes = grantHeroExp(heroStats, placedUnits.map(u => u.mbti), 15);
                setHeroStats(expRes.heroStats);
            }
            showToast(`Defeat at ${targetNode.name}! (Win Chance was ${(winChance * 100).toFixed(0)}%). Try playing the battle manually or upgrading your Castle & Captain!`, 'error');
        }
    };

    const handleManualInvasion = (node) => {
        if (!placedUnits || placedUnits.length < 5) {
            showToast("Recruit a full 5-hero squad in War Council before invading!", 'error');
            return;
        }
        const costs = getInvasionCosts(node);
        if (resources.koku < costs.koku || resources.gold < costs.gold) {
            showToast(`Not enough resources! Need ${costs.koku} Koku and ${costs.gold} Gold.`, 'error');
            return;
        }
        if (startInvasionBattle) {
            startInvasionBattle(node, costs);
        }
    };

    const handleTrainCaptain = () => {
        const currentLevel = conquest.captainLevel || 1;
        if (currentLevel >= 10) {
            showToast("Captain is already at Maximum Level (10)!", 'info');
            return;
        }
        const cost = getCaptainTrainCost();
        if (resources.gold < cost) {
            showToast(`Not enough Gold! Need ${cost} Gold to train Captain.`, 'error');
            return;
        }
        setResources({ ...resources, gold: resources.gold - cost });
        setConquest({ ...conquest, captainLevel: currentLevel + 1 });
        showToast(`Captain trained to Level ${currentLevel + 1}! Army combat power +5% & border defense strengthened.`, 'success');
    };

    const handleBribeAnnex = (node) => {
        const costs = getInvasionCosts(node);
        const bribeKoku = costs.koku * 3;
        const bribeGold = costs.gold * 3;

        if (resources.koku < bribeKoku || resources.gold < bribeGold) {
            showToast(`Bribing requires ${bribeKoku} Koku and ${bribeGold} Gold.`, 'error');
            return;
        }

        setResources({ ...resources, koku: resources.koku - bribeKoku, gold: resources.gold - bribeGold });

        const newNodes = conquest.nodes.filter(n => n.id !== node.id);
        newNodes.push({ id: node.id, status: 'owned' });
        const newOwnedCount = newNodes.filter(n => n.status === 'owned').length;
        setConquest({
            ...conquest,
            nodes: newNodes,
            coalitionActive: newOwnedCount >= 10 || conquest.coalitionActive
        });
        setSelectedNode(null);

        if (newOwnedCount >= MAP_NODES.length) {
            setPhase('shogun_victory');
            return;
        }
        showToast(`Diplomatically annexed ${node.name} for ${bribeKoku} Koku & ${bribeGold} Gold!`, 'success');
    };

    return (
        <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden relative">
            {/* Toast Banner (positioned at bottom so it never overlaps top controls or right drawer) */}
            {toast && (
                <div className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl shadow-2xl border-2 flex items-center gap-3 max-w-xl ${toast.type === 'error'
                    ? 'bg-red-900/95 border-red-400 text-red-100'
                    : toast.type === 'success'
                        ? 'bg-green-900/95 border-green-400 text-green-100'
                        : 'bg-slate-800/95 border-blue-400 text-blue-100'
                    }`}>
                    <span className="text-sm font-medium">{toast.message}</span>
                    <button onClick={() => setToast(null)} className="text-white/70 hover:text-white"><X size={16} /></button>
                </div>
            )}

            {/* HUD */}
            {isSelectingStart ? (
                <div className="min-h-16 py-3 bg-gradient-to-r from-amber-950 via-black to-amber-950 flex items-center px-6 justify-between z-10 border-b border-amber-500/40 shrink-0">
                    <div>
                        <div className="text-xs uppercase tracking-widest text-amber-400 font-bold">Campaign Setup — Step 1 of 3</div>
                        <h2 className="text-lg font-black text-white">Choose Your Starting Capital Province</h2>
                    </div>
                    <button
                        className="bg-slate-800 hover:bg-slate-700 px-4 py-1.5 rounded text-xs font-bold text-slate-200 border border-slate-600"
                        onClick={() => setPhase('intro')}
                    >
                        ← Title Screen
                    </button>
                </div>
            ) : (
                <>
                    <div className="min-h-16 py-2 bg-black/85 flex flex-wrap items-center px-6 justify-between gap-3 z-10 border-b border-white/10 shrink-0">
                        <div className="flex flex-wrap gap-5 text-white font-mono text-sm items-center">
                            <div className="flex items-center gap-1.5 text-emerald-400 font-bold bg-emerald-950/60 px-2.5 py-1 rounded border border-emerald-500/40">
                                <Crown size={15} /> {ownedCount}/{MAP_NODES.length} Provinces
                            </div>
                            <div className="text-xs text-slate-400">Turn {(conquest.gameTime || 0) + 1}</div>
                            <div className="flex items-center gap-1.5 text-yellow-400">
                                <Coins size={16} /> {resources.gold} Gold
                            </div>
                            <div className="flex items-center gap-1.5 text-blue-300">
                                <span>🍚</span> {resources.koku} Koku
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
                        <div className="flex gap-2">
                            {startRecruit && (
                                <button
                                    className="bg-amber-700 hover:bg-amber-600 px-3 py-1.5 rounded text-xs font-bold text-white transition-colors flex items-center gap-1"
                                    onClick={startRecruit}
                                >
                                    <Users size={14} /> War Council
                                </button>
                            )}
                            <button
                                className="bg-green-700 hover:bg-green-600 px-3 py-1.5 rounded text-xs font-bold text-white transition-colors"
                                onClick={() => {
                                    if (handleSaveProfile) {
                                        handleSaveProfile(true);
                                        showToast("Campaign progress saved!", 'success');
                                    }
                                }}
                            >
                                Save Game
                            </button>
                            <button
                                className="bg-blue-600 hover:bg-blue-500 px-3 py-1.5 rounded text-xs font-bold text-white transition-colors"
                                onClick={() => setPhase('economy')}
                            >
                                Go to Castle
                            </button>
                        </div>
                    </div>

                    {/* Resource Management Ribbon */}
                    <ResourcePanel
                        resources={resources}
                        setResources={setResources}
                        conquest={conquest}
                        setConquest={setConquest}
                        setPhase={setPhase}
                        showEndTurn={true}
                        onEndTurn={onEndTurn}
                    />
                </>
            )}

            {/* MAP */}
            <div className="flex-1 bg-slate-900 relative overflow-auto p-6">
                {/* Legend */}
                {!isSelectingStart && (
                    <div className="max-w-[1000px] mx-auto mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                        <div className="flex flex-wrap items-center gap-4">
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-green-600 border border-green-300 inline-block"></span> Yours</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-red-700 border border-red-400 inline-block"></span> Independent</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-700 border border-amber-300 inline-block"></span> Takeda</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-cyan-700 border border-cyan-300 inline-block"></span> Uesugi</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-purple-700 border border-purple-300 inline-block"></span> Hojo</span>
                            <span className="text-yellow-300 font-semibold">✨ Glowing Ring = Bordering &amp; Invadable</span>
                        </div>
                        {conquest.coalitionActive && (
                            <span className="px-2 py-0.5 rounded bg-red-900/70 border border-red-500 text-red-200 font-bold text-[11px]">
                                ⚠️ Grand Coalition Active
                            </span>
                        )}
                    </div>
                )}

                <div className="relative w-[1000px] h-[720px] bg-slate-900 rounded-xl border border-slate-700 shadow-2xl mx-auto overflow-hidden">
                    {/* Historic Map Background */}
                    <div
                        className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-screen pointer-events-none"
                        style={{ backgroundImage: `url('${import.meta.env.BASE_URL}map_bg.png')` }}
                    />

                    {/* SVG Connections Layer */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
                        {MAP_NODES.map((node, i) => {
                            return MAP_NODES.slice(i + 1).map(targetNode => {
                                const dx = targetNode.x - node.x;
                                const dy = targetNode.y - node.y;
                                const distance = Math.sqrt(dx * dx + dy * dy);
                                if (distance < 25) {
                                    const s1 = getNodeStatus(node.id);
                                    const s2 = getNodeStatus(targetNode.id);
                                    const bothOwned = s1 === 'owned' && s2 === 'owned';
                                    const frontier = (s1 === 'owned' && s2 !== 'owned') || (s2 === 'owned' && s1 !== 'owned');
                                    return (
                                        <line
                                            key={`edge-${node.id}-${targetNode.id}`}
                                            x1={`${getDisplayX(node.x)}%`}
                                            y1={`${node.y}%`}
                                            x2={`${getDisplayX(targetNode.x)}%`}
                                            y2={`${targetNode.y}%`}
                                            stroke={bothOwned ? "rgba(34, 197, 94, 0.55)" : frontier ? "rgba(251, 191, 36, 0.45)" : "rgba(255, 255, 255, 0.14)"}
                                            strokeWidth={bothOwned ? "3" : frontier ? "2" : "1"}
                                            strokeDasharray={bothOwned ? "none" : "4 4"}
                                        />
                                    );
                                }
                                return null;
                            });
                        })}
                    </svg>

                    {/* Render Nodes */}
                    {MAP_NODES.map(node => {
                        const status = isSelectingStart ? 'hostile' : getNodeStatus(node.id);
                        const meta = FACTION_META[status] || FACTION_META.hostile;
                        const isAdjacent = !isSelectingStart && status !== 'owned' && isAdjacentToOwnedTerritory(node);
                        const isSelected = selectedNode?.id === node.id;

                        return (
                            <div key={node.id} style={{ left: `${getDisplayX(node.x)}%`, top: `${node.y}%` }} className="absolute -translate-x-1/2 -translate-y-1/2 z-10">
                                <button
                                    onClick={() => handleNodeClick(node)}
                                    className={`relative w-9 h-9 rounded-full border-2 ${meta.color} ${isSelected ? 'border-white scale-125 z-20 shadow-[0_0_18px_rgba(255,255,255,0.9)]' : 'shadow-lg'} ${isAdjacent ? 'ring-2 ring-yellow-300/90 animate-pulse' : (!isSelectingStart && status !== 'owned' ? 'opacity-70' : '')} hover:scale-115 transition-all duration-200 flex items-center justify-center`}
                                >
                                    {status === 'owned' && <Flag size={15} className="text-white drop-shadow-md" />}
                                    {status === 'revolting' && <Activity size={15} className="text-black drop-shadow-md" />}
                                    {status !== 'owned' && status !== 'revolting' && <Sword size={14} className="text-white drop-shadow-md" />}

                                    {status !== 'owned' && (
                                        <div className="absolute -top-1.5 -right-1.5 bg-slate-950/90 px-1 rounded-full border border-slate-600 text-[9px] font-bold text-amber-300">
                                            T{node.baseDifficulty}
                                        </div>
                                    )}
                                </button>
                                <div className="absolute top-10 left-1/2 -translate-x-1/2 whitespace-nowrap pointer-events-none">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase text-white border backdrop-blur-sm shadow-xl ${isAdjacent ? 'bg-amber-950/90 border-amber-400/70' : 'bg-slate-900/85 border-slate-700'}`}>
                                        {node.name}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* SIDEBAR PANEL */}
            {selectedNode && (() => {
                const liveStatus = isSelectingStart ? 'select' : getNodeStatus(selectedNode.id);
                const liveNode = { ...selectedNode, status: liveStatus };
                const factionInfo = FACTION_META[liveStatus] || FACTION_META.hostile;
                const isAdjacent = !isSelectingStart && liveStatus !== 'owned' && isAdjacentToOwnedTerritory(liveNode);
                const invasionCosts = getInvasionCosts(liveNode);
                const winChance = getAutoResolveChance(liveNode);
                const hasFullSquad = placedUnits && placedUnits.length >= 5;
                const canAffordInvasion = resources.koku >= invasionCosts.koku && resources.gold >= invasionCosts.gold;
                const bribeKoku = invasionCosts.koku * 3;
                const bribeGold = invasionCosts.gold * 3;
                const trainCost = getCaptainTrainCost();

                return (
                    <div className="absolute right-0 top-0 bottom-0 w-80 bg-slate-900/95 border-l border-white/15 p-6 shadow-2xl backdrop-blur-md animate-in slide-in-from-right z-30 overflow-y-auto">
                        <div className="flex items-center justify-between mb-1">
                            <h2 className="text-xl font-bold text-white">{liveNode.name}</h2>
                            <button
                                onClick={() => setSelectedNode(null)}
                                className="text-gray-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
                                title="Close Panel"
                            >
                                ✕
                            </button>
                        </div>
                        <div className={`text-xs mb-5 uppercase tracking-wider font-bold ${isSelectingStart ? 'text-amber-400' : factionInfo.badge}`}>
                            {isSelectingStart ? "Potential Capital" : factionInfo.label} · {liveNode.region}
                        </div>

                        <div className="space-y-4">
                            <div className="bg-slate-800 p-3.5 rounded-lg flex items-center justify-between">
                                <div>
                                    <div className="text-xs text-gray-400 uppercase">Difficulty</div>
                                    <div className="text-xl font-bold text-white">Tier {liveNode.baseDifficulty}</div>
                                </div>
                                {!isSelectingStart && liveStatus !== 'owned' && hasFullSquad && (
                                    <div className="text-right">
                                        <div className="text-xs text-gray-400 uppercase">Auto-Win Est.</div>
                                        <div className={`text-lg font-bold ${winChance >= 0.65 ? 'text-green-400' : winChance >= 0.45 ? 'text-yellow-400' : 'text-red-400'}`}>
                                            {(winChance * 100).toFixed(0)}%
                                        </div>
                                    </div>
                                )}
                            </div>

                            {isSelectingStart ? (
                                <div className="space-y-4">
                                    <div className="text-amber-300 text-sm">
                                        Select this province as your starting capital. Lower Tier provinces (Tier 1-2 like Yamashiro or Yamato) give an easier early expansion.
                                    </div>
                                    <button
                                        onClick={handleConfirmStart}
                                        className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-900/50">
                                        <Flag size={18} /> Confirm Capital
                                    </button>
                                </div>
                            ) : liveStatus === 'owned' ? (
                                <div className="space-y-4">
                                    <div className="text-green-400 text-sm">Under your control. Generates +15 Koku &amp; +5 Gold per turn.</div>
                                    <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700 text-xs text-slate-300 space-y-1">
                                        <div className="font-bold text-purple-300">Captain Lv.{conquest.captainLevel || 1} / 10</div>
                                        <div>• Army Combat Power: +{((conquest.captainLevel || 1) - 1) * 5}%</div>
                                        <div>• Stronger defense against AI border raids</div>
                                    </div>
                                    <button
                                        onClick={handleTrainCaptain}
                                        disabled={(conquest.captainLevel || 1) >= 10 || resources.gold < trainCost}
                                        className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-400 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors">
                                        <Shield size={18} /> {(conquest.captainLevel || 1) >= 10 ? 'Captain Max Level' : `Train Captain (${trainCost}g)`}
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <div className="text-red-300 text-sm">
                                        {liveStatus.startsWith('ai_')
                                            ? `Held by ${factionInfo.label}. Conquer in battle or annex via diplomacy.`
                                            : 'Independent hostile province. Conquer to expand your domain.'}
                                    </div>

                                    {isAdjacent ? (
                                        <div className="text-xs text-gray-300 bg-slate-800 p-3 rounded-lg border border-slate-700 space-y-1">
                                            <div className="font-bold text-white">Invasion Supply Cost:</div>
                                            <div className="flex justify-between">
                                                <span>🍚 Koku: <b className={resources.koku >= invasionCosts.koku ? 'text-blue-300' : 'text-red-400'}>{invasionCosts.koku}</b></span>
                                                <span>🪙 Gold: <b className={resources.gold >= invasionCosts.gold ? 'text-yellow-400' : 'text-red-400'}>{invasionCosts.gold}</b></span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-xs text-orange-300 bg-slate-800 p-3 rounded-lg border border-orange-600/70">
                                            <div className="font-bold mb-1">🔒 Not Adjacent</div>
                                            <div>Conquer a neighboring province first to reach {liveNode.name}.</div>
                                        </div>
                                    )}

                                    <div className="flex flex-col gap-2 w-full">
                                        <button
                                            disabled={!isAdjacent || !canAffordInvasion || !hasFullSquad}
                                            onClick={() => handleManualInvasion(liveNode)}
                                            className={`w-full font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-lg ${isAdjacent && canAffordInvasion && hasFullSquad
                                                ? 'bg-orange-600 hover:bg-orange-500 text-white shadow-orange-900/50'
                                                : 'bg-gray-700 text-gray-400 cursor-not-allowed opacity-60'
                                                }`}>
                                            <Sword size={18} /> Invade (Play Battle)
                                        </button>

                                        <button
                                            disabled={!isAdjacent || !canAffordInvasion || !hasFullSquad}
                                            onClick={() => handleInvasion(liveNode)}
                                            className={`w-full font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-lg text-sm ${isAdjacent && canAffordInvasion && hasFullSquad
                                                ? 'bg-red-700 hover:bg-red-600 text-white shadow-red-900/50'
                                                : 'bg-gray-700 text-gray-400 cursor-not-allowed opacity-60'
                                                }`}>
                                            <Zap size={16} /> Auto-Resolve ({(winChance * 100).toFixed(0)}%)
                                        </button>

                                        {liveStatus.startsWith('ai_') && (
                                            <button
                                                disabled={!isAdjacent || resources.koku < bribeKoku || resources.gold < bribeGold}
                                                onClick={() => handleBribeAnnex(liveNode)}
                                                className={`w-full font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-lg text-xs ${isAdjacent && resources.koku >= bribeKoku && resources.gold >= bribeGold
                                                    ? 'bg-yellow-600 hover:bg-yellow-500 text-white shadow-yellow-900/50'
                                                    : 'bg-gray-800 cursor-not-allowed text-gray-500 border border-gray-700'
                                                    }`}>
                                                <span>💰</span> Bribe &amp; Annex ({bribeKoku}🍚 / {bribeGold}🪙)
                                            </button>
                                        )}
                                    </div>

                                    {!hasFullSquad && (
                                        <div className="text-xs text-amber-400 text-center bg-amber-950/40 p-2 rounded border border-amber-600/40">
                                            Recruit 5 heroes in War Council before invading!
                                        </div>
                                    )}

                                    {isAdjacent && !canAffordInvasion && (
                                        <div className="text-xs text-red-400 text-center">
                                            Need
                                            {resources.koku < invasionCosts.koku ? ` ${invasionCosts.koku - resources.koku} more Koku` : ''}
                                            {resources.koku < invasionCosts.koku && resources.gold < invasionCosts.gold ? ' and' : ''}
                                            {resources.gold < invasionCosts.gold ? ` ${invasionCosts.gold - resources.gold} more Gold` : ''}
                                            . End Turn or trade Koku!
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                );
            })()}
        </div>
    );
};

export default ConquestMapPhase;
