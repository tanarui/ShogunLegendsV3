import React, { useState } from 'react';
import { Flag, Sword, Shield, Activity, Zap, Coins, Crown, X, Users, Bot, Sparkles, HeartHandshake, Wheat, Store, Castle, ArrowRight } from 'lucide-react';
import { MAP_NODES, REGION_OMYO_AFFINITY } from '../../data/mapData';
import { getWaBonus } from '../../utils/gameUtils';
import { computeCastleAdjacencyBonuses, grantHeroExp, CLAN_EDICTS } from '../../modules/economy';
import { evaluateSquadFieldFit } from '../../modules/factorReturns';
import { getRelationScore } from '../../modules/profile';
import { KID_REGION_DESC } from '../../data/kidFriendly.js';
import { triggerSound } from '../../utils/battleUtils.js';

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
    omyoState = null,
    startInvasionBattle,
    onEndTurn,
    handleSaveProfile,
    startRecruit,
    onRecruitRegionalHero
}) => {
    const [selectedNode, setSelectedNode] = useState(null);
    const [battleMode, setBattleMode] = useState('manual'); // 'manual' | 'auto'
    const [showRuleMenu, setShowRuleMenu] = useState(false);
    const [toast, setToast] = useState(null);

    const showToast = (message, type = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4500);
    };

    const getNodeStatus = (nodeId) => {
        const nodeData = (conquest.nodes || []).find(n => n.id === nodeId);
        return nodeData ? nodeData.status : 'hostile';
    };

    const ownedNodes = (conquest.nodes || []).filter(n => n.status === 'owned');
    const ownedCount = ownedNodes.length;
    const edict = conquest.edict || 'balanced';
    const edictInfo = CLAN_EDICTS[edict] || CLAN_EDICTS.balanced;
    const portfolioIndex = omyoState?.portfolioIndex || 1.0;
    const happiness = Math.round(conquest.stability ?? 100);
    const lastCapturedSet = new Set(conquest.lastTurnCapturedIds || []);

    // Dynamic Bite-Sized Next Quest Tracker for a 10-year-old!
    const nextQuest = (() => {
        if (ownedCount < 2) {
            return { icon: '🎯', text: 'Next Quest: Tap a glowing neighbor castle to Battle OR invite them with ✨ Sparkles!' };
        }
        const hasCozyGarden = (castle.buildings || []).some(b => b.type === 'SakuraGarden' || b.type === 'TeaGarden');
        if (!hasCozyGarden) {
            return { icon: '🌸', text: 'Next Quest: Visit Castle Town & plant a Sakura Tree or Tea Garden!' };
        }
        let hasComboPair = false;
        for (let i = 0; i < placedUnits.length && !hasComboPair; i++) {
            for (let j = i + 1; j < placedUnits.length; j++) {
                if (getRelationScore(relations, placedUnits[i].mbti, placedUnits[j].mbti) >= 61) {
                    hasComboPair = true;
                    break;
                }
            }
        }
        if (!hasComboPair) {
            return { icon: '🍵', text: 'Next Quest: Share tea in Castle → Tea House to hit 61+ Friendship & unlock Team Combos!' };
        }
        if (ownedCount < 10) {
            return { icon: '👑', text: `Next Quest: Unite half of Japan (${ownedCount}/10 castles) — by battle or peaceful invites!` };
        }
        return { icon: '🏆', text: `Final Quest: Unite all ${MAP_NODES.length} castles (${ownedCount}/${MAP_NODES.length}) to become Shogun!` };
    })();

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

    // Distance from NEAREST owned province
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

    // Scale map X coordinate slightly inward (4%..93%) so far-right province labels never clip
    const getDisplayX = (x) => 4 + (x * 0.89);

    // Invasion costs scale gently from nearest owned province + tier (discounted by Standing Army edict)
    const getInvasionCosts = (targetNode) => {
        const distance = getDistanceFromNearestOwned(targetNode);
        const tier = targetNode.baseDifficulty || 1;
        const discount = edict === 'standing_army' ? 0.85 : 1.0;
        return {
            koku: Math.floor((45 + (distance * 1.0) + (tier * 6)) * discount),
            gold: Math.floor((20 + (distance * 0.4) + (tier * 4)) * discount)
        };
    };

    // Peaceful Cultural Unification cost (Cozy / Social Playstyle!)
    const getPeacefulInviteCosts = (targetNode) => {
        const tier = targetNode.baseDifficulty || 1;
        const status = targetNode.status || 'hostile';
        const clanDip = status.startsWith('ai_') ? (conquest.diplomacy?.[status] || { goodwill: 0 }) : null;
        const goodwillDiscount = clanDip ? Math.max(0.55, 1 - (clanDip.goodwill || 0) * 0.004) : 1.0;
        const edictDiscount = edict === 'way_of_tea' ? 0.80 : 1.0;
        const totalDisc = goodwillDiscount * edictDiscount;

        return {
            prestige: Math.max(18, Math.floor((28 + (tier * 14)) * totalDisc)),
            gold: Math.max(10, Math.floor((12 + (tier * 6)) * totalDisc)),
            tea: tier >= 5 ? 1 : 0
        };
    };

    // Compute predicted Auto-Resolve win chance (Hero Levels, Captain, Wa/Castle, Compounded Omyo, Field Fit, Edict)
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
        const fieldFit = evaluateSquadFieldFit(placedUnits, omyoState?.currentReturns || {}, targetNode.region);

        let effectiveDifficulty = targetNode.baseDifficulty || 1;
        if (conquest.coalitionActive && (targetNode.status || '').startsWith('ai_')) {
            effectiveDifficulty += 1.5;
        }

        const baseChance = 0.56 - (effectiveDifficulty * 0.068);
        const levelBonus = (avgLevel - 1) * 0.038;
        const captainBonus = (captainLevel - 1) * 0.035;
        const waAndCastleBonus = (avgWa * 0.007) + (castlePower * 0.0035);
        const omyoCompoundBonus = (portfolioIndex - 1.0) * 0.35 + (fieldFit.scorePct * 0.008);
        const edictBonus = edict === 'standing_army' ? 0.06 : 0;

        return Math.max(0.15, Math.min(0.95, baseChance + levelBonus + captainBonus + waAndCastleBonus + omyoCompoundBonus + edictBonus));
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
            targetNodeId: null,
            edict: 'balanced',
            provinceDev: {},
            diplomacy: {
                ai_takeda: { goodwill: 10, truceTurns: 0 },
                ai_uesugi: { goodwill: 15, truceTurns: 0 },
                ai_hojo: { goodwill: 10, truceTurns: 0 }
            }
        });
        setPhase('select_mbti');
    };

    // Province Domestic Development (Nobunaga's Ambition)
    const handleDevelopProvince = (nodeId, type) => {
        const currentDev = conquest.provinceDev?.[nodeId] || { farms: 0, markets: 0, forts: 0 };
        const currentLv = currentDev[type] || 0;
        if (currentLv >= 3) {
            showToast(`${type} already at Max Level (3)!`, 'info');
            return;
        }
        const baseCost = type === 'forts' ? 45 : 35;
        const cost = baseCost * (currentLv + 1);
        if (resources.gold < cost) {
            showToast(`Need ${cost} Gold to develop ${type}!`, 'error');
            return;
        }
        setResources(prev => ({ ...prev, gold: prev.gold - cost }));
        setConquest(prev => ({
            ...prev,
            provinceDev: {
                ...(prev.provinceDev || {}),
                [nodeId]: {
                    ...currentDev,
                    [type]: currentLv + 1
                }
            }
        }));
        const labels = { farms: 'Farms (+12🍚 Rice/turn)', markets: 'Markets (+10🪙 Gold/turn)', forts: 'Fortress (+Defense & +2✨/turn)' };
        triggerSound('cozy');
        showToast(`Upgraded ${labels[type]} to Lv.${currentLv + 1}!`, 'success');
    };

    // Clan Diplomacy: Send Tea Envoy (+25 Goodwill & 3-Turn Non-Aggression Truce)
    const handleSendTeaEnvoy = (clanId) => {
        if ((resources.teaLeaves || 0) < 1 || (resources.gold || 0) < 20) {
            showToast("Tea Envoy requires 1 Tea Leaf and 20 Gold!", 'error');
            return;
        }
        const prevDip = conquest.diplomacy?.[clanId] || { goodwill: 10, truceTurns: 0 };
        const newGoodwill = Math.min(100, (prevDip.goodwill || 0) + 25);
        const newTruce = Math.max(prevDip.truceTurns || 0, 3);

        setResources(prev => ({
            ...prev,
            teaLeaves: prev.teaLeaves - 1,
            gold: prev.gold - 20,
            socialCapital: (prev.socialCapital || 0) + 10
        }));
        setConquest(prev => ({
            ...prev,
            diplomacy: {
                ...(prev.diplomacy || {}),
                [clanId]: { goodwill: newGoodwill, truceTurns: newTruce }
            }
        }));
        const clanName = FACTION_META[clanId]?.label || clanId;
        triggerSound('cozy');
        showToast(`🍵 Tea Envoy welcomed by ${clanName}! Goodwill ${newGoodwill}/100, 3-Turn Truce signed & +10 ✨ Sparkles!`, 'success');
    };

    // Cozy / Cultural Path: Peaceful Invitation (Zero-Battle Province Annexation!)
    const handlePeacefulInvite = (node) => {
        const costs = getPeacefulInviteCosts(node);
        if ((resources.socialCapital || 0) < costs.prestige || (resources.gold || 0) < costs.gold || (resources.teaLeaves || 0) < costs.tea) {
            showToast(`Peaceful Invitation needs ${costs.prestige} Prestige, ${costs.gold} Gold${costs.tea ? `, and ${costs.tea} Tea` : ''}.`, 'error');
            return;
        }

        setResources(prev => ({
            ...prev,
            socialCapital: (prev.socialCapital || 0) - costs.prestige,
            gold: (prev.gold || 0) - costs.gold,
            teaLeaves: (prev.teaLeaves || 0) - costs.tea
        }));

        const newNodes = conquest.nodes.filter(n => n.id !== node.id);
        newNodes.push({ id: node.id, status: 'owned' });
        const newOwnedCount = newNodes.filter(n => n.status === 'owned').length;
        setConquest(prev => ({
            ...prev,
            nodes: newNodes,
            lastTurnCapturedIds: (prev.lastTurnCapturedIds || []).filter(id => id !== node.id),
            stability: Math.min(100, (prev.stability ?? 100) + 3),
            coalitionActive: newOwnedCount >= 10 || prev.coalitionActive
        }));

        if (setHeroStats && placedUnits.length > 0) {
            const expRes = grantHeroExp(heroStats, placedUnits.map(u => u.mbti), 25 + (node.baseDifficulty * 10));
            setHeroStats(expRes.heroStats);
        }

        const recruited = onRecruitRegionalHero ? onRecruitRegionalHero(node) : null;
        setSelectedNode(null);

        if (newOwnedCount >= MAP_NODES.length) {
            setPhase('shogun_victory');
            return;
        }
        triggerSound('cozy');
        showToast(`🕊️ ${node.name} cheered and peacefully joined your banner! "We love your cozy realm!" (+3% 😊 Happiness)`, 'success');
    };

    // Auto-Resolve Invasion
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
            setResources(prev => ({
                ...prev,
                gold: newGold + goldReward,
                koku: newKoku + kokuReward,
                teaLeaves: (prev.teaLeaves || 0) + 1,
                socialCapital: (prev.socialCapital || 0) + 8
            }));

            const newOwnedCount = newNodes.filter(n => n.status === 'owned').length;
            setConquest(prev => ({
                ...prev,
                nodes: newNodes,
                coalitionActive: newOwnedCount >= 10 || prev.coalitionActive
            }));

            let levelMsg = '';
            if (setHeroStats) {
                const expGain = 35 + (targetNode.baseDifficulty * 15);
                const expRes = grantHeroExp(heroStats, placedUnits.map(u => u.mbti), expGain);
                setHeroStats(expRes.heroStats);
                if (expRes.levelUps.length > 0) {
                    levelMsg = ` Level Up: ${expRes.levelUps.map(l => `${l.name} Lv.${l.newLevel}`).join(', ')}!`;
                }
            }
            const recruited = onRecruitRegionalHero ? onRecruitRegionalHero(targetNode) : null;

            setSelectedNode(null);
            if (newOwnedCount >= MAP_NODES.length) {
                setPhase('shogun_victory');
                return;
            }
            showToast(`Victory! United ${targetNode.name}! +${goldReward}🪙, +${kokuReward}🍚, +1🍵.${levelMsg}`, 'success');
        } else {
            const goldLoss = Math.min(newGold, 15);
            setResources(prev => ({ ...prev, gold: Math.max(0, newGold - goldLoss), koku: newKoku }));
            if (setHeroStats) {
                const expRes = grantHeroExp(heroStats, placedUnits.map(u => u.mbti), 18);
                setHeroStats(expRes.heroStats);
            }
            showToast(`Defeat at ${targetNode.name}! (Win Est. ${(winChance * 100).toFixed(0)}%). Try playing manually, swapping squad for Omyo Fit, or using Peaceful Invitation!`, 'error');
        }
    };

    const handleManualInvasion = (node, autoDelegate = false) => {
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
            startInvasionBattle(node, costs, autoDelegate);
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
        setResources(prev => ({ ...prev, gold: prev.gold - cost }));
        setConquest(prev => ({ ...prev, captainLevel: (prev.captainLevel || 1) + 1 }));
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

        setResources(prev => ({ ...prev, koku: prev.koku - bribeKoku, gold: prev.gold - bribeGold }));

        const newNodes = conquest.nodes.filter(n => n.id !== node.id);
        newNodes.push({ id: node.id, status: 'owned' });
        const newOwnedCount = newNodes.filter(n => n.status === 'owned').length;
        setConquest(prev => ({
            ...prev,
            nodes: newNodes,
            coalitionActive: newOwnedCount >= 10 || prev.coalitionActive
        }));
        setSelectedNode(null);

        if (newOwnedCount >= MAP_NODES.length) {
            setPhase('shogun_victory');
            return;
        }
        showToast(`Diplomatically annexed ${node.name} for ${bribeKoku} Koku & ${bribeGold} Gold!`, 'success');
    };

    return (
        <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden relative">
            {/* Toast Banner */}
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
                <div className="min-h-16 py-3 bg-gradient-to-r from-amber-950 via-black to-amber-950 flex flex-wrap items-center px-6 justify-between gap-2 z-10 border-b border-amber-500/40 shrink-0">
                    <div>
                        <div className="text-xs uppercase tracking-widest text-amber-400 font-bold">Adventure Setup — Step 1 of 3</div>
                        <h2 className="text-lg font-black text-white">🏯 Pick Your Home Castle!</h2>
                        <p className="text-xs text-slate-200">
                            Japan is split into 20 lands! Numbers show castle toughness (<b className="text-amber-300">T1</b> = Friendly start · <b className="text-red-400">T7</b> = Mega Boss). Tap <b className="text-emerald-300">Yamashiro (Kyoto)</b> for the best first adventure!
                        </p>
                    </div>
                    <button
                        className="bg-slate-800 hover:bg-slate-700 px-4 py-1.5 rounded-lg text-xs font-bold text-slate-200 border border-slate-600"
                        onClick={() => setPhase('intro')}
                    >
                        ← Title Screen
                    </button>
                </div>
            ) : (
                <div className="py-2.5 bg-black/90 flex flex-wrap items-center px-5 justify-between gap-2 z-10 border-b border-white/10 shrink-0">
                    <div className="flex flex-wrap gap-3 text-white font-mono text-xs sm:text-sm items-center">
                        <div className="flex items-center gap-1.5 text-emerald-400 font-bold bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-500/40" title="Castles United">
                            <Crown size={14} /> {ownedCount}/{MAP_NODES.length}
                        </div>
                        <span className="text-xs text-slate-300 font-bold">Turn {(conquest.gameTime || 0) + 1}</span>
                        <span className="text-yellow-400 font-bold" title="Gold">🪙 {resources.gold}</span>
                        <span className="text-blue-300 font-bold" title="Rice (Feeds armies on the march)">🍚 {resources.koku}</span>
                        <span className="text-green-400 font-bold" title="Tea Leaves">🍵 {resources.teaLeaves}</span>
                        <span className="text-pink-300 font-bold" title="Sparkles (Used for Peaceful Invites!)">✨ {resources.socialCapital || 0}</span>
                        <span
                            className={`font-bold px-2 py-0.5 rounded-full text-xs border ${happiness >= 75 ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300' : happiness >= 45 ? 'bg-amber-950/80 border-amber-500/50 text-amber-300' : 'bg-red-950/80 border-red-500/50 text-red-300'}`}
                            title="Town Happiness — Keep high so rivals can't cause unrest!"
                        >
                            {happiness >= 75 ? '😊' : happiness >= 45 ? '😐' : '😟'} {happiness}%
                        </span>
                        {omyoState?.currentRegime && (() => {
                            const turnsLeft = 2 - ((omyoState.seasonIndex || 0) % 2);
                            return (
                                <button
                                    onClick={() => setPhase('economy')}
                                    className="flex items-center gap-1 bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-500/50 px-2.5 py-0.5 rounded-full text-xs transition-colors"
                                    title={`${omyoState.currentRegime.desc} · Changes in ${turnsLeft} turn(s)`}
                                >
                                    <span>{omyoState.currentRegime.icon}</span>
                                    <span className="font-sans font-bold text-indigo-200">{omyoState.currentRegime.name}</span>
                                    <span className="font-bold text-emerald-400">{portfolioIndex.toFixed(2)}x</span>
                                    <span className="text-[10px] text-indigo-300/80">({turnsLeft}t)</span>
                                </button>
                            );
                        })()}
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                        {startRecruit && (
                            <button className="bg-amber-700 hover:bg-amber-600 px-3 py-1.5 rounded-lg text-xs font-bold text-white flex items-center gap-1" onClick={startRecruit}>
                                <Users size={14} /> Squad
                            </button>
                        )}
                        <button
                            className="bg-blue-600 hover:bg-blue-500 px-3 py-1.5 rounded-lg text-xs font-bold text-white"
                            onClick={() => { triggerSound('click'); setPhase('economy'); }}
                        >
                            Castle Town 🏯
                        </button>
                        <button
                            className="bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded-lg text-xs font-bold text-white"
                            onClick={() => {
                                if (handleSaveProfile) {
                                    handleSaveProfile(true);
                                    showToast("Adventure progress saved!", 'success');
                                }
                            }}
                        >
                            Save
                        </button>
                        <button
                            onClick={() => {
                                if (!onEndTurn) return;
                                triggerSound('cozy');
                                const { kokuIncome, goldIncome = 0, prestigeIncome = 0, aiNotifications } = onEndTurn();
                                let msg = `Turn ${(conquest.gameTime || 0) + 1} Done! +${kokuIncome}🍚, +${goldIncome}🪙, +${prestigeIncome}✨`;
                                if (aiNotifications && aiNotifications.length > 0) {
                                    msg += ` · ${aiNotifications.join(' · ')}`;
                                }
                                showToast(msg, 'success');
                            }}
                            className="bg-green-600 hover:bg-green-500 px-4 py-1.5 rounded-lg text-xs font-black text-white flex items-center gap-1 shadow-lg"
                        >
                            End Turn <ArrowRight size={14} />
                        </button>
                    </div>
                </div>
            )}

            {/* MAP + SIDEBAR BODY (Responsive canvas — no horizontal clipping!) */}
            <div className="flex-1 flex min-h-0 overflow-hidden relative">
            <div className="flex-1 bg-slate-900 relative overflow-auto p-4 flex flex-col items-center">
                {!isSelectingStart && (
                    <div className="w-full max-w-[920px] mb-2 space-y-1.5">
                        {/* Next Quest Tracker Pill + Clickable Clan Rule Switcher! */}
                        <div className="bg-gradient-to-r from-amber-950/75 via-indigo-950/75 to-slate-900 border border-amber-400/40 rounded-xl px-3.5 py-1.5 flex items-center justify-between gap-2 text-xs relative">
                            <span className="font-bold text-amber-200 flex items-center gap-1.5">
                                <span>{nextQuest.icon}</span> {nextQuest.text}
                            </span>
                            <div className="relative shrink-0">
                                <button
                                    onClick={() => setShowRuleMenu(!showRuleMenu)}
                                    className="px-2.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/50 text-[11px] font-bold text-amber-300 flex items-center gap-1 transition-colors"
                                    title="Click to switch your Clan Rule anytime!"
                                >
                                    {edictInfo.icon} {edictInfo.name} ▾
                                </button>
                                {showRuleMenu && (
                                    <div className="absolute right-0 top-7 z-40 w-64 bg-slate-900 border-2 border-amber-400/60 rounded-xl p-2 shadow-2xl space-y-1">
                                        <div className="text-[10px] font-black uppercase text-amber-300 px-2 py-0.5">Switch Clan Rule (Free!)</div>
                                        {Object.values(CLAN_EDICTS).map(e => (
                                            <button
                                                key={e.id}
                                                onClick={() => {
                                                    triggerSound('click');
                                                    setConquest(prev => ({ ...prev, edict: e.id }));
                                                    setShowRuleMenu(false);
                                                    showToast(`Switched Clan Rule to ${e.icon} ${e.name}!`, 'success');
                                                }}
                                                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors ${edict === e.id ? 'bg-amber-500/25 border border-amber-400 text-white' : 'hover:bg-slate-800 text-slate-200'}`}
                                            >
                                                <div className="font-bold">{e.icon} {e.name}</div>
                                                <div className="text-[10px] text-emerald-300">{e.short}</div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                            <div className="flex flex-wrap items-center gap-3">
                                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-green-600 border border-green-300 inline-block"></span> Yours</span>
                                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-700 border border-red-400 inline-block"></span> Neutral</span>
                                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-700 border border-amber-300 inline-block"></span> Takeda</span>
                                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-cyan-700 border border-cyan-300 inline-block"></span> Uesugi</span>
                                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-purple-700 border border-purple-300 inline-block"></span> Hojo</span>
                                <span className="text-yellow-300 font-semibold">✨ Glow = Reachable</span>
                            </div>
                            {conquest.coalitionActive && (
                                <span className="px-2 py-0.5 rounded bg-red-900/70 border border-red-500 text-red-200 font-bold text-[11px]">
                                    ⚠️ Rivals Teamed Up!
                                </span>
                            )}
                        </div>
                    </div>
                )}

                <div className="relative w-full max-w-[920px] aspect-[10/7] min-h-[460px] bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden shrink-0">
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
                        const setupRivalTag = isSelectingStart
                            ? (node.id === 'kai' ? { label: 'Takeda', cls: 'bg-amber-700/95 border-amber-300' }
                                : node.id === 'echizen' ? { label: 'Uesugi', cls: 'bg-cyan-700/95 border-cyan-300' }
                                : node.id === 'sagami' ? { label: 'Hojo', cls: 'bg-purple-700/95 border-purple-300' }
                                : null)
                            : null;
                        const status = isSelectingStart ? 'hostile' : getNodeStatus(node.id);
                        const meta = setupRivalTag ? { color: setupRivalTag.cls } : (FACTION_META[status] || FACTION_META.hostile);
                        const isAdjacent = !isSelectingStart && status !== 'owned' && isAdjacentToOwnedTerritory(node);
                        const isSelected = selectedNode?.id === node.id;
                        const wasJustCapturedByRival = !isSelectingStart && lastCapturedSet.has(node.id);
                        const truceTurns = !isSelectingStart && status.startsWith('ai_') ? (conquest.diplomacy?.[status]?.truceTurns || 0) : 0;
                        const dev = conquest.provinceDev?.[node.id];
                        const devTotal = dev ? (dev.farms || 0) + (dev.markets || 0) + (dev.forts || 0) : 0;

                        return (
                            <div key={node.id} style={{ left: `${getDisplayX(node.x)}%`, top: `${node.y}%` }} className="absolute -translate-x-1/2 -translate-y-1/2 z-10">
                                <button
                                    onClick={() => handleNodeClick(node)}
                                    title={setupRivalTag ? `${node.name} — ${setupRivalTag.label} Clan starts here!` : node.name}
                                    className={`relative w-9 h-9 rounded-full border-2 ${meta.color} ${isSelected ? 'border-white scale-125 z-20 shadow-[0_0_18px_rgba(255,255,255,0.9)]' : 'shadow-lg'} ${wasJustCapturedByRival ? 'ring-4 ring-pink-400 animate-bounce' : isAdjacent ? 'ring-2 ring-yellow-300/90 animate-pulse' : (!isSelectingStart && status !== 'owned' ? 'opacity-75' : '')} hover:scale-115 transition-all duration-200 flex items-center justify-center`}
                                >
                                    {status === 'owned' && <Flag size={15} className="text-white drop-shadow-md" />}
                                    {status === 'revolting' && <Activity size={15} className="text-black drop-shadow-md" />}
                                    {status !== 'owned' && status !== 'revolting' && <Sword size={14} className="text-white drop-shadow-md" />}

                                    {/* Top-Right: ALWAYS keep Castle Tier (or Upgrade Stars) visible! */}
                                    {status !== 'owned' ? (
                                        <div className="absolute -top-1.5 -right-1.5 bg-slate-950/95 px-1 rounded-full border border-slate-500 text-[9px] font-bold text-amber-300">
                                            T{node.baseDifficulty}
                                        </div>
                                    ) : devTotal > 0 && (
                                        <div className="absolute -top-1.5 -right-1.5 bg-emerald-950 px-1 rounded-full border border-emerald-400 text-[9px] font-bold text-emerald-300">
                                            ★{devTotal}
                                        </div>
                                    )}

                                    {/* Top-Left: Rival Capture NEW!, Active Truce 🕊️, or Setup Rival Clan Tag */}
                                    {wasJustCapturedByRival && (
                                        <div className="absolute -top-2 -left-2.5 bg-pink-500 px-1.5 rounded-full border border-white text-[8px] font-black text-white shadow">
                                            NEW!
                                        </div>
                                    )}
                                    {!wasJustCapturedByRival && truceTurns > 0 && (
                                        <div className="absolute -top-2 -left-2.5 bg-emerald-700 px-1 rounded-full border border-emerald-200 text-[8px] font-black text-white shadow" title={`Peace Truce: ${truceTurns} turn(s) left`}>
                                            🕊️{truceTurns}
                                        </div>
                                    )}
                                    {setupRivalTag && (
                                        <div className="absolute -top-2.5 -left-3 bg-slate-950/95 px-1.5 rounded-full border border-amber-300 text-[7px] font-black text-amber-200 shadow">
                                            {setupRivalTag.label}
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
                const peacefulCosts = getPeacefulInviteCosts(liveNode);
                const winChance = getAutoResolveChance(liveNode);
                const hasFullSquad = placedUnits && placedUnits.length >= 5;
                const canAffordInvasion = resources.koku >= invasionCosts.koku && resources.gold >= invasionCosts.gold;
                const canAffordPeaceful = (resources.socialCapital || 0) >= peacefulCosts.prestige && resources.gold >= peacefulCosts.gold && (resources.teaLeaves || 0) >= peacefulCosts.tea;
                const bribeKoku = invasionCosts.koku * 3;
                const bribeGold = invasionCosts.gold * 3;
                const trainCost = getCaptainTrainCost();
                const regionOmyo = REGION_OMYO_AFFINITY[liveNode.region];
                const fieldFit = evaluateSquadFieldFit(placedUnits, omyoState?.currentReturns || {}, liveNode.region);
                const dev = conquest.provinceDev?.[liveNode.id] || { farms: 0, markets: 0, forts: 0 };
                const clanDip = liveStatus.startsWith('ai_') ? (conquest.diplomacy?.[liveStatus] || { goodwill: 10, truceTurns: 0 }) : null;

                return (
                    <div className="w-80 sm:w-88 shrink-0 bg-slate-900/95 border-l border-white/15 p-5 shadow-2xl backdrop-blur-md z-20 overflow-y-auto">
                        <div className="flex items-center justify-between mb-1">
                            <h2 className="text-lg font-bold text-white">{liveNode.name}</h2>
                            <button
                                onClick={() => setSelectedNode(null)}
                                className="text-gray-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
                                title="Close Panel"
                            >
                                ✕
                            </button>
                        </div>
                        <div className={`text-xs mb-4 uppercase tracking-wider font-bold ${isSelectingStart ? 'text-amber-400' : factionInfo.badge}`}>
                            {isSelectingStart ? "Potential Capital" : factionInfo.label} · {liveNode.region} · Tier {liveNode.baseDifficulty}
                        </div>

                        <div className="space-y-3">
                            {/* Kid-Friendly Region Weather Forecast */}
                            {regionOmyo && !isSelectingStart && (
                                <div className="bg-indigo-950/60 p-3 rounded-lg border border-indigo-500/40 text-xs">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="font-bold text-indigo-300">🌤️ Region Weather</span>
                                        {hasFullSquad && liveStatus !== 'owned' && (
                                            <span className={`font-bold ${fieldFit.color}`}>
                                                {fieldFit.label}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-slate-200 text-[11px]">{KID_REGION_DESC[liveNode.region] || regionOmyo.desc}</div>
                                    {hasFullSquad && liveStatus !== 'owned' && fieldFit.rating === 'WEAK' && startRecruit && (
                                        <button onClick={startRecruit} className="mt-1.5 text-[11px] text-amber-300 underline hover:text-amber-200">
                                            Swap squad to match weather →
                                        </button>
                                    )}
                                </div>
                            )}

                            {isSelectingStart ? (
                                <div className="space-y-4">
                                    <div className="text-amber-200 text-sm">
                                        Make <b className="text-white">{liveNode.name}</b> your home castle! Tier 1–2 castles (like Yamashiro &amp; Yamato) have friendly starter neighbors.
                                    </div>
                                    <button
                                        onClick={() => { triggerSound('click'); handleConfirmStart(); }}
                                        className="w-full bg-amber-500 hover:bg-amber-400 text-black font-black py-3 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-900/50">
                                        <Flag size={18} /> Pick This Home Castle!
                                    </button>
                                </div>
                            ) : liveStatus === 'owned' ? (
                                <div className="space-y-3">
                                    <div className="text-green-400 text-xs">Your land! Upgrade farms, markets &amp; forts to earn more every turn.</div>

                                    {/* Upgrade Town */}
                                    <div className="bg-slate-800/90 p-3 rounded-lg border border-slate-700 space-y-2">
                                        <div className="text-xs font-bold text-amber-300 uppercase">🏯 Upgrade Town</div>
                                        <button
                                            onClick={() => handleDevelopProvince(liveNode.id, 'farms')}
                                            disabled={dev.farms >= 3 || resources.gold < 35 * (dev.farms + 1)}
                                            className="w-full bg-emerald-900/50 hover:bg-emerald-800/60 disabled:opacity-45 border border-emerald-500/40 rounded px-3 py-2 text-left flex items-center justify-between text-xs"
                                        >
                                            <span className="flex items-center gap-1.5"><Wheat size={14} className="text-emerald-400" /> Farms Lv.{dev.farms}/3 <span className="text-slate-400">(+12🍚)</span></span>
                                            <span className="text-yellow-300 font-mono">{dev.farms >= 3 ? 'MAX' : `${35 * (dev.farms + 1)}🪙`}</span>
                                        </button>
                                        <button
                                            onClick={() => handleDevelopProvince(liveNode.id, 'markets')}
                                            disabled={dev.markets >= 3 || resources.gold < 35 * (dev.markets + 1)}
                                            className="w-full bg-yellow-900/40 hover:bg-yellow-800/50 disabled:opacity-45 border border-yellow-500/40 rounded px-3 py-2 text-left flex items-center justify-between text-xs"
                                        >
                                            <span className="flex items-center gap-1.5"><Store size={14} className="text-yellow-400" /> Markets Lv.{dev.markets}/3 <span className="text-slate-400">(+10🪙)</span></span>
                                            <span className="text-yellow-300 font-mono">{dev.markets >= 3 ? 'MAX' : `${35 * (dev.markets + 1)}🪙`}</span>
                                        </button>
                                        <button
                                            onClick={() => handleDevelopProvince(liveNode.id, 'forts')}
                                            disabled={dev.forts >= 3 || resources.gold < 45 * (dev.forts + 1)}
                                            className="w-full bg-purple-900/40 hover:bg-purple-800/50 disabled:opacity-45 border border-purple-500/40 rounded px-3 py-2 text-left flex items-center justify-between text-xs"
                                        >
                                            <span className="flex items-center gap-1.5"><Castle size={14} className="text-purple-400" /> Fortress Lv.{dev.forts}/3 <span className="text-slate-400">(Def &amp; +2✨)</span></span>
                                            <span className="text-yellow-300 font-mono">{dev.forts >= 3 ? 'MAX' : `${45 * (dev.forts + 1)}🪙`}</span>
                                        </button>
                                    </div>

                                    {/* All-Clan Guard Captain Training */}
                                    <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700 text-xs text-slate-300 space-y-2">
                                        <div className="font-bold text-purple-300">🛡️ All-Clan Guard Captain Lv.{conquest.captainLevel || 1} / 10 (+{((conquest.captainLevel || 1) - 1) * 5}% Power)</div>
                                        <div className="text-[11px] text-slate-400">Upgrades globally! Protects ALL your castles from rival raids and powers up your whole team!</div>
                                        <button
                                            onClick={handleTrainCaptain}
                                            disabled={(conquest.captainLevel || 1) >= 10 || resources.gold < trainCost}
                                            className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-400 text-white font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors">
                                            <Shield size={16} /> {(conquest.captainLevel || 1) >= 10 ? 'Captain Max Level!' : resources.gold < trainCost ? `Need ${trainCost - resources.gold} more 🪙` : `Train Guard Captain (${trainCost}🪙)`}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {/* Rival Clan Diplomacy Panel */}
                                    {clanDip && (
                                        <div className="bg-slate-800/90 p-3 rounded-lg border border-cyan-500/35 text-xs space-y-2">
                                            <div className="flex justify-between items-center">
                                                <span className="font-bold text-cyan-300">🤝 {factionInfo.label} Diplomacy</span>
                                                <span className="font-mono text-green-300">Goodwill {clanDip.goodwill}/100</span>
                                            </div>
                                            <div className="text-[10px] text-slate-300">Higher Goodwill makes 🕊️ Peaceful Invites up to 45% cheaper!</div>
                                            {clanDip.truceTurns > 0 && (
                                                <div className="text-[11px] text-emerald-300 font-bold">🕊️ Peace Truce Active ({clanDip.truceTurns} turns left — no border raids!)</div>
                                            )}
                                            <button
                                                onClick={() => handleSendTeaEnvoy(liveStatus)}
                                                disabled={(resources.teaLeaves || 0) < 1 || resources.gold < 20}
                                                className="w-full bg-teal-700 hover:bg-teal-600 disabled:opacity-45 text-white font-bold py-1.5 rounded text-xs transition-colors"
                                            >
                                                🍵 Send Tea Envoy (1🍵 + 20🪙 → +25 Goodwill &amp; 3t Truce)
                                            </button>
                                        </div>
                                    )}

                                    {isAdjacent ? (
                                        <div className="text-xs text-gray-300 bg-slate-800 p-2.5 rounded-lg border border-slate-700 flex justify-between">
                                            <span>March Cost: <b className={resources.koku >= invasionCosts.koku ? 'text-blue-300' : 'text-red-400'}>{invasionCosts.koku}🍚</b> + <b className={resources.gold >= invasionCosts.gold ? 'text-yellow-400' : 'text-red-400'}>{invasionCosts.gold}🪙</b></span>
                                            <span className={winChance >= 0.65 ? 'text-green-400 font-bold' : winChance >= 0.45 ? 'text-yellow-400 font-bold' : 'text-red-400 font-bold'}>
                                                {(winChance * 100).toFixed(0)}% Win
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="text-xs text-orange-300 bg-slate-800 p-2.5 rounded-lg border border-orange-600/70">
                                            🔒 Bordering territory required to march or invite.
                                        </div>
                                    )}

                                    {/* 3 Crisp, Non-Redundant Province Actions with Explicit Missing-Resource Reasons! */}
                                    {(() => {
                                        const missingGold = Math.max(0, invasionCosts.gold - resources.gold);
                                        const missingRice = Math.max(0, invasionCosts.koku - resources.koku);
                                        const marchDisabledReason = !isAdjacent
                                            ? 'Must touch your land first'
                                            : !hasFullSquad
                                                ? 'Pick 5 heroes in Squad first'
                                                : missingGold > 0 && missingRice > 0
                                                    ? `Need +${missingGold}🪙 & +${missingRice}🍚`
                                                    : missingGold > 0
                                                        ? `Need ${missingGold} more 🪙 Gold`
                                                        : missingRice > 0
                                                            ? `Need ${missingRice} more 🍚 Rice`
                                                            : null;

                                        const missingSparkles = Math.max(0, peacefulCosts.prestige - (resources.socialCapital || 0));
                                        const missingPeaceGold = Math.max(0, peacefulCosts.gold - resources.gold);
                                        const missingTea = Math.max(0, peacefulCosts.tea - (resources.teaLeaves || 0));
                                        const peaceDisabledReason = !isAdjacent
                                            ? 'Must touch your land first'
                                            : missingSparkles > 0
                                                ? `Need ${missingSparkles} more ✨ Sparkles`
                                                : missingPeaceGold > 0
                                                    ? `Need ${missingPeaceGold} more 🪙 Gold`
                                                    : missingTea > 0
                                                        ? `Need ${missingTea} more 🍵 Tea`
                                                        : null;

                                        return (
                                            <div className="flex flex-col gap-2.5 w-full">
                                                {/* 1. March to Battle (with clean Manual / Auto-General toggle) */}
                                                <div className="bg-slate-800/90 p-2 rounded-xl border border-slate-700 space-y-2">
                                                    <div className="flex items-center gap-1 text-[11px]">
                                                        <button
                                                            onClick={() => setBattleMode('manual')}
                                                            className={`flex-1 py-1 rounded-lg font-bold transition-colors ${battleMode === 'manual' ? 'bg-orange-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
                                                        >
                                                            ⚔️ Manual Control
                                                        </button>
                                                        <button
                                                            onClick={() => setBattleMode('auto')}
                                                            className={`flex-1 py-1 rounded-lg font-bold transition-colors ${battleMode === 'auto' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
                                                        >
                                                            🤖 Auto-General
                                                        </button>
                                                    </div>
                                                    <button
                                                        disabled={Boolean(marchDisabledReason)}
                                                        onClick={() => { triggerSound('click'); handleManualInvasion(liveNode, battleMode === 'auto'); }}
                                                        className={`w-full font-black py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm ${!marchDisabledReason
                                                            ? (battleMode === 'auto' ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg' : 'bg-orange-500 hover:bg-orange-400 text-black shadow-lg')
                                                            : 'bg-slate-700 text-slate-300 cursor-not-allowed opacity-70'
                                                            }`}>
                                                        {battleMode === 'auto' ? <Bot size={16} /> : <Sword size={16} />}
                                                        {marchDisabledReason || (battleMode === 'auto' ? 'Watch Auto-Battle!' : 'March to Battle!')}
                                                    </button>
                                                </div>

                                                {/* 2. Quick Resolve */}
                                                <button
                                                    disabled={Boolean(marchDisabledReason)}
                                                    onClick={() => { triggerSound('click'); handleInvasion(liveNode); }}
                                                    className={`w-full font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors text-xs ${!marchDisabledReason
                                                        ? 'bg-red-700 hover:bg-red-600 text-white'
                                                        : 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-65'
                                                        }`}>
                                                    <Zap size={14} /> {marchDisabledReason ? `Quick Battle (${marchDisabledReason})` : `Quick Battle (${(winChance * 100).toFixed(0)}% Win Chance)`}
                                                </button>

                                                {/* 3. Peaceful Invite (Always shows FULL cost even when disabled!) */}
                                                <button
                                                    disabled={Boolean(peaceDisabledReason)}
                                                    onClick={() => handlePeacefulInvite(liveNode)}
                                                    className={`w-full font-bold py-2.5 px-2 rounded-xl flex flex-col items-center justify-center transition-colors text-xs border ${!peaceDisabledReason
                                                        ? 'bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white border-pink-300/60 shadow-lg'
                                                        : 'bg-slate-800 cursor-not-allowed text-slate-300 border-slate-700'
                                                        }`}>
                                                    <span className="flex items-center gap-1.5">
                                                        <HeartHandshake size={15} /> Peaceful Invite ({peacefulCosts.prestige}✨ · {peacefulCosts.gold}🪙{peacefulCosts.tea ? ` · ${peacefulCosts.tea}🍵` : ''})
                                                    </span>
                                                    {peaceDisabledReason && (
                                                        <span className="text-[10px] text-amber-300 font-normal mt-0.5">{peaceDisabledReason}</span>
                                                    )}
                                                </button>
                                            </div>
                                        );
                                    })()}
                                </div>
                            )}
                        </div>
                    </div>
                );
            })()}
            </div>
        </div>
    );
};

export default ConquestMapPhase;
