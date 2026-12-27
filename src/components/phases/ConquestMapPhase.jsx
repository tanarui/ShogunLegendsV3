import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flag, Sword, Shield, Activity, Zap, Crown, X, Users, Bot, HeartHandshake, Wheat, Store, Castle, ArrowRight, Skull } from 'lucide-react';
import { ResponsiveContainer, ComposedChart, Area, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine, CartesianGrid } from 'recharts';
import { MAP_NODES, getActiveMapNodes, REGION_OMYO_AFFINITY, getProvinceName, getShortProvinceName, getRegionName, getNodeTier, generateRandomizedNodeTiers, areNodesAdjacent, getShortestPathNextStep } from '../../data/mapData';
import { CLAN_ROSTERS, CHARACTERS } from '../../data/gameData';
import { grantHeroExp, CLAN_EDICTS, getClanEdictInfo, getProvinceTenureYield } from '../../modules/economy';
import { resolveInvasion } from '../../modules/defense';
import { simulateProvinceInvasion, simulateGarrisonDefense, getProvinceEnemyScaling } from '../../modules/battleSimulator';
import { FACTORS, evaluateSquadFieldFit, getRegimeDisplayName, getRegimeDesc, buildOmyoChronicleChartData } from '../../modules/factorReturns';
import { getRelationScore } from '../../modules/profile';
import { getHeroName } from '../../modules/translations.js';
import { getKidRegionDesc, getElementInfo, getShortHeroName } from '../../data/kidFriendly.js';
import { triggerSound } from '../../utils/battleUtils.js';
import { SamuraiSprite } from '../SamuraiArt.jsx';
import { notifyBeginnerIntel } from '../../data/beginnerGuide.js';

const CLAN_LEADER_SPRITE = {
    ai_takeda: { heroKey: 'ESTP', role: 'Guardian' },
    ai_uesugi: { heroKey: 'INFJ', role: 'Duelist' },
    ai_hojo: { heroKey: 'ESTJ_2', role: 'Guardian' },
    ai_oda: { heroKey: 'ENTJ', role: 'Warlord' },
    ai_tokugawa: { heroKey: 'INTJ', role: 'Guardian' },
    rogue: { heroKey: 'SANZOKU_1', role: 'Warlord' }
};

const FACTION_META = {
    owned: { label: 'Your Clan', jaLabel: '自軍', color: 'bg-green-600/95 border-green-300', badge: 'text-green-400' },
    hostile: { label: 'Independent', jaLabel: '中立勢力', color: 'bg-red-700/90 border-red-400', badge: 'text-red-400' },
    rogue: { label: 'Rogue Sanzoku', jaLabel: '山賊占拠', color: 'bg-orange-800/95 border-orange-300', badge: 'text-orange-400' },
    ai_takeda: { label: 'Takeda Clan', jaLabel: '武田家', color: 'bg-amber-700/95 border-amber-300', badge: 'text-amber-400' },
    ai_uesugi: { label: 'Uesugi Clan', jaLabel: '上杉家', color: 'bg-cyan-700/95 border-cyan-300', badge: 'text-cyan-400' },
    ai_hojo: { label: 'Hojo Clan', jaLabel: '北条家', color: 'bg-purple-700/95 border-purple-300', badge: 'text-purple-400' },
    ai_oda: { label: 'Oda Clan', jaLabel: '織田家', color: 'bg-rose-700/95 border-rose-300', badge: 'text-rose-400' },
    ai_tokugawa: { label: 'Tokugawa Clan', jaLabel: '徳川家', color: 'bg-blue-700/95 border-blue-300', badge: 'text-blue-400' },
    revolting: { label: 'Revolting!', jaLabel: '一揆発生！', color: 'bg-yellow-500 border-yellow-200 animate-pulse', badge: 'text-yellow-300' }
};

// Topological Voronoi territory visual themes (rendered directly on the Japan map!)
const TERRITORY_STYLE = {
    owned:       { fill: '#10b981', fillOpacity: 0.28, stroke: '#34d399', strokeOpacity: 0.65, textCls: 'text-emerald-200 border-emerald-400/70 bg-emerald-950/80', en: 'YOUR CLAN', ja: '自軍領' },
    ai_takeda:   { fill: '#d97706', fillOpacity: 0.36, stroke: '#fbbf24', strokeOpacity: 0.72, textCls: 'text-amber-200 border-amber-400/75 bg-amber-950/85',     en: 'TAKEDA',    ja: '武田家' },
    ai_uesugi:   { fill: '#06b6d4', fillOpacity: 0.36, stroke: '#67e8f9', strokeOpacity: 0.72, textCls: 'text-cyan-200 border-cyan-400/75 bg-cyan-950/85',        en: 'UESUGI',    ja: '上杉家' },
    ai_hojo:     { fill: '#9333ea', fillOpacity: 0.36, stroke: '#c084fc', strokeOpacity: 0.72, textCls: 'text-purple-200 border-purple-400/75 bg-purple-950/85',  en: 'HOJO',      ja: '北条家' },
    ai_oda:      { fill: '#e11d48', fillOpacity: 0.36, stroke: '#fb7185', strokeOpacity: 0.72, textCls: 'text-rose-200 border-rose-400/75 bg-rose-950/85',        en: 'ODA',       ja: '織田家' },
    ai_tokugawa: { fill: '#2563eb', fillOpacity: 0.36, stroke: '#60a5fa', strokeOpacity: 0.72, textCls: 'text-blue-200 border-blue-400/75 bg-blue-950/85',        en: 'TOKUGAWA',  ja: '徳川家' },
    rogue:       { fill: '#ea580c', fillOpacity: 0.38, stroke: '#fb923c', strokeOpacity: 0.80, textCls: 'text-orange-200 border-orange-400/80 bg-orange-950/85',  en: '🏴‍☠️ SANZOKU', ja: '🏴‍☠️ 山賊' },
    hostile:     { fill: '#475569', fillOpacity: 0.08, stroke: '#94a3b8', strokeOpacity: 0.16, textCls: '', en: '', ja: '' }
};

// Compute clipped Voronoi topological territory polygons for all 27 provinces (in 0..100 SVG coordinates)
const buildTopologicalCells = (nodes) => {
    const toDispX = (x) => 4 + (x * 0.89);
    const clipHalfPlane = (poly, ax, ay, bx, by) => {
        // Keep points closer to A than B: (p - mid) · (B - A) <= 0
        const mx = (ax + bx) * 0.5;
        const my = (ay + by) * 0.5;
        const nx = bx - ax;
        const ny = by - ay;
        const inside = (p) => ((p[0] - mx) * nx + (p[1] - my) * ny) <= 0.0001;
        const intersect = (p1, p2) => {
            const d1 = (p1[0] - mx) * nx + (p1[1] - my) * ny;
            const d2 = (p2[0] - mx) * nx + (p2[1] - my) * ny;
            const t = d1 / (d1 - d2 || 1e-6);
            return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
        };
        const out = [];
        for (let i = 0; i < poly.length; i++) {
            const curr = poly[i];
            const prev = poly[(i + poly.length - 1) % poly.length];
            const cIn = inside(curr);
            const pIn = inside(prev);
            if (cIn) {
                if (!pIn) out.push(intersect(prev, curr));
                out.push(curr);
            } else if (pIn) {
                out.push(intersect(prev, curr));
            }
        }
        return out;
    };

    const pts = nodes.map(n => ({ id: n.id, x: toDispX(n.x), y: n.y }));
    const cells = {};
    pts.forEach(p => {
        // Start with a 16-gon organic coastal footprint (radius 13.5x15.5 in 10:7 aspect)
        const rx = 12.2;
        const ry = 14.5;
        let poly = [];
        for (let k = 0; k < 16; k++) {
            const ang = (k / 16) * Math.PI * 2;
            poly.push([
                Math.max(1, Math.min(99, p.x + Math.cos(ang) * rx)),
                Math.max(2, Math.min(98, p.y + Math.sin(ang) * ry))
            ]);
        }
        pts.forEach(other => {
            if (other.id === p.id) return;
            poly = clipHalfPlane(poly, p.x, p.y, other.x, other.y);
        });
        // Inner topographic contour ring (shrunk 64% toward castle center)
        const inner = poly.map(([x, y]) => [p.x + (x - p.x) * 0.64, p.y + (y - p.y) * 0.64]);
        cells[p.id] = {
            cx: p.x,
            cy: p.y,
            outerPts: poly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '),
            innerPts: inner.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
        };
    });
    return cells;
};

// Visual Fortress & Guard Captain Bastion SVG rendered around fortified owned castles on the map & sidebar!
const FortressBastionSvg = ({ fortLv = 0, captainLv = 1, size = 56 }) => {
    const hasFort = fortLv > 0;
    const hasCap = captainLv >= 2;
    if (!hasFort && !hasCap) return null;

    const isGrand = fortLv >= 3 || (fortLv >= 2 && captainLv >= 7);
    const isHeavy = fortLv >= 2 || captainLv >= 5;
    const isBanditProof = captainLv >= 4;

    const wallStroke = isGrand ? '#fbbf24' : isHeavy ? '#38bdf8' : hasFort ? '#c084fc' : isBanditProof ? '#34d399' : '#93c5fd';
    const turretFill = isGrand ? '#f59e0b' : isHeavy ? '#0ea5e9' : hasFort ? '#a855f7' : isBanditProof ? '#10b981' : '#60a5fa';
    const turretCount = fortLv >= 3 ? 8 : fortLv === 2 ? 6 : hasFort ? 4 : captainLv >= 7 ? 6 : 4;

    // Build regular polygon points for outer bastion walls
    const sides = fortLv >= 3 ? 8 : fortLv >= 1 ? 8 : 6;
    const outerR = fortLv >= 3 ? 46 : fortLv === 2 ? 44 : 42;
    const polyPts = Array.from({ length: sides }, (_, i) => {
        const ang = (i / sides) * Math.PI * 2 - Math.PI / 2;
        const r = (fortLv >= 3 && i % 2 === 1) ? outerR - 4.5 : outerR;
        return `${(50 + Math.cos(ang) * r).toFixed(1)},${(50 + Math.sin(ang) * r).toFixed(1)}`;
    }).join(' ');

    const turrets = Array.from({ length: turretCount }, (_, i) => {
        const ang = (i / turretCount) * Math.PI * 2 - Math.PI / 2;
        const tr = fortLv >= 2 ? 44 : 42;
        return {
            cx: 50 + Math.cos(ang) * tr,
            cy: 50 + Math.sin(ang) * tr
        };
    });

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            className="pointer-events-none select-none overflow-visible"
        >
            {/* Outer Bastion Halo */}
            {(isGrand || isHeavy || isBanditProof) && (
                <circle
                    cx="50"
                    cy="50"
                    r={fortLv >= 3 ? 47 : 44}
                    fill="none"
                    stroke={wallStroke}
                    strokeOpacity={isGrand ? 0.42 : 0.28}
                    strokeWidth={isGrand ? 6 : 4}
                />
            )}
            {/* Stone / Aegis Bastion Wall Polygon */}
            <polygon
                points={polyPts}
                fill={isGrand ? 'rgba(245,158,11,0.14)' : isHeavy ? 'rgba(56,189,248,0.12)' : 'rgba(16,185,129,0.10)'}
                stroke={wallStroke}
                strokeWidth={fortLv >= 3 ? 3.8 : fortLv >= 1 ? 3.0 : 2.3}
                strokeDasharray={hasFort ? 'none' : '5 3'}
                strokeLinejoin="round"
            />
            {/* Inner Rampart Ring for Fortress Lv.2+ or Captain Lv.4+ */}
            {(fortLv >= 2 || captainLv >= 4) && (
                <circle
                    cx="50"
                    cy="50"
                    r="36"
                    fill="none"
                    stroke={isGrand ? '#fde68a' : '#a7f3d0'}
                    strokeOpacity="0.65"
                    strokeWidth="2"
                    strokeDasharray={fortLv >= 2 ? 'none' : '4 3'}
                />
            )}
            {/* Corner Turrets / Watchtowers */}
            {turrets.map((t, idx) => (
                hasFort ? (
                    <rect
                        key={idx}
                        x={t.cx - (fortLv >= 3 ? 4.4 : 3.6)}
                        y={t.cy - (fortLv >= 3 ? 4.4 : 3.6)}
                        width={fortLv >= 3 ? 8.8 : 7.2}
                        height={fortLv >= 3 ? 8.8 : 7.2}
                        rx="1.8"
                        fill={turretFill}
                        stroke="#0f172a"
                        strokeWidth="1.6"
                    />
                ) : (
                    <circle
                        key={idx}
                        cx={t.cx}
                        cy={t.cy}
                        r={captainLv >= 7 ? 4.2 : 3.2}
                        fill={turretFill}
                        stroke="#0f172a"
                        strokeWidth="1.4"
                    />
                )
            ))}
            {/* Golden Shachihoko Crown Accent on Lv.3 Grand Citadel */}
            {fortLv >= 3 && (
                <path
                    d="M42 9 L50 2 L58 9 L54 13 L46 13 Z"
                    fill="#fde047"
                    stroke="#78350f"
                    strokeWidth="1.4"
                />
            )}
        </svg>
    );
};

const getFactionLabel = (status, lang = 'en') => {
    const meta = FACTION_META[status] || FACTION_META.hostile;
    return lang === 'ja' ? meta.jaLabel : meta.label;
};

