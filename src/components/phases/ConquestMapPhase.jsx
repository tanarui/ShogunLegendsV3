import React, { useState } from 'react';
import { Flag, Sword, Shield, Activity, Zap, Coins, Swords } from 'lucide-react';
import { MAP_NODES } from '../../data/mapData';
import { getWaBonus } from '../../utils/gameUtils';
import ResourcePanel from '../shared/ResourcePanel';

const ConquestMapPhase = ({
    conquest,
    resources,
    setResources,
    setConquest,
    setPhase,
    language,
    isSelectingStart = false,
    userMBTI,
    placedUnits,
    startInvasionBattle,
    onEndTurn,
    handleSaveProfile
}) => {
    const [selectedNode, setSelectedNode] = useState(null);

    const getNodeStatus = (nodeId) => {
        const nodeData = conquest.nodes.find(n => n.id === nodeId);
        return nodeData ? nodeData.status : 'locked';
    };

    // Check if a node is adjacent to any owned node
    const isAdjacentToOwnedTerritory = (targetNode) => {
        const ownedNodes = conquest.nodes.filter(n => n.status === 'owned');
        if (ownedNodes.length === 0) return false;

        // Check if target node is adjacent to any owned node
        return ownedNodes.some(ownedNode => {
            const ownedMapNode = MAP_NODES.find(n => n.id === ownedNode.id);
            if (!ownedMapNode) return false;

            // Consider nodes adjacent if distance < threshold (25 units on the map)
            const dx = targetNode.x - ownedMapNode.x;
            const dy = targetNode.y - ownedMapNode.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            return distance < 25; // Adjacency threshold
        });
    };


    // Calculate distance from capital (first owned node) to target node
    const getDistanceFromCapital = (targetNode) => {
        const capital = conquest.nodes.find(n => n.status === 'owned');
        if (!capital) return 0;

        const capitalMapNode = MAP_NODES.find(n => n.id === capital.id);
        if (!capitalMapNode) return 0;

        // Euclidean distance
        const dx = targetNode.x - capitalMapNode.x;
        const dy = targetNode.y - capitalMapNode.y;
        return Math.sqrt(dx * dx + dy * dy);
    };

    // Calculate invasion costs based on distance
    const getInvasionCosts = (targetNode) => {
        const distance = getDistanceFromCapital(targetNode);
        const baseCostKoku = 50;
        const baseCostGold = 25;
        const kokuPerDistance = 2; // Reduced from 10 to make map conquerable
        const goldPerDistance = 1; // Reduced from 5

        return {
            koku: Math.floor(baseCostKoku + (distance * kokuPerDistance)),
            gold: Math.floor(baseCostGold + (distance * goldPerDistance))
        };
    };

    const handleNodeClick = (node) => {
        const status = getNodeStatus(node.id);
        setSelectedNode({ ...node, status });
    };

    const handleConfirmStart = () => {
        if (!selectedNode) return;
        // Set this node as owned and mark as capital
        const newNodes = [{ id: selectedNode.id, status: 'owned' }];
        setConquest({ ...conquest, nodes: newNodes });
        setPhase('select_mbti'); // Proceed to Step 3: Hero Selection
    };

    const handleInvasion = (targetNode) => {
        const costs = getInvasionCosts(targetNode);

        // Check if player has enough resources
        if (resources.koku < costs.koku || resources.gold < costs.gold) {
            alert(`Not enough resources! Need ${costs.koku} Koku and ${costs.gold} Gold to invade.`);
            return;
        }

        // Deduct invasion costs
        const newKoku = resources.koku - costs.koku;
        const newGold = resources.gold - costs.gold;

        // Calculate win chance based on average Wa level
        let totalWaBonus = 0;
        placedUnits.forEach(unit => {
            const wa = getWaBonus(userMBTI, unit.mbti);
            // Perfect Wa = +15, Great Wa = +10, Neutral = 0, Bad Wa = -5
            const waValue = (wa.stats.hp || 0) + (wa.stats.atk || 0) * 2;
            totalWaBonus += waValue;
        });
        const avgWa = totalWaBonus / placedUnits.length;

        // Base win chance based on node difficulty
        let effectiveDifficulty = targetNode.baseDifficulty;
        if (conquest.coalitionActive && targetNode.status.startsWith('ai_')) {
            effectiveDifficulty += 3; // Coalition bonus!
        }
        
        const baseChance = 0.6 - (effectiveDifficulty * 0.05);
        const winChance = Math.max(0.1, Math.min(0.95, baseChance + (avgWa * 0.02)));

        const roll = Math.random();
        const isVictory = roll < winChance;

        if (isVictory) {
            // Claim the node
            const newNodes = conquest.nodes.filter(n => n.id !== targetNode.id);
            newNodes.push({ id: targetNode.id, status: 'owned' });

            // Grant rewards
            const goldReward = 50 + (targetNode.baseDifficulty * 20);
            setResources({ ...resources, gold: newGold + goldReward, koku: newKoku });
            setConquest({ ...conquest, nodes: newNodes });

            alert(`Victory! Captured ${targetNode.name}. Earned ${goldReward} Gold. Spent ${costs.koku} Koku and ${costs.gold} Gold. (Win Chance: ${(winChance * 100).toFixed(1)}%)`);
        } else {
            // Loss - small penalty
            const goldLoss = 20;
            setResources({ ...resources, gold: Math.max(0, newGold - goldLoss), koku: newKoku });
            alert(`Defeat! Lost ${goldLoss} Gold. Spent ${costs.koku} Koku and ${costs.gold} Gold. (Win Chance: ${(winChance * 100).toFixed(1)}%)`);
        }

        setSelectedNode(null);
        // Transition to economy phase after invasion
        setPhase('economy');
    };

    const handleManualInvasion = (node) => {
        const costs = getInvasionCosts(node);
        if (resources.koku < costs.koku || resources.gold < costs.gold) {
            alert(`Not enough resources! Need ${costs.koku} Koku and ${costs.gold} Gold to invade.`);
            return;
        }
        startInvasionBattle(node, costs);
    };

    const handleTrainCaptain = () => {
        const currentLevel = conquest.captainLevel || 1;
        if (currentLevel >= 10) {
            alert("Captain is already at Maximum Level (10)!");
            return;
        }
        const cost = 100 * Math.pow(2, currentLevel - 1);
        if (resources.gold < cost) {
            alert(`Not enough Gold! Need ${cost} Gold.`);
            return;
        }
        setResources({ ...resources, gold: resources.gold - cost });
        setConquest({ ...conquest, captainLevel: currentLevel + 1 });
    };

    const handleBribeAnnex = (node) => {
        const costs = getInvasionCosts(node);
        const bribeKoku = costs.koku * 5;
        const bribeGold = costs.gold * 5;

        if (resources.koku < bribeKoku || resources.gold < bribeGold) {
            alert(`Not enough resources! Bribing this clan requires ${bribeKoku} Koku and ${bribeGold} Gold.`);
            return;
        }

        if (!window.confirm(`Spend ${bribeKoku} Koku and ${bribeGold} Gold to instantly annex ${node.name}?`)) {
            return;
        }

        setResources({ ...resources, koku: resources.koku - bribeKoku, gold: resources.gold - bribeGold });
        
        const newNodes = conquest.nodes.filter(n => n.id !== node.id);
        newNodes.push({ id: node.id, status: 'owned' });
        setConquest({ ...conquest, nodes: newNodes });
        setSelectedNode(null);
        alert(`Successfully annexed ${node.name} through diplomatic bribery!`);
    };

    return (
        <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden">
            {/* HUD */}
            <div className="h-16 bg-black/80 flex items-center px-6 justify-between z-10 border-b border-white/10">
                <div className="flex gap-6 text-white font-mono">
                    <div className="flex items-center gap-2 text-yellow-400">
                        <Coins size={18} /> {resources.gold} Gold
                    </div>
                    <div className="flex items-center gap-2 text-blue-300">
                        <span className="text-xl">🍚</span> {resources.koku} Koku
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
                <div className="flex gap-4">
                    <button 
                        className="bg-green-700 hover:bg-green-600 px-4 py-1 rounded text-sm text-white transition-colors" 
                        onClick={() => {
                            if (handleSaveProfile) {
                                handleSaveProfile();
                                alert("Game Saved!");
                            }
                        }}
                    >
                        Save Game
                    </button>
                    <button className="bg-slate-700 hover:bg-slate-600 px-4 py-1 rounded text-sm text-white transition-colors" onClick={() => setPhase('economy')}>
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

            {/* MAP */}
            <div className="flex-1 bg-slate-900 relative overflow-auto p-10 cursor-move">
                <div className="relative w-[1000px] h-[800px] bg-slate-900 rounded-xl border border-slate-700 shadow-2xl mx-auto mt-10 overflow-hidden">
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
                                if (distance < 25) { // Adjacency threshold
                                    const isOwned = conquest.nodes.some(n => n.id === node.id && n.status === 'owned') &&
                                                    conquest.nodes.some(n => n.id === targetNode.id && n.status === 'owned');
                                    return (
                                        <line
                                            key={`edge-${node.id}-${targetNode.id}`}
                                            x1={`${node.x}%`}
                                            y1={`${node.y}%`}
                                            x2={`${targetNode.x}%`}
                                            y2={`${targetNode.y}%`}
                                            stroke={isOwned ? "rgba(34, 197, 94, 0.4)" : "rgba(255, 255, 255, 0.1)"}
                                            strokeWidth={isOwned ? "3" : "1"}
                                            strokeDasharray={isOwned ? "none" : "4 4"}
                                        />
                                    );
                                }
                                return null;
                            });
                        })}
                    </svg>

                    {/* Render Nodes */}
                    {MAP_NODES.map(node => {
                        const status = getNodeStatus(node.id);
                        let color = 'bg-slate-700/80 border-slate-500'; // Locked
                        if (status === 'owned') color = 'bg-green-600/90 border-green-300';
                        if (status === 'hostile') color = 'bg-red-600/90 border-red-300 animate-pulse';
                        if (status === 'revolting') color = 'bg-yellow-500 animate-pulse border-yellow-300';

                        const isSelected = selectedNode?.id === node.id;

                        return (
                            <div key={node.id} style={{ left: `${node.x}%`, top: `${node.y}%` }} className="absolute -translate-x-1/2 -translate-y-1/2 z-10">
                                <button
                                    onClick={() => handleNodeClick(node)}
                                    className={`relative w-8 h-8 rounded-full border-2 ${isSelected ? 'border-white scale-125 z-20 shadow-[0_0_15px_rgba(255,255,255,0.8)]' : 'shadow-lg'} ${color} hover:scale-110 transition-all duration-300 flex items-center justify-center`}
                                >
                                    {status === 'owned' && <Flag size={14} className="text-white drop-shadow-md" />}
                                    {status === 'hostile' && <Sword size={14} className="text-white drop-shadow-md" />}
                                    {status === 'revolting' && <Activity size={14} className="text-black drop-shadow-md" />}
                                    
                                    {status === 'hostile' && (
                                        <div className="absolute -top-1 -right-1 flex gap-px bg-slate-900/80 px-1 rounded-full border border-slate-700">
                                            {Array.from({length: Math.min(3, Math.ceil(node.baseDifficulty / 2))}).map((_, i) => (
                                                <div key={i} className="w-1.5 h-1.5 rounded-full bg-red-500" />
                                            ))}
                                        </div>
                                    )}
                                </button>
                                <div className="absolute top-10 left-1/2 -translate-x-1/2 whitespace-nowrap pointer-events-none">
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase text-white bg-slate-900/80 border border-slate-700 backdrop-blur-sm shadow-xl">
                                        {node.name}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* SIDEBAR PANEL */}
            {selectedNode && (
                <div className="absolute right-0 top-0 bottom-0 w-80 bg-slate-900/95 border-l border-white/10 p-6 shadow-xl backdrop-blur-sm animate-in slide-in-from-right z-20">
                    <div className="flex items-center justify-between mb-1">
                        <h2 className="text-2xl font-bold text-white">{selectedNode.name}</h2>
                        <button 
                            onClick={() => setSelectedNode(null)} 
                            className="text-gray-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
                            title="Close Panel"
                        >
                            ✕
                        </button>
                    </div>
                    <div className="text-sm text-gray-400 mb-6 uppercase tracking-wider font-bold">
                        {isSelectingStart ? "Potential Capital" : selectedNode.status.toUpperCase()}
                    </div>

                    <div className="space-y-4">
                        <div className="bg-slate-800 p-4 rounded-lg">
                            <div className="text-xs text-gray-500 uppercase mb-1">Difficulty</div>
                            <div className="text-xl font-bold text-white">Tier {selectedNode.baseDifficulty}</div>
                        </div>

                        {isSelectingStart ? (
                            <div className="space-y-4">
                                <div className="text-amber-400 text-sm">Select this province as your starting location.</div>
                                <button
                                    onClick={handleConfirmStart}
                                    className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-900/50 animate-pulse">
                                    <Flag size={18} /> Confirm Capital
                                </button>
                            </div>
                        ) : (
                            selectedNode.status === 'owned' ? (
                                <div className="space-y-4">
                                    <div className="text-green-400 text-sm">Under your control. Generates Koku.</div>
                                    <button
                                        onClick={handleTrainCaptain}
                                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors">
                                        <Shield size={18} /> Train Captain ({100 * Math.pow(2, (conquest.captainLevel || 1) - 1)}g)
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="text-red-400 text-sm">Hostile territory. Conquer to expand.</div>
                                    {(() => {
                                        const isAdjacent = isAdjacentToOwnedTerritory(selectedNode);
                                        const invasionCosts = getInvasionCosts(selectedNode);
                                        const canInvade = isAdjacent;

                                        return (
                                            <>
                                                {isAdjacent ? (
                                                    <div className="text-xs text-gray-400 bg-slate-800 p-2 rounded">
                                                        <div className="font-bold mb-1">Invasion Cost:</div>
                                                        <div>{invasionCosts.koku} 🍚 Koku</div>
                                                        <div>{invasionCosts.gold} 🪙 Gold</div>
                                                    </div>
                                                ) : (
                                                    <div className="text-xs text-orange-400 bg-slate-800 p-2 rounded border border-orange-600">
                                                        <div className="font-bold mb-1">🔒 Not Adjacent</div>
                                                        <div>Can only invade provinces bordering your territory</div>
                                                    </div>
                                                )}
                                                <div className="flex flex-col gap-2 w-full mt-2">
                                                    <button
                                                        disabled={!canInvade || resources.koku < invasionCosts.koku || resources.gold < invasionCosts.gold}
                                                        onClick={() => handleManualInvasion(selectedNode)}
                                                        className={`w-full font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-lg ${
                                                            canInvade && resources.koku >= invasionCosts.koku && resources.gold >= invasionCosts.gold
                                                                ? 'bg-orange-600 hover:bg-orange-500 text-white shadow-orange-900/50'
                                                                : 'bg-gray-600 cursor-not-allowed opacity-50'
                                                        }`}>
                                                        <Sword size={18} /> Invade (Play Battle)
                                                    </button>
                                                    <button
                                                        disabled={!canInvade || resources.koku < invasionCosts.koku || resources.gold < invasionCosts.gold}
                                                        onClick={() => handleInvasion(selectedNode)}
                                                        className={`w-full font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-lg ${
                                                            canInvade && resources.koku >= invasionCosts.koku && resources.gold >= invasionCosts.gold
                                                                ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-900/50'
                                                                : 'bg-gray-600 cursor-not-allowed opacity-50'
                                                        }`}>
                                                        <Zap size={18} /> Auto-Resolve (Wa-Based)
                                                    </button>
                                                    {selectedNode.status.startsWith('ai_') && (
                                                        <button
                                                            disabled={!canInvade || resources.koku < invasionCosts.koku * 5 || resources.gold < invasionCosts.gold * 5}
                                                            onClick={() => handleBribeAnnex(selectedNode)}
                                                            className={`w-full font-bold py-2 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-lg ${
                                                                canInvade && resources.koku >= invasionCosts.koku * 5 && resources.gold >= invasionCosts.gold * 5
                                                                    ? 'bg-yellow-600 hover:bg-yellow-500 text-white shadow-yellow-900/50'
                                                                    : 'bg-gray-700 cursor-not-allowed text-gray-500 border border-gray-600'
                                                            }`}>
                                                            <span className="text-lg">💰</span> Bribe & Annex
                                                        </button>
                                                    )}
                                                </div>
                                                {isAdjacent && (resources.koku < invasionCosts.koku || resources.gold < invasionCosts.gold) && (
                                                    <div className="text-xs text-red-400 text-center">
                                                        ⚠️ Not enough resources:
                                                        {resources.koku < invasionCosts.koku && ` Need ${invasionCosts.koku - resources.koku} more Koku`}
                                                        {resources.koku < invasionCosts.koku && resources.gold < invasionCosts.gold && ' and'}
                                                        {resources.gold < invasionCosts.gold && ` ${invasionCosts.gold - resources.gold} more Gold`}
                                                    </div>
                                                )}
                                                {(!placedUnits || placedUnits.length === 0) && canInvade && (
                                                    <div className="text-xs text-gray-500 text-center">Recruit heroes first</div>
                                                )}
                                            </>
                                        );
                                    })()}
                                </div>
                            )
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ConquestMapPhase;
