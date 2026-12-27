import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, Coffee, Sparkles, Users, ScrollText, Sprout, GraduationCap, Zap, CheckCircle2, Heart, Sword, Shield, ArrowLeftRight } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CHARACTERS, PLAYABLE_HERO_KEYS } from '../../data/gameData';
import { getRelationScore, getRelationKey, getWaLevel } from '../../modules/profile';
import { CLAN_EDICTS, getBuildingInfo, getClanEdictInfo, calculateTurnIncome, computeCastleAdjacencyBonuses, buildDefaultOctagonSlots, grantHeroExp } from '../../modules/economy';
import { FACTORS, getSquadFactorExposure, getRegimeDisplayName, getRegimeDesc } from '../../modules/factorReturns';
import { getHeroName, getHeroQuote } from '../../modules/translations.js';
import { getElementInfo, getKidRegimeDesc, getVisitorChatReply, getShortHeroName, getTeaBanter } from '../../data/kidFriendly.js';
import { triggerSound } from '../../utils/battleUtils.js';
import { SamuraiSprite, TeaRoomScene } from '../SamuraiArt.jsx';
import { notifyBeginnerIntel } from '../../data/beginnerGuide.js';

// 8 Octagon Corner positions pulled slightly inward (r=38.2%) so top buff pills & bottom labels NEVER clip on mobile or desktop!
const OCTAGON_CORNERS = Array.from({ length: 8 }, (_, i) => {
    const rad = (i * 45 - 90) * (Math.PI / 180);
    return {
        idx: i,
        x: Number((50 + 38.2 * Math.cos(rad)).toFixed(2)),
        y: Number((50 + 38.2 * Math.sin(rad)).toFixed(2))
    };
});

// 12 perfectly symmetric Tsum-Tsum orb slots (11.5% uniform step, centered at 50,50 inside r=27.8 inner bowl!)
const TSUM_SLOTS = [
    { id: 0, x: 44.25, y: 32.75 }, { id: 1, x: 55.75, y: 32.75 },
    { id: 2, x: 32.75, y: 44.25 }, { id: 3, x: 44.25, y: 44.25 }, { id: 4, x: 55.75, y: 44.25 }, { id: 5, x: 67.25, y: 44.25 },
    { id: 6, x: 32.75, y: 55.75 }, { id: 7, x: 44.25, y: 55.75 }, { id: 8, x: 55.75, y: 55.75 }, { id: 9, x: 67.25, y: 55.75 },
    { id: 10, x: 44.25, y: 67.25 }, { id: 11, x: 55.75, y: 67.25 }
];

// Precompute symmetric 8-way neighbors (orthogonal 11.5% + diagonal 16.26%) for Tsum-Tsum chaining
const TSUM_ADJ = TSUM_SLOTS.map((a, i) =>
    TSUM_SLOTS
        .map((b, j) => ({ j, d: Math.hypot(a.x - b.x, a.y - b.y) }))
        .filter(({ j, d }) => j !== i && d < 17.2)
        .map(({ j }) => j)
);

const POP_SECONDS = 12;

const FACILITY_TYPES = ['RicePaddy', 'TeaGarden', 'SakuraGarden', 'Shrine'];
const FACILITY_META = {
    RicePaddy:    { icon: '🌾', ring: 'border-sky-300 bg-sky-950/90',     short: 'Rice',   jaShort: '水田' },
    TeaGarden:    { icon: '🍃', ring: 'border-emerald-300 bg-emerald-950/90', short: 'Tea', jaShort: '茶畑' },
    SakuraGarden: { icon: '🌸', ring: 'border-pink-300 bg-pink-950/90',   short: 'Sakura', jaShort: '桜' },
    Shrine:       { icon: '⛩️', ring: 'border-purple-300 bg-purple-950/90', short: 'Shrine', jaShort: '社' }
};

const BASE_TSUM_STYLE = {
    gold:    { icon: '🪙', bg: 'from-yellow-300 via-amber-400 to-orange-500 border-yellow-100', glow: '#facc15' },
    rice:    { icon: '🍚', bg: 'from-sky-300 via-blue-400 to-indigo-600 border-sky-100',        glow: '#38bdf8' },
    tea:     { icon: '🍵', bg: 'from-emerald-300 via-emerald-500 to-teal-700 border-emerald-100', glow: '#34d399' },
    hero:    { icon: '🐾', bg: 'from-rose-400 via-pink-500 to-fuchsia-600 border-pink-100',     glow: '#f472b6' },
    mystery: { icon: '✨', bg: 'from-yellow-200 via-amber-300 to-pink-500 border-white',        glow: '#fde047' }
};

let orbUid = 1;
const spawnOrb = (heroPool = []) => {
    const r = Math.random();
    if (r < 0.095) return { uid: orbUid++, type: 'mystery', key: 'mystery' };
    if (r < 0.31) return { uid: orbUid++, type: 'gold', key: 'gold' };
    if (r < 0.52) return { uid: orbUid++, type: 'rice', key: 'rice' };
    if (r < 0.72) return { uid: orbUid++, type: 'tea', key: 'tea' };
    // Spawn a Hero Tsum matching one of the heroes currently placed on the Octagon corners!
    if (heroPool.length > 0) {
        const pick = heroPool[Math.floor(Math.random() * Math.min(2, heroPool.length))];
        return { uid: orbUid++, type: 'hero', key: `hero:${pick}`, heroMbti: pick };
    }
    return { uid: orbUid++, type: 'tea', key: 'tea' };
};

const createInitialOrbs = (heroPool) => Array.from({ length: TSUM_SLOTS.length }, () => spawnOrb(heroPool));

const findOrbCluster = (orbs, startIdx) => {
    const targetKey = orbs[startIdx]?.key;
    if (!targetKey) return [];
    const visited = new Set([startIdx]);
    const queue = [startIdx];
    const cluster = [];
    while (queue.length > 0) {
        const cur = queue.shift();
        cluster.push(cur);
        for (const nb of TSUM_ADJ[cur]) {
            if (!visited.has(nb) && orbs[nb]?.key === targetKey) {
                visited.add(nb);
                queue.push(nb);
            }
        }
    }
    return cluster;
};

