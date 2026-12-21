import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, Coffee, Sparkles, Users, ScrollText, MessageCircle, Sprout, Home, GraduationCap } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CHARACTERS } from '../../data/gameData';
import { getRelationScore, getRelationKey, getWaLevel } from '../../modules/profile';
import { BUILDING_COSTS, CLAN_EDICTS, getBuildingInfo, getClanEdictInfo, calculateTurnIncome, computeCastleAdjacencyBonuses } from '../../modules/economy';
import { FACTORS, getSquadFactorExposure, getRegimeDisplayName, getRegimeDesc } from '../../modules/factorReturns';
import { getFactorScoresFromMBTI } from '../../utils/gameUtils.js';
import { getHeroName, getHeroQuote } from '../../modules/translations.js';
import { getElementInfo, getKidRegimeDesc, getHeroTownBubble, getVisitorChatReply, getShortHeroName, getRoleName } from '../../data/kidFriendly.js';
import { triggerSound } from '../../utils/battleUtils.js';
import { CastleTileIcon, SamuraiSprite } from '../SamuraiArt.jsx';

const computeTileSize = () => {
    if (typeof window === 'undefined') return 44;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w < 768) {
        return Math.min(42, Math.max(30, Math.floor((w - 28) / 10)));
    }
    if (h < 520) {
        return Math.min(36, Math.max(28, Math.floor((h - 170) / 10)));
    }
    return 44;
};

