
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
import { generateFactorReturns, applyFactorReturns } from './modules/factorReturns.js';
import { saveProfile, loadProfile, clearProfile, hasProfile, getProfileHashcode, encodeTeamHashcode, loadTeamByHashcode } from './modules/profile.js';
import { processTurn } from './modules/economy.js';
import { shuffleArray, getRoleColor, getWaBonus, getFactorScoresFromMBTI } from './utils/gameUtils.js';
import { createUnit, getEffectiveStats } from './utils/unitUtils.js';
import { canPlace, getRotatedPoints } from './utils/gridUtils.js';
import { CHARACTERS, SHAPES, MBTI_TYPES, GRID_SIZE } from './data/gameData.js';
import { MAP_NODES } from './data/mapData.js';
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
  const [resources, setResources] = useState({ gold: 30, koku: 100, teaLeaves: 0, socialCapital: 0 });
  const [heroStats, setHeroStats] = useState({}); // { mbti: { level, exp, stamina } }
  const [conquest, setConquest] = useState({
    nodes: [],
    captainLevel: 1,
    stability: 100,
    gameTime: 0,
    roads: [] // { from: nodeId, to: nodeId, level: 0-2 }
  });
  const [castle, setCastle] = useState({ grid: [], unlockedSlots: 10, buildings: [] });
  const [relations, setRelations] = useState({ scores: {}, decayTimer: 0 });

  // Recruitment State
  const [recruitGrid, setRecruitGrid] = useState(
    Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null))
  );
  const [placedUnits, setPlacedUnits] = useState([]);
  const [availablePool, setAvailablePool] = useState([]);
  const [selectedRecruit, setSelectedRecruit] = useState(null);
  const [rotation, setRotation] = useState(0);
  const [hoverCell, setHoverCell] = useState(null);
  const [showRecruitExplanation, setShowRecruitExplanation] = useState(true);
  const [showOmyoReveal, setShowOmyoReveal] = useState(false);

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
  const [turnToken, setTurnToken] = useState(0);
  const [lastEnemyKeys, setLastEnemyKeys] = useState([]);
  const [screenShake, setScreenShake] = useState(false);

  const logRef = useRef(null);

  // Sync Refs
  useEffect(() => { unitsRef.current = units; }, [units]);
  useEffect(() => { turnQueueRef.current = turnQueue; }, [turnQueue]);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [battleLog]);

  // Handle Conquest Victory
  useEffect(() => {
    if (phase === 'victory' && conquest.targetNodeId) {
      const targetId = conquest.targetNodeId;
      // Check if already owned to avoid duplicates if effect runs twice
      if (!conquest.nodes.find(n => n.id === targetId && n.status === 'owned')) {
        setConquest(prev => {
          const newNodes = [...prev.nodes];
          const existingIndex = newNodes.findIndex(n => n.id === targetId);
          if (existingIndex >= 0) {
            newNodes[existingIndex] = { ...newNodes[existingIndex], status: 'owned' };
          } else {
            newNodes.push({ id: targetId, status: 'owned' });
          }
          return { ...prev, nodes: newNodes, targetNodeId: null };
        });
        // Grant Rewards
        setResources(prev => ({
          ...prev,
          gold: prev.gold + 50,
          koku: prev.koku + 20,
          teaLeaves: prev.teaLeaves + 1
        }));
        alert("Victory! Province Conquered!\n+50 Gold\n+20 Koku\n+1 Tea Leaf");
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
    language
  });

  // Wrapper to pass current values
  const handleSaveProfile = () => {
    handleSaveProfileBase(
      userMBTI, factorScores, factorReturns, quizAnswers, placedUnits, recruitGrid,
      resources, heroStats, conquest, castle, relations
    );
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
    setTurnToken
  });

  // --- INIT ---
  const handleQuizAnswer = (value) => {
    const currentQ = quizQuestions[quizIndex];
    setQuizAnswers({ ...quizAnswers, [currentQ.id]: value });

    if (quizIndex < quizQuestions.length - 1) {
      setTimeout(() => setQuizIndex(quizIndex + 1), 150);
    } else {
      // Quiz complete - calculate results
      const results = calculateFactorScores(quizAnswers, quizQuestions);
      setFactorScores(results.factorScores);
      setUserMBTI(results.mbti);

      // Don't generate factor returns yet - wait until deployment

      setPhase('quiz_result');
    }
  };

  const handleMBTISelect = (type) => {
    setUserMBTI(type);
    // Set neutral factor scores when bypassing quiz (5.0 for all factors)
    const neutralFactorScores = {
      Quality: 5.0,
      Momentum: 5.0,
      Value: 5.0,
      Growth: 5.0,
      LowVol: 5.0,
      Size: 5.0,
      Yield: 5.0,
      Liquidity: 5.0
    };
    setFactorScores(neutralFactorScores);
    setPhase('quiz_result');
  };

  const startRecruit = () => {
    const leaderKey = userMBTI;
    const pool = shuffleArray(Object.keys(CHARACTERS).filter(k => k !== leaderKey && k !== 'TRUMP' && k !== 'DROID')).map(k => ({ ...CHARACTERS[k], mbti: k }));
    const leaderChar = { ...CHARACTERS[leaderKey], mbti: leaderKey, isLeader: true };
    const fullPool = [leaderChar, ...pool];

    setAvailablePool(fullPool);

    // Only reset grid/units if not loading from profile
    if (placedUnits.length === 0) {
      setRecruitGrid(Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null)));
      setPlacedUnits([]);
    }

    setSelectedRecruit(leaderChar);
    setPhase('recruit');
  };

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

  // --- BATTLE LOGIC ---
  const handleDeploy = () => {
    // Generate factor returns when deploying (environmental revelation)
    const returns = generateFactorReturns();
    setFactorReturns(returns);

    // Create units for Omyo reveal phase (to calculate exposures from hero MBTI types)
    const sortedMyTeam = [...placedUnits].sort((a, b) => a.coreX - b.coreX);
    const myBattleUnits = sortedMyTeam.map(u => {
      const wa = getWaBonus(userMBTI, u.mbti);
      // Apply factor returns using individual hero's MBTI-based factor scores
      const heroFactorScores = getFactorScoresFromMBTI(u.mbti);
      const factorMods = returns ? applyFactorReturns(u, returns, heroFactorScores) : {};
      const unit = createUnit(u.mbti, true, null, wa.stats, u.isLeader, factorMods);
      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });

    // Generate enemies for Omyo reveal
    const enemyKeys = shuffleArray(Object.keys(CHARACTERS).filter(k => k !== 'TRUMP' && k !== 'DROID')).slice(0, 5);
    const enemies = enemyKeys.map((k, i) => {
      // Apply factor returns using individual hero's MBTI-based factor scores
      const heroFactorScores = getFactorScoresFromMBTI(k);
      const factorMods = returns ? applyFactorReturns({ mbti: k }, returns, heroFactorScores) : {};
      const unit = createUnit(k, false, `enemy_${i}`, {}, i === 2, factorMods);
      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });

    // Set units for Omyo reveal display
    setUnits([...myBattleUnits, ...enemies]);
    setLastEnemyKeys(enemyKeys);

    // CAMPAIGN FLOW CHECK
    // Only go to economy if this is the very first recruitment (setup castle)
    const isFirstRecruitment = conquest && conquest.nodes && conquest.nodes.length === 1 && (!conquest.gameTime || conquest.gameTime === 0) && !conquest.targetNodeId;

    if (isFirstRecruitment) {
      // First recruitment in conquest mode, setup castle
      setPhase('economy');
    } else {
      // We're attacking a node, or doing standard skirmish. Proceed to battle!
      setPhase('omyo_reveal');
      setShowOmyoReveal(true);
    }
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
      setUnits(allUnits); // Sync state with ref
      unitsRef.current = allUnits; // Ensure ref stays in sync
      setTurnQueue(initialQueue);
      setCurrentActorId(initialQueue[0]);
      setBattleStats({ turns: 0, startTime: Date.now() });
      setBattleLog([]);
      setShowOmyoImpact(true);
      setShowStartOverlay(false);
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
      setTurnQueue(initialQueue);
      setCurrentActorId(initialQueue[0]);
      setBattleStats({ turns: 0, startTime: Date.now() });
      setBattleLog([]);
      setShowOmyoImpact(true);
      setShowStartOverlay(false);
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
    const initialQueue = [...allUnits].sort((a, b) => b.spd - a.spd).map(u => u.id);
    setTurnQueue(initialQueue);
    setCurrentActorId(initialQueue[0]);
    setBattleStats({ turns: 0, startTime: Date.now() });
    setBattleLog([]);
    setShowOmyoImpact(true);
    setShowStartOverlay(false);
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
    proceedToBattle();
  };

  const handleRematch = () => {
    // Clear units first to prevent rendering stale data in next battle
    setUnits([]);
    unitsRef.current = [];
    // Generate new factor returns for rematch (environment changes)
    const returns = generateFactorReturns();
    setFactorReturns(returns);
    setPhase('omyo_reveal');
    setShowOmyoReveal(true);
  };

  const startInvasionBattle = (node, costs) => {
    setResources(prev => ({
        ...prev,
        koku: prev.koku - costs.koku,
        gold: prev.gold - costs.gold
    }));
    setConquest(prev => ({
        ...prev,
        targetNodeId: node.id
    }));

    const returns = generateFactorReturns();
    setFactorReturns(returns);

    const sortedMyTeam = [...placedUnits].sort((a, b) => a.coreX - b.coreX);
    const myBattleUnits = sortedMyTeam.map(u => {
      const wa = getWaBonus(userMBTI, u.mbti);
      const heroFactorScores = getFactorScoresFromMBTI(u.mbti);
      const factorMods = returns ? applyFactorReturns(u, returns, heroFactorScores) : {};
      const unit = createUnit(u.mbti, true, null, wa.stats, u.isLeader, factorMods);
      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });

    const enemyKeys = shuffleArray(Object.keys(CHARACTERS).filter(k => k !== 'TRUMP' && k !== 'DROID')).slice(0, 5);
    const enemies = enemyKeys.map((k, i) => {
      const heroFactorScores = getFactorScoresFromMBTI(k);
      const factorMods = returns ? applyFactorReturns({ mbti: k }, returns, heroFactorScores) : {};
      const unit = createUnit(k, false, `enemy_${i}`, {}, i === 2, factorMods);
      
      const diffMultiplier = 1 + (node.baseDifficulty * 0.15);
      unit.maxHp = Math.floor(unit.maxHp * diffMultiplier);
      unit.currentHp = unit.maxHp;
      unit.atk = Math.floor(unit.atk * diffMultiplier);
      unit.def = Math.floor(unit.def * diffMultiplier);

      if (unit.role === 'Guardian') unit.isGuarding = true;
      return unit;
    });

    const allUnits = [...myBattleUnits, ...enemies];
    setUnits(allUnits);
    unitsRef.current = allUnits;

    setPhase('omyo_reveal');
    setShowOmyoReveal(true);
  };

  const handleEndTurn = () => {
    // 1. Generate Player Income
    const ownedCount = conquest.nodes.filter(n => n.status === 'owned').length;
    const taxRate = conquest.taxRate || 1.0;
    const baseKoku = ownedCount * 10;
    const kokuIncome = Math.floor(baseKoku * taxRate);

    // 2. AI Factions Logic
    let currentNodes = [...conquest.nodes];
    const aiFactions = ['ai_takeda', 'ai_uesugi', 'ai_hojo'];
    
    const getDist = (n1, n2) => {
        const dx = n1.x - n2.x;
        const dy = n1.y - n2.y;
        return Math.sqrt(dx*dx + dy*dy);
    };

    let aiNotifications = [];

    aiFactions.forEach(ai => {
        const aiOwned = currentNodes.filter(n => n.status === ai);
        if (aiOwned.length === 0) return; // Dead AI
        
        let validTargets = [];
        MAP_NODES.forEach(mapNode => {
            const currentStatus = currentNodes.find(n => n.id === mapNode.id)?.status || 'hostile';
            if (currentStatus === 'hostile') {
                const isAdj = aiOwned.some(aio => {
                    const aioMap = MAP_NODES.find(n => n.id === aio.id);
                    return aioMap && getDist(aioMap, mapNode) < 25;
                });
                if (isAdj) validTargets.push(mapNode.id);
            }
        });

        if (validTargets.length > 0) {
            // Expand
            const targetId = validTargets[Math.floor(Math.random() * validTargets.length)];
            currentNodes = currentNodes.filter(n => n.id !== targetId);
            currentNodes.push({ id: targetId, status: ai });
            // Only notify sometimes to avoid spam
            if (Math.random() > 0.5) {
                aiNotifications.push(`The ${ai.split('_')[1].toUpperCase()} clan expanded their territory!`);
            }
        } else {
            // Border skirmish or Counter-Attack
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
            if (playerTargets.length > 0 && Math.random() > 0.6) { // 40% chance
                if (conquest.stability < 20) {
                    // AI Steals the province!
                    const stolenId = playerTargets[Math.floor(Math.random() * playerTargets.length)];
                    currentNodes = currentNodes.filter(n => n.id !== stolenId);
                    currentNodes.push({ id: stolenId, status: ai });
                    aiNotifications.push(`🚨 CRITICAL: The ${ai.split('_')[1].toUpperCase()} exploited your low stability and seized ${MAP_NODES.find(n => n.id === stolenId)?.name}!`);
                } else {
                    aiNotifications.push(`${ai.split('_')[1].toUpperCase()} forces skirmished at your borders! Stability decreased.`);
                }
            }
        }
    });

    if (ownedCount >= 10 && !conquest.coalitionActive) {
        aiNotifications.push(`⚠️ GRAND COALITION FORMED: The remaining rival clans have united against your expansion! Enemy defenses are now bolstered.`);
    }

    let stabilityPenalty = 0;
    if (aiNotifications.some(n => n.includes('skirmished'))) stabilityPenalty = 5;

    setResources(prev => ({ ...prev, koku: prev.koku + kokuIncome }));
    
    // Check for Grand Victory
    if (ownedCount >= MAP_NODES.length) {
        setPhase('shogun_victory');
        return { kokuIncome, ownedCount, taxRate, aiNotifications };
    }

    setConquest(prev => ({
        ...prev,
        nodes: currentNodes,
        gameTime: (prev.gameTime || 0) + 1,
        stability: Math.max(0, prev.stability - stabilityPenalty),
        coalitionActive: ownedCount >= 10 || prev.coalitionActive
    }));

    return { kokuIncome, ownedCount, taxRate, aiNotifications };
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
    console.log('PvP Rematch - Enemy hashcode check:', {
      pvpHashcodeState: currentPvpHashcode,
      normalizedEnemyHashcode,
      length: normalizedEnemyHashcode.length,
      isEmpty: !normalizedEnemyHashcode,
      isValidLength: normalizedEnemyHashcode.length === 9
    });

    if (!normalizedEnemyHashcode || normalizedEnemyHashcode.length !== 9) {
      alert(`Enemy hashcode is missing or invalid: "${normalizedEnemyHashcode}". Please go back to PvP Entry.`);
      console.error('PvP Rematch - Enemy hashcode is invalid:', {
        original: currentPvpHashcode,
        normalized: normalizedEnemyHashcode,
        length: normalizedEnemyHashcode.length
      });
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
    setTurnQueue(initialQueue);
    setCurrentActorId(initialQueue[0]);
    setBattleStats({ turns: 0, startTime: Date.now() });
    setBattleLog([]);
    setShowOmyoImpact(true);
    setShowStartOverlay(false);
    setIsChallengeMode(false);
    setIsHellMode(false);
    setIsPlayerDemoralized(false);
    setIsAutoBattle(true);
    setProcessing(false);
    setSelectedAction(null);
    setPhase('battle');
  };

  const handleCampaignTurn = () => {
    // Check if we're in conquest mode and have a target node
    if (phase === 'victory' && conquest?.targetNodeId) {
      // Claim the conquered node
      const newNodes = conquest.nodes.filter(n => n.id !== conquest.targetNodeId);
      newNodes.push({ id: conquest.targetNodeId, status: 'owned' });

      // Update conquest state and clear target
      setConquest({ ...conquest, nodes: newNodes, targetNodeId: null });

      // Grant conquest rewards
      const goldReward = 100; // Fixed reward for manual battle victory
      setResources({ ...resources, gold: resources.gold + goldReward });
    }

    // Transition to economy phase
    setPhase('economy');
  };

  // Guarantee that turning on Auto Battle clears any dangling manual selections
  useEffect(() => {
    if (isAutoBattle && selectedAction) {
      setSelectedAction(null);
    }
  }, [isAutoBattle, selectedAction]);

  // Effect for triggering next turn
  useEffect(() => {
    let timerId = null;
    
    if (phase === 'battle' && !processing && !selectedAction && !showOmyoImpact && !showStartOverlay) {
      if (!currentActorId) {
        nextTurn();
      } else if (isAutoBattle) {
        // Auto Battle Logic
        const actor = unitsRef.current.find(u => u.id === currentActorId);
        if (actor) {
          timerId = setTimeout(() => {
            try {
              runAIFromHook(actor, executeSkill);
            } catch (err) {
              console.error("Auto battle AI failed:", err);
              nextTurn();
            }
          }, 600);
        } else {
          nextTurn();
        }
      } else {
        // Manual or AI turn
        const actor = unitsRef.current.find(u => u.id === currentActorId);
        // If actor is not player, trigger AI
        if (actor && !actor.isPlayer) {
          timerId = setTimeout(() => {
            try {
              runAIFromHook(actor, executeSkill);
            } catch (err) {
              console.error("Enemy AI failed:", err);
              nextTurn();
            }
          }, 600);
        }
      }
    }
    
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [phase, processing, currentActorId, selectedAction, isAutoBattle, nextTurn, runAIFromHook, executeSkill, showOmyoImpact, showStartOverlay, turnToken]);

  const handleAction = (type, targetId) => {
    handleActionFromHook(type, targetId, unitsRef.current, currentActorId);
  };

  // Define startChallengeMode and startHellMode helpers
  const startChallengeMode = () => {
    setIsChallengeMode(true);
    setIsHellMode(false);
    // Restart battle with stronger enemies? Or just continue?
    // Current implementation: Restart battle with same enemies but boosted stats?
    // For now, let's just trigger a rematch with boosts
    handleRematch();
  };

  const startHellMode = () => {
    setIsHellMode(true);
    setIsChallengeMode(true);
    handleRematch();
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
        language={language}
        quizQuestions={quizQuestions}
        quizIndex={quizIndex}
        quizAnswers={quizAnswers}
        setQuizIndex={setQuizIndex}
        handleQuizAnswer={handleQuizAnswer}
      />

      <QuizResultPhase
        phase={phase}
        language={language}
        userMBTI={userMBTI}
        factorScores={factorScores}
        startRecruit={startRecruit}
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
          isSelectingStart={conquest.nodes.length === 0}
          startInvasionBattle={startInvasionBattle}
          onEndTurn={handleEndTurn}
          handleSaveProfile={handleSaveProfile}
        />
      )}

      {phase === 'economy' && (
        <EconomyPhase
          language={language}
          castle={castle}
          setCastle={setCastle}
          relations={relations}
          placedUnits={placedUnits}
          availablePool={availablePool}
          setPhase={setPhase}
          resources={resources}
          setResources={setResources}
          conquest={conquest}
          setConquest={setConquest}
          onEndTurn={handleEndTurn}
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
                        <div className="text-3xl font-bold text-white drop-shadow-md">{conquest.gameTime} Turns</div>
                    </div>
                    <div className="bg-slate-900/80 backdrop-blur-md border border-yellow-500/30 p-6 rounded-xl flex flex-col items-center shadow-[0_0_20px_rgba(0,0,0,0.8)]">
                        <div className="text-gray-300 text-sm uppercase tracking-wider mb-2">Wealth Amassed</div>
                        <div className="text-3xl font-bold text-yellow-400 drop-shadow-md">{resources.gold} Gold</div>
                    </div>
                    <div className="bg-slate-900/80 backdrop-blur-md border border-yellow-500/30 p-6 rounded-xl flex flex-col items-center shadow-[0_0_20px_rgba(0,0,0,0.8)]">
                        <div className="text-gray-300 text-sm uppercase tracking-wider mb-2">Army Leader</div>
                        <div className="text-3xl font-bold text-blue-400 drop-shadow-md">{userMBTI}</div>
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
        proceedToBattle={proceedToBattle}
        initBattle={initBattle}
      />

      <BattlePhase
        phase={phase}
        language={language}
        units={units}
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
        turnToken={turnToken}
        screenShake={screenShake}
        setShowOmyoImpact={setShowOmyoImpact}
        setShowStartOverlay={setShowStartOverlay}
        setShowHelp={setShowHelp}
        setIsAutoBattle={setIsAutoBattle}
        handleAction={handleAction}
      />

      <VictoryDefeatPhase
        phase={phase}
        battleStats={battleStats}
        units={units}
        isChallengeMode={isChallengeMode}
        isHellMode={isHellMode}
        isPvPMode={isPvPMode}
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
