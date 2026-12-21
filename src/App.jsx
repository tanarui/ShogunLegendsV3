
import React, { useState, useEffect, useRef } from 'react';
import {
  Sword, Shield, Zap, Skull, Trophy, Users, RefreshCw,
  ChevronRight, Activity, Heart, Flame, Wind, Crosshair, Star,
  ChevronsRight, MousePointerClick, RotateCw, Grid3X3, Info, AlertCircle, Lock, TrendingUp, TrendingDown, HelpCircle, Target, Crown, HeartCrack, Bot, Repeat, Hourglass, Save, Download
} from 'lucide-react';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine } from 'recharts';

// Import modules
import {
  LIKERT, MBTI_DEF, FACTOR_DEF, AXIS_META,
  calculateFactorScores, generateQuizQuestions
} from './modules/quiz.js';
import { generateFactorReturns, applyFactorReturns, createInitialOmyoState, advanceOmyoTurn } from './modules/factorReturns.js';
import { saveProfile, loadProfile, clearProfile, hasProfile, getProfileHashcode, encodeTeamHashcode, loadTeamByHashcode, getRelationScore, getRelationKey } from './modules/profile.js';
import { calculateTurnIncome, computeCastleAdjacencyBonuses, grantHeroExp } from './modules/economy.js';
import { resolveInvasion } from './modules/defense.js';
import { shuffleArray, getRoleColor, getWaBonus, getFactorScoresFromMBTI } from './utils/gameUtils.js';
import { createUnit, getEffectiveStats } from './utils/unitUtils.js';
import { startChallengeMode as buildChallengeMode, startHellMode as buildHellMode } from './utils/challengeMode.js';
import { canPlace, getRotatedPoints } from './utils/gridUtils.js';
import { CHARACTERS, SHAPES, MBTI_TYPES, GRID_SIZE, PLAYABLE_HERO_KEYS, CLAN_ROSTERS } from './data/gameData.js';
import { MAP_NODES } from './data/mapData.js';
import { KID_REGIME_DESC } from './data/kidFriendly.js';
import { t, getTranslations, getQuizQuestion, getHeroName, getHeroTitle, getSkillName, getSkillDesc } from './modules/translations.js';

// Import phase components
import IntroPhase from './components/phases/IntroPhase.jsx';
import QuizPhase from './components/phases/QuizPhase.jsx';
import QuizResultPhase from './components/phases/QuizResultPhase.jsx';
import RecruitmentPhase from './components/phases/RecruitmentPhase.jsx';
import OmyoRevealPhase from './components/phases/OmyoRevealPhase.jsx';
import BattlePhase from './components/phases/BattlePhase.jsx';
import VictoryDefeatPhase from './components/phases/VictoryDefeatPhase.jsx';
import PvPEntryPhase from './components/phases/PvPEntryPhase.jsx';
import ConquestMapPhase from './components/phases/ConquestMapPhase.jsx';
import EconomyPhase from './components/phases/EconomyPhase.jsx';
import TeaHousePhase from './components/phases/TeaHousePhase.jsx';

// Import hooks
import { useProfile } from './hooks/useProfile.js';
import { useBattleLogic } from './hooks/useBattleLogic.js';

