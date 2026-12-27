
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
import { generateFactorReturns, applyFactorReturns, createInitialOmyoState, advanceOmyoTurn, getRegimeDisplayName, getNodeEffectiveReturns, evaluateSquadFieldFit } from './modules/factorReturns.js';
import { saveProfile, loadProfile, clearProfile, hasProfile, getProfileHashcode, encodeTeamHashcode, loadTeamByHashcode, getRelationScore, getRelationKey } from './modules/profile.js';
import { calculateTurnIncome, computeCastleAdjacencyBonuses, grantHeroExp } from './modules/economy.js';
import { buildProvinceEnemyUnits } from './modules/battleSimulator.js';
import { resolveInvasion } from './modules/defense.js';
import { shuffleArray, getRoleColor, getWaBonus, getFactorScoresFromMBTI } from './utils/gameUtils.js';
import { createUnit, getEffectiveStats } from './utils/unitUtils.js';
import { startChallengeMode as buildChallengeMode, startHellMode as buildHellMode } from './utils/challengeMode.js';
import { canPlace, getRotatedPoints } from './utils/gridUtils.js';
import { CHARACTERS, SHAPES, MBTI_TYPES, GRID_SIZE, PLAYABLE_HERO_KEYS, CLAN_ROSTERS, AI_FACTION_INFO, HERO_HOME_PROVINCE, getCampaignFactionSetup } from './data/gameData.js';
import { MAP_NODES, TRUMP_EXTRA_NODES, getActiveMapNodes, getProvinceName, generateRandomizedNodeTiers, getNodeTier, areNodesAdjacent, getShortestPathNextStep } from './data/mapData.js';
import { SamuraiSprite } from './components/SamuraiArt.jsx';
import BeginnerSenseiOverlay from './components/BeginnerSenseiOverlay.jsx';
import { BEGINNER_STORAGE_KEY, BEGINNER_SEEN_KEY, BEGINNER_TOPICS, notifyBeginnerIntel } from './data/beginnerGuide.js';
import { getKidRegimeDesc } from './data/kidFriendly.js';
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

  // Post-Conquest Unlock Flag (unlocks Super Hard Mode & Secret Trump+Droids Extra Map after winning Conquest!)
  const [conquestCleared, setConquestCleared] = useState(() => {
    try {
      if (import.meta.env.DEV && typeof window !== 'undefined' && window.location.search.includes('unlock=1')) {
        return true;
      }
      return localStorage.getItem('shogun_conquest_cleared') === 'true';
    } catch {
      return false;
    }
  });

  // Beginner Mode (IntelliSense auto-tips on every new screen, icon, or mechanic encountered!)
  const [beginnerMode, setBeginnerMode] = useState(() => {
    try {
      const saved = localStorage.getItem(BEGINNER_STORAGE_KEY);
      if (saved === 'true') return true;
      if (saved === 'false') return false;
      // Default ON for brand-new players who haven't saved or cleared conquest yet
      return !hasProfile() && localStorage.getItem('shogun_conquest_cleared') !== 'true';
    } catch {
      return true;
    }
  });
  const [seenIntelTopics, setSeenIntelTopics] = useState(() => {
    try {
      const raw = localStorage.getItem(BEGINNER_SEEN_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [intelQueue, setIntelQueue] = useState([]);
  const seenIntelRef = useRef(seenIntelTopics);
  seenIntelRef.current = seenIntelTopics;
  const beginnerModeRef = useRef(beginnerMode);
  beginnerModeRef.current = beginnerMode;

  useEffect(() => {
    try {
      localStorage.setItem(BEGINNER_STORAGE_KEY, beginnerMode ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
    if (!beginnerMode) setIntelQueue([]);
  }, [beginnerMode]);

  useEffect(() => {
    try {
      localStorage.setItem(BEGINNER_SEEN_KEY, JSON.stringify(seenIntelTopics));
    } catch {
      // ignore storage errors
    }
  }, [seenIntelTopics]);

  const enqueueIntelTopic = (topicId, force = false) => {
    if (!topicId || !BEGINNER_TOPICS[topicId]) return;
    if (!force) {
      if (!beginnerModeRef.current) return;
      if (seenIntelRef.current.includes(topicId)) return;
      setSeenIntelTopics(prev => (prev.includes(topicId) ? prev : [...prev, topicId]));
    }
    setIntelQueue(prev => (prev.includes(topicId) ? prev : (force ? [topicId, ...prev] : [...prev, topicId])));
  };

  useEffect(() => {
    const onIntelEvent = (e) => {
      const { topicId, force } = e?.detail || {};
      enqueueIntelTopic(topicId, Boolean(force));
    };
    window.addEventListener('shogun-beginner-intel', onIntelEvent);
    return () => window.removeEventListener('shogun-beginner-intel', onIntelEvent);
  }, []);

  const handleDismissIntelTopic = () => {
    setIntelQueue(prev => prev.slice(1));
  };

  const handleResetIntelTopics = () => {
    setSeenIntelTopics([]);
    seenIntelRef.current = [];
    setIntelQueue([]);
    // Immediately re-explain the current screen if Beginner Mode is ON
    const currentScreenTopic = {
      select_mbti: 'select_leader',
      quiz: 'hero_quiz',
      recruit: 'war_council',
      conquest_map: conquest?.mapMode === 'trump_extra' ? 'secret_extra_map' : 'world_map_first',
      economy: 'tea_town_first',
      tea_house: 'tea_town_first',
      omyo_reveal: 'omyo_vision',
      battle: 'first_battle'
    }[phase];
    if (currentScreenTopic && beginnerModeRef.current) {
      setTimeout(() => enqueueIntelTopic(currentScreenTopic, false), 60);
    }
  };

  const startBeginnerCampaign = () => {
    setBeginnerMode(true);
    beginnerModeRef.current = true;
    setSeenIntelTopics([]);
    seenIntelRef.current = [];
    setIntelQueue([]);
    startNewConquest('normal');
  };

  const [phase, setPhase] = useState(initialPhase);
  const [userMBTI, setUserMBTI] = useState(null);
  const [profileHashcode, setProfileHashcode] = useState(null);

  // Persist post-conquest unlock whenever player reaches shogun_victory
  useEffect(() => {
    if (phase === 'shogun_victory') {
      setConquestCleared(true);
      try {
        localStorage.setItem('shogun_conquest_cleared', 'true');
      } catch (e) {
        console.warn('Failed to persist conquest clear flag:', e);
      }
    }
  }, [phase]);

  // Quiz State
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [factorScores, setFactorScores] = useState({});
  const [factorReturns, setFactorReturns] = useState(null);

  // --- Grand Strategy State ---
  const [resources, setResources] = useState({ gold: 75, koku: 130, teaLeaves: 2, socialCapital: 25 });
  const [heroStats, setHeroStats] = useState({}); // { mbti: { level, exp, stamina } }
  const [conquest, setConquest] = useState({
    nodes: [],
    generalNodeId: null,
    aiBases: { ai_takeda: 'kai', ai_uesugi: 'echizen', ai_hojo: 'sagami' },
    nodeTiers: generateRandomizedNodeTiers(),
    ownedTenure: {},
    rogueLevels: {},
    captainLevel: 1,
    captainFatigue: 0,
    stability: 100,
    taxRate: 1.0,
    gameTime: 0,
    coalitionActive: false,
    hasOmyoji: false,
    omyojiAnnounced: false,
    hasOmyoCouncil: false,
    councilTurnsLeft: 0,
    councilCooldown: 0,
    difficulty: 'normal', // 'normal' | 'super_hard'
    mapMode: 'japan', // 'japan' | 'trump_extra'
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

  // Automatic First-Encounter Beginner Mode IntelliSense triggers across phases & major campaign events!
  useEffect(() => {
    if (!beginnerMode) return;
    if (phase === 'select_mbti') notifyBeginnerIntel('select_leader');
    else if (phase === 'quiz') notifyBeginnerIntel('hero_quiz');
    else if (phase === 'recruit') notifyBeginnerIntel('war_council');
    else if (phase === 'conquest_map') {
      notifyBeginnerIntel(conquest?.mapMode === 'trump_extra' ? 'secret_extra_map' : 'world_map_first');
    } else if (phase === 'omyo_reveal') notifyBeginnerIntel('omyo_vision');
    else if (phase === 'battle') notifyBeginnerIntel('first_battle');
    else if (phase === 'victory' || phase === 'defeat') notifyBeginnerIntel('first_victory');
    else if (phase === 'economy' || phase === 'tea_house') notifyBeginnerIntel('tea_town_first');
  }, [phase, beginnerMode, conquest?.mapMode]);

  useEffect(() => {
    if (!beginnerMode) return;
    const ownedCountNow = (conquest?.nodes || []).filter(n => n.status === 'owned').length;
    const activeTotal = getActiveMapNodes(conquest).length;
    if (conquest?.pendingInvasion) {
      notifyBeginnerIntel('defense_invasion');
    }
    if (conquest?.coalitionActive && conquest?.mapMode !== 'trump_extra') {
      notifyBeginnerIntel('grand_coalition');
    }
    if ((conquest?.nodes || []).some(n => n.status === 'rogue')) {
      notifyBeginnerIntel('sanzoku_bandits');
    }
    if (!conquest?.hasOmyoji && (ownedCountNow >= 4 || (conquest?.gameTime || 0) >= 3) && (phase === 'conquest_map' || phase === 'economy')) {
      notifyBeginnerIntel('omyoji_available');
    }
    if (conquest?.hasOmyoji && !conquest?.hasOmyoCouncil && ownedCountNow >= Math.ceil(activeTotal * 0.20) && (phase === 'conquest_map' || phase === 'economy')) {
      notifyBeginnerIntel('omyo_council');
    }
  }, [beginnerMode, phase, conquest?.pendingInvasion, conquest?.coalitionActive, conquest?.hasOmyoji, conquest?.hasOmyoCouncil, conquest?.gameTime, conquest?.nodes, conquest?.mapMode]);

  useEffect(() => {
    if (!beginnerMode || phase !== 'battle') return;
    if ((battleStats?.turns || 0) >= 2 && units.some(u => u.isSentinel || u.isGuarding)) {
      notifyBeginnerIntel('battle_guard_combo');
    }
  }, [beginnerMode, phase, battleStats?.turns, units]);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [battleLog]);

  const isCampaignMode = Boolean(!isPvPMode && conquest?.nodes?.some(n => n.status === 'owned'));

  // Handle Conquest Battle Victory or Defeat (both offensive invasions & defensive battles!)
  useEffect(() => {
    if ((phase === 'victory' || phase === 'defeat') && (conquest.targetNodeId || conquest.activeDefense)) {
      const isDefense = Boolean(conquest.activeDefense);
      const activeDef = conquest.activeDefense;
      const targetId = isDefense ? activeDef.targetNodeId : conquest.targetNodeId;
      const nodeMeta = getActiveMapNodes(conquest).find(n => n.id === targetId);
      const nodeName = nodeMeta?.name || targetId;
      const tier = getNodeTier(nodeMeta, conquest.nodeTiers);
      const squadMbtis = placedUnits.map(u => u.mbti);

      if (isDefense) {
        if (phase === 'victory') {
          const goldReward = 24 + ((activeDef.enemyLevel || 2) * 7);
          const teaReward = 1;
          setResources(prev => ({
            ...prev,
            gold: (prev.gold || 0) + goldReward,
            teaLeaves: (prev.teaLeaves || 0) + teaReward,
            socialCapital: (prev.socialCapital || 0) + 8
          }));
          setConquest(prev => ({
            ...prev,
            activeDefense: null,
            stability: Math.min(100, (prev.stability ?? 100) + 4)
          }));
          const expGain = 30 + ((activeDef.enemyLevel || 2) * 12);
          const expRes = grantHeroExp(heroStats, squadMbtis, expGain);
          setHeroStats(expRes.heroStats);
          setLastBattleReward({
            isVictory: true,
            isDefense: true,
            attackerClan: activeDef.attackerClan,
            nodeId: targetId,
            nodeName,
            gold: goldReward,
            koku: 0,
            teaLeaves: teaReward,
            expGained: expGain,
            levelUps: expRes.levelUps,
            isGrandVictory: false
          });
        } else {
          // Defense lost: enemy captures the province if player owns > 1 castle!
          const ownedCountNow = (conquest.nodes || []).filter(n => n.status === 'owned').length;
          let lostCastle = false;
          let nextNodes = conquest.nodes || [];
          if (ownedCountNow > 1) {
            lostCastle = true;
            nextNodes = nextNodes.filter(n => n.id !== targetId);
            nextNodes.push({ id: targetId, status: activeDef.attackerClan });
          } else {
            setResources(prev => ({ ...prev, gold: Math.max(0, (prev.gold || 0) - 20) }));
          }
          setConquest(prev => {
            const nextTenure = { ...(prev.ownedTenure || {}) };
            if (lostCastle) delete nextTenure[targetId];
            let nextGeneral = prev.generalNodeId;
            if (lostCastle && nextGeneral === targetId) {
              const remainingOwned = nextNodes.find(n => n.status === 'owned');
              nextGeneral = remainingOwned ? remainingOwned.id : null;
            }
            const nextAiBases = { ...(prev.aiBases || {}) };
            if (lostCastle && activeDef.attackerClan?.startsWith('ai_')) {
              nextAiBases[activeDef.attackerClan] = targetId;
            }
            return {
              ...prev,
              nodes: nextNodes,
              generalNodeId: nextGeneral,
              aiBases: nextAiBases,
              ownedTenure: nextTenure,
              activeDefense: null,
              lastTurnCapturedIds: lostCastle ? [...(prev.lastTurnCapturedIds || []), targetId] : prev.lastTurnCapturedIds,
              stability: Math.max(15, (prev.stability ?? 100) - (lostCastle ? 6 : 15))
            };
          });
          const expGain = 22;
          const expRes = grantHeroExp(heroStats, squadMbtis, expGain);
          setHeroStats(expRes.heroStats);
          setLastBattleReward({
            isVictory: false,
            isDefense: true,
            lostCastle,
            attackerClan: activeDef.attackerClan,
            nodeId: targetId,
            nodeName,
            expGained: expGain,
            levelUps: expRes.levelUps,
            isGrandVictory: false
          });
        }
        return;
      }

      if (phase === 'victory') {
        const activeNodesList = getActiveMapNodes(conquest);
        const alreadyOwned = conquest.nodes.some(n => n.id === targetId && n.status === 'owned');
        if (!alreadyOwned) {
          const newNodes = conquest.nodes.filter(n => n.id !== targetId);
          newNodes.push({ id: targetId, status: 'owned' });
          const newOwnedCount = newNodes.filter(n => n.status === 'owned').length;
          const coalitionThreshold = conquest.difficulty === 'super_hard' ? 10 : 13;
          const isExtraBossWin = conquest.mapMode === 'trump_extra' && (targetId === 'trump_citadel' || newOwnedCount >= activeNodesList.length);

          setConquest(prev => {
            const nextRogue = { ...(prev.rogueLevels || {}) };
            delete nextRogue[targetId];
            const nextAiBases = { ...(prev.aiBases || {}) };
            Object.keys(nextAiBases).forEach(cid => {
              if (nextAiBases[cid] === targetId) {
                const rem = newNodes.find(n => n.status === cid);
                nextAiBases[cid] = rem ? rem.id : null;
              }
            });
            return {
              ...prev,
              nodes: newNodes,
              generalNodeId: targetId,
              aiBases: nextAiBases,
              ownedTenure: { ...(prev.ownedTenure || {}), [targetId]: 1 },
              rogueLevels: nextRogue,
              targetNodeId: null,
              coalitionActive: (prev.mapMode !== 'trump_extra' && newOwnedCount >= coalitionThreshold) || prev.coalitionActive
            };
          });

          const goldReward = 24 + (tier * 4);
          const kokuReward = 8 + (tier * 2);
          const teaReward = 1;
          setResources(prev => ({
            ...prev,
            gold: (prev.gold || 0) + goldReward,
            koku: (prev.koku || 0) + kokuReward,
            teaLeaves: (prev.teaLeaves || 0) + teaReward,
            socialCapital: (prev.socialCapital || 0) + 6
          }));

          const expGain = 32 + (tier * 14);
          const expRes = grantHeroExp(heroStats, squadMbtis, expGain);
          setHeroStats(expRes.heroStats);

          setLastBattleReward({
            isVictory: true,
            nodeId: targetId,
            nodeName,
            gold: goldReward,
            koku: kokuReward,
            teaLeaves: teaReward,
            expGained: expGain,
            levelUps: expRes.levelUps,
            isGrandVictory: isExtraBossWin || newOwnedCount >= activeNodesList.length
          });
        } else {
          setConquest(prev => ({ ...prev, targetNodeId: null }));
        }
      } else {
        // Defeat: clear targetNodeId so it never leaks, grant consolation EXP
        setConquest(prev => ({ ...prev, targetNodeId: null }));
        const expGain = 16;
        const expRes = grantHeroExp(heroStats, squadMbtis, expGain);
        setHeroStats(expRes.heroStats);
        setLastBattleReward({
          isVictory: false,
          nodeId: targetId,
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

  // Pick 5 unique, non-clone enemy unit keys tailored to the province/clan!
  // - 'rogue' (Sanzoku): Mountain Bandit squad (Rat / Dirty Dog / Dirty Cat)
  // - 'hostile' (Unattended red land in Conquest): Generic Commoner Garrison (NO heroes!)
  // - 'skirmish' / 'ai_*': Thematic hero squads
  const pickNonCloneEnemyKeys = (nodeStatus = 'hostile', playerSquadKeys = [], allowGenericCommoners = true) => {
    if (nodeStatus === 'rogue') {
      return shuffleArray([...CLAN_ROSTERS.rogue]).slice(0, 5);
    }
    if (nodeStatus === 'hostile' && allowGenericCommoners) {
      return shuffleArray([...CLAN_ROSTERS.hostile]).slice(0, 5);
    }
    const playerSet = new Set(playerSquadKeys);
    const baseRoster = (nodeStatus !== 'hostile' && CLAN_ROSTERS[nodeStatus]) ? CLAN_ROSTERS[nodeStatus] : PLAYABLE_HERO_KEYS;
    const preferred = shuffleArray(baseRoster.filter(k => !playerSet.has(k)));
    const fallbackDaimyos = shuffleArray(PLAYABLE_HERO_KEYS.filter(k => k.includes('_2') && !playerSet.has(k) && !preferred.includes(k)));
    const fallbackAll = shuffleArray(PLAYABLE_HERO_KEYS.filter(k => !playerSet.has(k) && !preferred.includes(k) && !fallbackDaimyos.includes(k)));
    const combined = [...preferred, ...fallbackDaimyos, ...fallbackAll];
    return combined.slice(0, 5);
  };

  // Recruit a Castle visitor or regional warrior into owned clan roster + availablePool
  const recruitHeroIntoPool = (heroKey) => {
    if (!heroKey || !CHARACTERS[heroKey]) return null;
    const alreadyInSquad = placedUnits.some(u => u.mbti === heroKey);
    const alreadyInPool = availablePool.some(u => u.mbti === heroKey);
    if (!alreadyInSquad && !alreadyInPool) {
      setAvailablePool(prev => [{ ...CHARACTERS[heroKey], mbti: heroKey, isLeader: heroKey === userMBTI }, ...prev]);
    }
    setCastle(prev => {
      const cur = prev.recruitedHeroes || [];
      if (cur.includes(heroKey)) return prev;
      return { ...prev, recruitedHeroes: [heroKey, ...cur] };
    });
    return CHARACTERS[heroKey];
  };

  const handleRecruitRegionalHero = (node) => {
    const status = node?.status || 'hostile';
    if (status === 'rogue') return null;
    const roster = (status !== 'hostile' && CLAN_ROSTERS[status])
      ? CLAN_ROSTERS[status]
      : PLAYABLE_HERO_KEYS.filter(k => k.includes('_2'));
    const ownedSet = new Set([...placedUnits.map(u => u.mbti), ...(castle.recruitedHeroes || [])]);
    const candidate = roster.find(k => !ownedSet.has(k));
    return candidate ? recruitHeroIntoPool(candidate) : null;
  };

  // Initialize a historically accurate campaign for the chosen leader:
  // Sets their home province, dynamically assigns 3 rival clans (never your own faction!),
  // and seeds a curated 7-retainer starter pool excluding all rival-clan heroes!
  const initializeCampaignForLeader = (leaderKey, diffOverride = null) => {
    const diffMode = (diffOverride || conquest?.difficulty) === 'super_hard' ? 'super_hard' : 'normal';
    const setup = getCampaignFactionSetup(leaderKey);
    const startTiers = generateRandomizedNodeTiers();
    const startNodeMeta = MAP_NODES.find(n => n.id === setup.startNodeId);
    const startTier = getNodeTier(startNodeMeta, startTiers);
    const bonusGold = Math.max(0, startTier - 1) * 10;
    const bonusKoku = Math.max(0, startTier - 1) * 15;

    const initializedNodes = MAP_NODES.map(n => {
      if (n.id === setup.startNodeId) return { id: n.id, status: 'owned' };
      const rivalMatch = setup.activeRivals.find(rid => setup.aiBases[rid] === n.id);
      if (rivalMatch) return { id: n.id, status: rivalMatch };
      return { id: n.id, status: 'hostile' };
    });

    const initDip = {};
    setup.activeRivals.forEach(rid => {
      initDip[rid] = { goodwill: diffMode === 'super_hard' ? 0 : (rid === 'ai_uesugi' ? 15 : 10), truceTurns: 0 };
    });

    setIsPvPMode(false);
    setIsChallengeMode(false);
    setIsHellMode(false);
    setIsAutoBattle(false);
    setLastBattleReward(null);
    setUserMBTI(setup.leaderKey);
    setFactorScores(getFactorScoresFromMBTI(setup.leaderKey));
    setResources(diffMode === 'super_hard'
      ? { gold: 65 + bonusGold, koku: 115 + bonusKoku, teaLeaves: 2, socialCapital: 20 }
      : { gold: 75 + bonusGold, koku: 130 + bonusKoku, teaLeaves: 2, socialCapital: 25 });
    setHeroStats({});
    setConquest({
      nodes: initializedNodes,
      generalNodeId: setup.startNodeId,
      playerClan: setup.playerClan,
      activeRivals: setup.activeRivals,
      enemyLockedKeys: setup.enemyLockedKeys,
      aiBases: setup.aiBases,
      nodeTiers: startTiers,
      ownedTenure: { [setup.startNodeId]: 1 },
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
      councilTurnsLeft: 0,
      councilCooldown: 0,
      difficulty: diffMode,
      mapMode: 'japan',
      isSettingUp: false,
      targetNodeId: null,
      edict: 'balanced',
      provinceDev: {},
      diplomacy: initDip,
      roads: []
    });

    const initialRoster = [setup.leaderKey, ...setup.starterRecruitKeys];
    const lockedSet = new Set(setup.enemyLockedKeys);
    const visitorPool = PLAYABLE_HERO_KEYS.filter(k => k.includes('_2') && !initialRoster.includes(k) && !lockedSet.has(k));
    const firstVisitor = visitorPool[Math.floor(Math.random() * visitorPool.length)] || 'ISFJ_2';
    setCastle({
      grid: [],
      unlockedSlots: 10,
      buildings: [],
      recruitedHeroes: initialRoster,
      talkedToday: [],
      visitorKey: firstVisitor,
      visitorGreeted: false
    });
    setRelations({ scores: {}, decayTimer: 0 });
    setOmyoState(createInitialOmyoState());
    setPlacedUnits([]);
    setRecruitGrid(Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null)));
    setUnits([]);
    unitsRef.current = [];
    startRecruitFor(setup.leaderKey, true, initialRoster);
  };

  // Start a clean new War for Japan Conquest Campaign ('normal' | 'super_hard')
  // Step 1: Pick your Leader (or take the 5-question Quiz) -> automatically places you in their historical home & rivals!
  const startNewConquest = (difficulty = 'normal') => {
    const diffMode = difficulty === 'super_hard' ? 'super_hard' : 'normal';
    setIsPvPMode(false);
    setIsChallengeMode(false);
    setIsHellMode(false);
    setIsAutoBattle(false);
    setLastBattleReward(null);
    setResources(diffMode === 'super_hard'
      ? { gold: 65, koku: 115, teaLeaves: 2, socialCapital: 20 }
      : { gold: 75, koku: 130, teaLeaves: 2, socialCapital: 25 });
    setHeroStats({});
    setConquest({
      nodes: [],
      generalNodeId: null,
      activeRivals: ['ai_takeda', 'ai_uesugi', 'ai_hojo'],
      enemyLockedKeys: [],
      aiBases: { ai_takeda: 'kai', ai_uesugi: 'echigo', ai_hojo: 'sagami' },
      nodeTiers: generateRandomizedNodeTiers(),
      ownedTenure: {},
      rogueLevels: {},
      captainLevel: 1,
      captainFatigue: 0,
      stability: 100,
      taxRate: 1.0,
      gameTime: 0,
      coalitionActive: false,
      hasOmyoji: false,
      omyojiAnnounced: false,
      hasOmyoCouncil: false,
      councilTurnsLeft: 0,
      councilCooldown: 0,
      difficulty: diffMode,
      mapMode: 'japan',
      isSettingUp: true,
      targetNodeId: null,
      edict: 'balanced',
      provinceDev: {},
      diplomacy: {
        ai_takeda: { goodwill: diffMode === 'super_hard' ? 0 : 10, truceTurns: 0 },
        ai_uesugi: { goodwill: diffMode === 'super_hard' ? 0 : 15, truceTurns: 0 },
        ai_hojo: { goodwill: diffMode === 'super_hard' ? 0 : 10, truceTurns: 0 }
      },
      roads: []
    });
    const lesserKnown = PLAYABLE_HERO_KEYS.filter(k => k.includes('_2'));
    const firstVisitor = lesserKnown[Math.floor(Math.random() * lesserKnown.length)] || 'ISFJ_2';
    setCastle({ grid: [], unlockedSlots: 10, buildings: [], recruitedHeroes: [], talkedToday: [], visitorKey: firstVisitor, visitorGreeted: false });
    setRelations({ scores: {}, decayTimer: 0 });
    setOmyoState(createInitialOmyoState());
    setPlacedUnits([]);
    setRecruitGrid(Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null)));
    setUnits([]);
    unitsRef.current = [];
    setPhase('select_mbti');
  };

  // Start the Secret Post-Conquest Extra Map: Black Ship Fortress (Donald Trump & Guard Droids!)
  const startExtraTrumpMap = (keepCurrentSquad = false) => {
    setIsPvPMode(false);
    setIsChallengeMode(false);
    setIsHellMode(false);
    setIsAutoBattle(false);
    setLastBattleReward(null);

    const extraNodes = TRUMP_EXTRA_NODES.map(n => ({
      id: n.id,
      status: n.id === 'landing_cove' ? 'owned' : 'ai_hojo'
    }));
    const extraTiers = {};
    TRUMP_EXTRA_NODES.forEach(n => { extraTiers[n.id] = n.baseDifficulty; });

    setResources({ gold: 180, koku: 240, teaLeaves: 4, socialCapital: 60 });
    setConquest({
      nodes: extraNodes,
      generalNodeId: 'landing_cove',
      aiBases: { ai_hojo: 'trump_citadel' },
      nodeTiers: extraTiers,
      ownedTenure: { landing_cove: 1 },
      rogueLevels: {},
      captainLevel: keepCurrentSquad ? Math.max(4, conquest.captainLevel || 4) : 4,
      captainFatigue: 0,
      stability: 100,
      taxRate: 1.0,
      gameTime: 0,
      coalitionActive: true,
      hasOmyoji: true,
      omyojiAnnounced: true,
      hasOmyoCouncil: false,
      councilTurnsLeft: 0,
      councilCooldown: 0,
      difficulty: 'super_hard',
      mapMode: 'trump_extra',
      targetNodeId: null,
      edict: 'standing_army',
      provinceDev: {},
      diplomacy: {
        ai_takeda: { goodwill: 0, truceTurns: 0 },
        ai_uesugi: { goodwill: 0, truceTurns: 0 },
        ai_hojo: { goodwill: 0, truceTurns: 0 }
      },
      roads: []
    });
    setOmyoState(createInitialOmyoState());
    setUnits([]);
    unitsRef.current = [];

    if (keepCurrentSquad && placedUnits.length >= 5 && userMBTI) {
      // Carry your champion Shogun squad directly into the Secret Boss Archipelago!
      setPhase('conquest_map');
    } else {
      // Give veteran Lv.5 boost to all playable heroes so players launching from Title are battle-ready!
      const vetStats = {};
      PLAYABLE_HERO_KEYS.forEach(k => { vetStats[k] = { level: 5, exp: 0, stamina: 100 }; });
      setHeroStats(vetStats);
      setPlacedUnits([]);
      setRecruitGrid(Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null)));
      const lesserKnown = PLAYABLE_HERO_KEYS.filter(k => k.includes('_2'));
      const firstVisitor = lesserKnown[Math.floor(Math.random() * lesserKnown.length)] || 'ISFJ_2';
      setCastle({ grid: [], unlockedSlots: 10, buildings: [], recruitedHeroes: [], talkedToday: [], visitorKey: firstVisitor, visitorGreeted: false });
      setRelations({ scores: {}, decayTimer: 0 });
      setPhase('select_mbti');
    }
  };

  // Mid-Phase Omyo-ji Recruitment (unlocks at Turn 4+ or 4+ owned provinces; costs 70 Gold + 1 Tea Leaf)
  const handleRecruitOmyoji = () => {
    const ownedNow = (conquest.nodes || []).filter(n => n.status === 'owned').length;
    const isMidPhase = ownedNow >= 4 || (conquest.gameTime || 0) >= 3;
    const isJa = language === 'ja';
    if (conquest.hasOmyoji) {
      return { ok: false, message: isJa ? 'すでに陰陽師が軍師として仕えています！' : 'A Master Omyo-ji is already serving your clan!' };
    }
    if (!isMidPhase) {
      return {
        ok: false,
        message: isJa
          ? `陰陽師は中盤（4ターン目 または 4カ国統一）で解放されます！（現在 ${ownedNow}/4カ国・${(conquest.gameTime || 0) + 1}ターン目）`
          : `Omyo-ji unlocks in Mid-Phase (Turn 4 or 4 Castles — currently ${ownedNow}/4 castles, Turn ${(conquest.gameTime || 0) + 1})!`
      };
    }
    if ((resources.gold || 0) < 70 || (resources.teaLeaves || 0) < 1) {
      return {
        ok: false,
        message: isJa
          ? '陰陽師の招聘には小判70🪙・茶葉1🍵が必要です。'
          : 'Recruiting the Master Omyo-ji requires 70 Gold and 1 Tea Leaf!'
      };
    }
    setResources(prev => ({
      ...prev,
      gold: (prev.gold || 0) - 70,
      teaLeaves: (prev.teaLeaves || 0) - 1
    }));
    const msg = isJa
      ? '🔮 陰陽師を招聘！【陰陽眼 解放】出陣前に戦場の陰陽・部隊相性・敵大名の動向をすべて見抜けるようになった。'
      : '🔮 Master Omyo-ji recruited! [Omyo Vision Unlocked] You now foresee Battlefield Omyo, Squad Fit & Rival AI surges before marching!';
    setConquest(prev => ({
      ...prev,
      hasOmyoji: true,
      omyojiAnnounced: true,
      lastTurnLog: [msg, ...(prev.lastTurnLog || []).slice(0, 4)]
    }));
    return { ok: true, message: msg };
  };

  // Omyo Council Auto-Progress Upgrade (unlocks AFTER Omyo-ji + 20% land; costs 160 Gold + 2 Tea + 50 Prestige!)
  const handleUnlockOmyoCouncil = () => {
    const activeNodes = getActiveMapNodes(conquest);
    const ownedNow = (conquest.nodes || []).filter(n => n.status === 'owned').length;
    const reqProvinces = Math.ceil(activeNodes.length * 0.20);
    const isJa = language === 'ja';
    if (conquest.hasOmyoCouncil) {
      return { ok: false, message: isJa ? 'すでに陰陽評議会が設立されています！' : 'The Omyo Council is already established!' };
    }
    if (!conquest.hasOmyoji) {
      return { ok: false, message: isJa ? '先に陰陽師を招聘する必要があります。' : 'Recruit the Omyo-ji Priest first!' };
    }
    if (ownedNow < reqProvinces) {
      const pct = Math.round((ownedNow / activeNodes.length) * 100);
      return {
        ok: false,
        message: isJa
          ? `陰陽評議会の設立には領土20%以上（${reqProvinces}カ国以上）が必要です！（現在 ${ownedNow}/${activeNodes.length}カ国・${pct}%）`
          : `Omyo Council requires 20%+ of the map (${reqProvinces} castles — currently ${ownedNow}/${activeNodes.length}, ${pct}%)!`
      };
    }
    if ((resources.gold || 0) < 160 || (resources.teaLeaves || 0) < 2 || (resources.socialCapital || 0) < 50) {
      return {
        ok: false,
        message: isJa
          ? '陰陽評議会の設立には小判160🪙・茶葉2🍵・威信50✨が必要です。'
          : 'Establishing the Omyo Council requires 160 Gold, 2 Tea Leaves, and 50 Sparkles!'
      };
    }
    setResources(prev => ({
      ...prev,
      gold: (prev.gold || 0) - 160,
      teaLeaves: (prev.teaLeaves || 0) - 2,
      socialCapital: (prev.socialCapital || 0) - 50
    }));
    const maxMandate = conquest.difficulty === 'super_hard' ? 3 : 4;
    const msg = isJa
      ? `🏛️ 陰陽評議会を設立！マップ上から招集すると最大${maxMandate}ターン自動指揮します（招集費・毎ターン維持費あり）。`
      : `🏛️ Omyo Council Established! Convene up to ${maxMandate}-turn auto-mandates on the World Map (requires convening fee & turn upkeep).`;
    setConquest(prev => ({
      ...prev,
      hasOmyoCouncil: true,
      councilTurnsLeft: 0,
      councilCooldown: 0,
      lastTurnLog: [msg, ...(prev.lastTurnLog || []).slice(0, 4)]
    }));
    return { ok: true, message: msg };
  };

  // Shared helper to construct player battle units with Campaign progression (Hero Levels, Captain Level, Castle Adjacency, Wa, Compounded Omyo & Edict)
  const buildPlayerBattleUnits = (teamUnits, leaderMBTI, returns, applyCampaignBonuses = true) => {
    const sortedTeam = [...teamUnits].sort((a, b) => a.coreX - b.coreX);
    const adjBonuses = applyCampaignBonuses
      ? computeCastleAdjacencyBonuses(castle, relations, sortedTeam.map(u => u.mbti))
      : {};
    const capLevel = applyCampaignBonuses ? (conquest.captainLevel || 1) : 1;
    const edictMult = applyCampaignBonuses && conquest.edict === 'standing_army' ? 1.10 : 1.0;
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
    battleStats,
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

  const startRecruitFor = (leaderKeyOverride = null, forceReset = false, explicitPoolKeys = null) => {
    const leaderKey = leaderKeyOverride || userMBTI;
    const leaderChanged = Boolean(forceReset || (placedUnits.length > 0 && !placedUnits.some(u => u.mbti === leaderKey)));
    const activePlaced = leaderChanged ? [] : placedUnits;
    const placedSet = new Set(activePlaced.map(u => u.mbti));
    // Campaign Mode: strictly restrict recruitable pool to owned/curated clan retainers (never enemy-faction heroes!)
    const hasOwnedCampaignRoster = isCampaignMode && !forceReset && Array.isArray(castle.recruitedHeroes) && castle.recruitedHeroes.length > 0;
    const candidateKeys = Array.isArray(explicitPoolKeys) && explicitPoolKeys.length > 0
      ? explicitPoolKeys
      : hasOwnedCampaignRoster
        ? Array.from(new Set([...castle.recruitedHeroes, ...activePlaced.map(u => u.mbti)]))
        : PLAYABLE_HERO_KEYS;
    const pool = shuffleArray(
      candidateKeys.filter(k => k && CHARACTERS[k] && k !== leaderKey && !placedSet.has(k))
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
    if (conquest?.isSettingUp) {
      initializeCampaignForLeader(type, conquest.difficulty);
      return;
    }
    setUserMBTI(type);
    const derivedScores = getFactorScoresFromMBTI(type);
    setFactorScores(derivedScores);
    // Reset stale squad if leader changed or starting a fresh Quick Battle!
    startRecruitFor(type, !isCampaignMode);
  };

  // Start a historically matched Campaign directly from Quiz Result with your matched hero!
  const startCampaignWithHero = (heroKey) => {
    initializeCampaignForLeader(heroKey, conquest?.difficulty || 'normal');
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
    // Respect current eligible pool (curated faction retainers in Campaign Mode — never sneak enemy-clan legends!)
    const allowedKeys = Array.from(new Set([
      userMBTI,
      ...placedUnits.map(u => u.mbti),
      ...availablePool.map(u => u.mbti)
    ])).filter(k => k && CHARACTERS[k]);
    const sourceKeys = allowedKeys.length >= 5 ? allowedKeys : PLAYABLE_HERO_KEYS;
    const allPlayable = sourceKeys.map(k => ({ ...CHARACTERS[k], mbti: k, isLeader: k === userMBTI }));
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
      // Auto-build a cozy starter Castle courtyard + seed starting owned clan roster (5 squad + 3 retainers)
      if ((castle.buildings || []).length === 0 && placedUnits.length > 0) {
        const starterSpots = [[4, 4], [5, 4], [4, 5], [5, 5], [3, 4]];
        const starterHouses = placedUnits.slice(0, 5).map((u, idx) => ({
          type: 'House',
          id: u.mbti,
          x: starterSpots[idx][0],
          y: starterSpots[idx][1]
        }));
        starterHouses.push({ type: 'RicePaddy', id: `RicePaddy_start`, x: 3, y: 5, readyToHarvest: true });
        const squadKeys = placedUnits.map(u => u.mbti);
        const lockedEnemySet = new Set(conquest.enemyLockedKeys || []);
        const existingRecruited = (castle.recruitedHeroes && castle.recruitedHeroes.length > 0)
          ? castle.recruitedHeroes
          : Array.from(new Set([...squadKeys, ...availablePool.map(u => u.mbti)])).filter(k => !lockedEnemySet.has(k));
        const ownedRoster = Array.from(new Set([...squadKeys, ...existingRecruited]));
        setCastle(prev => ({
          ...prev,
          buildings: starterHouses,
          recruitedHeroes: ownedRoster
        }));
      }
      setPhase('conquest_map');
      return;
    }

    // Standard Skirmish Mode: Generate factor returns and proceed to Omyo Reveal
    const returns = generateFactorReturns();
    setFactorReturns(returns);

    const myBattleUnits = buildPlayerBattleUnits(placedUnits, userMBTI, returns, false);

    const enemyKeys = shuffleArray(PLAYABLE_HERO_KEYS).slice(0, 5);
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
      const enemyKeys = shuffleArray(PLAYABLE_HERO_KEYS).slice(0, 5);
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
    const enemyKeys = pickNonCloneEnemyKeys('hostile', placedUnits.map(u => u.mbti), false);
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
    const enemyKeys = lastEnemyKeys.length >= 5 ? lastEnemyKeys : pickNonCloneEnemyKeys('hostile', placedUnits.map(u => u.mbti), false);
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
    // Retreating from an active defense surrenders the castle (if player owns > 1)
    if (conquest.activeDefense) {
      const def = conquest.activeDefense;
      const ownedCountNow = (conquest.nodes || []).filter(n => n.status === 'owned').length;
      if (ownedCountNow > 1) {
        const nextNodes = (conquest.nodes || []).filter(n => n.id !== def.targetNodeId);
        nextNodes.push({ id: def.targetNodeId, status: def.attackerClan });
        setConquest(prev => {
          const nextAiBases = { ...(prev.aiBases || {}) };
          if (def.attackerClan?.startsWith('ai_')) nextAiBases[def.attackerClan] = def.targetNodeId;
          return {
            ...prev,
            nodes: nextNodes,
            aiBases: nextAiBases,
            activeDefense: null,
            targetNodeId: null,
            lastTurnCapturedIds: [...(prev.lastTurnCapturedIds || []), def.targetNodeId]
          };
        });
      } else {
        setConquest(prev => ({ ...prev, activeDefense: null, targetNodeId: null, stability: Math.max(15, (prev.stability ?? 100) - 10) }));
      }
    } else {
      setConquest(prev => ({ ...prev, targetNodeId: null }));
    }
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

    // Field Omyo uses the exact live Turn Omyo State + Province Region Tilt shown on the Conquest Map!
    const returns = omyoState?.currentReturns
      ? getNodeEffectiveReturns(omyoState.currentReturns, node.region)
      : generateFactorReturns(omyoState?.currentRegime, node.region, conquest.edict);
    setFactorReturns(returns);

    // Build player squad with Hero Levels, Captain Level, Castle Adjacency, Wa, Compounded Omyo, and Field Omyo
    const myBattleUnits = buildPlayerBattleUnits(placedUnits, userMBTI, returns, true);

    // Non-clone thematic enemy garrison (shared with stat-based Battle Simulator so live & simulated fights match 100%!)
    const { enemies, enemyKeys } = buildProvinceEnemyUnits({
      node,
      conquest,
      returns,
      playerSquadKeys: placedUnits.map(u => u.mbti),
      deterministic: false
    });

    const allUnits = [...myBattleUnits, ...enemies];
    setUnits(allUnits);
    unitsRef.current = allUnits;
    setLastEnemyKeys(enemyKeys);
    // Set Delegate Auto-Battle mode explicitly (true for Delegate, false for manual Tactical Battle)
    setIsAutoBattle(Boolean(autoDelegate));

    // Only players with an Omyo-ji get to foresee the battlefield Omyo Reveal BEFORE entering combat!
    if (conquest.hasOmyoji) {
      setPhase('omyo_reveal');
      setShowOmyoReveal(true);
    } else {
      const initialQueue = [...allUnits].sort((a, b) => b.spd - a.spd).map(u => u.id);
      const firstActorId = initialQueue.shift();
      setTurnQueue(initialQueue);
      turnQueueRef.current = initialQueue;
      setCurrentActorId(firstActorId);
      setBattleStats({ turns: 0, startTime: Date.now() });
      setBattleLog([language === 'ja'
        ? '🔮 陰陽師が不在のため、戦場の陰陽を見抜けぬまま開戦！（中盤で陰陽師を招聘すると出陣前に把握可能）'
        : '🔮 Marching without an Omyo-ji — battlefield Omyo impacts are unseen until combat starts!']);
      setShowOmyoImpact(false);
      setShowStartOverlay(false);
      setShowOmyoReveal(false);
      setIsChallengeMode(false);
      setIsHellMode(false);
      setIsPlayerDemoralized(false);
      setProcessing(false);
      setSelectedAction(null);
      setPhase('battle');
    }
  };

  // Launch a Home-Turf Defensive Battle against an invading rival clan! (0 Rice/Gold cost + Fortress DEF bonus)
  const startDefenseBattle = (invasion, autoDelegate = false) => {
    if (!invasion) return;
    const node = getActiveMapNodes(conquest).find(n => n.id === invasion.targetNodeId);
    if (!node) return;
    setLastBattleReward(null);
    setPendingBattleCosts(null);
    setConquest(prev => ({
      ...prev,
      pendingInvasion: null,
      activeDefense: invasion,
      targetNodeId: null
    }));

    const returns = omyoState?.currentReturns
      ? getNodeEffectiveReturns(omyoState.currentReturns, node.region)
      : generateFactorReturns(omyoState?.currentRegime, node.region, conquest.edict);
    setFactorReturns(returns);

    const fortBonusDef = (invasion.fortLevel || 0) * 4;
    const myBattleUnits = buildPlayerBattleUnits(placedUnits, userMBTI, returns, true).map(u => ({
      ...u,
      def: u.def + fortBonusDef
    }));

    const isSuperHard = conquest.difficulty === 'super_hard';
    const activeNodes = getActiveMapNodes(conquest);
    const ownedNowCount = (conquest.nodes || []).filter(n => n.status === 'owned').length;
    const shareNow = activeNodes.length > 0 ? ownedNowCount / activeNodes.length : 0;
    const lateScaleBoost = shareNow >= 0.80 ? 1.32 : shareNow >= 0.65 ? 1.20 : shareNow >= 0.50 ? 1.10 : 1.0;

    const enemyLevel = Math.max(1, invasion.enemyLevel || 2);
    const statScale = (0.86 + (enemyLevel * 0.072)) * lateScaleBoost * (isSuperHard ? 1.22 : 1.0);
    const useHedge = isSuperHard || shareNow >= 0.65;
    const enemyKeys = conquest.mapMode === 'trump_extra'
      ? ['DROID', 'DROID', 'ENTJ', 'DROID', 'DROID']
      : pickNonCloneEnemyKeys(invasion.attackerClan || 'hostile', placedUnits.map(u => u.mbti));
    const enemies = enemyKeys.map((k, i) => {
      const heroFactorScores = getFactorScoresFromMBTI(k);
      let factorMods = returns ? applyFactorReturns({ mbti: k }, returns, heroFactorScores) : {};
      if (useHedge) {
        factorMods = {
          hp: Math.max(0, factorMods.hp || 0),
          atk: Math.max(0, factorMods.atk || 0),
          def: Math.max(0, factorMods.def || 0),
          spd: Math.max(0, factorMods.spd || 0),
          mp: Math.max(0, factorMods.mp || 0)
        };
      }
      const unit = createUnit(k, false, `enemy_${i}`, {}, i === 2, factorMods, enemyLevel);
      if (k === 'DROID') { unit.name = `Cyber Droid-${i + 1}`; unit.isDroid = true; unit.isGuarding = true; }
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
    setIsAutoBattle(Boolean(autoDelegate));

    if (conquest.hasOmyoji) {
      setPhase('omyo_reveal');
      setShowOmyoReveal(true);
    } else {
      const initialQueue = [...allUnits].sort((a, b) => b.spd - a.spd).map(u => u.id);
      const firstActorId = initialQueue.shift();
      setTurnQueue(initialQueue);
      turnQueueRef.current = initialQueue;
      setCurrentActorId(firstActorId);
      setBattleStats({ turns: 0, startTime: Date.now() });
      setBattleLog([language === 'ja'
        ? '🔮 陰陽師が不在のため、敵の陰陽を見抜けぬまま防衛戦へ！'
        : '🔮 Defending without an Omyo-ji — rival Omyo surges remain shrouded in mist!']);
      setShowOmyoImpact(false);
      setShowStartOverlay(false);
      setShowOmyoReveal(false);
      setIsChallengeMode(false);
      setIsHellMode(false);
      setIsPlayerDemoralized(false);
      setProcessing(false);
      setSelectedAction(null);
      setPhase('battle');
    }
  };

  // Cancel pre-battle briefing: refund march Rice & Gold (or restore pending defense modal) and return to World Map!
  const handleCancelPreBattle = () => {
    if (pendingBattleCosts) {
      setResources(prev => ({
        ...prev,
        koku: (prev.koku || 0) + (pendingBattleCosts.koku || 0),
        gold: (prev.gold || 0) + (pendingBattleCosts.gold || 0)
      }));
      setPendingBattleCosts(null);
    }
    setConquest(prev => ({
      ...prev,
      targetNodeId: null,
      pendingInvasion: prev.activeDefense ? prev.activeDefense : prev.pendingInvasion,
      activeDefense: null
    }));
    setShowOmyoReveal(false);
    setPhase(isCampaignMode ? 'conquest_map' : 'recruit');
  };

  const handleEndTurn = (options = {}) => {
    const baseNodes = options?.overrideNodes || conquest.nodes || [];
    const baseAiBases = options?.overrideAiBases || conquest.aiBases || {};
    const baseRogueLevels = options?.overrideRogueLevels || conquest.rogueLevels || {};
    const baseOwnedTenure = options?.overrideOwnedTenure || conquest.ownedTenure || {};
    const baseCaptainLevel = options?.overrideCaptainLevel ?? (conquest.captainLevel || 1);
    const baseCaptainFatigue = options?.overrideCaptainFatigue ?? (conquest.captainFatigue || 0);
    const baseStability = options?.overrideStability ?? (conquest.stability ?? 100);
    const effectiveConquest = {
      ...conquest,
      nodes: baseNodes,
      aiBases: baseAiBases,
      rogueLevels: baseRogueLevels,
      ownedTenure: baseOwnedTenure,
      captainLevel: baseCaptainLevel,
      captainFatigue: baseCaptainFatigue,
      stability: baseStability
    };
    const nextTurnNum = (conquest.gameTime || 0) + 2;
    const shrineCount = (castle.buildings || []).filter(b => b.type === 'Shrine').length;
    const activeGeneralNodeId = options?.generalMoveTo || conquest.generalNodeId || baseNodes.find(n => n.status === 'owned')?.id || null;

    // 1. Advance Compounding Omyo Factor Market & Squad Portfolio!
    const prevRegimeId = omyoState?.currentRegime?.id;
    const nextOmyo = advanceOmyoTurn(omyoState, placedUnits, shrineCount, conquest.edict || 'balanced', nextTurnNum);
    setOmyoState(nextOmyo);
    const seasonChanged = nextOmyo.currentRegime?.id !== prevRegimeId ? nextOmyo.currentRegime : null;

    // 2. Calculate Turn Income (Provinces + Domestic Dev + Cozy Farms + Shrines + Edict + Compounded Omyo!)
    const income = calculateTurnIncome(effectiveConquest, castle, nextOmyo);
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

    const ownedSetForVisitor = new Set([...placedUnits.map(u => u.mbti), ...(castle.recruitedHeroes || [])]);
    const lesserKnownVisitors = PLAYABLE_HERO_KEYS.filter(k => k.includes('_2') && k !== castle.visitorKey && !ownedSetForVisitor.has(k));
    const fallbackVisitors = PLAYABLE_HERO_KEYS.filter(k => k !== castle.visitorKey && !ownedSetForVisitor.has(k));
    const nextVisitor = lesserKnownVisitors.length > 0
      ? lesserKnownVisitors[Math.floor(Math.random() * lesserKnownVisitors.length)]
      : fallbackVisitors[Math.floor(Math.random() * fallbackVisitors.length)] || null;

    setCastle(prev => ({
      ...prev,
      buildings: (prev.buildings || []).map(b =>
        (b.type === 'RicePaddy' || b.type === 'TeaGarden') ? { ...b, readyToHarvest: true } : b
      ),
      talkedToday: [],
      visitorKey: nextVisitor,
      visitorGreeted: false
    }));

    // 4. AI Factions: Expansion, AI-vs-AI Rival Wars, and Player Invasions!
    let currentNodes = [...baseNodes];
    const configuredRivals = (conquest.activeRivals && conquest.activeRivals.length > 0)
      ? conquest.activeRivals
      : ['ai_takeda', 'ai_uesugi', 'ai_hojo'];
    const nextDiplomacy = {};
    configuredRivals.forEach(rid => {
      nextDiplomacy[rid] = { ...(conquest.diplomacy?.[rid] || { goodwill: rid === 'ai_uesugi' ? 15 : 10, truceTurns: 0 }) };
    });
    // Shuffle faction turn order each turn so clans clash dynamically!
    const aiFactions = shuffleArray([...configuredRivals]);

    const getDist = (n1, n2) => {
      const dx = n1.x - n2.x;
      const dy = n1.y - n2.y;
      return Math.sqrt(dx * dx + dy * dy);
    };

    const isJa = language === 'ja';
    const clanNamesJa = { ai_takeda: '武田家', ai_uesugi: '上杉家', ai_hojo: '北条家', ai_oda: '織田家', ai_tokugawa: '徳川家', rogue: '山賊団' };
    const clanNamesEn = { ai_takeda: 'Takeda', ai_uesugi: 'Uesugi', ai_hojo: 'Hojo', ai_oda: 'Oda', ai_tokugawa: 'Tokugawa', rogue: 'Sanzoku Bandits' };
    const getClanName = (id) => (isJa ? (clanNamesJa[id] || id) : (clanNamesEn[id] || id));
    const clanLeaderMeta = {
      ai_takeda: { spriteKey: 'ESTP', role: 'Guardian', jaLeader: '武田信玄', enLeader: 'Takeda Shingen' },
      ai_uesugi: { spriteKey: 'INFJ', role: 'Duelist', jaLeader: '上杉謙信', enLeader: 'Uesugi Kenshin' },
      ai_hojo: { spriteKey: 'ESTJ_2', role: 'Guardian', jaLeader: '北条氏康', enLeader: 'Hojo Ujiyasu' },
      ai_oda: { spriteKey: 'ENTJ', role: 'Warlord', jaLeader: '織田信長', enLeader: 'Oda Nobunaga' },
      ai_tokugawa: { spriteKey: 'INTJ', role: 'Guardian', jaLeader: '徳川家康', enLeader: 'Tokugawa Ieyasu' },
      rogue: { spriteKey: 'SANZOKU_1', role: 'Warlord', jaLeader: '山賊頭・鬼熊', enLeader: 'Bandit Chief Onikuma' }
    };
    const pickClanQuote = (clanId, actionType) => {
      const quotes = {
        ai_takeda: {
          invasion: isJa ? '「風林火山の旗のもと、今こそ敵城を呑み込む時じゃ！」' : '"Swift as the wind, fierce as fire — crush their castle walls!"',
          seized: isJa ? '「甲斐の騎馬隊に阻める城などないわ！次も一気に攻めるぞ！」' : '"No fortress can stop the Takeda cavalry! Onward!"',
          repelled: isJa ? '「むう…堅い守りよ。だが武田の牙は折れぬぞ！」' : '"Hmph, sturdy walls... Next season, they will fall!"',
          claimed: isJa ? '「この国は武田が預かる。民も領地もわしが守ろうぞ！」' : '"This land belongs to Takeda now — our banner flies high!"'
        },
        ai_uesugi: {
          invasion: isJa ? '「毘沙門天の加護は我らにあり！いざ正々堂々と勝負じゃ！」' : '"With Bishamonten’s blessing, we march upon your gates!"',
          seized: isJa ? '「義の刃に曇りなし。この城、上杉がしかと受け取った！」' : '"The blade of honor prevails — this province is ours!"',
          repelled: isJa ? '「見事な防戦だ…だが軍神の進軍は止まらぬ！」' : '"A valiant defense... Yet the War God shall return!"',
          claimed: isJa ? '「乱れた地に秩序をもたらすのも、上杉の務めよ。」' : '"Uesugi brings order and discipline to these lands."'
        },
        ai_hojo: {
          invasion: isJa ? '「隙あり！小田原の精鋭をもって一気に城を奪うぞ！」' : '"An opening! Odawara’s finest, seize their stronghold!"',
          seized: isJa ? '「ふふ、堅実な策が実を結んだな。これで北条の領土が広がった！」' : '"Steady planning wins the day — Hojo grows stronger!"',
          repelled: isJa ? '「無理は禁物だ。一度退き、城壁を固め直すとしよう。」' : '"No reckless waste — fall back and fortify!"',
          claimed: isJa ? '「良き税と堅固な城壁で、この国も北条の盤石な領地としよう。」' : '"Fair taxes and sturdy walls — another province joins Hojo."'
        },
        ai_oda: {
          invasion: isJa ? '「天下布武！尾張の鉄砲隊でその城を一気に焼き払え！」' : '"Tenka Fubu! Bring the Oda matchlocks to their gates!"',
          seized: isJa ? '「是非に及ばず！この城は織田が治める！」' : '"Inevitably ours — the Oda banner rises over this fortress!"',
          repelled: isJa ? '「ほう、やるではないか。次はさらに激しく攻め立ててくれよう！」' : '"Impressive resistance... We shall return with twice the fire!"',
          claimed: isJa ? '「古い秩序を壊し、新たな天下を築く礎とする！」' : '"Old borders fall — Oda forges a new realm here!"'
        },
        ai_tokugawa: {
          invasion: isJa ? '「機は熟した。三河武士の底力、とくと見るがよい！」' : '"The moment has arrived — feel the resolve of Mikawa!"',
          seized: isJa ? '「忍耐の末の勝利よ。盤石の布陣を敷くぞ。」' : '"Patience rewarded — this stronghold joins Tokugawa."',
          repelled: isJa ? '「焦るな。時を待てば、いずれ鳴く時が来る。」' : '"Do not rush — wait for the cuckoo to sing."' ,
          claimed: isJa ? '「泰平の世へ向け、また一歩近づいたな。」' : '"One step closer to Great Peace across the realm."'
        },
        rogue: {
          rogue: isJa ? '「殿様も城代も頼りねぇな！この城は俺たち山賊がもらったぜ！」' : '"No General in sight and a weak Captain? This castle belongs to the Sanzoku now!"'
        }
      };
      return quotes[clanId]?.[actionType] || '';
    };

    let aiNotifications = [];
    let turnEvents = [];
    let nextRogueLevels = { ...baseRogueLevels };
    let nextOwnedTenure = { ...baseOwnedTenure };

    if (options?.generalMoveTo) {
      const destName = getProvinceName(options.generalMoveTo, language);
      const moveLine = isJa
        ? `🐎 大将が本陣を「${destName}」へ移した！`
        : `🐎 Main General relocated headquarters to ${destName}!`;
      aiNotifications.push(moveLine);
      turnEvents.push({
        id: `move_${Date.now()}`,
        actorClan: 'owned',
        spriteKey: userMBTI || 'ENTJ',
        role: CHARACTERS[userMBTI]?.role || 'Warlord',
        speaker: isJa ? '自軍・本陣移動' : 'Your Main General',
        type: 'move',
        headline: moveLine,
        quote: isJa ? `「本陣を${destName}へ据える！ここより全軍を指揮するぞ！」` : `"Setting up headquarters at ${destName}! Ready to command from the front!"`,
        nodeId: options.generalMoveTo
      });
    }

    if (seasonChanged && conquest.hasOmyoji) {
      const sLine = isJa
        ? `🌟 時勢が変化：${seasonChanged.icon} ${getRegimeDisplayName(seasonChanged, 'ja')} — ${getKidRegimeDesc(seasonChanged.id, 'ja')}`
        : `🌟 New Season: ${seasonChanged.icon} ${seasonChanged.name}! ${getKidRegimeDesc(seasonChanged.id, 'en')}`;
      aiNotifications.push(sLine);
      turnEvents.push({
        id: `season_${Date.now()}`,
        actorClan: 'system',
        type: 'season',
        icon: seasonChanged.icon,
        speaker: isJa ? '🔮 陰陽師の託宣' : '🔮 Omyo-ji Forecast',
        headline: sLine,
        quote: isJa ? '「天の気が移ろいましたぞ。新たな陰陽にあわせて進軍なされよ。」' : '"The winds of Omyo have shifted! Plan your next march accordingly."'
      });
    }
    const willUnlockOmyoji = !conquest.hasOmyoji && !conquest.omyojiAnnounced && (((conquest.gameTime || 0) + 1) >= 3 || ownedCount >= 4);
    if (willUnlockOmyoji) {
      const oLine = isJa
        ? '🔮 陰陽師が来訪！小判70🪙＋茶葉1🍵で招聘すれば、出陣前に戦場の陰陽を見抜けるようになる！'
        : '🔮 Mid-Phase Arrival: A Master Omyo-ji is available! Recruit (70🪙 + 1🍵) to foresee Battlefield Omyo before marching!';
      aiNotifications.push(oLine);
      turnEvents.push({
        id: `omyoji_${Date.now()}`,
        actorClan: 'system',
        type: 'omyoji',
        icon: '🔮',
        speaker: isJa ? '🔮 陰陽師・来訪' : '🔮 Master Omyo-ji Arrives',
        headline: oLine,
        quote: isJa ? '「お呼びでしょうか、殿。私を招聘いただければ、戦場の陰陽も敵大名の動向もすべて見通してみせましょう。」' : '"My lord, hire my arts and no battlefield Omyo or rival surge will ever catch you blind again!"'
      });
    }
    let lastTurnCapturedIds = [];
    let raidGoldBonus = 0;
    let stabilityDelta = taxRate <= 1.0 ? 3 : (taxRate > 1.2 ? -3 : 0);
    let triggeredInvasion = null;

    // 4a. Unattended Castle Rogue Rebellion Check (Sanzoku Mountain Bandits!)
    // Castles where Main General is NOT present can go rogue if Guard Captain is untrained / low level!
    const currentOwnedIds = currentNodes.filter(n => n.status === 'owned').map(n => n.id);
    if (currentOwnedIds.length > 1 && (conquest.gameTime || 0) >= 1) {
      const capLv = baseCaptainLevel;
      const fatigue = baseCaptainFatigue;
      const unattended = shuffleArray(currentOwnedIds.filter(id => id !== activeGeneralNodeId));
      for (const nodeId of unattended) {
        const fortLv = conquest.provinceDev?.[nodeId]?.forts || 0;
        let rogueChance = 0;
        if (capLv >= 4 || fortLv >= 2) rogueChance = 0;
        else if (capLv === 3) rogueChance = fortLv >= 1 ? 0 : (0.03 + fatigue * 0.02);
        else if (capLv === 2) rogueChance = fortLv >= 1 ? 0.03 : (0.09 + fatigue * 0.03);
        else rogueChance = fortLv >= 1 ? 0.06 : (0.18 + fatigue * 0.04);

        if (rogueChance > 0 && Math.random() < rogueChance) {
          const randomBanditLv = Math.floor(Math.random() * 6) + 1; // Random Sanzoku Lv.1 - Lv.6!
          currentNodes = currentNodes.filter(n => n.id !== nodeId);
          currentNodes.push({ id: nodeId, status: 'rogue' });
          nextRogueLevels[nodeId] = randomBanditLv;
          delete nextOwnedTenure[nodeId];
          lastTurnCapturedIds.push(nodeId);
          const pName = getProvinceName(nodeId, language);
          const rLine = isJa
            ? `🏴‍☠️ 大将不在＆城代力不足により「${pName}」が山賊（Lv.${randomBanditLv}）に占拠された！`
            : `🏴‍☠️ Unattended castle! ${pName} went ROGUE — occupied by Sanzoku Bandits (Lv.${randomBanditLv})!`;
          aiNotifications.push(rLine);
          turnEvents.push({
            id: `rogue_${nodeId}_${Date.now()}`,
            actorClan: 'rogue',
            spriteKey: clanLeaderMeta.rogue.spriteKey,
            role: clanLeaderMeta.rogue.role,
            speaker: isJa ? `${clanLeaderMeta.rogue.jaLeader}（山賊 Lv.${randomBanditLv}）` : `${clanLeaderMeta.rogue.enLeader} (Sanzoku Lv.${randomBanditLv})`,
            type: 'rogue',
            headline: rLine,
            quote: pickClanQuote('rogue', 'rogue'),
            nodeId
          });
          break; // Max 1 rogue uprising per turn so it's dramatic and fair
        }
      }
    }

    // Allow AI clans to expand through T1-T5 immediately, unlocking T6-T7 after a few turns
    const maxAiTier = Math.min(7, 5 + Math.floor((conquest.gameTime || 0) / 2));
    const nextAiBases = { ...baseAiBases };

    aiFactions.forEach(ai => {
      const clanName = getClanName(ai);
      const leaderMeta = clanLeaderMeta[ai];
      const speakerName = isJa ? `${leaderMeta.jaLeader}（${clanName}）` : `${leaderMeta.enLeader} (${clanName})`;
      const dip = nextDiplomacy[ai];
      const hasTruce = (dip.truceTurns || 0) > 0;
      if (hasTruce) dip.truceTurns = Math.max(0, dip.truceTurns - 1);

      const aiOwned = currentNodes.filter(n => n.status === ai);
      if (aiOwned.length === 0) {
        nextAiBases[ai] = null;
        return;
      }

      // Ensure AI clan has a valid current Base (HQ) among its owned provinces
      const aiOwnedSet = new Set(aiOwned.map(n => n.id));
      let aiBaseId = nextAiBases[ai];
      if (!aiBaseId || !aiOwnedSet.has(aiBaseId)) {
        aiBaseId = aiOwned[0].id;
        nextAiBases[ai] = aiBaseId;
      }

      // Evaluate how strongly this turn's live Omyo state favors this AI clan's roster! (AI ALWAYS has Omyo Vision!)
      const clanRoster = CLAN_ROSTERS[ai] || [];
      const clanTurnOmyo = evaluateSquadFieldFit(clanRoster, nextOmyo.currentReturns, null, language);

      const neutralTargets = [];
      const rivalAiTargets = [];
      const playerTargets = [];

      // SAME 1-NODE RULE AS PLAYER: Enemy clans can ONLY invade nodes 1 hop from their current Base (aiBaseId)!
      getActiveMapNodes(conquest).forEach(mapNode => {
        const currentStatus = currentNodes.find(n => n.id === mapNode.id)?.status || 'hostile';
        if (currentStatus === ai) return;

        if (!areNodesAdjacent(aiBaseId, mapNode.id)) return;

        const nodeTier = getNodeTier(mapNode, conquest.nodeTiers);
        if ((currentStatus === 'hostile' || currentStatus === 'rogue') && nodeTier <= maxAiTier) {
          neutralTargets.push(mapNode);
        } else if (currentStatus.startsWith('ai_') && currentStatus !== ai) {
          rivalAiTargets.push({ node: mapNode, defenderClan: currentStatus });
        } else if (currentStatus === 'owned' && !hasTruce && (dip.goodwill || 0) < 60) {
          playerTargets.push(mapNode);
        }
      });

      // If no non-owned target is within 1 node of this AI clan's Base, march Base 1 node toward the nearest frontier!
      if (neutralTargets.length === 0 && rivalAiTargets.length === 0 && playerTargets.length === 0) {
        const nextStep = getShortestPathNextStep(
          aiBaseId,
          (nid) => {
            const st = currentNodes.find(n => n.id === nid)?.status || 'hostile';
            if (st === ai) return false;
            if (st === 'owned' && (hasTruce || (dip.goodwill || 0) >= 60)) return false;
            return true;
          },
          (nid) => aiOwnedSet.has(nid)
        );
        if (nextStep && aiOwnedSet.has(nextStep)) {
          nextAiBases[ai] = nextStep;
        }
        return;
      }

      // A) Attack bordering Player territory! AI invades MUCH more aggressively when Omyo favors them!
      const canInvadePlayer = playerTargets.length > 0 && !triggeredInvasion && (conquest.gameTime || 0) >= 1;
      if (canInvadePlayer) {
        const scoredPlayerTargets = playerTargets.map(node => {
          const fit = evaluateSquadFieldFit(clanRoster, nextOmyo.currentReturns, node.region, language);
          const fortLv = conquest.provinceDev?.[node.id]?.forts || 0;
          const generalPenalty = node.id === activeGeneralNodeId ? 8 : 0; // AI slightly prefers undefended castles without your General!
          return { node, fit, fortLv, priority: fit.powerDeltaPct - (fortLv * 7) - generalPenalty };
        }).sort((a, b) => b.priority - a.priority);

        const bestTarget = scoredPlayerTargets[0];
        const bestRating = bestTarget.fit.rating;
        const noNeutral = neutralTargets.length === 0;
        let playerAttackChance = bestRating === 'STRONG'
          ? (noNeutral ? 0.88 : 0.74)
          : bestRating === 'GOOD'
            ? (noNeutral ? 0.70 : 0.54)
            : bestRating === 'NEUTRAL'
              ? (noNeutral ? 0.46 : 0.26)
              : (noNeutral ? 0.20 : 0.10);
        if (conquest.coalitionActive) playerAttackChance = Math.min(0.94, playerAttackChance + 0.14);

        if (Math.random() < playerAttackChance) {
          const chosen = Math.random() < 0.75 ? bestTarget : scoredPlayerTargets[Math.floor(Math.random() * scoredPlayerTargets.length)];
          const targetNode = chosen.node;
          const activeList = getActiveMapNodes(conquest);
          const pShare = activeList.length > 0 ? (ownedCount / activeList.length) : 0;
          const dominanceBoost = pShare >= 0.80 ? 4 : pShare >= 0.65 ? 3 : pShare >= 0.50 ? 2 : 0;
          const superHardBoost = conquest.difficulty === 'super_hard' ? 3 : 0;
          const enemyLevel = Math.min(15, Math.max(2, Math.floor((conquest.gameTime || 0) / 3) + 2 + (conquest.coalitionActive ? 1 : 0) + dominanceBoost + superHardBoost));
          const fortLevel = chosen.fortLv;
          const isSurge = chosen.fit.rating === 'STRONG' || chosen.fit.rating === 'GOOD' || pShare >= 0.65;

          triggeredInvasion = {
            attackerClan: ai,
            targetNodeId: targetNode.id,
            enemyLevel,
            fortLevel,
            turn: (conquest.gameTime || 0) + 1,
            omyoSurge: isSurge,
            attackerOmyoRating: chosen.fit.rating,
            attackerOmyoDelta: chosen.fit.powerDeltaPct
          };
          const pName = getProvinceName(targetNode, language);
          const invLine = isSurge && conquest.hasOmyoji
            ? (isJa
              ? `🔥🚨 陰陽追い風！${clanName}が勢いに乗って「${pName}」へ総攻撃！（+${Math.max(1, chosen.fit.powerDeltaPct)}%戦力）`
              : `🔥🚨 Omyo Surge! Empowered ${clanName} invades ${pName} (+${Math.max(1, chosen.fit.powerDeltaPct)}% Power)!`)
            : isSurge
              ? (isJa
                ? `🚨 奇襲！${clanName}が勢いに乗って「${pName}」へ総攻撃！`
                : `🚨 Fierce Assault! ${clanName} surges toward ${pName} with unseen Omyo favor!`)
              : (isJa
                ? `🚨 ${clanName}が「${pName}」へ侵攻！防衛戦だ！`
                : `🚨 ${clanName} is invading ${pName}! Defend your castle!`);
          aiNotifications.push(invLine);
          turnEvents.push({
            id: `inv_${ai}_${targetNode.id}_${Date.now()}`,
            actorClan: ai,
            spriteKey: leaderMeta.spriteKey,
            role: leaderMeta.role,
            speaker: speakerName,
            type: 'invasion',
            headline: invLine,
            quote: pickClanQuote(ai, 'invasion'),
            nodeId: targetNode.id,
            omyoSurge: isSurge && conquest.hasOmyoji
          });
          return;
        }
      }

      // B) AI-vs-AI Faction Warfare! Clans surge aggressively against rivals when Omyo favors them!
      if (rivalAiTargets.length > 0) {
        const scoredRivals = rivalAiTargets.map(item => {
          const attFit = evaluateSquadFieldFit(clanRoster, nextOmyo.currentReturns, item.node.region, language);
          const defFit = evaluateSquadFieldFit(CLAN_ROSTERS[item.defenderClan] || [], nextOmyo.currentReturns, item.node.region, language);
          return { ...item, attFit, defFit, edge: attFit.powerDeltaPct - defFit.powerDeltaPct };
        }).sort((a, b) => b.edge - a.edge);

        const topRival = scoredRivals[0];
        const noNeutral = neutralTargets.length === 0;
        const aiWarChance = topRival.attFit.rating === 'STRONG'
          ? 0.86
          : topRival.attFit.rating === 'GOOD'
            ? (noNeutral ? 0.78 : 0.66)
            : topRival.attFit.rating === 'NEUTRAL'
              ? (noNeutral ? 0.56 : 0.34)
              : (noNeutral ? 0.24 : 0.14);

        if (Math.random() < aiWarChance) {
          const pick = Math.random() < 0.7 ? topRival : scoredRivals[Math.floor(Math.random() * scoredRivals.length)];
          const defenderClan = pick.defenderClan;
          const defenderName = getClanName(defenderClan);
          const defOwnedCount = currentNodes.filter(n => n.status === defenderClan).length;
          const targetName = getProvinceName(pick.node, language);
          const pickTier = getNodeTier(pick.node, conquest.nodeTiers);

          const attScore = (aiOwned.length * 0.6) + (pick.attFit.powerDeltaPct * 0.085) + (Math.random() * 5.5) + 0.5;
          const defScore = (defOwnedCount * 0.55) + (pick.defFit.powerDeltaPct * 0.085) + (pickTier * 0.15) + (Math.random() * 5.5);
          const surgeTag = (pick.attFit.rating === 'STRONG' && conquest.hasOmyoji) ? (isJa ? '【陰陽追い風🔥】' : ' [Omyo Surge 🔥]') : '';

          if (attScore >= defScore) {
            currentNodes = currentNodes.filter(n => n.id !== pick.node.id);
            currentNodes.push({ id: pick.node.id, status: ai });
            nextAiBases[ai] = pick.node.id;
            if (nextAiBases[defenderClan] === pick.node.id) {
              const defRem = currentNodes.find(n => n.status === defenderClan);
              nextAiBases[defenderClan] = defRem ? defRem.id : null;
            }
            lastTurnCapturedIds.push(pick.node.id);
            const seizeLine = isJa
              ? `⚔️ ${clanName}が${defenderName}から「${targetName}」を奪取！${surgeTag}`
              : `⚔️ ${clanName} seized ${targetName} from ${defenderName}!${surgeTag}`;
            aiNotifications.push(seizeLine);
            turnEvents.push({
              id: `seize_${ai}_${pick.node.id}_${Date.now()}`,
              actorClan: ai,
              spriteKey: leaderMeta.spriteKey,
              role: leaderMeta.role,
              speaker: speakerName,
              type: 'seized',
              headline: seizeLine,
              quote: pickClanQuote(ai, 'seized'),
              nodeId: pick.node.id,
              omyoSurge: pick.attFit.rating === 'STRONG' && conquest.hasOmyoji
            });
            if (defOwnedCount - 1 <= 0) {
              const fallLine = isJa ? `🏴 ${defenderName}が滅亡した！` : `🏴 ${defenderName} Clan has fallen!`;
              aiNotifications.push(fallLine);
              turnEvents.push({
                id: `fall_${defenderClan}_${Date.now()}`,
                actorClan: defenderClan,
                spriteKey: clanLeaderMeta[defenderClan]?.spriteKey || 'ESTP',
                role: clanLeaderMeta[defenderClan]?.role || 'Warlord',
                speaker: defenderName,
                type: 'eliminated',
                headline: fallLine,
                quote: isJa ? '「無念…我が一門の旗も、ここまでか…」' : '"Alas... our clan banner falls into history..."'
              });
            }
          } else {
            const repLine = isJa
              ? `🛡️ ${defenderName}が${clanName}の「${targetName}」侵攻を撃退！`
              : `🛡️ ${defenderName} repelled ${clanName}'s attack on ${targetName}!`;
            aiNotifications.push(repLine);
            turnEvents.push({
              id: `rep_${ai}_${pick.node.id}_${Date.now()}`,
              actorClan: defenderClan,
              spriteKey: clanLeaderMeta[defenderClan]?.spriteKey || leaderMeta.spriteKey,
              role: clanLeaderMeta[defenderClan]?.role || leaderMeta.role,
              speaker: isJa ? `${clanLeaderMeta[defenderClan]?.jaLeader}（${defenderName}）` : `${clanLeaderMeta[defenderClan]?.enLeader} (${defenderName})`,
              type: 'repelled',
              headline: repLine,
              quote: pickClanQuote(ai, 'repelled'),
              nodeId: pick.node.id
            });
          }
          return;
        }
      }

      // C) Expand into adjacent Neutral or Rogue territory!
      const neutralExpandChance = clanTurnOmyo.rating === 'STRONG'
        ? 0.90
        : clanTurnOmyo.rating === 'GOOD'
          ? 0.80
          : clanTurnOmyo.rating === 'NEUTRAL'
            ? 0.64
            : 0.38;

      if (neutralTargets.length > 0 && Math.random() < neutralExpandChance) {
        const sortedNeutral = [...neutralTargets].sort((a, b) => {
          const fa = evaluateSquadFieldFit(clanRoster, nextOmyo.currentReturns, a.region, language).powerDeltaPct - getNodeTier(a, conquest.nodeTiers) * 4;
          const fb = evaluateSquadFieldFit(clanRoster, nextOmyo.currentReturns, b.region, language).powerDeltaPct - getNodeTier(b, conquest.nodeTiers) * 4;
          return fb - fa;
        });
        const pool = sortedNeutral.slice(0, Math.min(3, sortedNeutral.length));
        const picked = pool[Math.floor(Math.random() * pool.length)];
        currentNodes = currentNodes.filter(n => n.id !== picked.id);
        currentNodes.push({ id: picked.id, status: ai });
        nextAiBases[ai] = picked.id;
        delete nextRogueLevels[picked.id];
        lastTurnCapturedIds.push(picked.id);
        const targetName = getProvinceName(picked, language);
        const claimLine = isJa ? `🚩 ${clanName}が「${targetName}」を占領！` : `🚩 ${clanName} claimed ${targetName}!`;
        aiNotifications.push(claimLine);
        turnEvents.push({
          id: `claim_${ai}_${picked.id}_${Date.now()}`,
          actorClan: ai,
          spriteKey: leaderMeta.spriteKey,
          role: leaderMeta.role,
          speaker: speakerName,
          type: 'claimed',
          headline: claimLine,
          quote: pickClanQuote(ai, 'claimed'),
          nodeId: picked.id
        });
      }
    });

    // 4b. LATE-GAME AI CATCH-UP & COUNTER-OFFENSIVES (When player controls vast majority of land: 55%+, 70%+, or Secret Extra Map!)
    const activeMapNodes = getActiveMapNodes(conquest);
    const liveOwnedNodes = currentNodes.filter(n => n.status === 'owned');
    const liveOwnedCount = liveOwnedNodes.length;
    const playerDominanceShare = activeMapNodes.length > 0 ? (liveOwnedCount / activeMapNodes.length) : 0;
    const isSuperHard = conquest.difficulty === 'super_hard';
    const isExtraMap = conquest.mapMode === 'trump_extra';

    // Find surviving rival clans (sorted by remaining strength)
    const survivingClans = aiFactions
      .map(ai => ({ ai, count: currentNodes.filter(n => n.status === ai).length }))
      .filter(x => x.count > 0)
      .sort((a, b) => b.count - a.count);

    // Trigger a coordinated Late-Game Coalition Counter-Offensive if player dominates (>=60% land) OR in Extra Map!
    const counterOffensiveChance = isExtraMap
      ? 0.55
      : playerDominanceShare >= 0.80
        ? (isSuperHard ? 0.95 : 0.85)
        : playerDominanceShare >= 0.65
          ? (isSuperHard ? 0.85 : 0.68)
          : (isSuperHard && playerDominanceShare >= 0.45 ? 0.55 : 0);

    if (!triggeredInvasion && survivingClans.length > 0 && liveOwnedCount > 1 && counterOffensiveChance > 0 && Math.random() < counterOffensiveChance) {
      const attackerClan = survivingClans[0].ai;
      const clanName = isExtraMap ? (isJa ? 'トランプ機甲軍団' : 'Trump Droid Legion') : getClanName(attackerClan);
      const leaderMeta = clanLeaderMeta[attackerClan] || clanLeaderMeta.ai_hojo;
      // Pick a frontier player province (preferring border provinces touching any non-owned province!)
      const frontierOwned = liveOwnedNodes.filter(on =>
        activeMapNodes.some(mn => {
          const st = currentNodes.find(x => x.id === mn.id)?.status || 'hostile';
          return st !== 'owned' && areNodesAdjacent(on.id, mn.id);
        })
      );
      const targetPool = frontierOwned.length > 0 ? frontierOwned : liveOwnedNodes;
      // Prefer less fortified castles away from General if available
      const sortedTargets = [...targetPool].sort((a, b) => {
        const fa = (conquest.provinceDev?.[a.id]?.forts || 0) + (a.id === activeGeneralNodeId ? 1.5 : 0);
        const fb = (conquest.provinceDev?.[b.id]?.forts || 0) + (b.id === activeGeneralNodeId ? 1.5 : 0);
        return fa - fb;
      });
      const chosenNode = sortedTargets[0];
      if (chosenNode) {
        const fortLevel = conquest.provinceDev?.[chosenNode.id]?.forts || 0;
        const domBonus = playerDominanceShare >= 0.80 ? 4 : playerDominanceShare >= 0.65 ? 3 : 2;
        const enemyLevel = Math.min(15, Math.max(5, Math.floor((conquest.gameTime || 0) / 2) + 3 + domBonus + (isSuperHard ? 3 : 0)));
        triggeredInvasion = {
          attackerClan,
          targetNodeId: chosenNode.id,
          enemyLevel,
          fortLevel,
          turn: (conquest.gameTime || 0) + 1,
          omyoSurge: true,
          isCoalitionCounter: true,
          attackerOmyoRating: 'STRONG',
          attackerOmyoDelta: 18
        };
        const pName = getProvinceName(chosenNode.id, language);
        const counterLine = isExtraMap
          ? (isJa ? `🛸🚨 黒船軍団の逆襲！トランプ・ドロイド部隊が「${pName}」へ急襲！` : `🛸🚨 Black Ship Counter-Strike! Trump's Droid Legion assaults ${pName}!`)
          : (isJa ? `🔥🚨 連合軍の大反撃！${clanName}が総力を挙げて「${pName}」へ決死の逆襲！（Lv.${enemyLevel}）` : `🔥🚨 Coalition Counter-Offensive! ${clanName} launches an all-out counter-attack on ${pName} (Lv.${enemyLevel})!`);
        aiNotifications.push(counterLine);
        turnEvents.push({
          id: `counter_${attackerClan}_${chosenNode.id}_${Date.now()}`,
          actorClan: attackerClan,
          spriteKey: isExtraMap ? 'TRUMP' : leaderMeta.spriteKey,
          role: leaderMeta.role,
          speaker: isExtraMap ? (isJa ? 'トランプ機甲軍団' : 'Trump Droid Legion') : (isJa ? `${leaderMeta.jaLeader}（大名連合軍）` : `${leaderMeta.enLeader} (Coalition)`),
          type: 'invasion',
          headline: counterLine,
          quote: isExtraMap
            ? (isJa ? '「ドロイド軍団、前進だ！この島は渡さん！」' : '"Droids, move out! Take back that beachhead!"')
            : (isJa ? '「このまま天下を奪われてたまるか！全軍、決死の反撃だ！」' : '"We will not let you sweep Japan unopposed! All forces, COUNTER-ATTACK!"'),
          nodeId: chosenNode.id,
          omyoSurge: true
        });
      }
    }

    // 4c. Late-Game Flanking Re-Capture! When player holds >=70% land (or Super Hard >=55%), undefended unfortified border castles away from Main General can be retaken by rival counter-raids!
    const flankThreshold = isSuperHard ? 0.55 : 0.70;
    if (!isExtraMap && survivingClans.length > 0 && playerDominanceShare >= flankThreshold && liveOwnedCount > 3 && Math.random() < (isSuperHard ? 0.52 : 0.36)) {
      const attackerClan = survivingClans[Math.floor(Math.random() * survivingClans.length)].ai;
      const clanName = getClanName(attackerClan);
      const leaderMeta = clanLeaderMeta[attackerClan] || clanLeaderMeta.ai_takeda;
      const vulnerable = liveOwnedNodes.filter(on => {
        if (on.id === activeGeneralNodeId) return false;
        if (triggeredInvasion && triggeredInvasion.targetNodeId === on.id) return false;
        const fortLv = conquest.provinceDev?.[on.id]?.forts || 0;
        if (fortLv >= 2) return false; // Lv.2+ Fortresses hold firm against flanking raids!
        return activeMapNodes.some(mn => {
          const st = currentNodes.find(x => x.id === mn.id)?.status || 'hostile';
          return st !== 'owned' && areNodesAdjacent(on.id, mn.id);
        });
      });
      if (vulnerable.length > 0) {
        const flankTarget = vulnerable[Math.floor(Math.random() * vulnerable.length)];
        const flankEnemyLv = Math.min(14, 5 + (isSuperHard ? 3 : 1) + (playerDominanceShare >= 0.80 ? 2 : 0));
        const defRes = resolveInvasion({ ...conquest, captainLevel: Math.max(1, baseCaptainLevel - baseCaptainFatigue) }, flankEnemyLv);
        const pName = getProvinceName(flankTarget.id, language);
        if (!defRes.isWin) {
          currentNodes = currentNodes.filter(n => n.id !== flankTarget.id);
          currentNodes.push({ id: flankTarget.id, status: attackerClan });
          nextAiBases[attackerClan] = flankTarget.id;
          delete nextOwnedTenure[flankTarget.id];
          lastTurnCapturedIds.push(flankTarget.id);
          const retakeLine = isJa
            ? `💥 奇襲奪還！手薄な国境「${pName}」が${clanName}の別働隊に奪い返された！（城砦Lv.2以上で防げます）`
            : `💥 Flanking Counter-Attack! ${clanName} recaptured unfortified ${pName} while your General was away! (Build Fort Lv.2+ to hold borders)`;
          aiNotifications.push(retakeLine);
          turnEvents.push({
            id: `flank_${attackerClan}_${flankTarget.id}_${Date.now()}`,
            actorClan: attackerClan,
            spriteKey: leaderMeta.spriteKey,
            role: leaderMeta.role,
            speaker: isJa ? `${leaderMeta.jaLeader}（別働隊）` : `${leaderMeta.enLeader} (Flank Force)`,
            type: 'seized',
            headline: retakeLine,
            quote: isJa ? '「大将不在の隙を突いたぞ！この城は取り戻す！」' : '"Their main army is stretched thin — retake the border castle!"',
            nodeId: flankTarget.id
          });
        } else {
          raidGoldBonus += 25;
          const repelLine = isJa
            ? `🛡️ 城代が${clanName}の「${pName}」奇襲別働隊を撃退！（+25🪙）`
            : `🛡️ Guard Captain repelled ${clanName}'s flanking raid on ${pName}! (+25🪙)`;
          aiNotifications.push(repelLine);
        }
      }
    }

    // Increment Tenure (+1 turn held) for every province still owned by the player!
    currentNodes.forEach(n => {
      if (n.status === 'owned') {
        nextOwnedTenure[n.id] = Math.min(10, (nextOwnedTenure[n.id] || 0) + 1);
      }
    });

    const finalOwnedCount = currentNodes.filter(n => n.status === 'owned').length;
    const coalitionThreshold = isSuperHard ? 10 : 13;
    const coalitionTriggered = !isExtraMap && finalOwnedCount >= coalitionThreshold && !conquest.coalitionActive;
    if (coalitionTriggered) {
      const cLine = isJa
        ? '⚠️ 大名包囲網が結成された！諸大名が手を組み大反撃を開始する！'
        : '⚠️ GRAND COALITION FORMED: Rival clans united and will launch fierce counter-offensives!';
      aiNotifications.push(cLine);
      turnEvents.push({
        id: `coalition_${Date.now()}`,
        actorClan: 'system',
        type: 'coalition',
        icon: '⚠️',
        speaker: isJa ? '天下の大名連合' : 'Grand Coalition',
        headline: cLine,
        quote: isJa ? '「これ以上の勢力拡大は許さぬ！全大名、団結して迎え撃つぞ！」' : '"We will not yield Japan! All rival clans unite against your banner!"'
      });
    }

    const resDelta = options?.resourceDelta || {};
    setResources(prev => ({
      ...prev,
      koku: Math.max(0, (prev.koku || 0) + (resDelta.koku || 0) + kokuIncome),
      gold: Math.max(0, (prev.gold || 0) + (resDelta.gold || 0) + goldIncome + raidGoldBonus),
      teaLeaves: Math.max(0, (prev.teaLeaves || 0) + (resDelta.teaLeaves || 0) + teaIncome),
      socialCapital: Math.max(0, (prev.socialCapital || 0) + (resDelta.socialCapital || 0) + prestigeIncome)
    }));

    const wonExtraMap = isExtraMap && (currentNodes.find(n => n.id === 'trump_citadel')?.status === 'owned' || finalOwnedCount >= activeMapNodes.length);
    if (wonExtraMap || (!isExtraMap && finalOwnedCount >= activeMapNodes.length)) {
      setConquest(prev => ({
        ...prev,
        nodes: currentNodes,
        generalNodeId: activeGeneralNodeId,
        aiBases: nextAiBases,
        ownedTenure: nextOwnedTenure,
        rogueLevels: nextRogueLevels
      }));
      setPhase('shogun_victory');
      return { kokuIncome, goldIncome: goldIncome + raidGoldBonus, prestigeIncome, ownedCount: finalOwnedCount, taxRate, omyoReturn: nextOmyo.lastTurnPortfolioReturn, aiNotifications, turnEvents };
    }

    const nextCouncilTurns = typeof options?.councilTurnsLeft === 'number'
      ? options.councilTurnsLeft
      : (conquest.councilTurnsLeft || 0);
    const nextCouncilCooldown = typeof options?.councilCooldown === 'number'
      ? options.councilCooldown
      : Math.max(0, (conquest.councilCooldown || 0) - 1);

    setConquest(prev => ({
      ...prev,
      nodes: currentNodes,
      generalNodeId: activeGeneralNodeId,
      aiBases: nextAiBases,
      ownedTenure: nextOwnedTenure,
      rogueLevels: nextRogueLevels,
      captainLevel: baseCaptainLevel,
      captainFatigue: baseCaptainFatigue,
      diplomacy: nextDiplomacy,
      lastTurnCapturedIds,
      lastTurnLog: aiNotifications,
      pendingInvasion: triggeredInvasion,
      councilTurnsLeft: nextCouncilTurns,
      councilCooldown: nextCouncilCooldown,
      gameTime: (prev.gameTime || 0) + 1,
      stability: Math.max(0, Math.min(100, baseStability + stabilityDelta)),
      coalitionActive: (!isExtraMap && finalOwnedCount >= coalitionThreshold) || prev.coalitionActive,
      omyojiAnnounced: prev.omyojiAnnounced || willUnlockOmyoji
    }));

    // If an enemy invaded while player ended turn in Castle Town, jump straight to World Map so they see the Defense Alert!
    if (triggeredInvasion && phase === 'economy') {
      setPhase('conquest_map');
    }

    return {
      kokuIncome,
      goldIncome: goldIncome + raidGoldBonus,
      prestigeIncome,
      tenureKokuBonus: income.tenureKokuBonus || 0,
      tenureGoldBonus: income.tenureGoldBonus || 0,
      ownedCount,
      taxRate,
      omyoReturn: nextOmyo.lastTurnPortfolioReturn,
      omyoSnapshot: nextOmyo,
      aiNotifications,
      turnEvents,
      triggeredInvasion
    };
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
    const activeNodesList = getActiveMapNodes(conquest);
    const ownedCount = (conquest?.nodes || []).filter(n => n.status === 'owned').length;
    const wonExtraBoss = conquest?.mapMode === 'trump_extra' && (conquest?.nodes || []).some(n => n.id === 'trump_citadel' && n.status === 'owned');
    if (ownedCount >= activeNodesList.length || wonExtraBoss) {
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

  // Keep document title in sync with selected language
  useEffect(() => {
    document.title = language === 'ja' ? '将軍レジェンド V3' : 'Shogun Legends';
  }, [language]);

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

    }, 140);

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
    <div className="w-full h-[100dvh] bg-slate-950 text-white overflow-hidden flex flex-col font-sans select-none">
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
        startExtraTrumpMap={() => startExtraTrumpMap(false)}
        conquestCleared={conquestCleared}
        beginnerMode={beginnerMode}
        setBeginnerMode={setBeginnerMode}
        onStartBeginnerCampaign={startBeginnerCampaign}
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
        conquest={conquest}
        hasOmyoji={Boolean(!isCampaignMode || conquest.hasOmyoji)}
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
          setLanguage={setLanguage}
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
          setLanguage={setLanguage}
          userMBTI={userMBTI}
          placedUnits={placedUnits}
          heroStats={heroStats}
          setHeroStats={setHeroStats}
          castle={castle}
          relations={relations}
          omyoState={omyoState}
          isSelectingStart={conquest.nodes.length === 0}
          startInvasionBattle={startInvasionBattle}
          startDefenseBattle={startDefenseBattle}
          onEndTurn={handleEndTurn}
          handleSaveProfile={handleSaveProfile}
          startRecruit={startRecruit}
          onRecruitRegionalHero={handleRecruitRegionalHero}
          onRecruitOmyoji={handleRecruitOmyoji}
          onUnlockOmyoCouncil={handleUnlockOmyoCouncil}
        />
      )}

      {(phase === 'economy' || phase === 'tea_house') && (
        <EconomyPhase
          language={language}
          setLanguage={setLanguage}
          userMBTI={userMBTI}
          castle={castle}
          setCastle={setCastle}
          relations={relations}
          setRelations={setRelations}
          placedUnits={placedUnits}
          availablePool={availablePool}
          heroStats={heroStats}
          setHeroStats={setHeroStats}
          omyoState={omyoState}
          setPhase={setPhase}
          resources={resources}
          setResources={setResources}
          conquest={conquest}
          setConquest={setConquest}
          onEndTurn={handleEndTurn}
          startRecruit={startRecruit}
          onRecruitVisitor={recruitHeroIntoPool}
          onRecruitOmyoji={handleRecruitOmyoji}
          onUnlockOmyoCouncil={handleUnlockOmyoCouncil}
        />
      )}

      {phase === 'shogun_victory' && (
        <div
          className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden bg-cover bg-center relative"
          style={{ backgroundImage: `url('${import.meta.env.BASE_URL}shogun_victory_bg.png')` }}
        >
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm pointer-events-none" />
          <div className="relative z-10 min-h-full w-full max-w-3xl mx-auto px-4 py-6 sm:p-8 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col items-center justify-center text-center animate-in fade-in duration-700">
            <div className="flex items-center justify-center gap-3 mb-3 sm:mb-5">
              <Crown className="w-12 h-12 sm:w-16 sm:h-16 text-yellow-400 drop-shadow-[0_0_24px_rgba(234,179,8,0.95)] animate-pulse shrink-0" />
              {userMBTI && (
                <div className="p-1.5 rounded-2xl bg-amber-950/75 border-2 border-yellow-400/70 shadow-xl">
                  <SamuraiSprite role={CHARACTERS[userMBTI]?.role || 'Warlord'} heroKey={userMBTI} isPlayer={true} size={56} />
                </div>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-white to-amber-400 mb-3 sm:mb-4 leading-tight drop-shadow-[0_4px_6px_rgba(0,0,0,0.85)] px-1">
              {conquest.mapMode === 'trump_extra'
                ? (language === 'ja' ? '🛸 隠し黒船要塞・完全制圧！' : '🛸 SECRET BOSS CONQUERED!')
                : conquest.difficulty === 'super_hard'
                  ? (language === 'ja' ? '🔥 修羅の天下統一！覇王将軍' : '🔥 SHOGUN OF SHURA!')
                  : (language === 'ja' ? '天下統一！征夷大将軍' : 'SHOGUN OF JAPAN')}
            </h1>

            <p className="text-sm sm:text-lg md:text-xl text-slate-100 font-medium max-w-2xl leading-relaxed mb-5 sm:mb-8 drop-shadow-lg bg-slate-950/65 p-3.5 sm:p-5 rounded-2xl border border-amber-400/25">
              {conquest.mapMode === 'trump_extra'
                ? (language === 'ja'
                  ? '海を越えて現れた異国黒船・トランプ＆ドロイド軍団をついに撃破！日ノ本の伝説は海のかなたまで轟くこととなった！'
                  : 'You stormed the Black Ship Fortress and defeated Donald Trump and his Guard Droids! Your samurai legend now echoes across every ocean!')
                : conquest.difficulty === 'super_hard'
                  ? (language === 'ja'
                    ? `極限の「修羅モード」で全${MAP_NODES.length}領国を制覇！容赦なき連合軍の大反撃をはね返した、真の天下無双の覇王なり！`
                    : `You conquered all ${MAP_NODES.length} provinces in brutal Super Hard (Shura) Mode, shattering relentless Coalition counter-attacks as the supreme Shogun!`)
                  : (language === 'ja'
                    ? `見事な采配と固い絆により、全${MAP_NODES.length}領国をひとつの旗のもとに統一した。新たに「🔥 修羅モード」と「🛸 隠し外伝マップ（トランプ＆ドロイド要塞）」が解放された！`
                    : `Through brilliant strategy, unbreakable Wa, and relentless conquest, you united all ${MAP_NODES.length} provinces of Japan! Unlocked: 🔥 Super Hard Mode & 🛸 Secret Extra Map (Trump & Droids)!`)}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5 mb-6 sm:mb-8 w-full">
              <div className="bg-slate-900/85 backdrop-blur-md border border-yellow-500/35 p-3.5 sm:p-5 rounded-2xl flex sm:flex-col items-center justify-between sm:justify-center gap-2 shadow-[0_0_20px_rgba(0,0,0,0.7)]">
                <div className="text-slate-300 text-xs sm:text-sm uppercase tracking-wider font-bold">
                  {language === 'ja' ? '統一ターン数' : 'Campaign Time'}
                </div>
                <div className="text-xl sm:text-2xl md:text-3xl font-black text-white drop-shadow-md">
                  {language === 'ja' ? `${(conquest.gameTime || 0) + 1} ターン` : `${(conquest.gameTime || 0) + 1} Turns`}
                </div>
              </div>
              <div className="bg-slate-900/85 backdrop-blur-md border border-yellow-500/35 p-3.5 sm:p-5 rounded-2xl flex sm:flex-col items-center justify-between sm:justify-center gap-2 shadow-[0_0_20px_rgba(0,0,0,0.7)]">
                <div className="text-slate-300 text-xs sm:text-sm uppercase tracking-wider font-bold">
                  {language === 'ja' ? '保有小判' : 'Wealth Amassed'}
                </div>
                <div className="text-xl sm:text-2xl md:text-3xl font-black text-yellow-400 drop-shadow-md">
                  {language === 'ja' ? `${resources.gold} 両` : `${resources.gold} Gold`}
                </div>
              </div>
              <div className="bg-slate-900/85 backdrop-blur-md border border-yellow-500/35 p-3.5 sm:p-5 rounded-2xl flex sm:flex-col items-center justify-between sm:justify-center gap-2 shadow-[0_0_20px_rgba(0,0,0,0.7)]">
                <div className="text-slate-300 text-xs sm:text-sm uppercase tracking-wider font-bold">
                  {language === 'ja' ? '総大将' : 'Army Leader'}
                </div>
                <div className="text-xl sm:text-2xl md:text-3xl font-black text-sky-400 drop-shadow-md break-words">
                  {userMBTI ? getHeroName(userMBTI, language) : (language === 'ja' ? '将軍' : 'Shogun')}
                </div>
              </div>
            </div>

            {/* POST-CONQUEST UNLOCKS: Super Hard Mode & Secret Trump + Droids Extra Map! */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              <button
                onClick={() => startNewConquest('super_hard')}
                className="px-5 py-3.5 bg-gradient-to-r from-red-700 via-rose-700 to-orange-700 hover:from-red-600 hover:to-orange-600 text-white font-black rounded-2xl shadow-xl transition-all hover:scale-[1.03] border-2 border-amber-400/70 flex flex-col items-center gap-0.5"
              >
                <span className="text-base">🔥 {language === 'ja' ? '修羅モードに挑戦（超高難度）' : 'Play Super Hard Mode (Shura)'}</span>
                <span className="text-[11px] font-medium text-amber-200">
                  {language === 'ja' ? '敵全軍+28%強化・陰陽耐性・容赦なき連合反撃！' : 'Rivals +28% stronger, Omyo Hedge & relentless counter-attacks!'}
                </span>
              </button>

              <button
                onClick={() => startExtraTrumpMap(true)}
                className="px-5 py-3.5 bg-gradient-to-r from-indigo-800 via-purple-800 to-amber-700 hover:from-indigo-700 hover:to-amber-600 text-white font-black rounded-2xl shadow-xl transition-all hover:scale-[1.03] border-2 border-cyan-300/70 flex flex-col items-center gap-0.5"
              >
                <span className="text-base">🛸 {language === 'ja' ? '隠し外伝マップ：トランプ＆ドロイド要塞！' : 'Secret Map: Trump & Droids Fortress!'}</span>
                <span className="text-[11px] font-medium text-cyan-100">
                  {language === 'ja' ? '今の最強部隊で黒船7拠点を攻略し、隠しボスへ挑め！' : 'Take your champion squad across 7 Black Ship forts to face Trump & Droids!'}
                </span>
              </button>
            </div>

            <button
              onClick={() => setPhase('intro')}
              className="px-7 py-2.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 font-bold rounded-full transition-all flex items-center justify-center gap-2 text-sm border border-slate-500"
            >
              <Repeat size={16} />
              {language === 'ja' ? 'タイトルへ戻る' : 'Back to Title Screen'}
            </button>
          </div>
        </div>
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

      <BeginnerSenseiOverlay
        beginnerMode={beginnerMode}
        setBeginnerMode={setBeginnerMode}
        activeTopicId={intelQueue[0] || null}
        queueCount={Math.max(0, intelQueue.length - 1)}
        onDismissTopic={handleDismissIntelTopic}
        onOpenTopic={(id) => enqueueIntelTopic(id, true)}
        seenTopics={seenIntelTopics}
        onResetSeen={handleResetIntelTopics}
        phase={phase}
        language={language}
      />
    </div>
  );
}