const EconomyPhase = ({
    language = 'en',
    setLanguage,
    userMBTI = null,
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
    setHeroStats,
    omyoState = null,
    onEndTurn,
    startRecruit,
    onRecruitVisitor,
    onRecruitOmyoji,
    onUnlockOmyoCouncil
}) => {
    const [activeTab, setActiveTab] = useState('tea_town'); // 'tea_town' | 'rules' | 'omyo'
    const [scholarView, setScholarView] = useState(false);
    const [toastMsg, setToastMsg] = useState('');

    // Octagon corner editor + 2-Beat Tsum-Tea Mini-Game state
    const [selectedCorner, setSelectedCorner] = useState(null); // 0..7 or null
    const [miniStage, setMiniStage] = useState('hub'); // 'hub' | 'pop' | 'cutscene' | 'pour' | 'result'
    const [orbs, setOrbs] = useState(() => createInitialOrbs([]));
    const [dragChain, setDragChain] = useState([]); // indices actively traced by pointer drag
    const [hoveredCluster, setHoveredCluster] = useState([]); // preview full cluster on hover!
    const [popCount, setPopCount] = useState(0);
    const [popTimeLeft, setPopTimeLeft] = useState(POP_SECONDS);
    const [cutsceneStep, setCutsceneStep] = useState(0); // 0: Harvest Done -> 1: Ready for Golden Pour!
    const [feverLeft, setFeverLeft] = useState(0);
    const [cornerCharge, setCornerCharge] = useState(() => Array(8).fill(0));
    const [cheeringCorner, setCheeringCorner] = useState(null);
    const [flashBeams, setFlashBeams] = useState([]); // { id, x1, y1, x2, y2, color }
    const [bursts, setBursts] = useState([]); // { id, x, y, color, label }
    const [bowlShake, setBowlShake] = useState(false);
    const [callout, setCallout] = useState(null);
    const [recentFeed, setRecentFeed] = useState([]);
    const [basket, setBasket] = useState({ gold: 0, koku: 0, prestige: 0, wa: 0, exp: 0, tea: 0, statPts: 0, maxChain: 0, luckNotes: [] });
    const [pourCursor, setPourCursor] = useState(50);
    const [pourResult, setPourResult] = useState(null);

    const arenaRef = useRef(null);
    const draggingRef = useRef(false);
    const dragChainRef = useRef([]);
    const basketRef = useRef(basket);
    basketRef.current = basket;

    const isJa = language === 'ja';
    const hasOmyoji = Boolean(conquest.hasOmyoji);
    const ownedCountTown = (conquest.nodes || []).filter(n => n.status === 'owned').length;
    const omyojiUnlocked = ownedCountTown >= 4 || (conquest.gameTime || 0) >= 3;
    const showOmyoTab = hasOmyoji || omyojiUnlocked;

    useEffect(() => {
        if (!showOmyoTab && activeTab === 'omyo') setActiveTab('tea_town');
        if (activeTab === 'rules') notifyBeginnerIntel('clan_rules');
        if (activeTab === 'omyo') notifyBeginnerIntel(hasOmyoji ? 'omyo_vision' : 'omyoji_available');
    }, [showOmyoTab, activeTab, hasOmyoji]);

    useEffect(() => {
        if (miniStage === 'pop') notifyBeginnerIntel('tea_minigame');
    }, [miniStage]);

    // Only show OWNED/RECRUITED clan heroes on the Octagon Corner picker so recruiting Visitors & conquering lands matters!
    const rosterHeroes = useMemo(() => {
        const map = new Map();
        (placedUnits || []).forEach(h => {
            if (h?.mbti && !map.has(h.mbti)) map.set(h.mbti, { ...CHARACTERS[h.mbti], ...h });
        });
        const recruitedKeys = Array.isArray(castle.recruitedHeroes) && castle.recruitedHeroes.length > 0
            ? castle.recruitedHeroes
            : (availablePool || []).slice(0, 3).map(h => h?.mbti).filter(Boolean);
        recruitedKeys.forEach(k => {
            if (k && CHARACTERS[k] && !map.has(k)) {
                map.set(k, { ...CHARACTERS[k], mbti: k });
            }
        });
        if (map.size === 0) {
            PLAYABLE_HERO_KEYS.slice(0, 6).forEach(k => map.set(k, { ...CHARACTERS[k], mbti: k }));
        }
        return Array.from(map.values());
    }, [placedUnits, availablePool, castle.recruitedHeroes]);

    // Ensure castle.octagonSlots is initialized cleanly (8 corners!)
    const octagonSlots = useMemo(() => {
        if (Array.isArray(castle.octagonSlots) && castle.octagonSlots.length === 8) {
            return castle.octagonSlots;
        }
        return buildDefaultOctagonSlots(placedUnits, castle.buildings || []);
    }, [castle.octagonSlots, placedUnits, castle.buildings]);

    useEffect(() => {
        if (!Array.isArray(castle.octagonSlots) || castle.octagonSlots.length !== 8) {
            const init = buildDefaultOctagonSlots(placedUnits, castle.buildings || []);
            setCastle(prev => ({ ...prev, octagonSlots: init }));
        }
    }, [castle.octagonSlots, placedUnits, castle.buildings, setCastle]);

    const placedHeroKeys = useMemo(
        () => octagonSlots.filter(s => s?.kind === 'hero' && s.id).map(s => s.id),
        [octagonSlots]
    );

    const buildings = castle.buildings || [];
    const riceFarmCount = buildings.filter(b => b.type === 'RicePaddy').length;
    const teaGardenCount = buildings.filter(b => b.type === 'TeaGarden').length;
    const sakuraCount = buildings.filter(b => b.type === 'SakuraGarden').length;
    const shrineCount = buildings.filter(b => b.type === 'Shrine').length;

    const effectiveCastle = useMemo(() => ({ ...castle, octagonSlots }), [castle, octagonSlots]);
    const incomePreview = calculateTurnIncome(conquest, effectiveCastle, omyoState);
    const squadMbtis = (placedUnits || []).filter(u => u?.mbti).map(u => u.mbti);
    const heroBonuses = computeCastleAdjacencyBonuses(effectiveCastle, relations, squadMbtis);

    // Aggregate average squad town buff for top pill
    const avgBuff = useMemo(() => {
        const keys = placedHeroKeys.length > 0 ? placedHeroKeys : squadMbtis;
        if (keys.length === 0) return { hp: 0, atk: 0, def: 0 };
        const sum = keys.reduce((acc, k) => {
            const b = heroBonuses[k] || {};
            return { hp: acc.hp + (b.hp || 0), atk: acc.atk + (b.atk || 0), def: acc.def + (b.def || 0) };
        }, { hp: 0, atk: 0, def: 0 });
        return {
            hp: Math.round(sum.hp / keys.length),
            atk: Math.round(sum.atk / keys.length),
            def: Math.round(sum.def / keys.length)
        };
    }, [placedHeroKeys, squadMbtis, heroBonuses]);

    const squadExposure = getSquadFactorExposure(placedUnits);
    const portfolioIndex = omyoState?.portfolioIndex || 1.0;
    const benchmarkIndex = omyoState?.benchmarkIndex || 1.0;
    const happiness = Math.round(conquest.stability ?? 100);
    const activeEdict = getClanEdictInfo(conquest.edict || 'balanced', language);

    const currentTurnNum = conquest.gameTime || 0;
    const hasFreeFestival = castle.lastFreeFestivalTurn !== currentTurnNum;
    const canPlayMiniGame = hasFreeFestival || (resources.teaLeaves || 0) >= 1;

    const visitorChar = castle.visitorKey ? CHARACTERS[castle.visitorKey] : null;
    const visitorName = castle.visitorKey ? getHeroName(castle.visitorKey, language) : '';

    const notify = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(prev => prev === msg ? '' : prev), 3400);
    };

    const showCallout = useCallback((text, tone = 'gold') => {
        const id = Date.now() + Math.random();
        setCallout({ id, text, tone });
        setTimeout(() => setCallout(prev => prev?.id === id ? null : prev), 1000);
    }, []);

    const spawnVisualFx = useCallback((indices, color, label, targetCornerIdx = null) => {
        const now = Date.now() + Math.random();
        const newBursts = indices.map((idx, k) => ({
            id: `${now}_b_${k}`,
            x: TSUM_SLOTS[idx].x,
            y: TSUM_SLOTS[idx].y,
            color,
            label: k === 0 ? label : null
        }));
        setBursts(prev => [...prev.slice(-10), ...newBursts]);
        setTimeout(() => {
            const ids = new Set(newBursts.map(b => b.id));
            setBursts(prev => prev.filter(b => !ids.has(b.id)));
        }, 650);

        const newBeams = [];
        // Laser chain links between popped orbs
        for (let i = 0; i < indices.length - 1; i++) {
            const a = TSUM_SLOTS[indices[i]];
            const b = TSUM_SLOTS[indices[i + 1]];
            newBeams.push({ id: `${now}_l_${i}`, x1: a.x, y1: a.y, x2: b.x, y2: b.y, color, width: 1.8 });
        }
        // Energy beam shooting from popped cluster straight into matching Octagon Corner!
        if (targetCornerIdx !== null && targetCornerIdx >= 0 && targetCornerIdx < 8 && indices.length > 0) {
            const src = TSUM_SLOTS[indices[0]];
            const dst = OCTAGON_CORNERS[targetCornerIdx];
            newBeams.push({ id: `${now}_c`, x1: src.x, y1: src.y, x2: dst.x, y2: dst.y, color, width: 2.2 });
        }
        if (newBeams.length > 0) {
            setFlashBeams(prev => [...prev.slice(-12), ...newBeams]);
            setTimeout(() => {
                const ids = new Set(newBeams.map(b => b.id));
                setFlashBeams(prev => prev.filter(b => !ids.has(b.id)));
            }, 460);
        }
    }, []);

    // OCTAGON RELOCATE / SWAP / REPLACE ACTIONS (Before Pouring Tea!)
    const handleCornerClick = (idx) => {
        if (miniStage !== 'hub') return;
        triggerSound('click');
        if (selectedCorner === null) {
            setSelectedCorner(idx);
            return;
        }
        if (selectedCorner === idx) {
            setSelectedCorner(null);
            return;
        }
        // Swap the two corners around the octagon!
        const nextSlots = [...octagonSlots];
        const tmp = nextSlots[selectedCorner];
        nextSlots[selectedCorner] = nextSlots[idx];
        nextSlots[idx] = tmp;
        setCastle(prev => ({ ...prev, octagonSlots: nextSlots }));
        setSelectedCorner(null);
        triggerSound('cozy');
        notify(isJa ? '✨ 八角コーナーの配置を入れ替えました！隣接バフが即時更新！' : '✨ Swapped Octagon corners! Adjacent Bond & Battle Buffs updated!');
    };

    const handlePlaceHeroOnCorner = (mbti) => {
        if (selectedCorner === null) return;
        triggerSound('cozy');
        const nextSlots = [...octagonSlots];
        const existingIdx = nextSlots.findIndex(s => s?.kind === 'hero' && s.id === mbti);
        if (existingIdx !== -1 && existingIdx !== selectedCorner) {
            // Relocate smoothly by swapping with target corner
            const tmp = nextSlots[selectedCorner];
            nextSlots[selectedCorner] = nextSlots[existingIdx];
            nextSlots[existingIdx] = tmp;
        } else {
            nextSlots[selectedCorner] = { kind: 'hero', id: mbti };
        }
        setCastle(prev => ({ ...prev, octagonSlots: nextSlots }));
        setSelectedCorner(null);
        notify(isJa ? `🐾 ${getHeroName(mbti, 'ja')}をコーナーに配置！` : `🐾 Placed ${getShortHeroName(mbti, CHARACTERS[mbti]?.name, 'en')} on Octagon corner!`);
    };

    const handlePlaceOrBuildFacilityOnCorner = (facType) => {
        if (selectedCorner === null) return;
        const info = getBuildingInfo(facType, language);
        const ownedOfType = buildings.filter(b => b.type === facType).length;
        const placedOfType = octagonSlots.filter(s => s?.kind === 'facility' && s.id === facType).length;
        const isAlreadyHere = octagonSlots[selectedCorner]?.kind === 'facility' && octagonSlots[selectedCorner]?.id === facType;
        if (isAlreadyHere) {
            setSelectedCorner(null);
            return;
        }

        // If player owns a spare facility of this type, place it for FREE; otherwise build & place in 1 tap!
        const needToBuild = placedOfType >= ownedOfType;
        if (needToBuild) {
            if ((resources.gold || 0) < info.gold || (resources.koku || 0) < info.koku) {
                notify(isJa
                    ? `${info.label}の建設には ${info.gold}🪙${info.koku ? `・${info.koku}🍚` : ''} が必要です。`
                    : `Need ${info.gold}🪙${info.koku ? ` & ${info.koku}🍚` : ''} to build ${info.label}!`);
                return;
            }
            setResources(prev => ({
                ...prev,
                gold: (prev.gold || 0) - info.gold,
                koku: (prev.koku || 0) - info.koku
            }));
        }

        const nextSlots = [...octagonSlots];
        nextSlots[selectedCorner] = { kind: 'facility', id: facType };
        setCastle(prev => ({
            ...prev,
            octagonSlots: nextSlots,
            buildings: needToBuild
                ? [...(prev.buildings || []), { type: facType, id: `${facType}_${Date.now()}`, x: selectedCorner, y: 0, readyToHarvest: false }]
                : (prev.buildings || [])
        }));
        setSelectedCorner(null);
        triggerSound('cozy');
        const benefitNote = facType === 'SakuraGarden'
            ? (isJa ? '（毎T+12✨＆隣接バフUP）' : '(+12✨ Sparkles/turn & adjacent buffs)')
            : facType === 'TeaGarden'
                ? (isJa ? '（毎T+1🍵+6✨＆茶つむ強化）' : '(+1🍵 +6✨/turn & richer Tea Tsums)')
                : (isJa ? '（毎ターン収入＆隣接バフUP）' : '(+Turn income & adjacent buffs)');
        notify(isJa
            ? `${info.icon} ${info.label}を八角コーナーに配置！${benefitNote}`
            : `${info.icon} Placed ${info.label} on Octagon corner! ${benefitNote}`);
    };

    // Start Beat 1: 12-Second Flashy Tsum-Tsum Pop inside the Octagon!
    const handleStartOctagonGame = () => {
        if (!canPlayMiniGame) {
            notify(isJa ? '茶葉が足りません。ターン終了か市場で仕入れてください。' : 'Out of Tea Leaves! End Turn for a free festival or buy 🍵 in Rules & Market.');
            return;
        }
        triggerSound('victory');
        setSelectedCorner(null);
        if (hasFreeFestival) {
            setCastle(prev => ({ ...prev, lastFreeFestivalTurn: currentTurnNum }));
        } else {
            setResources(prev => ({ ...prev, teaLeaves: Math.max(0, (prev.teaLeaves || 0) - 1) }));
        }
        const heroPool = placedHeroKeys.length > 0 ? placedHeroKeys : (squadMbtis.length > 0 ? squadMbtis : ['ENTJ', 'ESTP']);
        setOrbs(createInitialOrbs(heroPool));
        setDragChain([]);
        dragChainRef.current = [];
        setHoveredCluster([]);
        setPopCount(0);
        setCornerCharge(Array(8).fill(0));
        setCheeringCorner(null);
        setFlashBeams([]);
        setBursts([]);
        setRecentFeed([]);
        setFeverLeft(0);
        setPopTimeLeft(POP_SECONDS);
        setBasket({
            gold: 8 + (shrineCount * 3),
            koku: 12 + (riceFarmCount * 5),
            prestige: 8 + (teaGardenCount * 3) + (sakuraCount * 2),
            wa: 6,
            exp: 12,
            tea: 0,
            statPts: 1,
            maxChain: 0,
            luckNotes: []
        });
        setPourResult(null);
        setMiniStage('pop');
    };

    // Enter animated transition cutscene before the final Golden Pour timing finish!
    const triggerPourCutscene = useCallback(() => {
        draggingRef.current = false;
        setDragChain([]);
        dragChainRef.current = [];
        setHoveredCluster([]);
        setCutsceneStep(0);
        triggerSound('heal');
        setMiniStage('cutscene');
    }, []);

    // Cutscene beat timing (0 -> 0.95s: Harvest Complete + Octagon Energy Gather -> 0.95s..2.1s: Get Ready for Golden Pour! -> Pour)
    useEffect(() => {
        if (miniStage !== 'cutscene') return;
        const t1 = setTimeout(() => {
            setCutsceneStep(1);
            triggerSound('cozy');
        }, 950);
        const t2 = setTimeout(() => {
            triggerSound('victory');
            setMiniStage('pour');
        }, 2150);
        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
        };
    }, [miniStage]);

    // Beat 1 Timer & Fever decay
    useEffect(() => {
        if (miniStage !== 'pop') return;
        let rafId;
        const startTs = performance.now();
        let lastTs = startTs;
        const tick = (now) => {
            const dt = (now - lastTs) / 1000;
            lastTs = now;
            const rem = Math.max(0, POP_SECONDS - (now - startTs) / 1000);
            setPopTimeLeft(rem);
            setFeverLeft(f => Math.max(0, f - dt));
            if (rem <= 0) {
                triggerPourCutscene();
                return;
            }
            rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [miniStage, triggerPourCutscene]);

    // Beat 2 Smooth Golden Pour Needle
    useEffect(() => {
        if (miniStage !== 'pour') return;
        let rafId;
        const startTs = performance.now();
        const tick = (now) => {
            const elapsed = (now - startTs) / 1000;
            setPourCursor(50 + 46 * Math.sin(elapsed * 2.8));
            rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [miniStage]);

    // Precompute ALWAYS-VISIBLE matching chain links + best cluster badge so players instantly see connected Tsums!
    const { connectedSet, visibleLinks, clusterBadges } = useMemo(() => {
        const cSet = new Set();
        const links = [];
        const visited = new Set();
        const badges = {}; // orbIdx -> clusterSize (shown on one orb per 2+ cluster!)

        for (let i = 0; i < orbs.length; i++) {
            const o = orbs[i];
            if (!o) continue;
            if (o.type === 'mystery') {
                cSet.add(i);
                continue;
            }
            for (const nb of TSUM_ADJ[i]) {
                if (nb > i && orbs[nb]?.key === o.key) {
                    cSet.add(i);
                    cSet.add(nb);
                    links.push({
                        key: `${i}-${nb}`,
                        a: i,
                        b: nb,
                        color: BASE_TSUM_STYLE[o.type]?.glow || '#34d399'
                    });
                }
            }
            if (!visited.has(i)) {
                const cl = findOrbCluster(orbs, i);
                cl.forEach(idx => visited.add(idx));
                if (cl.length >= 2) {
                    // Put the chain-size pill on the top-most orb in the cluster
                    const anchor = cl.reduce((best, cur) => (TSUM_SLOTS[cur].y < TSUM_SLOTS[best].y ? cur : best), cl[0]);
                    badges[anchor] = cl.length;
                }
            }
        }
        return { connectedSet: cSet, visibleLinks: links, clusterBadges: badges };
    }, [orbs]);

    // Charge an Octagon corner & fire a flashy Corner Hero Cheer blast at 3/3!
    const chargeCorner = useCallback((cornerIdx) => {
        if (cornerIdx === null || cornerIdx < 0 || cornerIdx >= 8) return;
        const slot = octagonSlots[cornerIdx];
        if (!slot) return;
        setCornerCharge(prev => {
            const next = [...prev];
            next[cornerIdx] = (next[cornerIdx] || 0) + 1;
            if (next[cornerIdx] >= 3) {
                next[cornerIdx] = 0;
                setCheeringCorner(cornerIdx);
                setTimeout(() => setCheeringCorner(c => c === cornerIdx ? null : c), 950);
                setFeverLeft(3.5);
                triggerSound('victory');
                const heroLabel = slot.kind === 'hero'
                    ? getShortHeroName(slot.id, CHARACTERS[slot.id]?.name, language)
                    : (isJa ? FACILITY_META[slot.id]?.jaShort : FACILITY_META[slot.id]?.short);
                showCallout(isJa ? `🌈 ${heroLabel} フィーバー応援！+16🪙 +12✨` : `🌈 ${heroLabel} CHEER FEVER! +16🪙 +12✨`, 'gold');
                setBasket(b => ({
                    ...b,
                    gold: b.gold + 16,
                    prestige: b.prestige + 12,
                    wa: b.wa + 5,
                    statPts: b.statPts + 1
                }));
            }
            return next;
        });
    }, [octagonSlots, language, isJa, showCallout]);

    // Pop a chosen list of orb indices (works identically for 1-tap cluster pop AND drag-to-connect!)
    const executePopIndices = useCallback((indices) => {
        if (!indices || indices.length === 0 || miniStage !== 'pop') return;
        const firstOrb = orbs[indices[0]];
        if (!firstOrb) return;
        const feverMult = feverLeft > 0 ? 1.45 : 1.0;
        const heroPool = placedHeroKeys.length > 0 ? placedHeroKeys : ['ENTJ', 'ESTP'];

        // Mystery Tsum Bomb!
        if (firstOrb.type === 'mystery') {
            const blast = Array.from(new Set([indices[0], ...TSUM_ADJ[indices[0]]]));
            triggerSound('victory');
            setBowlShake(true);
            setTimeout(() => setBowlShake(false), 260);

            const roll = Math.random();
            let popText = '';
            if (roll < 0.30) {
                setBasket(p => ({ ...p, gold: p.gold + 18, koku: p.koku + 16, maxChain: Math.max(p.maxChain, blast.length), luckNotes: [...p.luckNotes, isJa ? '🫧 黄金泡 (+18🪙/+16🍚)' : '🫧 Golden Foam (+18🪙/+16🍚)'] }));
                popText = isJa ? '💥 黄金泡ボム！+18🪙' : '💥 GOLDEN BOMB! +18🪙';
            } else if (roll < 0.60) {
                setBasket(p => ({ ...p, prestige: p.prestige + 16, wa: p.wa + 7, maxChain: Math.max(p.maxChain, blast.length), luckNotes: [...p.luckNotes, isJa ? '🎋 茶柱ボム (+16✨/+7❤️)' : '🎋 Tea Stalk (+16✨/+7❤️)'] }));
                popText = isJa ? '💥 茶柱ボム！+16✨' : '💥 TEA STALK! +16✨';
            } else if (roll < 0.84) {
                setBasket(p => ({ ...p, statPts: p.statPts + 2, exp: p.exp + 20, maxChain: Math.max(p.maxChain, blast.length), luckNotes: [...p.luckNotes, isJa ? '⚔️ 武将奮起 (+能力UP)' : '⚔️ Stat Surge (+Stats)'] }));
                popText = isJa ? '💥 武将奮起！+能力UP' : '💥 STAT SURGE! +BUFF';
            } else {
                setBasket(p => ({ ...p, tea: p.tea + 1, maxChain: Math.max(p.maxChain, blast.length), luckNotes: [...p.luckNotes, isJa ? '🍃 極上茶葉 (+1🍵)' : '🍃 Bonus Leaf (+1🍵)'] }));
                popText = isJa ? '💥 極上茶葉！+1🍵' : '💥 BONUS LEAF! +1🍵';
            }
            const randCorner = octagonSlots.findIndex(s => s?.kind === 'hero');
            spawnVisualFx(blast, '#fde047', popText, randCorner >= 0 ? randCorner : 0);
            showCallout(popText, 'gold');
            setPopCount(c => c + 1);
            setHoveredCluster([]);
            setRecentFeed(prev => [popText, ...prev].slice(0, 4));
            setOrbs(prev => prev.map((o, idx) => blast.includes(idx) ? spawnOrb(heroPool) : o));
            return;
        }

        const n = indices.length;
        const chainMult = (n >= 4 ? 2.0 : n === 3 ? 1.55 : n === 2 ? 1.2 : 0.75) * feverMult;
        triggerSound(n >= 3 ? 'victory' : n === 2 ? 'heal' : 'cozy');
        if (n >= 3) {
            setBowlShake(true);
            setTimeout(() => setBowlShake(false), 220);
        }

        let targetCorner = -1;
        let label = '';
        let color = BASE_TSUM_STYLE[firstOrb.type]?.glow || '#34d399';

        if (firstOrb.type === 'gold') {
            targetCorner = octagonSlots.findIndex(s => s?.kind === 'facility' && s.id === 'Shrine');
            const gain = Math.max(3, Math.round(n * (3.5 + shrineCount * 0.8) * chainMult));
            setBasket(p => ({ ...p, gold: p.gold + gain, maxChain: Math.max(p.maxChain, n) }));
            label = `+${gain}🪙`;
        } else if (firstOrb.type === 'rice') {
            targetCorner = octagonSlots.findIndex(s => s?.kind === 'facility' && s.id === 'RicePaddy');
            const gain = Math.max(4, Math.round(n * (5.0 + riceFarmCount * 1.5) * chainMult));
            setBasket(p => ({ ...p, koku: p.koku + gain, maxChain: Math.max(p.maxChain, n) }));
            label = `+${gain}🍚`;
        } else if (firstOrb.type === 'tea') {
            targetCorner = octagonSlots.findIndex(s => s?.kind === 'facility' && (s.id === 'TeaGarden' || s.id === 'SakuraGarden'));
            const gain = Math.max(3, Math.round(n * (3.4 + teaGardenCount * 1.0 + sakuraCount * 0.8) * chainMult));
            setBasket(p => ({ ...p, prestige: p.prestige + gain, maxChain: Math.max(p.maxChain, n) }));
            label = `+${gain}✨`;
        } else {
            // Hero Tsum → shoots beam directly to THAT Hero's Octagon Corner!
            targetCorner = octagonSlots.findIndex(s => s?.kind === 'hero' && s.id === firstOrb.heroMbti);
            const waGain = Math.max(3, Math.round(n * (2.8 + sakuraCount * 0.6) * chainMult));
            const expGain = Math.max(5, Math.round(n * 5.5 * chainMult));
            const statAdd = n >= 3 ? 1 : 0;
            setBasket(p => ({ ...p, wa: p.wa + waGain, exp: p.exp + expGain, statPts: p.statPts + statAdd, maxChain: Math.max(p.maxChain, n) }));
            label = statAdd > 0 ? `+${waGain}❤️ ⚔️` : `+${waGain}❤️`;
        }

        if (targetCorner < 0) targetCorner = octagonSlots.findIndex(s => Boolean(s));
        spawnVisualFx(indices, color, label, targetCorner);
        setPopCount(c => c + 1);
        setHoveredCluster([]);
        setRecentFeed(prev => [n >= 2 ? `${n}× ${label}` : label, ...prev].slice(0, 4));
        if (n >= 3) {
            showCallout(isJa ? `🔥 ${n}連鎖！${label}` : `🔥 ${n}-CHAIN! ${label}`, firstOrb.type === 'gold' ? 'gold' : 'emerald');
        }
        if (n >= 2 && targetCorner >= 0) {
            chargeCorner(targetCorner);
        }

        const popSet = new Set(indices);
        setOrbs(prev => prev.map((o, idx) => popSet.has(idx) ? spawnOrb(heroPool) : o));
    }, [miniStage, orbs, feverLeft, placedHeroKeys, octagonSlots, shrineCount, riceFarmCount, teaGardenCount, sakuraCount, spawnVisualFx, showCallout, chargeCorner, isJa]);

    // Tsum-Tsum Pointer Drag + Instant Tap Handlers!
    const handleOrbPointerDown = (idx) => {
        if (miniStage !== 'pop') return;
        if (orbs[idx]?.type === 'mystery') {
            executePopIndices([idx]);
            return;
        }
        draggingRef.current = true;
        dragChainRef.current = [idx];
        setDragChain([idx]);
        triggerSound('click');
    };

    const handleOrbPointerEnter = (idx) => {
        if (!draggingRef.current || miniStage !== 'pop') return;
        const chain = dragChainRef.current;
        if (chain.length === 0) return;
        const last = chain[chain.length - 1];
        if (idx === last) return;
        // Step back if user traces backward
        if (chain.length >= 2 && idx === chain[chain.length - 2]) {
            const trimmed = chain.slice(0, -1);
            dragChainRef.current = trimmed;
            setDragChain(trimmed);
            return;
        }
        if (chain.includes(idx)) return;
        if (orbs[idx]?.key === orbs[chain[0]]?.key && TSUM_ADJ[last].includes(idx)) {
            const next = [...chain, idx];
            dragChainRef.current = next;
            setDragChain(next);
            triggerSound('cozy');
        }
    };

    const handleArenaPointerMove = (e) => {
        if (!draggingRef.current || miniStage !== 'pop') return;
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-orb-idx]');
        if (!el) return;
        const idx = Number(el.getAttribute('data-orb-idx'));
        if (!Number.isNaN(idx)) handleOrbPointerEnter(idx);
    };

    const handleArenaPointerUp = useCallback(() => {
        if (!draggingRef.current) return;
        draggingRef.current = false;
        const chain = dragChainRef.current;
        dragChainRef.current = [];
        setDragChain([]);
        if (chain.length === 0) return;
        // If user just tapped 1 orb, automatically pop its full connected cluster for instant flashy satisfaction!
        if (chain.length === 1) {
            const cluster = findOrbCluster(orbs, chain[0]);
            executePopIndices(cluster);
        } else {
            executePopIndices(chain);
        }
    }, [orbs, executePopIndices]);

    useEffect(() => {
        if (miniStage !== 'pop') return;
        window.addEventListener('pointerup', handleArenaPointerUp);
        return () => window.removeEventListener('pointerup', handleArenaPointerUp);
    }, [miniStage, handleArenaPointerUp]);

    // Beat 2: 1-Tap Golden Pour inside the Octagon!
    const handleTapToPour = useCallback(() => {
        if (miniStage !== 'pour') return;
        const dist = Math.abs(pourCursor - 50);
        const snap = basketRef.current;

        let pourTier = 'chill';
        let pourMult = 1.0;
        let gambleTitle = null;
        let bonusTea = 0;
        let bonusHappiness = 2;

        const luckRoll = Math.random();
        let gambleType = null;
        if (dist <= 11) {
            pourTier = 'perfect';
            pourMult = 2.0;
            bonusHappiness = 5;
            if (luckRoll < 0.45) {
                pourMult = 2.4;
                gambleType = 'stalk';
            } else if (luckRoll < 0.72) {
                bonusTea = 1;
                gambleType = 'leaf';
            }
        } else if (dist <= 26) {
            pourTier = 'smooth';
            pourMult = 1.5;
            bonusHappiness = 3;
            if (luckRoll < 0.35) {
                pourMult = 1.75;
                gambleType = 'sakura';
            }
        } else {
            pourTier = 'chill';
            pourMult = 1.0;
            if (luckRoll < 0.30) {
                pourMult = 1.35;
                gambleType = 'splash';
            }
        }

        const finalGold = Math.min(95, Math.round(snap.gold * pourMult));
        const finalKoku = Math.min(130, Math.round(snap.koku * pourMult));
        const finalPrestige = Math.min(85, Math.round(snap.prestige * pourMult));
        const finalWa = Math.min(40, Math.round(snap.wa * pourMult));
        const finalExp = Math.min(85, Math.round(snap.exp * pourMult));
        const finalTea = (snap.tea || 0) + bonusTea;

        const statPower = Math.max(1, Math.round((snap.statPts || 1) * pourMult));
        const hpAdd = Math.min(6, Math.max(1, Math.round(statPower * 1.1)));
        const atkAdd = pourTier === 'perfect' || statPower >= 4 ? 1 : 0;
        const defAdd = pourTier !== 'chill' || statPower >= 3 ? 1 : 0;
        const mpAdd = Math.min(4, Math.max(1, Math.round(statPower * 0.7)));

        setResources(prev => ({
            ...prev,
            gold: (prev.gold || 0) + finalGold,
            koku: (prev.koku || 0) + finalKoku,
            socialCapital: (prev.socialCapital || 0) + finalPrestige,
            teaLeaves: (prev.teaLeaves || 0) + finalTea
        }));

        // Boost Friendship specifically between ALL adjacent Hero Pairs around the Octagon Ring!
        const newScores = { ...(relations?.scores || {}) };
        const boostedPairs = [];
        for (let i = 0; i < 8; i++) {
            const a = octagonSlots[i];
            const b = octagonSlots[(i + 1) % 8];
            if (a?.kind === 'hero' && b?.kind === 'hero' && a.id && b.id && a.id !== b.id) {
                const pk = getRelationKey(a.id, b.id);
                const cur = newScores[pk] ?? getRelationScore(relations, a.id, b.id);
                const next = Math.min(100, cur + finalWa);
                newScores[pk] = next;
                boostedPairs.push({ h1: a.id, h2: b.id, next });
            }
        }
        // Fallback if no two heroes sit adjacent: boost first two octagon heroes by 70%
        if (boostedPairs.length === 0 && placedHeroKeys.length >= 2) {
            const pk = getRelationKey(placedHeroKeys[0], placedHeroKeys[1]);
            const cur = newScores[pk] ?? getRelationScore(relations, placedHeroKeys[0], placedHeroKeys[1]);
            const next = Math.min(100, cur + Math.round(finalWa * 0.75));
            newScores[pk] = next;
            boostedPairs.push({ h1: placedHeroKeys[0], h2: placedHeroKeys[1], next });
        }
        setRelations({ ...(relations || {}), scores: newScores });

        // Grant EXP to all heroes placed on the Octagon!
        let levelUps = [];
        if (setHeroStats && placedHeroKeys.length > 0) {
            const expRes = grantHeroExp(heroStats, placedHeroKeys, Math.max(10, Math.round(finalExp / Math.max(1, placedHeroKeys.length * 0.55))));
            setHeroStats(expRes.heroStats);
            levelUps = expRes.levelUps;
        }

        // Persist permanent Town Battle Buffs into castle.townBuffs
        setCastle(prev => {
            const tb = prev.townBuffs || { hp: 0, atk: 0, def: 0, mp: 0 };
            return {
                ...prev,
                townBuffs: {
                    hp: Math.min(40, (tb.hp || 0) + hpAdd),
                    atk: Math.min(14, (tb.atk || 0) + atkAdd),
                    def: Math.min(12, (tb.def || 0) + defAdd),
                    mp: Math.min(24, (tb.mp || 0) + mpAdd)
                }
            };
        });

        setConquest(prev => ({ ...prev, stability: Math.min(100, (prev.stability ?? 100) + bonusHappiness) }));
        triggerSound(pourTier === 'perfect' ? 'victory' : 'heal');

        const featured1Key = boostedPairs[0]?.h1 || placedHeroKeys[0] || 'ENTJ';
        const featured2Key = boostedPairs[0]?.h2 || placedHeroKeys[1] || 'ESTP';
        const h1Obj = { ...CHARACTERS[featured1Key], mbti: featured1Key };
        const h2Obj = { ...CHARACTERS[featured2Key], mbti: featured2Key };

        const perfScore = Math.min(100, Math.round(
            (pourTier === 'perfect' ? 52 : pourTier === 'smooth' ? 36 : 22) +
            Math.min(28, popCount * 2.8) +
            Math.min(20, (snap.maxChain || 0) * 4.5)
        ));

        setPourResult({
            pourTier,
            pourMult,
            gambleType,
            popCount,
            maxChain: snap.maxChain || 0,
            perfScore,
            finalGold,
            finalKoku,
            finalPrestige,
            finalWa,
            boostedPairs,
            finalExp,
            finalTea,
            bonusHappiness,
            statGain: { hp: hpAdd, atk: atkAdd, def: defAdd, mp: mpAdd },
            levelUps,
            h1Obj,
            h2Obj
        });
        setMiniStage('result');
    }, [miniStage, pourCursor, popCount, setResources, relations, octagonSlots, placedHeroKeys, setRelations, setHeroStats, heroStats, setCastle, setConquest]);

    useEffect(() => {
        if (miniStage !== 'pour') return;
        const onKey = (e) => {
            if (e.code === 'Space') { e.preventDefault(); handleTapToPour(); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [miniStage, handleTapToPour]);

    // Market & Governance helpers
    const handleSellKoku = () => {
        if (resources.koku < 20) { notify(isJa ? '兵糧が20🍚不足しています。' : 'Need 20 Rice to trade for 10 Gold.'); return; }
        triggerSound('click');
        setResources(prev => ({ ...prev, koku: prev.koku - 20, gold: prev.gold + 10 }));
        notify(isJa ? '兵糧20🍚 → 小判10🪙！' : 'Traded 20🍚 Rice → 10🪙 Gold!');
    };
    const handleBuyTea = () => {
        if (resources.gold < 30) { notify(isJa ? '小判が30🪙不足しています。' : 'Need 30 Gold to buy 1 Tea Leaf.'); return; }
        triggerSound('click');
        setResources(prev => ({ ...prev, gold: prev.gold - 30, teaLeaves: (prev.teaLeaves || 0) + 1 }));
        notify(isJa ? '茶葉1🍵を仕入れました！' : 'Bought 1🍵 Tea Leaf!');
    };
    const handleSetTaxPreset = (rate, label) => {
        const current = conquest.taxRate || 1.0;
        const stabChange = rate < current ? 5 : (rate > current ? -8 : 0);
        triggerSound('click');
        setConquest(prev => ({ ...prev, taxRate: rate, stability: Math.max(20, Math.min(100, (prev.stability ?? 100) + stabChange)) }));
        notify(isJa ? `年貢を「${label}」に設定しました。` : `Tax set to ${label}!`);
    };
    const handleGreetVisitor = (recruit = false) => {
        if (!visitorChar || !castle.visitorKey) return;
        if (recruit) {
            if ((resources.teaLeaves || 0) < 1) { notify(isJa ? '茶葉が1🍵必要です。' : 'Need 1 Tea Leaf to recruit!'); return; }
            setResources(prev => ({ ...prev, teaLeaves: prev.teaLeaves - 1, socialCapital: (prev.socialCapital || 0) + 15 }));
            if (onRecruitVisitor) onRecruitVisitor(castle.visitorKey);
            setCastle(prev => ({ ...prev, visitorGreeted: true }));
            triggerSound('victory');
            notify(isJa ? `🎉 ${visitorName}が加入！（八角コーナーに配置可能！）` : `🎉 ${visitorName} joined! You can place them on the Octagon!`);
        } else {
            triggerSound('cozy');
            setResources(prev => ({ ...prev, socialCapital: (prev.socialCapital || 0) + 12 }));
            setCastle(prev => ({ ...prev, visitorGreeted: true }));
            notify(getVisitorChatReply(visitorChar, language, visitorName));
        }
    };

    const octagonPolygonPts = OCTAGON_CORNERS.map(p => `${p.x},${p.y}`).join(' ');

    return (
        <div className="flex-1 flex flex-col bg-slate-950 text-white overflow-hidden">
            {/* Compact Top Header */}
            <div className="py-2 sm:py-2.5 bg-black/90 flex flex-wrap items-center px-3 sm:px-5 justify-between gap-2 border-b border-white/10 shrink-0">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    {userMBTI && CHARACTERS[userMBTI] && (
                        <div className="flex items-center gap-1.5 bg-gradient-to-r from-amber-950/90 to-slate-900 border border-amber-400/75 rounded-xl pl-1 pr-2.5 py-0.5 shadow-md">
                            <SamuraiSprite role={CHARACTERS[userMBTI].role} heroKey={userMBTI} isPlayer={true} size={28} />
                            <div className="leading-tight">
                                <div className="text-[8px] font-black uppercase tracking-wider text-amber-300 leading-none">
                                    👑 {isJa ? 'あなた（殿）' : 'YOU · LORD'}
                                </div>
                                <div className="text-[11px] font-black text-white truncate max-w-[96px]">
                                    {getShortHeroName(userMBTI, CHARACTERS[userMBTI].name, language)}
                                </div>
                            </div>
                        </div>
                    )}
                    <h2 className="text-base sm:text-lg font-black text-amber-300 flex items-center gap-1.5">
                        <Coffee size={18} className="text-emerald-400" />
                        {isJa ? '八角茶室・城下町' : 'Octagon Tea Town'}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-700">
                        <span className="text-yellow-400 font-bold">🪙{resources.gold}</span>
                        <span className="text-blue-300 font-bold">🍚{resources.koku}</span>
                        <span className="text-green-400 font-bold">🍵{resources.teaLeaves}</span>
                        <span className="text-pink-300 font-bold">✨{resources.socialCapital || 0}</span>
                        <span className="text-emerald-300 font-bold">😊{happiness}%</span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    {setLanguage && (
                        <button onClick={() => setLanguage(isJa ? 'en' : 'ja')} className="bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-200 border border-slate-600">
                            {isJa ? 'EN' : '日本語'}
                        </button>
                    )}
                    {startRecruit && (
                        <button onClick={() => { triggerSound('click'); startRecruit(); }} className="bg-amber-700 hover:bg-amber-600 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1">
                            <Users size={13} /> {isJa ? '部隊' : 'Squad'}
                        </button>
                    )}
                    <button
                        onClick={() => {
                            if (!onEndTurn) return;
                            triggerSound('cozy');
                            const res = onEndTurn();
                            notify(isJa
                                ? `ターン終了！ +${res.kokuIncome}🍚・+${res.goldIncome}🪙・+${res.prestigeIncome || 0}✨（無料茶会復活！）`
                                : `Turn Complete! +${res.kokuIncome}🍚, +${res.goldIncome}🪙, +${res.prestigeIncome || 0}✨ · Free Tea Festival ready!`);
                        }}
                        className="bg-green-600 hover:bg-green-500 px-3 py-1.5 rounded-lg text-xs font-bold"
                    >
                        {isJa ? 'ターン終了' : 'End Turn'}
                    </button>
                    <button data-guide="world-map-btn" onClick={() => { triggerSound('click'); setPhase('conquest_map'); }} className="bg-blue-600 hover:bg-blue-500 px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold shadow">
                        {isJa ? '全国マップ →' : 'World Map →'}
                    </button>
                </div>
            </div>

            {/* Clean Tab Bar (Compact responsive labels so all 3 tabs fit inside 390px phones with zero cutoff!) */}
            <div className="px-2.5 sm:px-5 py-1.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 shrink-0">
                <div className="flex gap-1.5 sm:gap-2">
                    <button
                        onClick={() => setActiveTab('tea_town')}
                        className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap ${activeTab === 'tea_town' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                    >
                        <Sprout size={12} /> <span className="sm:hidden">{isJa ? '八角茶' : 'Tea'}</span><span className="hidden sm:inline">{isJa ? '🍵 八角つむ茶' : '🍵 Octagon Tea'}</span>
                        {hasFreeFestival && <span className="px-1 py-0.2 rounded-full bg-amber-400 text-black text-[8px] font-black">{isJa ? '無料' : 'FREE'}</span>}
                    </button>
                    <button
                        onClick={() => setActiveTab('rules')}
                        className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap ${activeTab === 'rules' ? 'bg-amber-600 text-white shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                    >
                        <ScrollText size={12} /> <span className="sm:hidden">{isJa ? '国策・市' : 'Rules'}</span><span className="hidden sm:inline">{isJa ? `国策・市場（${activeEdict.name}）` : 'Rules & Market'}</span>
                    </button>
                    {showOmyoTab && (
                        <button
                            onClick={() => setActiveTab('omyo')}
                            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap ${activeTab === 'omyo' ? 'bg-indigo-600 text-white shadow' : !hasOmyoji ? 'bg-purple-950/90 text-amber-200 border border-amber-400/60 hover:bg-purple-900' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                        >
                            <TrendingUp size={12} /> <span className="sm:hidden">{isJa ? (hasOmyoji ? '陰陽' : '陰陽師') : (hasOmyoji ? 'Seasons' : 'Omyo-ji')}</span><span className="hidden sm:inline">{isJa ? (hasOmyoji ? '陰陽の巡り' : '🔮 陰陽師を招聘') : (hasOmyoji ? 'Magic Seasons' : '🔮 Recruit Omyo-ji')}</span>
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-mono bg-slate-950/85 border border-emerald-500/35 px-2.5 py-1 rounded-full" title={isJa ? '八角配置による自軍武将の平均バトルバフ' : 'Average Octagon Battle Buff across placed heroes'}>
                    <span className="font-sans font-black text-emerald-300">{isJa ? '平均バフ:' : 'Avg Buff:'}</span>
                    <span className="text-emerald-200">+{avgBuff.hp}HP</span>
                    <span className="text-amber-300">+{avgBuff.atk}{isJa ? '攻' : 'ATK'}</span>
                    <span className="text-sky-300">+{avgBuff.def}{isJa ? '防' : 'DEF'}</span>
                </div>
            </div>

            {toastMsg && (
                <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 border-2 border-emerald-400 text-emerald-100 px-4 py-2.5 rounded-xl shadow-2xl text-xs font-bold max-w-md text-center">
                    {toastMsg}
                </div>
            )}

            {/* TAB 1: UNIFIED OCTAGON CASTLE TEA TOWN */}
            {activeTab === 'tea_town' && (
                <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] relative">
                    {/* FLOATING PERFORMANCE SUMMARY OVERLAY (Replaces old bottom box!) */}
                    <AnimatePresence>
                        {miniStage === 'result' && pourResult && (() => {
                            const liveBanter = getTeaBanter(pourResult.h1Obj, pourResult.h2Obj, language);
                            const liveGambleTitle = pourResult.gambleType === 'stalk'
                                ? (isJa ? '🎋 隠し大吉：茶柱が立った！（倍率 2.4×）' : '🎋 Secret Omen: Upright Tea Stalk! (2.4×)')
                                : pourResult.gambleType === 'leaf'
                                    ? (isJa ? '🍃 隠し大吉：極上茶葉のおまけ（+1🍵）' : '🍃 Secret Bonus: Extra Tea Leaf (+1🍵)!')
                                    : pourResult.gambleType === 'sakura'
                                        ? (isJa ? '🌸 隠し吉兆：桜吹雪の余韻（倍率 1.75×）' : '🌸 Secret Breeze: Sakura Swirl (1.75×)!')
                                        : pourResult.gambleType === 'splash'
                                            ? (isJa ? '🍀 怪我の功名：まろやか泡立ち（倍率 1.35×）' : '🍀 Happy Splash: Lucky Swirl (1.35×)!')
                                            : null;
                            const perf = pourResult.perfScore ?? 70;
                            const gradeMeta = perf >= 88
                                ? { grade: isJa ? '極' : 'S+', stars: '★★★', label: isJa ? '利休級・神業の点前！' : 'LEGENDARY TEA MASTER!', verdict: isJa ? '完璧な連鎖と黄金注ぎ！城下中が沸き立った！' : 'Flawless chains & Golden Pour — the whole town cheers!', ring: 'border-yellow-300 shadow-[0_0_50px_rgba(250,204,21,0.45)]', badgeBg: 'from-yellow-300 via-amber-400 to-orange-500 text-black' }
                                : perf >= 72
                                    ? { grade: isJa ? '優' : 'S', stars: '★★★', label: isJa ? '見事な黄金茶会！' : 'MASTERFUL BREW!', verdict: isJa ? '香りも泡立ちも極上！武将たちの士気が急上昇！' : 'Rich aroma & silky foam — your heroes are fired up!', ring: 'border-emerald-400 shadow-[0_0_45px_rgba(52,211,153,0.4)]', badgeBg: 'from-emerald-300 via-teal-400 to-cyan-400 text-black' }
                                    : perf >= 52
                                        ? { grade: isJa ? '良' : 'A', stars: '★★☆', label: isJa ? '香り豊かな良点前' : 'GREAT COZY BREW!', verdict: isJa ? '心地よい一服！次は金色ゾーンで2.0×を狙おう！' : 'Smooth and fragrant! Aim for the gold zone next for 2.0×!', ring: 'border-sky-400 shadow-[0_0_40px_rgba(56,189,248,0.35)]', badgeBg: 'from-sky-300 to-indigo-400 text-black' }
                                        : { grade: isJa ? '和' : 'B', stars: '★☆☆', label: isJa ? 'のんびり癒やしの一服' : 'CHILL COZY SIP', verdict: isJa ? 'ほっと一息。大きな連鎖をつなぐとさらに大増収！' : 'Relaxing cup! Chain 3+ orbs next time for huge boosts!', ring: 'border-amber-400/75 shadow-[0_0_35px_rgba(251,191,36,0.3)]', badgeBg: 'from-amber-200 to-amber-400 text-black' };

                            const pourLabel = pourResult.pourTier === 'perfect'
                                ? (isJa ? `完璧 ${pourResult.pourMult.toFixed(2)}×` : `PERFECT ${pourResult.pourMult.toFixed(2)}×`)
                                : pourResult.pourTier === 'smooth'
                                    ? (isJa ? `良好 ${pourResult.pourMult.toFixed(2)}×` : `SMOOTH ${pourResult.pourMult.toFixed(2)}×`)
                                    : (isJa ? `穏やか ${pourResult.pourMult.toFixed(2)}×` : `CHILL ${pourResult.pourMult.toFixed(2)}×`);

                            return (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
                                >
                                    <motion.div
                                        initial={{ y: 34, scale: 0.9, opacity: 0 }}
                                        animate={{ y: 0, scale: 1, opacity: 1 }}
                                        exit={{ y: 20, scale: 0.94, opacity: 0 }}
                                        transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                                        className={`w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-3xl border-2 bg-gradient-to-b from-slate-900/95 via-stone-950/95 to-emerald-950/95 p-4 sm:p-5 space-y-3.5 ${gradeMeta.ring}`}
                                    >
                                        {/* Floating Performance Header: Animated Grade Seal + How Good You Did Meter */}
                                        <div className="flex items-center gap-3.5 bg-black/40 rounded-2xl p-3 border border-white/10">
                                            <motion.div
                                                initial={{ rotate: -22, scale: 0.3 }}
                                                animate={{ rotate: -6, scale: 1 }}
                                                transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.08 }}
                                                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br ${gradeMeta.badgeBg} border-2 border-white shadow-xl flex flex-col items-center justify-center shrink-0`}
                                            >
                                                <span className="text-[9px] font-black uppercase tracking-wider leading-none opacity-80">
                                                    {isJa ? '点前評価' : 'RANK'}
                                                </span>
                                                <span className="text-3xl sm:text-4xl font-black leading-none">{gradeMeta.grade}</span>
                                                <span className="text-[10px] font-black leading-none mt-0.5">{gradeMeta.stars}</span>
                                            </motion.div>
                                            <div className="min-w-0 flex-1 text-left space-y-1">
                                                <div className="text-base sm:text-lg font-black text-amber-200 leading-tight">
                                                    {gradeMeta.label}
                                                </div>
                                                <div className="text-[11px] text-slate-200 leading-snug">
                                                    {gradeMeta.verdict}
                                                </div>
                                                {/* Animated Quality Meter Bar */}
                                                <div className="flex items-center gap-2 pt-0.5">
                                                    <div className="flex-1 h-2 rounded-full bg-slate-900 border border-white/10 overflow-hidden">
                                                        <motion.div
                                                            initial={{ width: 0 }}
                                                            animate={{ width: `${perf}%` }}
                                                            transition={{ duration: 0.65, ease: 'easeOut' }}
                                                            className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-yellow-300"
                                                        />
                                                    </div>
                                                    <span className="text-[11px] font-mono font-black text-amber-300 shrink-0">{perf}/100</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Floating Performance Breakdown Badges */}
                                        <div className="flex flex-wrap justify-center gap-1.5 text-[11px] font-bold">
                                            <span className="px-2.5 py-0.5 rounded-full bg-amber-950/90 border border-amber-400/60 text-amber-200">
                                                🎯 {isJa ? `注ぎ：${pourLabel}` : `Pour: ${pourLabel}`}
                                            </span>
                                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-400/50 text-emerald-200">
                                                ✨ {isJa ? `ポップ ${pourResult.popCount}回` : `${pourResult.popCount} Pops`}
                                            </span>
                                            <span className="px-2.5 py-0.5 rounded-full bg-indigo-950/90 border border-indigo-400/50 text-indigo-200">
                                                🔥 {isJa ? `最大${pourResult.maxChain}連鎖` : `Best ${pourResult.maxChain}× Chain`}
                                            </span>
                                        </div>

                                        {liveGambleTitle && (
                                            <div className="text-center">
                                                <span className="inline-block px-3 py-1 rounded-full bg-amber-950/95 border border-yellow-300 text-xs font-black text-yellow-200 shadow">
                                                    {liveGambleTitle}
                                                </span>
                                            </div>
                                        )}

                                        {/* Integrated Tatami Shogun Dialogs (100% live-translated!) */}
                                        <TeaRoomScene
                                            hero1={pourResult.h1Obj}
                                            hero2={pourResult.h2Obj}
                                            banter={liveBanter}
                                            isWhisking={false}
                                            blendIcon="🍵"
                                            language={language}
                                        />

                                        {/* Floating Staggered Reward & Stat Pills */}
                                        <motion.div
                                            initial={{ y: 12, opacity: 0 }}
                                            animate={{ y: 0, opacity: 1 }}
                                            transition={{ delay: 0.14 }}
                                            className="flex flex-wrap justify-center gap-1.5 text-xs font-mono"
                                        >
                                            <span className="bg-yellow-950/90 border border-yellow-400/60 px-2.5 py-1 rounded-full text-yellow-300 font-black shadow">+{pourResult.finalGold} 🪙</span>
                                            <span className="bg-blue-950/90 border border-blue-400/60 px-2.5 py-1 rounded-full text-blue-300 font-black shadow">+{pourResult.finalKoku} 🍚</span>
                                            <span className="bg-pink-950/90 border border-pink-400/60 px-2.5 py-1 rounded-full text-pink-300 font-black shadow">+{pourResult.finalPrestige} ✨</span>
                                            {pourResult.finalTea > 0 && <span className="bg-green-950/90 border border-green-400/60 px-2.5 py-1 rounded-full text-green-300 font-black shadow">+{pourResult.finalTea} 🍵</span>}
                                            <span className="bg-emerald-950/90 border border-emerald-400/60 px-2.5 py-1 rounded-full text-emerald-300 font-black shadow">+{pourResult.bonusHappiness}% 😊</span>
                                            <span className="bg-purple-950/90 border border-purple-400/60 px-2.5 py-1 rounded-full text-purple-300 font-black shadow">⭐ +{pourResult.finalExp} {isJa ? '経験値' : 'EXP'}</span>
                                            <span className="bg-teal-950/90 border border-teal-400/60 px-2.5 py-1 rounded-full text-emerald-300 font-black shadow flex items-center gap-0.5"><Heart size={11} /> +{pourResult.statGain.hp}HP</span>
                                            {pourResult.statGain.atk > 0 && <span className="bg-amber-950/90 border border-amber-400/60 px-2.5 py-1 rounded-full text-amber-300 font-black shadow flex items-center gap-0.5"><Sword size={11} /> +{pourResult.statGain.atk}{isJa ? '攻' : 'ATK'}</span>}
                                            {pourResult.statGain.def > 0 && <span className="bg-sky-950/90 border border-sky-400/60 px-2.5 py-1 rounded-full text-sky-300 font-black shadow flex items-center gap-0.5"><Shield size={11} /> +{pourResult.statGain.def}{isJa ? '防' : 'DEF'}</span>}
                                        </motion.div>

                                        {/* Bond Growth & Level Ups */}
                                        {(pourResult.boostedPairs.length > 0 || (pourResult.levelUps && pourResult.levelUps.length > 0)) && (
                                            <div className="bg-black/40 border border-emerald-500/35 rounded-2xl px-3 py-2 text-center space-y-1">
                                                {pourResult.boostedPairs.length > 0 && (
                                                    <div className="flex flex-wrap justify-center gap-2 text-[11px] font-mono font-bold">
                                                        {pourResult.boostedPairs.slice(0, 3).map((bp, i) => (
                                                            <span key={i} className="text-pink-300">
                                                                ❤️ {getShortHeroName(bp.h1, CHARACTERS[bp.h1]?.name, language)}×{getShortHeroName(bp.h2, CHARACTERS[bp.h2]?.name, language)} {bp.next}/100{bp.next >= 61 ? (isJa ? ' 🤝連携可' : ' 🤝') : ''}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                                {pourResult.levelUps && pourResult.levelUps.length > 0 && (
                                                    <div className="text-xs text-amber-300 font-black animate-pulse">
                                                        🎉 {isJa ? 'レベルアップ：' : 'LEVEL UP: '}
                                                        {pourResult.levelUps.map(l => `${getHeroName(l.mbti, language)} Lv.${l.newLevel}！`).join(' · ')}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Floating Action Buttons */}
                                        <div className="flex flex-wrap justify-center gap-2 pt-1">
                                            <button onClick={() => setMiniStage('hub')} className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-full font-black text-xs sm:text-sm text-white flex items-center gap-1.5 shadow-lg">
                                                <CheckCircle2 size={15} /> {isJa ? '八角配置へ戻る' : 'Back to Octagon'}
                                            </button>
                                            {canPlayMiniGame && (
                                                <button onClick={handleStartOctagonGame} className="bg-amber-500 hover:bg-amber-400 px-4 py-2 rounded-full font-black text-xs sm:text-sm text-black flex items-center gap-1 shadow-lg">
                                                    <Sparkles size={14} /> {isJa ? 'もう一服！' : 'Pour Again!'}
                                                </button>
                                            )}
                                            <button onClick={() => { triggerSound('click'); setPhase('conquest_map'); }} className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-full font-black text-xs sm:text-sm text-white shadow-lg">
                                                {isJa ? '全国マップへ →' : 'World Map →'}
                                            </button>
                                        </div>
                                    </motion.div>
                                </motion.div>
                            );
                        })()}
                    </AnimatePresence>

                    {/* LIVE OCTAGON ARENA + SIDE/BOTTOM CONTROLS */}
                        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                            {/* LEFT/CENTER: THE INTERACTIVE 8-CORNER OCTAGON + TSUM-TSUM BOWL */}
                            <div className="lg:col-span-7 flex flex-col items-center space-y-2.5">
                                {/* Top Context Bar above Octagon */}
                                {miniStage === 'pop' ? (
                                    <div className="w-full max-w-[430px] bg-slate-900/95 border border-amber-400/60 rounded-2xl px-3 py-2 space-y-1.5 shadow-lg">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 font-mono text-xs font-black">
                                                <span className="text-yellow-300">🪙+{basket.gold}</span>
                                                <span className="text-blue-300">🍚+{basket.koku}</span>
                                                <span className="text-emerald-300">✨+{basket.prestige}</span>
                                                <span className="text-pink-300">❤️+{basket.wa}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {feverLeft > 0 && <span className="px-1.5 py-0.5 rounded bg-yellow-400 text-black text-[10px] font-black animate-pulse">{isJa ? '🔥 フィーバー 1.45×' : '🔥 FEVER 1.45×'}</span>}
                                                <span className={`font-mono font-black text-sm ${popTimeLeft <= 3 ? 'text-amber-300 animate-pulse' : 'text-emerald-300'}`}>
                                                    {Math.ceil(popTimeLeft)}{isJa ? '秒' : 's'}
                                                </span>
                                                <button onClick={triggerPourCutscene} className="px-2 py-0.5 rounded-lg bg-amber-400 text-black font-black text-[10px]">
                                                    {isJa ? '注ぐ→' : 'Pour→'}
                                                </button>
                                            </div>
                                        </div>
                                        <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                                            <div className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-yellow-300 transition-[width] duration-75" style={{ width: `${(popTimeLeft / POP_SECONDS) * 100}%` }} />
                                        </div>
                                    </div>
                                ) : miniStage === 'cutscene' ? (
                                    <div className="w-full max-w-[430px] bg-gradient-to-r from-amber-950 via-emerald-950 to-amber-950 border-2 border-yellow-300 rounded-2xl px-3 py-2 flex items-center justify-between text-xs font-black shadow-[0_0_20px_rgba(253,224,71,0.3)]">
                                        <span className="text-yellow-200 animate-pulse">{isJa ? '✨ 収穫完了！黄金注ぎへ準備…' : '✨ HARVEST COMPLETE! GET READY…'}</span>
                                        <button onClick={() => { triggerSound('victory'); setMiniStage('pour'); }} className="px-2 py-0.5 rounded-lg bg-yellow-300 text-black font-black text-[10px]">
                                            {isJa ? '今すぐ注ぐ' : 'Skip →'}
                                        </button>
                                    </div>
                                ) : miniStage === 'pour' ? (
                                    <div className="w-full max-w-[430px] bg-amber-950/90 border border-yellow-400/70 rounded-2xl px-3 py-2 flex items-center justify-between text-xs font-black">
                                        <span className="text-amber-200">{isJa ? '🎯 仕上げの黄金注ぎ！' : '🎯 STEP 2: GOLDEN POUR!'}</span>
                                        <div className="flex items-center gap-2 font-mono">
                                            <span className="text-yellow-300">🪙+{basket.gold}</span>
                                            <span className="text-blue-300">🍚+{basket.koku}</span>
                                            <span className="text-emerald-300">✨+{basket.prestige}</span>
                                            <span className="text-pink-300">❤️+{basket.wa}</span>
                                        </div>
                                    </div>
                                ) : selectedCorner !== null ? (
                                    <div className="w-full max-w-[430px] text-center text-[11px] sm:text-xs text-amber-100/95 font-bold bg-amber-950/60 border border-amber-400/60 rounded-xl px-3 py-1.5">
                                        {isJa ? `🔄 コーナー#${selectedCorner + 1}選択中 — 別の角をタップで入替、または下で変更！` : `🔄 Corner #${selectedCorner + 1} selected — tap another corner to swap, or replace below!`}
                                    </div>
                                ) : null}

                                {/* THE 8-CORNER OCTAGON PAVILION ARENA */}
                                <motion.div
                                    ref={arenaRef}
                                    onPointerMove={handleArenaPointerMove}
                                    animate={bowlShake ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
                                    transition={{ duration: 0.22 }}
                                    className={`relative w-full max-w-[430px] aspect-square select-none touch-none rounded-3xl overflow-hidden border-2 shadow-2xl transition-colors ${feverLeft > 0
                                        ? 'bg-gradient-to-b from-amber-950 via-emerald-950 to-slate-950 border-yellow-300 shadow-[0_0_40px_rgba(250,204,21,0.45)]'
                                        : 'bg-gradient-to-b from-stone-950 via-slate-900 to-emerald-950/80 border-amber-500/40'}`}
                                >
                                    {/* SVG Layer: Octagon Frame, Adjacent Bond Arcs, Active Drag Ribbon & Flashy Pop Beams */}
                                    <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none z-10">
                                        <defs>
                                            <radialGradient id="octFloor" cx="50%" cy="50%" r="50%">
                                                <stop offset="0%" stopColor="#065f46" stopOpacity="0.65" />
                                                <stop offset="68%" stopColor="#0f172a" stopOpacity="0.82" />
                                                <stop offset="100%" stopColor="#451a03" stopOpacity="0.45" />
                                            </radialGradient>
                                            <filter id="neonGlow" x="-40%" y="-40%" width="180%" height="180%">
                                                <feGaussianBlur stdDeviation="1.4" result="blur" />
                                                <feMerge>
                                                    <feMergeNode in="blur" />
                                                    <feMergeNode in="SourceGraphic" />
                                                </feMerge>
                                            </filter>
                                        </defs>

                                        {/* Octagon Pavilion Floor */}
                                        <polygon points={octagonPolygonPts} fill="url(#octFloor)" stroke="#f59e0b" strokeOpacity="0.35" strokeWidth="0.6" />
                                        {/* Inner Circular Matcha Bowl Rim */}
                                        <circle cx="50" cy="50" r="27.8" fill="#022c22" fillOpacity="0.78" stroke={feverLeft > 0 || miniStage === 'cutscene' ? '#fde047' : '#d97706'} strokeWidth={feverLeft > 0 || miniStage === 'cutscene' ? '1.4' : '0.9'} strokeOpacity="0.85" />

                                        {/* ALWAYS-VISIBLE GLOWING CHAIN LINKS BETWEEN MATCHING ADJACENT TSUMS! */}
                                        {miniStage === 'pop' && visibleLinks.map(lk => {
                                            const a = TSUM_SLOTS[lk.a];
                                            const b = TSUM_SLOTS[lk.b];
                                            const isHighlighted = (hoveredCluster.includes(lk.a) && hoveredCluster.includes(lk.b))
                                                || (dragChain.includes(lk.a) && dragChain.includes(lk.b));
                                            return (
                                                <g key={`vis-${lk.key}`}>
                                                    {/* Soft outer glow bridge */}
                                                    <line
                                                        x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                                                        stroke={isHighlighted ? '#fde047' : lk.color}
                                                        strokeWidth={isHighlighted ? '4.2' : '2.8'}
                                                        strokeOpacity={isHighlighted ? '0.65' : '0.32'}
                                                        strokeLinecap="round"
                                                    />
                                                    {/* Crisp bright core chain link */}
                                                    <line
                                                        x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                                                        stroke={isHighlighted ? '#ffffff' : lk.color}
                                                        strokeWidth={isHighlighted ? '1.8' : '1.15'}
                                                        strokeOpacity={isHighlighted ? '1' : '0.92'}
                                                        strokeLinecap="round"
                                                        filter="url(#neonGlow)"
                                                    />
                                                </g>
                                            );
                                        })}

                                        {/* 8 Octagon Perimeter Bond Lines between adjacent corners! */}
                                        {OCTAGON_CORNERS.map((p1, i) => {
                                            const p2 = OCTAGON_CORNERS[(i + 1) % 8];
                                            const s1 = octagonSlots[i];
                                            const s2 = octagonSlots[(i + 1) % 8];
                                            if (!s1 || !s2) return null;
                                            let stroke = '#475569';
                                            let width = 0.7;
                                            let dash = '1.5 1.5';
                                            if (s1.kind === 'hero' && s2.kind === 'hero') {
                                                const wa = getRelationScore(relations, s1.id, s2.id);
                                                if (wa >= 61) { stroke = '#34d399'; width = 1.45; dash = 'none'; }
                                                else { stroke = '#fbbf24'; width = 1.05; dash = '2 1.2'; }
                                            } else if (s1.kind === 'hero' || s2.kind === 'hero') {
                                                const fac = s1.kind === 'facility' ? s1.id : s2.id;
                                                stroke = fac === 'Shrine' ? '#c084fc' : fac === 'SakuraGarden' ? '#f472b6' : '#38bdf8';
                                                width = 1.15;
                                                dash = 'none';
                                            }
                                            return (
                                                <line
                                                    key={`edge-${i}`}
                                                    x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
                                                    stroke={stroke}
                                                    strokeWidth={width}
                                                    strokeDasharray={dash}
                                                    strokeOpacity="0.88"
                                                    filter={dash === 'none' ? 'url(#neonGlow)' : undefined}
                                                />
                                            );
                                        })}

                                        {/* Cutscene & Beat 2 Converging Golden Rays from all 8 corners into teacup */}
                                        {(miniStage === 'cutscene' || miniStage === 'pour') && OCTAGON_CORNERS.map((p, i) => (
                                            <line
                                                key={`ray-${i}`}
                                                x1={p.x} y1={p.y} x2="50" y2="50"
                                                stroke="#fde047"
                                                strokeOpacity={miniStage === 'cutscene' ? '0.72' : '0.35'}
                                                strokeWidth={miniStage === 'cutscene' ? '1.5' : '0.8'}
                                                strokeDasharray={miniStage === 'cutscene' ? 'none' : '2 2'}
                                                filter={miniStage === 'cutscene' ? 'url(#neonGlow)' : undefined}
                                            />
                                        ))}

                                        {/* Live Neon Drag Ribbon while tracing Tsums! */}
                                        {dragChain.length >= 2 && dragChain.slice(0, -1).map((fromIdx, k) => {
                                            const a = TSUM_SLOTS[fromIdx];
                                            const b = TSUM_SLOTS[dragChain[k + 1]];
                                            return (
                                                <line
                                                    key={`drag-${k}`}
                                                    x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                                                    stroke="#fde047"
                                                    strokeWidth="2.4"
                                                    strokeLinecap="round"
                                                    filter="url(#neonGlow)"
                                                />
                                            );
                                        })}

                                        {/* Flashy Popped Chain Lasers & Corner Energy Beams! */}
                                        {flashBeams.map(b => (
                                            <line
                                                key={b.id}
                                                x1={b.x1} y1={b.y1} x2={b.x2} y2={b.y2}
                                                stroke={b.color}
                                                strokeWidth={b.width}
                                                strokeLinecap="round"
                                                filter="url(#neonGlow)"
                                            />
                                        ))}
                                    </svg>

                                    {/* 8 OCTAGON CORNER SLOTS (Heroes & Town Facilities!) */}
                                    {OCTAGON_CORNERS.map((pt, idx) => {
                                        const slot = octagonSlots[idx];
                                        const isSel = selectedCorner === idx;
                                        const isCheer = cheeringCorner === idx;
                                        const charge = cornerCharge[idx] || 0;
                                        const heroObj = slot?.kind === 'hero' ? CHARACTERS[slot.id] : null;
                                        const hBuff = slot?.kind === 'hero' ? (heroBonuses[slot.id] || {}) : null;
                                        const facMeta = slot?.kind === 'facility' ? FACILITY_META[slot.id] : null;

                                        return (
                                            <div
                                                key={`corner-${idx}`}
                                                style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                                                className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                                            >
                                            <motion.button
                                                data-guide={idx === 0 ? 'tea-corner-0' : undefined}
                                                onClick={() => handleCornerClick(idx)}
                                                animate={isCheer ? { scale: [1, 1.32, 1.05], rotate: [0, -8, 8, 0] } : { scale: isSel ? 1.14 : 1 }}
                                                transition={{ duration: 0.35 }}
                                                className={`relative w-[46px] h-[46px] sm:w-[54px] sm:h-[54px] rounded-full border-2 flex flex-col items-center justify-center shadow-xl transition-all ${miniStage === 'hub' ? 'cursor-pointer hover:scale-110' : 'pointer-events-none'} ${isSel
                                                    ? 'border-yellow-300 ring-4 ring-amber-400/80 bg-amber-950/95 shadow-[0_0_20px_rgba(251,191,36,0.9)]'
                                                    : isCheer
                                                        ? 'border-yellow-200 ring-4 ring-yellow-300 bg-amber-900 shadow-[0_0_24px_rgba(253,224,71,1)]'
                                                        : slot?.kind === 'hero'
                                                            ? 'border-emerald-300/90 bg-slate-900/95'
                                                            : facMeta
                                                                ? facMeta.ring
                                                                : 'border-dashed border-slate-500 bg-slate-900/75 text-slate-400'}`}
                                            >
                                                {heroObj ? (
                                                    <>
                                                        <SamuraiSprite role={heroObj.role} heroKey={slot.id} isPlayer={true} size={34} />
                                                        <span className="absolute -bottom-2 px-1.5 py-[1px] rounded-full bg-slate-950/95 border border-slate-600 text-[8px] font-black text-white whitespace-nowrap leading-none">
                                                            {getShortHeroName(slot.id, heroObj.name, language)}
                                                        </span>
                                                        {miniStage === 'hub' && hBuff && (hBuff.atk > 0 || hBuff.hp > 0) && (
                                                            <span className="absolute -top-2 px-1 rounded-full bg-emerald-950/95 border border-emerald-400/70 text-[7px] font-mono font-black text-emerald-300 whitespace-nowrap leading-tight">
                                                                +{hBuff.hp}{isJa ? '体' : 'H'}{hBuff.atk > 0 ? `/+${hBuff.atk}${isJa ? '攻' : 'A'}` : ''}
                                                            </span>
                                                        )}
                                                    </>
                                                ) : facMeta ? (
                                                    <>
                                                        <span className="text-xl sm:text-2xl leading-none">{facMeta.icon}</span>
                                                        <span className="absolute -bottom-2 px-1.5 py-[1px] rounded-full bg-slate-950/95 border border-slate-600 text-[8px] font-black text-amber-200 whitespace-nowrap leading-none">
                                                            {isJa ? facMeta.jaShort : facMeta.short}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <span className="text-[10px] font-black">{isJa ? '+配置' : '+Slot'}</span>
                                                )}

                                                {/* Live Corner Energy Charge Dots during Beat 1 Pop */}
                                                {miniStage === 'pop' && slot && (
                                                    <div className="absolute -top-2 flex gap-0.5 bg-slate-950/90 px-1 py-0.5 rounded-full border border-amber-400/60">
                                                        {[0, 1, 2].map(d => (
                                                            <span key={d} className={`w-1.5 h-1.5 rounded-full ${charge > d ? 'bg-yellow-300 shadow-[0_0_6px_#fde047]' : 'bg-slate-700'}`} />
                                                        ))}
                                                    </div>
                                                )}
                                            </motion.button>
                                            </div>
                                        );
                                    })}

                                    {/* CENTER OF OCTAGON: HUB CTA / BEAT 1 TSUM BOWL / BEAT 2 GOLDEN POUR */}
                                    {miniStage === 'hub' && (
                                        <div className="absolute inset-[23%] z-20 flex flex-col items-center justify-center text-center p-2 space-y-2">
                                            <div className="text-3xl sm:text-4xl drop-shadow-[0_0_16px_rgba(52,211,153,0.75)] animate-bounce">🍵</div>
                                            <button
                                                data-guide="tea-festival-btn"
                                                onClick={handleStartOctagonGame}
                                                disabled={!canPlayMiniGame}
                                                className={`px-4 py-2.5 sm:px-5 sm:py-3 rounded-2xl font-black text-xs sm:text-sm shadow-[0_0_25px_rgba(16,185,129,0.5)] transition-transform hover:scale-105 active:scale-95 flex flex-col items-center ${canPlayMiniGame
                                                    ? 'bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 text-black'
                                                    : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'}`}
                                            >
                                                <span className="flex items-center gap-1">
                                                    <Sparkles size={15} /> {isJa ? 'つむ茶をはじめる！' : 'PLAY TSUM TEA!'}
                                                </span>
                                                <span className="text-[10px] font-extrabold opacity-85">
                                                    {hasFreeFestival ? (isJa ? '今ターン無料！' : 'FREE This Turn!') : (isJa ? '茶葉 1🍵 使用' : 'Uses 1 🍵 Tea')}
                                                </span>
                                            </button>
                                            <div className="text-[9px] sm:text-[10px] text-emerald-100/85 font-bold leading-tight max-w-[170px]">
                                                {isJa ? 'なぞって・タップで連鎖 → 黄金注ぎ！' : 'Swipe or tap Tsums → Golden Pour!'}
                                            </div>
                                        </div>
                                    )}

                                    {/* BEAT 1: 12 SYMMETRIC FLASHY TSUM-TSUM ORBS WITH LIVE CHAIN BADGES */}
                                    {miniStage === 'pop' && TSUM_SLOTS.map((pos, idx) => {
                                        const orb = orbs[idx];
                                        if (!orb) return null;
                                        const st = BASE_TSUM_STYLE[orb.type] || BASE_TSUM_STYLE.tea;
                                        const inDrag = dragChain.includes(idx);
                                        const inHover = hoveredCluster.includes(idx);
                                        const dragOrder = dragChain.indexOf(idx);
                                        const isCluster = connectedSet.has(idx);
                                        const chainBadgeCount = clusterBadges[idx];
                                        const heroObj = orb.heroMbti ? CHARACTERS[orb.heroMbti] : null;

                                        return (
                                            <div
                                                key={orb.uid}
                                                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                                                className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                                            >
                                            <motion.button
                                                data-orb-idx={idx}
                                                initial={{ scale: 0.2, opacity: 0 }}
                                                animate={{ scale: inDrag ? 1.18 : inHover ? 1.1 : 1, opacity: 1 }}
                                                whileTap={{ scale: 0.85 }}
                                                transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                                                onPointerDown={() => handleOrbPointerDown(idx)}
                                                onPointerEnter={() => {
                                                    handleOrbPointerEnter(idx);
                                                    if (!draggingRef.current && orb.type !== 'mystery') {
                                                        const cl = findOrbCluster(orbs, idx);
                                                        setHoveredCluster(cl.length >= 2 ? cl : [idx]);
                                                    }
                                                }}
                                                onPointerLeave={() => { if (!draggingRef.current) setHoveredCluster([]); }}
                                                className={`relative w-[34px] h-[34px] sm:w-[40px] sm:h-[40px] rounded-full bg-gradient-to-br ${st.bg} border-2 flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.55)] ${inDrag
                                                    ? 'ring-4 ring-yellow-300 brightness-125 shadow-[0_0_18px_#fde047]'
                                                    : inHover
                                                        ? 'ring-3 ring-yellow-200 brightness-115 shadow-[0_0_14px_rgba(253,224,71,0.8)]'
                                                        : orb.type === 'mystery'
                                                            ? 'animate-pulse ring-2 ring-white shadow-[0_0_14px_#fde047]'
                                                            : isCluster
                                                                ? 'ring-2 ring-white/90'
                                                                : 'opacity-80'}`}
                                            >
                                                <span className="pointer-events-none absolute top-1 left-2 w-2.5 h-1 rounded-full bg-white/45 rotate-[-20deg]" />
                                                {heroObj ? (
                                                    <SamuraiSprite role={heroObj.role} heroKey={orb.heroMbti} isPlayer={true} size={28} />
                                                ) : (
                                                    <span className="text-lg sm:text-xl leading-none drop-shadow">{st.icon}</span>
                                                )}
                                                {inDrag ? (
                                                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-yellow-300 text-black text-[9px] font-black flex items-center justify-center border border-black">
                                                        {dragOrder + 1}
                                                    </span>
                                                ) : chainBadgeCount >= 2 && (
                                                    <span className={`pointer-events-none absolute -top-2 -right-2 px-1 rounded-full text-[8px] font-black border shadow leading-tight ${chainBadgeCount >= 3 ? 'bg-yellow-300 text-black border-white animate-bounce' : 'bg-slate-950/95 text-amber-200 border-amber-300/80'}`}>
                                                        {chainBadgeCount}×
                                                    </span>
                                                )}
                                            </motion.button>
                                            </div>
                                        );
                                    })}

                                    {/* First-Pop Intuitive Hint Pill inside top of bowl until player pops 1 chain */}
                                    {miniStage === 'pop' && popCount === 0 && (
                                        <div className="pointer-events-none absolute top-[21.5%] left-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-full bg-black/85 border border-yellow-300/80 text-[9px] sm:text-[10px] font-black text-yellow-200 whitespace-nowrap animate-pulse">
                                            {isJa ? '👆 線でつながった玉をタップ / なぞって消そう！' : '👆 Tap or swipe linked orbs!'}
                                        </div>
                                    )}

                                    {/* TRANSITION CUTSCENE BEFORE FINAL GOLDEN POUR! */}
                                    <AnimatePresence>
                                        {miniStage === 'cutscene' && (
                                            <motion.div
                                                key={`cut-${cutsceneStep}`}
                                                initial={{ scale: 0.72, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                exit={{ scale: 1.08, opacity: 0 }}
                                                transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                                                className="absolute inset-[19%] z-40 rounded-full bg-gradient-to-b from-amber-950/95 via-slate-950/95 to-emerald-950/95 border-4 border-yellow-300 shadow-[0_0_45px_rgba(253,224,71,0.75)] flex flex-col items-center justify-center text-center p-4 space-y-2"
                                            >
                                                {cutsceneStep === 0 ? (
                                                    <>
                                                        <div className="text-3xl sm:text-4xl animate-bounce">✨🍵✨</div>
                                                        <div className="text-xs sm:text-sm font-black uppercase tracking-widest text-amber-300">
                                                            {isJa ? 'つむ収穫 完了！' : 'HARVEST COMPLETE!'}
                                                        </div>
                                                        <div className="flex flex-wrap items-center justify-center gap-1.5 font-mono text-[11px] sm:text-xs font-black bg-black/50 px-2.5 py-1 rounded-xl border border-amber-400/40">
                                                            <span className="text-yellow-300">🪙+{basket.gold}</span>
                                                            <span className="text-blue-300">🍚+{basket.koku}</span>
                                                            <span className="text-emerald-300">✨+{basket.prestige}</span>
                                                            <span className="text-pink-300">❤️+{basket.wa}</span>
                                                        </div>
                                                        <div className="text-[10px] text-emerald-200 font-bold">
                                                            {isJa ? '8角の武将たちの気が茶器に集まる…' : 'All 8 Octagon corners channel power…'}
                                                        </div>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="text-3xl sm:text-4xl animate-pulse">🎯</div>
                                                        <div className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
                                                            {isJa ? 'ファイナル・チャンス！' : 'FINAL FINISH!'}
                                                        </div>
                                                        <div className="text-base sm:text-lg font-black text-yellow-300 leading-tight">
                                                            {isJa ? 'いざ、黄金注ぎ！' : 'GOLDEN POUR!'}
                                                        </div>
                                                        <div className="text-[10px] sm:text-[11px] text-white font-bold leading-snug">
                                                            {isJa ? '金色ゾーンで1タップして全報酬2.0倍！' : '1-Tap in the GOLD zone for 2.0× ALL rewards!'}
                                                        </div>
                                                    </>
                                                )}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* FLASHY SPARKLE EXPLOSION BURSTS */}
                                    <AnimatePresence>
                                        {bursts.map(b => (
                                            <div
                                                key={b.id}
                                                style={{ left: `${b.x}%`, top: `${b.y}%` }}
                                                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30"
                                            >
                                                <motion.div
                                                    initial={{ scale: 0.4, opacity: 1 }}
                                                    animate={{ scale: 1.9, opacity: 0 }}
                                                    exit={{ opacity: 0 }}
                                                    transition={{ duration: 0.52 }}
                                                    style={{ borderColor: b.color }}
                                                    className="w-12 h-12 rounded-full border-4 flex items-center justify-center"
                                                >
                                                    {b.label && (
                                                        <span className="px-1.5 py-0.5 rounded-full bg-black/80 text-white text-[10px] font-black whitespace-nowrap">
                                                            {b.label}
                                                        </span>
                                                    )}
                                                </motion.div>
                                            </div>
                                        ))}
                                    </AnimatePresence>

                                    {/* FLASHY ARCADE CALLOUT BANNER */}
                                    <AnimatePresence>
                                        {callout && (
                                            <div key={callout.id} className="pointer-events-none absolute top-[18%] left-1/2 -translate-x-1/2 z-40">
                                                <motion.div
                                                    initial={{ scale: 0.6, opacity: 0, y: 8 }}
                                                    animate={{ scale: 1.05, opacity: 1, y: 0 }}
                                                    exit={{ scale: 0.9, opacity: 0, y: -12 }}
                                                    className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 text-black font-black text-xs sm:text-sm shadow-[0_0_20px_rgba(253,224,71,0.9)] border-2 border-white whitespace-nowrap"
                                                >
                                                    {callout.text}
                                                </motion.div>
                                            </div>
                                        )}
                                    </AnimatePresence>

                                    {/* BEAT 2: GOLDEN POUR RIGHT IN THE CENTER OF THE OCTAGON! */}
                                    {miniStage === 'pour' && (() => {
                                        const dist = Math.abs(pourCursor - 50);
                                        const inPerfect = dist <= 11;
                                        return (
                                            <div className="absolute inset-[21%] z-30 flex flex-col items-center justify-center text-center p-2.5 space-y-2.5 bg-slate-950/90 rounded-full border-2 border-yellow-300/80 shadow-[0_0_30px_rgba(250,204,21,0.45)]">
                                                <div className="text-[10px] font-black uppercase text-amber-300 leading-none">
                                                    {isJa ? '金色でタップ 2.0×！' : 'GOLD = 2.0×!'}
                                                </div>
                                                <div className="relative h-7 w-[92%] rounded-full bg-slate-900 border-2 border-slate-700 overflow-hidden">
                                                    <div className="absolute inset-y-0 left-[24%] right-[24%] bg-emerald-600/40" />
                                                    <div className="absolute inset-y-0 left-[39%] right-[39%] bg-yellow-300/75 border-x-2 border-white" />
                                                    <div
                                                        style={{ left: `${pourCursor}%` }}
                                                        className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs ${inPerfect ? 'bg-yellow-300 border-white scale-115 shadow-[0_0_12px_#fde047]' : 'bg-emerald-400 border-white'}`}
                                                    >
                                                        🍵
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={handleTapToPour}
                                                    className="px-4 py-2 rounded-full bg-gradient-to-r from-yellow-300 via-amber-400 to-emerald-400 text-black font-black text-xs sm:text-sm shadow-xl active:scale-95 flex items-center gap-1"
                                                >
                                                    <Zap size={14} /> {isJa ? '今だ！注ぐ！' : 'TAP TO POUR!'}
                                                </button>
                                            </div>
                                        );
                                    })()}
                                </motion.div>

                                {/* Legend under Octagon (hidden during Cutscene & Golden Pour to keep focus razor-sharp!) */}
                                {(miniStage === 'hub' || miniStage === 'pop') && (
                                    <div className="flex flex-wrap items-center justify-center gap-2.5 text-[10px] text-slate-300 font-bold">
                                        <span className="flex items-center gap-1 text-emerald-300"><span className="w-2.5 h-0.5 bg-emerald-400 inline-block" /> {isJa ? '絆61+ 連携' : '61+ Combo'}</span>
                                        <span className="flex items-center gap-1 text-amber-300"><span className="w-2.5 h-0.5 bg-amber-400 inline-block" /> {isJa ? '武将の絆' : 'Hero Bond'}</span>
                                        <span className="flex items-center gap-1 text-pink-300"><span className="w-2.5 h-0.5 bg-pink-400 inline-block" /> {isJa ? '桜/社バフ' : 'Sakura/Shrine'}</span>
                                        <span className="flex items-center gap-1 text-sky-300"><span className="w-2.5 h-0.5 bg-sky-400 inline-block" /> {isJa ? '水田/茶畑' : 'Rice/Tea Yield'}</span>
                                    </div>
                                )}
                            </div>

                            {/* RIGHT/BOTTOM PANEL: HUB CORNER EDITOR OR LIVE PLAY CHAIN FEED (Zero layout jump!) */}
                            <div className="lg:col-span-5 space-y-3">
                                {miniStage !== 'hub' ? (
                                    <div className="bg-slate-900/95 border border-emerald-400/50 rounded-2xl p-3.5 space-y-3 shadow-lg">
                                        <div className="flex items-center justify-between">
                                            <div className="text-xs font-black text-amber-300 uppercase tracking-wider">
                                                {miniStage === 'pop'
                                                    ? (isJa ? '⚡ ライブ連鎖ガイド' : '⚡ Live Tsum Chain Guide')
                                                    : miniStage === 'cutscene'
                                                        ? (isJa ? '✨ 黄金注ぎへ移行中' : '✨ Preparing Golden Pour')
                                                        : (isJa ? '🎯 仕上げの黄金注ぎ' : '🎯 Final Golden Pour')}
                                            </div>
                                            <span className="text-[10px] font-mono text-emerald-300 font-bold">
                                                {isJa ? `最大${basket.maxChain}連鎖` : `Best ${basket.maxChain}×`}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
                                            <div className="bg-slate-950/85 border border-yellow-500/35 rounded-xl px-2.5 py-1.5 text-yellow-200">🪙 {isJa ? '小判つむ → 小判UP' : 'Coin → +Gold'}</div>
                                            <div className="bg-slate-950/85 border border-sky-500/35 rounded-xl px-2.5 py-1.5 text-sky-200">🍚 {isJa ? '兵糧つむ → 兵糧UP' : 'Rice → +Rice'}</div>
                                            <div className="bg-slate-950/85 border border-emerald-500/35 rounded-xl px-2.5 py-1.5 text-emerald-200">🍵 {isJa ? '抹茶つむ → 威信UP' : 'Tea → +Sparkles'}</div>
                                            <div className="bg-slate-950/85 border border-pink-500/35 rounded-xl px-2.5 py-1.5 text-pink-200">🐾 {isJa ? '武将つむ → 絆＆能力' : 'Hero → +Friends & Stats'}</div>
                                        </div>

                                        {recentFeed.length > 0 && (
                                            <div className="space-y-1 pt-1 border-t border-slate-800">
                                                <div className="text-[10px] font-black text-slate-400 uppercase">{isJa ? '最近の連鎖' : 'Recent Pops'}</div>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {recentFeed.map((item, i) => (
                                                        <span key={i} className="px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-400/40 text-[10px] font-black text-emerald-200">
                                                            {item}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                /* Active Corner Replace / Relocate Panel */
                                <div className={`rounded-2xl p-3.5 border space-y-2.5 transition-all ${selectedCorner !== null ? 'bg-amber-950/35 border-amber-400/80 shadow-[0_0_20px_rgba(251,191,36,0.18)]' : 'bg-slate-900/90 border-slate-700'}`}>
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                                            <ArrowLeftRight size={14} />
                                            {selectedCorner !== null
                                                ? (isJa ? `コーナー #${selectedCorner + 1} を変更・入替` : `Replace Corner #${selectedCorner + 1}`)
                                                : (isJa ? '八角コーナー配置ガイド' : 'Octagon Corner Placement')}
                                        </div>
                                        {selectedCorner !== null && (
                                            <button onClick={() => setSelectedCorner(null)} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white font-bold">
                                                {isJa ? '解除' : 'Done'}
                                            </button>
                                        )}
                                    </div>

                                    {selectedCorner !== null ? (
                                        <div className="space-y-2.5">
                                            <div className="text-[10px] text-slate-300">
                                                {isJa ? '別の八角コーナーをタップで即時スワップ、または下から武将／施設を配置：' : 'Tap another corner to swap directly, OR pick a hero / facility below:'}
                                            </div>
                                            {/* Hero Picker */}
                                            <div>
                                                <div className="text-[10px] font-black uppercase text-emerald-300 mb-1">
                                                    {isJa ? `🐾 家臣団の武将 (${rosterHeroes.length}名) を配置・移動` : `🐾 Owned Clan Heroes (${rosterHeroes.length})`}
                                                </div>
                                                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                                                    {rosterHeroes.map(hero => {
                                                        const onCornerIdx = octagonSlots.findIndex(s => s?.kind === 'hero' && s.id === hero.mbti);
                                                        const isHere = onCornerIdx === selectedCorner;
                                                        return (
                                                            <button
                                                                key={hero.mbti}
                                                                onClick={() => handlePlaceHeroOnCorner(hero.mbti)}
                                                                className={`p-1.5 rounded-xl border flex flex-col items-center text-center transition-all ${isHere
                                                                    ? 'bg-emerald-800/80 border-emerald-300'
                                                                    : onCornerIdx !== -1
                                                                        ? 'bg-slate-800/90 border-amber-400/50 hover:border-amber-300'
                                                                        : 'bg-slate-900 border-slate-700 hover:border-emerald-400'}`}
                                                            >
                                                                <SamuraiSprite role={hero.role} heroKey={hero.mbti} isPlayer={true} size={28} />
                                                                <span className="text-[9px] font-bold text-white truncate w-full mt-0.5">
                                                                    {getShortHeroName(hero.mbti, hero.name, language)}
                                                                </span>
                                                                {onCornerIdx !== -1 && (
                                                                    <span className="text-[8px] font-mono text-amber-300">#{onCornerIdx + 1}</span>
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Facility Picker (Free if spare owned, otherwise 1-tap build & place!) */}
                                            <div>
                                                <div className="text-[10px] font-black uppercase text-amber-300 mb-1">{isJa ? '🏯 施設を配置・建設' : '🏯 Place / Build Facility'}</div>
                                                <div className="grid grid-cols-2 gap-1.5">
                                                    {FACILITY_TYPES.map(ft => {
                                                        const info = getBuildingInfo(ft, language);
                                                        const owned = buildings.filter(b => b.type === ft).length;
                                                        const placed = octagonSlots.filter(s => s?.kind === 'facility' && s.id === ft).length;
                                                        const freeSpare = owned > placed;
                                                        return (
                                                            <button
                                                                key={ft}
                                                                onClick={() => handlePlaceOrBuildFacilityOnCorner(ft)}
                                                                className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-600 hover:border-amber-400 text-left flex items-center justify-between gap-1"
                                                            >
                                                                <div className="min-w-0">
                                                                    <div className="text-[11px] font-black text-white truncate">{info.icon} {info.label}</div>
                                                                    <div className="text-[9px] text-emerald-300 truncate">{info.yieldBadge}</div>
                                                                </div>
                                                                <span className="text-[10px] font-mono font-bold text-yellow-300 shrink-0">
                                                                    {freeSpare ? (isJa ? '無料' : 'FREE') : `${info.gold}🪙`}
                                                                </span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-2 text-xs text-slate-300">
                                            <p className="text-[11px] leading-snug">
                                                {isJa
                                                    ? '左の八角形にある8つの角をタップすると、武将の配置換え・交代や、水田・茶畑・桜・社の配置ができます。'
                                                    : 'Tap any corner on the Octagon to swap heroes, swap in clanmates, or place Farms, Tea Gardens, Sakura & Shrines.'}
                                            </p>
                                            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
                                                <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-2 py-1.5 flex items-center justify-between gap-1 whitespace-nowrap">
                                                    <span className="text-slate-400">{isJa ? '毎T収入' : 'Turn Inc.'}</span>
                                                    <span><b className="text-blue-300">+{incomePreview.kokuIncome}🍚</b> <b className="text-yellow-300">+{incomePreview.goldIncome}🪙</b></span>
                                                </div>
                                                <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5">
                                                    <span className="text-slate-400">{isJa ? '配置武将: ' : 'Heroes Placed: '}</span>
                                                    <b className="text-emerald-300">{placedHeroKeys.length}/8</b>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                )}

                                {/* Compact Daily Visitor Card */}
                                {visitorChar && miniStage === 'hub' && (
                                    <div className="bg-gradient-to-br from-pink-950/70 to-purple-950/70 border border-pink-400/45 rounded-2xl p-3 space-y-2">
                                        <div className="flex items-center gap-2.5">
                                            <SamuraiSprite role={visitorChar.role} heroKey={castle.visitorKey} isPlayer={true} size={40} />
                                            <div className="min-w-0 flex-1">
                                                <div className="text-[10px] font-black uppercase text-pink-300">{isJa ? '🌸 本日の来訪武将' : '🌸 Daily Visitor'}</div>
                                                <div className="text-xs font-black text-white truncate">{visitorName}</div>
                                                <div className="text-[10px] text-slate-200 italic truncate">
                                                    {isJa ? `「${getHeroQuote(castle.visitorKey, 'ja')}」` : `"${visitorChar.quote}"`}
                                                </div>
                                            </div>
                                        </div>
                                        {castle.visitorGreeted ? (
                                            <div className="text-[11px] text-emerald-300 font-bold text-center">
                                                {isJa ? '✓ 八角茶室を満喫中！' : '✓ Enjoying tea in your Octagon Town!'}
                                            </div>
                                        ) : (
                                            <div className="flex gap-2">
                                                <button onClick={() => handleGreetVisitor(false)} className="flex-1 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold py-1.5 rounded-lg border border-slate-600">
                                                    {isJa ? '歓談 (+12✨)' : 'Chat (+12✨)'}
                                                </button>
                                                <button
                                                    onClick={() => handleGreetVisitor(true)}
                                                    disabled={(resources.teaLeaves || 0) < 1}
                                                    className="flex-1 bg-pink-600 hover:bg-pink-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold py-1.5 rounded-lg"
                                                >
                                                    {isJa ? '家臣に招く (1🍵)' : 'Recruit (1🍵)'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                </div>
            )}

            {/* TAB 2: CLAN RULES, TAX & MARKET TRADE */}
            {activeTab === 'rules' && (
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                    <div className="max-w-4xl mx-auto space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4 space-y-2.5">
                                <div className="text-xs font-black uppercase text-amber-300">{isJa ? '⚖️ 市場・商い' : '⚖️ Town Market'}</div>
                                <div className="grid grid-cols-2 gap-2">
                                    <button onClick={handleSellKoku} className="bg-slate-800 hover:bg-slate-700 border border-yellow-500/40 rounded-xl py-2.5 px-3 text-xs font-bold text-yellow-200">
                                        {isJa ? '兵糧20🍚 → 小判10🪙' : 'Sell 20🍚 → +10🪙'}
                                    </button>
                                    <button onClick={handleBuyTea} className="bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 rounded-xl py-2.5 px-3 text-xs font-bold text-emerald-200">
                                        {isJa ? '小判30🪙 → 茶葉1🍵' : 'Buy 1🍵 (30🪙)'}
                                    </button>
                                </div>
                            </div>

                            <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4 space-y-2.5">
                                <div className="flex items-center justify-between text-xs font-black uppercase text-amber-300">
                                    <span>{isJa ? '🌾 年貢（税率）' : '🌾 Tax Rate'}</span>
                                    <span className="font-mono text-emerald-300">{isJa ? `民心 ${happiness}%` : `Happy ${happiness}%`}</span>
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    {[
                                        { rate: 0.8, label: isJa ? '寛税' : 'Kind', sub: isJa ? '-20%🍚 · +5%😊' : '-20%🍚 · +5%😊' },
                                        { rate: 1.0, label: isJa ? '標準' : 'Fair', sub: isJa ? '100%🍚 · 標準' : '100%🍚 · Steady' },
                                        { rate: 1.3, label: isJa ? '重税' : 'High', sub: isJa ? '+30%🍚 · -8%😊' : '+30%🍚 · -8%😊' }
                                    ].map(p => (
                                        <button
                                            key={p.rate}
                                            onClick={() => handleSetTaxPreset(p.rate, p.label)}
                                            className={`py-2 px-1.5 rounded-xl text-xs font-bold border transition-colors flex flex-col items-center ${Math.abs((conquest.taxRate || 1.0) - p.rate) < 0.05
                                                ? 'bg-amber-500 text-black border-amber-300'
                                                : 'bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-500'}`}
                                        >
                                            <span>{p.label}</span>
                                            <span className={`text-[9px] font-mono ${Math.abs((conquest.taxRate || 1.0) - p.rate) < 0.05 ? 'text-black/80' : 'text-slate-400'}`}>{p.sub}</span>
                                        </button>
                                    ))}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                    {isJa ? '😊 民心60%以上で城の防衛率+10%・30%未満で防衛低下＆一揆リスク' : '😊 Mood ≥60% gives +10% castle defense; <30% weakens defense & risks unrest.'}
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                                {conquest.lastEdictTurn === (conquest.gameTime || 0)
                                    ? (isJa ? '📜 国策（今ターン変更済・次ターンに再変更可能）' : '📜 Clan Rules (Switched this turn — resets on End Turn)')
                                    : (isJa ? '📜 国策の選択（1ターンに1回変更可能）' : '📜 Clan Rules (1 Switch Per Turn)')}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {Object.keys(CLAN_EDICTS).map(eId => {
                                    const e = getClanEdictInfo(eId, language);
                                    const isActive = (conquest.edict || 'balanced') === e.id;
                                    const lockedThisTurn = conquest.lastEdictTurn === (conquest.gameTime || 0) && !isActive;
                                    return (
                                        <button
                                            key={e.id}
                                            disabled={lockedThisTurn}
                                            onClick={() => {
                                                if (lockedThisTurn || isActive) return;
                                                triggerSound('click');
                                                setConquest(prev => ({ ...prev, edict: e.id, lastEdictTurn: prev.gameTime || 0 }));
                                                notify(isJa ? `国策を「${e.icon} ${e.name}」に変更しました！（次の変更は次ターン）` : `Switched Clan Rule to ${e.icon} ${e.name}! (1 switch per turn)`);
                                            }}
                                            className={`p-4 rounded-2xl border-2 text-left transition-all space-y-1.5 ${isActive
                                                ? 'bg-amber-950/60 border-amber-400 shadow-lg'
                                                : lockedThisTurn
                                                    ? 'bg-slate-900/50 border-slate-800 opacity-50 cursor-not-allowed'
                                                    : 'bg-slate-900/90 border-slate-700 hover:border-slate-500'}`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm sm:text-base font-black text-white">{e.icon} {e.name}</span>
                                                {isActive && <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-black">{isJa ? '発令中' : 'ACTIVE'}</span>}
                                            </div>
                                            <div className="text-xs font-bold text-emerald-300">{e.short}</div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 3: MAGIC SEASONS / OMYO SANCTUARY (Hidden until Omyo-ji unlocks!) */}
            {activeTab === 'omyo' && showOmyoTab && (() => {
                const canAffordOmyoji = (resources.gold || 0) >= 70 && (resources.teaLeaves || 0) >= 1;
                if (!hasOmyoji) {
                    return (
                        <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
                            <div className="max-w-xl w-full bg-gradient-to-br from-purple-950/90 via-indigo-950/90 to-slate-900 border-2 border-amber-400/70 rounded-3xl p-7 text-center space-y-4 shadow-2xl">
                                <div className="text-5xl">🔮</div>
                                <h2 className="text-2xl font-black text-white">
                                    {isJa ? '陰陽師を招聘して戦場の陰陽を見抜け！' : 'Recruit a Master Omyo-ji to Foresee Omyo!'}
                                </h2>
                                <p className="text-xs text-slate-300">
                                    {isJa
                                        ? '陰陽師を招聘すると、出陣前に戦場の陰陽・部隊相性・敵大名の動向をすべて見抜けるようになります。'
                                        : 'Recruit an Omyo-ji to foresee battlefield buffs, squad fit & rival AI surges before marching!'}
                                </p>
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
                            </div>
                        </div>
                    );
                }

                return (
                    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                        <div className="max-w-5xl mx-auto space-y-5">
                            <div className="bg-gradient-to-r from-indigo-950/90 via-purple-950/90 to-slate-900/90 border border-indigo-400/40 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs uppercase tracking-widest text-indigo-300 font-bold">{isJa ? '今期の陰陽' : 'Current Magic Season'}</span>
                                        <button onClick={() => setScholarView(!scholarView)} className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border flex items-center gap-1 ${scholarView ? 'bg-amber-400 text-black border-amber-200' : 'bg-slate-800 text-slate-300 border-slate-600'}`}>
                                            <GraduationCap size={12} /> {scholarView ? (isJa ? '簡易表示' : 'Simple') : (isJa ? '詳細分析' : 'Scholar')}
                                        </button>
                                    </div>
                                    <h2 className="text-2xl font-black text-white flex items-center gap-2">
                                        <span>{omyoState?.currentRegime?.icon || '🌸'}</span>
                                        {getRegimeDisplayName(omyoState?.currentRegime, language)}
                                    </h2>
                                    <p className="text-xs text-slate-300 mt-1">
                                        {scholarView ? getRegimeDesc(omyoState?.currentRegime, language) : getKidRegimeDesc(omyoState?.currentRegime?.id, language)}
                                    </p>
                                </div>
                                <div className="flex gap-3 font-mono text-xs">
                                    <div className="bg-slate-950/80 border border-emerald-500/40 rounded-xl px-4 py-2 text-center">
                                        <div className="text-[10px] text-slate-400">{isJa ? '自軍陰陽指数' : 'Your Index'}</div>
                                        <div className="text-xl font-black text-emerald-400">{portfolioIndex.toFixed(2)}x</div>
                                    </div>
                                    <div className="bg-slate-950/80 border border-slate-700 rounded-xl px-4 py-2 text-center">
                                        <div className="text-[10px] text-slate-400">{isJa ? '天下平均' : 'Avg Index'}</div>
                                        <div className="text-xl font-black text-slate-300">{benchmarkIndex.toFixed(2)}x</div>
                                    </div>
                                </div>
                            </div>

                            {/* OMYO COUNCIL UPGRADE BANNER (After recruiting Omyo-ji + 20% land!) */}
                            {(() => {
                                const hasCouncil = Boolean(conquest.hasOmyoCouncil);
                                const totalNodes = Math.max(7, (conquest.nodes || []).length || 27);
                                const reqCount = Math.ceil(totalNodes * 0.20);
                                const pct = Math.round((ownedCountTown / totalNodes) * 100);
                                const unlocked = ownedCountTown >= reqCount;
                                const canAfford = (resources.gold || 0) >= 160 && (resources.teaLeaves || 0) >= 2 && (resources.socialCapital || 0) >= 50;
                                const maxTurns = conquest.difficulty === 'super_hard' ? 3 : 4;
                                return (
                                    <div className={`rounded-2xl p-4 border-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${hasCouncil ? 'bg-emerald-950/50 border-emerald-400/60' : unlocked ? 'bg-gradient-to-r from-amber-950/80 via-indigo-950/80 to-slate-900 border-amber-400/75' : 'bg-slate-900/90 border-slate-700'}`}>
                                        <div className="space-y-0.5">
                                            <div className="text-sm font-black text-amber-300 flex items-center gap-1.5">
                                                <span>🏛️</span> {isJa ? `陰陽評議会（最大${maxTurns}T自動進行）` : `Omyo Council (${maxTurns}-Turn Auto Mandate)`}
                                            </div>
                                            <div className="text-xs text-slate-300">
                                                {hasCouncil
                                                    ? (isJa ? `設立済み！マップ上から招集すると最大${maxTurns}ターン自動進行します（招集費・毎ターン維持費・休止期間あり）。` : `Established! Convene ${maxTurns}-turn auto-mandates on the World Map (requires convening fee, turn upkeep & cooldown).`)
                                                    : unlocked
                                                        ? (isJa ? `領土20%以上を達成！評議会を設立すると最大${maxTurns}ターン単位の自動進行が解放されます。` : `20%+ conquered! Establish the Omyo Council to unlock ${maxTurns}-turn automated conquest mandates.`)
                                                        : (isJa ? `領土20%（${reqCount}カ国）制圧で解放されます。（現在 ${ownedCountTown}/${totalNodes}カ国・${pct}%）` : `Unlocks after conquering 20% of the map (${reqCount} castles — currently ${ownedCountTown}/${totalNodes}, ${pct}%).`)}
                                            </div>
                                        </div>
                                        {!hasCouncil && unlocked && (
                                            <button
                                                onClick={() => {
                                                    if (!onUnlockOmyoCouncil) return;
                                                    const res = onUnlockOmyoCouncil();
                                                    if (res?.ok) { triggerSound('victory'); notify(res.message); }
                                                    else if (res?.message) notify(res.message);
                                                }}
                                                disabled={!canAfford}
                                                className={`shrink-0 px-4 py-2.5 rounded-xl font-black text-xs transition-all ${canAfford
                                                    ? 'bg-gradient-to-r from-amber-400 to-indigo-400 hover:from-amber-300 hover:to-indigo-300 text-black shadow-lg'
                                                    : 'bg-slate-800 text-indigo-300 border border-indigo-500/40 cursor-not-allowed'}`}
                                            >
                                                🏛️ {isJa ? '評議会を設立（160🪙＋2🍵＋50✨）' : 'Establish Council (160🪙 + 2🍵 + 50✨)'}
                                            </button>
                                        )}
                                    </div>
                                );
                            })()}

                            <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4 h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={omyoState?.history || []}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                        <XAxis dataKey="turn" tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(v) => isJa ? `第${v}T` : `T${v}`} />
                                        <YAxis domain={['auto', 'auto']} tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(v) => `${Number(v).toFixed(2)}x`} />
                                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#4f46e5', borderRadius: 10 }} />
                                        <Legend />
                                        <Line type="monotone" dataKey="portfolio" name={isJa ? '自軍' : 'Your Squad'} stroke="#34d399" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
                                        <Line type="monotone" dataKey="enemyAvg" name={isJa ? '敵大名平均' : 'Enemy Avg'} stroke="#fb7185" strokeWidth={2} dot={{ r: 2.5 }} isAnimationActive={false} />
                                        <Line type="monotone" dataKey="benchmark" name={isJa ? '天下平均' : 'Neutral Avg'} stroke="#94a3b8" strokeDasharray="4 4" dot={false} isAnimationActive={false} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                {FACTORS.map(f => {
                                    const info = getElementInfo(f, language);
                                    const ret = Math.round(parseFloat(omyoState?.currentReturns?.[f] || 0) * 100);
                                    const exp = squadExposure[f] || 0;
                                    return (
                                        <div key={f} className="bg-slate-900/90 border border-slate-700 rounded-xl p-3 space-y-1">
                                            <div className="flex items-center justify-between text-xs font-black">
                                                <span>{info.icon} {info.short}</span>
                                                <span className={ret >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{ret >= 0 ? '+' : ''}{ret}%</span>
                                            </div>
                                            <div className="text-[10px] text-slate-400 font-mono">
                                                {isJa ? `部隊露出 ${exp.toFixed(1)}/10` : `Exposure ${exp.toFixed(1)}/10`}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
};

export default EconomyPhase;
