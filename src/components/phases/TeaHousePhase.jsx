import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, ArrowLeft, Sparkles, CheckCircle2, Zap } from 'lucide-react';
import { CHARACTERS, PLAYABLE_HERO_KEYS } from '../../data/gameData';
import { getRelationScore, getRelationKey, getWaLevel } from '../../modules/profile';
import { grantHeroExp } from '../../modules/economy';
import { getHeroName } from '../../modules/translations.js';
import { getPersonalityBadge, getTeaBanter, getShortHeroName } from '../../data/kidFriendly.js';
import { triggerSound } from '../../utils/battleUtils.js';
import { SamuraiSprite, TeaRoomScene } from '../SamuraiArt.jsx';

const TEA_BLENDS = [
    {
        id: 'matcha',
        name: 'Matcha of Harmony', jaName: '和の極上抹茶',
        icon: '🍵', cost: 1, waGain: 20, prestige: 18, exp: 0, stability: 0,
        desc: '+20 Friendship & +18 ✨ Sparkles',
        jaDesc: '絆+20・威信+18✨'
    },
    {
        id: 'sencha',
        name: 'Sencha of Wisdom', jaName: '知恵の薫り煎茶',
        icon: '🌿', cost: 1, waGain: 14, prestige: 12, exp: 35, stability: 0,
        desc: '+14 Friendship, +35 ⭐ EXP each & +12 ✨',
        jaDesc: '絆+14・両名に経験値+35⭐・威信+12✨'
    },
    {
        id: 'gyokuro',
        name: 'Golden Gyokuro', jaName: '黄金の特選玉露',
        icon: '✨', cost: 2, waGain: 30, prestige: 45, exp: 20, stability: 8,
        desc: '+30 Friendship, +45 ✨, +20 EXP & +8% 😊 Happy',
        jaDesc: '絆+30・威信+45✨・経験値+20・民心+8%'
    }
];

const ROWS = 4;
const COLS = 5;
const SESSION_SECONDS = 18;

const TSUM_TYPES = [
    { id: 'matcha', icon: '🍵', bg: 'from-emerald-500 to-green-700 border-emerald-200', pts: 12 },
    { id: 'dango', icon: '🍡', bg: 'from-pink-400 to-rose-600 border-pink-200', pts: 12 },
    { id: 'sakura', icon: '🌸', bg: 'from-fuchsia-400 to-pink-600 border-fuchsia-200', pts: 12 },
    { id: 'hero1', icon: '🐾', bg: 'from-amber-400 to-orange-600 border-amber-200', pts: 16, isHero: 1 },
    { id: 'hero2', icon: '🐾', bg: 'from-sky-400 to-indigo-600 border-sky-200', pts: 16, isHero: 2 },
    { id: 'mystery', icon: '✨', bg: 'from-yellow-300 via-amber-400 to-orange-500 border-white', pts: 24, isMystery: true }
];

const TSUM_BY_ID = Object.fromEntries(TSUM_TYPES.map(t => [t.id, t]));

let nextBubbleUid = 1;
const spawnBubble = (allowMystery = true) => {
    const r = Math.random();
    let type = 'matcha';
    if (allowMystery && r < 0.085) type = 'mystery';
    else if (r < 0.28) type = 'matcha';
    else if (r < 0.47) type = 'dango';
    else if (r < 0.65) type = 'sakura';
    else if (r < 0.825) type = 'hero1';
    else type = 'hero2';
    return { uid: nextBubbleUid++, type };
};

const createInitialBoard = () =>
    Array.from({ length: ROWS }, () =>
        Array.from({ length: COLS }, () => spawnBubble(true))
    );

// Hex-like staggered neighbors (odd rows shifted right by 0.5 col, just like piled Tsum Tsums!)
const getHexNeighbors = (r, c) => {
    const isOdd = r % 2 === 1;
    const dirs = isOdd
        ? [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]]
        : [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]];
    return dirs
        .map(([dr, dc]) => [r + dr, c + dc])
        .filter(([nr, nc]) => nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS);
};

// Find all connected matching bubbles via BFS
const findCluster = (board, startR, startC) => {
    const startCell = board[startR]?.[startC];
    if (!startCell) return [];
    const targetType = startCell.type;
    const visited = new Set([`${startR},${startC}`]);
    const queue = [[startR, startC]];
    const cluster = [];
    while (queue.length > 0) {
        const [r, c] = queue.shift();
        cluster.push([r, c]);
        for (const [nr, nc] of getHexNeighbors(r, c)) {
            const key = `${nr},${nc}`;
            if (!visited.has(key) && board[nr]?.[nc]?.type === targetType) {
                visited.add(key);
                queue.push([nr, nc]);
            }
        }
    }
    return cluster;
};

// Collapse bubbles downward and refill empty top slots
const collapseAndRefill = (board, poppedCoords) => {
    const poppedSet = new Set(poppedCoords.map(([r, c]) => `${r},${c}`));
    const next = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    for (let c = 0; c < COLS; c++) {
        const survivors = [];
        for (let r = ROWS - 1; r >= 0; r--) {
            if (!poppedSet.has(`${r},${c}`) && board[r][c]) {
                survivors.push(board[r][c]);
            }
        }
        let writeR = ROWS - 1;
        for (const item of survivors) {
            next[writeR--][c] = item;
        }
        while (writeR >= 0) {
            next[writeR--][c] = spawnBubble(true);
        }
    }
    return next;
};

// Score → Chill Payout Multiplier (always >= 0.90x so it stays cozy, scaling up to 3.00x!)
const scoreToMultiplier = (score) => {
    if (score >= 420) return 3.00;
    if (score >= 300) return 2.45;
    if (score >= 200) return 1.95;
    if (score >= 120) return 1.50;
    if (score >= 60) return 1.20;
    return 0.95;
};