const ConquestMapPhase = ({
    conquest,
    resources,
    setResources,
    setConquest,
    setPhase,
    language = 'en',
    setLanguage,
    isSelectingStart = false,
    userMBTI,
    placedUnits = [],
    heroStats = {},
    setHeroStats,
    castle = { buildings: [] },
    relations = { scores: {} },
    omyoState = null,
    startInvasionBattle,
    startDefenseBattle,
    onEndTurn,
    handleSaveProfile,
    startRecruit,
    onRecruitRegionalHero,
    onRecruitOmyoji,
    onUnlockOmyoCouncil
}) => {
    const [selectedNode, setSelectedNode] = useState(null);
    const [battleMode, setBattleMode] = useState('manual'); // 'manual' | 'auto'
    const [showRuleMenu, setShowRuleMenu] = useState(false);
    const [showHudMenu, setShowHudMenu] = useState(false);
    const [showOmyoDetails, setShowOmyoDetails] = useState(false);
    const [showCastleStats, setShowCastleStats] = useState(false);
    const [showChronicleChart, setShowChronicleChart] = useState(false);
    const [mapZoom, setMapZoom] = useState('fit'); // 'fit' | 'pan' — fit full map by default on mobile!
    const [showMobileGuide, setShowMobileGuide] = useState(false);
    const [mapWidth, setMapWidth] = useState(820);
    const [toast, setToast] = useState(null);
    const [turnChronicle, setTurnChronicle] = useState(null);
    const [chronicleChartMode, setChronicleChartMode] = useState('growth'); // 'growth' | 'exposure'
    const [showRivalLines, setShowRivalLines] = useState(false);
    const [autoCouncilActive, setAutoCouncilActive] = useState(false);
    const [councilStatus, setCouncilStatus] = useState('');
    const mapScrollRef = useRef(null);
    const mapCanvasRef = useRef(null);
    const councilStepRef = useRef(null);
    const councilLossesRef = useRef(0);

    const isJa = language === 'ja';
    const isSuperHard = conquest.difficulty === 'super_hard';
    const isExtraMap = conquest.mapMode === 'trump_extra';
    const activeNodes = useMemo(() => getActiveMapNodes(conquest), [conquest?.mapMode]);
    const getEffectiveTier = (node) => getNodeTier(node, conquest.nodeTiers);
    const mapScale = Math.max(0.46, Math.min(1, mapWidth / 760));
    const isCompactMap = mapWidth < 560;
    const getNodeDiameter = (tier) => Math.round((28 + (Math.max(1, Math.min(7, tier || 1)) * 4)) * mapScale); // T1=32px..T7=56px scaled cleanly!
    const topoCells = useMemo(() => buildTopologicalCells(activeNodes), [activeNodes]);

    // Measure live map canvas width so circles & labels scale cleanly with zero overlap on phones
    useEffect(() => {
        const el = mapCanvasRef.current;
        if (!el) return;
        const update = () => {
            const w = el.clientWidth;
            if (w > 0) setMapWidth(w);
        };
        update();
        if (typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(update);
            ro.observe(el);
            return () => ro.disconnect();
        }
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, [mapZoom, isSelectingStart]);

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
    const generalNodeId = conquest.generalNodeId || ownedNodes[0]?.id || null;
    const captainFatigue = conquest.captainFatigue || 0;
    const edict = conquest.edict || 'balanced';
    const edictInfo = getClanEdictInfo(edict, language);
    const portfolioIndex = omyoState?.portfolioIndex || 1.0;
    const happiness = Math.round(conquest.stability ?? 100);
    const lastCapturedSet = new Set(conquest.lastTurnCapturedIds || []);

    const pendingInvasion = conquest.pendingInvasion || null;
    const lastTurnLog = conquest.lastTurnLog || [];
    const hasOmyoji = Boolean(conquest.hasOmyoji);
    const hasOmyoCouncil = Boolean(conquest.hasOmyoCouncil);
    const playerShare = activeNodes.length > 0 ? (ownedCount / activeNodes.length) : 0;
    const councilRequiredNodes = Math.ceil(activeNodes.length * 0.20); // 20% of active map
    const ownedPct = Math.round(playerShare * 100);
    const councilUnlocked = hasOmyoji && ownedCount >= councilRequiredNodes;
    const canAffordCouncil = (resources.gold || 0) >= 160 && (resources.teaLeaves || 0) >= 2 && (resources.socialCapital || 0) >= 50;
    const councilMaxTurns = isSuperHard ? 3 : 4;
    const councilCooldownTurns = isSuperHard ? 3 : 2;
    const councilFeeGold = isSuperHard ? 65 : 45;
    const councilFeeKoku = isSuperHard ? 55 : 40;
    const councilFeeTea = 1;
    const councilUpkeepGold = isSuperHard ? 28 : 20;
    const councilUpkeepKoku = isSuperHard ? 35 : 25;
    const councilTurnsLeft = conquest.councilTurnsLeft || 0;
    const councilCooldown = conquest.councilCooldown || 0;
    const canAffordCouncilMandate = (resources.gold || 0) >= councilFeeGold && (resources.koku || 0) >= councilFeeKoku && (resources.teaLeaves || 0) >= councilFeeTea;
    const omyojiUnlocked = ownedCount >= 4 || (conquest.gameTime || 0) >= 3;
    const canAffordOmyoji = (resources.gold || 0) >= 70 && (resources.teaLeaves || 0) >= 1;
    const aiBases = conquest.aiBases || {};

    // On mobile portrait pan mode, smoothly center map scroll on Main General (or Yamashiro during setup)
    useEffect(() => {
        const el = mapScrollRef.current;
        if (!el || mapZoom !== 'pan') return;
        const focusId = isSelectingStart ? 'yamashiro' : (generalNodeId || activeNodes[0]?.id || 'yamashiro');
        const focusNode = activeNodes.find(n => n.id === focusId);
        if (!focusNode) return;
        const timer = setTimeout(() => {
            if (!mapScrollRef.current) return;
            const c = mapScrollRef.current;
            const targetX = (4 + focusNode.x * 0.89) / 100;
            const targetY = focusNode.y / 100;
            const maxX = Math.max(0, c.scrollWidth - c.clientWidth);
            const maxY = Math.max(0, c.scrollHeight - c.clientHeight);
            if (maxX > 20) {
                c.scrollLeft = Math.max(0, Math.min(maxX, targetX * c.scrollWidth - c.clientWidth * 0.5));
            }
            if (maxY > 20) {
                c.scrollTop = Math.max(0, Math.min(maxY, targetY * c.scrollHeight - c.clientHeight * 0.5));
            }
        }, 60);
        return () => clearTimeout(timer);
    }, [isSelectingStart, generalNodeId, mapZoom]);

    const handleClickRecruitOmyoji = () => {
        if (!onRecruitOmyoji) return;
        const res = onRecruitOmyoji();
        if (res?.ok) {
            triggerSound('victory');
            showToast(res.message, 'success');
        } else if (res?.message) {
            showToast(res.message, 'error');
        }
    };

    const handleClickUnlockCouncil = () => {
        if (!onUnlockOmyoCouncil) return;
        const res = onUnlockOmyoCouncil();
        if (res?.ok) {
            triggerSound('victory');
            showToast(res.message, 'success');
        } else if (res?.message) {
            showToast(res.message, 'error');
        }
    };

    const handleToggleOmyoCouncil = () => {
        triggerSound('click');
        if (autoCouncilActive) {
            setAutoCouncilActive(false);
            setCouncilStatus('');
            return;
        }
        if (councilCooldown > 0 && councilTurnsLeft <= 0) {
            showToast(isJa
                ? `⏳ 陰陽評議会は再招集まであと${councilCooldown}ターン待機中（手動でターンを進めてください）`
                : `⏳ Omyo Council is resting for ${councilCooldown} more turn(s) — command manually to recharge!`, 'error');
            return;
        }
        if (councilTurnsLeft <= 0) {
            if (!canAffordCouncilMandate) {
                showToast(isJa
                    ? `🏛️ 評議会の招集には小判${councilFeeGold}🪙・兵糧${councilFeeKoku}🍚・茶葉${councilFeeTea}🍵が必要です（最大${councilMaxTurns}ターン／毎ターン維持費${councilUpkeepGold}🪙+${councilUpkeepKoku}🍚）`
                    : `🏛️ Convening Omyo Council costs ${councilFeeGold}🪙 + ${councilFeeKoku}🍚 + ${councilFeeTea}🍵 (${councilMaxTurns}-turn mandate, +${councilUpkeepGold}🪙/${councilUpkeepKoku}🍚 upkeep/turn)!`, 'error');
                return;
            }
            setResources(prev => ({
                ...prev,
                gold: Math.max(0, (prev.gold || 0) - councilFeeGold),
                koku: Math.max(0, (prev.koku || 0) - councilFeeKoku),
                teaLeaves: Math.max(0, (prev.teaLeaves || 0) - councilFeeTea)
            }));
            setConquest(prev => ({ ...prev, councilTurnsLeft: councilMaxTurns, councilCooldown: 0 }));
        }
        councilLossesRef.current = 0;
        const startTurns = councilTurnsLeft > 0 ? councilTurnsLeft : councilMaxTurns;
        setCouncilStatus(isJa
            ? `🏛️ 陰陽評議会・招集！（残${startTurns}/${councilMaxTurns}T · 維持費${councilUpkeepGold}🪙+${councilUpkeepKoku}🍚/T）`
            : `🏛️ Omyo Council convened! (${startTurns}/${councilMaxTurns} turns · upkeep ${councilUpkeepGold}🪙+${councilUpkeepKoku}🍚/turn)`);
        setAutoCouncilActive(true);
    };

    // Compute Garrison Auto-Defend Preview via real stat-based simulation (Guard Captain + Fortress Walls vs Invading Clan)
    const getGarrisonDefenseChance = (inv) => {
        if (!inv) return 0.5;
        const preview = simulateGarrisonDefense({
            invasion: inv,
            conquest,
            omyoState,
            deterministic: true
        });
        return preview.estimatedWinRate;
    };

    // Trigger End Turn (or General Relocation which consumes a turn) and open the Animated Turn Chronicle!
    const triggerTurnEnd = (options = {}) => {
        if (!onEndTurn || pendingInvasion) return;
        triggerSound('cozy');
        const finishedTurn = (conquest.gameTime || 0) + 1;
        const res = onEndTurn(options) || {};
        setSelectedNode(null);
        setTurnChronicle({
            turnNumber: finishedTurn,
            kokuIncome: res.kokuIncome || 0,
            goldIncome: res.goldIncome || 0,
            prestigeIncome: res.prestigeIncome || 0,
            tenureKokuBonus: res.tenureKokuBonus || 0,
            tenureGoldBonus: res.tenureGoldBonus || 0,
            turnEvents: res.turnEvents || [],
            omyoSnapshot: res.omyoSnapshot || omyoState,
            triggeredInvasion: res.triggeredInvasion || null
        });
        notifyBeginnerIntel('first_turn_end');
    };

    // Option 2: Let Guard Captain & Fortress Garrison Auto-Defend!
    // Each successful Guard Captain defense incurs battle attrition (Captain Level -1, or Fatigue +1 at Lv.1)!
    const handleAutoDefend = () => {
        if (!pendingInvasion) return;
        const inv = pendingInvasion;
        const clanName = getFactionLabel(inv.attackerClan, language);
        const pName = getProvinceName(inv.targetNodeId, language);
        const defSim = simulateGarrisonDefense({
            invasion: inv,
            conquest,
            omyoState,
            deterministic: false
        });
        const isWin = defSim.isVictory;

        if (isWin) {
            const bounty = 26 + ((inv.enemyLevel || 2) * 8);
            const prevLv = conquest.captainLevel || 1;
            const nextLv = prevLv > 1 ? prevLv - 1 : 1;
            const nextFatigue = prevLv > 1 ? (conquest.captainFatigue || 0) : Math.min(4, (conquest.captainFatigue || 0) + 1);
            triggerSound('victory');
            setResources(prev => ({
                ...prev,
                gold: (prev.gold || 0) + bounty,
                socialCapital: (prev.socialCapital || 0) + 6
            }));
            const attritionText = prevLv > 1
                ? (isJa ? `連戦の消耗で城代Lv.${prevLv}→Lv.${nextLv}に低下` : `Attrition lowered Captain Lv.${prevLv} → Lv.${nextLv}!`)
                : (isJa ? `城代に疲労が蓄積（防衛-${nextFatigue * 8}%）— 再鍛錬で回復` : `Captain fatigued (-${nextFatigue * 8}% def) — re-train to recover!`);
            const msg = isJa
                ? `🛡️ 城代が${clanName}の「${pName}」侵攻を撃退！（+${bounty}🪙・+6✨・${attritionText}）`
                : `🛡️ Guard Captain repelled ${clanName} at ${pName}! (+${bounty}🪙, +6✨ · ${attritionText})`;
            setConquest(prev => ({
                ...prev,
                captainLevel: nextLv,
                captainFatigue: nextFatigue,
                pendingInvasion: null,
                lastTurnLog: [msg, ...(prev.lastTurnLog || []).slice(0, 4)]
            }));
            showToast(msg, 'success');
        } else {
            triggerSound('defeat');
            const currentOwned = (conquest.nodes || []).filter(n => n.status === 'owned').length;
            if (currentOwned > 1) {
                const nextNodes = (conquest.nodes || []).filter(n => n.id !== inv.targetNodeId);
                nextNodes.push({ id: inv.targetNodeId, status: inv.attackerClan });
                const msg = isJa
                    ? `🚨 防衛失敗…${clanName}に「${pName}」を奪われてしまった！`
                    : `🚨 Defense failed! ${clanName} seized ${pName}!`;
                setConquest(prev => {
                    const nextTenure = { ...(prev.ownedTenure || {}) };
                    delete nextTenure[inv.targetNodeId];
                    let nextGen = prev.generalNodeId;
                    if (nextGen === inv.targetNodeId) {
                        nextGen = nextNodes.find(n => n.status === 'owned')?.id || null;
                    }
                    const nextAiBases = { ...(prev.aiBases || {}) };
                    if (inv.attackerClan?.startsWith('ai_')) {
                        nextAiBases[inv.attackerClan] = inv.targetNodeId;
                    }
                    return {
                        ...prev,
                        nodes: nextNodes,
                        generalNodeId: nextGen,
                        aiBases: nextAiBases,
                        ownedTenure: nextTenure,
                        pendingInvasion: null,
                        lastTurnCapturedIds: [...(prev.lastTurnCapturedIds || []), inv.targetNodeId],
                        lastTurnLog: [msg, ...(prev.lastTurnLog || []).slice(0, 4)],
                        stability: Math.max(15, (prev.stability ?? 100) - 6)
                    };
                });
                showToast(msg, 'error');
            } else {
                setResources(prev => ({ ...prev, gold: Math.max(0, (prev.gold || 0) - 20) }));
                const msg = isJa
                    ? `⚠️ ${clanName}の猛攻で本拠「${pName}」が損害を受けた…（-20🪙・民心-15%）`
                    : `⚠️ ${clanName} raided your capital ${pName}! (-20🪙, -15% Happiness)`;
                setConquest(prev => ({
                    ...prev,
                    pendingInvasion: null,
                    lastTurnLog: [msg, ...(prev.lastTurnLog || []).slice(0, 4)],
                    stability: Math.max(15, (prev.stability ?? 100) - 15)
                }));
                showToast(msg, 'error');
            }
        }
    };

    // Option 3: Negotiate Peace Truce during an invasion (1 Tea Leaf + 25 Gold)
    const handleNegotiateDefenseTruce = () => {
        if (!pendingInvasion) return;
        if ((resources.teaLeaves || 0) < 1 || (resources.gold || 0) < 25) {
            showToast(isJa ? '停戦交渉には茶葉1🍵・小判25🪙が必要です。' : 'Peace Truce requires 1 Tea Leaf and 25 Gold!', 'error');
            return;
        }
        triggerSound('cozy');
        const inv = pendingInvasion;
        const clanName = getFactionLabel(inv.attackerClan, language);
        const pName = getProvinceName(inv.targetNodeId, language);
        const prevDip = conquest.diplomacy?.[inv.attackerClan] || { goodwill: 10, truceTurns: 0 };
        const msg = isJa
            ? `🍵 ${clanName}と停戦協定を締結！「${pName}」から敵軍が撤退した。（3ターン停戦）`
            : `🍵 Signed a 3-Turn Tea Truce with ${clanName}! Their army withdrew from ${pName}.`;

        setResources(prev => ({
            ...prev,
            teaLeaves: prev.teaLeaves - 1,
            gold: prev.gold - 25
        }));
        setConquest(prev => ({
            ...prev,
            pendingInvasion: null,
            diplomacy: {
                ...(prev.diplomacy || {}),
                [inv.attackerClan]: {
                    goodwill: Math.min(100, (prevDip.goodwill || 0) + 20),
                    truceTurns: Math.max(prevDip.truceTurns || 0, 3)
                }
            },
            lastTurnLog: [msg, ...(prev.lastTurnLog || []).slice(0, 4)]
        }));
        showToast(msg, 'success');
    };

    // Dynamic Bite-Sized Next Quest Tracker
    const nextQuest = (() => {
        if (ownedCount < 2) {
            return {
                icon: '🎯',
                text: isJa
                    ? '次の目標：隣接する城を選び、合戦か帰順勧告で領土を広げよう。'
                    : 'Next Quest: Tap a glowing neighbor castle to Battle OR invite them with ✨ Sparkles!'
            };
        }
        const hasCozyGarden = (castle.buildings || []).some(b => b.type === 'SakuraGarden' || b.type === 'TeaGarden');
        if (!hasCozyGarden) {
            return {
                icon: '🌸',
                text: isJa
                    ? '次の目標：城下町で桜並木か茶畑を建設しよう。'
                    : 'Next Quest: Visit Castle Town & plant a Sakura Tree or Tea Garden!'
            };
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
            return {
                icon: '🍵',
                text: isJa
                    ? '次の目標：城下町 → 茶室で絆を61以上に高め、連携攻撃を解放しよう。'
                    : 'Next Quest: Share tea in Castle → Tea House to hit 61+ Friendship & unlock Team Combos!'
            };
        }
        if (ownedCount < 14) {
            return {
                icon: '👑',
                text: isJa
                    ? `次の目標：天下の過半（${ownedCount}/14領国）を制圧せよ。`
                    : `Next Quest: Unite half of Japan (${ownedCount}/14 castles) — by battle or peaceful invites!`
            };
        }
        if (isExtraMap) {
            return {
                icon: '🛸',
                text: isJa
                    ? `隠し外伝：ドロイド要塞を突破し、最奥の「トランプ要塞」を制圧せよ！（${ownedCount}/${activeNodes.length}）`
                    : `Secret Boss Map: Breach the Droid Forts & defeat Donald Trump at Trump Citadel! (${ownedCount}/${activeNodes.length})`
            };
        }
        return {
            icon: '🏆',
            text: isJa
                ? `最終目標：全${activeNodes.length}領国を統一（${ownedCount}/${activeNodes.length}）し、征夷大将軍となれ！`
                : `Final Quest: Unite all ${activeNodes.length} castles (${ownedCount}/${activeNodes.length}) to become Shogun!`
        };
    })();

    // 1-NODE BASE RULE: Player can ONLY invade or move Base to a node 1 hop from current Base (generalNodeId)!
    const isAdjacentToBase = (targetNode) => {
        if (!generalNodeId || !targetNode) return false;
        return areNodesAdjacent(generalNodeId, targetNode.id);
    };

    const isAdjacentToOwnedTerritory = (targetNode) => {
        return isAdjacentToBase(targetNode);
    };

    const getDistanceFromNearestOwned = (targetNode) => {
        if (!generalNodeId) return 0;
        const baseMapNode = activeNodes.find(n => n.id === generalNodeId);
        if (!baseMapNode || !targetNode) return 0;
        return Math.hypot(targetNode.x - baseMapNode.x, targetNode.y - baseMapNode.y);
    };

    const getDisplayX = (x) => 4 + (x * 0.89);

    const getInvasionCosts = (targetNode) => {
        const distance = getDistanceFromNearestOwned(targetNode);
        const tier = getEffectiveTier(targetNode);
        const discount = edict === 'standing_army' ? 0.88 : 1.0;
        const superHardMult = isSuperHard ? 1.25 : 1.0;
        const lateGameMult = (!isExtraMap && playerShare >= 0.65) ? 1.15 : 1.0;
        const totalMult = discount * superHardMult * lateGameMult;
        return {
            koku: Math.floor((64 + (distance * 1.0) + (tier * 5)) * totalMult),
            gold: Math.floor((24 + (distance * 0.4) + (tier * 3)) * totalMult)
        };
    };

    const getPeacefulInviteCosts = (targetNode) => {
        const tier = getEffectiveTier(targetNode);
        const status = targetNode.status || 'hostile';
        const clanDip = status.startsWith('ai_') ? (conquest.diplomacy?.[status] || { goodwill: 0 }) : null;
        const goodwillDiscount = clanDip ? Math.max(0.55, 1 - (clanDip.goodwill || 0) * 0.004) : 1.0;
        const edictDiscount = edict === 'way_of_tea' ? 0.85 : 1.0;
        const superHardMult = isSuperHard ? 1.30 : 1.0;
        const dominanceMult = playerShare >= 0.70 ? 1.40 : (playerShare >= 0.50 ? 1.20 : 1.0);
        const totalDisc = goodwillDiscount * edictDiscount * superHardMult * dominanceMult;

        return {
            prestige: Math.max(28, Math.floor((44 + (tier * 17)) * totalDisc)),
            gold: Math.max(16, Math.floor((18 + (tier * 7)) * totalDisc)),
            tea: tier >= 4 ? 1 : 0
        };
    };

    // Precompute deterministic stat-based battle simulation previews for reachable/selected nodes
    // so UI win estimates & Omyo Council target selection reflect ACTUAL squad vs province stats (never fake luck!)
    const simPreviewCache = useMemo(() => {
        if (!placedUnits || placedUnits.length === 0 || isSelectingStart) return {};
        const cache = {};
        const nodesToEval = activeNodes.filter(n => {
            const st = getNodeStatus(n.id);
            if (st === 'owned') return false;
            return (generalNodeId && areNodesAdjacent(generalNodeId, n.id)) || (selectedNode && selectedNode.id === n.id);
        });
        nodesToEval.forEach(n => {
            const live = { ...n, status: getNodeStatus(n.id) };
            cache[n.id] = simulateProvinceInvasion({
                node: live,
                placedUnits,
                leaderMBTI: userMBTI,
                castle,
                relations,
                heroStats,
                conquest,
                omyoState,
                deterministic: true,
                includeOmyoVision: hasOmyoji
            });
        });
        return cache;
    }, [placedUnits, isSelectingStart, generalNodeId, selectedNode, conquest, userMBTI, castle, relations, heroStats, omyoState, hasOmyoji]);

    const getAutoResolveChance = (targetNode, includeOmyo = true) => {
        if (!placedUnits || placedUnits.length === 0 || !targetNode) return 0;
        if (simPreviewCache[targetNode.id]) {
            return simPreviewCache[targetNode.id].estimatedWinRate;
        }
        const live = { ...targetNode, status: targetNode.status || getNodeStatus(targetNode.id) };
        const sim = simulateProvinceInvasion({
            node: live,
            placedUnits,
            leaderMBTI: userMBTI,
            castle,
            relations,
            heroStats,
            conquest,
            omyoState,
            deterministic: true,
            includeOmyoVision: includeOmyo
        });
        return sim.estimatedWinRate;
    };

    const getCaptainTrainCost = () => {
        const currentLevel = conquest.captainLevel || 1;
        return 60 + ((currentLevel - 1) * 45);
    };

    const handleNodeClick = (node) => {
        const status = getNodeStatus(node.id);
        setShowOmyoDetails(false);
        setSelectedNode({ ...node, status });
        if (!isSelectingStart) {
            if (status === 'owned') {
                notifyBeginnerIntel('select_owned_castle');
            } else if (status === 'rogue') {
                notifyBeginnerIntel('sanzoku_bandits');
            } else if (status.startsWith('ai_')) {
                notifyBeginnerIntel('select_enemy_castle');
                notifyBeginnerIntel('rival_diplomacy');
            } else {
                notifyBeginnerIntel('select_enemy_castle');
            }
        }
    };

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

        const startTiers = conquest.nodeTiers && Object.keys(conquest.nodeTiers).length >= MAP_NODES.length
            ? conquest.nodeTiers
            : generateRandomizedNodeTiers();
        const startTier = getNodeTier(selectedNode, startTiers);
        const bonusGold = Math.max(0, startTier - 1) * 12;
        const bonusKoku = Math.max(0, startTier - 1) * 18;
        setResources({
            gold: 75 + bonusGold,
            koku: 130 + bonusKoku,
            teaLeaves: 2,
            socialCapital: 25
        });

        setConquest({
            ...conquest,
            nodes: initializedNodes,
            generalNodeId: playerStartId,
            aiBases: {
                ai_takeda: takedaStart,
                ai_uesugi: uesugiStart,
                ai_hojo: hojoStart
            },
            nodeTiers: startTiers,
            ownedTenure: { [playerStartId]: 1 },
            rogueLevels: {},
            captainLevel: startTier >= 5 ? 2 : 1,
            captainFatigue: 0,
            stability: 100,
            taxRate: 1.0,
            gameTime: 0,
            coalitionActive: false,
            hasOmyoji: false,
            omyojiAnnounced: false,
            hasOmyoCouncil: false,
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

    const handleDevelopProvince = (nodeId, type) => {
        const currentDev = conquest.provinceDev?.[nodeId] || { farms: 0, markets: 0, forts: 0 };
        const currentLv = currentDev[type] || 0;
        const devNamesJa = { farms: '新田開発', markets: '楽市整備', forts: '城砦強化' };
        if (currentLv >= 3) {
            showToast(isJa ? `${devNamesJa[type]}はすでに最大レベル（Lv.3）です！` : `${type} already at Max Level (3)!`, 'info');
            return;
        }
        const baseCost = type === 'forts' ? 45 : 35;
        const cost = baseCost * (currentLv + 1);
        if (resources.gold < cost) {
            showToast(isJa ? `${devNamesJa[type]}には小判${cost}🪙が必要です。` : `Need ${cost} Gold to develop ${type}!`, 'error');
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
        const labels = isJa
            ? { farms: '新田（毎ターン+10🍚）', markets: '楽市（毎ターン+10🪙）', forts: '城砦（防衛↑＆+2✨）' }
            : { farms: 'Farms (+10🍚 Rice/turn)', markets: 'Markets (+10🪙 Gold/turn)', forts: 'Fortress (+Defense & +2✨/turn)' };
        triggerSound('cozy');
        showToast(isJa ? `${labels[type]}を Lv.${currentLv + 1} へ強化！` : `Upgraded ${labels[type]} to Lv.${currentLv + 1}!`, 'success');
        if (type === 'forts') notifyBeginnerIntel('fortress_upgrade');
    };

    const teaEnvoyGoldCost = (isSuperHard || playerShare >= 0.65) ? 35 : 20;
    const teaEnvoyTruceTurns = (isSuperHard || playerShare >= 0.65) ? 2 : 3;

    const handleSendTeaEnvoy = (clanId) => {
        if ((resources.teaLeaves || 0) < 1 || (resources.gold || 0) < teaEnvoyGoldCost) {
            showToast(isJa ? `茶の使者を送るには茶葉1🍵・小判${teaEnvoyGoldCost}🪙が必要です。` : `Tea Envoy requires 1 Tea Leaf and ${teaEnvoyGoldCost} Gold!`, 'error');
            return;
        }
        const prevDip = conquest.diplomacy?.[clanId] || { goodwill: 10, truceTurns: 0 };
        const newGoodwill = Math.min(100, (prevDip.goodwill || 0) + 25);
        const newTruce = Math.max(prevDip.truceTurns || 0, teaEnvoyTruceTurns);

        setResources(prev => ({
            ...prev,
            teaLeaves: prev.teaLeaves - 1,
            gold: prev.gold - teaEnvoyGoldCost,
            socialCapital: (prev.socialCapital || 0) + 10
        }));
        setConquest(prev => ({
            ...prev,
            diplomacy: {
                ...(prev.diplomacy || {}),
                [clanId]: { goodwill: newGoodwill, truceTurns: newTruce }
            }
        }));
        const clanName = getFactionLabel(clanId, language);
        triggerSound('cozy');
        showToast(isJa
            ? `🍵 ${clanName}が茶の使者を歓迎！友好度 ${newGoodwill}/100・${teaEnvoyTruceTurns}ターン停戦・威信+10✨`
            : `🍵 Tea Envoy welcomed by ${clanName}! Goodwill ${newGoodwill}/100, ${teaEnvoyTruceTurns}-Turn Truce signed & +10 ✨ Sparkles!`, 'success');
    };

    const handlePeacefulInvite = (node, options = {}) => {
        const { endTurnAfter = false, extraResourceDelta = null, councilTurnsLeft: nextCT, councilCooldown: nextCC } = options;
        if (isExtraMap) {
            showToast(isJa ? '黒船・ドロイド軍団には帰順勧告が通じない！実力で突破せよ！' : 'Black Ship & Droid forces refuse Peaceful Invites! Defeat them in battle!', 'error');
            return { ok: false };
        }
        if (!isAdjacentToBase(node)) {
            const gName = getProvinceName(generalNodeId, language);
            showToast(isJa
                ? `本陣（${gName}）から隣接する1領国のみ帰順勧告できます。`
                : `Can only invite a castle 1 node from your Base (${gName})!`, 'error');
            return { ok: false };
        }
        const costs = getPeacefulInviteCosts(node);
        if ((resources.socialCapital || 0) < costs.prestige || (resources.gold || 0) < costs.gold || (resources.teaLeaves || 0) < costs.tea) {
            showToast(isJa
                ? `帰順勧告には威信${costs.prestige}✨・小判${costs.gold}🪙${costs.tea ? `・茶葉${costs.tea}🍵` : ''}が必要です。`
                : `Peaceful Invitation needs ${costs.prestige} Prestige, ${costs.gold} Gold${costs.tea ? `, and ${costs.tea} Tea` : ''}.`, 'error');
            return { ok: false };
        }

        const newNodes = conquest.nodes.filter(n => n.id !== node.id);
        newNodes.push({ id: node.id, status: 'owned' });
        const newOwnedCount = newNodes.filter(n => n.status === 'owned').length;
        const nodeTier = getEffectiveTier(node);
        const nextAiBases = { ...(conquest.aiBases || {}) };
        Object.keys(nextAiBases).forEach(cid => {
            if (nextAiBases[cid] === node.id) {
                const rem = newNodes.find(n => n.status === cid);
                nextAiBases[cid] = rem ? rem.id : null;
            }
        });
        const nextOwnedTenure = { ...(conquest.ownedTenure || {}), [node.id]: 1 };
        const nextStability = Math.min(100, (conquest.stability ?? 100) + 3);

        if (setHeroStats && placedUnits.length > 0) {
            const expRes = grantHeroExp(heroStats, placedUnits.map(u => u.mbti), 22 + (nodeTier * 8));
            setHeroStats(expRes.heroStats);
        }

        if (onRecruitRegionalHero) onRecruitRegionalHero(node);
        setSelectedNode(null);

        if (endTurnAfter && onEndTurn) {
            // Atomic capture + turn advance (used by Omyo Council so each action consumes 1 turn!)
            onEndTurn({
                overrideNodes: newNodes,
                generalMoveTo: node.id,
                overrideAiBases: nextAiBases,
                overrideOwnedTenure: nextOwnedTenure,
                overrideStability: nextStability,
                councilTurnsLeft: nextCT,
                councilCooldown: nextCC,
                resourceDelta: {
                    socialCapital: -costs.prestige + (extraResourceDelta?.socialCapital || 0),
                    gold: -costs.gold + (extraResourceDelta?.gold || 0),
                    koku: extraResourceDelta?.koku || 0,
                    teaLeaves: -costs.tea + (extraResourceDelta?.teaLeaves || 0)
                }
            });
            triggerSound('cozy');
            return { ok: true, wonCampaign: newOwnedCount >= activeNodes.length };
        }

        const coalitionThreshold = isSuperHard ? 10 : 13;
        setResources(prev => ({
            ...prev,
            socialCapital: (prev.socialCapital || 0) - costs.prestige,
            gold: (prev.gold || 0) - costs.gold,
            teaLeaves: (prev.teaLeaves || 0) - costs.tea
        }));
        setConquest(prev => ({
            ...prev,
            nodes: newNodes,
            generalNodeId: node.id,
            aiBases: nextAiBases,
            ownedTenure: nextOwnedTenure,
            lastTurnCapturedIds: (prev.lastTurnCapturedIds || []).filter(id => id !== node.id),
            stability: nextStability,
            coalitionActive: newOwnedCount >= coalitionThreshold || prev.coalitionActive
        }));

        if (newOwnedCount >= activeNodes.length) {
            setPhase('shogun_victory');
            return { ok: true, wonCampaign: true };
        }
        triggerSound('cozy');
        const pName = getProvinceName(node, language);
        showToast(isJa
            ? `🕊️ ${pName}が戦わずして帰順した！（民心+3%）`
            : `🕊️ ${pName} cheered and peacefully joined your banner! "We love your cozy realm!" (+3% 😊 Happiness)`, 'success');
        return { ok: true, wonCampaign: false };
    };

    const handleInvasion = (targetNode, options = {}) => {
        const { endTurnAfter = false, silentToast = false, extraResourceDelta = null, councilTurnsLeft: nextCT, councilCooldown: nextCC } = options;
        if (!isAdjacentToBase(targetNode)) {
            const gName = getProvinceName(generalNodeId, language);
            showToast(isJa
                ? `本陣（${gName}）から隣接する1領国のみ出陣できます！`
                : `Can only invade 1 node from your current Base (${gName})!`, 'error');
            return { ok: false };
        }
        if (!placedUnits || placedUnits.length < 5) {
            showToast(isJa ? '先に「部隊編成」で5名編成してから出陣してください。' : 'Recruit a full 5-hero squad in War Council before invading!', 'error');
            return { ok: false };
        }
        const costs = getInvasionCosts(targetNode);
        if (resources.koku < costs.koku || resources.gold < costs.gold) {
            showToast(isJa
                ? `兵糧または小判が不足しています。（必要：兵糧${costs.koku}🍚・小判${costs.gold}🪙）`
                : `Not enough resources! Need ${costs.koku} Koku and ${costs.gold} Gold.`, 'error');
            return { ok: false };
        }

        // REAL STAT-BASED BATTLE SIMULATION (no random coin-flip luck — simulates actual squad vs province garrison!)
        const liveTarget = { ...targetNode, status: targetNode.status || getNodeStatus(targetNode.id) };
        const sim = simulateProvinceInvasion({
            node: liveTarget,
            placedUnits,
            leaderMBTI: userMBTI,
            castle,
            relations,
            heroStats,
            conquest,
            omyoState,
            deterministic: false,
            includeOmyoVision: true
        });
        const isVictory = sim.isVictory;
        const pName = getProvinceName(targetNode, language);

        if (isVictory) {
            const newNodes = conquest.nodes.filter(n => n.id !== targetNode.id);
            newNodes.push({ id: targetNode.id, status: 'owned' });
            const nodeTier = getEffectiveTier(targetNode);
            const goldReward = 24 + (nodeTier * 4);
            const kokuReward = 8 + (nodeTier * 2);
            const newOwnedCount = newNodes.filter(n => n.status === 'owned').length;
            const nextRogue = { ...(conquest.rogueLevels || {}) };
            delete nextRogue[targetNode.id];
            const nextAiBases = { ...(conquest.aiBases || {}) };
            Object.keys(nextAiBases).forEach(cid => {
                if (nextAiBases[cid] === targetNode.id) {
                    const rem = newNodes.find(n => n.status === cid);
                    nextAiBases[cid] = rem ? rem.id : null;
                }
            });
            const nextOwnedTenure = { ...(conquest.ownedTenure || {}), [targetNode.id]: 1 };

            let levelMsg = '';
            if (setHeroStats) {
                const expGain = 32 + (nodeTier * 14);
                const expRes = grantHeroExp(heroStats, placedUnits.map(u => u.mbti), expGain);
                setHeroStats(expRes.heroStats);
                if (expRes.levelUps.length > 0) {
                    const names = expRes.levelUps.map(l => `${getHeroName(l.mbti, language)} Lv.${l.newLevel}`).join('・');
                    levelMsg = isJa ? ` レベルアップ：${names}！` : ` Level Up: ${expRes.levelUps.map(l => `${l.name} Lv.${l.newLevel}`).join(', ')}!`;
                }
            }
            if (onRecruitRegionalHero) onRecruitRegionalHero(liveTarget);
            setSelectedNode(null);

            const wonExtraBoss = isExtraMap && (targetNode.id === 'trump_citadel' || newOwnedCount >= activeNodes.length);
            const wonNow = wonExtraBoss || (!isExtraMap && newOwnedCount >= activeNodes.length);
            const coalitionThreshold = isSuperHard ? 10 : 13;

            if (endTurnAfter && onEndTurn) {
                onEndTurn({
                    overrideNodes: newNodes,
                    generalMoveTo: targetNode.id,
                    overrideAiBases: nextAiBases,
                    overrideRogueLevels: nextRogue,
                    overrideOwnedTenure: nextOwnedTenure,
                    councilTurnsLeft: nextCT,
                    councilCooldown: nextCC,
                    resourceDelta: {
                        gold: -costs.gold + goldReward + (extraResourceDelta?.gold || 0),
                        koku: -costs.koku + kokuReward + (extraResourceDelta?.koku || 0),
                        teaLeaves: 1 + (extraResourceDelta?.teaLeaves || 0),
                        socialCapital: 6 + (extraResourceDelta?.socialCapital || 0)
                    }
                });
                triggerSound('victory');
                return { ok: true, isVictory: true, sim, wonCampaign: wonNow };
            }

            setResources(prev => ({
                ...prev,
                gold: prev.gold - costs.gold + goldReward,
                koku: prev.koku - costs.koku + kokuReward,
                teaLeaves: (prev.teaLeaves || 0) + 1,
                socialCapital: (prev.socialCapital || 0) + 6
            }));
            setConquest(prev => ({
                ...prev,
                nodes: newNodes,
                generalNodeId: targetNode.id,
                aiBases: nextAiBases,
                ownedTenure: nextOwnedTenure,
                rogueLevels: nextRogue,
                coalitionActive: (!isExtraMap && newOwnedCount >= coalitionThreshold) || prev.coalitionActive
            }));

            if (wonNow) {
                setPhase('shogun_victory');
                return { ok: true, isVictory: true, sim, wonCampaign: true };
            }
            triggerSound('victory');
            if (!silentToast) {
                showToast(isJa
                    ? `⚔️ 模擬合戦・大勝利（${sim.rounds}巡・生存${sim.playerSurvivors}/5）！${pName}を制圧＆大将進駐！ +${goldReward}🪙・+${kokuReward}🍚・+1🍵${levelMsg}`
                    : `⚔️ Simulated Victory (${sim.rounds} rounds · ${sim.playerSurvivors}/5 survived)! Captured ${pName}! +${goldReward}🪙, +${kokuReward}🍚, +1🍵.${levelMsg}`, 'success');
            }
            return { ok: true, isVictory: true, sim, wonCampaign: false };
        } else {
            const goldLoss = Math.min(Math.max(0, resources.gold - costs.gold), 10);
            if (setHeroStats) {
                const expRes = grantHeroExp(heroStats, placedUnits.map(u => u.mbti), 16);
                setHeroStats(expRes.heroStats);
            }
            if (endTurnAfter && onEndTurn) {
                onEndTurn({
                    councilTurnsLeft: nextCT,
                    councilCooldown: nextCC,
                    resourceDelta: {
                        gold: -(costs.gold + goldLoss) + (extraResourceDelta?.gold || 0),
                        koku: -costs.koku + (extraResourceDelta?.koku || 0)
                    }
                });
                triggerSound('defeat');
                return { ok: true, isVictory: false, sim, wonCampaign: false };
            }
            setResources(prev => ({ ...prev, gold: Math.max(0, prev.gold - costs.gold - goldLoss), koku: Math.max(0, prev.koku - costs.koku) }));
            triggerSound('defeat');
            if (!silentToast) {
                showToast(isJa
                    ? `⚔️ 模擬合戦で敗北（${sim.rounds}巡・敵残存${sim.enemySurvivors}/5・自軍戦力${sim.playerPower} vs 敵${sim.enemyPower}）…部隊の強化・城下町バフ・陰陽相性の見直しや手動指揮を検討しよう。`
                    : `⚔️ Simulated Defeat at ${pName} (${sim.rounds} rounds · ${sim.enemySurvivors}/5 enemies left · Power ${sim.playerPower} vs ${sim.enemyPower}). Upgrade squad/Town buffs, match Omyo, or battle manually!`, 'error');
            }
            return { ok: true, isVictory: false, sim, wonCampaign: false };
        }
    };

    const handleManualInvasion = (node, autoDelegate = false) => {
        if (!isAdjacentToBase(node)) {
            const gName = getProvinceName(generalNodeId, language);
            showToast(isJa
                ? `本陣（${gName}）から隣接する1領国のみ出陣できます！`
                : `Can only invade 1 node from your current Base (${gName})!`, 'error');
            return;
        }
        if (!placedUnits || placedUnits.length < 5) {
            showToast(isJa ? '先に「部隊編成」で5名編成してから出陣してください。' : 'Recruit a full 5-hero squad in War Council before invading!', 'error');
            return;
        }
        const costs = getInvasionCosts(node);
        if (resources.koku < costs.koku || resources.gold < costs.gold) {
            showToast(isJa
                ? `兵糧または小判が不足しています。（必要：兵糧${costs.koku}🍚・小判${costs.gold}🪙）`
                : `Not enough resources! Need ${costs.koku} Koku and ${costs.gold} Gold.`, 'error');
            return;
        }
        if (startInvasionBattle) {
            startInvasionBattle(node, costs, autoDelegate);
        }
    };

    const handleTrainCaptain = () => {
        const currentLevel = conquest.captainLevel || 1;
        if (currentLevel >= 10) {
            showToast(isJa ? '城代はすでに最大レベル（Lv.10）です。' : 'Captain is already at Maximum Level (10)!', 'info');
            return;
        }
        const cost = getCaptainTrainCost();
        if (resources.gold < cost) {
            showToast(isJa ? `城代の鍛錬には小判${cost}🪙が必要です。` : `Not enough Gold! Need ${cost} Gold to train Captain.`, 'error');
            return;
        }
        setResources(prev => ({ ...prev, gold: prev.gold - cost }));
        setConquest(prev => ({ ...prev, captainLevel: (prev.captainLevel || 1) + 1, captainFatigue: 0 }));
        showToast(isJa
            ? `城代が Lv.${currentLevel + 1} へ成長＆疲労全回復！全軍戦力+5%＆防衛力強化！`
            : `Captain trained to Lv.${currentLevel + 1} & fatigue cleared! +5% army power & stronger rogue/invasion defense.`, 'success');
        notifyBeginnerIntel('fortress_upgrade');
    };

    // OMYO COUNCIL AUTO-PROGRESS ENGINE (Turn-limited mandate + upkeep + halts on major Coalition counter-offensives!)
    councilStepRef.current = () => {
        if (!hasOmyoCouncil || isSelectingStart) {
            setAutoCouncilActive(false);
            return;
        }
        if (ownedCount >= activeNodes.length) {
            setAutoCouncilActive(false);
            return;
        }
        if (turnChronicle) {
            setTurnChronicle(null);
            return;
        }
        if (pendingInvasion) {
            if (pendingInvasion.isCoalitionCounter) {
                setAutoCouncilActive(false);
                setCouncilStatus('');
                showToast(isJa
                    ? '🔥 連合軍の大反撃が発生！ここは殿ご自身で防衛指揮を執ってください！'
                    : '🔥 Major Coalition Counter-Offensive! Omyo Council paused — take direct command of this defense!', 'error');
                return;
            }
            const gChance = getGarrisonDefenseChance(pendingInvasion);
            const canTruce = !isExtraMap && (resources.teaLeaves || 0) >= 1 && (resources.gold || 0) >= 25;
            if (gChance < 0.48 && canTruce) {
                setCouncilStatus(isJa ? '🍵 陰陽評議会：敵侵攻を停戦交渉で撃退中…' : '🍵 Omyo Council: Negotiating truce against invasion…');
                handleNegotiateDefenseTruce();
            } else {
                setCouncilStatus(isJa ? '🛡️ 陰陽評議会：城代防衛を指揮中…' : '🛡️ Omyo Council: Directing Guard Captain defense…');
                handleAutoDefend();
            }
            return;
        }

        // Mandate turn limit check
        if (councilTurnsLeft <= 0) {
            setAutoCouncilActive(false);
            setCouncilStatus('');
            setConquest(prev => ({ ...prev, councilCooldown: Math.max(prev.councilCooldown || 0, councilCooldownTurns) }));
            showToast(isJa
                ? `🏛️ 陰陽評議会の任期（${councilMaxTurns}ターン）が満了！再招集まで${councilCooldownTurns}ターンは手動で指揮してください。`
                : `🏛️ Omyo Council's ${councilMaxTurns}-turn mandate ended! Command manually for ${councilCooldownTurns} turns before reconvening.`, 'info');
            return;
        }

        // Per-turn upkeep check
        if ((resources.gold || 0) < councilUpkeepGold || (resources.koku || 0) < councilUpkeepKoku) {
            setAutoCouncilActive(false);
            setCouncilStatus('');
            showToast(isJa
                ? `⚠️ 評議会の維持費（毎ターン ${councilUpkeepGold}🪙＋${councilUpkeepKoku}🍚）が不足したため解散しました！`
                : `⚠️ Omyo Council halted — insufficient upkeep (${councilUpkeepGold}🪙 + ${councilUpkeepKoku}🍚 per turn)!`, 'error');
            return;
        }

        // Auto-halt if the enemy forces are overwhelming the player's current stats (2 consecutive simulated losses or pushed back to <=2 castles)
        if (councilLossesRef.current >= 2 || ownedCount <= 2) {
            setAutoCouncilActive(false);
            setCouncilStatus('');
            showToast(isJa
                ? '⚠️ 陰陽評議会を停止：敵勢力が強大で自動制圧が頓挫しました。武将の育成・城下町バフ・陰陽編成を見直して再挑戦してください！'
                : '⚠️ Omyo Council halted: Enemy forces overwhelmed your squad! Upgrade heroes, Tea Town buffs, or optimize Omyo fit before resuming!', 'error');
            return;
        }

        const nextCouncilTurns = Math.max(0, councilTurnsLeft - 1);
        const nextCouncilCooldown = nextCouncilTurns === 0 ? councilCooldownTurns : 0;
        const upkeepDelta = { gold: -councilUpkeepGold, koku: -councilUpkeepKoku };
        const finishIfMandateDone = () => {
            if (nextCouncilTurns === 0) {
                setAutoCouncilActive(false);
                setCouncilStatus('');
                showToast(isJa
                    ? `🏛️ 陰陽評議会の任期（${councilMaxTurns}ターン）が終了！${councilCooldownTurns}ターン後に再招集可能です。`
                    : `🏛️ Omyo Council completed its ${councilMaxTurns}-turn mandate! Re-convene after ${councilCooldownTurns} manual turns.`, 'info');
            }
        };

        // 1. Keep Guard Captain healthy so Sanzoku uprisings don't break out (maintenance doesn't skip the turn's march)
        const capLv = conquest.captainLevel || 1;
        const trainCost = getCaptainTrainCost();
        if (((capLv < 4 && ownedCount >= 3) || captainFatigue > 0) && capLv < 10 && (resources.gold || 0) >= trainCost + councilUpkeepGold + 45) {
            setCouncilStatus(isJa ? `🛡️ 陰陽評議会：城代をLv.${capLv + 1}へ鍛錬！` : `🛡️ Omyo Council: Training Guard Captain to Lv.${capLv + 1}!`);
            handleTrainCaptain();
            return;
        }

        // 2. Inspect all 1-hop enemy/neutral/rogue targets from current Base (generalNodeId) using REAL stat-based simulation previews
        const adjacentFoes = activeNodes
            .map(n => ({ ...n, status: getNodeStatus(n.id) }))
            .filter(n => n.status !== 'owned' && areNodesAdjacent(generalNodeId, n.id))
            .map(n => {
                const prev = simPreviewCache[n.id] || simulateProvinceInvasion({
                    node: n,
                    placedUnits,
                    leaderMBTI: userMBTI,
                    castle,
                    relations,
                    heroStats,
                    conquest,
                    omyoState,
                    deterministic: true,
                    includeOmyoVision: true
                });
                return {
                    node: n,
                    simPreview: prev,
                    chance: prev.estimatedWinRate,
                    invCost: getInvasionCosts(n),
                    peaceCost: getPeacefulInviteCosts(n)
                };
            })
            .sort((a, b) => b.chance - a.chance);

        const turnTag = isJa ? `第${(conquest.gameTime || 0) + 1}T·残${nextCouncilTurns}T` : `T${(conquest.gameTime || 0) + 1}·${nextCouncilTurns} left`;

        // 2a. Try Peaceful Invite on an adjacent neutral (hostile) target only when prestige & gold have healthy surplus — consumes 1 turn + upkeep!
        const peacePick = !isExtraMap && adjacentFoes.find(item =>
            item.node.status === 'hostile' &&
            (resources.socialCapital || 0) >= item.peaceCost.prestige + 20 &&
            (resources.gold || 0) >= item.peaceCost.gold + councilUpkeepGold + 30 &&
            (resources.teaLeaves || 0) >= item.peaceCost.tea
        );
        if (peacePick) {
            const pName = getShortProvinceName(peacePick.node, language);
            setCouncilStatus(isJa ? `🕊️ [${turnTag}] 陰陽評議会：「${pName}」へ帰順勧告 → 次ターンへ` : `🕊️ [${turnTag}] Omyo Council: Peacefully invited ${pName} → End Turn`);
            councilLossesRef.current = 0;
            handlePeacefulInvite(peacePick.node, { endTurnAfter: true, extraResourceDelta: upkeepDelta, councilTurnsLeft: nextCouncilTurns, councilCooldown: nextCouncilCooldown });
            finishIfMandateDone();
            return;
        }

        // 2b. Simulate a REAL stat-based battle on the best 1-hop target from current Base — ALWAYS consumes 1 turn + upkeep!
        if (placedUnits.length >= 5 && adjacentFoes.length > 0) {
            const best = adjacentFoes[0];
            const canAffordMarch = (resources.koku || 0) >= best.invCost.koku + councilUpkeepKoku && (resources.gold || 0) >= best.invCost.gold + councilUpkeepGold;
            if (canAffordMarch) {
                const pName = getShortProvinceName(best.node, language);
                const res = handleInvasion(best.node, { endTurnAfter: true, silentToast: true, extraResourceDelta: upkeepDelta, councilTurnsLeft: nextCouncilTurns, councilCooldown: nextCouncilCooldown });
                if (res?.ok) {
                    if (res.isVictory) {
                        councilLossesRef.current = 0;
                        setCouncilStatus(isJa
                            ? `⚔️ [${turnTag}] 即決合戦・勝利（${res.sim.rounds}巡・生存${res.sim.playerSurvivors}/5）→「${pName}」制圧！`
                            : `⚔️ [${turnTag}] Sim Battle WON (${res.sim.rounds}r · ${res.sim.playerSurvivors}/5 alive) → Captured ${pName}!`);
                    } else {
                        councilLossesRef.current += 1;
                        setCouncilStatus(isJa
                            ? `💥 [${turnTag}] 即決合戦・敗北（${res.sim.rounds}巡・敵残存${res.sim.enemySurvivors}/5）→「${pName}」で撤退 (${councilLossesRef.current}/2)`
                            : `💥 [${turnTag}] Sim Battle LOST (${res.sim.rounds}r · ${res.sim.enemySurvivors}/5 foes left) at ${pName} (${councilLossesRef.current}/2)`);
                    }
                    finishIfMandateDone();
                    return;
                }
            }
        }

        // 3. If Base has NO 1-hop enemy neighbors, march Base 1 node toward the nearest frontier (consumes 1 turn + upkeep)!
        if (adjacentFoes.length === 0 && generalNodeId && onEndTurn) {
            const nextStep = getShortestPathNextStep(
                generalNodeId,
                (nid) => getNodeStatus(nid) !== 'owned',
                (nid) => getNodeStatus(nid) === 'owned'
            );
            if (nextStep && getNodeStatus(nextStep) === 'owned') {
                const pName = getShortProvinceName(nextStep, language);
                setCouncilStatus(isJa ? `🐎 [${turnTag}] 陰陽評議会：前線へ向けて本陣を「${pName}」へ1マス前進！` : `🐎 [${turnTag}] Omyo Council: Stepping Base 1 node to ${pName}!`);
                triggerSound('cozy');
                setSelectedNode(null);
                onEndTurn({ generalMoveTo: nextStep, resourceDelta: upkeepDelta, councilTurnsLeft: nextCouncilTurns, councilCooldown: nextCouncilCooldown });
                finishIfMandateDone();
                return;
            }
        }

        // 4. Otherwise advance 1 turn to gather Rice/Gold & refresh Omyo season!
        if (onEndTurn) {
            triggerSound('cozy');
            setSelectedNode(null);
            const res = onEndTurn({ resourceDelta: upkeepDelta, councilTurnsLeft: nextCouncilTurns, councilCooldown: nextCouncilCooldown }) || {};
            setCouncilStatus(isJa
                ? `🏛️ [${turnTag}] 陰陽評議会：兵糧補給・次ターンへ（+${res.kokuIncome || 0}🍚 +${res.goldIncome || 0}🪙 · 維持費-${councilUpkeepGold}🪙-${councilUpkeepKoku}🍚）`
                : `🏛️ [${turnTag}] Omyo Council: Resupplying → Next Turn (+${res.kokuIncome || 0}🍚 +${res.goldIncome || 0}🪙 · upkeep -${councilUpkeepGold}🪙/-${councilUpkeepKoku}🍚)`);
            finishIfMandateDone();
        }
    };

    useEffect(() => {
        if (!autoCouncilActive) return;
        const id = setInterval(() => {
            if (councilStepRef.current) councilStepRef.current();
        }, 1150);
        return () => clearInterval(id);
    }, [autoCouncilActive]);

    return (
        <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden relative">
            {/* ANIMATED TURN-END CHRONICLE & ENEMY CLAN ACTION DIALOG MODAL */}
            <AnimatePresence>
                {!isSelectingStart && turnChronicle && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 24, opacity: 0 }}
                            animate={{ scale: 1, y: 0, opacity: 1 }}
                            exit={{ scale: 0.94, y: 12, opacity: 0 }}
                            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                            className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-gradient-to-b from-slate-900 via-slate-950 to-indigo-950/95 border-2 border-amber-400/75 rounded-3xl p-5 sm:p-6 shadow-[0_0_60px_rgba(251,191,36,0.3)] overflow-hidden"
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between border-b border-amber-500/30 pb-3 shrink-0">
                                <div>
                                    <div className="text-[11px] font-black uppercase tracking-widest text-amber-400">
                                        {isJa ? '📜 戦国絵巻・ターン終了報告' : '📜 WARRING STATES CHRONICLE'}
                                    </div>
                                    <h3 className="text-xl sm:text-2xl font-black text-white">
                                        {isJa ? `第${turnChronicle.turnNumber}ターン — 諸大名の動き` : `Turn ${turnChronicle.turnNumber} — Rival Clan Moves`}
                                    </h3>
                                </div>
                                <div className="text-right font-mono text-xs bg-slate-900/90 border border-emerald-500/40 rounded-xl px-3 py-1.5">
                                    <div className="text-[10px] text-emerald-300 font-bold uppercase">{isJa ? '今ターンの収入' : 'Turn Income'}</div>
                                    <div className="flex items-center gap-2 font-black">
                                        <span className="text-blue-300">+{turnChronicle.kokuIncome}🍚</span>
                                        <span className="text-yellow-300">+{turnChronicle.goldIncome}🪙</span>
                                        <span className="text-pink-300">+{turnChronicle.prestigeIncome}✨</span>
                                    </div>
                                    {(turnChronicle.tenureKokuBonus > 0 || turnChronicle.tenureGoldBonus > 0) && (
                                        <div className="text-[9px] text-amber-300">
                                            {isJa
                                                ? `うち領有成長 +${turnChronicle.tenureKokuBonus}🍚 +${turnChronicle.tenureGoldBonus}🪙`
                                                : `incl. Tenure Growth +${turnChronicle.tenureKokuBonus}🍚 +${turnChronicle.tenureGoldBonus}🪙`}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Staggered Animated Enemy Clan Dialog Cards + End-of-Turn Omyo Growth Bands & Exposure Chart */}
                            <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1">
                                {/* END-OF-TURN OMYO IMPACT CHART: Your Team Exposure vs Enemy + Long-Term Growth Bands */}
                                {(() => {
                                    const activeRivals = (conquest.activeRivals || ['ai_takeda', 'ai_uesugi', 'ai_hojo']).filter(cid =>
                                        (conquest.nodes || []).some(n => n.status === cid)
                                    );
                                    const chartSnap = turnChronicle.omyoSnapshot || omyoState;
                                    const chartBundle = buildOmyoChronicleChartData(chartSnap, placedUnits, activeRivals);
                                    const exposureChartRows = chartBundle.exposureData.map(row => {
                                        const info = getElementInfo(row.factor, language);
                                        return {
                                            ...row,
                                            shortLabel: `${info.icon}${info.short}`
                                        };
                                    });
                                    const spreadPos = chartBundle.spreadPct >= 0;
                                    const youTurnRet = chartBundle.turnPlayerReturn || 0;
                                    const enemyTurnRet = chartBundle.turnEnemyReturn || 0;
                                    const allYVals = chartBundle.growthSeries.flatMap(pt => [pt.bandLow, pt.bandHigh, pt.you, pt.enemy, pt.youProj, pt.enemyProj, pt.takeda, pt.uesugi, pt.hojo].filter(v => typeof v === 'number'));
                                    const yMin = Math.max(0.5, Math.floor((Math.min(...allYVals, 0.94) - 0.03) * 20) / 20);
                                    const yMax = Math.ceil((Math.max(...allYVals, 1.08) + 0.03) * 20) / 20;

                                    return (
                                        <div className="bg-slate-950/90 border border-indigo-400/40 rounded-2xl p-2.5 sm:p-3 space-y-2.5 shadow-inner">
                                            {/* Compact 1-Line Omyo Summary + Optional Chart Toggle (OFF by default to reduce clutter!) */}
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                                                    <span className="font-sans text-[11px] font-black text-indigo-300">☯️ {isJa ? '陰陽' : 'Omyo'}</span>
                                                    <span className="px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 font-bold">
                                                        {isJa ? '自軍' : 'You'} {chartBundle.latestYou.toFixed(2)}x
                                                    </span>
                                                    <span className={`px-1.5 py-0.5 rounded border font-black ${spreadPos ? 'bg-emerald-900/60 border-emerald-400/60 text-emerald-200' : 'bg-amber-950/80 border-amber-400/60 text-amber-200'}`}>
                                                        {spreadPos ? '▲' : '▼'} {spreadPos ? '+' : ''}{chartBundle.spreadPct}%
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-1">
                                                    {showChronicleChart && (
                                                        <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-700 text-[10px] font-bold">
                                                            <button
                                                                onClick={() => setChronicleChartMode('growth')}
                                                                className={`px-2 py-0.5 rounded-md transition-colors ${chronicleChartMode === 'growth' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:text-white'}`}
                                                            >
                                                                {isJa ? '📈 成長' : '📈 Growth'}
                                                            </button>
                                                            <button
                                                                onClick={() => setChronicleChartMode('exposure')}
                                                                className={`px-2 py-0.5 rounded-md transition-colors ${chronicleChartMode === 'exposure' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:text-white'}`}
                                                            >
                                                                {isJa ? '⚖️ 露出' : '⚖️ Mix'}
                                                            </button>
                                                        </div>
                                                    )}
                                                    <button
                                                        onClick={() => { triggerSound('click'); setShowChronicleChart(v => !v); }}
                                                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-indigo-400/40 text-[10px] font-bold text-indigo-200"
                                                    >
                                                        {showChronicleChart ? (isJa ? 'グラフ隠す ▲' : 'Hide Chart ▲') : (isJa ? '📊 グラフを見る ▾' : '📊 Chart ▾')}
                                                    </button>
                                                </div>
                                            </div>

                                            {showChronicleChart && (chronicleChartMode === 'growth' ? (
                                                <>
                                                    <div className="h-44 sm:h-48 w-full">
                                                        <ResponsiveContainer width="100%" height="100%">
                                                            <ComposedChart data={chartBundle.growthSeries} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                                                                <defs>
                                                                    <linearGradient id="omyoBandGrad" x1="0" y1="0" x2="0" y2="1">
                                                                        <stop offset="0%" stopColor="#818cf8" stopOpacity={0.32} />
                                                                        <stop offset="100%" stopColor="#34d399" stopOpacity={0.08} />
                                                                    </linearGradient>
                                                                </defs>
                                                                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                                                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={{ stroke: '#334155' }} tickLine={false} />
                                                                <YAxis
                                                                    domain={[yMin, yMax]}
                                                                    allowDataOverflow={true}
                                                                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                                                                    axisLine={{ stroke: '#334155' }}
                                                                    tickLine={false}
                                                                    tickFormatter={(v) => `${Number(v).toFixed(2)}x`}
                                                                />
                                                                <ReferenceLine y={1.0} stroke="#475569" strokeDasharray="4 4" />
                                                                <Tooltip
                                                                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#4f46e5', borderRadius: 12, fontSize: 11 }}
                                                                    labelStyle={{ color: '#fbbf24', fontWeight: 800 }}
                                                                    formatter={(val, name) => {
                                                                        if (val === null || val === undefined) return [null, null];
                                                                        if (name === 'bandBase' || name === 'bandSpan') return [null, null];
                                                                        const labelMap = {
                                                                            you: isJa ? '自軍（実績）' : 'Your Squad',
                                                                            enemy: isJa ? '敵大名平均' : 'Enemy Avg',
                                                                            youProj: isJa ? '自軍（長期予測）' : 'Your Forecast',
                                                                            enemyProj: isJa ? '敵軍（長期予測）' : 'Enemy Forecast',
                                                                            bandHigh: isJa ? '成長バンド上限' : 'Upper Growth Band',
                                                                            bandLow: isJa ? '成長バンド下限' : 'Lower Growth Band',
                                                                            takeda: isJa ? '武田家' : 'Takeda',
                                                                            uesugi: isJa ? '上杉家' : 'Uesugi',
                                                                            hojo: isJa ? '北条家' : 'Hojo'
                                                                        };
                                                                        return [`${Number(val).toFixed(2)}x`, labelMap[name] || name];
                                                                    }}
                                                                />
                                                                {/* Stacked transparent base + shaded long-term growth band corridor */}
                                                                <Area type="monotone" dataKey="bandBase" stackId="band" stroke="none" fill="transparent" isAnimationActive={false} />
                                                                <Area type="monotone" dataKey="bandSpan" stackId="band" stroke="none" fill="url(#omyoBandGrad)" isAnimationActive={false} />
                                                                <Line type="monotone" dataKey="bandHigh" stroke="#818cf8" strokeOpacity={0.55} strokeWidth={1} strokeDasharray="3 3" dot={false} isAnimationActive={false} />
                                                                <Line type="monotone" dataKey="bandLow" stroke="#818cf8" strokeOpacity={0.45} strokeWidth={1} strokeDasharray="3 3" dot={false} isAnimationActive={false} />

                                                                {/* Optional Individual Rival Clan Lines */}
                                                                {showRivalLines && (
                                                                    <>
                                                                        <Line type="monotone" dataKey="takeda" stroke="#fbbf24" strokeWidth={1.5} dot={false} connectNulls={false} isAnimationActive={false} />
                                                                        <Line type="monotone" dataKey="uesugi" stroke="#38bdf8" strokeWidth={1.5} dot={false} connectNulls={false} isAnimationActive={false} />
                                                                        <Line type="monotone" dataKey="hojo" stroke="#c084fc" strokeWidth={1.5} dot={false} connectNulls={false} isAnimationActive={false} />
                                                                    </>
                                                                )}

                                                                {/* Forward 4-turn Projected Paths (dashed) */}
                                                                <Line type="monotone" dataKey="youProj" stroke="#34d399" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 2, fill: '#34d399' }} isAnimationActive={false} />
                                                                <Line type="monotone" dataKey="enemyProj" stroke="#fb7185" strokeWidth={1.8} strokeDasharray="4 4" dot={{ r: 2, fill: '#fb7185' }} isAnimationActive={false} />

                                                                {/* Realized Historical Curves */}
                                                                <Line type="monotone" dataKey="enemy" stroke="#fb7185" strokeWidth={2.2} dot={{ r: 3, fill: '#fb7185' }} isAnimationActive={false} />
                                                                <Line type="monotone" dataKey="you" stroke="#34d399" strokeWidth={2.8} dot={{ r: 3.5, fill: '#34d399', stroke: '#ffffff', strokeWidth: 1 }} isAnimationActive={false} />
                                                            </ComposedChart>
                                                        </ResponsiveContainer>
                                                    </div>
                                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-300 pt-0.5">
                                                        <div className="flex flex-wrap items-center gap-2.5">
                                                            <span className="flex items-center gap-1 font-bold text-emerald-300"><span className="w-2.5 h-0.5 bg-emerald-400 inline-block" /> {isJa ? '自軍' : 'Your Team'}</span>
                                                            <span className="flex items-center gap-1 font-bold text-rose-300"><span className="w-2.5 h-0.5 bg-rose-400 inline-block" /> {isJa ? '敵大名平均' : 'Enemy Avg'}</span>
                                                            <span className="flex items-center gap-1 text-indigo-300"><span className="w-2.5 h-2 rounded-sm bg-indigo-400/35 border border-indigo-400/60 inline-block" /> {isJa ? '長期成長バンド (T*＝予測)' : 'Growth Band (T* = Forecast)'}</span>
                                                        </div>
                                                        <button
                                                            onClick={() => setShowRivalLines(v => !v)}
                                                            className={`px-2 py-0.5 rounded border text-[9px] font-bold transition-colors ${showRivalLines ? 'bg-amber-950/80 border-amber-400 text-amber-200' : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'}`}
                                                        >
                                                            {showRivalLines ? (isJa ? '✓ 武田・上杉・北条を表示中' : '✓ Showing Takeda/Uesugi/Hojo') : (isJa ? '+ 諸大名別に表示' : '+ Split Rivals')}
                                                        </button>
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="h-44 sm:h-48 w-full">
                                                        <ResponsiveContainer width="100%" height="100%">
                                                            <BarChart data={exposureChartRows} margin={{ top: 6, right: 6, left: -20, bottom: 0 }}>
                                                                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                                                <XAxis dataKey="shortLabel" tick={{ fill: '#cbd5e1', fontSize: 9 }} axisLine={{ stroke: '#334155' }} tickLine={false} interval={0} />
                                                                <YAxis domain={[0, 10]} tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={{ stroke: '#334155' }} tickLine={false} />
                                                                <Tooltip
                                                                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#4f46e5', borderRadius: 12, fontSize: 11 }}
                                                                    labelStyle={{ color: '#fbbf24', fontWeight: 800 }}
                                                                    formatter={(val, name) => [
                                                                        `${Number(val).toFixed(1)} / 10`,
                                                                        name === 'youExp' ? (isJa ? '自軍の属性露出' : 'Your Exposure') : (isJa ? '敵大名平均の露出' : 'Enemy Exposure')
                                                                    ]}
                                                                />
                                                                <Bar dataKey="youExp" fill="#34d399" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                                                                <Bar dataKey="enemyExp" fill="#fb7185" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                                                            </BarChart>
                                                        </ResponsiveContainer>
                                                    </div>
                                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-300 pt-0.5">
                                                        <div className="flex items-center gap-3">
                                                            <span className="flex items-center gap-1 font-bold text-emerald-300"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block" /> {isJa ? '自軍の属性露出 (0–10)' : 'Your Squad Exposure (0–10)'}</span>
                                                            <span className="flex items-center gap-1 font-bold text-rose-300"><span className="w-2.5 h-2.5 rounded-sm bg-rose-400 inline-block" /> {isJa ? '敵大名の属性露出' : 'Enemy Avg Exposure'}</span>
                                                        </div>
                                                        <span className="text-[9px] text-slate-400">
                                                            {isJa ? '露出が高い属性ほど陰陽の恩恵・影響が大きく乗る' : 'Higher exposure amplifies Omyo gains & swings'}
                                                        </span>
                                                    </div>
                                                </>
                                            ))}
                                        </div>
                                    );
                                })()}

                                {turnChronicle.turnEvents && turnChronicle.turnEvents.length > 0 ? (
                                    turnChronicle.turnEvents.map((ev, idx) => {
                                        const cardBorder = ev.type === 'invasion'
                                            ? 'bg-red-950/75 border-red-400/80'
                                            : ev.type === 'rogue'
                                                ? 'bg-orange-950/75 border-orange-400/80'
                                                : ev.type === 'seized'
                                                    ? 'bg-amber-950/65 border-amber-400/60'
                                                    : ev.type === 'omyoji' || ev.type === 'season'
                                                        ? 'bg-purple-950/70 border-purple-400/65'
                                                        : ev.type === 'move'
                                                            ? 'bg-emerald-950/65 border-emerald-400/60'
                                                            : 'bg-slate-900/85 border-slate-600/70';

                                        return (
                                            <motion.div
                                                key={ev.id || idx}
                                                initial={{ opacity: 0, x: -24 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: idx * 0.14, duration: 0.3 }}
                                                className={`rounded-2xl border p-3 flex items-start gap-3 shadow-md ${cardBorder}`}
                                            >
                                                <div className="shrink-0 w-14 h-14 rounded-xl bg-slate-950/80 border border-white/15 flex items-center justify-center overflow-hidden">
                                                    {ev.spriteKey ? (
                                                        <SamuraiSprite
                                                            role={ev.role || 'Warlord'}
                                                            heroKey={ev.spriteKey}
                                                            isPlayer={ev.actorClan === 'owned'}
                                                            size={50}
                                                            flip={ev.actorClan !== 'owned'}
                                                        />
                                                    ) : (
                                                        <span className="text-3xl">{ev.icon || '📜'}</span>
                                                    )}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center justify-between gap-1">
                                                        <span className="text-[11px] font-black uppercase tracking-wide text-amber-300">
                                                            {ev.speaker}
                                                        </span>
                                                        {ev.omyoSurge && (
                                                            <span className="px-1.5 py-0.5 rounded bg-orange-600 text-white text-[9px] font-black animate-pulse">
                                                                {isJa ? '🔥 陰陽追い風' : '🔥 Omyo Surge'}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs sm:text-sm font-black text-white leading-snug mt-0.5">
                                                        {ev.headline}
                                                    </div>
                                                    {ev.quote && (
                                                        <div className="mt-1.5 bg-black/40 border-l-2 border-amber-400/70 px-2.5 py-1 rounded-r-lg text-[11px] sm:text-xs italic text-slate-200">
                                                            {ev.quote}
                                                        </div>
                                                    )}
                                                </div>
                                            </motion.div>
                                        );
                                    })
                                ) : (
                                    <div className="text-center py-8 text-slate-300 text-sm">
                                        {isJa ? '🕊️ 今ターンは諸大名の大きな動きはなく、静かに時が流れた。' : '🕊️ A quiet season across Japan — rival clans fortified their borders.'}
                                    </div>
                                )}
                            </div>

                            {/* Action Button */}
                            <div className="pt-3 border-t border-white/10 shrink-0">
                                <button
                                    data-guide="chronicle-close-btn"
                                    onClick={() => { triggerSound('click'); setTurnChronicle(null); }}
                                    className={`w-full py-3 rounded-xl font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg transition-transform hover:scale-[1.01] ${turnChronicle.triggeredInvasion
                                        ? 'bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white animate-pulse'
                                        : 'bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-black'}`}
                                >
                                    {turnChronicle.triggeredInvasion
                                        ? (isJa ? '🚨 緊急防衛戦へ対応する！ →' : '🚨 Respond to Enemy Invasion! →')
                                        : (isJa ? '天下マップへ進む →' : 'Continue to Conquest Map →')}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ENEMY INVASION DEFENSE ALERT MODAL (Shows after Turn Chronicle!) */}
            {!isSelectingStart && !turnChronicle && pendingInvasion && (() => {
                const clanName = getFactionLabel(pendingInvasion.attackerClan, language);
                const targetMapNode = activeNodes.find(n => n.id === pendingInvasion.targetNodeId);
                const targetName = getProvinceName(pendingInvasion.targetNodeId, language);
                const garrisonPct = Math.round(getGarrisonDefenseChance(pendingInvasion) * 100);
                const leaderSprite = CLAN_LEADER_SPRITE[pendingInvasion.attackerClan] || { heroKey: 'ESTP', role: 'Warlord' };
                const canAffordTruce = (resources.teaLeaves || 0) >= 1 && (resources.gold || 0) >= 25;
                const hasFullSquad = placedUnits && placedUnits.length >= 5;
                const isGeneralPresent = pendingInvasion.targetNodeId === generalNodeId;
                const generalPlaceName = getProvinceName(generalNodeId, language);
                const defenderFit = hasFullSquad
                    ? evaluateSquadFieldFit(placedUnits, omyoState?.currentReturns || {}, targetMapNode?.region, language)
                    : null;

                return (
                    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
                        <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-gradient-to-b from-red-950/95 via-slate-900 to-slate-950 border-2 border-red-400 rounded-3xl p-4 sm:p-6 shadow-[0_0_50px_rgba(239,68,68,0.45)] space-y-3 sm:space-y-4 my-auto">
                            <div className="flex items-center gap-4 border-b border-red-500/30 pb-3">
                                <div className="p-2 rounded-2xl bg-red-900/50 border border-red-400/50 shrink-0">
                                    <SamuraiSprite role={leaderSprite.role} heroKey={leaderSprite.heroKey} isPlayer={false} size={60} flip={true} />
                                </div>
                                <div>
                                    <div className="text-xs font-black uppercase tracking-widest text-red-400 animate-pulse">
                                        {isJa ? '🚨 緊急防衛戦！敵軍襲来！' : '🚨 ENEMY INVASION ALERT!'}
                                    </div>
                                    <h3 className="text-xl font-black text-white leading-tight mt-0.5">
                                        {isJa ? `${clanName}が「${targetName}」へ侵攻！` : `${clanName} is attacking ${targetName}!`}
                                    </h3>
                                    <div className="text-xs text-slate-300 mt-1 flex flex-wrap gap-1.5">
                                        {hasOmyoji && pendingInvasion.omyoSurge && (
                                            <span className="bg-orange-600/90 px-2 py-0.5 rounded border border-amber-300 text-white font-black animate-pulse">
                                                {isJa
                                                    ? `🔥 敵軍・陰陽追い風 (+${Math.max(1, pendingInvasion.attackerOmyoDelta || 12)}%戦力)`
                                                    : `🔥 Enemy Omyo Surge (+${Math.max(1, pendingInvasion.attackerOmyoDelta || 12)}% PWR)`}
                                            </span>
                                        )}
                                        <span className="bg-slate-800 px-2 py-0.5 rounded border border-slate-600">
                                            {isJa ? `敵戦力 Lv.${pendingInvasion.enemyLevel}` : `Enemy Lv.${pendingInvasion.enemyLevel}`}
                                        </span>
                                        <span className="bg-slate-800 px-2 py-0.5 rounded border border-purple-500/40 text-purple-200">
                                            {isJa ? `城砦 Lv.${pendingInvasion.fortLevel}（防御+${pendingInvasion.fortLevel * 4}）` : `Fortress Lv.${pendingInvasion.fortLevel} (+${pendingInvasion.fortLevel * 4} DEF)`}
                                        </span>
                                        <span className="bg-slate-800 px-2 py-0.5 rounded border border-blue-500/40 text-blue-200">
                                            {isJa ? `城代 Lv.${conquest.captainLevel || 1}` : `Captain Lv.${conquest.captainLevel || 1}`}
                                        </span>
                                        {hasOmyoji && defenderFit && (
                                            <span className={`px-2 py-0.5 rounded border font-bold ${defenderFit.rating === 'STRONG' || defenderFit.rating === 'GOOD' ? 'bg-emerald-950/90 border-emerald-400/60 text-emerald-300' : defenderFit.rating === 'WEAK' ? 'bg-red-950/90 border-red-400/60 text-red-300' : 'bg-slate-800 border-slate-600 text-slate-200'}`}>
                                                {isJa ? `自軍相性: ${defenderFit.label} (${defenderFit.powerDeltaPct >= 0 ? '+' : ''}${defenderFit.powerDeltaPct}%)` : `Your Fit: ${defenderFit.label} (${defenderFit.powerDeltaPct >= 0 ? '+' : ''}${defenderFit.powerDeltaPct}%)`}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {isGeneralPresent ? (
                                <div className="bg-emerald-950/75 border border-emerald-400/60 rounded-xl px-3 py-2 text-xs text-emerald-200 font-bold">
                                    {isJa
                                        ? '👑 総大将駐屯中！主力部隊で直接迎え撃つことも、城代に任せることもできます。'
                                        : '👑 Main General is stationed here! You can lead your 5-hero squad directly OR let your Guard Captain defend!'}
                                </div>
                            ) : (
                                <div className="bg-amber-950/85 border border-amber-400/75 rounded-xl px-3 py-2 text-xs text-amber-100 font-bold">
                                    {isJa
                                        ? `📍 総大将は「${generalPlaceName}」に駐屯中（この城には不在）。城代の自動防衛、または停戦交渉で対応してください。（防衛成功ごとに城代が消耗）`
                                        : `📍 Main General is away at ${generalPlaceName}! Only your Guard Captain (or a Peace Truce) can defend this castle — and each defense tires your Captain!`}
                                </div>
                            )}

                            <div data-guide="defense-options" className="space-y-2.5">
                                {isGeneralPresent && hasFullSquad && startDefenseBattle && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <button
                                            onClick={() => { triggerSound('click'); startDefenseBattle(pendingInvasion, false); }}
                                            className="bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-black font-black py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-1.5 shadow-lg transition-transform hover:scale-[1.02]"
                                        >
                                            <Sword size={16} /> {isJa ? '迎え撃つ（手動）' : 'Defend Manually!'}
                                        </button>
                                        <button
                                            onClick={() => { triggerSound('click'); startDefenseBattle(pendingInvasion, true); }}
                                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-black py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-1.5 shadow-lg transition-transform hover:scale-[1.02]"
                                        >
                                            <Bot size={16} /> {isJa ? 'おまかせ防衛（観戦）' : 'Watch Auto-Defend!'}
                                        </button>
                                    </div>
                                )}

                                <button
                                    onClick={handleAutoDefend}
                                    className="w-full bg-blue-700 hover:bg-blue-600 text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 border border-blue-400/40"
                                >
                                    <Shield size={16} /> {isJa
                                        ? `城代に守らせる（勝率 ${garrisonPct}%・勝利時Lv-1消耗）`
                                        : `Guard Captain Auto-Defend (${garrisonPct}% Win · -1 Lv attrition on win)`}
                                </button>

                                <button
                                    onClick={handleNegotiateDefenseTruce}
                                    disabled={!canAffordTruce}
                                    className="w-full bg-teal-800 hover:bg-teal-700 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 border border-teal-400/35 disabled:border-slate-700"
                                >
                                    <HeartHandshake size={15} /> {isJa
                                        ? `🍵 停戦交渉で退かせる（1🍵 + 25🪙 → 3ターン停戦）`
                                        : `🍵 Negotiate Peace Truce (1🍵 + 25🪙 → 3-Turn Truce)`}
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}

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
                <div className="py-2 sm:py-3 bg-gradient-to-r from-amber-950 via-black to-amber-950 flex flex-wrap items-center px-3 sm:px-6 justify-between gap-2 z-10 border-b border-amber-500/40 shrink-0">
                    <div className="min-w-0">
                        <div className="text-[10px] sm:text-xs uppercase tracking-widest text-amber-400 font-bold">
                            {isJa ? '出陣準備（1 / 3）' : 'Adventure Setup — Step 1 of 3'}
                        </div>
                        <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                            {isJa ? '🏯 本拠地を選択' : '🏯 Pick Your Home Castle!'}
                        </h2>
                        <p className="text-[11px] sm:text-xs text-slate-200 leading-snug">
                            {isJa ? (
                                <>円の大きさが城格（<b className="text-amber-300">★1</b>＝安定開始 〜 <b className="text-red-400">★7</b>＝高収入の大要塞）。好きな城をタップ！</>
                            ) : (
                                <>Circle size = Castle Tier (<b className="text-amber-300">T1</b> Starter → <b className="text-red-400">T7</b> Grand Fortress). Tap any castle!</>
                            )}
                        </p>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        {setLanguage && (
                            <button
                                onClick={() => setLanguage(isJa ? 'en' : 'ja')}
                                className="bg-slate-900 hover:bg-slate-800 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold text-amber-200 border border-slate-600"
                            >
                                {isJa ? 'EN' : '日本語'}
                            </button>
                        )}
                        <button
                            className="bg-slate-800 hover:bg-slate-700 px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold text-slate-200 border border-slate-600"
                            onClick={() => setPhase('intro')}
                        >
                            {isJa ? '← タイトルへ' : '← Title Screen'}
                        </button>
                    </div>
                </div>
            ) : (
                <div className="py-1.5 sm:py-2.5 bg-black/90 flex flex-wrap items-center px-2.5 sm:px-5 justify-between gap-1.5 sm:gap-2 z-20 border-b border-white/10 shrink-0">
                    <div className="flex flex-wrap gap-1.5 sm:gap-2.5 text-white font-mono text-[11px] sm:text-sm items-center">
                        {/* Player's Chosen Leader Portrait Badge */}
                        {userMBTI && CHARACTERS[userMBTI] && (
                            <div
                                className="flex items-center gap-1.5 bg-gradient-to-r from-amber-950/90 to-slate-900 border border-amber-400/75 rounded-xl pl-1 pr-2 py-0.5 shadow-md"
                                title={isJa ? `あなたの分身：${getHeroName(userMBTI, 'ja')}（Lv.${heroStats[userMBTI]?.level || 1}）` : `Your Character: ${getHeroName(userMBTI, 'en')} (Lv.${heroStats[userMBTI]?.level || 1})`}
                            >
                                <SamuraiSprite role={CHARACTERS[userMBTI].role} heroKey={userMBTI} isPlayer={true} size={28} />
                                <div className="font-sans leading-tight hidden xs:block sm:block">
                                    <div className="text-[8px] font-black uppercase tracking-wider text-amber-300 leading-none">
                                        👑 {isJa ? 'あなた' : 'YOU'} · Lv.{heroStats[userMBTI]?.level || 1}
                                    </div>
                                    <div className="text-[11px] font-black text-white max-w-[96px] truncate">
                                        {getShortHeroName(userMBTI, CHARACTERS[userMBTI].name, language)}
                                    </div>
                                </div>
                            </div>
                        )}
                        <div className="flex items-center gap-1 text-emerald-400 font-bold bg-emerald-950/60 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg border border-emerald-500/40" title={isJa ? '統一した城の数' : 'Castles United'}>
                            <Crown size={13} /> {ownedCount}/{activeNodes.length}
                        </div>
                        {isSuperHard && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-900/90 border border-rose-400 text-rose-100 font-black text-[10px] tracking-wider shadow">
                                {isJa ? '🔥 修羅' : '🔥 SUPER HARD'}
                            </span>
                        )}
                        {isExtraMap && (
                            <span data-guide="extra-map-badge" className="px-2 py-0.5 rounded-full bg-cyan-900/90 border border-cyan-300 text-cyan-100 font-black text-[10px] tracking-wider shadow">
                                {isJa ? '🛸 隠し外伝' : '🛸 TRUMP & DROIDS'}
                            </span>
                        )}
                        <span className="text-[11px] sm:text-xs text-slate-300 font-bold whitespace-nowrap">
                            {isJa ? `${(conquest.gameTime || 0) + 1}ターン目` : `Turn ${(conquest.gameTime || 0) + 1}`}
                        </span>
                        <div data-guide="hud-resources" className="flex items-center gap-1.5 sm:gap-2.5 bg-slate-900/80 px-2 py-0.5 rounded-lg border border-slate-700/70">
                            <span className="text-yellow-400 font-bold" title={isJa ? '小判（内政・建設・鍛錬）' : 'Gold'}>🪙{resources.gold}</span>
                            <span className="text-blue-300 font-bold" title={isJa ? '兵糧（出陣）' : 'Rice'}>🍚{resources.koku}</span>
                            <span className="text-green-400 font-bold" title={isJa ? '茶葉（外交・陰陽師）' : 'Tea'}>🍵{resources.teaLeaves}</span>
                            <span className="text-pink-300 font-bold" title={isJa ? '威信（帰順勧告）' : 'Sparkles'}>✨{resources.socialCapital || 0}</span>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 sm:gap-2 items-center w-full sm:w-auto justify-between sm:justify-end">
                        {startRecruit && (
                            <button className="bg-amber-700 hover:bg-amber-600 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold text-white flex items-center gap-1" onClick={startRecruit}>
                                <Users size={13} /> {isJa ? '部隊' : 'Squad'}
                            </button>
                        )}
                        <button
                            className="bg-blue-600 hover:bg-blue-500 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold text-white"
                            onClick={() => { triggerSound('click'); setPhase('economy'); }}
                        >
                            {isJa ? '城下・茶屋' : 'Tea Town'} 🍵
                        </button>
                        <button
                            data-guide="end-turn-btn"
                            disabled={Boolean(pendingInvasion || turnChronicle)}
                            onClick={() => triggerTurnEnd()}
                            className="bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:text-slate-400 px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-black text-white flex items-center gap-1 shadow-lg"
                        >
                            {isJa ? 'ターン終了' : 'End Turn'} <ArrowRight size={13} />
                        </button>
                        {/* Compact Menu grouping Clan Rule, Mood, Language & Save so Top HUD stays calm! */}
                        <div className="relative">
                            <button
                                onClick={() => { setShowHudMenu(v => !v); setShowRuleMenu(false); }}
                                className="bg-slate-800 hover:bg-slate-700 px-2.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold text-slate-200 border border-slate-600 flex items-center gap-1"
                                title={isJa ? 'メニュー（国策・民心・セーブ・言語）' : 'Menu (Rule, Mood, Save, Language)'}
                            >
                                <span>{edictInfo.icon}</span>
                                <span className="hidden sm:inline">{isJa ? 'メニュー' : 'Menu'}</span> ▾
                            </button>
                            {showHudMenu && (
                                <div className="absolute right-0 top-9 z-40 w-60 bg-slate-900 border-2 border-slate-600 rounded-2xl p-2.5 shadow-2xl space-y-2">
                                    {/* Happiness Status */}
                                    <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-950/80 text-xs">
                                        <span className="text-slate-400 font-bold">{isJa ? '民心' : 'Mood'}</span>
                                        <span className={`font-black ${happiness >= 75 ? 'text-emerald-300' : happiness >= 45 ? 'text-amber-300' : 'text-red-300'}`}>
                                            {happiness >= 75 ? '😊' : happiness >= 45 ? '😐' : '😟'} {happiness}%
                                        </span>
                                    </div>
                                    {/* Clan Rule Switcher */}
                                    <div className="space-y-1">
                                        <div className="text-[10px] font-black uppercase text-amber-300 px-1">
                                            {isJa ? '国策（1ターン1回）' : 'Clan Rule (1/turn)'}
                                        </div>
                                        {Object.keys(CLAN_EDICTS).map(eId => {
                                            const e = getClanEdictInfo(eId, language);
                                            const lockedThisTurn = conquest.lastEdictTurn === (conquest.gameTime || 0) && edict !== e.id;
                                            return (
                                                <button
                                                    key={e.id}
                                                    disabled={lockedThisTurn}
                                                    onClick={() => {
                                                        if (lockedThisTurn) return;
                                                        triggerSound('click');
                                                        if (edict !== e.id) {
                                                            setConquest(prev => ({ ...prev, edict: e.id, lastEdictTurn: prev.gameTime || 0 }));
                                                            showToast(isJa ? `国策を「${e.icon} ${e.name}」に変更！` : `Rule: ${e.icon} ${e.name}`, 'success');
                                                        }
                                                        setShowHudMenu(false);
                                                    }}
                                                    className={`w-full text-left px-2 py-1.5 rounded-lg text-xs transition-colors ${edict === e.id ? 'bg-amber-500/25 border border-amber-400 text-white' : lockedThisTurn ? 'opacity-45 cursor-not-allowed text-slate-400' : 'hover:bg-slate-800 text-slate-200'}`}
                                                >
                                                    <div className="font-bold">{e.icon} {e.name}</div>
                                                    <div className="text-[10px] text-emerald-300">{e.short}</div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <div className="flex gap-1.5 pt-1 border-t border-white/10">
                                        {setLanguage && (
                                            <button
                                                onClick={() => { setLanguage(isJa ? 'en' : 'ja'); setShowHudMenu(false); }}
                                                className="flex-1 bg-slate-800 hover:bg-slate-700 py-1.5 rounded-lg text-xs font-bold text-amber-200 border border-slate-600"
                                            >
                                                {isJa ? 'EN' : '日本語'}
                                            </button>
                                        )}
                                        <button
                                            className="flex-1 bg-slate-700 hover:bg-slate-600 py-1.5 rounded-lg text-xs font-bold text-white"
                                            onClick={() => {
                                                if (handleSaveProfile) {
                                                    handleSaveProfile(true);
                                                    showToast(isJa ? 'セーブしました！' : 'Saved!', 'success');
                                                }
                                                setShowHudMenu(false);
                                            }}
                                        >
                                            💾 {isJa ? 'セーブ' : 'Save'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* MAP + SIDEBAR BODY */}
            <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden relative">
            <div ref={mapScrollRef} className={`flex-1 min-w-0 bg-slate-900 relative overflow-auto no-scrollbar px-2 sm:px-4 py-2 sm:py-2.5 flex flex-col items-center ${isSelectingStart ? 'lg:justify-center' : ''}`}>
                {!isSelectingStart && (hasOmyoji || omyojiUnlocked || conquest.coalitionActive) && (
                    <div className="w-full max-w-[920px] mb-2 space-y-1">
                        {/* Single Sleek Turn Omyo / Omyo-ji Strip (Hidden completely until Omyo-ji unlocks!) */}
                        {omyoState?.currentRegime && (hasOmyoji || omyojiUnlocked) && (!hasOmyoji ? (
                            <div className="bg-gradient-to-r from-purple-950/95 via-indigo-950/95 to-amber-950/80 border-2 border-amber-400/75 shadow-[0_0_16px_rgba(251,191,36,0.2)] rounded-xl px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span>🔮</span>
                                    <span className="font-black text-amber-200">{isJa ? '陰陽師が招聘可能に！' : 'Master Omyo-ji Available!'}</span>
                                    <span className="text-[10px] text-purple-200 hidden sm:inline">
                                        {isJa ? '戦場の陰陽と敵大名の動向を看破' : 'Foresee battlefield Omyo & rival surges'}
                                    </span>
                                </div>

                                <button
                                    data-guide="recruit-omyoji-btn"
                                    onClick={handleClickRecruitOmyoji}
                                    disabled={!canAffordOmyoji}
                                    className={`shrink-0 px-3 py-1 rounded-lg font-black text-xs flex items-center gap-1.5 transition-all shadow-lg ${canAffordOmyoji
                                        ? 'bg-gradient-to-r from-amber-400 to-purple-400 hover:from-amber-300 hover:to-purple-300 text-black animate-pulse'
                                        : 'bg-slate-800 border border-purple-500/40 text-purple-300 cursor-not-allowed'}`}
                                    title={isJa ? '陰陽師を招聘すると出陣前に戦場の陰陽と敵の動向を看破可能' : 'Recruit Omyo-ji to foresee battlefield Omyo & rival surges before marching!'}
                                >
                                    🔮 {isJa ? '陰陽師を招聘（70🪙＋1🍵）' : 'Recruit Omyo-ji (70🪙+1🍵)'}
                                </button>
                            </div>
                        ) : (() => {
                            const turnsLeft = 2 - ((omyoState.seasonIndex || 0) % 2);
                            const liveReturns = omyoState.currentReturns || {};
                            const rankedFactors = FACTORS
                                .map(f => ({ key: f, val: parseFloat(liveReturns[f] || 0), info: getElementInfo(f, language) }))
                                .sort((a, b) => b.val - a.val);
                            const topFavored = rankedFactors.filter(f => f.val >= 0.01).slice(0, 2);
                            const topDisfavored = rankedFactors.filter(f => f.val <= -0.01).slice(-2).reverse();

                            return (
                                <div className="bg-gradient-to-r from-indigo-950/90 via-slate-900/95 to-purple-950/85 border border-indigo-400/50 rounded-xl px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-lg">
                                    <div className="flex items-center gap-1.5" title={isJa ? `${getRegimeDesc(omyoState.currentRegime, 'ja')} · あと${turnsLeft}ターンで交代` : `${omyoState.currentRegime.desc} · Changes in ${turnsLeft}t`}>
                                        <span className="text-sm leading-none">🔮{omyoState.currentRegime.icon}</span>
                                        <span className="font-black text-white text-xs">{getRegimeDisplayName(omyoState.currentRegime, language)}</span>
                                        <span className="font-mono font-bold text-emerald-400 text-[11px]">{portfolioIndex.toFixed(2)}x</span>
                                        <span className="text-[10px] text-indigo-300/80">({isJa ? `残${turnsLeft}T` : `${turnsLeft}t`})</span>
                                    </div>

                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        {topFavored.map(f => (
                                            <span
                                                key={f.key}
                                                className="px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/60 text-emerald-200 font-bold text-[10px] sm:text-[11px]"
                                                title={`${f.info.name}: ${f.info.effect}`}
                                            >
                                                🔥{f.info.icon}{f.info.short} +{(f.val * 100).toFixed(0)}%
                                            </span>
                                        ))}
                                        {topDisfavored.map(f => (
                                            <span
                                                key={f.key}
                                                className="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-400/50 text-rose-200 font-bold text-[10px] sm:text-[11px]"
                                                title={`${f.info.name}: ${f.info.effect}`}
                                            >
                                                ❄️{f.info.icon}{f.info.short} {(f.val * 100).toFixed(0)}%
                                            </span>
                                        ))}

                                        {/* OMYO COUNCIL UPGRADE / AUTO-PROGRESS TOGGLE (Turn-limited mandate + upkeep!) */}
                                        {hasOmyoCouncil ? (
                                            <button
                                                data-guide="omyo-council-btn"
                                                onClick={handleToggleOmyoCouncil}
                                                disabled={!autoCouncilActive && councilTurnsLeft <= 0 && (councilCooldown > 0 || !canAffordCouncilMandate)}
                                                className={`px-2.5 py-0.5 rounded-lg font-black text-[10px] sm:text-[11px] flex items-center gap-1 border transition-all shadow ${autoCouncilActive
                                                    ? 'bg-amber-400 hover:bg-amber-300 text-black border-white animate-pulse'
                                                    : councilTurnsLeft > 0
                                                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-200'
                                                        : councilCooldown > 0
                                                            ? 'bg-slate-800 text-slate-400 border-slate-600 cursor-not-allowed'
                                                            : canAffordCouncilMandate
                                                                ? 'bg-indigo-700 hover:bg-indigo-600 text-white border-indigo-300'
                                                                : 'bg-slate-800 text-indigo-300 border-indigo-500/40 cursor-not-allowed'}`}
                                                title={isJa
                                                    ? `陰陽評議会（最大${councilMaxTurns}ターン自動進行・招集費${councilFeeGold}🪙+${councilFeeKoku}🍚+${councilFeeTea}🍵・毎ターン維持費${councilUpkeepGold}🪙+${councilUpkeepKoku}🍚・終了後${councilCooldownTurns}ターン待機）`
                                                    : `Omyo Council (${councilMaxTurns}-turn mandate · Convene ${councilFeeGold}🪙+${councilFeeKoku}🍚+${councilFeeTea}🍵 · Upkeep ${councilUpkeepGold}🪙+${councilUpkeepKoku}🍚/t · ${councilCooldownTurns}t cooldown)`}
                                            >
                                                <span>{autoCouncilActive ? '⏸️' : councilCooldown > 0 && councilTurnsLeft <= 0 ? '⏳' : '🏛️'}</span>
                                                <span>
                                                    {autoCouncilActive
                                                        ? (isJa ? `評議会中 (残${councilTurnsLeft}/${councilMaxTurns}T)` : `Council (${councilTurnsLeft}/${councilMaxTurns}t)`)
                                                        : councilTurnsLeft > 0
                                                            ? (isJa ? `評議会を再開 (残${councilTurnsLeft}T)` : `Resume (${councilTurnsLeft}t)`)
                                                            : councilCooldown > 0
                                                                ? (isJa ? `評議会 待機(${councilCooldown}T)` : `Cooldown (${councilCooldown}t)`)
                                                                : (isJa ? `評議会招集 ${councilMaxTurns}T (${councilFeeGold}🪙+${councilFeeKoku}🍚+1🍵)` : `Convene ${councilMaxTurns}t (${councilFeeGold}🪙+${councilFeeKoku}🍚+1🍵)`)}
                                                </span>
                                            </button>
                                        ) : councilUnlocked ? (
                                            <button
                                                data-guide="omyo-council-btn"
                                                onClick={handleClickUnlockCouncil}
                                                disabled={!canAffordCouncil}
                                                className={`px-2.5 py-0.5 rounded-lg font-black text-[10px] sm:text-[11px] flex items-center gap-1 border transition-all shadow ${canAffordCouncil
                                                    ? 'bg-gradient-to-r from-amber-400 to-indigo-400 hover:from-amber-300 hover:to-indigo-300 text-black border-white animate-pulse'
                                                    : 'bg-slate-800 text-indigo-300 border-indigo-500/40 cursor-not-allowed'}`}
                                                title={isJa
                                                    ? `陰陽評議会を設立すると最大${councilMaxTurns}ターンの自動進行が解放されます！（160🪙＋2🍵＋50✨）`
                                                    : `Establish Omyo Council to unlock ${councilMaxTurns}-turn Auto-Progress mandates (160🪙 + 2🍵 + 50✨)!`}
                                            >
                                                🏛️ {isJa ? '陰陽評議会を設立 (160🪙+2🍵+50✨)' : 'Omyo Council (160🪙+2🍵+50✨)'}
                                            </button>
                                        ) : (
                                            <span
                                                className="px-2 py-0.5 rounded-lg bg-slate-900/90 border border-slate-700 text-[10px] font-bold text-slate-400"
                                                title={isJa ? `領土20%（${councilRequiredNodes}カ国）制圧で陰陽評議会（自動進行）が解放` : `Conquer 20% of the map (${councilRequiredNodes} castles) to unlock Omyo Council`}
                                            >
                                                🔒 {isJa ? `評議会 20%解放 (${ownedPct}%)` : `Council @20% (${ownedPct}%)`}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })())}

                        {autoCouncilActive && (
                            <div className="bg-gradient-to-r from-amber-950/95 via-indigo-950/95 to-emerald-950/90 border-2 border-amber-400/80 rounded-xl px-3 py-1.5 flex items-center justify-between gap-2 text-xs shadow-lg">
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className="animate-spin text-sm shrink-0">☯️</span>
                                    <span className="font-black text-amber-200 truncate">
                                        {councilStatus || (isJa ? '陰陽評議会が最善の進軍策を立案中…' : 'Omyo Council planning next move…')}
                                    </span>
                                </div>
                                <button
                                    onClick={() => { triggerSound('click'); setAutoCouncilActive(false); setCouncilStatus(''); }}
                                    className="shrink-0 px-2.5 py-0.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-black text-[10px] border border-red-300"
                                >
                                    {isJa ? '⏸️ 停止' : '⏸️ Stop'}
                                </button>
                            </div>
                        )}

                        {conquest.coalitionActive && (
                            <div className="flex justify-end">
                                <span data-guide="coalition-badge" className="px-2 py-0.5 rounded bg-red-900/80 border border-red-500 text-red-200 font-bold text-[10px]">
                                    {isJa ? '⚠️ 大名包囲網 発動中！' : '⚠️ Grand Coalition Active!'}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                <div
                    ref={mapCanvasRef}
                    className={`relative w-full max-w-[920px] ${isExtraMap ? 'bg-gradient-to-br from-slate-950 via-indigo-950/90 to-rose-950/75 border-cyan-500/60' : 'bg-slate-900 border-slate-700'} rounded-2xl border shadow-2xl overflow-hidden shrink-0 ${mapZoom === 'pan' ? 'self-start sm:self-center aspect-[10/7] min-w-[700px] sm:min-w-0 min-h-[460px] sm:min-h-[420px]' : 'aspect-[10/8.2] sm:aspect-[10/7] min-w-0'}`}
                >
                    {/* Mobile Portrait Zoom / Fit Toggle tucked cleanly in empty NW Sea of Japan corner */}
                    <div className="sm:hidden absolute top-1.5 left-1.5 z-30 inline-flex items-center gap-1 pointer-events-auto">
                        <button
                            onClick={() => setMapZoom(z => z === 'pan' ? 'fit' : 'pan')}
                            className="px-2 py-0.5 rounded-full bg-slate-950/90 border border-amber-400/60 text-[10px] font-black text-amber-200 shadow-lg backdrop-blur-sm"
                        >
                            {mapZoom === 'pan' ? (isJa ? '🔍 全体表示' : '🔍 Fit All') : (isJa ? '🔍 拡大' : '🔍 Zoom')}
                        </button>
                        {mapZoom === 'pan' && (
                            <span className="px-1.5 py-0.5 rounded-full bg-slate-950/80 border border-slate-600 text-[9px] text-slate-300">
                                {isJa ? '↔ スワイプ' : '↔ Pan'}
                            </span>
                        )}
                    </div>
                    <div
                        className="absolute inset-0 bg-cover bg-center opacity-35 mix-blend-screen pointer-events-none"
                        style={{ backgroundImage: `url('${import.meta.env.BASE_URL}map_bg.png')` }}
                    />

                    {/* TOPOLOGICAL CLAN TERRITORY LAYER (Voronoi colored zones + topographic contour rings!) */}
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
                        <defs>
                            <filter id="territorySoft" x="-10%" y="-10%" width="120%" height="120%">
                                <feGaussianBlur stdDeviation="0.55" />
                            </filter>
                        </defs>
                        {activeNodes.map(node => {
                            const cell = topoCells[node.id];
                            if (!cell || !cell.outerPts) return null;
                            const status = isSelectingStart
                                ? (node.id === 'kai' ? 'ai_takeda' : node.id === 'echizen' ? 'ai_uesugi' : node.id === 'sagami' ? 'ai_hojo' : 'hostile')
                                : getNodeStatus(node.id);
                            const style = TERRITORY_STYLE[status] || TERRITORY_STYLE.hostile;
                            const isClaimed = status !== 'hostile';
                            const cellFortLv = status === 'owned' ? (conquest.provinceDev?.[node.id]?.forts || 0) : 0;
                            const cellCapLv = status === 'owned' ? (conquest.captainLevel || 1) : 1;
                            const isFortifiedCell = status === 'owned' && (cellFortLv > 0 || cellCapLv >= 4);
                            const cellStroke = cellFortLv >= 3
                                ? '#fbbf24'
                                : cellFortLv >= 2
                                    ? '#38bdf8'
                                    : cellFortLv >= 1
                                        ? '#c084fc'
                                        : style.stroke;
                            return (
                                <g key={`topo-${node.id}`}>
                                    <polygon
                                        points={cell.outerPts}
                                        fill={style.fill}
                                        fillOpacity={isFortifiedCell ? Math.min(0.42, style.fillOpacity + (cellFortLv * 0.04) + (cellCapLv >= 4 ? 0.04 : 0)) : style.fillOpacity}
                                        stroke={cellStroke}
                                        strokeOpacity={isFortifiedCell ? 0.92 : style.strokeOpacity}
                                        strokeWidth={cellFortLv >= 3 ? '0.78' : cellFortLv >= 2 ? '0.66' : isFortifiedCell ? '0.56' : isClaimed ? '0.45' : '0.22'}
                                        strokeDasharray={status === 'rogue' ? '1.2 0.8' : isClaimed ? 'none' : '1 1'}
                                        filter={isClaimed ? 'url(#territorySoft)' : undefined}
                                    />
                                    {isClaimed && cell.innerPts && (
                                        <polygon
                                            points={cell.innerPts}
                                            fill="none"
                                            stroke={cellStroke}
                                            strokeOpacity={isFortifiedCell ? 0.62 : 0.28}
                                            strokeWidth={cellFortLv >= 2 ? '0.42' : isFortifiedCell ? '0.32' : '0.25'}
                                            strokeDasharray={cellFortLv >= 2 ? 'none' : '1.4 1'}
                                        />
                                    )}
                                </g>
                            );
                        })}
                    </svg>

                    {/* ON-MAP CLAN TERRITORY WATERMARK BANNERS (Skipped during start-select so rival labels never collide with neighbor provinces!) */}
                    {!isSelectingStart && (() => {
                        const groups = {};
                        activeNodes.forEach(node => {
                            const st = getNodeStatus(node.id);
                            if (st === 'hostile') return;
                            if (!groups[st]) groups[st] = { sumX: 0, sumY: 0, count: 0, firstNode: node };
                            groups[st].sumX += getDisplayX(node.x);
                            groups[st].sumY += node.y;
                            groups[st].count += 1;
                        });
                        return Object.entries(groups).map(([factionKey, g]) => {
                            const st = TERRITORY_STYLE[factionKey];
                            if (!st || !st.en || g.count === 0) return null;
                            if (factionKey === 'owned' && g.count <= 2) return null;
                            const avgX = g.sumX / g.count;
                            const singleOffset = g.count === 1
                                ? (g.firstNode?.labelPos === 'top' ? 8.2 : -7.2)
                                : 0;
                            const avgY = Math.max(6, Math.min(93, (g.sumY / g.count) + singleOffset));
                            let moodIcon = '';
                            if (hasOmyoji && factionKey.startsWith('ai_')) {
                                const rFit = evaluateSquadFieldFit(CLAN_ROSTERS[factionKey] || [], omyoState?.currentReturns || {}, null, language);
                                moodIcon = rFit.rating === 'STRONG' ? ' 🔥' : rFit.rating === 'GOOD' ? ' ▲' : rFit.rating === 'WEAK' ? ' ❄️' : '';
                            }
                            return (
                                <div
                                    key={`clan-banner-${factionKey}`}
                                    style={{ left: `${avgX}%`, top: `${avgY}%` }}
                                    className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-[5] rounded-full border font-black tracking-wider uppercase shadow-md backdrop-blur-[2px] opacity-90 whitespace-nowrap ${isCompactMap ? 'px-1.5 py-0 text-[7px]' : 'px-2 py-0.5 text-[10px]'} ${st.textCls}`}
                                >
                                    {isJa ? st.ja : st.en}{moodIcon}
                                </div>
                            );
                        });
                    })()}

                    {/* SVG Connections Layer — Dim Light Glow highlights easier-to-conquer frontier roads! */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 1 }}>
                        <defs>
                            <filter id="easyRoadGlow" x="-30%" y="-30%" width="160%" height="160%">
                                <feGaussianBlur stdDeviation="3.2" result="blur" />
                                <feMerge>
                                    <feMergeNode in="blur" />
                                    <feMergeNode in="SourceGraphic" />
                                </feMerge>
                            </filter>
                        </defs>
                        {activeNodes.map((node, i) => {
                            return activeNodes.slice(i + 1).map(targetNode => {
                                if (areNodesAdjacent(node.id, targetNode.id)) {
                                    const s1 = getNodeStatus(node.id);
                                    const s2 = getNodeStatus(targetNode.id);
                                    const bothOwned = s1 === 'owned' && s2 === 'owned';
                                    const touchesBase = !isSelectingStart && (node.id === generalNodeId || targetNode.id === generalNodeId);
                                    const frontierFromBase = touchesBase && ((s1 === 'owned' && s2 !== 'owned') || (s2 === 'owned' && s1 !== 'owned'));
                                    const x1 = `${getDisplayX(node.x)}%`;
                                    const y1 = `${node.y}%`;
                                    const x2 = `${getDisplayX(targetNode.x)}%`;
                                    const y2 = `${targetNode.y}%`;

                                    if (frontierFromBase) {
                                        const enemyNode = s1 === 'owned' ? { ...targetNode, status: s2 } : { ...node, status: s1 };
                                        const chance = placedUnits.length >= 5 ? getAutoResolveChance(enemyNode, hasOmyoji) : 0.55;
                                        const isEasy = chance >= 0.60;
                                        const isHard = chance < 0.45;
                                        if (isEasy) {
                                            return (
                                                <g key={`edge-${node.id}-${targetNode.id}`}>
                                                    {/* Soft dim-light aura along reachable 1-hop easy invasion road from Base */}
                                                    <line
                                                        x1={x1} y1={y1} x2={x2} y2={y2}
                                                        stroke="rgba(110, 231, 183, 0.42)"
                                                        strokeWidth="8"
                                                        strokeLinecap="round"
                                                        filter="url(#easyRoadGlow)"
                                                    />
                                                    <line
                                                        x1={x1} y1={y1} x2={x2} y2={y2}
                                                        stroke="rgba(167, 243, 208, 0.85)"
                                                        strokeWidth="2.6"
                                                        strokeLinecap="round"
                                                    />
                                                </g>
                                            );
                                        }
                                        return (
                                            <line
                                                key={`edge-${node.id}-${targetNode.id}`}
                                                x1={x1} y1={y1} x2={x2} y2={y2}
                                                stroke={isHard ? "rgba(248, 113, 113, 0.48)" : "rgba(251, 191, 36, 0.65)"}
                                                strokeWidth={isHard ? "2" : "2.4"}
                                                strokeDasharray="4 4"
                                            />
                                        );
                                    }

                                    if (touchesBase && bothOwned) {
                                        return (
                                            <line
                                                key={`edge-${node.id}-${targetNode.id}`}
                                                x1={x1} y1={y1} x2={x2} y2={y2}
                                                stroke="rgba(251, 191, 36, 0.72)"
                                                strokeWidth="3"
                                            />
                                        );
                                    }

                                    return (
                                        <line
                                            key={`edge-${node.id}-${targetNode.id}`}
                                            x1={x1} y1={y1} x2={x2} y2={y2}
                                            stroke={bothOwned ? "rgba(34, 197, 94, 0.42)" : "rgba(255, 255, 255, 0.12)"}
                                            strokeWidth={bothOwned ? "2.2" : "1"}
                                            strokeDasharray={bothOwned ? "none" : "4 4"}
                                        />
                                    );
                                }
                                return null;
                            });
                        })}
                    </svg>

                    {/* Render Nodes */}
                    {activeNodes.map(node => {
                        const setupRivalTag = isSelectingStart
                            ? (node.id === 'kai' ? { label: isJa ? '武田' : 'Takeda', cls: 'bg-amber-700/95 border-amber-300' }
                                : node.id === 'echizen' ? { label: isJa ? '上杉' : 'Uesugi', cls: 'bg-cyan-700/95 border-cyan-300' }
                                : node.id === 'sagami' ? { label: isJa ? '北条' : 'Hojo', cls: 'bg-purple-700/95 border-purple-300' }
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
                        const fortLv = status === 'owned' ? (dev?.forts || 0) : 0;
                        const capLv = status === 'owned' ? (conquest.captainLevel || 1) : 1;
                        const hasVisualDefenseUpgrade = status === 'owned' && (fortLv > 0 || capLv >= 2);
                        const ownedStrongholdCls = status === 'owned'
                            ? (fortLv >= 3
                                ? 'bg-gradient-to-br from-amber-500 via-emerald-600 to-purple-800 border-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.65)]'
                                : fortLv === 2
                                    ? 'bg-gradient-to-br from-emerald-500 via-teal-600 to-indigo-700 border-cyan-200 shadow-[0_0_14px_rgba(56,189,248,0.55)]'
                                    : fortLv === 1
                                        ? 'bg-gradient-to-br from-emerald-600 via-teal-700 to-purple-700 border-purple-200 shadow-[0_0_12px_rgba(192,132,252,0.45)]'
                                        : capLv >= 7
                                            ? 'bg-gradient-to-br from-emerald-500 via-cyan-600 to-amber-600 border-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.5)]'
                                            : capLv >= 4
                                                ? 'bg-gradient-to-br from-emerald-600 via-teal-600 to-sky-700 border-emerald-200 shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                                                : capLv >= 2
                                                    ? 'bg-gradient-to-br from-emerald-600 to-blue-700 border-sky-200 shadow-[0_0_10px_rgba(96,165,250,0.4)]'
                                                    : meta.color)
                            : meta.color;
                        const displayName = getProvinceName(node, language);
                        const mapLabel = getShortProvinceName(node, language);
                        const nodeTier = getEffectiveTier(node);
                        const nodeDiameter = getNodeDiameter(nodeTier);
                        const bastionSize = Math.round(nodeDiameter + (fortLv >= 3 ? 24 : fortLv >= 1 ? 18 : 14) * mapScale);
                        const isGeneralHere = !isSelectingStart && status === 'owned' && node.id === generalNodeId;
                        const isEnemyBaseHere = !isSelectingStart && status.startsWith('ai_') && aiBases[status] === node.id;
                        const isMovableOwned = !isSelectingStart && status === 'owned' && !isGeneralHere && isAdjacentToBase(node);
                        const rogueLv = status === 'rogue' ? (conquest.rogueLevels?.[node.id] || nodeTier) : null;
                        const nodeFit = (hasOmyoji && isAdjacent && placedUnits && placedUnits.length >= 5)
                            ? evaluateSquadFieldFit(placedUnits, omyoState?.currentReturns || {}, node.region, language)
                            : null;
                        const placeLabelTop = !isGeneralHere && node.labelPos === 'top';
                        const labelAlignCls = node.x <= 9
                            ? 'left-0 translate-x-0'
                            : node.x >= 89
                                ? 'right-0 translate-x-0'
                                : 'left-1/2 -translate-x-1/2';

                        return (
                            <div key={node.id} style={{ left: `${getDisplayX(node.x)}%`, top: `${node.y}%` }} className={`absolute -translate-x-1/2 -translate-y-1/2 ${isGeneralHere || isSelected ? 'z-20' : 'z-10'}`}>
                                {/* Floating Main General Avatar Marker! */}
                                {isGeneralHere && (
                                    <div
                                        className={`absolute left-1/2 -translate-x-1/2 pointer-events-none flex items-center gap-0.5 bg-gradient-to-r from-amber-500 to-yellow-400 text-black rounded-full border border-white shadow-[0_0_12px_rgba(251,191,36,0.9)] whitespace-nowrap z-30 ${isCompactMap ? '-top-6 px-1 py-0' : '-top-8 px-1.5 py-0.5'}`}
                                        title={isJa ? '大将の本陣（ここに大将がいる！）' : 'Main General Headquarters'}
                                    >
                                        <SamuraiSprite role={CHARACTERS[userMBTI]?.role || 'Warlord'} heroKey={userMBTI || 'ENTJ'} isPlayer={true} size={isCompactMap ? 14 : 18} />
                                        <span className={isCompactMap ? 'text-[7px] font-black' : 'text-[8px] font-black'}>{isJa ? '大将' : 'HQ'}</span>
                                    </div>
                                )}
                                {/* Visual Fortress Walls & Guard Captain Bastion Aura around Upgraded Owned Castles */}
                                {hasVisualDefenseUpgrade && (
                                    <div
                                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0"
                                        style={{ width: `${bastionSize}px`, height: `${bastionSize}px` }}
                                    >
                                        <FortressBastionSvg fortLv={fortLv} captainLv={capLv} size={bastionSize} />
                                    </div>
                                )}
                                <button
                                    data-guide={isAdjacent ? 'map-adjacent-enemy' : undefined}
                                    onClick={() => handleNodeClick(node)}
                                    style={{ width: `${nodeDiameter}px`, height: `${nodeDiameter}px` }}
                                    title={setupRivalTag
                                        ? (isJa ? `${displayName} (★${nodeTier}) — ${setupRivalTag.label}家の本拠地！` : `${displayName} (T${nodeTier}) — ${setupRivalTag.label} Clan starts here!`)
                                        : isGeneralHere
                                            ? (isJa ? `${displayName} (★${nodeTier}) — 👑大将駐屯中！${fortLv > 0 ? ` 城砦Lv.${fortLv}` : ''} 城代Lv.${capLv}` : `${displayName} (T${nodeTier}) — 👑 Main General Here!${fortLv > 0 ? ` Walls Lv.${fortLv}` : ''} Captain Lv.${capLv}`)
                                            : status === 'owned' && hasVisualDefenseUpgrade
                                                ? (isJa ? `${displayName} (★${nodeTier}) — 🏯 城砦Lv.${fortLv} · 🛡️ 城代Lv.${capLv}（強固な防衛拠点！）` : `${displayName} (T${nodeTier}) — 🏯 Walls Lv.${fortLv} · 🛡️ Guard Captain Lv.${capLv} Stronghold!`)
                                            : isEnemyBaseHere
                                                ? (isJa ? `${displayName} (★${nodeTier}) — 🏯${getFactionLabel(status, 'ja')}の本陣（ここから1マス侵攻）` : `${displayName} (T${nodeTier}) — 🏯 ${getFactionLabel(status, 'en')} Base (1-node reach)`)
                                                : status === 'rogue'
                                                    ? (isJa ? `${displayName} — 🏴‍☠️山賊占拠 Lv.${rogueLv}` : `${displayName} — 🏴‍☠️ Rogue Sanzoku Lv.${rogueLv}`)
                                                    : nodeFit
                                                        ? `${displayName} (${isJa ? `★${nodeTier}` : `T${nodeTier}`}) — ${nodeFit.label} (${nodeFit.powerDeltaPct >= 0 ? '+' : ''}${nodeFit.powerDeltaPct}%)`
                                                        : `${displayName} (${isJa ? `★${nodeTier}` : `T${nodeTier}`})`}
                                    className={`relative z-10 rounded-full border-2 ${isCompactMap ? "before:content-[''] before:absolute before:-inset-1.5" : ''} ${ownedStrongholdCls} ${isSelected ? 'border-white scale-115 shadow-[0_0_18px_rgba(255,255,255,0.9)]' : 'shadow-lg'} ${isGeneralHere ? 'ring-2 sm:ring-4 ring-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.7)]' : isEnemyBaseHere ? 'ring-2 ring-white/80' : wasJustCapturedByRival ? 'ring-2 sm:ring-4 ring-pink-400 animate-bounce' : isAdjacent ? (nodeFit?.rating === 'STRONG' ? 'ring-2 ring-emerald-300 animate-pulse' : nodeFit?.rating === 'WEAK' ? 'ring-2 ring-rose-400/90' : 'ring-2 ring-yellow-300/90 animate-pulse') : isMovableOwned ? 'ring-1 ring-amber-300/75' : (!isSelectingStart && status !== 'owned' ? 'opacity-80' : '')} hover:scale-110 transition-all duration-200 flex items-center justify-center`}
                                >
                                    {status === 'owned' && (isGeneralHere
                                        ? <Crown size={Math.max(9, Math.round(nodeDiameter * 0.42))} className="text-amber-200 drop-shadow-md" />
                                        : fortLv >= 1
                                            ? <Castle size={Math.max(10, Math.round(nodeDiameter * 0.44))} className={`${fortLv >= 3 ? 'text-amber-200' : 'text-white'} drop-shadow-md`} />
                                            : capLv >= 2
                                                ? <Shield size={Math.max(9, Math.round(nodeDiameter * 0.42))} className={`${capLv >= 7 ? 'text-amber-200' : capLv >= 4 ? 'text-emerald-100' : 'text-sky-100'} drop-shadow-md`} />
                                                : <Flag size={Math.max(8, Math.round(nodeDiameter * 0.36))} className="text-white drop-shadow-md" />)}
                                    {status === 'rogue' && <Skull size={Math.max(9, Math.round(nodeDiameter * 0.4))} className="text-orange-200 drop-shadow-md" />}
                                    {status === 'revolting' && <Activity size={isCompactMap ? 10 : 15} className="text-black drop-shadow-md" />}
                                    {status !== 'owned' && status !== 'revolting' && status !== 'rogue' && (isEnemyBaseHere ? <Crown size={Math.max(8, Math.round(nodeDiameter * 0.38))} className="text-yellow-200 drop-shadow-md" /> : <Sword size={Math.max(8, Math.round(nodeDiameter * 0.36))} className="text-white drop-shadow-md" />)}

                                    {status === 'rogue' ? (
                                        <div className={`absolute bg-orange-950/95 rounded-full border border-orange-300 font-black text-orange-200 leading-none ${isCompactMap ? '-top-1 -right-1.5 px-0.5 py-[1px] text-[6.5px]' : '-top-1.5 -right-2 px-1 text-[8px]'}`}>
                                            Lv{rogueLv}
                                        </div>
                                    ) : status !== 'owned' ? (
                                        <div className={`absolute bg-slate-950/95 rounded-full border border-slate-500 font-bold text-amber-300 leading-none ${isCompactMap ? '-top-1 -right-1 px-0.5 py-[1px] text-[6.5px]' : '-top-1.5 -right-1.5 px-1 text-[9px]'}`}>
                                            {isJa ? `★${nodeTier}` : `T${nodeTier}`}
                                        </div>
                                    ) : (
                                        <div className={`absolute bg-emerald-950 rounded-full border border-emerald-400 font-bold text-emerald-300 leading-none ${isCompactMap ? '-top-1 -right-1 px-0.5 py-[1px] text-[6.5px]' : '-top-1.5 -right-1.5 px-1 text-[8px]'}`}>
                                            {isJa ? `★${nodeTier}` : `T${nodeTier}`}{devTotal > 0 ? `+${devTotal}` : ''}
                                        </div>
                                    )}

                                    {/* Reachable Node Omyo Fit Badge (bottom-right) */}
                                    {nodeFit && (nodeFit.rating === 'STRONG' || nodeFit.rating === 'GOOD' || nodeFit.rating === 'WEAK') && (
                                        <div
                                            className={`absolute rounded-full border font-black shadow-md leading-tight ${isCompactMap ? '-bottom-1 -right-1.5 px-0.5 text-[7px]' : '-bottom-1.5 -right-2 px-1 text-[9px]'} ${nodeFit.rating === 'STRONG'
                                                ? 'bg-emerald-500 border-white text-black'
                                                : nodeFit.rating === 'GOOD'
                                                    ? 'bg-green-700 border-green-300 text-white'
                                                    : 'bg-rose-600 border-rose-200 text-white'
                                                }`}
                                        >
                                            {nodeFit.rating === 'STRONG' ? '🔥' : nodeFit.rating === 'GOOD' ? '▲' : '❄️'}
                                        </div>
                                    )}

                                    {node.id === 'trump_citadel' && status !== 'owned' && (
                                        <div className={`absolute -top-6 left-1/2 -translate-x-1/2 pointer-events-none whitespace-nowrap rounded-full bg-gradient-to-r from-rose-600 via-amber-500 to-cyan-500 text-black font-black border border-white shadow-[0_0_14px_rgba(244,63,94,0.9)] animate-bounce ${isCompactMap ? 'px-1 py-0 text-[7px]' : 'px-2 py-0.5 text-[9px]'}`}>
                                            {isJa ? '🗽 BOSS: トランプ＆ドロイド' : '🗽 BOSS: TRUMP & DROIDS'}
                                        </div>
                                    )}
                                    {status === 'owned' && hasVisualDefenseUpgrade && (
                                        <div
                                            className={`absolute rounded-full border font-black shadow leading-none whitespace-nowrap ${isCompactMap ? '-bottom-1.5 -left-1.5 px-1 py-[1px] text-[6px]' : '-bottom-2 -left-2.5 px-1.5 py-[1px] text-[8px]'} ${fortLv >= 3 || capLv >= 7
                                                ? 'bg-amber-950/95 border-amber-300 text-amber-200'
                                                : fortLv >= 2
                                                    ? 'bg-indigo-950/95 border-cyan-300 text-cyan-200'
                                                    : fortLv >= 1
                                                        ? 'bg-purple-950/95 border-purple-300 text-purple-200'
                                                        : 'bg-sky-950/95 border-sky-300 text-sky-200'}`}
                                        >
                                            {fortLv > 0 ? `🏯${fortLv}` : ''}{fortLv > 0 && capLv >= 2 ? '·' : ''}{capLv >= 2 ? `🛡️${capLv}` : ''}
                                        </div>
                                    )}
                                    {wasJustCapturedByRival && (
                                        <div className={`absolute bg-pink-500 rounded-full border border-white font-black text-white shadow leading-none ${isCompactMap ? '-bottom-1.5 -left-1.5 px-1 py-[1px] text-[6px]' : '-bottom-2 -left-2.5 px-1.5 text-[8px]'}`}>
                                            {isJa ? '制圧！' : 'NEW!'}
                                        </div>
                                    )}
                                    {!wasJustCapturedByRival && truceTurns > 0 && (
                                        <div className={`absolute bg-emerald-700 rounded-full border border-emerald-200 font-black text-white shadow leading-none ${isCompactMap ? '-bottom-1.5 -left-1.5 px-0.5 text-[6px]' : '-bottom-2 -left-2.5 px-1.5 text-[8px]'}`} title={isJa ? `停戦協定：残り${truceTurns}ターン` : `Peace Truce: ${truceTurns} turn(s) left`}>
                                            🕊️{truceTurns}
                                        </div>
                                    )}
                                </button>
                                <div
                                    style={placeLabelTop ? { bottom: `${nodeDiameter + 2}px` } : { top: `${nodeDiameter + 1}px` }}
                                    className={`absolute ${labelAlignCls} whitespace-nowrap pointer-events-none`}
                                >
                                    <span className={`inline-block rounded font-bold text-white border backdrop-blur-sm shadow-md leading-tight ${isCompactMap ? 'px-1 py-[0.5px] text-[7px] tracking-normal' : 'px-1.5 py-0.5 text-[9px] tracking-wider'} ${isGeneralHere ? 'bg-amber-900/95 border-amber-300 text-amber-100' : setupRivalTag ? `${setupRivalTag.cls} text-white` : isAdjacent ? 'bg-amber-950/90 border-amber-400/70' : 'bg-slate-950/85 border-slate-700/90'}`}>
                                        {mapLabel}{setupRivalTag ? (isJa ? `・${setupRivalTag.label}` : ` · ${setupRivalTag.label}`) : ''}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* PRE-TAP HOME CASTLE GUIDE & T1–T7 EXPLAINER (Mobile below map so zero empty void!) */}
                {isSelectingStart && !selectedNode && (() => {
                    const tieredNodes = MAP_NODES.map(n => ({ node: n, tier: getEffectiveTier(n) }));
                    const starterPick = tieredNodes.find(x => x.node.id === 'yamashiro' && x.tier <= 2)
                        || tieredNodes.filter(x => x.tier <= 2).sort((a, b) => a.tier - b.tier)[0]
                        || tieredNodes[0];
                    const balancedPick = tieredNodes.filter(x => x.tier >= 3 && x.tier <= 4 && !['kai', 'echizen', 'sagami'].includes(x.node.id))[0]
                        || tieredNodes.filter(x => x.tier >= 3 && x.tier <= 4)[0];
                    const fortressPick = tieredNodes.filter(x => x.tier >= 5).sort((a, b) => b.tier - a.tier)[0];
                    const quickPicks = [
                        starterPick && { ...starterPick, tag: isJa ? '初心者おすすめ' : 'Easy Start', tagCls: 'text-emerald-300 bg-emerald-950/80 border-emerald-500/40' },
                        balancedPick && { ...balancedPick, tag: isJa ? 'バランス型' : 'Balanced', tagCls: 'text-amber-300 bg-amber-950/80 border-amber-500/40' },
                        fortressPick && { ...fortressPick, tag: isJa ? '大要塞ボーナス' : 'Rich Fortress', tagCls: 'text-rose-300 bg-rose-950/80 border-rose-500/40' }
                    ].filter(Boolean);

                    return (
                        <div className="lg:hidden w-full max-w-[920px] mt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2.5">
                            {/* T1–T7 Visual Circle Scale Guide */}
                            <div className="bg-slate-950/90 border border-amber-500/40 rounded-2xl p-3 space-y-2 shadow-lg">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="text-xs font-black text-amber-300">
                                        {isJa ? '🏯 城格（★1〜★7）の見方' : '🏯 Castle Tiers (T1–T7) Guide'}
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-bold">
                                        {isJa ? '円の大きさ＝城格' : 'Bigger circle = Higher Tier'}
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                                    <div className="bg-slate-900/90 border border-emerald-500/35 rounded-xl p-2 flex flex-col items-center text-center gap-1">
                                        <div className="h-7 flex items-center justify-center">
                                            <span className="w-4 h-4 rounded-full bg-red-700/90 border-2 border-red-400 inline-flex items-center justify-center text-[7px] font-black text-amber-200">
                                                {isJa ? '1' : 'T1'}
                                            </span>
                                        </div>
                                        <div className="font-black text-emerald-300 leading-tight">{isJa ? '★1〜★2 安定' : 'T1–T2 Starter'}</div>
                                        <div className="text-[9px] text-slate-300 leading-tight">
                                            {isJa ? '周辺が穏やかで広げやすい' : 'Gentler neighbors, easy opening'}
                                        </div>
                                    </div>
                                    <div className="bg-slate-900/90 border border-amber-500/35 rounded-xl p-2 flex flex-col items-center text-center gap-1">
                                        <div className="h-7 flex items-center justify-center">
                                            <span className="w-5 h-5 rounded-full bg-red-700/90 border-2 border-amber-300 inline-flex items-center justify-center text-[7px] font-black text-amber-200">
                                                {isJa ? '4' : 'T4'}
                                            </span>
                                        </div>
                                        <div className="font-black text-amber-300 leading-tight">{isJa ? '★3〜★4 中堅' : 'T3–T4 Balanced'}</div>
                                        <div className="text-[9px] text-slate-300 leading-tight">
                                            {isJa ? '初期軍資金＋成長収入あり' : 'Extra start 🪙/🍚 & solid yield'}
                                        </div>
                                    </div>
                                    <div className="bg-slate-900/90 border border-rose-500/40 rounded-xl p-2 flex flex-col items-center text-center gap-1">
                                        <div className="h-7 flex items-center justify-center">
                                            <span className="w-7 h-7 rounded-full bg-red-700/90 border-2 border-rose-300 inline-flex items-center justify-center text-[8px] font-black text-amber-200">
                                                {isJa ? '7' : 'T7'}
                                            </span>
                                        </div>
                                        <div className="font-black text-rose-300 leading-tight">{isJa ? '★5〜★7 大要塞' : 'T5–T7 Fortress'}</div>
                                        <div className="text-[9px] text-slate-300 leading-tight">
                                            {isJa ? '城代Lv.2＆長期領有で大増収' : 'Captain Lv.2 & huge growth'}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-white/10 text-[10px] text-slate-300">
                                    <span className="font-bold text-slate-400">{isJa ? '三大名の本拠：' : 'Rival Clans:'}</span>
                                    <div className="flex items-center gap-2 font-bold">
                                        <span className="text-amber-300">● {isJa ? '武田' : 'Takeda'}</span>
                                        <span className="text-cyan-300">● {isJa ? '上杉' : 'Uesugi'}</span>
                                        <span className="text-purple-300">● {isJa ? '北条' : 'Hojo'}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Quick-Pick Starting Castles */}
                            <div className="space-y-1.5">
                                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
                                    {isJa ? '👆 マップ上の城をタップ、またはおすすめから選択' : '👆 Tap any castle above, or quick-pick:'}
                                </div>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {quickPicks.map(p => (
                                        <button
                                            key={p.node.id}
                                            onClick={() => { triggerSound('click'); handleNodeClick(p.node); }}
                                            className="bg-slate-800/95 hover:bg-slate-700 active:scale-[0.98] border border-slate-600 hover:border-amber-400 rounded-xl p-2 text-left transition-all flex flex-col justify-between gap-1"
                                        >
                                            <div className="flex items-center justify-between gap-1">
                                                <span className={`px-1 py-0.5 rounded border text-[8px] font-black ${p.tagCls}`}>
                                                    {p.tag}
                                                </span>
                                                <span className="text-[9px] font-mono font-black text-amber-300">
                                                    {isJa ? `★${p.tier}` : `T${p.tier}`}
                                                </span>
                                            </div>
                                            <div className="text-xs font-black text-white truncate">
                                                {getShortProvinceName(p.node, language)}
                                            </div>
                                            <div className="text-[9px] font-mono text-slate-300">
                                                {p.tier > 1 ? `+${(p.tier - 1) * 12}🪙 +${(p.tier - 1) * 18}🍚` : (isJa ? '基本軍資金' : 'Standard')}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    );
                })()}
            </div>

            {/* SIDEBAR PANEL */}
            {selectedNode && (() => {
                const liveStatus = isSelectingStart ? 'select' : getNodeStatus(selectedNode.id);
                const liveNode = { ...selectedNode, status: liveStatus };
                const factionInfo = FACTION_META[liveStatus] || FACTION_META.hostile;
                const isAdjacent = !isSelectingStart && liveStatus !== 'owned' && isAdjacentToOwnedTerritory(liveNode);
                const invasionCosts = getInvasionCosts(liveNode);
                const peacefulCosts = getPeacefulInviteCosts(liveNode);
                const winChance = getAutoResolveChance(liveNode, hasOmyoji);
                const hasFullSquad = placedUnits && placedUnits.length >= 5;
                const trainCost = getCaptainTrainCost();
                const regionOmyo = REGION_OMYO_AFFINITY[liveNode.region];
                const fieldFit = evaluateSquadFieldFit(placedUnits, omyoState?.currentReturns || {}, liveNode.region, language);
                const dev = conquest.provinceDev?.[liveNode.id] || { farms: 0, markets: 0, forts: 0 };
                const clanDip = liveStatus.startsWith('ai_') ? (conquest.diplomacy?.[liveStatus] || { goodwill: 10, truceTurns: 0 }) : null;
                const pName = getProvinceName(liveNode, language);
                const rName = getRegionName(liveNode.region, language);

                return (
                    <>
                    {/* Mobile tap-outside backdrop for bottom sheet */}
                    <div
                        className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                        onClick={() => setSelectedNode(null)}
                    />
                    <div className="fixed inset-x-0 bottom-0 max-h-[68dvh] rounded-t-2xl border-t-2 border-amber-400/70 z-40 lg:static lg:inset-auto lg:w-[330px] lg:max-h-none lg:rounded-none lg:border-t-0 lg:border-l lg:border-white/15 shrink-0 bg-slate-900/98 p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-md overflow-y-auto">
                        {/* Mobile Bottom-Sheet Drag Pill */}
                        <div className="lg:hidden flex justify-center mb-2">
                            <div className="w-10 h-1 rounded-full bg-slate-600" />
                        </div>
                        <div className="flex items-center justify-between mb-1">
                            <h2 className="text-lg font-bold text-white">{pName}</h2>
                            <button
                                onClick={() => setSelectedNode(null)}
                                className="text-gray-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
                                title={isJa ? '閉じる' : 'Close Panel'}
                            >
                                ✕
                            </button>
                        </div>
                        <div className={`text-xs mb-4 uppercase tracking-wider font-bold ${isSelectingStart ? 'text-amber-400' : factionInfo.badge}`}>
                            {isSelectingStart ? (isJa ? '本拠地候補' : 'Potential Capital') : getFactionLabel(liveStatus, language)} · {rName} · {isJa ? `城格★${getEffectiveTier(liveNode)}` : `Tier ${getEffectiveTier(liveNode)}`}
                            {liveStatus === 'rogue' && ` · 🏴‍☠️ Lv.${conquest.rogueLevels?.[liveNode.id] || getEffectiveTier(liveNode)}`}
                        </div>

                        <div className="space-y-3">
                            {/* Prominent Team Omyo Matchup Card (Hidden completely until Omyo-ji unlocks!) */}
                            {!isSelectingStart && liveStatus !== 'owned' && hasFullSquad && (hasOmyoji || omyojiUnlocked) ? (!hasOmyoji ? (
                                <div className="p-3.5 rounded-xl space-y-2 bg-gradient-to-br from-purple-950/95 via-indigo-950/90 to-slate-900 border-2 border-amber-400/75 shadow-[0_0_18px_rgba(251,191,36,0.2)]">
                                    <div className="text-xs font-black text-amber-200 flex items-center gap-1.5">
                                        <span>🔮</span> {isJa ? '陰陽師の招聘が可能！' : 'Omyo-ji Ready to Recruit!'}
                                    </div>
                                    <p className="text-[11px] text-slate-200 leading-snug">
                                        {isJa ? '陰陽師を招くと、この戦場の陰陽と部隊相性を出陣前に見抜けます。' : 'Hire an Omyo-ji to foresee this battlefield’s Omyo buffs & squad fit before marching.'}
                                    </p>
                                    <button
                                        onClick={handleClickRecruitOmyoji}
                                        disabled={!canAffordOmyoji}
                                        className={`w-full py-2 px-3 rounded-lg font-black text-xs flex items-center justify-center gap-1.5 transition-all ${canAffordOmyoji
                                            ? 'bg-gradient-to-r from-amber-400 to-purple-400 hover:from-amber-300 hover:to-purple-300 text-black shadow-lg'
                                            : 'bg-slate-800 border border-purple-500/40 text-purple-300 cursor-not-allowed'}`}
                                    >
                                        🔮 {isJa ? '陰陽師を招聘して看破（70🪙＋1🍵）' : 'Recruit Omyo-ji to Foresee (70🪙 + 1🍵)'}
                                    </button>
                                </div>
                            ) : (() => {
                                const nodeRanked = FACTORS
                                    .map(f => ({ key: f, val: parseFloat(fieldFit.effectiveReturns?.[f] || 0), info: getElementInfo(f, language) }))
                                    .sort((a, b) => b.val - a.val);
                                const nodeTop = nodeRanked.filter(f => f.val >= 0.01).slice(0, 2);
                                const nodeLow = nodeRanked.filter(f => f.val <= -0.01).slice(-2).reverse();

                                const cardStyle = fieldFit.rating === 'STRONG'
                                    ? 'bg-gradient-to-br from-emerald-950/95 via-emerald-900/65 to-slate-900 border-2 border-emerald-400 shadow-[0_0_22px_rgba(16,185,129,0.28)]'
                                    : fieldFit.rating === 'GOOD'
                                        ? 'bg-gradient-to-br from-green-950/90 to-slate-900 border-2 border-green-400/70 shadow-[0_0_14px_rgba(34,197,94,0.18)]'
                                        : fieldFit.rating === 'WEAK'
                                            ? 'bg-gradient-to-br from-red-950/95 via-rose-950/75 to-slate-900 border-2 border-rose-400 shadow-[0_0_22px_rgba(244,63,94,0.32)]'
                                            : 'bg-indigo-950/75 border border-indigo-400/60';

                                const headline = fieldFit.rating === 'STRONG'
                                    ? (isJa ? '🔥 陰陽大吉！絶好の攻め時！' : '🔥 GREAT OMYO FIT! Prime Attack!')
                                    : fieldFit.rating === 'GOOD'
                                        ? (isJa ? '✨ 陰陽有利！自軍に追い風' : '✨ FAVORABLE OMYO! Squad Edge!')
                                        : fieldFit.rating === 'WEAK'
                                            ? (isJa ? '⚠️ 陰陽不利！部隊相性に注意' : '⚠️ OMYO HEADWIND! Bad Matchup!')
                                            : (isJa ? '⚖️ 陰陽互角・実力勝負の戦場' : '⚖️ BALANCED OMYO Battlefield');

                                const deltaPillCls = fieldFit.powerDeltaPct >= 15
                                    ? 'bg-emerald-500 text-black'
                                    : fieldFit.powerDeltaPct > 0
                                        ? 'bg-green-700 text-white'
                                        : fieldFit.powerDeltaPct <= -8
                                            ? 'bg-rose-600 text-white'
                                            : 'bg-slate-700 text-slate-100';

                                return (
                                    <div className={`p-2.5 rounded-xl space-y-2 ${cardStyle}`}>
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className={`text-xs font-black leading-tight truncate ${fieldFit.rating === 'STRONG' ? 'text-emerald-300' : fieldFit.rating === 'GOOD' ? 'text-green-300' : fieldFit.rating === 'WEAK' ? 'text-rose-300' : 'text-indigo-200'}`}>
                                                    {headline}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <span className={`px-1.5 py-0.5 rounded-md text-[11px] font-black font-mono shadow ${deltaPillCls}`}>
                                                    ☯️ {fieldFit.powerDeltaPct >= 0 ? '+' : ''}{fieldFit.powerDeltaPct}%
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowOmyoDetails(v => !v)}
                                                    className="px-1.5 py-0.5 rounded bg-black/40 hover:bg-black/60 border border-white/20 text-[10px] font-bold text-slate-200"
                                                >
                                                    {showOmyoDetails ? (isJa ? '閉じる▲' : 'Hide ▲') : (isJa ? '詳細▾' : 'Details ▾')}
                                                </button>
                                            </div>
                                        </div>

                                        {showOmyoDetails && (
                                            <div className="space-y-2 pt-1 border-t border-white/10">
                                                {/* Combined Season + Region Node Elements */}
                                                <div className="flex flex-wrap gap-1 text-[10px]">
                                                    {nodeTop.map(f => (
                                                        <span key={f.key} className="px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-500/50 text-emerald-200 font-bold">
                                                            🔥{f.info.icon}{f.info.short} +{(f.val * 100).toFixed(0)}%
                                                        </span>
                                                    ))}
                                                    {nodeLow.map(f => (
                                                        <span key={f.key} className="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-500/45 text-rose-200 font-bold">
                                                            ❄️{f.info.icon}{f.info.short} {(f.val * 100).toFixed(0)}%
                                                        </span>
                                                    ))}
                                                </div>

                                                {/* 5-Hero Individual Omyo Fit Preview Strip */}
                                                <div className="grid grid-cols-5 gap-1">
                                                    {placedUnits.slice(0, 5).map((u, idx) => {
                                                        const hf = fieldFit.heroFits?.[idx];
                                                        const role = u.role || CHARACTERS[u.mbti]?.role || 'Duelist';
                                                        const heroCls = hf?.rating === 'STRONG'
                                                            ? 'bg-emerald-900/75 border-emerald-400 text-emerald-200'
                                                            : hf?.rating === 'GOOD'
                                                                ? 'bg-green-950/80 border-green-500/60 text-green-200'
                                                                : hf?.rating === 'WEAK'
                                                                    ? 'bg-rose-950/85 border-rose-400/75 text-rose-200'
                                                                    : 'bg-slate-800/80 border-slate-600 text-slate-300';
                                                        return (
                                                            <div
                                                                key={`${u.mbti}-${idx}`}
                                                                className={`rounded-lg border p-1 flex flex-col items-center text-center ${heroCls}`}
                                                                title={`${getHeroName(u.mbti, language)}: HP ${hf?.mods?.hp >= 0 ? '+' : ''}${hf?.mods?.hp || 0}, ATK ${hf?.mods?.atk >= 0 ? '+' : ''}${hf?.mods?.atk || 0}, DEF ${hf?.mods?.def >= 0 ? '+' : ''}${hf?.mods?.def || 0}, SPD ${hf?.mods?.spd >= 0 ? '+' : ''}${hf?.mods?.spd || 0}`}
                                                            >
                                                                <SamuraiSprite role={role} heroKey={u.mbti} isPlayer={true} size={26} />
                                                                <span className="text-[9px] font-bold text-white truncate w-full leading-tight mt-0.5">
                                                                    {getShortHeroName(u.mbti, u.name, language)}
                                                                </span>
                                                                <span className="text-[9px] font-black font-mono leading-tight">
                                                                    {hf?.rating === 'STRONG' ? '🔥' : hf?.rating === 'WEAK' ? '❄️' : ''}{hf?.topDelta || '±0'}
                                                                </span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>

                                                {regionOmyo && (
                                                    <div className="text-[10px] text-slate-300 leading-snug">
                                                        {getKidRegionDesc(liveNode.region, language) || (isJa ? regionOmyo.jaDesc : regionOmyo.desc)}
                                                    </div>
                                                )}

                                                {startRecruit && fieldFit.rating !== 'WEAK' && (
                                                    <button
                                                        onClick={() => { triggerSound('click'); startRecruit(); }}
                                                        className="text-[10px] text-amber-300/90 hover:text-amber-200 underline"
                                                    >
                                                        {isJa ? '部隊編成を調整する →' : 'Adjust squad in War Council →'}
                                                    </button>
                                                )}
                                            </div>
                                        )}

                                        {startRecruit && fieldFit.rating === 'WEAK' && (
                                            <button
                                                onClick={() => { triggerSound('click'); startRecruit(); }}
                                                className="w-full py-1.5 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-black text-xs flex items-center justify-center gap-1.5 shadow transition-colors"
                                            >
                                                🔄 {isJa ? '陰陽に合わせて編成を見直す →' : 'Swap Squad for Better Omyo Fit →'}
                                            </button>
                                        )}
                                    </div>
                                );
                            })()) : hasOmyoji && regionOmyo && !isSelectingStart && (
                                <div className="bg-indigo-950/60 p-3 rounded-lg border border-indigo-500/40 text-xs">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="font-bold text-indigo-300">{isJa ? '🌤️ この土地の気配' : '🌤️ Region Weather'}</span>
                                    </div>
                                    <div className="text-slate-200 text-[11px]">{getKidRegionDesc(liveNode.region, language) || (isJa ? regionOmyo.jaDesc : regionOmyo.desc)}</div>
                                </div>
                            )}

                            {isSelectingStart ? (() => {
                                const sTier = getEffectiveTier(liveNode);
                                const bGold = Math.max(0, sTier - 1) * 12;
                                const bKoku = Math.max(0, sTier - 1) * 18;
                                return (
                                    <div className="space-y-4">
                                        <div className="text-amber-200 text-sm">
                                            {isJa ? (
                                                <><b className="text-white">{pName}</b>を本拠地にします。★1〜2は周囲が穏やかで進めやすく、★4〜7の大要塞は初期軍資金が豊かで長く治めるほど増収します。</>
                                            ) : (
                                                <>Make <b className="text-white">{pName}</b> your home castle! Tier 1–2 castles offer friendly neighbors, while Tier 4–7 fortresses start richer and grow huge resources over time!</>
                                            )}
                                        </div>
                                        {sTier >= 2 && (
                                            <div className="bg-amber-950/70 border border-amber-400/50 rounded-xl p-2.5 text-xs text-amber-100 space-y-1">
                                                <div className="font-black text-amber-300">
                                                    {isJa ? `🏯 要塞開始ボーナス（城格★${sTier}）` : `🏯 Capital Treasury Bonus (Tier ${sTier})`}
                                                </div>
                                                <div className="flex flex-wrap gap-2 font-mono font-bold">
                                                    <span className="text-yellow-300">+{bGold}🪙</span>
                                                    <span className="text-blue-300">+{bKoku}🍚</span>
                                                    {sTier >= 5 && (
                                                        <span className="text-emerald-300">{isJa ? '🛡️城代Lv.2開始' : '🛡️Captain Lv.2'}</span>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                        {(['kai', 'echizen', 'sagami'].includes(liveNode.id)) && (
                                            <div className="bg-slate-800/90 border border-cyan-500/40 rounded-xl px-3 py-2 text-[11px] text-cyan-200">
                                                {liveNode.id === 'kai'
                                                    ? (isJa ? '※ 甲斐を選ぶと武田家は信濃から開始します。' : 'Note: Starting in Kai relocates Takeda Clan next door to Shinano.')
                                                    : liveNode.id === 'echizen'
                                                        ? (isJa ? '※ 越前を選ぶと上杉家は上野から開始します。' : 'Note: Starting in Echizen relocates Uesugi Clan to Kozuke.')
                                                        : (isJa ? '※ 相模を選ぶと北条家は武蔵から開始します。' : 'Note: Starting in Sagami relocates Hojo Clan next door to Musashi.')}
                                            </div>
                                        )}
                                        <button
                                            onClick={() => { triggerSound('click'); handleConfirmStart(); }}
                                            className="w-full bg-amber-500 hover:bg-amber-400 text-black font-black py-3 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-900/50">
                                            <Flag size={18} /> {isJa ? 'ここを本拠地に決定' : 'Pick This Home Castle!'}
                                        </button>
                                    </div>
                                );
                            })() : liveStatus === 'owned' ? (() => {
                                const isGeneralHere = liveNode.id === generalNodeId;
                                const nodeTier = getEffectiveTier(liveNode);
                                const heldTurns = conquest.ownedTenure?.[liveNode.id] || 1;
                                const tenureYield = getProvinceTenureYield(nodeTier, heldTurns);
                                const nextYield = getProvinceTenureYield(nodeTier, heldTurns + 1);
                                const capLv = conquest.captainLevel || 1;
                                const hasRogueRisk = !isGeneralHere && ownedCount > 1 && capLv < 4 && (dev.forts || 0) < 2;

                                return (
                                <div className="space-y-3">
                                    {/* Main General Station Status / Relocate Action */}
                                    {isGeneralHere ? (
                                        <div className="bg-gradient-to-r from-amber-950/90 to-emerald-950/70 border-2 border-amber-400/80 rounded-xl p-2.5 text-xs space-y-1">
                                            <div className="font-black text-amber-300 flex items-center gap-1.5">
                                                <Crown size={14} /> {isJa ? '👑 大将駐屯中（本陣）' : '👑 Main General Stationed Here'}
                                            </div>
                                            <div className="text-[10px] text-amber-100/90">
                                                {isJa ? '山賊化なし · 直接防衛OK' : 'Safe from revolts · Direct squad defense'}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="bg-slate-800/90 border border-amber-500/45 rounded-xl p-2.5 text-xs space-y-2">
                                            <div className="text-[11px] text-amber-200 font-bold">
                                                {isJa
                                                    ? `📍 大将は「${getProvinceName(generalNodeId, 'ja')}」に駐屯中・城代が防衛`
                                                    : `📍 General away (${getProvinceName(generalNodeId, 'en')}) · Captain defends`}
                                            </div>
                                            {hasRogueRisk && (
                                                <div className="bg-orange-950/85 border border-orange-400/70 rounded-lg px-2 py-1 text-[10px] text-orange-200 font-bold">
                                                    {isJa ? `⚠️ 城代Lv.${capLv} — 山賊蜂起の恐れあり（Lv.4以上で安全）` : `⚠️ Captain Lv.${capLv} — Rogue risk (safe at Lv.4+)`}
                                                </div>
                                            )}
                                            {(() => {
                                                const canMoveHere = isAdjacentToBase(liveNode);
                                                return (
                                                    <>
                                                        <button
                                                            disabled={Boolean(pendingInvasion || turnChronicle || !canMoveHere)}
                                                            onClick={() => triggerTurnEnd({ generalMoveTo: liveNode.id })}
                                                            className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-black font-black py-2 px-3 rounded-lg text-xs flex items-center justify-center gap-1.5 shadow transition-colors"
                                                        >
                                                            {canMoveHere
                                                                ? (isJa ? '🐎 本陣をここへ移す（1マス移動・1T）' : '🐎 Move Base Here (1 Node · 1 Turn)')
                                                                : (isJa ? `🔒 本陣（${getShortProvinceName(generalNodeId, 'ja')}）から隣接1マスのみ移動可` : `🔒 Must be 1 node from Base (${getShortProvinceName(generalNodeId, 'en')})`)}
                                                        </button>
                                                    </>
                                                );
                                            })()}
                                        </div>
                                    )}

                                    {/* Tier × Tenure Growing Prosperity Card */}
                                    <div className="bg-emerald-950/55 border border-emerald-400/50 rounded-xl p-2.5 text-xs space-y-1">
                                        <div className="flex items-center justify-between font-black text-emerald-300">
                                            <span>{isJa ? `📈 領有成長（★${nodeTier}）` : `📈 Tier ${nodeTier} Growth`}</span>
                                            <span className="font-mono text-amber-300">{isJa ? `領有${heldTurns}ターン目` : `T${heldTurns}`}</span>
                                        </div>
                                        <div className="flex items-center justify-between text-[11px] text-slate-200 font-mono">
                                            <span><b className="text-blue-300">+{tenureYield.koku}🍚</b> <b className="text-yellow-300">+{tenureYield.gold}🪙</b> <b className="text-pink-300">+{tenureYield.prestige}✨</b></span>
                                            {heldTurns < 8 && (
                                                <span className="text-[10px] text-emerald-300">→ +{nextYield.koku}🍚 +{nextYield.gold}🪙</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Visual Stronghold & Guard Captain Defense Card */}
                                    {(() => {
                                        const curFort = dev.forts || 0;
                                        const curCap = conquest.captainLevel || 1;
                                        const tierTitle = curFort >= 3
                                            ? (isJa ? '🏯 金城湯池・大天守要塞' : '🏯 Imperial Grand Citadel')
                                            : curFort === 2
                                                ? (isJa ? '🏰 二重石垣・堅城' : '🏰 Reinforced Twin-Wall Keep')
                                                : curFort === 1
                                                    ? (isJa ? '🛡️ 石垣整備・城砦' : '🛡️ Stone-Walled Fortress')
                                                    : curCap >= 4
                                                        ? (isJa ? '🛡️ 精鋭城代・守備拠点' : '🛡️ Elite Captain Garrison')
                                                        : curCap >= 2
                                                            ? (isJa ? '🛡️ 城代配置・防衛拠点' : '🛡️ Guarded Outpost')
                                                            : (isJa ? '🚩 領地拠点（未強化）' : '🚩 Frontier Outpost');
                                        return (
                                            <div data-guide="stronghold-card" className={`rounded-xl p-2.5 border flex items-center gap-3 ${curFort >= 3 ? 'bg-gradient-to-r from-amber-950/80 via-emerald-950/80 to-purple-950/80 border-amber-400/70' : curFort >= 1 || curCap >= 4 ? 'bg-gradient-to-r from-emerald-950/80 to-indigo-950/80 border-cyan-400/50' : 'bg-slate-800/75 border-slate-700'}`}>
                                                <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                        <FortressBastionSvg fortLv={curFort} captainLv={curCap} size={56} />
                                                    </div>
                                                    <div className={`relative z-10 w-8 h-8 rounded-full border-2 flex items-center justify-center ${curFort >= 3 ? 'bg-gradient-to-br from-amber-500 via-emerald-600 to-purple-800 border-amber-200' : curFort >= 1 ? 'bg-gradient-to-br from-emerald-500 to-indigo-700 border-cyan-200' : curCap >= 2 ? 'bg-gradient-to-br from-emerald-600 to-blue-700 border-sky-200' : 'bg-green-700 border-green-300'}`}>
                                                        {curFort >= 1 ? <Castle size={16} className={curFort >= 3 ? 'text-amber-200' : 'text-white'} /> : curCap >= 2 ? <Shield size={15} className="text-sky-100" /> : <Flag size={14} className="text-white" />}
                                                    </div>
                                                </div>
                                                <div className="min-w-0 flex-1 space-y-1">
                                                    <div className="text-xs font-black text-white truncate">{tierTitle}</div>
                                                    <div className="flex flex-wrap gap-1 text-[10px] font-bold">
                                                        <span className="px-1.5 py-0.5 rounded bg-purple-950/90 border border-purple-400/50 text-purple-200">
                                                            🏯 {isJa ? `城砦Lv.${curFort}` : `Walls Lv.${curFort}`}
                                                        </span>
                                                        <span className="px-1.5 py-0.5 rounded bg-blue-950/90 border border-sky-400/50 text-sky-200">
                                                            🛡️ {isJa ? `城代Lv.${curCap}` : `Captain Lv.${curCap}`}
                                                        </span>
                                                        {curFort >= 2 && (
                                                            <span className="px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/60 text-emerald-300">
                                                                ✅ {isJa ? '奇襲防止' : 'Flank-Proof'}
                                                            </span>
                                                        )}
                                                        {curCap >= 4 && (
                                                            <span className="px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-400/60 text-amber-200">
                                                                ✅ {isJa ? '山賊防止' : 'Revolt-Proof'}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    {/* Upgrade Town */}
                                    <div className="bg-slate-800/90 p-3 rounded-lg border border-slate-700 space-y-2">
                                        <div className="text-xs font-bold text-amber-300 uppercase">{isJa ? '🏯 領国の内政開発' : '🏯 Upgrade Town'}</div>
                                        <button
                                            onClick={() => handleDevelopProvince(liveNode.id, 'farms')}
                                            disabled={dev.farms >= 3 || resources.gold < 35 * (dev.farms + 1)}
                                            className="w-full bg-emerald-900/50 hover:bg-emerald-800/60 disabled:opacity-45 border border-emerald-500/40 rounded px-3 py-2 text-left flex items-center justify-between text-xs"
                                        >
                                            <span className="flex items-center gap-1.5"><Wheat size={14} className="text-emerald-400" /> {isJa ? `新田開発 Lv.${dev.farms}/3` : `Farms Lv.${dev.farms}/3`} <span className="text-slate-400">(+10🍚)</span></span>
                                            <span className="text-yellow-300 font-mono">{dev.farms >= 3 ? (isJa ? '最大' : 'MAX') : `${35 * (dev.farms + 1)}🪙`}</span>
                                        </button>
                                        <button
                                            onClick={() => handleDevelopProvince(liveNode.id, 'markets')}
                                            disabled={dev.markets >= 3 || resources.gold < 35 * (dev.markets + 1)}
                                            className="w-full bg-yellow-900/40 hover:bg-yellow-800/50 disabled:opacity-45 border border-yellow-500/40 rounded px-3 py-2 text-left flex items-center justify-between text-xs"
                                        >
                                            <span className="flex items-center gap-1.5"><Store size={14} className="text-yellow-400" /> {isJa ? `楽市整備 Lv.${dev.markets}/3` : `Markets Lv.${dev.markets}/3`} <span className="text-slate-400">(+10🪙)</span></span>
                                            <span className="text-yellow-300 font-mono">{dev.markets >= 3 ? (isJa ? '最大' : 'MAX') : `${35 * (dev.markets + 1)}🪙`}</span>
                                        </button>
                                        <button
                                            data-guide="upgrade-forts-btn"
                                            onClick={() => handleDevelopProvince(liveNode.id, 'forts')}
                                            disabled={dev.forts >= 3 || resources.gold < 45 * (dev.forts + 1)}
                                            className="w-full bg-purple-900/40 hover:bg-purple-800/50 disabled:opacity-45 border border-purple-500/40 rounded px-3 py-2 text-left flex items-center justify-between text-xs"
                                        >
                                            <span className="flex items-center gap-1.5"><Castle size={14} className="text-purple-400" /> {isJa ? `城砦強化 Lv.${dev.forts}/3` : `Fortress Lv.${dev.forts}/3`} <span className="text-slate-400">{isJa ? '(防衛＆+2✨)' : '(Def & +2✨)'}</span></span>
                                            <span className="text-yellow-300 font-mono">{dev.forts >= 3 ? (isJa ? '最大' : 'MAX') : `${45 * (dev.forts + 1)}🪙`}</span>
                                        </button>
                                    </div>

                                    {/* All-Clan Guard Captain Training */}
                                    <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700 text-xs text-slate-300 space-y-2">
                                        <div className="font-bold text-purple-300 flex items-center justify-between gap-1">
                                            <span>
                                                {isJa
                                                    ? `🛡️ 全軍の城代 Lv.${conquest.captainLevel || 1}/10（戦力+${((conquest.captainLevel || 1) - 1) * 5}%）`
                                                    : `🛡️ Guard Captain Lv.${conquest.captainLevel || 1}/10 (+${((conquest.captainLevel || 1) - 1) * 5}% PWR)`}
                                            </span>
                                            {captainFatigue > 0 && (
                                                <span className="shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded bg-rose-950 border border-rose-400 text-rose-200 text-[10px] font-black">
                                                    {isJa ? `疲労-${captainFatigue * 8}%` : `Fatigue -${captainFatigue * 8}%`}
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-[10px] text-slate-400">
                                            {isJa ? '大将不在城を防衛・Lv.4以上で山賊防止・勝利時Lv-1消耗' : 'Defends away castles · Lv.4+ stops revolts · -1 Lv on win'}
                                        </div>
                                        <button
                                            data-guide="train-captain-btn"
                                            onClick={handleTrainCaptain}
                                            disabled={(conquest.captainLevel || 1) >= 10 || resources.gold < trainCost}
                                            className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-400 text-white font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors">
                                            <Shield size={16} /> {(conquest.captainLevel || 1) >= 10
                                                ? (isJa ? '城代レベルMAX！' : 'Captain Max Level!')
                                                : resources.gold < trainCost
                                                    ? (isJa ? `あと ${trainCost - resources.gold}🪙 不足` : `Need ${trainCost - resources.gold} more 🪙`)
                                                    : (isJa ? `城代を鍛錬する（${trainCost}🪙）` : `Train Guard Captain (${trainCost}🪙)`)}
                                        </button>
                                    </div>
                                </div>
                                );
                            })() : (
                                <div className="space-y-3">
                                    {/* Rogue Sanzoku Bandits Info Banner */}
                                    {liveStatus === 'rogue' && (
                                        <div className="bg-orange-950/85 border-2 border-orange-400/80 rounded-xl p-3 text-xs space-y-1.5">
                                            <div className="font-black text-orange-300 flex items-center gap-1.5">
                                                <Skull size={15} /> {isJa
                                                    ? `🏴‍☠️ 山賊占拠（山賊部隊 Lv.${conquest.rogueLevels?.[liveNode.id] || getEffectiveTier(liveNode)}）`
                                                    : `🏴‍☠️ Rogue Sanzoku Hideout (Bandits Lv.${conquest.rogueLevels?.[liveNode.id] || getEffectiveTier(liveNode)})`}
                                            </div>
                                            <div className="text-[10px] text-orange-100/90">
                                                {isJa ? '外交不可 — 合戦で討伐して奪還せよ！' : 'No diplomacy — defeat bandits to reclaim!'}
                                            </div>
                                        </div>
                                    )}
                                    {/* Rival Clan Diplomacy Panel */}
                                    {clanDip && (
                                        <div className="bg-slate-800/90 p-3 rounded-lg border border-cyan-500/35 text-xs space-y-2">
                                            <div className="flex justify-between items-center">
                                                <span className="font-bold text-cyan-300">🤝 {getFactionLabel(liveStatus, language)}{isJa ? 'との外交' : ' Diplomacy'}</span>
                                                <span className="font-mono text-green-300">{isJa ? `友好度 ${clanDip.goodwill}/100` : `Goodwill ${clanDip.goodwill}/100`}</span>
                                            </div>
                                            <div className="text-[10px] text-slate-300">
                                                {isJa ? '友好度が高いほど帰順勧告の費用を最大45%軽減' : 'Goodwill cuts Invite cost up to 45%'}
                                            </div>
                                            {clanDip.truceTurns > 0 && (
                                                <div className="text-[11px] text-emerald-300 font-bold">
                                                    {isJa ? `🕊️ 停戦協定中（残り${clanDip.truceTurns}ターン・奇襲なし！）` : `🕊️ Peace Truce Active (${clanDip.truceTurns} turns left — no border raids!)`}
                                                </div>
                                            )}
                                            <button
                                                data-guide="tea-envoy-btn"
                                                onClick={() => handleSendTeaEnvoy(liveStatus)}
                                                disabled={(resources.teaLeaves || 0) < 1 || resources.gold < teaEnvoyGoldCost}
                                                className="w-full bg-teal-700 hover:bg-teal-600 disabled:opacity-45 text-white font-bold py-1.5 rounded text-xs transition-colors"
                                            >
                                                {isJa
                                                    ? `🍵 茶の使者を送る（1🍵+${teaEnvoyGoldCost}🪙 → 友好+25＆${teaEnvoyTruceTurns}ターン停戦）`
                                                    : `🍵 Send Tea Envoy (1🍵 + ${teaEnvoyGoldCost}🪙 → +25 Goodwill & ${teaEnvoyTruceTurns}t Truce)`}
                                            </button>
                                        </div>
                                    )}

                                    {/* Compact Tactical Battle Difficulty & Omyo Analysis Card */}
                                    {hasFullSquad && (() => {
                                        const nodeTier = getEffectiveTier(liveNode);
                                        const enemyScaling = getProvinceEnemyScaling(liveNode, conquest);
                                        const estEnemyLv = enemyScaling.enemyLevel;
                                        const simPrev = simPreviewCache[liveNode.id] || null;
                                        const myAvgLv = placedUnits.reduce((s, u) => s + (heroStats[u.mbti]?.level || 1), 0) / Math.max(1, placedUnits.length);
                                        const lvDiff = myAvgLv - estEnemyLv;
                                        const isCoalition = Boolean(conquest.coalitionActive && liveStatus.startsWith('ai_'));
                                        const isEasyOdds = winChance >= 0.62;
                                        const isHardOdds = winChance < 0.46;

                                        const boxCls = isHardOdds
                                            ? 'bg-rose-950/75 border-rose-400/70'
                                            : isEasyOdds
                                                ? 'bg-emerald-950/60 border-emerald-400/60'
                                                : 'bg-amber-950/60 border-amber-400/60';
                                        const verdictLabel = isHardOdds
                                            ? (isJa ? '🔴 苦戦必至！' : '🔴 HARD BATTLE')
                                            : isEasyOdds
                                                ? (isJa ? '🟢 攻めやすい！' : '🟢 FAVORABLE')
                                                : (isJa ? '🟡 互角・接戦' : '🟡 RISKY / EVEN');

                                        const hintText = (() => {
                                            if (isEasyOdds) return isJa ? '✨ 戦力・条件ともに良好！攻め時だ。' : '✨ Strong odds — great target to capture!';
                                            if (hasOmyoji && fieldFit.rating === 'WEAK') {
                                                return isJa ? '💡 陰陽が不利。編成を見直すか、光る道の城を狙おう。' : '💡 Omyo headwind! Swap squad or follow ✨ lit roads.';
                                            }
                                            if (lvDiff <= -1.5) {
                                                return isJa ? `💡 敵のLvが高い（Lv.${estEnemyLv}）。周辺の城で鍛えるか、帰順勧告を検討しよう。` : `💡 Enemy outlevels you (Lv.${estEnemyLv})! Level up on smaller castles or 🕊️ Invite.`;
                                            }
                                            if (isCoalition) {
                                                return isJa ? '💡 大名包囲網で敵が強化中。城代鍛錬や手動指揮で突破しよう。' : '💡 Coalition buffs this clan — train Captain or fight manually.';
                                            }
                                            if (!hasOmyoji && omyojiUnlocked) {
                                                return isJa ? '💡 陰陽師を招聘すると、出陣前に戦場の有利不利を見抜ける。' : '💡 Recruit the Omyo-ji to foresee battlefield buffs before marching.';
                                            }
                                            return isJa ? '💡 接戦予想。手動指揮で奥義や回復を的確に活かそう。' : '💡 Close match — manual skills & healing can tip the battle!';
                                        })();

                                        return (
                                            <div className={`p-2.5 rounded-xl border text-xs space-y-1.5 ${boxCls}`}>
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-black text-white">{verdictLabel}</span>
                                                    <div className="flex items-center gap-1.5">
                                                        <span className={`font-mono font-black ${isEasyOdds ? 'text-emerald-300' : isHardOdds ? 'text-rose-300' : 'text-amber-300'}`}>
                                                            {hasOmyoji ? `${(winChance * 100).toFixed(0)}%` : `~${(winChance * 100).toFixed(0)}%`}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowCastleStats(v => !v)}
                                                            className="px-1.5 py-0.5 rounded bg-black/40 hover:bg-black/60 border border-white/15 text-[10px] font-bold text-slate-200"
                                                        >
                                                            {showCastleStats ? '▲' : (isJa ? '詳細▾' : 'Stats▾')}
                                                        </button>
                                                    </div>
                                                </div>
                                                {showCastleStats && (
                                                    <>
                                                        <div className="flex flex-wrap gap-1 text-[10px] font-mono font-bold pt-0.5">
                                                            <span className={`px-1.5 py-0.5 rounded bg-black/40 border ${lvDiff <= -1.5 ? 'border-rose-400 text-rose-200' : lvDiff >= 0.5 ? 'border-emerald-400 text-emerald-200' : 'border-slate-600 text-slate-200'}`}>
                                                                ⭐ {isJa ? `平均Lv.${myAvgLv.toFixed(1)} vs 敵Lv.${estEnemyLv}` : `Lv.${myAvgLv.toFixed(1)} vs Lv.${estEnemyLv}`}
                                                            </span>
                                                            {simPrev && (
                                                                <span className={`px-1.5 py-0.5 rounded bg-black/40 border ${simPrev.playerPower >= simPrev.enemyPower ? 'border-emerald-400/70 text-emerald-200' : 'border-rose-400/70 text-rose-200'}`}>
                                                                    ⚔️ {simPrev.playerPower} vs {simPrev.enemyPower}
                                                                </span>
                                                            )}
                                                            {isCoalition && (
                                                                <span className="px-1.5 py-0.5 rounded bg-red-950 border border-red-400 text-red-200">
                                                                    ⚠️ {isJa ? '包囲網' : 'Coalition'}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-[10px] text-slate-100/95 font-medium leading-snug">
                                                            {hintText}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        );
                                    })()}

                                    {isAdjacent ? (
                                        <div className="text-xs text-gray-300 bg-slate-800 p-2 rounded-lg border border-slate-700 flex justify-between">
                                            <span>{isJa ? '出陣：' : 'March: '}<b className={resources.koku >= invasionCosts.koku ? 'text-blue-300' : 'text-red-400'}>{invasionCosts.koku}🍚</b> + <b className={resources.gold >= invasionCosts.gold ? 'text-yellow-400' : 'text-red-400'}>{invasionCosts.gold}🪙</b></span>
                                            <span className="text-slate-400 text-[11px]">{isJa ? `城格★${getEffectiveTier(liveNode)}` : `Tier ${getEffectiveTier(liveNode)}`}</span>
                                        </div>
                                    ) : (
                                        <div className="text-xs text-orange-300 bg-slate-800 p-2 rounded-lg border border-orange-600/70">
                                            {isJa
                                                ? `🔒 本陣（${getShortProvinceName(generalNodeId, 'ja')}）から隣接する1領国のみ出陣可`
                                                : `🔒 Must be 1 node from your Base (${getShortProvinceName(generalNodeId, 'en')})`}
                                        </div>
                                    )}

                                    {/* 3 Province Actions */}
                                    {(() => {
                                        const missingGold = Math.max(0, invasionCosts.gold - resources.gold);
                                        const missingRice = Math.max(0, invasionCosts.koku - resources.koku);
                                        const marchDisabledReason = !isAdjacent
                                            ? (isJa ? `本陣から1マス以内の領国のみ出陣可` : 'Must be 1 node from your Base')
                                            : !hasFullSquad
                                                ? (isJa ? '先に部隊を5名編成してください' : 'Pick 5 heroes in Squad first')
                                                : missingGold > 0 && missingRice > 0
                                                    ? (isJa ? `あと ${missingGold}🪙・${missingRice}🍚 不足` : `Need +${missingGold}🪙 & +${missingRice}🍚`)
                                                    : missingGold > 0
                                                        ? (isJa ? `小判があと ${missingGold}🪙 不足` : `Need ${missingGold} more 🪙 Gold`)
                                                        : missingRice > 0
                                                            ? (isJa ? `兵糧があと ${missingRice}🍚 不足` : `Need ${missingRice} more 🍚 Rice`)
                                                            : null;

                                        const missingSparkles = Math.max(0, peacefulCosts.prestige - (resources.socialCapital || 0));
                                        const missingPeaceGold = Math.max(0, peacefulCosts.gold - resources.gold);
                                        const missingTea = Math.max(0, peacefulCosts.tea - (resources.teaLeaves || 0));
                                        const peaceDisabledReason = isExtraMap
                                            ? (isJa ? '黒船軍団には帰順勧告が通じない' : 'Black Ship & Droids refuse Peaceful Invites!')
                                            : liveStatus === 'rogue'
                                                ? (isJa ? '山賊には帰順勧告が通じない' : 'Sanzoku bandits refuse peaceful invites!')
                                                : !isAdjacent
                                                ? (isJa ? '本陣から1マス以内の領国のみ勧告可' : 'Must be 1 node from your Base')
                                            : missingSparkles > 0
                                                ? (isJa ? `威信があと ${missingSparkles}✨ 不足` : `Need ${missingSparkles} more ✨ Sparkles`)
                                                : missingPeaceGold > 0
                                                    ? (isJa ? `小判があと ${missingPeaceGold}🪙 不足` : `Need ${missingPeaceGold} more 🪙 Gold`)
                                                    : missingTea > 0
                                                        ? (isJa ? `茶葉があと ${missingTea}🍵 不足` : `Need ${missingTea} more 🍵 Tea`)
                                                        : null;

                                        return (
                                            <div className="flex flex-col gap-2.5 w-full">
                                                {/* 1. March to Battle */}
                                                <div className="bg-slate-800/90 p-2 rounded-xl border border-slate-700 space-y-2">
                                                    <div data-guide="battle-mode-toggle" className="flex items-center gap-1 text-[11px]">
                                                        <button
                                                            onClick={() => setBattleMode('manual')}
                                                            className={`flex-1 py-1 rounded-lg font-bold transition-colors ${battleMode === 'manual' ? 'bg-orange-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
                                                        >
                                                            {isJa ? '⚔️ 手動指揮' : '⚔️ Manual'}
                                                        </button>
                                                        <button
                                                            onClick={() => setBattleMode('auto')}
                                                            className={`flex-1 py-1 rounded-lg font-bold transition-colors ${battleMode === 'auto' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
                                                        >
                                                            {isJa ? '🤖 おまかせ' : '🤖 Auto'}
                                                        </button>
                                                    </div>
                                                    <button
                                                        data-guide="march-battle-btn"
                                                        disabled={Boolean(marchDisabledReason)}
                                                        onClick={() => { triggerSound('click'); handleManualInvasion(liveNode, battleMode === 'auto'); }}
                                                        className={`w-full font-black py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm ${!marchDisabledReason
                                                            ? (battleMode === 'auto' ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg' : 'bg-orange-500 hover:bg-orange-400 text-black shadow-lg')
                                                            : 'bg-slate-700 text-slate-300 cursor-not-allowed opacity-70'
                                                            }`}>
                                                        {battleMode === 'auto' ? <Bot size={16} /> : <Sword size={16} />}
                                                        {marchDisabledReason || (battleMode === 'auto'
                                                            ? (isJa ? 'おまかせ合戦へ出陣！' : 'Watch Auto-Battle!')
                                                            : (isJa ? 'いざ出陣！' : 'March to Battle!'))}
                                                        {!marchDisabledReason && hasOmyoji && fieldFit.rating === 'STRONG' && (
                                                            <span className="ml-0.5 px-1.5 py-0.5 rounded bg-black/25 text-[10px] font-black">🔥+{fieldFit.powerDeltaPct}%</span>
                                                        )}
                                                        {!marchDisabledReason && hasOmyoji && fieldFit.rating === 'WEAK' && (
                                                            <span className="ml-0.5 px-1.5 py-0.5 rounded bg-red-950/80 text-rose-200 text-[10px] font-black">⚠️{fieldFit.powerDeltaPct}%</span>
                                                        )}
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
                                                    <Zap size={14} /> {marchDisabledReason
                                                        ? (isJa ? `即決合戦（${marchDisabledReason}）` : `Quick Battle (${marchDisabledReason})`)
                                                        : hasOmyoji
                                                            ? (isJa ? `即決合戦（結果のみ・勝率 ${(winChance * 100).toFixed(0)}%）` : `Quick Battle (${(winChance * 100).toFixed(0)}% Win Chance)`)
                                                            : (isJa ? `即決合戦（結果のみ・勝率目安 ${(winChance * 100).toFixed(0)}%）` : `Quick Battle (~${(winChance * 100).toFixed(0)}% Win Est.)`)}
                                                </button>

                                                {/* 3. Peaceful Invite */}
                                                <button
                                                    data-guide="peaceful-invite-btn"
                                                    disabled={Boolean(peaceDisabledReason)}
                                                    onClick={() => handlePeacefulInvite(liveNode)}
                                                    className={`w-full font-bold py-2.5 px-2 rounded-xl flex flex-col items-center justify-center transition-colors text-xs border ${!peaceDisabledReason
                                                        ? 'bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white border-pink-300/60 shadow-lg'
                                                        : 'bg-slate-800 cursor-not-allowed text-slate-300 border-slate-700'
                                                        }`}>
                                                    <span className="flex items-center gap-1.5">
                                                        <HeartHandshake size={15} /> {isJa ? '帰順勧告' : 'Peaceful Invite'} ({peacefulCosts.prestige}✨ · {peacefulCosts.gold}🪙{peacefulCosts.tea ? ` · ${peacefulCosts.tea}🍵` : ''})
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
                    </>
                );
            })()}

            {/* DESKTOP HOME CASTLE T1–T7 GUIDE SIDEBAR when no castle is selected yet */}
            {isSelectingStart && !selectedNode && (() => {
                const tieredNodes = MAP_NODES.map(n => ({ node: n, tier: getEffectiveTier(n) }));
                const starterPick = tieredNodes.find(x => x.node.id === 'yamashiro' && x.tier <= 2)
                    || tieredNodes.filter(x => x.tier <= 2).sort((a, b) => a.tier - b.tier)[0]
                    || tieredNodes[0];
                const balancedPick = tieredNodes.filter(x => x.tier >= 3 && x.tier <= 4 && !['kai', 'echizen', 'sagami'].includes(x.node.id))[0]
                    || tieredNodes.filter(x => x.tier >= 3 && x.tier <= 4)[0];
                const fortressPick = tieredNodes.filter(x => x.tier >= 5).sort((a, b) => b.tier - a.tier)[0];
                const quickPicks = [
                    starterPick && { ...starterPick, tag: isJa ? '初心者おすすめ' : 'Easy Start', tagCls: 'text-emerald-300 bg-emerald-950/80 border-emerald-500/40' },
                    balancedPick && { ...balancedPick, tag: isJa ? 'バランス型' : 'Balanced', tagCls: 'text-amber-300 bg-amber-950/80 border-amber-500/40' },
                    fortressPick && { ...fortressPick, tag: isJa ? '大要塞ボーナス' : 'Rich Fortress', tagCls: 'text-rose-300 bg-rose-950/80 border-rose-500/40' }
                ].filter(Boolean);

                return (
                    <div className="hidden lg:flex w-[300px] shrink-0 bg-slate-900/95 border-l border-white/10 p-4 flex-col justify-between gap-4 z-10 overflow-y-auto">
                        <div className="space-y-3">
                            <div>
                                <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                                    {isJa ? '🏯 城格（★1〜★7）ガイド' : '🏯 Castle Tiers (T1–T7)'}
                                </div>
                                <p className="text-[11px] text-slate-300 mt-0.5">
                                    {isJa ? '城格は毎回ランダム。円の大きさが強さと豊かさを表します。' : 'Tiers randomize each run. Circle size shows strength & wealth.'}
                                </p>
                            </div>
                            <div className="space-y-2 text-xs">
                                <div className="bg-slate-800/80 border border-emerald-500/35 rounded-xl p-2.5 flex items-center gap-2.5">
                                    <span className="w-5 h-5 shrink-0 rounded-full bg-red-700/90 border-2 border-red-400 inline-flex items-center justify-center text-[8px] font-black text-amber-200">{isJa ? '1' : 'T1'}</span>
                                    <div>
                                        <div className="font-bold text-emerald-300">{isJa ? '★1〜★2：安定スタート' : 'T1–T2: Starter Castle'}</div>
                                        <div className="text-[10px] text-slate-300">{isJa ? '周囲の城が穏やかで序盤の拡大がスムーズ。' : 'Gentler neighbors for a smooth early campaign.'}</div>
                                    </div>
                                </div>
                                <div className="bg-slate-800/80 border border-amber-500/35 rounded-xl p-2.5 flex items-center gap-2.5">
                                    <span className="w-7 h-7 shrink-0 rounded-full bg-red-700/90 border-2 border-amber-300 inline-flex items-center justify-center text-[9px] font-black text-amber-200">{isJa ? '4' : 'T4'}</span>
                                    <div>
                                        <div className="font-bold text-amber-300">{isJa ? '★3〜★4：中堅の要衝' : 'T3–T4: Balanced Keep'}</div>
                                        <div className="text-[10px] text-slate-300">{isJa ? '初期軍資金ボーナス（+12🪙/+18🍚×格差）付き。' : 'Bonus starting Gold & Rice (+12🪙/+18🍚 per tier).'}</div>
                                    </div>
                                </div>
                                <div className="bg-slate-800/80 border border-rose-500/40 rounded-xl p-2.5 flex items-center gap-2.5">
                                    <span className="w-9 h-9 shrink-0 rounded-full bg-red-700/90 border-2 border-rose-300 inline-flex items-center justify-center text-[10px] font-black text-amber-200">{isJa ? '7' : 'T7'}</span>
                                    <div>
                                        <div className="font-bold text-rose-300">{isJa ? '★5〜★7：大要塞' : 'T5–T7: Grand Fortress'}</div>
                                        <div className="text-[10px] text-slate-300">{isJa ? '城代Lv.2開始＆長く治めるほど莫大な増収！' : 'Starts with Captain Lv.2 & huge tenure growth!'}</div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1.5 pt-1">
                                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                                    {isJa ? 'おすすめの本拠地' : 'Quick-Pick Castles'}
                                </div>
                                {quickPicks.map(p => (
                                    <button
                                        key={p.node.id}
                                        onClick={() => { triggerSound('click'); handleNodeClick(p.node); }}
                                        className="w-full bg-slate-800/90 hover:bg-slate-700 border border-slate-600 hover:border-amber-400 rounded-xl px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-xs font-black text-white truncate">{getProvinceName(p.node, language)}</span>
                                            </div>
                                            <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded border text-[9px] font-black ${p.tagCls}`}>{p.tag}</span>
                                        </div>
                                        <span className="text-xs font-mono font-black text-amber-300 shrink-0">{isJa ? `★${p.tier}` : `T${p.tier}`}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="bg-slate-950/80 border border-slate-700/80 rounded-xl p-2.5 space-y-1 text-[10px]">
                            <div className="font-black text-slate-400 uppercase">{isJa ? '三大名の初期領地' : 'Rival Starting Clans'}</div>
                            <div className="flex flex-wrap gap-2 font-bold">
                                <span className="text-amber-300">● {isJa ? '武田（甲斐）' : 'Takeda'}</span>
                                <span className="text-cyan-300">● {isJa ? '上杉（越前）' : 'Uesugi'}</span>
                                <span className="text-purple-300">● {isJa ? '北条（相模）' : 'Hojo'}</span>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* COMPACT QUICK-START SIDEBAR (Desktop docked) + MOBILE BOTTOM BAR when no castle is selected */}
            {!isSelectingStart && !selectedNode && (() => {
                const adjacentEnemies = activeNodes
                    .map(n => ({ ...n, status: getNodeStatus(n.id) }))
                    .filter(n => n.status !== 'owned' && isAdjacentToBase(n))
                    .map(n => ({ node: n, chance: placedUnits.length >= 5 ? getAutoResolveChance(n, hasOmyoji) : 0.5 }))
                    .sort((a, b) => b.chance - a.chance);
                const easiest = adjacentEnemies[0] || null;
                const moveStepId = !easiest && generalNodeId
                    ? getShortestPathNextStep(generalNodeId, nid => getNodeStatus(nid) !== 'owned', nid => getNodeStatus(nid) === 'owned')
                    : null;
                const moveStepNode = moveStepId ? activeNodes.find(n => n.id === moveStepId) : null;

                return (
                    <>
                    {/* Mobile Compact Bottom Action Bar (< lg) */}
                    <div className="lg:hidden shrink-0 bg-slate-950/95 border-t border-slate-700/90 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-20 space-y-2">
                        {showMobileGuide && (
                            <div className="bg-slate-900 border border-amber-500/40 rounded-xl p-2.5 text-[11px] text-slate-200 space-y-1">
                                <div className="flex items-center justify-between font-black text-amber-300">
                                    <span>{isJa ? '🗺️ ターンの進め方' : '🗺️ Turn Guide'}</span>
                                    <button onClick={() => setShowMobileGuide(false)} className="text-slate-400 px-1">✕</button>
                                </div>
                                <div>1. {isJa ? '緑に光る道＝攻めやすい城。タップして戦力確認。' : 'Glowing green roads = easier castles. Tap to inspect.'}</div>
                                <div>2. {isJa ? '合戦か帰順勧告で領土拡大。大将は制圧城へ進駐。' : 'Conquer by battle or Peaceful Invite. General moves in.'}</div>
                                <div>3. {isJa ? '格の高い城ほど長く治めると増収。城代鍛錬で山賊防止。' : 'High-Tier castles grow richer over time. Train Captain.'}</div>
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                            {easiest ? (
                                <button
                                    onClick={() => { triggerSound('click'); handleNodeClick(easiest.node); }}
                                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-lg flex items-center justify-between gap-2"
                                >
                                    <span className="truncate">👉 {isJa ? 'おすすめ：' : 'Best Target: '}{getProvinceName(easiest.node, language)}</span>
                                    <span className="bg-black/30 px-1.5 py-0.5 rounded font-mono text-[10px] shrink-0">
                                        {hasOmyoji ? `${Math.round(easiest.chance * 100)}%` : `~${Math.round(easiest.chance * 100)}%`}
                                    </span>
                                </button>
                            ) : moveStepNode ? (
                                <button
                                    onClick={() => { triggerSound('click'); handleNodeClick(moveStepNode); }}
                                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-black text-xs shadow-lg flex items-center justify-between gap-2"
                                >
                                    <span className="truncate">🐎 {isJa ? '本陣を1マス前進：' : 'Move Base 1 Node: '}{getProvinceName(moveStepNode, language)}</span>
                                </button>
                            ) : (
                                <div className="flex-1 text-xs text-slate-300 font-bold truncate">
                                    {isJa ? '城をタップして詳細を表示' : 'Tap any castle to inspect'}
                                </div>
                            )}
                            <button
                                onClick={() => setShowMobileGuide(!showMobileGuide)}
                                className="px-2.5 py-2 rounded-xl bg-slate-800 border border-slate-600 text-xs font-bold text-amber-300 shrink-0"
                            >
                                {isJa ? '❓指南' : '❓Help'}
                            </button>
                        </div>
                    </div>

                    {/* Minimal Desktop Action Sidebar (lg+) */}
                    <div className="hidden lg:flex w-56 shrink-0 bg-slate-900/95 border-l border-white/10 p-3.5 flex-col justify-between gap-3 z-10 overflow-y-auto">
                        <div className="space-y-2.5">
                            <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                                {isJa ? '🎯 次の目標' : '🎯 Next Move'}
                            </div>

                            {easiest ? (
                                <button
                                    onClick={() => { triggerSound('click'); handleNodeClick(easiest.node); }}
                                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-lg flex items-center justify-between gap-1 transition-transform hover:scale-[1.02]"
                                >
                                    <span className="truncate">👉 {getProvinceName(easiest.node, language)}</span>
                                    <span className="bg-black/30 px-1.5 py-0.5 rounded font-mono text-[10px]">
                                        {hasOmyoji ? `${Math.round(easiest.chance * 100)}%` : `~${Math.round(easiest.chance * 100)}%`}
                                    </span>
                                </button>
                            ) : moveStepNode ? (
                                <button
                                    onClick={() => { triggerSound('click'); handleNodeClick(moveStepNode); }}
                                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-black text-xs shadow-lg flex items-center justify-between gap-1 transition-transform hover:scale-[1.02]"
                                >
                                    <span className="truncate">🐎 {getShortProvinceName(moveStepNode, language)}</span>
                                </button>
                            ) : null}

                            <div className="space-y-1.5 text-[11px] text-slate-300 font-bold">
                                <div className="bg-slate-800/70 rounded-lg px-2.5 py-1.5">✨ {isJa ? '緑の道 ＝ 攻めやすい' : 'Green road = Easy'}</div>
                                <div className="bg-slate-800/70 rounded-lg px-2.5 py-1.5">👑 {isJa ? '本陣から1マス移動' : '1 hop from HQ'}</div>
                                <div className="bg-slate-800/70 rounded-lg px-2.5 py-1.5">🛡️ {isJa ? '城代Lv.4で山賊防止' : 'Captain Lv.4 = Safe'}</div>
                            </div>
                        </div>

                        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2 grid grid-cols-2 gap-1 text-[10px] font-bold">
                            <span className="text-yellow-300">🪙 {isJa ? '内政' : 'Build'}</span>
                            <span className="text-blue-300">🍚 {isJa ? '出陣' : 'March'}</span>
                            <span className="text-green-300">🍵 {isJa ? '外交' : 'Truce'}</span>
                            <span className="text-pink-300">✨ {isJa ? '帰順' : 'Invite'}</span>
                        </div>
                    </div>
                    </>
                );
            })()}
            </div>
        </div>
    );
};

export default ConquestMapPhase;