const EconomyPhase = ({
    language = 'en',
    setLanguage,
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
    onRecruitVisitor,
    onRecruitOmyoji
}) => {
    const [activeTab, setActiveTab] = useState('village');
    const [scholarView, setScholarView] = useState(false);
    const [draggedHero, setDraggedHero] = useState(null);
    const [selectedPlacement, setSelectedPlacement] = useState(null);
    const [selectedBuilding, setSelectedBuilding] = useState(null);
    const [hoveredTile, setHoveredTile] = useState(null);
    const [tileBadges, setTileBadges] = useState({});
    const [chatterLines, setChatterLines] = useState([]);
    const [toastMsg, setToastMsg] = useState('');
    const [TILE_SIZE, setTileSize] = useState(computeTileSize);

    useEffect(() => {
        const onResize = () => setTileSize(computeTileSize());
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    const isJa = language === 'ja';
    const myHeroes = placedUnits.filter(hero => hero && hero.mbti);
    const incomePreview = calculateTurnIncome(conquest, castle, omyoState);
    const adjacencyBonuses = computeCastleAdjacencyBonuses(castle, relations);
    const squadExposure = getSquadFactorExposure(placedUnits);
    const portfolioIndex = omyoState?.portfolioIndex || 1.0;
    const benchmarkIndex = omyoState?.benchmarkIndex || 1.0;
    const happiness = Math.round(conquest.stability ?? 100);

    const visitorChar = castle.visitorKey ? CHARACTERS[castle.visitorKey] : null;
    const visitorName = castle.visitorKey ? getHeroName(castle.visitorKey, language) : '';
    const talkedToday = castle.talkedToday || [];
    const ripeFarmsCount = (castle.buildings || []).filter(b => (b.type === 'RicePaddy' || b.type === 'TeaGarden') && b.readyToHarvest).length;
    const unchattedHousesCount = (castle.buildings || []).filter(b => b.type === 'House' && !talkedToday.includes(b.id)).length;
    const unhousedHeroes = myHeroes.filter(h => !(castle.buildings || []).some(b => b.type === 'House' && b.id === h.mbti));
    const cozyReadyCount = ripeFarmsCount + unchattedHousesCount;
    const activeEdict = getClanEdictInfo(conquest.edict || 'balanced', language);

    const notify = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(prev => prev === msg ? '' : prev), 3800);
    };

    const showVillageReactions = (badgesMap, quotes = []) => {
        setTileBadges(badgesMap);
        if (quotes.length > 0) setChatterLines(quotes);
        setTimeout(() => setTileBadges({}), 2200);
        if (quotes.length > 0) setTimeout(() => setChatterLines([]), 4800);
    };

    const handleHarvestAndGreetAll = () => {
        let gainedKoku = 0;
        let gainedTea = 0;
        let gainedPrestige = 0;
        let chatted = 0;
        let harvested = 0;
        const newBadges = {};
        const newChatter = [];

        const nextBuildings = (castle.buildings || []).map(b => {
            if (b.type === 'RicePaddy' && b.readyToHarvest) {
                gainedKoku += 25;
                gainedPrestige += 2;
                harvested++;
                newBadges[b.id] = '🌾+25';
                return { ...b, readyToHarvest: false };
            }
            if (b.type === 'TeaGarden' && b.readyToHarvest) {
                gainedTea += 1;
                gainedPrestige += 6;
                harvested++;
                newBadges[b.id] = '🍃+1🍵';
                return { ...b, readyToHarvest: false };
            }
            return b;
        });

        const newTalked = [...talkedToday];
        const newScores = { ...(relations?.scores || {}) };

        nextBuildings.forEach((b, idx) => {
            if (b.type === 'House' && !newTalked.includes(b.id)) {
                newTalked.push(b.id);
                gainedPrestige += 8;
                chatted++;
                newBadges[b.id] = '💖+8✨';
                const heroObj = CHARACTERS[b.id];
                if (heroObj && newChatter.length < 2) {
                    newChatter.push({
                        name: getShortHeroName(b.id, heroObj.name, language),
                        text: getHeroTownBubble(heroObj, idx + (conquest.gameTime || 0), language)
                    });
                }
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
            notify(isJa
                ? '収穫と巡回はすべて完了しています。ターン終了で再び実ります。'
                : 'Everyone is smiling and crops are picked! Click End Turn to grow fresh crops.');
            return;
        }

        triggerSound('cozy');
        showVillageReactions(newBadges, newChatter);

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
        if (gainedPrestige > 0) parts.push(isJa ? `+${gainedPrestige}✨ 威信` : `+${gainedPrestige}✨ Sparkles`);
        notify(isJa
            ? `✨ 城下町の巡回完了（収穫${harvested}件・労い${chatted}名：${parts.join('・')}）`
            : `✨ Village Tended! (${harvested} harvested, ${chatted} heroes cheered: ${parts.join(' · ')})`);
    };

    const handleAutoArrangeHouses = () => {
        if (unhousedHeroes.length === 0) {
            notify(isJa ? '5名すべての屋敷がすでに建っています。' : 'All 5 squad heroes already have cozy homes!');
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

        triggerSound('cozy');
        setCastle(prev => ({ ...prev, buildings: nextBuildings }));
        notify(isJa
            ? `🏠 屋敷を${placed}軒まとめて隣接建築！絆ボーナスが発動！`
            : `🏠 Built ${placed} hero house(s) side-by-side for Friendship buffs!`);
    };

    const handleSellKoku = () => {
        if (resources.koku < 20) {
            notify(isJa ? '兵糧が20🍚不足しています。' : 'Need 20 Rice to trade for 10 Gold.');
            return;
        }
        triggerSound('click');
        setResources(prev => ({ ...prev, koku: prev.koku - 20, gold: prev.gold + 10 }));
        notify(isJa ? '兵糧20🍚を売却し、小判10🪙を得た！' : 'Traded 20🍚 Rice → 10🪙 Gold!');
    };

    const handleBuyTea = () => {
        if (resources.gold < 30) {
            notify(isJa ? '茶葉の購入には小判30🪙が必要です。' : 'Need 30 Gold to buy 1 Tea Leaf.');
            return;
        }
        triggerSound('click');
        setResources(prev => ({ ...prev, gold: prev.gold - 30, teaLeaves: (prev.teaLeaves || 0) + 1 }));
        notify(isJa ? '上質な茶葉1🍵を仕入れた！' : 'Bought 1🍵 Tea Leaf!');
    };

    const handleSetTaxPreset = (rate, label) => {
        const current = conquest.taxRate || 1.0;
        const stabChange = rate < current ? 5 : (rate > current ? -8 : 0);
        triggerSound('click');
        setConquest(prev => ({
            ...prev,
            taxRate: rate,
            stability: Math.max(20, Math.min(100, (prev.stability ?? 100) + stabChange))
        }));
        const reason = isJa
            ? (rate < 1 ? '民心が上昇（民心+5%）' : rate > 1 ? '兵糧収入が増加（民心-8%）' : '兵糧と民心の均衡を保つ')
            : (rate < 1 ? 'Villagers love Low Tax! (+5% 😊 Happiness)' : rate > 1 ? 'Extra Rice harvest! (-8% 😊 Happiness)' : 'Balanced Rice & Happiness!');
        notify(isJa ? `年貢を「${label}」に設定 — ${reason}` : `Tax set to ${label} — ${reason}`);
    };

    const placeOnGrid = (x, y, placementItem) => {
        if (!placementItem) return;
        if (x >= 8 && y <= 1) {
            notify(isJa ? '🐟 錦鯉の池には建てられません。隣接する平地に建てるとボーナスが発生します。' : '🐟 That’s the Koi Pond! Pick a sunny grass tile instead.');
            return;
        }
        if (castle.buildings.some(b => b.x === x && b.y === y)) {
            notify(isJa ? 'すでに施設が建っています。空いている平地を選択してください。' : 'Tile already has a building! Pick an empty grass tile.');
            return;
        }

        if (placementItem.type !== 'House') {
            const cost = getBuildingInfo(placementItem.type, language);
            if (!cost) return;
            if (resources.gold < cost.gold || resources.koku < cost.koku) {
                notify(isJa
                    ? `${cost.label}の建設には ${cost.gold}🪙${cost.koku ? `・${cost.koku}🍚` : ''} が必要です。`
                    : `${cost.label} needs ${cost.gold}🪙${cost.koku ? ` & ${cost.koku}🍚` : ''}.`);
                return;
            }
            triggerSound('cozy');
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
            notify(isJa ? `${cost.icon} ${cost.label}を建てた！（${cost.yieldBadge}）` : `Built ${cost.icon} ${cost.label}! (${cost.yieldBadge})`);
            setSelectedPlacement(null);
            return;
        }

        const hero = placementItem.hero;
        if (!hero) return;
        triggerSound('cozy');
        const hName = getHeroName(hero.mbti, language);
        const alreadyHoused = castle.buildings.some(b => b.type === 'House' && b.id === hero.mbti);
        if (alreadyHoused) {
            setCastle(prev => ({
                ...prev,
                buildings: prev.buildings.map(b => (b.type === 'House' && b.id === hero.mbti) ? { ...b, x, y } : b)
            }));
            notify(isJa ? `${hName}の屋敷を移転した！` : `Moved ${hName}'s house!`);
        } else {
            setCastle(prev => ({
                ...prev,
                buildings: [...prev.buildings, { type: 'House', id: hero.mbti, x, y }]
            }));
            notify(isJa ? `${hName}の屋敷を建設した！` : `Built cozy home for ${hName}!`);
        }
        setSelectedPlacement(null);
        setDraggedHero(null);
    };

    const handleBuildingClick = (building) => {
        if ((building.type === 'RicePaddy' || building.type === 'TeaGarden') && building.readyToHarvest) {
            triggerSound('cozy');
            if (building.type === 'RicePaddy') {
                setResources(prev => ({ ...prev, koku: prev.koku + 25, socialCapital: (prev.socialCapital || 0) + 2 }));
                notify(isJa ? '🌾 稲を収穫！ +25🍚・+2✨' : '🌾 Harvested +25🍚 Rice & +2✨ Sparkles!');
            } else {
                setResources(prev => ({ ...prev, teaLeaves: (prev.teaLeaves || 0) + 1, socialCapital: (prev.socialCapital || 0) + 6 }));
                notify(isJa ? '🍃 新茶を摘んだ！ +1🍵・+6✨' : '🍃 Picked +1🍵 Tea Leaf & +6✨ Sparkles!');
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

        triggerSound('cozy');
        const bubbleText = getHeroTownBubble(hero, (conquest.gameTime || 0) + 1, language);
        const hName = getHeroName(heroKey, language);
        showVillageReactions({ [heroKey]: '💖+8✨' }, [{ name: getShortHeroName(heroKey, hero.name, language), text: bubbleText }]);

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
        notify(isJa
            ? `💬 ${hName}「${bubbleText}」（威信+8✨・隣接絆+6）`
            : `💬 ${hName}: "${bubbleText}" (+8✨ Sparkles & +6 Friendship!)`);
    };

    const handleRemoveBuilding = (building) => {
        setCastle(prev => ({ ...prev, buildings: prev.buildings.filter(b => !(b.x === building.x && b.y === building.y)) }));
        setSelectedBuilding(null);
    };

    const handleGreetVisitor = (inviteWithTea = false) => {
        if (!visitorChar || castle.visitorGreeted) return;
        if (inviteWithTea) {
            if ((resources.teaLeaves || 0) < 1) {
                notify(isJa ? 'もてなしには茶葉1🍵が必要です。' : 'Need 1 Tea Leaf to share tea!');
                return;
            }
            triggerSound('cozy');
            setResources(prev => ({ ...prev, teaLeaves: prev.teaLeaves - 1, socialCapital: (prev.socialCapital || 0) + 25 }));
            if (onRecruitVisitor) onRecruitVisitor(castle.visitorKey);
            setCastle(prev => ({ ...prev, visitorGreeted: true }));
            notify(isJa
                ? `🍵 ${visitorName}に一服振る舞った！（威信+25✨）`
                : `🍵 Shared warm matcha with ${visitorName}! They loved your village! (+25✨ Sparkles)`);
        } else {
            triggerSound('cozy');
            setResources(prev => ({ ...prev, socialCapital: (prev.socialCapital || 0) + 12 }));
            setCastle(prev => ({ ...prev, visitorGreeted: true }));
            notify(`🌸 ${getVisitorChatReply(visitorChar, language, visitorName)} (${isJa ? '威信+12✨' : '+12✨ Sparkles!'})`);
        }
    };

    const buildableTypes = ['RicePaddy', 'TeaGarden', 'SakuraGarden', 'Shrine'];
    const currentTax = conquest.taxRate || 1.0;

    return (
        <div
            className="flex-1 flex flex-col bg-slate-900 text-white min-h-0 bg-cover bg-center relative"
            style={{ backgroundImage: `url('${import.meta.env.BASE_URL}castle_bg.png')` }}
        >
            <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm pointer-events-none" />

            {/* Clean Floating Toast */}
            {toastMsg && (
                <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-emerald-900/95 border-2 border-emerald-400 text-emerald-50 text-xs sm:text-sm font-bold shadow-2xl">
                    {toastMsg}
                </div>
            )}

            <div className="relative z-10 flex-1 flex flex-col h-full min-h-0">
                {/* Clean Top HUD with Visible Happiness Meter! */}
                <div className="py-1.5 sm:py-2.5 bg-black/90 flex flex-wrap items-center px-2.5 sm:px-5 justify-between gap-1.5 sm:gap-2 border-b border-white/10 shrink-0">
                    <div className="flex flex-wrap gap-2 sm:gap-3.5 text-white font-mono text-[11px] sm:text-sm items-center">
                        <span className="text-yellow-400 font-bold" title={isJa ? '小判（毎ターンの収入）' : 'Gold (income/turn)'}>🪙 {resources.gold} <span className="text-[11px] font-normal text-yellow-300/75">(+{incomePreview.goldIncome})</span></span>
                        <span className="text-blue-300 font-bold" title={isJa ? '兵糧・米（毎ターンの収入）' : 'Rice (income/turn)'}>🍚 {resources.koku} <span className="text-[11px] font-normal text-emerald-300">(+{incomePreview.kokuIncome})</span></span>
                        <span className="text-green-400 font-bold" title={isJa ? '茶葉' : 'Tea Leaves'}>🍵 {resources.teaLeaves}</span>
                        <span className="text-pink-300 font-bold" title={isJa ? '威信（帰順勧告に使用）' : 'Sparkles (used for Peaceful Invites!)'}>✨ {resources.socialCapital || 0} <span className="text-[11px] font-normal text-pink-200/80">(+{incomePreview.prestigeIncome})</span></span>
                        <span
                            className={`font-bold px-2 py-0.5 rounded-full text-xs border ${happiness >= 75 ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300' : happiness >= 45 ? 'bg-amber-950/80 border-amber-500/50 text-amber-300' : 'bg-red-950/80 border-red-500/50 text-red-300'}`}
                            title={isJa ? '民心（軽税や茶会で高く保つことで一揆を防止）' : "Town Happiness — Keep high with Normal/Low taxes & Golden Gyokuro tea so rivals can't cause unrest!"}
                        >
                            {happiness >= 75 ? '😊' : happiness >= 45 ? '😐' : '😟'} {happiness}%
                        </span>
                        {omyoState?.currentRegime && (
                            <button
                                onClick={() => setActiveTab('omyo')}
                                className="flex items-center gap-1 bg-indigo-950/90 hover:bg-indigo-900 border border-indigo-400/50 px-2.5 py-0.5 rounded-full text-xs"
                            >
                                <span>{omyoState.currentRegime.icon}</span>
                                <span className="font-bold text-emerald-300">{isJa ? `国力 ${portfolioIndex.toFixed(2)}倍` : `Boost ${portfolioIndex.toFixed(2)}x`}</span>
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {setLanguage && (
                            <button
                                onClick={() => setLanguage(isJa ? 'en' : 'ja')}
                                className="bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-200 border border-slate-600"
                            >
                                {isJa ? 'EN' : '日本語'}
                            </button>
                        )}
                        <button onClick={() => { triggerSound('click'); setPhase('tea_house'); }} className="bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5">
                            <Coffee size={14} /> {isJa ? `茶室 (${resources.teaLeaves}🍵)` : `Tea House (${resources.teaLeaves}🍵)`}
                        </button>
                        {startRecruit && (
                            <button onClick={() => { triggerSound('click'); startRecruit(); }} className="bg-amber-700 hover:bg-amber-600 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5">
                                <Users size={14} /> {isJa ? '部隊編成' : 'Squad'}
                            </button>
                        )}
                        <button
                            onClick={() => {
                                if (!onEndTurn) return;
                                triggerSound('cozy');
                                const res = onEndTurn();
                                notify(isJa
                                    ? `ターン終了！ +${res.kokuIncome}🍚・+${res.goldIncome}🪙・+${res.prestigeIncome || 0}✨`
                                    : `Turn Complete! +${res.kokuIncome}🍚, +${res.goldIncome}🪙, +${res.prestigeIncome || 0}✨ · Fresh crops ready!`);
                            }}
                            className="bg-green-600 hover:bg-green-500 px-3.5 py-1.5 rounded-lg text-xs font-bold"
                        >
                            {isJa ? 'ターン終了' : 'End Turn'}
                        </button>
                        <button
                            onClick={() => { triggerSound('click'); setPhase('conquest_map'); }}
                            className="bg-blue-600 hover:bg-blue-500 px-4 py-1.5 rounded-lg text-xs font-bold shadow"
                        >
                            {isJa ? '全国マップへ →' : 'World Map →'}
                        </button>
                    </div>
                </div>

                {/* Clean 3-Tab Bar + One-Click Cozy Controls */}
                <div className="px-2.5 sm:px-5 py-1.5 sm:py-2 bg-slate-900/95 border-b border-slate-700 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 shrink-0">
                    <div className="flex gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
                        <button onClick={() => setActiveTab('village')} className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap ${activeTab === 'village' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                            <Sprout size={13} /> {isJa ? '城下町' : 'Cozy Village'}
                        </button>
                        <button onClick={() => setActiveTab('omyo')} className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap ${activeTab === 'omyo' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                            <TrendingUp size={13} /> {isJa ? '陰陽の巡り' : 'Magic Seasons'}
                        </button>
                        <button onClick={() => setActiveTab('edicts')} className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap ${activeTab === 'edicts' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                            <ScrollText size={13} /> {isJa ? `国策：${activeEdict.name}` : `Clan Rules: ${activeEdict.name}`}
                        </button>
                    </div>

                    {activeTab === 'village' && (
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                            {unhousedHeroes.length > 0 && (
                                <button
                                    onClick={handleAutoArrangeHouses}
                                    className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-[11px] sm:text-xs font-bold text-white flex items-center gap-1 shadow"
                                >
                                    <Home size={12} /> {isJa ? `屋敷自動配置（${unhousedHeroes.length}）` : `Auto-Place ${unhousedHeroes.length}`}
                                </button>
                            )}
                            <button
                                onClick={handleHarvestAndGreetAll}
                                className={`px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-all ${cozyReadyCount > 0
                                    ? 'bg-gradient-to-r from-pink-600 to-amber-500 hover:from-pink-500 hover:to-amber-400 text-white shadow-lg'
                                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                                }`}
                            >
                                <Sparkles size={12} /> {isJa ? '一括収穫＆巡回' : 'Harvest & Greet'} {cozyReadyCount > 0 ? `(${cozyReadyCount})` : '✓'}
                            </button>
                        </div>
                    )}
                </div>

                {/* TAB 1: COZY VILLAGE */}
                {activeTab === 'village' && (
                    <div className="flex-1 flex flex-col-reverse md:flex-row overflow-y-auto md:overflow-hidden min-h-0">
                        {/* Left Compact Cozy Palette (Below grid on mobile portrait, Left sidebar on desktop/landscape) */}
                        <div className="md:w-76 bg-slate-900/95 border-t md:border-t-0 md:border-r border-slate-700 p-3 sm:p-3.5 md:overflow-y-auto shrink-0 space-y-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
                            {/* Daily Visitor Card */}
                            {visitorChar && (
                                <div className="bg-gradient-to-br from-pink-950/75 to-purple-950/75 border border-pink-400/45 rounded-xl p-3 space-y-2">
                                    <div className="flex items-center gap-2">
                                        <SamuraiSprite role={visitorChar.role} heroKey={castle.visitorKey} isPlayer={true} size={38} />
                                        <div className="min-w-0">
                                            <div className="text-[10px] uppercase font-bold text-pink-300">
                                                {isJa ? '🌸 来訪武将' : '🌸 Daily Visitor'}
                                            </div>
                                            <div className="text-xs font-bold text-white truncate">{visitorName}</div>
                                        </div>
                                    </div>
                                    <div className="text-[11px] text-slate-200 italic leading-snug">
                                        {isJa ? `「${getHeroQuote(castle.visitorKey, 'ja')}」` : `"${visitorChar.quote}"`}
                                    </div>
                                    {castle.visitorGreeted ? (
                                        <div className="text-[11px] text-emerald-300 font-bold">
                                            {isJa ? '✓ 城下町を満喫中' : '✓ Hanging out happily in your village!'}
                                        </div>
                                    ) : (
                                        <div className="flex gap-1.5">
                                            <button onClick={() => handleGreetVisitor(false)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white text-[11px] font-bold py-1.5 rounded-lg">
                                                {isJa ? '歓談 (+12✨)' : 'Chat (+12✨)'}
                                            </button>
                                            <button onClick={() => handleGreetVisitor(true)} disabled={(resources.teaLeaves || 0) < 1} className="flex-1 bg-pink-600 hover:bg-pink-500 disabled:opacity-40 text-white text-[11px] font-bold py-1.5 rounded-lg">
                                                {isJa ? '🍵 一服 (+25✨)' : '🍵 Tea (+25✨)'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Build Cozy Structures */}
                            <div>
                                <div className="text-[11px] uppercase font-bold text-slate-400 mb-2">
                                    {isJa ? '施設建設' : 'Build Village'}
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    {buildableTypes.map(type => {
                                        const info = getBuildingInfo(type, language);
                                        const isSel = selectedPlacement?.type === type;
                                        return (
                                            <button
                                                key={type}
                                                onClick={() => { setSelectedBuilding(null); setSelectedPlacement(isSel ? null : { type }); }}
                                                className={`p-2 rounded-xl border text-left transition-all flex flex-col items-center text-center gap-0.5 ${isSel
                                                    ? 'bg-emerald-800/80 border-emerald-300 ring-2 ring-emerald-400/50'
                                                    : 'bg-slate-800/85 border-slate-700 hover:border-slate-500'
                                                }`}
                                                title={info.desc}
                                            >
                                                <CastleTileIcon type={type} size={28} />
                                                <div className="text-[11px] font-bold text-white leading-tight">{info.label}</div>
                                                <div className="text-[9px] font-bold text-emerald-300 leading-tight">{info.yieldBadge}</div>
                                                <div className="text-[10px] font-mono text-amber-300 mt-0.5">{info.gold}🪙{info.koku ? ` · ${info.koku}🍚` : ''}</div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Simple Quick Trade & Tax */}
                            <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700 space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] uppercase font-bold text-slate-400">
                                        {isJa ? '商い・年貢' : 'Market & Tax'}
                                    </span>
                                    <span className="text-[11px] font-bold text-emerald-300">
                                        {isJa ? `😊 民心 ${happiness}%` : `😊 ${happiness}% Happy`}
                                    </span>
                                </div>
                                <div className="flex gap-1.5">
                                    <button onClick={handleSellKoku} disabled={resources.koku < 20} className="flex-1 py-1.5 rounded-lg bg-blue-950/70 hover:bg-blue-900 border border-blue-500/50 disabled:opacity-40 text-[11px] font-bold">
                                        20🍚 → 10🪙
                                    </button>
                                    <button onClick={handleBuyTea} disabled={resources.gold < 30} className="flex-1 py-1.5 rounded-lg bg-green-950/70 hover:bg-green-900 border border-green-500/50 disabled:opacity-40 text-[11px] font-bold">
                                        30🪙 → 1🍵
                                    </button>
                                </div>
                                <div className="grid grid-cols-3 gap-1 text-[10px]">
                                    {[
                                        { label: isJa ? '軽税' : 'Low', sub: '+5% 😊', val: 0.8 },
                                        { label: isJa ? '標準' : 'Normal', sub: isJa ? '均衡' : 'Balanced', val: 1.0 },
                                        { label: isJa ? '重税' : 'High', sub: '+🍚 -8%', val: 1.3 }
                                    ].map(opt => (
                                        <button
                                            key={opt.val}
                                            onClick={() => handleSetTaxPreset(opt.val, opt.label)}
                                            className={`py-1 px-1 rounded-lg font-bold flex flex-col items-center ${Math.abs(currentTax - opt.val) < 0.08 ? 'bg-amber-400 text-black' : 'bg-slate-700 text-slate-200 hover:bg-slate-600'}`}
                                        >
                                            <span className="whitespace-nowrap">{opt.label}</span>
                                            <span className={`text-[9px] font-normal whitespace-nowrap ${Math.abs(currentTax - opt.val) < 0.08 ? 'text-amber-950' : 'text-slate-400'}`}>{opt.sub}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Squad Heroes */}
                            <div>
                                <div className="text-[11px] uppercase font-bold text-slate-400 mb-2">
                                    {isJa ? `武将の屋敷 (${myHeroes.length})` : `Hero Houses (${myHeroes.length})`}
                                </div>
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
                                                <SamuraiSprite role={hero.role} heroKey={hero.mbti} isPlayer={true} size={30} />
                                                <div className="min-w-0 flex-1">
                                                    <div className="text-xs font-bold text-white truncate">{getHeroName(hero.mbti, language)}</div>
                                                    <div className="text-[10px] text-slate-400 flex items-center justify-between">
                                                        <span>Lv.{heroStats[hero.mbti]?.level || 1}</span>
                                                        {bonus && (bonus.hp > 0 || bonus.atk > 0) ? (
                                                            <span className="text-emerald-400 font-mono">+{bonus.hp}HP +{bonus.atk}{isJa ? '攻' : 'ATK'}</span>
                                                        ) : (
                                                            <span className={isHoused ? 'text-emerald-400' : 'text-amber-300'}>
                                                                {isHoused ? (isJa ? '🏠 配置済' : '🏠 Housed') : (isJa ? '選択して配置' : 'Click to place')}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Right: SUNNY COZY VILLAGE COURTYARD! */}
                        <div className="md:flex-1 p-2.5 sm:p-4 md:overflow-auto flex flex-col items-center justify-center gap-2 shrink-0 md:shrink">
                            {chatterLines.length > 0 && (
                                <div className="bg-white/95 text-slate-900 border-2 border-pink-400 rounded-2xl px-4 py-1.5 shadow-xl flex flex-wrap items-center justify-center gap-3 text-xs font-semibold max-w-lg">
                                    {chatterLines.map((c, idx) => (
                                        <span key={idx}><b className="text-pink-600">{c.name}：</b>{isJa ? `「${c.text}」` : `"${c.text}"`}</span>
                                    ))}
                                </div>
                            )}

                            {/* Live Hover Placement Preview Banner */}
                            {selectedPlacement && hoveredTile && (() => {
                                const { x, y } = hoveredTile;
                                const isPond = x >= 8 && y <= 1;
                                const occupied = castle.buildings.some(b => b.x === x && b.y === y);
                                const touchesKoi = (x === 7 && y <= 1) || (y === 2 && x >= 8);
                                const adjBuildings = castle.buildings.filter(b =>
                                    Math.abs(b.x - x) + Math.abs(b.y - y) === 1 &&
                                    !(selectedPlacement.type === 'House' && b.type === 'House' && b.id === selectedPlacement.hero?.mbti)
                                );
                                const adjHouses = adjBuildings.filter(b => b.type === 'House');
                                const adjNames = adjHouses.map(b => getShortHeroName(b.id, CHARACTERS[b.id]?.name, language)).join(isJa ? '・' : ', ');

                                if (isPond) {
                                    return (
                                        <div className="bg-sky-950/90 border border-sky-400 text-sky-200 text-xs font-bold px-4 py-1 rounded-full">
                                            {isJa ? '🐟 錦鯉の池 — 隣接マスに屋敷・庭園を建てると +6✨＆HP+8' : '🐟 Koi Pond — place houses/gardens NEXT to it for +6✨ & +8 HP!'}
                                        </div>
                                    );
                                }
                                if (occupied) {
                                    return (
                                        <div className="bg-red-950/90 border border-red-400 text-red-200 text-xs font-bold px-4 py-1 rounded-full">
                                            {isJa ? '❌ 建築済みのマスです。空いている平地を選択してください。' : '❌ Tile occupied — hover an empty sunny grass tile!'}
                                        </div>
                                    );
                                }
                                const perks = [];
                                if (adjHouses.length > 0) {
                                    perks.push(isJa
                                        ? `${adjNames}と隣接（${selectedPlacement.type === 'SakuraGarden' ? 'HP+10・絆+5 ❤️' : selectedPlacement.type === 'Shrine' ? 'HP+14・防御+4' : '絆ボーナス発動'}）`
                                        : `Links with ${adjNames} (${selectedPlacement.type === 'SakuraGarden' ? '+10 HP & +5 ❤️' : selectedPlacement.type === 'Shrine' ? '+14 HP +4 DEF' : 'Buddy Buffs!'})`);
                                }
                                if (touchesKoi && ['House', 'TeaGarden', 'SakuraGarden'].includes(selectedPlacement.type)) {
                                    perks.push(isJa ? '🐟 池畔ボーナス（毎ターン+6✨）' : '🐟 Koi Pond View (+6✨/turn!)');
                                }
                                return (
                                    <div className="bg-emerald-950/95 border border-emerald-400 text-emerald-200 text-xs font-bold px-4 py-1 rounded-full shadow">
                                        ✨ {perks.length > 0
                                            ? perks.join(' · ')
                                            : (isJa ? '建築可能（屋敷や池に隣接させるとボーナス発生）' : 'Valid grass spot! (Place next to houses or Koi Pond for bonus buffs)')}
                                    </div>
                                );
                            })()}

                            {/* House / Building Inspector */}
                            {selectedBuilding && (() => {
                                const isHouse = selectedBuilding.type === 'House';
                                const hero = isHouse ? CHARACTERS[selectedBuilding.id] : null;
                                const bonus = isHouse ? adjacencyBonuses[selectedBuilding.id] : null;
                                const bestFriendScore = isHouse && myHeroes.length > 1
                                    ? Math.max(...myHeroes.filter(h => h.mbti !== selectedBuilding.id).map(h => getRelationScore(relations, selectedBuilding.id, h.mbti)), 0)
                                    : null;
                                return (
                                    <div className="bg-slate-800/95 border-2 border-amber-400/60 rounded-2xl px-4 py-2 flex flex-wrap items-center justify-center gap-3 text-xs shadow-xl max-w-xl">
                                        {isHouse && (
                                            <SamuraiSprite role={hero?.role} heroKey={selectedBuilding.id} size={28} />
                                        )}
                                        <div className="text-left">
                                            <div className="font-bold text-white flex items-center gap-1.5">
                                                {isHouse ? getHeroName(selectedBuilding.id, language) : getBuildingInfo(selectedBuilding.type, language)?.label}
                                                {bestFriendScore !== null && (
                                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${bestFriendScore >= 61 ? 'bg-emerald-900 text-emerald-300' : 'bg-slate-700 text-amber-200'}`}>
                                                        ❤️ {bestFriendScore}/100 {bestFriendScore >= 61 ? (isJa ? '🤝 連携OK!' : '🤝 Combo!') : ''}
                                                    </span>
                                                )}
                                            </div>
                                            {isHouse && bonus && (bonus.hp > 0 || bonus.atk > 0 || bonus.koiLink) && (
                                                <div className="text-[10px] text-emerald-300 font-mono">
                                                    {isJa ? '強化：' : 'Buffs: '}+{bonus.hp} HP · +{bonus.atk} {isJa ? '攻' : 'ATK'} · +{bonus.def} {isJa ? '防' : 'DEF'} {bonus.koiLink ? (isJa ? '· 🐟 錦鯉の池' : '· 🐟 Koi View') : ''}
                                                </div>
                                            )}
                                        </div>
                                        {isHouse && (
                                            <>
                                                <button
                                                    onClick={() => handleChatWithHero(selectedBuilding)}
                                                    disabled={talkedToday.includes(selectedBuilding.id)}
                                                    className="bg-pink-600 hover:bg-pink-500 disabled:bg-slate-700 disabled:text-slate-400 px-3 py-1 rounded-full font-bold text-white flex items-center gap-1"
                                                >
                                                    <MessageCircle size={12} /> {talkedToday.includes(selectedBuilding.id) ? (isJa ? '労い済 ✓' : 'Cheered ✓') : (isJa ? '労う (+8✨)' : 'Say Hi (+8✨)')}
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        const heroUnit = myHeroes.find(h => h.mbti === selectedBuilding.id) || { ...hero, mbti: selectedBuilding.id };
                                                        setSelectedPlacement({ type: 'House', hero: heroUnit });
                                                        setSelectedBuilding(null);
                                                        notify(isJa
                                                            ? `移転先の平地を選択してください（${getShortHeroName(selectedBuilding.id, hero?.name, 'ja')}の屋敷）`
                                                            : `Tap any sunny grass tile to move ${getShortHeroName(selectedBuilding.id, hero?.name)}'s house!`);
                                                    }}
                                                    className="bg-blue-600 hover:bg-blue-500 px-3 py-1 rounded-full font-bold text-white"
                                                >
                                                    {isJa ? '📦 移転' : '📦 Move'}
                                                </button>
                                            </>
                                        )}
                                        <button onClick={() => handleRemoveBuilding(selectedBuilding)} className="text-red-400 hover:text-red-300 font-bold">
                                            {isJa ? '撤去' : 'Remove'}
                                        </button>
                                        <button onClick={() => setSelectedBuilding(null)} className="text-slate-400 hover:text-white">✕</button>
                                    </div>
                                );
                            })()}

                            <div
                                className="relative rounded-3xl border-4 border-amber-500/70 shadow-2xl shrink-0 overflow-hidden"
                                onMouseLeave={() => setHoveredTile(null)}
                                style={{
                                    width: 10 * TILE_SIZE,
                                    height: 10 * TILE_SIZE,
                                    background: 'radial-gradient(circle at 35% 35%, #4ade80 0%, #22c55e 48%, #15803d 100%)'
                                }}
                            >
                                {/* Scenic Courtyard */}
                                <div className="absolute inset-0 grid grid-cols-10 grid-rows-10 pointer-events-none">
                                    {Array.from({ length: 100 }).map((_, i) => {
                                        const tx = i % 10;
                                        const ty = Math.floor(i / 10);
                                        const isPath = (tx === 4 || tx === 5) && (ty >= 2 && ty <= 7) || (ty === 4 || ty === 5) && (tx >= 2 && tx <= 7);
                                        const isPond = tx >= 8 && ty <= 1;
                                        const isHoveredCenter = selectedPlacement && hoveredTile && hoveredTile.x === tx && hoveredTile.y === ty;
                                        const isAdjPreview = selectedPlacement && hoveredTile && (Math.abs(hoveredTile.x - tx) + Math.abs(hoveredTile.y - ty) === 1);
                                        return (
                                            <div
                                                key={i}
                                                className={`border border-emerald-950/15 transition-colors ${isPond ? 'bg-sky-400/80' : isHoveredCenter ? 'bg-amber-300/75 ring-2 ring-inset ring-white' : isAdjPreview ? 'bg-yellow-300/55 ring-2 ring-inset ring-yellow-100' : isPath ? 'bg-amber-200/25' : ''}`}
                                            />
                                        );
                                    })}
                                </div>

                                {/* Decorative Koi Pond */}
                                <div
                                    className="absolute rounded-bl-3xl bg-gradient-to-br from-sky-300/90 to-cyan-600/90 border-2 border-amber-200/70 pointer-events-none flex flex-col items-center justify-center shadow-inner z-10"
                                    style={{ left: 8 * TILE_SIZE, top: 0, width: 2 * TILE_SIZE, height: 2 * TILE_SIZE }}
                                    title={isJa ? '錦鯉の池 — となりに屋敷や庭園を置くと毎ターン+6✨！' : 'Koi Pond — Place houses or gardens right next to it for +6✨ Sparkles/turn!'}
                                >
                                    <span className="text-lg animate-bounce" style={{ animationDuration: '2.8s' }}>🐟</span>
                                    <span className="text-[9px] font-black text-sky-950 bg-white/80 px-1.5 rounded-full">
                                        {isJa ? '鯉 +6✨' : 'Koi +6✨'}
                                    </span>
                                </div>

                                <span className="absolute left-3 top-2 text-xs pointer-events-none opacity-80">🌼</span>
                                <span className="absolute left-6 bottom-3 text-xs pointer-events-none opacity-80">🌸</span>
                                <span className="absolute right-4 bottom-4 text-xs pointer-events-none opacity-80">🍀</span>

                                {/* Interactive Placement Grid */}
                                {Array.from({ length: 100 }).map((_, i) => {
                                    const x = i % 10;
                                    const y = Math.floor(i / 10);
                                    return (
                                        <div
                                            key={i}
                                            onDragOver={(e) => e.preventDefault()}
                                            onDrop={() => draggedHero && placeOnGrid(x, y, { type: 'House', hero: draggedHero })}
                                            onMouseEnter={() => selectedPlacement && setHoveredTile({ x, y })}
                                            onClick={() => selectedPlacement && placeOnGrid(x, y, selectedPlacement)}
                                            className={`absolute transition-colors z-10 ${selectedPlacement ? 'hover:bg-yellow-300/50 cursor-pointer' : 'hover:bg-white/10'}`}
                                            style={{ left: x * TILE_SIZE, top: y * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE }}
                                        />
                                    );
                                })}

                                {/* Friendship Connection Lines */}
                                <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 15 }} width={10 * TILE_SIZE} height={10 * TILE_SIZE}>
                                    {castle.buildings.map((b1, i) =>
                                        castle.buildings.map((b2, j) => {
                                            if (i >= j) return null;
                                            if (Math.abs(b1.x - b2.x) + Math.abs(b1.y - b2.y) !== 1) return null;
                                            let color = null;
                                            if (b1.type === 'House' && b2.type === 'House') {
                                                const lv = getWaLevel(getRelationScore(relations, b1.id, b2.id));
                                                color = lv === 'GOOD' ? '#fef08a' : (lv === 'BAD' ? '#f87171' : '#ffffff');
                                            } else if ((b1.type === 'House' && b2.type === 'Shrine') || (b2.type === 'House' && b1.type === 'Shrine')) {
                                                color = '#c084fc';
                                            } else if ((b1.type === 'House' && b2.type === 'SakuraGarden') || (b2.type === 'House' && b1.type === 'SakuraGarden')) {
                                                color = '#fbcfe8';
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
                                                    strokeWidth="3.5"
                                                    strokeDasharray="4 3"
                                                    strokeOpacity="0.9"
                                                />
                                            );
                                        })
                                    )}
                                </svg>

                                {/* Cozy Buildings + Live Hero Sprites */}
                                {castle.buildings.map((b, i) => {
                                    const isSel = selectedBuilding?.id === b.id;
                                    const hero = b.type === 'House' ? CHARACTERS[b.id] : null;
                                    const badgePop = tileBadges[b.id];
                                    const bInfo = getBuildingInfo(b.type, language);
                                    return (
                                        <div
                                            key={`${b.id}-${i}`}
                                            className="absolute z-20"
                                            style={{ left: b.x * TILE_SIZE + 2, top: b.y * TILE_SIZE + 2, width: TILE_SIZE - 4, height: TILE_SIZE - 4 }}
                                        >
                                            <AnimatePresence>
                                                {badgePop && (
                                                    <motion.div
                                                        initial={{ opacity: 0, y: 2, scale: 0.6 }}
                                                        animate={{ opacity: [0, 1, 1, 0], y: -20, scale: 1 }}
                                                        exit={{ opacity: 0 }}
                                                        transition={{ duration: 1.5 }}
                                                        className="absolute -top-2 left-1/2 -translate-x-1/2 z-40 bg-slate-950/90 text-amber-300 font-black text-[9px] px-1.5 py-0.5 rounded-full border border-pink-400 whitespace-nowrap pointer-events-none shadow"
                                                    >
                                                        {badgePop}
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>

                                            <button
                                                onClick={() => handleBuildingClick(b)}
                                                className={`w-full h-full rounded-xl flex flex-col items-center justify-center relative transition-transform hover:scale-110 ${isSel ? 'ring-2 ring-yellow-300 bg-black/25' : ''} ${b.readyToHarvest ? 'ring-2 ring-yellow-300 animate-pulse bg-yellow-300/25' : ''}`}
                                                title={hero
                                                    ? (isJa ? `${getHeroName(b.id, 'ja')} — クリックで労う` : `${hero.name} — Click to Say Hi!`)
                                                    : (b.readyToHarvest ? (isJa ? '収穫可能（クリックで収穫）' : 'Ready! Click to Harvest!') : bInfo?.desc)}
                                            >
                                                <CastleTileIcon type={b.type} size={b.type === 'House' ? 26 : 36} />
                                                {hero && (
                                                    <>
                                                        <div className="absolute -top-1 -right-1 pointer-events-none">
                                                            <SamuraiSprite role={hero.role} heroKey={b.id} isPlayer={true} size={22} />
                                                        </div>
                                                        <span className="text-[7px] font-black text-white bg-slate-950/90 px-1 rounded truncate max-w-full leading-tight -mt-0.5 relative z-10">
                                                            {getShortHeroName(b.id, hero.name, language)}
                                                        </span>
                                                    </>
                                                )}
                                                {b.readyToHarvest && (
                                                    <span className="absolute -top-1.5 -right-1.5 text-[10px] bg-amber-400 text-black font-black rounded-full px-1.5 leading-tight shadow border border-white">!</span>
                                                )}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="text-xs text-slate-300 font-medium text-center">
                                {selectedPlacement
                                    ? (isJa
                                        ? `👆 空いている平地をクリックして「${selectedPlacement.type === 'House' ? getHeroName(selectedPlacement.hero?.mbti, 'ja') : getBuildingInfo(selectedPlacement.type, 'ja')?.label}」を配置してください。`
                                        : `👆 Tap any sunny grass tile to place your ${selectedPlacement.type === 'House' ? selectedPlacement.hero?.name : BUILDING_COSTS[selectedPlacement.type]?.label}!`)
                                    : (isJa
                                        ? '🌸 武将屋敷同士や桜並木を隣接させると絆ボーナス発生。上の「一括収穫＆巡回」でまとめて回収できます。'
                                        : '🌸 Put hero houses next to each other & Sakura Trees for Friendship buffs — click "Harvest & Greet All" above!')}
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: MAGIC SEASONS */}
                {activeTab === 'omyo' && (() => {
                    const hasOmyoji = Boolean(conquest.hasOmyoji);
                    const ownedCnt = (conquest.nodes || []).filter(n => n.status === 'owned').length;
                    const omyojiUnlocked = ownedCnt >= 4 || (conquest.gameTime || 0) >= 3;
                    const canAffordOmyoji = (resources.gold || 0) >= 70 && (resources.teaLeaves || 0) >= 1;

                    if (!hasOmyoji) {
                        return (
                            <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
                                <div className="max-w-xl w-full bg-gradient-to-br from-purple-950/90 via-indigo-950/90 to-slate-900 border-2 border-purple-400/60 rounded-3xl p-7 text-center space-y-4 shadow-2xl">
                                    <div className="text-5xl">🔮</div>
                                    <div className="text-xs font-black uppercase tracking-widest text-purple-300">
                                        {isJa ? '陰陽寮 — 陰陽眼 未解放' : 'OMYO SANCTUARY — VISION VEILED'}
                                    </div>
                                    <h2 className="text-2xl font-black text-white">
                                        {isJa ? '陰陽師を招聘して戦場の陰陽を見抜け！' : 'Recruit a Master Omyo-ji to Foresee Omyo!'}
                                    </h2>
                                    <p className="text-xs text-slate-300">
                                        {isJa
                                            ? '陰陽師を招聘すると、出陣前に戦場の陰陽・部隊相性・敵大名の動向をすべて見抜ける。（敵大名は常に陰陽を看破）'
                                            : 'Recruit an Omyo-ji to foresee battlefield buffs, squad fit & rival AI surges before battle! (Rivals always see Omyo.)'}
                                    </p>
                                    {omyojiUnlocked ? (
                                        <button
                                            onClick={() => {
                                                if (!onRecruitOmyoji) return;
                                                const res = onRecruitOmyoji();
                                                if (res?.ok) { triggerSound('victory'); notify(res.message); }
                                                else if (res?.message) notify(res.message);
                                            }}
                                            disabled={!canAffordOmyoji}
                                            className={`w-full py-3.5 px-5 rounded-xl font-black text-base transition-all ${canAffordOmyoji
                                                ? 'bg-gradient-to-r from-amber-400 to-purple-400 hover:from-amber-300 hover:to-purple-300 text-black shadow-xl'
                                                : 'bg-slate-800 text-purple-300 border border-purple-500/40 cursor-not-allowed'}`}
                                        >
                                            🔮 {isJa ? '陰陽師を招聘（小判 70🪙 ＋ 茶葉 1🍵）' : 'Recruit Master Omyo-ji (70🪙 Gold + 1🍵 Tea)'}
                                        </button>
                                    ) : (
                                        <div className="bg-slate-950/80 border border-purple-500/40 rounded-xl p-3.5 text-sm font-bold text-purple-200">
                                            🔒 {isJa
                                                ? `中盤（4ターン目 または 4領国制圧）で解放（現在：${ownedCnt}/4領国・${(conquest.gameTime || 0) + 1}ターン目）`
                                                : `Unlocks in Mid-Phase (Turn 4 or 4 Castles) · Now: ${ownedCnt}/4 Castles, Turn ${(conquest.gameTime || 0) + 1}`}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    }

                    return (
                    <div className="flex-1 overflow-y-auto p-6">
                        <div className="max-w-5xl mx-auto space-y-5">
                            <div className="bg-gradient-to-r from-indigo-950/90 via-purple-950/90 to-slate-900/90 border border-indigo-400/40 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs uppercase tracking-widest text-indigo-300 font-bold">
                                            {isJa ? '今期の陰陽' : 'Current Magic Season'}
                                        </span>
                                        <button
                                            onClick={() => setScholarView(!scholarView)}
                                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border flex items-center gap-1 ${scholarView ? 'bg-amber-400 text-black border-amber-200' : 'bg-slate-800 text-slate-300 border-slate-600 hover:text-white'}`}
                                        >
                                            <GraduationCap size={12} /> {scholarView ? (isJa ? '簡易表示' : 'Kid View') : (isJa ? '詳細分析' : 'Scholar View')}
                                        </button>
                                    </div>
                                    <h2 className="text-2xl font-black text-white flex items-center gap-2">
                                        <span>{omyoState?.currentRegime?.icon || '🌸'}</span>
                                        {getRegimeDisplayName(omyoState?.currentRegime, language)}
                                    </h2>
                                    <p className="text-sm text-amber-200 mt-1">
                                        {scholarView
                                            ? getRegimeDesc(omyoState?.currentRegime, language)
                                            : (getKidRegimeDesc(omyoState?.currentRegime?.id, language) || getRegimeDesc(omyoState?.currentRegime, language))}
                                    </p>
                                </div>

                                <div className="flex gap-3 shrink-0">
                                    <div className="bg-black/45 border border-emerald-500/40 rounded-xl px-4 py-2.5 text-center">
                                        <div className="text-[10px] uppercase text-slate-300">
                                            {scholarView ? (isJa ? '自軍総合指数' : 'Your Portfolio') : (isJa ? '国力補正' : 'Clan Power Boost')}
                                        </div>
                                        <div className={`text-2xl font-black font-mono ${portfolioIndex >= 1 ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {portfolioIndex.toFixed(2)}x
                                        </div>
                                        <div className="text-[10px] text-emerald-300">{isJa ? '収入・合戦戦力に反映' : 'Gold, Rice & Battle!'}</div>
                                    </div>
                                    {scholarView && (
                                        <div className="bg-black/45 border border-slate-600 rounded-xl px-4 py-2.5 text-center">
                                            <div className="text-[10px] uppercase text-slate-400">{isJa ? '天下平均' : 'Realm Benchmark'}</div>
                                            <div className="text-2xl font-black font-mono text-slate-300">{benchmarkIndex.toFixed(2)}x</div>
                                            <div className={`text-[10px] font-bold ${portfolioIndex >= benchmarkIndex ? 'text-emerald-400' : 'text-amber-400'}`}>
                                                {isJa ? '平均比：' : 'Alpha: '}{portfolioIndex >= benchmarkIndex ? '+' : ''}{((portfolioIndex - benchmarkIndex) * 100).toFixed(1)}%
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {!scholarView ? (
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                    <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-sm font-black text-amber-300">
                                                {isJa ? '✨ 部隊と今期陰陽の相性' : '✨ How Your Heroes Match This Season'}
                                            </h3>
                                            {startRecruit && (
                                                <button onClick={startRecruit} className="text-xs bg-amber-400 hover:bg-amber-300 px-3 py-1 rounded-lg font-black text-black">
                                                    {isJa ? '編成を見直す →' : 'Swap Squad →'}
                                                </button>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-300">
                                            {isJa ? (
                                                <>今期の陰陽に合う武将を編成すると、毎ターン<b>国力補正</b>が成長します。⛩️<b>陰陽の社</b>の建設でさらに加速。</>
                                            ) : (
                                                <>Picking heroes who love the current Magic Season makes your <b>Clan Power Boost</b> grow bigger every single turn! Building ⛩️ Magic Shrines makes it grow even faster!</>
                                            )}
                                        </p>
                                        <div className="space-y-2">
                                            {myHeroes.map(h => {
                                                const fs = getFactorScoresFromMBTI(h.mbti);
                                                const favored = omyoState?.currentRegime?.favored || [];
                                                const favAvg = favored.length > 0
                                                    ? favored.reduce((s, f) => s + (fs[f] || 0), 0) / favored.length
                                                    : 5;
                                                const lovesSeason = favAvg >= 6;
                                                return (
                                                    <div key={h.mbti} className="flex items-center justify-between bg-slate-800/80 border border-slate-700 rounded-xl p-2.5">
                                                        <div className="flex items-center gap-2.5">
                                                            <SamuraiSprite role={h.role} heroKey={h.mbti} isPlayer={true} size={34} />
                                                            <div>
                                                                <div className="text-xs font-bold text-white">{getHeroName(h.mbti, language)}</div>
                                                                <div className="text-[10px] text-slate-400">{getRoleName(h.role, language)}</div>
                                                            </div>
                                                        </div>
                                                        <span className={`text-xs font-black px-2.5 py-1 rounded-full ${lovesSeason ? 'bg-emerald-900/80 text-emerald-300 border border-emerald-400/50' : 'bg-slate-700 text-slate-300'}`}>
                                                            {lovesSeason ? (isJa ? '🔥 絶好調' : '🔥 Loves This Season!') : (isJa ? '✓ 平常' : '✓ Steady')}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4 space-y-3">
                                        <h3 className="text-sm font-black text-indigo-300">
                                            {isJa ? '🌈 陰陽八属性' : '🌈 The 8 Magic Elements'}
                                        </h3>
                                        <div className="grid grid-cols-2 gap-2 text-xs">
                                            {FACTORS.map(f => {
                                                const elem = getElementInfo(f, language);
                                                const isFav = omyoState?.currentRegime?.favored?.includes(f);
                                                const cumIdx = omyoState?.cumulativeIndices?.[f] ?? 1.0;
                                                return (
                                                    <div key={f} className={`p-2.5 rounded-xl border ${isFav ? 'bg-emerald-950/50 border-emerald-400/60' : 'bg-slate-800/80 border-slate-700'}`}>
                                                        <div className="flex justify-between items-center font-bold">
                                                            <span className="text-white">{elem.icon} {elem.name}</span>
                                                            {isFav && <span className="text-[10px] bg-emerald-500 text-black font-black px-1.5 rounded-full">{isJa ? '有利！' : 'HOT!'}</span>}
                                                        </div>
                                                        <div className="text-[10px] text-slate-300 mt-0.5">{elem.effect}</div>
                                                        <div className="text-[10px] text-emerald-300 font-mono mt-0.5">{isJa ? '蓄積倍率：' : 'Power: '}{cumIdx.toFixed(2)}x</div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                    <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4">
                                        <h3 className="text-sm font-bold text-indigo-300 mb-1">
                                            {isJa ? '国力推移グラフ（累積効果）' : 'Long-Run Compounding Curve'}
                                        </h3>
                                        <p className="text-xs text-slate-400 mb-3">
                                            {isJa ? '今期の陰陽に適した部隊を編成すると、経済力・戦力ともにターンごとに累積成長します。' : 'A season-aligned squad compounds both economy and battle power every turn.'}
                                        </p>
                                        <ResponsiveContainer width="100%" height={240}>
                                            <LineChart data={omyoState?.history || [{ turn: 1, portfolio: 1.0, benchmark: 1.0 }]}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                                <XAxis dataKey="turn" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                                <YAxis domain={['auto', 'auto']} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #475569', borderRadius: 8, fontSize: 12 }} />
                                                <Legend />
                                                <Line type="monotone" dataKey="portfolio" name={isJa ? '自軍総合指数' : 'Your Squad Portfolio'} stroke="#10b981" strokeWidth={3} dot={{ r: 3 }} isAnimationActive={false} />
                                                <Line type="monotone" dataKey="benchmark" name={isJa ? '天下平均' : 'Neutral Benchmark'} stroke="#94a3b8" strokeDasharray="4 4" strokeWidth={2} dot={false} isAnimationActive={false} />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>

                                    <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4">
                                        <div className="flex items-center justify-between mb-3">
                                            <h3 className="text-sm font-bold text-amber-300">
                                                {isJa ? '陰陽8属性と自軍適性' : '8 Quant Factors & Squad Alignment'}
                                            </h3>
                                            {startRecruit && (
                                                <button onClick={startRecruit} className="text-xs bg-amber-500 hover:bg-amber-400 px-3 py-1 rounded-lg font-bold text-black">
                                                    {isJa ? '部隊を再編成 →' : 'Rebalance Squad →'}
                                                </button>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 text-xs">
                                            {FACTORS.map(f => {
                                                const elem = getElementInfo(f, language);
                                                const cumIdx = omyoState?.cumulativeIndices?.[f] ?? 1.0;
                                                const curRet = parseFloat(omyoState?.currentReturns?.[f] || 0) * 100;
                                                const myExp = squadExposure[f] || 0;
                                                const isFav = omyoState?.currentRegime?.favored?.includes(f);
                                                return (
                                                    <div key={f} className={`p-2.5 rounded-lg border ${isFav ? 'bg-emerald-950/40 border-emerald-500/50' : 'bg-slate-800/80 border-slate-700'}`}>
                                                        <div className="flex justify-between items-center font-bold">
                                                            <span className="text-white">{isJa ? elem.scholarLabel : f} {isFav ? '🔥' : ''}</span>
                                                            <span className={`font-mono ${cumIdx >= 1 ? 'text-emerald-400' : 'text-red-400'}`}>{cumIdx.toFixed(2)}x</span>
                                                        </div>
                                                        <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                                                            <span>{isJa ? '今期：' : 'Season: '}<b className={curRet >= 0 ? 'text-green-400' : 'text-red-400'}>{curRet >= 0 ? '+' : ''}{curRet.toFixed(1)}%</b></span>
                                                            <span>{isJa ? '適性：' : 'Squad: '}<b className="text-blue-300">{myExp.toFixed(1)}/10</b></span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    );
                })()}

                {/* TAB 3: CLAN RULES */}
                {activeTab === 'edicts' && (
                    <div className="flex-1 overflow-y-auto p-6">
                        <div className="max-w-4xl mx-auto">
                            <h2 className="text-xl font-black text-amber-300 mb-1">
                                {isJa ? '📜 国策の選択' : '📜 Clan Rules'}
                            </h2>
                            <p className="text-sm text-slate-300 mb-5">
                                {isJa ? '方針に合わせて国策を選択できます（いつでも無料で変更可能）。' : 'Pick your favorite clan rule — switch anytime for free!'}
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {Object.keys(CLAN_EDICTS).map(eId => {
                                    const e = getClanEdictInfo(eId, language);
                                    const isActive = (conquest.edict || 'balanced') === e.id;
                                    return (
                                        <button
                                            key={e.id}
                                            onClick={() => {
                                                triggerSound('click');
                                                setConquest(prev => ({ ...prev, edict: e.id }));
                                                notify(isJa ? `国策を「${e.name}」に変更した！` : `Switched Clan Rule to ${e.name}!`);
                                            }}
                                            className={`p-5 rounded-2xl border-2 text-left transition-all ${isActive
                                                ? 'bg-amber-950/60 border-amber-400 shadow-lg'
                                                : 'bg-slate-900/85 border-slate-700 hover:border-slate-500'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="text-lg font-black text-white flex items-center gap-2">
                                                    <span className="text-2xl">{e.icon}</span>
                                                    <div>
                                                        <div>{e.name}</div>
                                                        {e.jpSub && <div className="text-[10px] font-normal text-slate-400">{e.jpSub}</div>}
                                                    </div>
                                                </div>
                                                {isActive && <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-400 text-black font-black">{isJa ? '発動中' : 'ACTIVE'}</span>}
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