const TeaHousePhase = ({
    language = 'en',
    setPhase,
    availablePool = [],
    placedUnits = [],
    relations,
    setRelations,
    resources,
    setResources,
    setConquest,
    heroStats = {},
    setHeroStats
}) => {
    const isJa = language === 'ja';
    const squadSet = new Set(placedUnits.map(h => h.mbti));
    const allGuestsMap = new Map();
    [...placedUnits, ...availablePool].forEach(h => {
        if (h?.mbti && !allGuestsMap.has(h.mbti)) {
            allGuestsMap.set(h.mbti, { ...CHARACTERS[h.mbti], ...h });
        }
    });
    if (allGuestsMap.size === 0) {
        PLAYABLE_HERO_KEYS.forEach(k => allGuestsMap.set(k, { ...CHARACTERS[k], mbti: k }));
    }
    const allGuests = Array.from(allGuestsMap.values());

    const [selectedHeroes, setSelectedHeroes] = useState([]);
    const [selectedBlendId, setSelectedBlendId] = useState(TEA_BLENDS[0].id);
    const [showAllClan, setShowAllClan] = useState(false);
    const [stage, setStage] = useState('setup'); // 'setup' | 'playing' | 'result'
    const [errorMsg, setErrorMsg] = useState('');
    const [result, setResult] = useState(null);

    // Live Tsum-Tea & Timing Whisk state
    const [board, setBoard] = useState(() => createInitialBoard());
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [bestChain, setBestChain] = useState(0);
    const [perfectWhisks, setPerfectWhisks] = useState(0);
    const [timeLeft, setTimeLeft] = useState(SESSION_SECONDS);
    const [whiskPos, setWhiskPos] = useState(50); // 0..100 oscillating timing cursor
    const [whiskCooldown, setWhiskCooldown] = useState(false);
    const [feverActive, setFeverActive] = useState(false);
    const [popups, setPopups] = useState([]);
    const [luckBonuses, setLuckBonuses] = useState({ wa: 0, prestige: 0, gold: 0, tea: 0, events: [] });
    const [activeSessionMeta, setActiveSessionMeta] = useState(null);

    const finishedRef = useRef(false);
    const liveStatsRef = useRef({ score: 0, bestChain: 0, perfectWhisks: 0, luckBonuses: { wa: 0, prestige: 0, gold: 0, tea: 0, events: [] } });
    liveStatsRef.current = { score, bestChain, perfectWhisks, luckBonuses };

    const selectedBlend = TEA_BLENDS.find(b => b.id === selectedBlendId) || TEA_BLENDS[0];
    const getBlendName = (b) => (isJa ? b.jaName : b.name);
    const getBlendDesc = (b) => (isJa ? b.jaDesc : b.desc);

    const visibleGuests = showAllClan || placedUnits.length === 0
        ? allGuests
        : allGuests.filter(h => squadSet.has(h.mbti));

    const addPopup = useCallback((text, tone = 'emerald') => {
        const id = Date.now() + Math.random();
        setPopups(prev => [...prev.slice(-3), { id, text, tone }]);
        setTimeout(() => {
            setPopups(prev => prev.filter(p => p.id !== id));
        }, 1050);
    }, []);

    const toggleHero = (hero) => {
        triggerSound('click');
        setErrorMsg('');
        if (selectedHeroes.some(h => h.mbti === hero.mbti)) {
            setSelectedHeroes(selectedHeroes.filter(h => h.mbti !== hero.mbti));
        } else if (selectedHeroes.length < 2) {
            setSelectedHeroes([...selectedHeroes, hero]);
        }
    };

    const finishCeremony = useCallback((sessionMeta) => {
        if (finishedRef.current || !sessionMeta) return;
        finishedRef.current = true;

        const { blend, pair } = sessionMeta;
        const { score: finalScore, bestChain: maxChain, perfectWhisks: perfCount, luckBonuses: luck } = liveStatsRef.current;
        const [h1Obj, h2Obj] = pair;
        const h1 = h1Obj.mbti;
        const h2 = h2Obj.mbti;
        const current = getRelationScore(relations, h1, h2);
        const key = getRelationKey(h1, h2);

        // Behind-the-scenes chill luck nudge (±10% hidden flavor + lucky tea stalk chance on good runs)
        const hiddenFlavor = 0.94 + Math.random() * 0.22; // 0.94x..1.16x subtle gamble spice!
        const baseMult = scoreToMultiplier(finalScore);
        const finalMult = Math.min(3.2, Math.round(baseMult * hiddenFlavor * 100) / 100);

        const waGain = Math.max(12, Math.round(blend.waGain * finalMult)) + (luck.wa || 0);
        const prestigeGain = Math.max(10, Math.round(blend.prestige * finalMult)) + (luck.prestige || 0);
        const expGain = blend.exp > 0 ? Math.round(blend.exp * finalMult) : 0;
        const stabilityGain = blend.stability > 0 ? Math.max(4, Math.round(blend.stability * finalMult)) : 0;
        const goldGain = luck.gold || 0;
        const teaGain = (luck.tea || 0) + (finalScore >= 420 ? 1 : 0);

        const newScore = Math.min(100, current + waGain);
        const newScores = { ...(relations?.scores || {}) };
        newScores[key] = newScore;
        setRelations({ ...(relations || {}), scores: newScores });

        setResources(prev => ({
            ...prev,
            socialCapital: (prev.socialCapital || 0) + prestigeGain,
            gold: (prev.gold || 0) + goldGain,
            teaLeaves: (prev.teaLeaves || 0) + teaGain
        }));

        if (stabilityGain > 0 && setConquest) {
            setConquest(prev => ({ ...prev, stability: Math.min(100, (prev.stability ?? 100) + stabilityGain) }));
        }

        let levelUps = [];
        if (expGain > 0 && setHeroStats) {
            const expRes = grantHeroExp(heroStats, [h1, h2], expGain);
            setHeroStats(expRes.heroStats);
            levelUps = expRes.levelUps;
        }

        triggerSound(finalScore >= 240 ? 'victory' : 'heal');

        const rankInfo = finalScore >= 420
            ? { badge: '🏆', title: isJa ? '利休の極み・神業つむ茶！' : 'Legendary Tea Master!', cls: 'border-yellow-400' }
            : finalScore >= 260
                ? { badge: '🌟', title: isJa ? '黄金泡・見事な点前！' : 'Golden Foam Virtuoso!', cls: 'border-emerald-400' }
                : finalScore >= 140
                    ? { badge: '🍵', title: isJa ? '香り豊かな極上の一服' : 'Smooth & Fragrant Brew', cls: 'border-emerald-400/70' }
                    : { badge: '☕', title: isJa ? 'のんびり癒やしの一服' : 'Chill Cozy Sip', cls: 'border-sky-400/70' };

        setResult({
            blend,
            finalScore,
            finalMult,
            bestChain: maxChain,
            perfectWhisks: perfCount,
            luckEvents: luck.events || [],
            rankInfo,
            waGain,
            prestigeGain,
            expGain,
            stabilityGain,
            goldGain,
            teaGain,
            newScore,
            newLevel: getWaLevel(newScore),
            pair,
            banter: getTeaBanter(h1Obj, h2Obj, language),
            levelUps
        });
        setStage('result');
        setFeverActive(false);
    }, [relations, setRelations, setResources, setConquest, heroStats, setHeroStats, isJa, language]);

    // Smooth 60fps timing-whisk oscillation + chill 18s timer
    useEffect(() => {
        if (stage !== 'playing' || !activeSessionMeta) return;
        let rafId;
        const startTs = performance.now();
        const tick = (now) => {
            const elapsedSec = (now - startTs) / 1000;
            const remaining = Math.max(0, SESSION_SECONDS - elapsedSec);
            setTimeLeft(remaining);
            // Smooth rhythmic sine wave across 0..100 (~2.2s full cycle — relaxed, rhythmic feel!)
            const pos = 50 + 46 * Math.sin(elapsedSec * 2.85);
            setWhiskPos(pos);

            if (remaining <= 0) {
                finishCeremony(activeSessionMeta);
                return;
            }
            rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [stage, activeSessionMeta, finishCeremony]);

    // Behind-the-scenes cozy random gamble helper (called on Mystery pops & Perfect Whisks)
    const rollHiddenTeaGamble = useCallback((source) => {
        const roll = Math.random();
        if (source === 'mystery') {
            if (roll < 0.28) {
                setLuckBonuses(prev => ({
                    ...prev,
                    gold: prev.gold + 14,
                    events: [...prev.events, isJa ? '🫧 黄金泡 (+14🪙)' : '🫧 Golden Foam (+14🪙)']
                }));
                addPopup(isJa ? '🫧 黄金泡！+14🪙 +45pt' : '🫧 Golden Foam! +14🪙 +45pt', 'gold');
                return 45;
            }
            if (roll < 0.56) {
                setLuckBonuses(prev => ({
                    ...prev,
                    prestige: prev.prestige + 10,
                    events: [...prev.events, isJa ? '🎋 茶柱が立った (+10✨)' : '🎋 Tea Stalk (+10✨)']
                }));
                addPopup(isJa ? '🎋 茶柱が立った！+10✨ +40pt' : '🎋 Upright Tea Stalk! +10✨ +40pt', 'emerald');
                return 40;
            }
            if (roll < 0.78) {
                setLuckBonuses(prev => ({
                    ...prev,
                    wa: prev.wa + 8,
                    events: [...prev.events, isJa ? '🌸 桜ひとひら (+8❤️)' : '🌸 Sakura Blessing (+8❤️)']
                }));
                addPopup(isJa ? '🌸 桜ひとひら！+8❤️ +35pt' : '🌸 Sakura Blessing! +8❤️ +35pt', 'pink');
                return 35;
            }
            if (roll < 0.90) {
                setLuckBonuses(prev => ({
                    ...prev,
                    tea: prev.tea + 1,
                    events: [...prev.events, isJa ? '🍃 極上葉温存 (+1🍵)' : '🍃 Extra Leaf (+1🍵)']
                }));
                addPopup(isJa ? '🍃 極上葉！茶葉+1🍵 +50pt' : '🍃 Rare Leaf Refund! +1🍵 +50pt', 'gold');
                return 50;
            }
            // Cheeky playful puff (mild gamble miss — still gives chill points!)
            addPopup(isJa ? '💨 ぷはっ！ちょっと熱い (+12pt)' : '💨 Steamy Puff! Haha (+12pt)', 'amber');
            return 12;
        }

        // Perfect Whisk secret gamble bonus
        if (roll < 0.30) {
            setLuckBonuses(prev => ({
                ...prev,
                gold: prev.gold + 8,
                events: [...prev.events, isJa ? '✨ 見事な泡立ち (+8🪙)' : '✨ Lucky Swirl (+8🪙)']
            }));
            addPopup(isJa ? '✨ 完璧な泡！ラッキー +8🪙' : '✨ PERFECT SWIRL! Lucky +8🪙', 'gold');
            return 25;
        }
        if (roll < 0.55) {
            setLuckBonuses(prev => ({
                ...prev,
                prestige: prev.prestige + 6,
                events: [...prev.events, isJa ? '🎋 香り大吉 (+6✨)' : '🎋 Fragrant Crit (+6✨)']
            }));
            addPopup(isJa ? '🎋 絶品タイミング！+6✨' : '🎋 FRAGRANT CRIT! +6✨', 'emerald');
            return 22;
        }
        return 0;
    }, [addPopup, isJa]);

    // Tsum-Tsum Cluster Pop Handler!
    const handleTapBubble = (r, c) => {
        if (stage !== 'playing') return;
        const cell = board[r]?.[c];
        if (!cell) return;

        if (cell.type === 'mystery') {
            // Mystery bubble pops itself + all 6 hex neighbors (Tsum Bomb!) + rolls hidden gamble!
            triggerSound('victory');
            const blastCoords = [[r, c], ...getHexNeighbors(r, c)];
            const bonusPts = rollHiddenTeaGamble('mystery');
            const totalPts = Math.round((blastCoords.length * 8 + bonusPts) * (feverActive ? 1.35 : 1));
            setScore(s => s + totalPts);
            setCombo(cb => cb + 1);
            setBestChain(bc => Math.max(bc, blastCoords.length));
            setBoard(prev => collapseAndRefill(prev, blastCoords));
            return;
        }

        const cluster = findCluster(board, r, c);
        const chainLen = cluster.length;
        const meta = TSUM_BY_ID[cell.type] || TSUM_TYPES[0];
        const chainMult = chainLen >= 5 ? 2.2 : chainLen >= 4 ? 1.75 : chainLen >= 3 ? 1.4 : chainLen === 2 ? 1.15 : 0.75;
        const nextCombo = chainLen >= 2 ? combo + 1 : 0;
        const comboBonus = Math.min(1.6, 1 + nextCombo * 0.08);
        const pts = Math.round(chainLen * meta.pts * chainMult * comboBonus * (feverActive ? 1.35 : 1));

        triggerSound(chainLen >= 4 ? 'victory' : chainLen >= 2 ? 'heal' : 'cozy');
        setScore(s => s + pts);
        setCombo(nextCombo);
        setBestChain(bc => Math.max(bc, chainLen));

        if (chainLen >= 4) {
            addPopup(isJa ? `🔥 ${chainLen}つむ連鎖！+${pts}pt` : `🔥 ${chainLen}-TSUM CHAIN! +${pts}pt`, 'gold');
        } else if (chainLen >= 2) {
            addPopup(isJa ? `${meta.icon} ${chainLen}連鎖 +${pts}` : `${meta.icon} ${chainLen}x Pop +${pts}`, 'emerald');
        } else {
            addPopup(`${meta.icon} +${pts}`, 'sky');
        }

        // Hidden tiny chance (10%) on a 3+ Hero Tsum pop for extra Friendship spark!
        if (chainLen >= 3 && meta.isHero && Math.random() < 0.25) {
            setLuckBonuses(prev => ({
                ...prev,
                wa: prev.wa + 4,
                events: [...prev.events, isJa ? '🐾 仲良しつむ (+4❤️)' : '🐾 Hero Tsum Spark (+4❤️)']
            }));
            addPopup(isJa ? '🐾 仲良しつむ！絆+4❤️' : '🐾 Hero Tsum Spark! +4❤️', 'pink');
        }

        setBoard(prev => collapseAndRefill(prev, cluster));
    };

    // Rhythmic Timing-Tap Whisk Handler!
    const handleWhiskTap = useCallback(() => {
        if (stage !== 'playing' || whiskCooldown) return;
        setWhiskCooldown(true);
        setTimeout(() => setWhiskCooldown(false), 380);

        const dist = Math.abs(whiskPos - 50);
        if (dist <= 11) {
            // PERFECT TIMING! Swirl-pops the center 4 Tsums + activates mini Fever + rolls hidden gamble!
            triggerSound('victory');
            setPerfectWhisks(p => p + 1);
            setCombo(cb => cb + 2);
            setFeverActive(true);
            setTimeout(() => setFeverActive(false), 3200);

            const swirlCoords = [[1, 1], [1, 2], [2, 2], [2, 3]];
            const gamblePts = rollHiddenTeaGamble('perfect');
            const totalPts = 42 + gamblePts;
            setScore(s => s + totalPts);
            setBoard(prev => collapseAndRefill(prev, swirlCoords));
            if (gamblePts === 0) {
                addPopup(isJa ? `🌟 絶品タイミング！フィーバー +${totalPts}pt` : `🌟 PERFECT WHISK! FEVER +${totalPts}pt`, 'gold');
            }
        } else if (dist <= 24) {
            // GOOD TIMING! Gentle swirl pops 2 matching/center Tsums!
            triggerSound('heal');
            setCombo(cb => cb + 1);
            const pts = 22;
            setScore(s => s + pts);
            setBoard(prev => collapseAndRefill(prev, [[1, 2], [2, 2]]));
            addPopup(isJa ? `🍵 いい調子！+${pts}pt` : `🍵 GOOD WHISK! +${pts}pt`, 'emerald');
        } else {
            // OFF-BEAT — Still super chill! Hidden 25% "Happy Accident" lucky swirl!
            if (Math.random() < 0.25) {
                triggerSound('heal');
                setScore(s => s + 28);
                addPopup(isJa ? '🍀 怪我の功名！まろやか泡 +28pt' : '🍀 Happy Accident! Smooth Swirl +28pt', 'pink');
            } else {
                triggerSound('cozy');
                setCombo(0);
                setScore(s => s + 6);
                addPopup(isJa ? '🫧 ちゃぷん…のんびりいこう (+6)' : '🫧 Gentle splash... keep vibing (+6)', 'amber');
            }
        }
    }, [stage, whiskCooldown, whiskPos, rollHiddenTeaGamble, addPopup, isJa]);

    // Support Spacebar for chill rhythmic whisk tapping on desktop
    useEffect(() => {
        if (stage !== 'playing') return;
        const onKey = (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                handleWhiskTap();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [stage, handleWhiskTap]);

    const handleBeginCeremony = () => {
        if (selectedHeroes.length !== 2) return;
        if ((resources.teaLeaves || 0) < selectedBlend.cost) {
            setErrorMsg(isJa
                ? `茶葉が${selectedBlend.cost}🍵必要です。城下町の茶畑で収穫するか、商いで仕入れてください。`
                : `Need ${selectedBlend.cost} Tea Leaf(ves)! Pick leaves at your Tea Garden or buy at the Market.`);
            return;
        }

        triggerSound('cozy');
        setErrorMsg('');
        setResources(prev => ({ ...prev, teaLeaves: prev.teaLeaves - selectedBlend.cost }));
        finishedRef.current = false;
        setBoard(createInitialBoard());
        setScore(0);
        setCombo(0);
        setBestChain(0);
        setPerfectWhisks(0);
        setTimeLeft(SESSION_SECONDS);
        setFeverActive(false);
        setPopups([]);
        setLuckBonuses({ wa: 0, prestige: 0, gold: 0, tea: 0, events: [] });
        setResult(null);
        setActiveSessionMeta({ blend: selectedBlend, pair: [selectedHeroes[0], selectedHeroes[1]] });
        setStage('playing');
    };

    const currentRelScore = selectedHeroes.length === 2
        ? getRelationScore(relations, selectedHeroes[0].mbti, selectedHeroes[1].mbti)
        : 0;
    const currentWaLevel = selectedHeroes.length === 2 ? getWaLevel(currentRelScore) : null;
    const activePair = result ? result.pair : (activeSessionMeta ? activeSessionMeta.pair : selectedHeroes);

    return (
        <div className="flex-1 flex flex-col bg-gradient-to-b from-stone-950 via-amber-950/35 to-slate-950 text-white items-center p-3 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] relative overflow-y-auto">
            <div className="w-full max-w-4xl flex flex-col items-center my-auto">
            {stage === 'setup' && (
                <div className="w-full flex justify-start mb-2">
                    <button onClick={() => setPhase('economy')} className="px-3.5 py-1.5 bg-slate-800/90 rounded-full hover:bg-slate-700 transition-colors flex items-center gap-1.5 text-xs font-bold border border-slate-600">
                        <ArrowLeft size={14} /> {isJa ? '城下町へ戻る' : 'Back to Village'}
                    </button>
                </div>
            )}
            <h2 className="text-2xl sm:text-3xl font-black text-amber-200 mb-1 flex items-center gap-2.5">
                <Coffee size={24} className="text-emerald-400" /> {isJa ? '茶室・つむ茶リズム' : 'The Cozy Tea House'}
            </h2>
            <p className="text-xs sm:text-sm text-amber-100/80 mb-3 sm:mb-4 text-center max-w-xl">
                {isJa ? (
                    <>つながる<b className="text-emerald-300">茶つむ</b>をぽんぽん弾いて、<b className="text-amber-300">タイミング茶筅</b>で泡立てよう！✨きらきら玉には秘密の運だめしも。</>
                ) : (
                    <>Pop matching <b className="text-emerald-300">Tea Tsums</b> & tap the <b className="text-amber-300">Whisk Beat</b> in the golden zone — with cozy surprise luck behind the scenes!</>
                )}
            </p>

            {errorMsg && (
                <div className="mb-3 px-4 py-2 rounded-lg bg-red-900/70 border border-red-400 text-red-100 text-xs font-bold">
                    {errorMsg}
                </div>
            )}

            {/* LIVE COZY TATAMI TEA ROOM SCENE (Shown in setup; integrated inside floating summary on result!) */}
            {stage === 'setup' && (
                <div className="w-full max-w-4xl mb-4">
                    <TeaRoomScene
                        hero1={activePair[0]}
                        hero2={activePair[1]}
                        banter={result ? result.banter : null}
                        isWhisking={false}
                        blendIcon={(result?.blend || selectedBlend).icon}
                        language={language}
                    />
                </div>
            )}

            {/* STAGE 1: PICK 2 HEROES & TEA BLEND */}
            {stage === 'setup' && (
                <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="bg-slate-900/90 p-4 rounded-2xl border border-amber-500/30">
                        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                            <h3 className="font-bold text-amber-200 text-sm">
                                {isJa ? '1. 茶会に招く武将を2名選択' : '1. Pick 2 Buddies'}
                            </h3>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-pink-300 font-mono">✨ {resources.socialCapital || 0} · 🍵 {resources.teaLeaves}</span>
                                {placedUnits.length > 0 && (
                                    <button
                                        onClick={() => setShowAllClan(!showAllClan)}
                                        className="text-[10px] px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold"
                                    >
                                        {showAllClan
                                            ? (isJa ? '出陣部隊（5）' : 'My Team (5)')
                                            : (isJa ? `全武将（${allGuests.length}）` : `All Heroes (${allGuests.length})`)}
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                            {visibleGuests.map(hero => {
                                const isSelected = selectedHeroes.some(h => h.mbti === hero.mbti);
                                const firstSel = selectedHeroes.length === 1 && !isSelected ? selectedHeroes[0] : null;
                                const pairWa = firstSel ? getRelationScore(relations, firstSel.mbti, hero.mbti) : null;
                                const pairLv = pairWa !== null ? getWaLevel(pairWa) : null;
                                const bestSquadWa = !firstSel && placedUnits.length > 1
                                    ? Math.max(...placedUnits.filter(p => p.mbti !== hero.mbti).map(p => getRelationScore(relations, hero.mbti, p.mbti)), 0)
                                    : null;
                                const badge = getPersonalityBadge(hero.mbti, language);
                                return (
                                    <button
                                        key={hero.mbti}
                                        onClick={() => toggleHero(hero)}
                                        className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 ${isSelected
                                            ? 'bg-emerald-800/85 border-emerald-300 ring-2 ring-emerald-400/50'
                                            : 'bg-slate-800/90 border-slate-700 hover:border-amber-400/60'
                                        }`}
                                    >
                                        <SamuraiSprite role={hero.role} heroKey={hero.mbti} isPlayer={true} size={34} />
                                        <div className="min-w-0 flex-1">
                                            <div className="text-xs font-bold text-white truncate">{getShortHeroName(hero.mbti, hero.name, language)}</div>
                                            <div className="text-[9px] text-amber-200/80 truncate">{badge.icon} {badge.label}</div>
                                            {pairWa !== null ? (
                                                <div className={`text-[10px] font-bold font-mono ${pairLv === 'GOOD' ? 'text-emerald-300' : pairLv === 'BAD' ? 'text-red-300' : 'text-amber-300'}`}>
                                                    ❤️ {pairWa}/100 {pairWa >= 61 ? '🤝' : ''}
                                                </div>
                                            ) : bestSquadWa !== null && (
                                                <div className={`text-[9px] font-mono ${bestSquadWa >= 61 ? 'text-emerald-300' : 'text-slate-400'}`}>
                                                    {isJa ? '最高絆' : 'Best'} ❤️ {bestSquadWa}/100
                                                </div>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="bg-slate-900/90 p-4 rounded-2xl border border-amber-500/30 flex flex-col justify-between gap-3">
                        <div>
                            <h3 className="font-bold text-amber-200 text-sm mb-2">
                                {isJa ? '2. 振る舞う銘茶を選択' : '2. Pick a Tasty Tea Blend'}
                            </h3>
                            <div className="grid grid-cols-1 gap-2">
                                {TEA_BLENDS.map(b => (
                                    <button
                                        key={b.id}
                                        onClick={() => { triggerSound('click'); setSelectedBlendId(b.id); }}
                                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${selectedBlend.id === b.id
                                            ? 'bg-emerald-900/70 border-emerald-400'
                                            : 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                                        }`}
                                    >
                                        <div>
                                            <div className="text-xs font-bold text-white">{b.icon} {getBlendName(b)}</div>
                                            <div className="text-[11px] text-emerald-300">{getBlendDesc(b)}</div>
                                        </div>
                                        <span className="text-xs font-mono text-green-300 font-bold shrink-0 ml-2">{b.cost} 🍵</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="border-t border-slate-700 pt-3 flex flex-col items-center">
                            {selectedHeroes.length === 2 ? (
                                <>
                                    <div className="bg-black/45 px-4 py-1.5 rounded-full mb-3 text-xs">
                                        {isJa ? '❤️ 2名の絆：' : '❤️ Friendship: '}
                                        <span className={`font-black ${currentWaLevel === 'GOOD' ? 'text-emerald-400' : currentWaLevel === 'BAD' ? 'text-red-400' : 'text-amber-300'}`}>{currentRelScore}/100</span>
                                        {currentRelScore >= 61
                                            ? <span className="text-emerald-300 ml-1.5 font-bold">{isJa ? '・🤝 連携攻撃 発動可' : '· 🤝 Team Combo Ready!'}</span>
                                            : <span className="text-slate-400 ml-1.5">{isJa ? '（61以上で連携攻撃解放）' : '(61+ unlocks Team Combo!)'}</span>}
                                    </div>
                                    <button
                                        onClick={handleBeginCeremony}
                                        disabled={(resources.teaLeaves || 0) < selectedBlend.cost}
                                        className="bg-gradient-to-r from-emerald-500 to-amber-400 hover:from-emerald-400 hover:to-amber-300 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 text-black px-7 py-2.5 rounded-full font-black text-sm shadow-lg transition-transform hover:scale-105 flex items-center gap-2">
                                        <Sparkles size={17} /> {isJa ? `つむ茶を点てる！（${selectedBlend.cost} 🍵）` : `Play Whisk & Pop! (${selectedBlend.cost} 🍵)`}
                                    </button>
                                </>
                            ) : (
                                <div className="text-amber-200/70 italic text-xs text-center py-3">
                                    {isJa ? '左の一覧から武将を2名選択してください。' : 'Tap 2 heroes on the left to invite them into the tatami room!'}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* STAGE 2: TSUM-TSUM TEA BOWL + TIMING WHISK BAR (WITH HIDDEN GAMBLE LUCK) */}
            {stage === 'playing' && activeSessionMeta && (() => {
                const liveMult = scoreToMultiplier(score);
                const [h1Obj, h2Obj] = activeSessionMeta.pair;
                const inSweetSpot = Math.abs(whiskPos - 50) <= 11;
                const inGoodZone = Math.abs(whiskPos - 50) <= 24;

                return (
                    <div className={`w-full max-w-xl rounded-3xl border-2 p-3.5 sm:p-5 shadow-2xl space-y-3 transition-colors ${feverActive
                        ? 'bg-gradient-to-b from-amber-950/90 via-emerald-950/90 to-slate-950 border-yellow-300 shadow-[0_0_35px_rgba(250,204,21,0.35)]'
                        : 'bg-gradient-to-b from-stone-900/95 via-slate-900/95 to-emerald-950/85 border-amber-400/55'}`}>
                        {/* Top Score / Guests / Timer Strip */}
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                                <div className="flex -space-x-2">
                                    <div className="w-9 h-9 rounded-full bg-amber-950/90 border border-amber-400/70 flex items-center justify-center overflow-hidden">
                                        <SamuraiSprite role={h1Obj.role} heroKey={h1Obj.mbti} isPlayer={true} size={32} />
                                    </div>
                                    <div className="w-9 h-9 rounded-full bg-sky-950/90 border border-sky-400/70 flex items-center justify-center overflow-hidden">
                                        <SamuraiSprite role={h2Obj.role} heroKey={h2Obj.mbti} isPlayer={true} size={32} />
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                                        {feverActive ? (isJa ? '🔥 黄金フィーバー (1.35×)!' : '🔥 GOLDEN FEVER (1.35×)!') : getBlendName(activeSessionMeta.blend)}
                                    </div>
                                    <div className="flex items-center gap-2 font-mono text-xs">
                                        <span className="font-black text-white">{score} pt</span>
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-400/60 text-emerald-300 font-black">
                                            {liveMult.toFixed(2)}×
                                        </span>
                                        {combo >= 2 && (
                                            <span className="text-amber-300 font-black">{isJa ? `${combo}連鎖` : `${combo} COMBO`}</span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <div className="text-right font-mono">
                                    <div className="text-[9px] text-slate-400 uppercase font-bold">{isJa ? 'のこり時間' : 'Time'}</div>
                                    <div className={`text-base font-black leading-none ${timeLeft <= 4 ? 'text-amber-300 animate-pulse' : 'text-emerald-300'}`}>
                                        {Math.ceil(timeLeft)}{isJa ? '秒' : 's'}
                                    </div>
                                </div>
                                <button
                                    onClick={() => finishCeremony(activeSessionMeta)}
                                    className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-200"
                                >
                                    {isJa ? '今すぐ注ぐ' : 'Serve Now'}
                                </button>
                            </div>
                        </div>

                        {/* Chill Time Bar */}
                        <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-yellow-300 transition-[width] duration-75"
                                style={{ width: `${(timeLeft / SESSION_SECONDS) * 100}%` }}
                            />
                        </div>

                        {/* TSUM-TSUM MATCHA BOWL PLAYFIELD */}
                        <div className="relative rounded-[2rem] bg-gradient-to-b from-emerald-950/90 via-teal-950/85 to-stone-950 border-4 border-amber-700/65 shadow-inner px-3 py-3.5 sm:px-5 sm:py-4 overflow-hidden select-none">
                            {/* Floating Popups */}
                            <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1">
                                <AnimatePresence>
                                    {popups.map(p => (
                                        <motion.div
                                            key={p.id}
                                            initial={{ opacity: 0, y: 12, scale: 0.85 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: -14, scale: 0.9 }}
                                            className={`px-2.5 py-0.5 rounded-full text-xs font-black shadow-lg border whitespace-nowrap ${p.tone === 'gold'
                                                ? 'bg-amber-400 text-black border-white'
                                                : p.tone === 'pink'
                                                    ? 'bg-pink-600 text-white border-pink-200'
                                                    : p.tone === 'amber'
                                                        ? 'bg-stone-800 text-amber-200 border-amber-400/60'
                                                        : 'bg-emerald-600 text-white border-emerald-200'}`}
                                        >
                                            {p.text}
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            </div>

                            <div className="text-center text-[10px] text-emerald-200/80 font-bold mb-2">
                                {isJa ? '👆 隣り合う同じ「茶つむ」をタップで連鎖ポップ！（✨＝運だめしボム）' : '👆 Tap matching Tea Tsums to pop clusters! (✨ = Mystery Luck Bomb)'}
                            </div>

                            <div className="flex flex-col items-center gap-1.5 sm:gap-2">
                                {board.map((row, rIdx) => (
                                    <div
                                        key={rIdx}
                                        className={`flex items-center justify-center gap-1.5 sm:gap-2.5 ${rIdx % 2 === 1 ? 'translate-x-3 sm:translate-x-4' : '-translate-x-3 sm:-translate-x-4'}`}
                                    >
                                        {row.map((cell, cIdx) => {
                                            const meta = TSUM_BY_ID[cell.type] || TSUM_TYPES[0];
                                            const heroForCell = meta.isHero === 1 ? h1Obj : meta.isHero === 2 ? h2Obj : null;
                                            return (
                                                <motion.button
                                                    key={cell.uid}
                                                    layout
                                                    initial={{ scale: 0.35, opacity: 0, y: -16 }}
                                                    animate={{ scale: 1, opacity: 1, y: 0 }}
                                                    whileTap={{ scale: 0.84 }}
                                                    transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                                                    onClick={() => handleTapBubble(rIdx, cIdx)}
                                                    className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br ${meta.bg} border-2 shadow-[0_4px_10px_rgba(0,0,0,0.45)] flex items-center justify-center active:brightness-125 hover:scale-105 transition-transform ${meta.isMystery ? 'animate-pulse ring-2 ring-yellow-200/80' : ''}`}
                                                >
                                                    {/* Cute glossy Tsum highlight */}
                                                    <span className="pointer-events-none absolute top-1 left-2.5 w-3.5 h-1.5 rounded-full bg-white/40 rotate-[-18deg]" />
                                                    {heroForCell ? (
                                                        <SamuraiSprite role={heroForCell.role} heroKey={heroForCell.mbti} isPlayer={true} size={36} />
                                                    ) : (
                                                        <span className="text-2xl sm:text-[26px] leading-none drop-shadow">{meta.icon}</span>
                                                    )}
                                                </motion.button>
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* RHYTHMIC TIMING-TAP WHISK BAR */}
                        <div className="bg-slate-950/90 border border-amber-500/40 rounded-2xl p-3 space-y-2.5">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                                <span className="text-amber-300 flex items-center gap-1">
                                    <Zap size={13} /> {isJa ? 'タイミング茶筅（中央の金帯でタップ！）' : 'Rhythm Whisk (Tap in the Golden Center!)'}
                                </span>
                                <span className="text-[10px] text-slate-400 hidden sm:inline">
                                    {isJa ? 'SpaceキーもOK' : 'or press Space'}
                                </span>
                            </div>

                            {/* Timing Track */}
                            <div className="relative h-6 w-full rounded-full bg-slate-900 border border-slate-700 overflow-hidden">
                                {/* Good Zone */}
                                <div className="absolute inset-y-0 left-[26%] right-[26%] bg-emerald-700/35 border-x border-emerald-400/40" />
                                {/* Perfect Golden Sweet Spot */}
                                <div className="absolute inset-y-0 left-[39%] right-[39%] bg-gradient-to-r from-amber-400/40 via-yellow-300/65 to-amber-400/40 border-x-2 border-yellow-300" />
                                {/* Moving Whisk Indicator */}
                                <div
                                    style={{ left: `${whiskPos}%` }}
                                    className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 shadow-lg transition-colors ${inSweetSpot
                                        ? 'bg-yellow-300 border-white scale-115 shadow-[0_0_12px_rgba(253,224,71,0.95)]'
                                        : inGoodZone
                                            ? 'bg-emerald-400 border-white'
                                            : 'bg-slate-300 border-slate-700'}`}
                                />
                            </div>

                            <button
                                onClick={handleWhiskTap}
                                disabled={whiskCooldown}
                                className={`w-full py-2.5 px-4 rounded-xl font-black text-sm shadow-lg transition-all flex items-center justify-center gap-2 ${inSweetSpot
                                    ? 'bg-gradient-to-r from-yellow-300 via-amber-400 to-emerald-400 text-black scale-[1.01]'
                                    : 'bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-500 hover:to-amber-400 text-black'}`}
                            >
                                <Sparkles size={16} />
                                {isJa ? '茶筅を振る！（タイミング・タップ）' : 'Whisk on Beat! (Timing Tap)'}
                            </button>
                        </div>
                    </div>
                );
            })()}

            {/* STAGE 3: FLOATING PERFORMANCE SUMMARY OVERLAY */}
            <AnimatePresence>
                {stage === 'result' && result && (() => {
                    const liveBanter = getTeaBanter(result.pair[0], result.pair[1], language);
                    const grade = result.finalScore >= 420
                        ? { g: isJa ? '極' : 'S+', stars: '★★★', title: isJa ? '利休の極み・神業つむ茶！' : 'Legendary Tea Master!', cls: 'border-yellow-300' }
                        : result.finalScore >= 260
                            ? { g: isJa ? '優' : 'S', stars: '★★★', title: isJa ? '黄金泡・見事な点前！' : 'Golden Foam Virtuoso!', cls: 'border-emerald-400' }
                            : result.finalScore >= 140
                                ? { g: isJa ? '良' : 'A', stars: '★★☆', title: isJa ? '香り豊かな極上の一服' : 'Smooth & Fragrant Brew', cls: 'border-sky-400' }
                                : { g: isJa ? '和' : 'B', stars: '★☆☆', title: isJa ? 'のんびり癒やしの一服' : 'Chill Cozy Sip', cls: 'border-amber-400/75' };
                    return (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
                        >
                            <motion.div
                                initial={{ y: 30, scale: 0.9, opacity: 0 }}
                                animate={{ y: 0, scale: 1, opacity: 1 }}
                                exit={{ y: 16, scale: 0.94, opacity: 0 }}
                                className={`bg-slate-900/95 p-4 sm:p-5 rounded-3xl border-2 text-center max-w-lg w-full max-h-[90dvh] overflow-y-auto space-y-3 shadow-2xl ${grade.cls}`}
                            >
                                <div className="flex items-center gap-3 bg-black/40 rounded-2xl p-3 border border-white/10 text-left">
                                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-yellow-300 via-amber-400 to-emerald-400 text-black flex flex-col items-center justify-center shrink-0 border-2 border-white">
                                        <span className="text-2xl font-black leading-none">{grade.g}</span>
                                        <span className="text-[9px] font-black">{grade.stars}</span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="text-[10px] font-black uppercase tracking-wider text-slate-300">
                                            {getBlendName(result.blend)} · {result.finalScore} pt · {result.finalMult.toFixed(2)}×
                                        </div>
                                        <div className="text-lg font-black text-amber-300 leading-tight">{grade.title}</div>
                                        <div className="flex flex-wrap gap-2 text-[10px] text-slate-300 font-bold mt-0.5">
                                            <span>{isJa ? `最大連鎖：${result.bestChain}` : `Best Chain: ${result.bestChain}`}</span>
                                            <span>·</span>
                                            <span>{isJa ? `絶品茶筅：${result.perfectWhisks}回` : `Perfect Whisks: ${result.perfectWhisks}`}</span>
                                        </div>
                                    </div>
                                </div>

                                <TeaRoomScene
                                    hero1={result.pair[0]}
                                    hero2={result.pair[1]}
                                    banter={liveBanter}
                                    isWhisking={false}
                                    blendIcon={result.blend.icon}
                                    language={language}
                                />

                                <div className="flex flex-wrap justify-center gap-1.5 text-xs font-mono">
                                    <span className="bg-emerald-950/80 border border-emerald-400/50 px-2.5 py-1 rounded-full text-emerald-300 font-bold">
                                        {isJa
                                            ? `❤️ 絆 +${result.waGain}（${result.newScore}/100${result.newScore >= 61 ? ' 🤝連携可' : ''}）`
                                            : `❤️ +${result.waGain} (${result.newScore}/100${result.newScore >= 61 ? ' 🤝 COMBO!' : ''})`}
                                    </span>
                                    <span className="bg-pink-950/80 border border-pink-400/50 px-2.5 py-1 rounded-full text-pink-300 font-bold">
                                        +{result.prestigeGain} ✨{isJa ? ' 威信' : ' Sparkles'}
                                    </span>
                                    {result.expGain > 0 && (
                                        <span className="bg-purple-950/80 border border-purple-400/50 px-2.5 py-1 rounded-full text-purple-300 font-bold">
                                            +{result.expGain} ⭐ {isJa ? '経験値' : 'EXP each'}
                                        </span>
                                    )}
                                    {result.goldGain > 0 && (
                                        <span className="bg-yellow-950/80 border border-yellow-400/50 px-2.5 py-1 rounded-full text-yellow-300 font-bold">
                                            +{result.goldGain} 🪙
                                        </span>
                                    )}
                                    {result.teaGain > 0 && (
                                        <span className="bg-green-950/80 border border-green-400/50 px-2.5 py-1 rounded-full text-green-300 font-bold">
                                            +{result.teaGain} 🍵
                                        </span>
                                    )}
                                    {result.stabilityGain > 0 && (
                                        <span className="bg-amber-950/80 border border-amber-400/50 px-2.5 py-1 rounded-full text-amber-300 font-bold">
                                            +{result.stabilityGain}% 😊 {isJa ? '民心' : 'Happy'}
                                        </span>
                                    )}
                                </div>
                                {result.levelUps && result.levelUps.length > 0 && (
                                    <div className="text-xs text-amber-300 font-black animate-pulse">
                                        🎉 {isJa ? 'レベルアップ：' : 'LEVEL UP: '}
                                        {result.levelUps.map(l => `${getHeroName(l.mbti, language)} Lv.${l.newLevel}！`).join(' · ')}
                                    </div>
                                )}
                                <div className="flex justify-center gap-2.5 pt-1">
                                    <button onClick={() => { setResult(null); setStage('setup'); }} className="bg-emerald-600 hover:bg-emerald-500 px-5 py-2 rounded-full font-bold text-sm text-white flex items-center gap-1.5">
                                        <CheckCircle2 size={15} /> {isJa ? 'もう一服点てる' : 'Play Another Cup!'}
                                    </button>
                                    <button onClick={() => setPhase('economy')} className="bg-slate-700 hover:bg-slate-600 px-5 py-2 rounded-full font-bold text-sm text-white">
                                        {isJa ? '城下町へ戻る' : 'Back to Village'}
                                    </button>
                                </div>
                            </motion.div>
                        </motion.div>
                    );
                })()}
            </AnimatePresence>

            </div>
        </div>
    );
};

export default TeaHousePhase;