export default function ShogunLegendsV3() {
  // Always start with intro/title screen - don't auto-load saved profile on refresh
  const initialPhase = 'intro';

  // Language state - load from localStorage or default to English
  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem('shogun_language');
      return saved === 'ja' ? 'ja' : 'en';
    } catch {
      return 'en';
    }
  });

  // Save language preference
  useEffect(() => {
    try {
      localStorage.setItem('shogun_language', language);
    } catch (e) {
      console.warn('Failed to save language preference:', e);
    }
  }, [language]);

  const [phase, setPhase] = useState(initialPhase);
  const [userMBTI, setUserMBTI] = useState(null);
  const [profileHashcode, setProfileHashcode] = useState(null);

  // Quiz State
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [factorScores, setFactorScores] = useState({});
  const [factorReturns, setFactorReturns] = useState(null);

  // --- Grand Strategy State ---
  const [resources, setResources] = useState({ gold: 60, koku: 120, teaLeaves: 2, socialCapital: 25 });
  const [heroStats, setHeroStats] = useState({}); // { mbti: { level, exp, stamina } }
  const [conquest, setConquest] = useState({
    nodes: [],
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
    },
    roads: []
  });
  const [castle, setCastle] = useState({ grid: [], unlockedSlots: 10, buildings: [], talkedToday: [], visitorKey: 'ISFJ_2', visitorGreeted: false });
  const [relations, setRelations] = useState({ scores: {}, decayTimer: 0 });
  const [omyoState, setOmyoState] = useState(() => createInitialOmyoState());
  const [lastBattleReward, setLastBattleReward] = useState(null);

  // Recruitment State
  const [recruitGrid, setRecruitGrid] = useState(
    Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null))
  );
  const [placedUnits, setPlacedUnits] = useState([]);
  const [availablePool, setAvailablePool] = useState([]);
  const [selectedRecruit, setSelectedRecruit] = useState(null);
  const [rotation, setRotation] = useState(0);
  const [hoverCell, setHoverCell] = useState(null);
  const [showRecruitExplanation, setShowRecruitExplanation] = useState(false);
  const [showOmyoReveal, setShowOmyoReveal] = useState(false);
  const [battleFx, setBattleFx] = useState(null);

  // Battle State
  const [units, setUnits] = useState([]);
  const unitsRef = useRef(units);
  const [turnQueue, setTurnQueue] = useState([]);
  const turnQueueRef = useRef(turnQueue);
  const [currentActorId, setCurrentActorId] = useState(null);
  const [battleLog, setBattleLog] = useState([]);
  const [selectedAction, setSelectedAction] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [battleStats, setBattleStats] = useState({ turns: 0, startTime: 0 });
  const [showStartOverlay, setShowStartOverlay] = useState(false);
  const [showOmyoImpact, setShowOmyoImpact] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [isChallengeMode, setIsChallengeMode] = useState(false);
  const [isHellMode, setIsHellMode] = useState(false);
  const [isPvPMode, setIsPvPMode] = useState(false);
  const [pvpHashcode, setPvpHashcode] = useState('');
  const [pvpPlayerHashcode, setPvpPlayerHashcode] = useState('');
  const [isPlayerDemoralized, setIsPlayerDemoralized] = useState(false);
  const [isAutoBattle, setIsAutoBattle] = useState(false);
  const [battleSpeed, setBattleSpeed] = useState(1); // 1 = normal, 2 = 2x fast
  const [pendingBattleCosts, setPendingBattleCosts] = useState(null);
  const [turnToken, setTurnToken] = useState(0);
  const [lastEnemyKeys, setLastEnemyKeys] = useState([]);
  const [screenShake, setScreenShake] = useState(false);

  const logRef = useRef(null);

  // Sync Refs
  useEffect(() => { unitsRef.current = units; }, [units]);
  useEffect(() => { turnQueueRef.current = turnQueue; }, [turnQueue]);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [battleLog]);

  const isCampaignMode = Boolean(!isPvPMode && conquest?.nodes?.some(n => n.status === 'owned'));

  // Handle Conquest Battle Victory or Defeat (runs once per battle conclusion, no alert())
  useEffect(() => {
    if ((phase === 'victory' || phase === 'defeat') && conquest.targetNodeId) {
      const targetId = conquest.targetNodeId;
      const nodeMeta = MAP_NODES.find(n => n.id === targetId);
      const nodeName = nodeMeta?.name || targetId;
      const tier = nodeMeta?.baseDifficulty || 1;
      const squadMbtis = placedUnits.map(u => u.mbti);

      if (phase === 'victory') {
        const alreadyOwned = conquest.nodes.some(n => n.id === targetId && n.status === 'owned');
        if (!alreadyOwned) {
          const newNodes = conquest.nodes.filter(n => n.id !== targetId);
          newNodes.push({ id: targetId, status: 'owned' });
          const newOwnedCount = newNodes.filter(n => n.status === 'owned').length;

          setConquest(prev => ({
            ...prev,
            nodes: newNodes,
            targetNodeId: null,
            coalitionActive: newOwnedCount >= 10 || prev.coalitionActive
          }));

          const goldReward = 35 + (tier * 12);
          const kokuReward = 10 + (tier * 3);
          const teaReward = 1;
          setResources(prev => ({
            ...prev,
            gold: (prev.gold || 0) + goldReward,
            koku: (prev.koku || 0) + kokuReward,
            teaLeaves: (prev.teaLeaves || 0) + teaReward,
            socialCapital: (prev.socialCapital || 0) + 10
          }));

          const expGain = 45 + (tier * 20);
          const expRes = grantHeroExp(heroStats, squadMbtis, expGain);
          setHeroStats(expRes.heroStats);

          setLastBattleReward({
            isVictory: true,
            nodeName,
            gold: goldReward,
            koku: kokuReward,
            teaLeaves: teaReward,
            expGained: expGain,
            levelUps: expRes.levelUps,
            isGrandVictory: newOwnedCount >= MAP_NODES.length
          });
        } else {
          setConquest(prev => ({ ...prev, targetNodeId: null }));
        }
      } else {
        // Defeat: clear targetNodeId so it never leaks, grant consolation EXP
        setConquest(prev => ({ ...prev, targetNodeId: null }));
        const expGain = 20;
        const expRes = grantHeroExp(heroStats, squadMbtis, expGain);
        setHeroStats(expRes.heroStats);
        setLastBattleReward({
          isVictory: false,
          nodeName,
          expGained: expGain,
          levelUps: expRes.levelUps,
          isGrandVictory: false
        });
      }
    }
  }, [phase]);

  // Initialize Quiz
  useEffect(() => {
    if (phase === 'quiz' && quizQuestions.length === 0) {
      const questions = generateQuizQuestions(shuffleArray, 30);
      setQuizQuestions(questions);
    }
  }, [phase]);

  // Load saved profile data if available
  useEffect(() => {
    // Don't load factor returns - they should be generated fresh on each deployment
    // This ensures the environmental revelation happens after strategy is set
  }, []);

  // Profile management hook
  const { handleSaveProfile: handleSaveProfileBase, handleLoadProfile, handleClearProfile } = useProfile({
    setUserMBTI,
    setFactorScores,
    setFactorReturns,
    setQuizAnswers,
    setPlacedUnits,
    setRecruitGrid,
    setProfileHashcode,
    setPhase,
    setIsPvPMode,
    setPvpHashcode,
    setPvpPlayerHashcode,
    // New setters
    setResources,
    setHeroStats,
    setConquest,
    setCastle,
    setRelations,
    setAvailablePool,
    setOmyoState,
    language
  });

  // Wrapper to pass current values
  const handleSaveProfile = (silent = false) => {
    return handleSaveProfileBase(
      userMBTI, factorScores, factorReturns, quizAnswers, placedUnits, recruitGrid,
      resources, heroStats, conquest, castle, relations, omyoState, silent
    );
  };

  // Pick 5 unique, non-clone enemy hero keys tailored to the province/clan!
  const pickNonCloneEnemyKeys = (nodeStatus = 'hostile', playerSquadKeys = []) => {
    const playerSet = new Set(playerSquadKeys);
    const preferred = shuffleArray((CLAN_ROSTERS[nodeStatus] || CLAN_ROSTERS.hostile).filter(k => !playerSet.has(k)));
    const fallbackDaimyos = shuffleArray(PLAYABLE_HERO_KEYS.filter(k => k.includes('_2') && !playerSet.has(k) && !preferred.includes(k)));
    const fallbackAll = shuffleArray(PLAYABLE_HERO_KEYS.filter(k => !playerSet.has(k) && !preferred.includes(k) && !fallbackDaimyos.includes(k)));
    const combined = [...preferred, ...fallbackDaimyos, ...fallbackAll];
    return combined.slice(0, 5);
  };

  // Recruit a Castle visitor or regional warrior into availablePool if not already present
  const recruitHeroIntoPool = (heroKey) => {
    if (!heroKey || !CHARACTERS[heroKey]) return null;
    const alreadyInSquad = placedUnits.some(u => u.mbti === heroKey);
    const alreadyInPool = availablePool.some(u => u.mbti === heroKey);
    if (!alreadyInSquad && !alreadyInPool) {
      setAvailablePool(prev => [{ ...CHARACTERS[heroKey], mbti: heroKey, isLeader: heroKey === userMBTI }, ...prev]);
    }
    return CHARACTERS[heroKey];
  };

  const handleRecruitRegionalHero = (node) => {
    const status = node?.status || 'hostile';
    const roster = CLAN_ROSTERS[status] || CLAN_ROSTERS.hostile;
    const candidate = roster.find(k => !placedUnits.some(u => u.mbti === k) && !availablePool.some(u => u.mbti === k));
    return candidate ? recruitHeroIntoPool(candidate) : null;
  };

  // Start a clean new War for Japan Conquest Campaign
  const startNewConquest = () => {
    setIsPvPMode(false);
    setIsChallengeMode(false);
    setIsHellMode(false);
    setIsAutoBattle(false);
    setLastBattleReward(null);
    setResources({ gold: 60, koku: 120, teaLeaves: 2, socialCapital: 25 });
    setHeroStats({});
    setConquest({
      nodes: [],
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
      },
      roads: []
    });
    const lesserKnown = PLAYABLE_HERO_KEYS.filter(k => k.includes('_2'));
    const firstVisitor = lesserKnown[Math.floor(Math.random() * lesserKnown.length)] || 'ISFJ_2';
    setCastle({ grid: [], unlockedSlots: 10, buildings: [], talkedToday: [], visitorKey: firstVisitor, visitorGreeted: false });
    setRelations({ scores: {}, decayTimer: 0 });
    setOmyoState(createInitialOmyoState());
    setPlacedUnits([]);
    setRecruitGrid(Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null)));
    setUnits([]);
    unitsRef.current = [];
    setPhase('conquest_start_select');
  };

  // Shared helper to construct player battle units with Campaign progression (Hero Levels, Captain Level, Castle Adjacency, Wa, Compounded Omyo & Edict)
  const buildPlayerBattleUnits = (teamUnits, leaderMBTI, returns, applyCampaignBonuses = true) => {
    const sortedTeam = [...teamUnits].sort((a, b) => a.coreX - b.coreX);
    const adjBonuses = applyCampaignBonuses ? computeCastleAdjacencyBonuses(castle, relations) : {};
    const capLevel = applyCampaignBonuses ? (conquest.captainLevel || 1) : 1;
    const edictMult = applyCampaignBonuses && conquest.edict === 'standing_army' ? 1.12 : 1.0;
    const portfolioMult = applyCampaignBonuses ? ((omyoState?.portfolioIndex || 1.0) * edictMult) : 1.0;
    const cumIndices = applyCampaignBonuses ? omyoState?.cumulativeIndices : null;

    return sortedTeam.map(u => {
      const wa = getWaBonus(leaderMBTI, u.mbti);
      const heroFactorScores = getFactorScoresFromMBTI(u.mbti);
      const factorMods = returns ? applyFactorReturns(u, returns, heroFactorScores, cumIndices) : {};
      const heroLevel = applyCampaignBonuses ? (heroStats[u.mbti]?.level || 1) : 1;
      const heroAdj = adjBonuses[u.mbti] || {};
      const unit = createUnit(u.mbti, true, null, wa.stats, u.isLeader || u.mbti === leaderMBTI, factorMods, heroLevel, heroAdj, capLevel, portfolioMult);
      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });
  };

  // Battle logic hook
  const {
    triggerAnim,
    applyDamage,
    nextTurn,
    executeAttack,
    executeSkill,
    executeSkillEffect,
    runAI: runAIFromHook,
    handleAction: handleActionFromHook
  } = useBattleLogic({
    units,
    unitsRef,
    turnQueueRef,
    relations,
    isHellMode,
    language,
    setUnits,
    setBattleLog,
    setScreenShake,
    setPhase,
    setIsPlayerDemoralized,
    setTurnQueue,
    setCurrentActorId,
    setSelectedAction,
    setProcessing,
    setBattleStats,
    setTurnToken,
    setBattleFx,
    processing,
    isAutoBattle,
    battleSpeed
  });

  // --- INIT ---
  const handleQuizAnswer = (value) => {
    const currentQ = quizQuestions[quizIndex];
    const updatedAnswers = { ...quizAnswers, [currentQ.id]: value };
    setQuizAnswers(updatedAnswers);

    if (quizIndex < quizQuestions.length - 1) {
      setTimeout(() => setQuizIndex(quizIndex + 1), 150);
    } else {
      // Quiz complete - calculate results including the final answer
      const results = calculateFactorScores(updatedAnswers, quizQuestions);
      setFactorScores(results.factorScores);
      setUserMBTI(results.mbti);
      setPhase('quiz_result');
    }
  };

  const startRecruitFor = (leaderKeyOverride = null, forceReset = false) => {
    const leaderKey = leaderKeyOverride || userMBTI;
    const leaderChanged = Boolean(forceReset || (placedUnits.length > 0 && !placedUnits.some(u => u.mbti === leaderKey)));
    const activePlaced = leaderChanged ? [] : placedUnits;
    const placedSet = new Set(activePlaced.map(u => u.mbti));
    const pool = shuffleArray(
      PLAYABLE_HERO_KEYS.filter(k => k !== leaderKey && !placedSet.has(k))
    ).map(k => ({ ...CHARACTERS[k], mbti: k }));

    const leaderChar = { ...CHARACTERS[leaderKey], mbti: leaderKey, isLeader: true };
    const fullPool = placedSet.has(leaderKey) ? pool : [leaderChar, ...pool];

    setAvailablePool(fullPool);

    if (activePlaced.length === 0) {
      setRecruitGrid(Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null)));
      setPlacedUnits([]);
      setSelectedRecruit(leaderChar);
    } else {
      setSelectedRecruit(placedSet.has(leaderKey) ? null : leaderChar);
    }

    setPhase('recruit');
  };

  const handleMBTISelect = (type) => {
    setUserMBTI(type);
    const derivedScores = getFactorScoresFromMBTI(type);
    setFactorScores(derivedScores);
    // Reset stale squad if leader changed or starting a fresh Quick Battle!
    startRecruitFor(type, !isCampaignMode);
  };

  // Start a full 20-land Adventure directly from Quiz Result with your matched hero!
  const startCampaignWithHero = (heroKey) => {
    startNewConquest();
    setUserMBTI(heroKey);
    setFactorScores(getFactorScoresFromMBTI(heroKey));
  };

  const startRecruit = () => startRecruitFor(userMBTI);

  // --- RECRUIT LOGIC ---
  const handleGridClick = (gx, gy) => {
    const occupantMBTI = recruitGrid[gy][gx];
    if (occupantMBTI) {
      const unitToRemove = placedUnits.find(u => u.mbti === occupantMBTI);
      if (unitToRemove) {
        removeUnit(unitToRemove);
      }
      return;
    }

    if (!selectedRecruit) return;
    const points = getRotatedPoints(selectedRecruit, rotation, SHAPES);
    if (canPlace(recruitGrid, points, gx, gy, GRID_SIZE)) {
      const newGrid = recruitGrid.map(row => [...row]);
      points.forEach(([dx, dy]) => { newGrid[gy + dy][gx + dx] = selectedRecruit.mbti; });
      setRecruitGrid(newGrid);
      setPlacedUnits([...placedUnits, { ...selectedRecruit, coreX: gx, coreY: gy, points, rotation }]);
      setAvailablePool(availablePool.filter(c => c.mbti !== selectedRecruit.mbti));
      setSelectedRecruit(null);
      setRotation(0);
      setHoverCell(null);
    }
  };

  const removeUnit = (unit) => {
    const newGrid = recruitGrid.map(row => [...row]);
    unit.points.forEach(([dx, dy]) => { if (newGrid[unit.coreY + dy]) newGrid[unit.coreY + dy][unit.coreX + dx] = null; });
    setRecruitGrid(newGrid);
    setPlacedUnits(placedUnits.filter(u => u.mbti !== unit.mbti));
    const charData = { ...CHARACTERS[unit.mbti], mbti: unit.mbti, isLeader: unit.mbti === userMBTI };
    if (charData.isLeader) {
      setAvailablePool([charData, ...availablePool]);
      setSelectedRecruit(charData);
    } else {
      setAvailablePool([...availablePool, charData]);
    }
  };

  const hasLeader = placedUnits.some(u => u.mbti === userMBTI);

  const autoFillTeam = (preset = 'balanced') => {
    let grid = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));
    let unitsList = [];
    const allPlayable = PLAYABLE_HERO_KEYS.map(k => ({ ...CHARACTERS[k], mbti: k, isLeader: k === userMBTI }));
    const leader = allPlayable.find(u => u.mbti === userMBTI) || allPlayable[0];

    // Place Leader first (center 2,2 or first valid spot)
    const placeHeroOnGrid = (hero) => {
      if (!hero) return false;
      const tryCoords = hero.isLeader ? [[2, 2], [2, 1], [1, 2], [2, 3], [3, 2]] : [];
      for (const [cx, cy] of tryCoords) {
        for (let rot = 0; rot < 4; rot++) {
          const pts = getRotatedPoints(hero, rot, SHAPES);
          if (canPlace(grid, pts, cx, cy, GRID_SIZE)) {
            pts.forEach(([dx, dy]) => { grid[cy + dy][cx + dx] = hero.mbti; });
            unitsList.push({ ...hero, coreX: cx, coreY: cy, points: pts, rotation: rot });
            return true;
          }
        }
      }
      for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
          for (let rot = 0; rot < 4; rot++) {
            const pts = getRotatedPoints(hero, rot, SHAPES);
            if (canPlace(grid, pts, x, y, GRID_SIZE)) {
              pts.forEach(([dx, dy]) => { grid[y + dy][x + dx] = hero.mbti; });
              unitsList.push({ ...hero, coreX: x, coreY: y, points: pts, rotation: rot });
              return true;
            }
          }
        }
      }
      return false;
    };

    placeHeroOnGrid(leader);
    let candidates = allPlayable.filter(c => c.mbti !== leader.mbti);

    if (preset === 'omyo' && omyoState?.currentReturns) {
      // Score each hero by fit with current Omyo Season
      candidates = [...candidates].sort((a, b) => {
        const scoreHero = (h) => {
          const fs = getFactorScoresFromMBTI(h.mbti);
          return Object.entries(omyoState.currentReturns).reduce((acc, [f, r]) => acc + (fs[f] || 0) * parseFloat(r || 0), 0);
        };
        return scoreHero(b) - scoreHero(a);
      });
    } else if (preset === 'wa') {
      // Sort by highest Wa compatibility with Leader
      candidates = [...candidates].sort((a, b) => {
        const waA = getWaBonus(userMBTI, a.mbti);
        const waB = getWaBonus(userMBTI, b.mbti);
        const val = (w) => (w.stats.hp || 0) + (w.stats.atk || 0) * 3;
        return val(waB) - val(waA);
      });
    } else {
      // Balanced preset: prefer 1 of each missing role (Guardian, Warlord, Duelist, Tactician) so we never get 3 healers!
      const desiredRoles = ['Guardian', 'Warlord', 'Duelist', 'Tactician'];
      const prioritized = [];
      const shuffled = shuffleArray(candidates);
      desiredRoles.forEach(role => {
        if (role !== leader.role) {
          const match = shuffled.find(c => c.role === role && !prioritized.includes(c));
          if (match) prioritized.push(match);
        }
      });
      candidates = [...prioritized, ...shuffled.filter(c => !prioritized.includes(c))];
    }

    for (let i = 0; i < candidates.length && unitsList.length < 5; i++) {
      placeHeroOnGrid(candidates[i]);
    }

    setRecruitGrid(grid);
    setPlacedUnits(unitsList);
    const placedSet = new Set(unitsList.map(u => u.mbti));
    setAvailablePool(allPlayable.filter(c => !placedSet.has(c.mbti)));
    setSelectedRecruit(null);
  };

  // --- BATTLE LOGIC ---
  const handleDeploy = () => {
    // CAMPAIGN FLOW CHECK: If in Conquest Mode (player owns at least 1 province) and not attacking a specific target node
    const ownedCount = (conquest?.nodes || []).filter(n => n.status === 'owned').length;
    if (ownedCount > 0 && !conquest.targetNodeId) {
      // Auto-build a cozy starter Castle courtyard if Castle is empty so the player has immediate Wa & Farm bonuses and can jump straight to the Map!
      if ((castle.buildings || []).length === 0 && placedUnits.length > 0) {
        const starterSpots = [[4, 4], [5, 4], [4, 5], [5, 5], [3, 4]];
        const starterHouses = placedUnits.slice(0, 5).map((u, idx) => ({
          type: 'House',
          id: u.mbti,
          x: starterSpots[idx][0],
          y: starterSpots[idx][1]
        }));
        starterHouses.push({ type: 'RicePaddy', id: `RicePaddy_start`, x: 3, y: 5, readyToHarvest: true });
        setCastle(prev => ({ ...prev, buildings: starterHouses }));
      }
      setPhase('conquest_map');
      return;
    }

    // Standard Skirmish Mode: Generate factor returns and proceed to Omyo Reveal
    const returns = generateFactorReturns();
    setFactorReturns(returns);

    const myBattleUnits = buildPlayerBattleUnits(placedUnits, userMBTI, returns, false);

    const enemyKeys = shuffleArray(Object.keys(CHARACTERS).filter(k => k !== 'TRUMP' && k !== 'DROID')).slice(0, 5);
    const enemies = enemyKeys.map((k, i) => {
      const heroFactorScores = getFactorScoresFromMBTI(k);
      const factorMods = returns ? applyFactorReturns({ mbti: k }, returns, heroFactorScores) : {};
      const unit = createUnit(k, false, `enemy_${i}`, {}, i === 2, factorMods);
      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });

    const allUnits = [...myBattleUnits, ...enemies];
    setUnits(allUnits);
    unitsRef.current = allUnits;
    setLastEnemyKeys(enemyKeys);
    setPhase('omyo_reveal');
    setShowOmyoReveal(true);
  };

  // Generate team hashcode for sharing (encodes team data directly)
  const getTeamHashcode = () => {
    if (placedUnits.length >= 5) {
      const teamHashcode = encodeTeamHashcode({
        placedUnits,
        mbti: userMBTI,
        factorScores
      });
      return teamHashcode;
    }
    return null;
  };

  const startBattleOverlays = () => {
    // OmyoRevealPhase already displayed factor returns; enter battle directly (Charts button remains in battle header)
    setShowOmyoImpact(false);
    setShowStartOverlay(false);
  };

  const proceedToBattle = () => {
    // If units already exist (from Omyo reveal), use them; otherwise create new ones
    // Check both state and ref to handle async state updates
    const currentUnitsFromState = units;
    const currentUnitsFromRef = unitsRef.current;
    // Prefer ref if it has more units (more up-to-date), otherwise use state
    const unitsToUse = currentUnitsFromRef.length >= currentUnitsFromState.length ? currentUnitsFromRef : currentUnitsFromState;

    console.log('proceedToBattle called:', {
      phase,
      stateUnitsCount: currentUnitsFromState.length,
      refUnitsCount: currentUnitsFromRef.length,
      unitsToUseCount: unitsToUse.length,
      isPvPMode,
      playerUnitsInState: currentUnitsFromState.filter(u => u.isPlayer).length,
      enemyUnitsInState: currentUnitsFromState.filter(u => !u.isPlayer).length,
      playerUnitsInRef: currentUnitsFromRef.filter(u => u.isPlayer).length,
      enemyUnitsInRef: currentUnitsFromRef.filter(u => !u.isPlayer).length,
      usingRef: currentUnitsFromRef.length >= currentUnitsFromState.length
    });

    // For PvP rematch, always check ref first since handlePvPRematch updates it immediately
    // Check if we have valid PvP units in ref (both player and enemy teams)
    const refPlayerUnits = currentUnitsFromRef.filter(u => u.isPlayer);
    const refEnemyUnits = currentUnitsFromRef.filter(u => !u.isPlayer);
    const statePlayerUnits = currentUnitsFromState.filter(u => u.isPlayer);
    const stateEnemyUnits = currentUnitsFromState.filter(u => !u.isPlayer);

    // For PvP mode, prefer ref (most up-to-date), but fall back to state if ref is empty
    const pvpUnits = isPvPMode ? (
      (currentUnitsFromRef.length > 0 && refPlayerUnits.length > 0 && refEnemyUnits.length > 0)
        ? currentUnitsFromRef
        : (currentUnitsFromState.length > 0 && statePlayerUnits.length > 0 && stateEnemyUnits.length > 0)
          ? currentUnitsFromState
          : null
    ) : null;

    if (isPvPMode && pvpUnits && pvpUnits.length >= 10) {
      console.log('proceedToBattle: Using PvP rematch units', {
        source: pvpUnits === currentUnitsFromRef ? 'ref' : 'state',
        total: pvpUnits.length,
        player: pvpUnits.filter(u => u.isPlayer).length,
        enemy: pvpUnits.filter(u => !u.isPlayer).length,
        phase,
        refCount: currentUnitsFromRef.length,
        stateCount: currentUnitsFromState.length
      });
      const allUnits = pvpUnits;
      const initialQueue = [...allUnits].sort((a, b) => b.spd - a.spd).map(u => u.id);
      const firstActorId = initialQueue.shift();
      setUnits(allUnits); // Sync state with ref
      unitsRef.current = allUnits; // Ensure ref stays in sync
      setTurnQueue(initialQueue);
      turnQueueRef.current = initialQueue; // Sync ref immediately
      setCurrentActorId(firstActorId);
      setBattleStats({ turns: 0, startTime: Date.now() });
      setBattleLog([]);
      startBattleOverlays();
      setIsChallengeMode(false);
      setIsHellMode(false);
      setIsPlayerDemoralized(false);
      setIsAutoBattle(isPvPMode);
      setProcessing(false);
      setSelectedAction(null);
      setPhase('battle');
      return;
    }

    // Check if we have units from state or ref (for non-PvP or when PvP ref check failed)
    // For PvP, also check if we have 10 units (5 player + 5 enemy) even if phase isn't exactly 'omyo_reveal'
    const hasValidUnits = unitsToUse.length > 0 && (
      phase === 'omyo_reveal' ||
      (isPvPMode && unitsToUse.length >= 10 && unitsToUse.filter(u => u.isPlayer).length >= 5 && unitsToUse.filter(u => !u.isPlayer).length >= 5)
    );

    if (hasValidUnits) {
      // Units already created in handleDeploy, just proceed to battle
      const playerUnits = unitsToUse.filter(u => u.isPlayer);
      const enemyUnits = unitsToUse.filter(u => !u.isPlayer);
      console.log('Proceeding to battle with units:', unitsToUse.length, 'Player units:', playerUnits.length, 'Enemy units:', enemyUnits.length);
      console.log('Unit details:', {
        playerUnits: playerUnits.map(u => ({ id: u.id, name: u.name, currentHp: u.currentHp })),
        enemyUnits: enemyUnits.map(u => ({ id: u.id, name: u.name, currentHp: u.currentHp })),
        usingState: currentUnitsFromState.length > 0,
        usingRef: currentUnitsFromRef.length > 0
      });

      // Verify we have both teams
      if (playerUnits.length === 0) {
        console.error('proceedToBattle: No player units found!', {
          stateUnits: currentUnitsFromState.length,
          refUnits: currentUnitsFromRef.length
        });
        alert('No player units found. Please try rematch again.');
        return;
      }
      if (enemyUnits.length === 0) {
        console.error('proceedToBattle: No enemy units found!', {
          stateUnits: currentUnitsFromState.length,
          refUnits: currentUnitsFromRef.length,
          allUnits: unitsToUse.map(u => ({ id: u.id, name: u.name, isPlayer: u.isPlayer }))
        });
        alert('No enemy units found. Please try rematch again.');
        return;
      }

      // Ensure we're using the most up-to-date units from ref
      const allUnits = unitsRef.current.length > 0 ? unitsRef.current : unitsToUse;
      console.log('proceedToBattle - Final units check:', {
        usingRef: unitsRef.current.length > 0,
        totalUnits: allUnits.length,
        playerUnits: allUnits.filter(u => u.isPlayer).length,
        enemyUnits: allUnits.filter(u => !u.isPlayer).length
      });

      // Double-check we have both teams before proceeding
      const finalPlayerUnits = allUnits.filter(u => u.isPlayer);
      const finalEnemyUnits = allUnits.filter(u => !u.isPlayer);
      if (finalPlayerUnits.length === 0 || finalEnemyUnits.length === 0) {
        console.error('proceedToBattle: Missing teams after final check!', {
          playerUnits: finalPlayerUnits.length,
          enemyUnits: finalEnemyUnits.length,
          allUnitIds: allUnits.map(u => ({ id: u.id, name: u.name, isPlayer: u.isPlayer }))
        });
        alert('Teams are incomplete. Please try rematch again.');
        return;
      }

      // Update state with the final units to ensure consistency
      setUnits(allUnits);
      unitsRef.current = allUnits;

      const initialQueue = [...allUnits].sort((a, b) => b.spd - a.spd).map(u => u.id);
      const firstActorId = initialQueue.shift();
      setTurnQueue(initialQueue);
      turnQueueRef.current = initialQueue; // Sync ref immediately
      setCurrentActorId(firstActorId);
      setBattleStats({ turns: 0, startTime: Date.now() });
      setBattleLog([]);
      startBattleOverlays();
      setIsChallengeMode(false);
      setIsHellMode(false);
      setIsPlayerDemoralized(false);
      // Force auto battle in PvP mode, otherwise persist previous setting
      setIsAutoBattle(prev => isPvPMode || prev);
      setProcessing(false);
      setSelectedAction(null);
      setPhase('battle');
      return;
    }

    // Otherwise, create units (for rematch or other cases)
    console.log('proceedToBattle: Falling through to unit creation (no existing units found)');

    // CRITICAL: If we're in PvP mode and units weren't found, this is an error
    // PvP rematch should have already set units via handlePvPRematch
    if (isPvPMode) {
      console.error('proceedToBattle: PvP mode but no units found! This should not happen for PvP rematch.', {
        stateUnits: currentUnitsFromState.length,
        refUnits: currentUnitsFromRef.length,
        phase,
        pvpHashcode,
        pvpPlayerHashcode
      });
      alert('PvP rematch failed to load units. Please try rematch again or go back to PvP Entry.');
      return;
    }

    let myBattleUnits = [];
    let enemies = [];

    // PvP Mode: Load both teams from hashcodes
    // Check if both hashcodes are provided (not empty strings)
    const normalizedEnemyHashcode = (pvpHashcode || '').trim();
    const normalizedPlayerHashcode = (pvpPlayerHashcode || '').trim();
    const hasPlayerHashcode = normalizedPlayerHashcode.length === 9;
    const hasEnemyHashcode = normalizedEnemyHashcode.length === 9;

    console.log('proceedToBattle PvP check:', {
      isPvPMode,
      pvpHashcode: normalizedEnemyHashcode,
      pvpPlayerHashcode: normalizedPlayerHashcode,
      hasPlayerHashcode,
      hasEnemyHashcode
    });

    if (isPvPMode && hasEnemyHashcode && hasPlayerHashcode) {
      // Load player team from hashcode
      const playerTeamData = loadTeamByHashcode(normalizedPlayerHashcode);
      console.log('Loading PvP player team with hashcode:', normalizedPlayerHashcode, 'Result:', playerTeamData);
      if (!playerTeamData || !playerTeamData.placedUnits || playerTeamData.placedUnits.length < 5) {
        alert(`Could not load player team with hashcode: ${normalizedPlayerHashcode}.\n\nMake sure:\n1. The hashcode is correct\n2. The team has been deployed at least once\n3. You're using the exact hashcode`);
        setIsPvPMode(false);
        setPvpHashcode('');
        setPvpPlayerHashcode('');
        return;
      }

      // Load enemy team from hashcode
      const enemyTeamData = loadTeamByHashcode(normalizedEnemyHashcode);
      console.log('Loading PvP enemy team with hashcode:', normalizedEnemyHashcode, 'Result:', enemyTeamData);
      if (!enemyTeamData || !enemyTeamData.placedUnits || enemyTeamData.placedUnits.length < 5) {
        alert(`Could not load enemy team with hashcode: ${normalizedEnemyHashcode}.\n\nMake sure:\n1. The hashcode is correct\n2. The team has been deployed at least once\n3. You're using the exact hashcode`);
        setIsPvPMode(false);
        setPvpHashcode('');
        setPvpPlayerHashcode('');
        return;
      }

      // Create player units from hashcode
      const sortedPlayerTeam = [...playerTeamData.placedUnits].sort((a, b) => a.coreX - b.coreX);
      myBattleUnits = sortedPlayerTeam.map(u => {
        const wa = getWaBonus(playerTeamData.mbti, u.mbti);
        const heroFactorScores = getFactorScoresFromMBTI(u.mbti);
        const factorMods = factorReturns ? applyFactorReturns(u, factorReturns, heroFactorScores) : {};
        const unit = createUnit(u.mbti, true, null, wa.stats, u.isLeader, factorMods);
        if (unit.role === 'Guardian') unit.isGuarding = true;
        return unit;
      });

      // Create enemy units from hashcode
      const sortedEnemyTeam = [...enemyTeamData.placedUnits].sort((a, b) => a.coreX - b.coreX);
      enemies = sortedEnemyTeam.map((u, i) => {
        const wa = getWaBonus(enemyTeamData.mbti, u.mbti);
        const heroFactorScores = getFactorScoresFromMBTI(u.mbti);
        const factorMods = factorReturns ? applyFactorReturns(u, factorReturns, heroFactorScores) : {};
        const unit = createUnit(u.mbti, false, `enemy_${i}`, wa.stats, u.isLeader, factorMods);
        if (unit.role === 'Guardian') unit.isGuarding = true;
        return unit;
      });

      setLastEnemyKeys(enemyTeamData.placedUnits.map(u => u.mbti));
    } else if (isPvPMode && hasEnemyHashcode) {
      // Legacy PvP mode: Load only enemy team from hashcode, use profile for player team
      console.log('PvP Legacy Mode - Using profile for player, hashcode for enemy');

      if (!placedUnits || placedUnits.length < 5) {
        alert('Profile does not have a deployed team. Please load your profile or provide a player team hashcode.');
        return;
      }

      const sortedMyTeam = [...placedUnits].sort((a, b) => a.coreX - b.coreX);
      myBattleUnits = sortedMyTeam.map(u => {
        const wa = getWaBonus(userMBTI, u.mbti);
        const heroFactorScores = getFactorScoresFromMBTI(u.mbti);
        const factorMods = factorReturns ? applyFactorReturns(u, factorReturns, heroFactorScores) : {};
        const unit = createUnit(u.mbti, true, null, wa.stats, u.isLeader, factorMods);
        if (unit.role === 'Guardian') unit.isGuarding = true;
        return unit;
      });

      console.log('PvP Legacy Mode - Loading enemy team with hashcode:', normalizedEnemyHashcode);
      const enemyTeamData = loadTeamByHashcode(normalizedEnemyHashcode);
      console.log('PvP Legacy Mode - Enemy team data:', enemyTeamData);
      if (enemyTeamData && enemyTeamData.placedUnits && enemyTeamData.placedUnits.length >= 5) {
        const sortedEnemyTeam = [...enemyTeamData.placedUnits].sort((a, b) => a.coreX - b.coreX);
        enemies = sortedEnemyTeam.map((u, i) => {
          const wa = getWaBonus(enemyTeamData.mbti, u.mbti);
          const heroFactorScores = getFactorScoresFromMBTI(u.mbti);
          const factorMods = factorReturns ? applyFactorReturns(u, factorReturns, heroFactorScores) : {};
          const unit = createUnit(u.mbti, false, `enemy_${i}`, wa.stats, u.isLeader, factorMods);
          if (unit.role === 'Guardian') unit.isGuarding = true;
          return unit;
        });
        console.log('PvP Legacy Mode - Created enemy units:', enemies.length, 'from hashcode:', normalizedEnemyHashcode);
        setLastEnemyKeys(enemyTeamData.placedUnits.map(u => u.mbti));
      } else {
        console.error('PvP Legacy Mode - Failed to load enemy team:', { normalizedEnemyHashcode, enemyTeamData });
        alert(`Could not load team with hashcode: ${normalizedEnemyHashcode}.\n\nMake sure:\n1. The hashcode is correct (${normalizedEnemyHashcode})\n2. The team has been deployed at least once by the owner\n3. You're using the exact hashcode shown in the profile`);
        setIsPvPMode(false);
        setPvpHashcode('');
        return;
      }
    } else if (isPvPMode && !hasEnemyHashcode) {
      // PvP mode but no valid enemy hashcode - this shouldn't happen
      console.error('PvP mode is set but enemy hashcode is invalid:', normalizedEnemyHashcode);
      alert('PvP mode is active but enemy hashcode is missing or invalid. Please go back to PvP Entry.');
      setIsPvPMode(false);
      setPvpHashcode('');
      return;
    } else {
      // Normal Mode: Use placed units for player team
      console.log('Normal mode - not PvP');
      const sortedMyTeam = [...placedUnits].sort((a, b) => a.coreX - b.coreX);
      myBattleUnits = sortedMyTeam.map(u => {
        const wa = getWaBonus(userMBTI, u.mbti);
        const heroFactorScores = getFactorScoresFromMBTI(u.mbti);
        const factorMods = factorReturns ? applyFactorReturns(u, factorReturns, heroFactorScores) : {};
        const unit = createUnit(u.mbti, true, null, wa.stats, u.isLeader, factorMods);
        if (unit.role === 'Guardian') unit.isGuarding = true;
        return unit;
      });
      // Normal Mode: Generate fresh enemies (exclude TRUMP and DROID - Hell Mode only)
      const enemyKeys = shuffleArray(Object.keys(CHARACTERS).filter(k => k !== 'TRUMP' && k !== 'DROID')).slice(0, 5);
      setLastEnemyKeys(enemyKeys);

      // Conquest Difficulty Logic
      let difficultyMultiplier = 1.0;
      let enemyLevel = 1;

      if (conquest && conquest.targetNodeId) {
        const node = MAP_NODES.find(n => n.id === conquest.targetNodeId);
        if (node) {
          const difficulty = node.baseDifficulty || 1;
          // Exponential scaling: 1.2^Diff
          difficultyMultiplier = Math.pow(1.2, difficulty - 1);
          enemyLevel = difficulty * 2; // Level 2, 4, 6...
          console.log(`Conquest Battle: ${node.name} (Tier ${difficulty}) - Multiplier ${difficultyMultiplier.toFixed(2)}`);
        }
      }

      // Apply Omyo impact to enemies (using neutral factor scores)
      const neutralFactorScores = {
        Quality: 5.0, Momentum: 5.0, Value: 5.0, Growth: 5.0,
        LowVol: 5.0, Size: 5.0, Yield: 5.0, Liquidity: 5.0
      };

      enemies = enemyKeys.map((k, i) => {
        // Apply factor returns using individual hero's MBTI-based factor scores
        const heroFactorScores = getFactorScoresFromMBTI(k);
        const factorMods = factorReturns ? applyFactorReturns({ mbti: k }, factorReturns, heroFactorScores) : {};

        // Apply Difficulty Multiplier to Factor Mods (which are additive stats usually, but let's boost base too)
        // Actually, createUnit now accepts 'level'. Let's use that!

        const unit = createUnit(k, false, `enemy_${i}`, {}, i === 2, factorMods, enemyLevel);
        if (unit.role === 'Guardian') unit.isGuarding = true;
        return unit;
      });
    }

    const allUnits = [...myBattleUnits, ...enemies];
    setUnits(allUnits);
    unitsRef.current = allUnits; // Sync ref immediately
    const initialQueue = [...allUnits].sort((a, b) => b.spd - a.spd).map(u => u.id);
    const firstActorId = initialQueue.shift();
    setTurnQueue(initialQueue);
    turnQueueRef.current = initialQueue; // Sync ref immediately
    setCurrentActorId(firstActorId);
    setBattleStats({ turns: 0, startTime: Date.now() });
    setBattleLog([]);
    startBattleOverlays();
    setIsChallengeMode(false);
    setIsHellMode(false);
    setIsPlayerDemoralized(false);
    // Force auto battle in PvP mode, otherwise persist previous setting
    setIsAutoBattle(prev => isPvPMode || prev);
    // Note: Don't reset isPvPMode here - it should persist through the battle
    setProcessing(false);
    setSelectedAction(null);
    setPhase('battle');
  };

  const initBattle = () => {
    // New Skirmish: build fresh teams + show Battlefield Elements! consistently
    const returns = generateFactorReturns();
    setFactorReturns(returns);
    const myBattleUnits = buildPlayerBattleUnits(placedUnits, userMBTI, returns, false);
    const enemyKeys = pickNonCloneEnemyKeys('hostile', placedUnits.map(u => u.mbti));
    const enemies = enemyKeys.map((k, i) => {
      const heroFactorScores = getFactorScoresFromMBTI(k);
      const factorMods = applyFactorReturns({ mbti: k }, returns, heroFactorScores);
      const unit = createUnit(k, false, `enemy_${i}`, {}, i === 2, factorMods);
      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });
    const allUnits = [...myBattleUnits, ...enemies];
    setUnits(allUnits);
    unitsRef.current = allUnits;
    setLastEnemyKeys(enemyKeys);
    setPhase('omyo_reveal');
    setShowOmyoReveal(true);
  };

  const handleRematch = () => {
    // Rematch: keep same enemy roster with fresh weather + full Vanguard previews!
    const returns = generateFactorReturns();
    setFactorReturns(returns);
    const myBattleUnits = buildPlayerBattleUnits(placedUnits, userMBTI, returns, false);
    const enemyKeys = lastEnemyKeys.length >= 5 ? lastEnemyKeys : pickNonCloneEnemyKeys('hostile', placedUnits.map(u => u.mbti));
    const enemies = enemyKeys.map((k, i) => {
      const heroFactorScores = getFactorScoresFromMBTI(k);
      const factorMods = applyFactorReturns({ mbti: k }, returns, heroFactorScores);
      const unit = createUnit(k, false, `enemy_${i}`, {}, i === 2, factorMods);
      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });
    const allUnits = [...myBattleUnits, ...enemies];
    setUnits(allUnits);
    unitsRef.current = allUnits;
    setPhase('omyo_reveal');
    setShowOmyoReveal(true);
  };

  // Clean Exit / Retreat from active Battle
  const handleExitBattle = () => {
    setProcessing(false);
    setSelectedAction(null);
    setBattleFx(null);
    setIsAutoBattle(false);
    setConquest(prev => ({ ...prev, targetNodeId: null }));
    if (isPvPMode) {
      setIsPvPMode(false);
      setPhase('pvp_entry');
    } else if (isCampaignMode) {
      setPhase('conquest_map');
    } else {
      setPhase('intro');
    }
  };

  const startInvasionBattle = (node, costs, autoDelegate = false) => {
    setLastBattleReward(null);
    setPendingBattleCosts(costs);
    setResources(prev => ({
      ...prev,
      koku: prev.koku - costs.koku,
      gold: prev.gold - costs.gold
    }));
    setConquest(prev => ({
      ...prev,
      targetNodeId: node.id
    }));

    // Field Omyo combines the current campaign Omyo Season + Province Region Tilt + Clan Edict!
    const returns = generateFactorReturns(omyoState?.currentRegime, node.region, conquest.edict);
    setFactorReturns(returns);

    // Build player squad with Hero Levels, Captain Level, Castle Adjacency, Wa, Compounded Omyo, and Field Omyo
    const myBattleUnits = buildPlayerBattleUnits(placedUnits, userMBTI, returns, true);

    // Non-clone thematic enemy garrison (never duplicates player's heroes!)
    const tier = node.baseDifficulty || 1;
    const enemyLevel = Math.max(1, Math.round(tier * 1.4));
    const isCoalitionDefended = Boolean(conquest.coalitionActive && (node.status || '').startsWith('ai_'));
    const statScale = (0.86 + (tier * 0.08)) * (isCoalitionDefended ? 1.12 : 1.0);

    const enemyKeys = pickNonCloneEnemyKeys(node.status || 'hostile', placedUnits.map(u => u.mbti));
    const enemies = enemyKeys.map((k, i) => {
      const heroFactorScores = getFactorScoresFromMBTI(k);
      const factorMods = returns ? applyFactorReturns({ mbti: k }, returns, heroFactorScores) : {};
      const unit = createUnit(k, false, `enemy_${i}`, {}, i === 2, factorMods, enemyLevel);

      unit.maxHp = Math.max(20, Math.floor(unit.maxHp * statScale));
      unit.currentHp = unit.maxHp;
      unit.atk = Math.max(5, Math.floor(unit.atk * statScale));
      unit.def = Math.max(0, Math.floor(unit.def * statScale));

      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });

    const allUnits = [...myBattleUnits, ...enemies];
    setUnits(allUnits);
    unitsRef.current = allUnits;
    setLastEnemyKeys(enemyKeys);
    // Set Delegate Auto-Battle mode explicitly (true for Delegate, false for manual Tactical Battle)
    setIsAutoBattle(Boolean(autoDelegate));

    setPhase('omyo_reveal');
    setShowOmyoReveal(true);
  };

  // Cancel pre-battle briefing: refund march Rice & Gold and return cleanly to World Map!
  const handleCancelPreBattle = () => {
    if (pendingBattleCosts) {
      setResources(prev => ({
        ...prev,
        koku: (prev.koku || 0) + (pendingBattleCosts.koku || 0),
        gold: (prev.gold || 0) + (pendingBattleCosts.gold || 0)
      }));
      setPendingBattleCosts(null);
    }
    setConquest(prev => ({ ...prev, targetNodeId: null }));
    setShowOmyoReveal(false);
    setPhase(isCampaignMode ? 'conquest_map' : 'recruit');
  };

  const handleEndTurn = () => {
    const nextTurnNum = (conquest.gameTime || 0) + 2;
    const shrineCount = (castle.buildings || []).filter(b => b.type === 'Shrine').length;

    // 1. Advance Compounding Omyo Factor Market & Squad Portfolio!
    const prevRegimeId = omyoState?.currentRegime?.id;
    const nextOmyo = advanceOmyoTurn(omyoState, placedUnits, shrineCount, conquest.edict || 'balanced', nextTurnNum);
    setOmyoState(nextOmyo);
    const seasonChanged = nextOmyo.currentRegime?.id !== prevRegimeId ? nextOmyo.currentRegime : null;

    // 2. Calculate Turn Income (Provinces + Domestic Dev + Cozy Farms + Shrines + Edict + Compounded Omyo!)
    const income = calculateTurnIncome(conquest, castle, nextOmyo);
    const { kokuIncome, goldIncome, teaIncome, prestigeIncome, ownedCount, taxRate, totalForts } = income;

    // 3. Cozy Castle Town Turn Refresh: ripen Rice Paddies & Tea Gardens, Sakura Gardens grow Wa, pick new Daily Visitor
    const buildings = castle.buildings || [];
    const newRelationScores = { ...(relations?.scores || {}) };
    let sakuraWaBoosts = 0;
    buildings.forEach(b => {
      if (b.type === 'SakuraGarden') {
        const adjHouses = buildings.filter(h => h.type === 'House' && (Math.abs(h.x - b.x) + Math.abs(h.y - b.y) === 1));
        for (let i = 0; i < adjHouses.length; i++) {
          for (let j = i + 1; j < adjHouses.length; j++) {
            const key = getRelationKey(adjHouses[i].id, adjHouses[j].id);
            const cur = getRelationScore(relations, adjHouses[i].id, adjHouses[j].id);
            newRelationScores[key] = Math.min(100, cur + 5);
            sakuraWaBoosts++;
          }
        }
      }
    });
    if (sakuraWaBoosts > 0) {
      setRelations(prev => ({ ...(prev || {}), scores: newRelationScores }));
    }

    const lesserKnownVisitors = PLAYABLE_HERO_KEYS.filter(k => k.includes('_2') && k !== castle.visitorKey && !placedUnits.some(u => u.mbti === k));
    const fallbackVisitors = PLAYABLE_HERO_KEYS.filter(k => k !== castle.visitorKey);
    const nextVisitor = lesserKnownVisitors.length > 0
      ? lesserKnownVisitors[Math.floor(Math.random() * lesserKnownVisitors.length)]
      : fallbackVisitors[Math.floor(Math.random() * fallbackVisitors.length)] || 'ISFJ_2';

    setCastle(prev => ({
      ...prev,
      buildings: (prev.buildings || []).map(b =>
        (b.type === 'RicePaddy' || b.type === 'TeaGarden') ? { ...b, readyToHarvest: true } : b
      ),
      talkedToday: [],
      visitorKey: nextVisitor,
      visitorGreeted: false
    }));

    // 4. AI Factions Expansion & Diplomacy-Aware Border Raids
    let currentNodes = [...(conquest.nodes || [])];
    const nextDiplomacy = {
      ai_takeda: { ...(conquest.diplomacy?.ai_takeda || { goodwill: 10, truceTurns: 0 }) },
      ai_uesugi: { ...(conquest.diplomacy?.ai_uesugi || { goodwill: 15, truceTurns: 0 }) },
      ai_hojo: { ...(conquest.diplomacy?.ai_hojo || { goodwill: 10, truceTurns: 0 }) }
    };
    const aiFactions = ['ai_takeda', 'ai_uesugi', 'ai_hojo'];

    const getDist = (n1, n2) => {
      const dx = n1.x - n2.x;
      const dy = n1.y - n2.y;
      return Math.sqrt(dx * dx + dy * dy);
    };

    let aiNotifications = [];
    if (seasonChanged) {
      aiNotifications.push(`🌟 New Season: ${seasonChanged.icon} ${seasonChanged.name}! ${KID_REGIME_DESC[seasonChanged.id] || ''}`);
    }
    let lastTurnCapturedIds = [];
    let raidGoldBonus = 0;
    let stabilityDelta = taxRate <= 1.0 ? 3 : (taxRate > 1.2 ? -3 : 0);
    // Fair AI tier cap: prevent rivals from swallowing T6-T7 boss fortresses like Musashi on Turn 1!
    const maxAiTier = Math.min(7, 3 + Math.floor((conquest.gameTime || 0) / 2));

    aiFactions.forEach(ai => {
      const clanName = ai.split('_')[1].toUpperCase();
      const dip = nextDiplomacy[ai];
      const hasTruce = (dip.truceTurns || 0) > 0;
      if (hasTruce) dip.truceTurns = Math.max(0, dip.truceTurns - 1);

      const aiOwned = currentNodes.filter(n => n.status === ai);
      if (aiOwned.length === 0) return;

      let validTargets = [];
      MAP_NODES.forEach(mapNode => {
        const currentStatus = currentNodes.find(n => n.id === mapNode.id)?.status || 'hostile';
        if (currentStatus === 'hostile' && (mapNode.baseDifficulty || 1) <= maxAiTier) {
          const isAdj = aiOwned.some(aio => {
            const aioMap = MAP_NODES.find(n => n.id === aio.id);
            return aioMap && getDist(aioMap, mapNode) < 25;
          });
          if (isAdj) validTargets.push(mapNode.id);
        }
      });

      if (validTargets.length > 0 && Math.random() < 0.42) {
        const targetId = validTargets[Math.floor(Math.random() * validTargets.length)];
        currentNodes = currentNodes.filter(n => n.id !== targetId);
        currentNodes.push({ id: targetId, status: ai });
        lastTurnCapturedIds.push(targetId);
        const targetName = MAP_NODES.find(n => n.id === targetId)?.name || targetId;
        aiNotifications.push(`⚔️ ${clanName} claimed ${targetName}`);
      } else if (!hasTruce && (dip.goodwill || 0) < 60) {
        let playerTargets = [];
        MAP_NODES.forEach(mapNode => {
          if ((currentNodes.find(n => n.id === mapNode.id)?.status || 'hostile') === 'owned') {
            const isAdj = aiOwned.some(aio => {
              const aioMap = MAP_NODES.find(n => n.id === aio.id);
              return aioMap && getDist(aioMap, mapNode) < 25;
            });
            if (isAdj) playerTargets.push(mapNode.id);
          }
        });

        const currentOwnedCount = currentNodes.filter(n => n.status === 'owned').length;
        if (playerTargets.length > 0 && Math.random() < 0.28) {
          const raidLevel = Math.min(8, Math.max(1, Math.floor((conquest.gameTime || 0) / 4) + 2));
          const boostedConquest = { ...conquest, captainLevel: (conquest.captainLevel || 1) + Math.floor(totalForts / 2) };
          const defenseResult = resolveInvasion(boostedConquest, raidLevel);
          if (defenseResult.isWin) {
            raidGoldBonus += defenseResult.rewards?.gold || 25;
            aiNotifications.push(`🛡️ Guard Captain repelled ${clanName} raid (+${defenseResult.rewards?.gold || 25}🪙)!`);
          } else if (conquest.stability < 20 && currentOwnedCount > 1) {
            const stolenId = playerTargets[Math.floor(Math.random() * playerTargets.length)];
            currentNodes = currentNodes.filter(n => n.id !== stolenId);
            currentNodes.push({ id: stolenId, status: ai });
            lastTurnCapturedIds.push(stolenId);
            const stolenName = MAP_NODES.find(n => n.id === stolenId)?.name || stolenId;
            aiNotifications.push(`🚨 ${clanName} seized ${stolenName} during unrest!`);
          } else {
            const raidedId = playerTargets[Math.floor(Math.random() * playerTargets.length)];
            const raidedName = MAP_NODES.find(n => n.id === raidedId)?.name || 'your border';
            stabilityDelta -= 5;
            aiNotifications.push(`⚠️ ${clanName} raided ${raidedName} (-5% 😊 Happiness)`);
          }
        }
      }
    });

    if (ownedCount >= 10 && !conquest.coalitionActive) {
      aiNotifications.push(`⚠️ GRAND COALITION FORMED: Rival clans united against your expansion!`);
    }

    setResources(prev => ({
      ...prev,
      koku: (prev.koku || 0) + kokuIncome,
      gold: (prev.gold || 0) + goldIncome + raidGoldBonus,
      teaLeaves: (prev.teaLeaves || 0) + teaIncome,
      socialCapital: (prev.socialCapital || 0) + prestigeIncome
    }));

    if (ownedCount >= MAP_NODES.length) {
      setPhase('shogun_victory');
      return { kokuIncome, goldIncome: goldIncome + raidGoldBonus, prestigeIncome, ownedCount, taxRate, omyoReturn: nextOmyo.lastTurnPortfolioReturn, aiNotifications };
    }

    setConquest(prev => ({
      ...prev,
      nodes: currentNodes,
      diplomacy: nextDiplomacy,
      lastTurnCapturedIds,
      gameTime: (prev.gameTime || 0) + 1,
      stability: Math.max(0, Math.min(100, (prev.stability ?? 100) + stabilityDelta)),
      coalitionActive: ownedCount >= 10 || prev.coalitionActive
    }));

    return { kokuIncome, goldIncome: goldIncome + raidGoldBonus, prestigeIncome, ownedCount, taxRate, omyoReturn: nextOmyo.lastTurnPortfolioReturn, aiNotifications };
  };

  const handlePvPRematch = () => {
    // For PvP rematch, recreate units from hashcodes with new factor returns
    // CRITICAL: Capture current state values to avoid stale closures
    const currentPvpHashcode = pvpHashcode;
    const currentPvpPlayerHashcode = pvpPlayerHashcode;

    console.log('PvP Rematch - Current state:', {
      pvpHashcode: currentPvpHashcode,
      pvpPlayerHashcode: currentPvpPlayerHashcode,
      isPvPMode,
      pvpHashcodeType: typeof currentPvpHashcode,
      pvpPlayerHashcodeType: typeof currentPvpPlayerHashcode,
      pvpHashcodeLength: (currentPvpHashcode || '').length,
      pvpPlayerHashcodeLength: (currentPvpPlayerHashcode || '').length
    });

    // Ensure PvP mode is still set
    if (!isPvPMode) {
      console.warn('PvP Rematch called but isPvPMode is false');
      setIsPvPMode(true);
    }

    const returns = generateFactorReturns();
    setFactorReturns(returns);

    // Declare variables for team data
    let playerTeamData = null;
    let enemyTeamData = null;

    // Load teams from hashcodes - use captured state values
    const normalizedPlayerHashcode = (currentPvpPlayerHashcode || '').trim();
    if (normalizedPlayerHashcode && normalizedPlayerHashcode.length === 9) {
      // Load player team from hashcode
      playerTeamData = loadTeamByHashcode(normalizedPlayerHashcode);
      console.log('PvP Rematch - Loading player team from hashcode:', normalizedPlayerHashcode, 'Result:', playerTeamData);
      if (!playerTeamData || !playerTeamData.placedUnits || playerTeamData.placedUnits.length < 5) {
        alert(`Could not load player team with hashcode: ${normalizedPlayerHashcode} for rematch.`);
        return;
      }
    } else {
      // Use profile for player team
      const profileData = loadProfile();
      console.log('PvP Rematch - Loading player team from profile:', profileData);
      if (!profileData || !profileData.placedUnits || profileData.placedUnits.length < 5) {
        alert('Could not load profile for rematch. Please go back to PvP Entry.');
        return;
      }
      playerTeamData = profileData;
    }

    // Load enemy team from hashcode - this is critical
    // Use the captured state value to ensure we have the latest hashcode
    const normalizedEnemyHashcode = (currentPvpHashcode || '').trim();

    // Dream Match / Preset PvP Rematch (no 9-char hashcode required — replay the exact two squads!)
    if (!normalizedEnemyHashcode || normalizedEnemyHashcode.length !== 9) {
      const prevPlayers = (unitsRef.current || []).filter(u => u.isPlayer);
      const prevEnemies = (unitsRef.current || []).filter(u => !u.isPlayer);
      if (prevPlayers.length >= 5 && prevEnemies.length >= 5) {
        const leaderA = prevPlayers.find(u => u.isLeader)?.mbti || prevPlayers[0].mbti;
        const leaderB = prevEnemies.find(u => u.isLeader)?.mbti || prevEnemies[0].mbti;
        const myBattleUnits = prevPlayers.map((u, i) => {
          const wa = getWaBonus(leaderA, u.mbti);
          const fm = applyFactorReturns({ mbti: u.mbti }, returns, getFactorScoresFromMBTI(u.mbti));
          const nu = createUnit(u.mbti, true, `pvp_a_${i}`, wa.stats, u.isLeader, fm);
          if (nu.role === 'Guardian') nu.isGuarding = true;
          return nu;
        });
        const enemies = prevEnemies.map((u, i) => {
          const wa = getWaBonus(leaderB, u.mbti);
          const fm = applyFactorReturns({ mbti: u.mbti }, returns, getFactorScoresFromMBTI(u.mbti));
          const nu = createUnit(u.mbti, false, `enemy_${i}`, wa.stats, u.isLeader, fm);
          if (nu.role === 'Guardian') nu.isGuarding = true;
          return nu;
        });
        const allUnits = [...myBattleUnits, ...enemies];
        setUnits(allUnits);
        unitsRef.current = allUnits;
        const initialQueue = [...allUnits].sort((a, b) => b.spd - a.spd).map(u => u.id);
        const firstActorId = initialQueue.shift();
        setTurnQueue(initialQueue);
        turnQueueRef.current = initialQueue;
        setCurrentActorId(firstActorId);
        setBattleStats({ turns: 0, startTime: Date.now() });
        setBattleLog([]);
        startBattleOverlays();
        setIsChallengeMode(false);
        setIsHellMode(false);
        setIsPlayerDemoralized(false);
        setIsAutoBattle(true);
        setProcessing(false);
        setSelectedAction(null);
        setPhase('battle');
        return;
      }
      setPhase('pvp_entry');
      return;
    }

    enemyTeamData = loadTeamByHashcode(normalizedEnemyHashcode);
    console.log('PvP Rematch - Loading enemy team from hashcode:', normalizedEnemyHashcode, 'Result:', enemyTeamData);

    if (!enemyTeamData || !enemyTeamData.placedUnits || enemyTeamData.placedUnits.length < 5) {
      alert(`Could not load enemy team with hashcode: ${normalizedEnemyHashcode} for rematch.`);
      console.error('PvP Rematch - Failed to load enemy team:', {
        hashcode: normalizedEnemyHashcode,
        result: enemyTeamData,
        hasPlacedUnits: enemyTeamData?.placedUnits?.length
      });
      return;
    }

    console.log('PvP Rematch - Successfully loaded enemy team:', {
      hashcode: normalizedEnemyHashcode,
      mbti: enemyTeamData.mbti,
      unitCount: enemyTeamData.placedUnits.length,
      unitNames: enemyTeamData.placedUnits.map(u => u.mbti)
    });

    // Create player units from hashcode/profile
    const sortedPlayerTeam = [...playerTeamData.placedUnits].sort((a, b) => a.coreX - b.coreX);
    const myBattleUnits = sortedPlayerTeam.map(u => {
      const wa = getWaBonus(playerTeamData.mbti, u.mbti);
      const heroFactorScores = getFactorScoresFromMBTI(u.mbti);
      const factorMods = returns ? applyFactorReturns(u, returns, heroFactorScores) : {};
      const unit = createUnit(u.mbti, true, null, wa.stats, u.isLeader, factorMods);
      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });

    // Create enemy units from hashcode
    const sortedEnemyTeam = [...enemyTeamData.placedUnits].sort((a, b) => a.coreX - b.coreX);
    const enemies = sortedEnemyTeam.map((u, i) => {
      const wa = getWaBonus(enemyTeamData.mbti, u.mbti);
      const heroFactorScores = getFactorScoresFromMBTI(u.mbti);
      const factorMods = returns ? applyFactorReturns(u, returns, heroFactorScores) : {};
      const unit = createUnit(u.mbti, false, `enemy_${i}`, wa.stats, u.isLeader, factorMods);
      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });

    const allUnits = [...myBattleUnits, ...enemies];
    setUnits(allUnits);
    unitsRef.current = allUnits; // Sync Ref immediately

    const initialQueue = [...allUnits].sort((a, b) => b.spd - a.spd).map(u => u.id);
    const firstActorId = initialQueue.shift();
    setTurnQueue(initialQueue);
    turnQueueRef.current = initialQueue; // Sync ref immediately
    setCurrentActorId(firstActorId);
    setBattleStats({ turns: 0, startTime: Date.now() });
    setBattleLog([]);
    startBattleOverlays();
    setIsChallengeMode(false);
    setIsHellMode(false);
    setIsPlayerDemoralized(false);
    setIsAutoBattle(true);
    setProcessing(false);
    setSelectedAction(null);
    setPhase('battle');
  };

  const handleCampaignTurn = (nextPhase = 'conquest_map') => {
    setLastBattleReward(null);
    const ownedCount = (conquest?.nodes || []).filter(n => n.status === 'owned').length;
    if (ownedCount >= MAP_NODES.length) {
      setPhase('shogun_victory');
      return;
    }
    setPhase(typeof nextPhase === 'string' ? nextPhase : 'conquest_map');
  };


  // ─── Battle AI Loop & Watchdog ─────────────────────────────────────
  const processingRef = useRef(processing);
  const currentActorIdRef = useRef(currentActorId);
  const selectedActionRef = useRef(selectedAction);
  const isAutoBattleRef = useRef(isAutoBattle);
  const showOmyoImpactRef = useRef(showOmyoImpact);
  const showStartOverlayRef = useRef(showStartOverlay);
  const nextTurnRef = useRef(nextTurn);
  const runAIRef = useRef(runAIFromHook);
  const executeSkillRef = useRef(executeSkill);

  // Keep refs up-to-date synchronously
  useEffect(() => { processingRef.current = processing; }, [processing]);
  useEffect(() => { currentActorIdRef.current = currentActorId; }, [currentActorId]);
  useEffect(() => { selectedActionRef.current = selectedAction; }, [selectedAction]);
  useEffect(() => { isAutoBattleRef.current = isAutoBattle; }, [isAutoBattle]);
  useEffect(() => { showOmyoImpactRef.current = showOmyoImpact; }, [showOmyoImpact]);
  useEffect(() => { showStartOverlayRef.current = showStartOverlay; }, [showStartOverlay]);
  useEffect(() => { nextTurnRef.current = nextTurn; }, [nextTurn]);
  useEffect(() => { runAIRef.current = runAIFromHook; }, [runAIFromHook]);
  useEffect(() => { executeSkillRef.current = executeSkill; }, [executeSkill]);

  // Clear dangling manual selections when Auto Battle is toggled on
  useEffect(() => {
    if (isAutoBattle && selectedAction) {
      setSelectedAction(null);
    }
  }, [isAutoBattle, selectedAction]);

  // Main Battle AI Polling Loop (250ms frequency)
  useEffect(() => {
    if (phase !== 'battle') return;

    const intervalId = setInterval(() => {
      const proc = processingRef.current;
      const actorId = currentActorIdRef.current;
      const action = selectedActionRef.current;
      const auto = isAutoBattleRef.current;
      const omyo = showOmyoImpactRef.current;
      const overlay = showStartOverlayRef.current;

      // Don't execute AI while overlays are active, action processing, or manual selection pending
      if (proc || action || omyo || overlay) return;

      if (!actorId) {
        nextTurnRef.current();
        return;
      }

      const actor = unitsRef.current.find(u => u.id === actorId);
      if (!actor || actor.isDead) {
        nextTurnRef.current();
        return;
      }

      const shouldAIAct = auto || !actor.isPlayer;
      if (!shouldAIAct) return; // Human player's turn

      try {
        runAIRef.current(actor, executeSkillRef.current);
      } catch (err) {
        console.error("Battle AI execution error:", err);
        nextTurnRef.current();
      }

    }, 250);

    return () => clearInterval(intervalId);
  }, [phase]);

  // Battle Watchdog Timer: Automatically breaks freeze if processing state hangs > 3.5s
  useEffect(() => {
    if (phase !== 'battle' || !processing) return;
    const watchdog = setTimeout(() => {
      console.warn("Battle Watchdog: Force-resetting stuck processing state and advancing turn.");
      setProcessing(false);
      setSelectedAction(null);
      nextTurnRef.current();
    }, 3500);
    return () => clearTimeout(watchdog);
  }, [phase, processing, turnToken]);

  const handleAction = (type, targetId) => {
    handleActionFromHook(type, targetId, unitsRef.current, currentActorId);
  };

  // Connect real Challenge Mode & Hell Mode from challengeMode.js
  const startChallengeMode = () => {
    const returns = generateFactorReturns();
    setFactorReturns(returns);
    const data = buildChallengeMode({ units: unitsRef.current, factorReturns: returns, t, language });
    setUnits(data.units);
    unitsRef.current = data.units;
    setTurnQueue(data.turnQueue);
    turnQueueRef.current = data.turnQueue;
    setCurrentActorId(data.currentActorId);
    setBattleLog(data.battleLog);
    setLastEnemyKeys(data.lastEnemyKeys);
    setBattleStats({ turns: 0, startTime: Date.now() });
    setIsChallengeMode(true);
    setIsHellMode(false);
    setIsPlayerDemoralized(false);
    setProcessing(false);
    setSelectedAction(null);
    setShowOmyoImpact(false);
    setShowStartOverlay(false);
    setPhase('battle');
  };

  const startHellMode = () => {
    const data = buildHellMode({ units: unitsRef.current, t, language });
    setUnits(data.units);
    unitsRef.current = data.units;
    setTurnQueue(data.turnQueue);
    turnQueueRef.current = data.turnQueue;
    setCurrentActorId(data.currentActorId);
    setBattleLog(data.battleLog);
    setLastEnemyKeys(data.lastEnemyKeys);
    setBattleStats({ turns: 0, startTime: Date.now() });
    setIsChallengeMode(true);
    setIsHellMode(true);
    setIsPlayerDemoralized(false);
    setProcessing(false);
    setSelectedAction(null);
    setShowOmyoImpact(false);
    setShowStartOverlay(false);
    setPhase('battle');
  };

  const activeUnit = units.find(u => u.id === currentActorId) || null;
  const activeEff = activeUnit ? getEffectiveStats(activeUnit) : { atk: 0, def: 0, spd: 0, multiplier: 1 };

  return (
    <div className="w-full h-screen bg-black text-white overflow-hidden flex flex-col font-sans select-none">
      <IntroPhase
        phase={phase}
        language={language}
        setLanguage={setLanguage}
        setPhase={setPhase}
        userMBTI={userMBTI}
        conquest={conquest}
        placedUnits={placedUnits}
        factorScores={factorScores}
        pvpHashcode={pvpHashcode}
        setPvpHashcode={setPvpHashcode}
        pvpPlayerHashcode={pvpPlayerHashcode}
        setPvpPlayerHashcode={setPvpPlayerHashcode}
        setIsPvPMode={setIsPvPMode}
        setFactorReturns={setFactorReturns}
        setUnits={setUnits}
        setShowOmyoReveal={setShowOmyoReveal}
        handleLoadProfile={handleLoadProfile}
        handleClearProfile={handleClearProfile}
        handleMBTISelect={handleMBTISelect}
        startRecruit={startRecruit}
        startNewConquest={startNewConquest}
      />

      <PvPEntryPhase
        phase={phase}
        language={language}
        pvpHashcode={pvpHashcode}
        setPvpHashcode={setPvpHashcode}
        pvpPlayerHashcode={pvpPlayerHashcode}
        setPvpPlayerHashcode={setPvpPlayerHashcode}
        setIsPvPMode={setIsPvPMode}
        setFactorReturns={setFactorReturns}
        setUnits={setUnits}
        setShowOmyoReveal={setShowOmyoReveal}
        handleLoadProfile={handleLoadProfile}
        setPhase={setPhase}
      />

      <QuizPhase
        phase={phase}
        setPhase={setPhase}
        setUserMBTI={setUserMBTI}
        setFactorScores={setFactorScores}
      />

      <QuizResultPhase
        phase={phase}
        language={language}
        userMBTI={userMBTI}
        factorScores={factorScores}
        profileHashcode={profileHashcode}
        setPhase={setPhase}
        startRecruit={() => startRecruitFor(userMBTI, true)}
        startCampaignWithHero={startCampaignWithHero}
        handleSaveProfile={handleSaveProfile}
      />

      <RecruitmentPhase
        phase={phase}
        language={language}
        userMBTI={userMBTI}
        placedUnits={placedUnits}
        factorScores={factorScores}
        selectedRecruit={selectedRecruit}
        rotation={rotation}
        setRotation={setRotation}
        recruitGrid={recruitGrid}
        hoverCell={hoverCell}
        setHoverCell={setHoverCell}
        availablePool={availablePool}
        showRecruitExplanation={showRecruitExplanation}
        setShowRecruitExplanation={setShowRecruitExplanation}
        hasLeader={hasLeader}
        handleGridClick={handleGridClick}
        removeUnit={removeUnit}
        handleDeploy={handleDeploy}
        setSelectedRecruit={setSelectedRecruit}
        handleSaveProfile={handleSaveProfile}
        autoFillTeam={autoFillTeam}
        omyoState={omyoState}
        isMidCampaign={Boolean((castle.buildings || []).length > 0 || (conquest.gameTime || 0) > 0)}
        isCampaignSetup={isCampaignMode}
        onBack={() => setPhase(((castle.buildings || []).length > 0 || (conquest.gameTime || 0) > 0) ? 'conquest_map' : isCampaignMode ? 'select_mbti' : 'intro')}
      />

      {/* CAMPAIGN PHASES */}
      {phase === 'conquest_start_select' && (
        <ConquestMapPhase
          conquest={conquest}
          resources={resources}
          setResources={setResources}
          setConquest={setConquest}
          setPhase={setPhase}
          language={language}
          isSelectingStart={true}
          userMBTI={userMBTI}
          placedUnits={placedUnits}
        />
      )}

      {phase === 'conquest_map' && (
        <ConquestMapPhase
          conquest={conquest}
          resources={resources}
          setResources={setResources}
          setConquest={setConquest}
          setPhase={setPhase}
          language={language}
          userMBTI={userMBTI}
          placedUnits={placedUnits}
          heroStats={heroStats}
          setHeroStats={setHeroStats}
          castle={castle}
          relations={relations}
          omyoState={omyoState}
          isSelectingStart={conquest.nodes.length === 0}
          startInvasionBattle={startInvasionBattle}
          onEndTurn={handleEndTurn}
          handleSaveProfile={handleSaveProfile}
          startRecruit={startRecruit}
          onRecruitRegionalHero={handleRecruitRegionalHero}
        />
      )}

      {phase === 'economy' && (
        <EconomyPhase
          language={language}
          castle={castle}
          setCastle={setCastle}
          relations={relations}
          setRelations={setRelations}
          placedUnits={placedUnits}
          availablePool={availablePool}
          heroStats={heroStats}
          omyoState={omyoState}
          setPhase={setPhase}
          resources={resources}
          setResources={setResources}
          conquest={conquest}
          setConquest={setConquest}
          onEndTurn={handleEndTurn}
          startRecruit={startRecruit}
          onRecruitVisitor={recruitHeroIntoPool}
        />
      )}

      {phase === 'shogun_victory' && (
        <div 
          className="min-h-screen flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-1000 bg-cover bg-center relative"
          style={{ backgroundImage: `url('${import.meta.env.BASE_URL}shogun_victory_bg.png')` }}
        >
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm"></div>
            <div className="relative z-10 flex flex-col items-center">
                <Crown size={80} className="text-yellow-500 mb-6 drop-shadow-[0_0_30px_rgba(234,179,8,1)] animate-pulse" />
                <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-white to-yellow-500 mb-4 drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)]">
                    SHOGUN OF JAPAN
                </h1>
                <p className="text-xl text-slate-100 font-medium max-w-2xl leading-relaxed mb-12 drop-shadow-lg bg-black/40 p-4 rounded-xl border border-white/10">
                    Through brilliant strategy, unbreakable Wa, and relentless conquest, you have united all {MAP_NODES.length} provinces of central Japan under your banner. The rival clans have fallen, and your legend will echo through history for a thousand years.
                </p>
                
                <div className="grid grid-cols-3 gap-6 mb-12 w-full max-w-3xl">
                    <div className="bg-slate-900/80 backdrop-blur-md border border-yellow-500/30 p-6 rounded-xl flex flex-col items-center shadow-[0_0_20px_rgba(0,0,0,0.8)]">
                        <div className="text-gray-300 text-sm uppercase tracking-wider mb-2">Campaign Time</div>
                        <div className="text-3xl font-bold text-white drop-shadow-md">{(conquest.gameTime || 0) + 1} Turns</div>
                    </div>
                    <div className="bg-slate-900/80 backdrop-blur-md border border-yellow-500/30 p-6 rounded-xl flex flex-col items-center shadow-[0_0_20px_rgba(0,0,0,0.8)]">
                        <div className="text-gray-300 text-sm uppercase tracking-wider mb-2">Wealth Amassed</div>
                        <div className="text-3xl font-bold text-yellow-400 drop-shadow-md">{resources.gold} Gold</div>
                    </div>
                    <div className="bg-slate-900/80 backdrop-blur-md border border-yellow-500/30 p-6 rounded-xl flex flex-col items-center shadow-[0_0_20px_rgba(0,0,0,0.8)]">
                        <div className="text-gray-300 text-sm uppercase tracking-wider mb-2">Army Leader</div>
                        <div className="text-3xl font-bold text-blue-400 drop-shadow-md">{userMBTI ? getHeroName(userMBTI, language) : 'Shogun'}</div>
                    </div>
                </div>

                <button 
                    onClick={() => window.location.reload()}
                    className="px-8 py-4 bg-gradient-to-r from-red-700 to-red-900 hover:from-red-600 hover:to-red-800 text-white font-bold rounded-full shadow-[0_0_30px_rgba(220,38,38,0.5)] transition-all hover:scale-105 flex items-center gap-3 text-lg border-2 border-red-400/50"
                >
                    <Repeat size={24} />
                    Begin New Legend
                </button>
            </div>
        </div>
      )}

      {phase === 'tea_house' && (
        <TeaHousePhase
          setPhase={setPhase}
          availablePool={availablePool}
          placedUnits={placedUnits}
          relations={relations}
          setRelations={setRelations}
          resources={resources}
          setResources={setResources}
          conquest={conquest}
          setConquest={setConquest}
          heroStats={heroStats}
          setHeroStats={setHeroStats}
        />
      )}

      <OmyoRevealPhase
        phase={phase}
        showOmyoReveal={showOmyoReveal}
        language={language}
        factorReturns={factorReturns}
        factorScores={factorScores}
        battleStats={battleStats}
        units={units}
        setShowOmyoReveal={setShowOmyoReveal}
        proceedToBattle={() => { setPendingBattleCosts(null); proceedToBattle(); }}
        onCancel={handleCancelPreBattle}
        initBattle={initBattle}
      />

      <BattlePhase
        phase={phase}
        language={language}
        units={units}
        factorReturns={factorReturns}
        factorScores={factorScores}
        turnQueue={turnQueue}
        currentActorId={currentActorId}
        battleLog={battleLog}
        logRef={logRef}
        selectedAction={selectedAction}
        processing={processing}
        activeUnit={activeUnit}
        activeEff={activeEff}
        battleStats={battleStats}
        showStartOverlay={showStartOverlay}
        showOmyoImpact={showOmyoImpact}
        showHelp={showHelp}
        isChallengeMode={isChallengeMode}
        isHellMode={isHellMode}
        isPvPMode={isPvPMode}
        isPlayerDemoralized={isPlayerDemoralized}
        isAutoBattle={isAutoBattle}
        battleSpeed={battleSpeed}
        setBattleSpeed={setBattleSpeed}
        turnToken={turnToken}
        screenShake={screenShake}
        setShowOmyoImpact={setShowOmyoImpact}
        setShowStartOverlay={setShowStartOverlay}
        setShowHelp={setShowHelp}
        setIsAutoBattle={setIsAutoBattle}
        handleAction={handleAction}
        battleFx={battleFx}
        onExitBattle={handleExitBattle}
      />

      <VictoryDefeatPhase
        phase={phase}
        battleStats={battleStats}
        units={units}
        heroStats={heroStats}
        isChallengeMode={isChallengeMode}
        isHellMode={isHellMode}
        isPvPMode={isPvPMode}
        isCampaignMode={isCampaignMode}
        lastBattleReward={lastBattleReward}
        language={language}
        setPhase={setPhase}
        handleRematch={handleRematch}
        handlePvPRematch={handlePvPRematch}
        initBattle={initBattle}
        startChallengeMode={startChallengeMode}
        startHellMode={startHellMode}
        handleCampaignTurn={handleCampaignTurn}
      />
    </div>
  );
}
