

import { useCallback, useEffect, useRef } from 'react';
import { calculateDamage, getSkillTargetMode, findWaSupportPartner, triggerSound } from '../utils/battleUtils';
import { getEffectiveStats } from '../utils/unitUtils';
import { getHeroName, getSkillName } from '../modules/translations.js';

const getUnitDisplayName = (unit, lang = 'en') => {
  if (!unit) return '';
  if (lang === 'ja' && unit.customJaName) return unit.customJaName;
  if (lang !== 'ja' && unit.customName) return unit.customName;
  return unit.mbti ? getHeroName(unit.mbti, lang) : (unit.name || '');
};

export const useBattleLogic = ({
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
  battleSpeed = 1
}) => {

  const processingRef = useRef(processing);
  const isAutoBattleRef = useRef(isAutoBattle);
  const battleSpeedRef = useRef(battleSpeed);
  const relationsRef = useRef(relations);
  const roundRef = useRef(battleStats?.turns || 0);
  const fxTimerRef = useRef(null);
  useEffect(() => { processingRef.current = processing; }, [processing]);
  useEffect(() => { isAutoBattleRef.current = isAutoBattle; }, [isAutoBattle]);
  useEffect(() => { battleSpeedRef.current = battleSpeed; }, [battleSpeed]);
  useEffect(() => { relationsRef.current = relations; }, [relations]);
  // Reset synchronous round counter whenever a brand-new battle starts
  useEffect(() => {
    if ((battleStats?.turns || 0) === 0) {
      roundRef.current = 0;
    }
  }, [battleStats?.startTime, battleStats?.turns]);

  // Cap DEF buffs so Guardians cannot stack infinite defense and stall battles
  const capDef = (u, add) => Math.min(Math.ceil((u.baseDef || u.def || 10) * 1.45) + 8, (u.def || 0) + add);
  const getHealMult = () => (roundRef.current >= 7 ? 0.30 : roundRef.current >= 5 ? 0.50 : 1.0);

  const delayMs = useCallback((baseMs) => {
    const mult = battleSpeedRef.current >= 2 ? 0.36 : 0.72;
    return Math.max(75, Math.round(baseMs * mult));
  }, []);

  // Emit Gundam-Eternal-style icon clash animation to BattleClashStage
  const emitFx = useCallback((fxData, duration = 720) => {
    if (!setBattleFx) return;
    if (fxTimerRef.current) clearTimeout(fxTimerRef.current);
    setBattleFx({ ...fxData, id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}` });
    fxTimerRef.current = setTimeout(() => {
      setBattleFx(null);
    }, delayMs(duration));
  }, [setBattleFx, delayMs]);

  // Synchronously update both unitsRef and React state to avoid stale reads in multi-hit/AoE/win-check
  const updateUnitsSync = useCallback((updater) => {
    const nextUnits = typeof updater === 'function' ? updater(unitsRef.current) : updater;
    unitsRef.current = nextUnits;
    setUnits(nextUnits);
    return nextUnits;
  }, [unitsRef, setUnits]);

  const updateTurnQueueSync = useCallback((updater) => {
    const nextQueue = typeof updater === 'function' ? updater(turnQueueRef.current) : updater;
    turnQueueRef.current = nextQueue;
    setTurnQueue(nextQueue);
    return nextQueue;
  }, [turnQueueRef, setTurnQueue]);

  // Visual effects trigger + floating damage/heal popup on unit cards
  const triggerAnim = useCallback((id, type) => {
    updateUnitsSync(prev => prev.map(u => u.id === id ? { ...u, anim: type } : u));
    setTimeout(() => {
      updateUnitsSync(prev => prev.map(u => u.id === id ? { ...u, anim: null } : u));
    }, 450);
  }, [updateUnitsSync]);

  const showFloatingText = useCallback((id, text, color = 'text-red-400') => {
    const fid = `${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    updateUnitsSync(prev => prev.map(u => u.id === id ? { ...u, floatingText: { id: fid, text, color } } : u));
    setTimeout(() => {
      updateUnitsSync(prev => prev.map(u => u.id === id && u.floatingText?.id === fid ? { ...u, floatingText: null } : u));
    }, 750);
  }, [updateUnitsSync]);

  // Apply damage logic (returns { damage, killed, actualTargetId })
  const applyDamage = useCallback((targetId, amount, isCrit = false, attackerId = null) => {
    let target = unitsRef.current.find(u => u.id === targetId);
    if (!target || target.isDead || target.currentHp <= 0) {
      return { damage: 0, killed: false, actualTargetId: targetId };
    }

    // Hell Mode: Living Droids intercept single-target attacks aimed at Trump
    if (target.isTrump) {
      const guardDroid = unitsRef.current.find(u => u.guardsTrump && !u.isDead && u.currentHp > 0);
      if (guardDroid) {
        const dName = getUnitDisplayName(guardDroid, language);
        const tName = getUnitDisplayName(target, language);
        setBattleLog(prev => [...prev, language === 'ja' ? `🤖 ${dName}が${tName}への攻撃をかばった！` : `🤖 ${dName} intercepts the attack on ${tName}!`]);
        target = guardDroid;
        targetId = guardDroid.id;
      }
    }

    let actualDamage = Math.max(0, Math.floor(amount));
    let newShield = target.shield || 0;
    let newHp = target.currentHp;
    let shieldAbsorbed = false;
    let shieldBroke = false;

    if (newShield > 0 && actualDamage > 0) {
      if (newShield >= actualDamage) {
        newShield -= actualDamage;
        actualDamage = 0;
        shieldAbsorbed = true;
      } else {
        actualDamage -= newShield;
        newShield = 0;
        shieldBroke = true;
      }
    }

    newHp = Math.max(0, newHp - actualDamage);
    const isDead = newHp <= 0;
    const brokeSentinel = Boolean(target.isSentinel && actualDamage > 0);

    const isJa = language === 'ja';
    const targetDisplayName = getUnitDisplayName(target, language);

    if (shieldAbsorbed) {
      setBattleLog(prev => [...prev, isJa
        ? `🛡️ ${targetDisplayName}の盾がダメージを防ぎきった！`
        : `🛡️ ${targetDisplayName}'s shield absorbed the damage!`]);
    } else if (shieldBroke) {
      setBattleLog(prev => [...prev, isJa
        ? `💥 ${targetDisplayName}の盾が砕け散った！`
        : `💥 ${targetDisplayName}'s shield broke!`]);
    }

    // Update target HP, sentinel break, and attacker totalDmgDealt synchronously
    updateUnitsSync(prev => prev.map(u => {
      if (u.id === targetId) {
        return {
          ...u,
          currentHp: newHp,
          shield: newShield,
          isDead: isDead || u.isDead,
          isSentinel: brokeSentinel ? false : u.isSentinel
        };
      }
      if (attackerId && u.id === attackerId && actualDamage > 0) {
        return {
          ...u,
          totalDmgDealt: (u.totalDmgDealt || 0) + actualDamage
        };
      }
      return u;
    }));

    if (brokeSentinel && !isDead) {
      setBattleLog(prev => [...prev, isJa
        ? `🛡️ ${targetDisplayName}の挑発が解けた！`
        : `🛡️ ${targetDisplayName}'s Sentinel Stance broke!`]);
    }

    if (isDead) {
      updateTurnQueueSync(prev => prev.filter(id => id !== targetId));

      // Leader death demoralize effect (-15% ATK/DEF for teammates)
      if (target.isLeader) {
        const teamLabel = isJa
          ? (target.isPlayer ? '自軍' : '敵軍')
          : (target.isPlayer ? 'Your army' : 'Enemy army');
        setTimeout(() => {
          setBattleLog(prev => [...prev, isJa
            ? `💀 総大将・${targetDisplayName}が討ち取られた！💔 ${teamLabel}の士気低下（攻防-15%）！`
            : `💀 ${targetDisplayName} fell! 💔 ${teamLabel} loses 15% ATK/DEF!`]);
        }, 10);
        updateUnitsSync(prev => prev.map(u => {
          if (u.isPlayer === target.isPlayer && !u.isDead && u.currentHp > 0) {
            return {
              ...u,
              atk: Math.max(1, Math.floor(u.atk * 0.85)),
              def: Math.max(0, Math.floor(u.def * 0.85))
            };
          }
          return u;
        }));
      } else {
        setTimeout(() => {
          setBattleLog(prev => [...prev, isJa
            ? `💀 ${targetDisplayName}を撃破した！`
            : `💀 ${targetDisplayName} is defeated!`]);
        }, 10);
      }
    }

    if (actualDamage > 0) {
      showFloatingText(targetId, isCrit ? (isJa ? `会心！-${actualDamage}` : `CRIT -${actualDamage}!`) : `-${actualDamage}`, isCrit ? 'text-yellow-300' : 'text-red-400');
      setScreenShake(true);
      setTimeout(() => setScreenShake(false), 250);
    }

    return { damage: actualDamage, killed: isDead, actualTargetId: targetId };
  }, [unitsRef, language, updateUnitsSync, updateTurnQueueSync, setBattleLog, setScreenShake, showFloatingText]);

  // Next turn logic (supports Gundam-Eternal-style Chance Step via bonusActorId!)
  const nextTurn = useCallback((bonusActorId = null) => {
    const alivePlayers = unitsRef.current.filter(u => u.isPlayer && !u.isDead && u.currentHp > 0);
    const aliveEnemies = unitsRef.current.filter(u => !u.isPlayer && !u.isDead && u.currentHp > 0);

    if (aliveEnemies.length === 0) {
      setProcessing(false);
      setPhase('victory');
      return;
    }
    if (alivePlayers.length === 0) {
      setProcessing(false);
      setPhase('defeat');
      return;
    }

    // CHANCE STEP: Grant immediate bonus action to killing unit!
    if (bonusActorId) {
      const bonusUnit = unitsRef.current.find(u => u.id === bonusActorId);
      if (bonusUnit && !bonusUnit.isDead && bonusUnit.currentHp > 0 && bonusUnit.status !== 'stun') {
        setCurrentActorId(bonusActorId);
        setSelectedAction(null);
        setProcessing(false);
        setTurnToken(prev => prev + 1);
        return;
      }
    }

    // Filter out any dead units from queue
    let nextQueue = turnQueueRef.current.filter(id => {
      const u = unitsRef.current.find(x => x.id === id);
      return u && !u.isDead && u.currentHp > 0;
    });

    if (nextQueue.length === 0) {
      // New round
      nextQueue = unitsRef.current
        .filter(u => !u.isDead && u.currentHp > 0)
        .sort((a, b) => b.spd - a.spd)
        .map(u => u.id);

      // New round — synchronous round tracking so Battle Climax reliably fires from Round 5+!
      const nextRoundNum = roundRef.current + 1;
      roundRef.current = nextRoundNum;
      setBattleStats(prev => ({ ...prev, turns: nextRoundNum }));
      const isClimax = nextRoundNum >= 5;
      if (isClimax) {
        setBattleLog(prev => [...prev, language === 'ja'
          ? `🔥 決戦の刻（第${nextRoundNum}巡）！全軍の攻撃+22%・防御-10%・回復減少！`
          : `🔥 BATTLE CLIMAX (Round ${nextRoundNum})! +22% ATK, -10% DEF & Healing Reduced — finish the fight!`]);
      }

      // Reduce cooldowns, regenerate MP, process regen (+ Battle Climax ATK surge & DEF wear-down)
      updateUnitsSync(prev => prev.map(u => {
        if (u.isDead || u.currentHp <= 0) return u;
        let newHp = u.currentHp;
        if (u.regen > 0) {
          newHp = Math.min(u.maxHp, u.currentHp + Math.floor(u.maxHp * 0.1 * getHealMult()));
        }
        return {
          ...u,
          currentHp: newHp,
          atk: isClimax ? Math.ceil((u.atk || 10) * 1.22) : u.atk,
          def: isClimax ? Math.max(0, Math.floor((u.def || 0) * 0.90)) : u.def,
          cooldowns: Object.fromEntries(Object.entries(u.cooldowns || {}).map(([k, v]) => [k, Math.max(0, v - 1)])),
          currentMp: Math.min(u.maxMp || 100, (u.currentMp || 0) + 10)
        };
      }));
    }

    const nextActorId = nextQueue.shift();
    updateTurnQueueSync(nextQueue);
    setCurrentActorId(nextActorId);
    setSelectedAction(null);

    const nextActor = unitsRef.current.find(u => u.id === nextActorId);
    if (!nextActor || nextActor.isDead || nextActor.currentHp <= 0) {
      setProcessing(false);
      setTurnToken(prev => prev + 1);
      return;
    }

    // Reset per-turn Chance Step flag & temporary guard/sentinel at start of unit's own turn
    updateUnitsSync(prev => prev.map(u => u.id === nextActorId ? {
      ...u,
      hasHyped: false,
      chanceStepsThisTurn: 0,
      isGuarding: u.role === 'Guardian' ? u.isGuarding : false,
      isSentinel: false
    } : u));

    // Handle Stunned unit skipping their turn
    if (nextActor.status === 'stun') {
      setProcessing(true);
      const actorName = getUnitDisplayName(nextActor, language);
      setBattleLog(prev => [...prev, language === 'ja' ? `⚡ ${actorName}は気絶して動けない！` : `⚡ ${actorName} is stunned and skips their turn!`]);
      updateUnitsSync(prev => prev.map(u => u.id === nextActorId ? { ...u, status: null, anim: 'shake' } : u));
      setTimeout(() => {
        updateUnitsSync(prev => prev.map(u => u.id === nextActorId ? { ...u, anim: null } : u));
        nextTurn();
      }, 650);
      return;
    }

    setProcessing(false);
    setTurnToken(prev => prev + 1);
  }, [unitsRef, turnQueueRef, language, updateUnitsSync, updateTurnQueueSync, setPhase, setBattleStats, setCurrentActorId, setProcessing, setSelectedAction, setTurnToken, setBattleLog]);

  // Helper: Trigger Wa Link-Up Support Attack from GOOD Wa ally!
  const tryWaSupportAttack = useCallback((liveAttacker, targetId) => {
    const liveTarget = unitsRef.current.find(u => u.id === targetId);
    if (!liveTarget || liveTarget.isDead || liveTarget.currentHp <= 0) return { killed: false };

    const partner = findWaSupportPartner(liveAttacker, unitsRef.current, relationsRef.current);
    if (!partner) return { killed: false };

    const partnerName = getUnitDisplayName(partner, language);
    const attackerName = getUnitDisplayName(liveAttacker, language);
    const targetName = getUnitDisplayName(liveTarget, language);
    const supportCalc = calculateDamage(partner, liveTarget, unitsRef.current, { multiplier: 0.45, isSkill: true });
    triggerAnim(partner.id, 'buff');
    triggerAnim(liveTarget.id, 'slash');
    const supportRes = applyDamage(liveTarget.id, supportCalc.damage, supportCalc.isCrit, partner.id);
    emitFx({
      type: 'linkup',
      attacker: { name: attackerName, role: liveAttacker.role, mbti: liveAttacker.mbti, isPlayer: liveAttacker.isPlayer },
      partner: { name: partnerName, role: partner.role, mbti: partner.mbti },
      target: { name: targetName, role: liveTarget.role, mbti: liveTarget.mbti, isPlayer: liveTarget.isPlayer },
      label: `-${supportRes.damage}!`
    }, 680);
    triggerSound('linkup');
    setBattleLog(prev => [...prev, language === 'ja'
      ? `🤝 連携攻撃！${partnerName}が${attackerName}を追撃し ${supportRes.damage} ダメージ！`
      : `🤝 TEAM COMBO! ${partnerName} backs up ${attackerName} for +${supportRes.damage} DMG!`]);
    return { killed: supportRes.killed };
  }, [language, unitsRef, triggerAnim, applyDamage, emitFx, setBattleLog]);

  // Helper: Check if a killing blow triggers Gundam-Eternal-style CHANCE STEP!
  const resolvePostActionTurn = useCallback((attackerId, scoredKill) => {
    const liveAttacker = unitsRef.current.find(u => u.id === attackerId);
    const remainingEnemies = liveAttacker
      ? unitsRef.current.filter(u => u.isPlayer !== liveAttacker.isPlayer && !u.isDead && u.currentHp > 0)
      : [];

    if (scoredKill && liveAttacker && !liveAttacker.isDead && remainingEnemies.length > 0 && (liveAttacker.chanceStepsThisTurn || 0) < 1) {
      const attackerName = getUnitDisplayName(liveAttacker, language);
      updateUnitsSync(prev => prev.map(u => u.id === attackerId ? {
        ...u,
        hasHyped: true,
        chanceStepsThisTurn: (u.chanceStepsThisTurn || 0) + 1
      } : u));
      emitFx({
        type: 'chancestep',
        attacker: { name: attackerName, role: liveAttacker.role, mbti: liveAttacker.mbti, isPlayer: liveAttacker.isPlayer },
        label: language === 'ja' ? '再行動！' : 'BONUS TURN!'
      }, 750);
      triggerSound('chancestep');
      showFloatingText(attackerId, language === 'ja' ? '🔥 再行動！' : '🔥 BONUS TURN!', 'text-amber-300');
      setBattleLog(prev => [...prev, language === 'ja'
        ? `🔥 再行動！${attackerName}が勢いに乗って連続行動！`
        : `🔥 CHANCE STEP! ${attackerName} seizes momentum for a bonus action!`]);
      setTimeout(() => nextTurn(attackerId), delayMs(520));
    } else {
      setTimeout(() => nextTurn(), delayMs(400));
    }
  }, [unitsRef, language, updateUnitsSync, emitFx, showFloatingText, setBattleLog, nextTurn, delayMs]);

  // Execute Basic Attack (with Gundam-style Clash Animation, Wa Link-Up & Chance Step!)
  const executeAttack = useCallback((attacker, target) => {
    setProcessing(true);
    const attackerName = getUnitDisplayName(attacker, language);
    const targetName = getUnitDisplayName(target, language);
    try {
      triggerAnim(attacker.id, 'shake');
      triggerSound('attack');
    } catch (e) {
      console.error("Error in attack start effect:", e);
    }

    setTimeout(() => {
      let scoredKill = false;
      try {
        const liveAttacker = unitsRef.current.find(u => u.id === attacker.id) || attacker;
        const liveTarget = unitsRef.current.find(u => u.id === target.id) || target;
        const calc = calculateDamage(liveAttacker, liveTarget, unitsRef.current);
        triggerAnim(liveTarget.id, 'slash');
        const res = applyDamage(liveTarget.id, calc.damage, calc.isCrit, liveAttacker.id);
        scoredKill = res.killed;

        if (calc.isCrit) triggerSound('crit');

        emitFx({
          type: 'attack',
          attacker: { name: attackerName, role: liveAttacker.role, mbti: liveAttacker.mbti, isPlayer: liveAttacker.isPlayer },
          target: { name: targetName, role: liveTarget.role, mbti: liveTarget.mbti, isPlayer: liveTarget.isPlayer },
          skillName: language === 'ja' ? '攻撃' : 'Strike',
          label: calc.isCrit ? (language === 'ja' ? `会心！-${res.damage}` : `CRIT! -${res.damage}`) : `-${res.damage}`,
          isCrit: calc.isCrit
        }, 620);

        const critTag = calc.isCrit ? (language === 'ja' ? ' 会心！' : ' CRIT!') : '';
        const guardTag = calc.protectedByGuard ? (language === 'ja' ? '（かばう軽減）' : ' (Guarded)') : '';
        setBattleLog(prev => [...prev, language === 'ja'
          ? `⚔️ ${attackerName}の攻撃！${targetName}に ${res.damage} ダメージ！${critTag}${guardTag}`
          : `⚔️ ${attackerName} attacks ${targetName} for ${res.damage} DMG!${critTag}${guardTag}`]);

        // Gain MP on attack
        updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? {
          ...u,
          currentMp: Math.min(u.maxMp || 100, (u.currentMp || 0) + 15)
        } : u));

        // Wa Link-Up Support Attack if target survived!
        if (!scoredKill) {
          const support = tryWaSupportAttack(liveAttacker, res.actualTargetId);
          if (support.killed) scoredKill = true;
        }
      } catch (err) {
        console.error("Error in executeAttack:", err);
      } finally {
        resolvePostActionTurn(attacker.id, scoredKill);
      }
    }, delayMs(240));
  }, [language, unitsRef, setProcessing, setBattleLog, triggerAnim, applyDamage, emitFx, updateUnitsSync, tryWaSupportAttack, resolvePostActionTurn, delayMs]);

  // Execute Unique Hero Skill Effects (returns boolean scoredKill for Chance Step!)
  const executeSkillEffect = useCallback((attacker, skill, targets) => {
    const liveAttacker = unitsRef.current.find(u => u.id === attacker.id) || attacker;
    const skillName = skill.name || liveAttacker.skillName;
    const actorName = getUnitDisplayName(liveAttacker, language);
    const translatedSkillName = liveAttacker.mbti ? getSkillName(liveAttacker.mbti, language) : skillName;
    const target = targets && targets[0] ? (unitsRef.current.find(u => u.id === targets[0].id) || targets[0]) : null;
    const isJa = language === 'ja';
    const targetName = target ? getUnitDisplayName(target, language) : '';
    const effStats = getEffectiveStats(liveAttacker);
    let scoredKill = false;

    // Deduct MP cost first
    updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? {
      ...u,
      currentMp: Math.max(0, (u.currentMp || 0) - (skill.cost ?? liveAttacker.skillCost ?? 0)),
      cooldowns: { ...(u.cooldowns || {}), [skill.id || skillName]: skill.cooldown || 0 }
    } : u));

    // --- SINGLE-TARGET OFFENSIVE SKILLS ---
    if ((skillName === "Tenka Fubu" || skillName === "Satsuma Charge" || skillName === "Mountain Cleave") && target) {
      triggerAnim(target.id, 'slash');
      const mult = skillName === "Satsuma Charge" ? 1.9 : (skillName === "Mountain Cleave" ? 1.75 : 1.8);
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: mult, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      scoredKill = res.killed;
      setBattleLog(prev => [...prev, isJa
        ? `🔥 ${actorName}の奥義「${translatedSkillName}」！${targetName}に ${res.damage} ダメージ！`
        : `🔥 ${actorName} unleashes ${translatedSkillName} on ${targetName} for ${res.damage} DMG!`]);
      if (!scoredKill) { if (tryWaSupportAttack(liveAttacker, res.actualTargetId).killed) scoredKill = true; }
    }
    else if ((skillName === "Ashigaru Charge" || skillName === "Pike Volley" || skillName === "Quick Thrust") && target) {
      triggerAnim(target.id, 'slash');
      const mult = skillName === "Ashigaru Charge" ? 1.45 : (skillName === "Pike Volley" ? 1.4 : 1.35);
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: mult, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      scoredKill = res.killed;
      setBattleLog(prev => [...prev, isJa
        ? `⚔️ ${actorName}の「${translatedSkillName}」！${targetName}に ${res.damage} ダメージ！`
        : `⚔️ ${actorName}'s ${translatedSkillName} hits ${targetName} for ${res.damage} DMG!`]);
    }
    else if (skillName === "Rockfall Smash" && target) {
      triggerAnim(target.id, 'slash');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 1.55, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      scoredKill = res.killed;
      updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? { ...u, def: capDef(u, 8), buffs: [...(u.buffs || []), 'def'].slice(-5) } : u));
      setBattleLog(prev => [...prev, isJa
        ? `🪨 ${actorName}の「${translatedSkillName}」！${targetName}に ${res.damage} ダメージ＆自身の防御+8！`
        : `🪨 ${actorName}'s ${translatedSkillName} smashes ${targetName} for ${res.damage} DMG & Self DEF +8!`]);
    }
    else if (skillName === "Shadow Snatch" && target) {
      triggerAnim(target.id, 'slash');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 1.6, ignoreDefRatio: 0.5, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      scoredKill = res.killed;
      setBattleLog(prev => [...prev, isJa
        ? `🗡️ ${actorName}の「${translatedSkillName}」！${targetName}に ${res.damage} ダメージ！`
        : `🗡️ ${actorName}'s ${translatedSkillName} strikes ${targetName} for ${res.damage} DMG!`]);
    }
    else if (skillName === "Thunder Cut" && target) {
      triggerAnim(target.id, 'slash');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 1.75, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      scoredKill = res.killed;
      updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? { ...u, spd: u.spd + 3, buffs: [...(u.buffs || []), 'spd'].slice(-5) } : u));
      setBattleLog(prev => [...prev, isJa
        ? `⚡ ${actorName}の「${translatedSkillName}」！${res.damage} ダメージ＆自身の素早さ+3！`
        : `⚡ ${actorName}'s ${translatedSkillName} deals ${res.damage} DMG & Self SPD +3!`]);
      if (!scoredKill) { if (tryWaSupportAttack(liveAttacker, res.actualTargetId).killed) scoredKill = true; }
    }
    else if (skillName === "Tonbogiri" && target) {
      triggerAnim(target.id, 'slash');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 1.7, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      scoredKill = res.killed;
      updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? { ...u, def: capDef(u, 8), isGuarding: true, buffs: [...(u.buffs || []), 'def'].slice(-5) } : u));
      setBattleLog(prev => [...prev, isJa
        ? `🔱 ${actorName}の「${translatedSkillName}」！${targetName}に ${res.damage} ダメージ＆自身の防御+8！`
        : `🔱 ${actorName}'s ${translatedSkillName} strikes ${target.name} for ${res.damage} DMG & Self DEF +8!`]);
    }
    else if (skillName === "Dragon Roar" && target) {
      triggerAnim(target.id, 'slash');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 1.45, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      scoredKill = res.killed;
      updateUnitsSync(prev => prev.map(u => u.id === res.actualTargetId ? { ...u, def: Math.max(0, u.def - 6) } : u));
      setBattleLog(prev => [...prev, isJa
        ? `🐉 ${actorName}の「${translatedSkillName}」！${res.damage} ダメージ＆${targetName}の防御ダウン！`
        : `🐉 ${actorName}'s ${translatedSkillName} deals ${res.damage} DMG and lowers ${target.name}'s DEF!`]);
    }
    else if (skillName === "Death Charge" && target) {
      triggerAnim(target.id, 'slash');
      const missingRatio = 1 - (liveAttacker.currentHp / Math.max(1, liveAttacker.maxHp));
      const mult = 1.4 + (missingRatio * 1.1);
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: mult, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      scoredKill = res.killed;
      setBattleLog(prev => [...prev, isJa
        ? `🩸 ${actorName}の「${translatedSkillName}」！${targetName}に ${res.damage} ダメージ！`
        : `🩸 ${actorName}'s ${translatedSkillName} hits ${target.name} for ${res.damage} DMG!`]);
    }
    else if ((skillName === "Two Heavens" || skillName === "Crimson Spear") && target) {
      triggerAnim(target.id, 'slash');
      const hitMult = skillName === "Crimson Spear" ? 0.75 : 0.8;
      const calc1 = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: hitMult, isSkill: true });
      const res1 = applyDamage(target.id, calc1.damage, calc1.isCrit, liveAttacker.id);
      let total = res1.damage;
      scoredKill = res1.killed;
      const targetAfter1 = unitsRef.current.find(u => u.id === target.id);
      if (targetAfter1 && !targetAfter1.isDead && targetAfter1.currentHp > 0) {
        const calc2 = calculateDamage(liveAttacker, targetAfter1, unitsRef.current, { multiplier: hitMult, isSkill: true });
        const res2 = applyDamage(target.id, calc2.damage, calc2.isCrit, liveAttacker.id);
        total += res2.damage;
        if (res2.killed) scoredKill = true;
      }
      setBattleLog(prev => [...prev, isJa
        ? `⚔️ ${actorName}の「${translatedSkillName}」！${targetName}に2連撃・合計 ${total} ダメージ！`
        : `⚔️ ${actorName}'s ${translatedSkillName} strikes ${target.name} twice for ${total} total DMG!`]);
    }
    else if ((skillName === "Bishamonten" || skillName === "Loyal Insight") && target) {
      triggerAnim(target.id, 'slash');
      const mult = skillName === "Loyal Insight" ? 1.9 : 2.0;
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: mult, ignoreDefRatio: 1.0, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      scoredKill = res.killed;
      if (skillName === "Loyal Insight") {
        const weakestAlly = unitsRef.current
          .filter(u => u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0)
          .sort((a, b) => (a.currentHp / a.maxHp) - (b.currentHp / b.maxHp))[0];
        if (weakestAlly) {
          const healAmt = Math.max(10, Math.floor(28 * getHealMult()));
          updateUnitsSync(prev => prev.map(u => u.id === weakestAlly.id ? { ...u, currentHp: Math.min(u.maxHp, u.currentHp + healAmt), anim: 'heal' } : u));
        }
        const allyName = weakestAlly ? (weakestAlly.mbti ? getHeroName(weakestAlly.mbti, language) : weakestAlly.name) : (isJa ? '味方' : 'ally');
        setBattleLog(prev => [...prev, isJa
          ? `⚡ ${actorName}の「${translatedSkillName}」！防御無視の ${res.damage} ダメージ＆${allyName}を回復！`
          : `⚡ ${actorName}'s ${translatedSkillName} deals ${res.damage} Holy DMG & heals ${allyName}!`]);
      } else {
        setBattleLog(prev => [...prev, isJa
          ? `⚡ ${actorName}の「${translatedSkillName}」！${targetName}に防御無視の ${res.damage} ダメージ！`
          : `⚡ ${actorName}'s ${translatedSkillName} deals ${res.damage} Holy DMG (ignores DEF) to ${target.name}!`]);
      }
    }
    else if ((skillName === "Assassinate" || skillName === "Phantom Veil") && target) {
      triggerAnim(target.id, 'slash');
      const isPhantom = skillName === "Phantom Veil";
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: isPhantom ? 1.6 : 1.5, ignoreDefRatio: 0.5, guaranteedCrit: !isPhantom, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      scoredKill = res.killed;
      if (isPhantom) {
        updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? { ...u, isGuarding: true } : u));
      }
      setBattleLog(prev => [...prev, isJa
        ? `🗡️ ${actorName}の「${translatedSkillName}」！${targetName}に ${res.damage} ダメージ！`
        : `🗡️ ${actorName}'s ${translatedSkillName} strikes ${target.name} for ${res.damage} DMG!`]);
    }
    else if ((skillName === "Eight Gates" || skillName === "Life-Giving Sword") && target) {
      triggerAnim(target.id, 'shake');
      const mult = skillName === "Life-Giving Sword" ? 1.5 : 0.9;
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: mult, isSkill: true });
      const res = applyDamage(target.id, calc.damage, false, liveAttacker.id);
      scoredKill = res.killed;
      if (!res.killed) {
        updateUnitsSync(prev => prev.map(u => u.id === res.actualTargetId ? { ...u, status: 'stun' } : u));
      }
      setBattleLog(prev => [...prev, isJa
        ? `🌀 ${actorName}の「${translatedSkillName}」！${res.damage} ダメージ＆${targetName}を気絶させた！`
        : `🌀 ${actorName}'s ${translatedSkillName} deals ${res.damage} DMG and STUNS ${target.name}!`]);
    }

    // --- AOE OFFENSIVE SKILLS ---
    else if (["Honno-ji Fire", "Teakettle Blast", "Water Siege", "Wildfire Ambush"].includes(skillName)) {
      const enemies = unitsRef.current.filter(u => u.isPlayer !== liveAttacker.isPlayer && !u.isDead && u.currentHp > 0);
      const baseAoE = skillName === "Honno-ji Fire" ? 24 : 20;
      const aoeDmg = Math.max(baseAoE, Math.floor(baseAoE + effStats.atk * 0.65));
      let totalDmg = 0;
      enemies.forEach(e => {
        triggerAnim(e.id, 'slash');
        const res = applyDamage(e.id, aoeDmg, false, liveAttacker.id);
        totalDmg += res.damage;
        if (res.killed) scoredKill = true;
        if (skillName === "Teakettle Blast" && !res.killed) {
          updateUnitsSync(prev => prev.map(u => u.id === e.id ? { ...u, def: Math.max(0, u.def - 4) } : u));
        }
      });
      setBattleLog(prev => [...prev, isJa
        ? `🔥 ${actorName}の「${translatedSkillName}」！敵全員に ${aoeDmg} ダメージ（合計 ${totalDmg}）！`
        : `🔥 ${actorName}'s ${translatedSkillName} hits all enemies (${aoeDmg} DMG each, ${totalDmg} total)!`]);
    }
    else if (skillName === "Make America Great Again") {
      const enemies = unitsRef.current.filter(u => u.isPlayer !== liveAttacker.isPlayer && !u.isDead && u.currentHp > 0);
      enemies.forEach(e => {
        triggerAnim(e.id, 'slash');
        const res = applyDamage(e.id, 40, false, liveAttacker.id);
        if (res.killed) scoredKill = true;
      });
      const selfHeal = Math.max(10, Math.floor(30 * getHealMult()));
      updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id && !u.isDead ? {
        ...u,
        currentHp: Math.min(u.maxHp, u.currentHp + selfHeal),
        anim: 'heal'
      } : u));
      setBattleLog(prev => [...prev, isJa
        ? `🔥 ${actorName}の「${translatedSkillName}」！敵全体に40ダメージ＆自身を${selfHeal}回復！`
        : `🔥 ${actorName} uses ${translatedSkillName}: 40 DMG to all enemies and heals ${selfHeal} HP!`]);
    }

    // --- PARTY BUFF / HYBRID SKILLS ---
    else if (["Sunomata", "Furinkazan", "Matsuri Beat", "Shikoku Rally", "Three Arrows", "Odawara Wall", "Red Guard Vow", "Bandit Barricade", "Wooden Wall"].includes(skillName)) {
      const healMult = getHealMult();
      if (skillName === "Bandit Barricade" || skillName === "Wooden Wall") {
        const defGain = skillName === "Wooden Wall" ? 4 : 5;
        updateUnitsSync(prev => prev.map(u => (u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0)
          ? { ...u, def: capDef(u, defGain), isGuarding: u.id === liveAttacker.id ? true : u.isGuarding, buffs: [...(u.buffs || []), 'def'].slice(-5), anim: 'buff' }
          : u));
        setBattleLog(prev => [...prev, isJa
          ? `🪵 ${actorName}の「${translatedSkillName}」！味方全員の防御+${defGain}！`
          : `🪵 ${actorName} builds ${translatedSkillName}! Party DEF +${defGain}!`]);
      } else if (skillName === "Three Arrows") {
        updateUnitsSync(prev => prev.map(u => (u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0)
          ? { ...u, atk: u.atk + 5, def: capDef(u, 5), buffs: [...(u.buffs || []), 'atk', 'def'].slice(-5), anim: 'buff' }
          : u));
        setBattleLog(prev => [...prev, isJa
          ? `🏹 ${actorName}の「${translatedSkillName}」！味方全員の攻撃+5＆防御+5！`
          : `🏹 ${actorName} invokes ${translatedSkillName}! Party ATK +5 & DEF +5!`]);
      } else if (skillName === "Shikoku Rally") {
        updateUnitsSync(prev => prev.map(u => (u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0)
          ? { ...u, atk: u.atk + 5, currentMp: Math.min(u.maxMp || 100, (u.currentMp || 0) + 10), buffs: [...(u.buffs || []), 'atk'].slice(-5), anim: 'buff' }
          : u));
        setBattleLog(prev => [...prev, isJa
          ? `🚩 ${actorName}の「${translatedSkillName}」！味方全員の攻撃+5＆MP+10！`
          : `🚩 ${actorName} calls ${translatedSkillName}! Party ATK +5 & +10 MP!`]);
      } else if (skillName === "Odawara Wall") {
        const selfHeal = Math.max(10, Math.floor(24 * healMult));
        updateUnitsSync(prev => prev.map(u => (u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0)
          ? {
              ...u,
              def: capDef(u, 6),
              currentHp: u.id === liveAttacker.id ? Math.min(u.maxHp, u.currentHp + selfHeal) : u.currentHp,
              buffs: [...(u.buffs || []), 'def'].slice(-5),
              anim: 'buff'
            }
          : u));
        setBattleLog(prev => [...prev, isJa
          ? `🏯 ${actorName}の「${translatedSkillName}」！味方全員の防御+6＆自身のHP${selfHeal}回復！`
          : `🏯 ${actorName} raises ${translatedSkillName}! Party DEF +6 & Self Heal ${selfHeal} HP!`]);
      } else if (skillName === "Red Guard Vow") {
        let sampleHeal = 18;
        const healedIds = [];
        updateUnitsSync(prev => prev.map(u => {
          if (u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0) {
            const hAmt = Math.max(10, Math.floor(Math.max(20, Math.floor(u.maxHp * 0.20)) * healMult));
            sampleHeal = hAmt;
            healedIds.push({ id: u.id, amt: hAmt });
            return {
              ...u,
              def: capDef(u, 4),
              currentHp: Math.min(u.maxHp, u.currentHp + hAmt),
              buffs: [...(u.buffs || []), 'def'].slice(-5),
              anim: 'heal'
            };
          }
          return u;
        }));
        healedIds.forEach(h => showFloatingText(h.id, `+${h.amt} HP`, 'text-emerald-300'));
        setBattleLog(prev => [...prev, isJa
          ? `🛡️ ${actorName}の「${translatedSkillName}」！味方全員のHP+${sampleHeal}＆防御+4！`
          : `🛡️ ${actorName} uses ${translatedSkillName}! Party heals +${sampleHeal} HP & DEF +4!`]);
      } else {
        const stat = skillName === "Sunomata" ? 'atk' : (skillName === "Matsuri Beat" ? 'spd' : 'def');
        const statJa = { atk: '攻撃', def: '防御', spd: '素早さ' }[stat] || stat;
        const buffAmt = skillName === "Sunomata" ? 7 : 5;
        updateUnitsSync(prev => prev.map(u => {
          if (u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0) {
            const newBuffs = [...(u.buffs || []), stat];
            let currentVal = u[stat];
            if (newBuffs.length > 5) {
              const removed = newBuffs.shift();
              if (removed === stat) currentVal = Math.max(1, currentVal - buffAmt);
            }
            const nextVal = stat === 'def' ? capDef({ ...u, def: currentVal }, buffAmt) : currentVal + buffAmt;
            return { ...u, [stat]: nextVal, buffs: newBuffs, anim: 'buff' };
          }
          return u;
        }));
        if (stat === 'spd') {
          updateTurnQueueSync(prev => [...prev].sort((a, b) => {
            const ua = unitsRef.current.find(u => u.id === a);
            const ub = unitsRef.current.find(u => u.id === b);
            return (ub?.spd || 0) - (ua?.spd || 0);
          }));
        }
        setBattleLog(prev => [...prev, isJa
          ? `⬆️ ${actorName}の「${translatedSkillName}」！味方全員の${statJa}+${buffAmt}！`
          : `⬆️ ${actorName} uses ${translatedSkillName}! Party ${stat.toUpperCase()} +${buffAmt}!`]);
      }
      setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
    }

    // --- SELF BUFF / HEAL SKILLS ---
    else if (skillName === "Great Peace") {
      updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? {
        ...u,
        def: capDef(u, 12),
        isGuarding: true,
        buffs: [...(u.buffs || []), 'def'].slice(-5),
        anim: 'buff'
      } : u));
      setBattleLog(prev => [...prev, isJa
        ? `🛡️ ${actorName}の「${translatedSkillName}」！自身の防御+12＆鉄壁防御！`
        : `🛡️ ${actorName} invokes ${translatedSkillName}! Self DEF +12 & Guarding!`]);
      setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
    }
    else if (skillName === "Kamakura Law") {
      const healAmt = Math.max(12, Math.floor(Math.max(30, Math.floor(liveAttacker.maxHp * 0.28)) * getHealMult()));
      updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? {
        ...u,
        currentHp: Math.min(u.maxHp, u.currentHp + healAmt),
        def: capDef(u, 5),
        buffs: [...(u.buffs || []), 'def'].slice(-5),
        anim: 'heal'
      } : u));
      setBattleLog(prev => [...prev, isJa
        ? `💚 ${actorName}の「${translatedSkillName}」！自身のHP+${healAmt}＆防御+5！`
        : `💚 ${actorName} invokes ${translatedSkillName}! Heals ${healAmt} HP & DEF +5!`]);
      setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
    }

    // --- HEALING SKILLS ---
    else if (skillName === "Supply Lines" || skillName === "Azai Blessing" || skillName === "Field Ration") {
      const pct = skillName === "Azai Blessing" ? 0.30 : (skillName === "Field Ration" ? 0.20 : 0.26);
      const minHeal = skillName === "Azai Blessing" ? 30 : (skillName === "Field Ration" ? 18 : 26);
      const healMult = getHealMult();
      const healedIds = [];
      updateUnitsSync(prev => prev.map(u => {
        if (u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0) {
          const healAmt = Math.max(10, Math.floor(Math.max(minHeal, Math.floor(u.maxHp * pct)) * healMult));
          healedIds.push({ id: u.id, amt: healAmt });
          return { ...u, currentHp: Math.min(u.maxHp, u.currentHp + healAmt), anim: 'heal' };
        }
        return u;
      }));
      healedIds.forEach(h => showFloatingText(h.id, `+${h.amt} HP`, 'text-emerald-300'));
      setBattleLog(prev => [...prev, isJa
        ? `💚 ${actorName}の「${translatedSkillName}」！味方全体のHPを${healedIds[0]?.amt || minHeal}回復！`
        : `💚 ${actorName} uses ${translatedSkillName}! Party heals +${healedIds[0]?.amt || minHeal} HP!`]);
      setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
    }
    else if (skillName === "Mother's Love" || skillName === "Shield of Sendai") {
      const allyTarget = target && target.isPlayer === liveAttacker.isPlayer && !target.isDead
        ? target
        : unitsRef.current
            .filter(u => u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0)
            .sort((a, b) => (a.currentHp / a.maxHp) - (b.currentHp / b.maxHp))[0];
      if (allyTarget) {
        const healAmt = Math.max(14, Math.floor(Math.max(38, Math.floor(allyTarget.maxHp * 0.36)) * getHealMult()));
        const defBonus = skillName === "Shield of Sendai" ? 5 : 0;
        const allyTargetName = allyTarget.mbti ? getHeroName(allyTarget.mbti, language) : allyTarget.name;
        updateUnitsSync(prev => prev.map(u => u.id === allyTarget.id ? {
          ...u,
          currentHp: Math.min(u.maxHp, u.currentHp + healAmt),
          def: defBonus ? capDef(u, defBonus) : u.def,
          anim: 'heal'
        } : u));
        showFloatingText(allyTarget.id, `+${healAmt} HP`, 'text-emerald-300');
        setBattleLog(prev => [...prev, isJa
          ? `💚 ${actorName}の「${translatedSkillName}」！${allyTargetName}のHPを${healAmt}回復${defBonus ? `＆防御+${defBonus}` : ''}！`
          : `💚 ${actorName} casts ${translatedSkillName} on ${allyTarget.name} (+${healAmt} HP${defBonus ? `, +${defBonus} DEF` : ''})!`]);
        setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
      }
    }
    else if (skillName === "Wabi-Sabi" || skillName === "Graceful Prayer") {
      const mpGain = skillName === "Graceful Prayer" ? 18 : 15;
      const healMult = getHealMult();
      const healedIds = [];
      updateUnitsSync(prev => prev.map(u => {
        if (u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0) {
          const healAmt = Math.max(10, Math.floor(Math.max(22, Math.floor(u.maxHp * 0.24)) * healMult));
          healedIds.push({ id: u.id, amt: healAmt });
          return {
            ...u,
            currentHp: Math.min(u.maxHp, u.currentHp + healAmt),
            currentMp: Math.min(u.maxMp || 100, (u.currentMp || 0) + mpGain),
            anim: 'heal'
          };
        }
        return u;
      }));
      healedIds.forEach(h => showFloatingText(h.id, `+${h.amt} HP`, 'text-emerald-300'));
      setBattleLog(prev => [...prev, isJa
        ? `🍵 ${actorName}の「${translatedSkillName}」！味方全員HP+${healedIds[0]?.amt || 25}＆MP+${mpGain}回復！`
        : `🍵 ${actorName} uses ${translatedSkillName}! Party heals +${healedIds[0]?.amt || 25} HP & +${mpGain} MP!`]);
      setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
    }

    // --- FALLBACK GENERIC SKILL ---
    else if (target) {
      triggerAnim(target.id, 'slash');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 1.5, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      scoredKill = res.killed;
      setBattleLog(prev => [...prev, isJa
        ? `✨ ${actorName}の「${translatedSkillName}」！${targetName}に ${res.damage} ダメージ！`
        : `✨ ${actorName} uses ${translatedSkillName} on ${target.name} for ${res.damage} DMG!`]);
    }

    return scoredKill;
  }, [language, unitsRef, updateUnitsSync, updateTurnQueueSync, triggerAnim, applyDamage, tryWaSupportAttack, setBattleLog]);

  // Execute Skill Wrapper (emits Gundam-style Skill Clash / Heal / Buff FX & triggers Chance Step on kill!)
  const executeSkill = useCallback((attacker, skill, targets) => {
    setProcessing(true);
    const skillName = skill.name || attacker.skillName;
    const mode = getSkillTargetMode(skillName);
    const actorName = getUnitDisplayName(attacker, language);
    const translatedSkillName = attacker.mbti ? getSkillName(attacker.mbti, language) : skillName;
    const firstTarget = targets && targets[0] ? targets[0] : null;
    const isHeal = ["Supply Lines", "Mother's Love", "Wabi-Sabi", "Kamakura Law", "Azai Blessing", "Shield of Sendai", "Graceful Prayer", "Red Guard Vow", "Field Ration"].includes(skillName);
    const isStun = ["Eight Gates", "Life-Giving Sword"].includes(skillName);

    try {
      triggerAnim(attacker.id, 'buff');
      triggerSound('skill');
    } catch (e) {
      console.error("Error in skill start effect:", e);
    }

    setTimeout(() => {
      let scoredKill = false;
      try {
        scoredKill = executeSkillEffect(attacker, skill, targets);

        if (isHeal) {
          triggerSound('heal');
          const firstTargetName = firstTarget ? getUnitDisplayName(firstTarget, language) : '';
          emitFx({
            type: 'heal',
            attacker: { name: actorName, role: attacker.role, mbti: attacker.mbti, isPlayer: attacker.isPlayer },
            skillName: translatedSkillName,
            label: mode === 'ally' && firstTarget
              ? (language === 'ja' ? `💚 ${firstTargetName}を回復！` : `💚 Healed ${firstTargetName}!`)
              : (language === 'ja' ? '💚 全員回復！' : '💚 Party Restored!')
          }, 700);
          if (mode === 'ally' && firstTarget) showFloatingText(firstTarget.id, '+HP 💚', 'text-emerald-300');
          else if (mode === 'self') showFloatingText(attacker.id, '+HP 💚', 'text-emerald-300');
        } else if (mode === 'all_allies' || mode === 'self') {
          triggerSound('cozy');
          emitFx({
            type: 'buff',
            attacker: { name: actorName, role: attacker.role, mbti: attacker.mbti, isPlayer: attacker.isPlayer },
            skillName: translatedSkillName,
            label: language === 'ja' ? '⬆️ 全軍強化！' : '⬆️ Stats Boosted!'
          }, 680);
          showFloatingText(attacker.id, language === 'ja' ? '強化 ⬆️' : 'BUFF ⬆️', 'text-cyan-300');
        } else if (mode === 'all_enemies') {
          triggerSound('crit');
          emitFx({
            type: 'aoe',
            attacker: { name: actorName, role: attacker.role, mbti: attacker.mbti, isPlayer: attacker.isPlayer },
            skillName: translatedSkillName,
            label: language === 'ja' ? '🔥 敵全体攻撃！' : '🔥 ALL ENEMIES!'
          }, 720);
        } else if (firstTarget) {
          triggerSound('crit');
          const firstTargetName = firstTarget.mbti ? getHeroName(firstTarget.mbti, language) : firstTarget.name;
          emitFx({
            type: isStun ? 'stun' : 'skill',
            attacker: { name: actorName, role: attacker.role, mbti: attacker.mbti, isPlayer: attacker.isPlayer },
            target: { name: firstTargetName, role: firstTarget.role, mbti: firstTarget.mbti, isPlayer: firstTarget.isPlayer },
            skillName: translatedSkillName,
            label: isStun ? (language === 'ja' ? '⚡ 気絶！' : '⚡ STUN!') : `★ ${translatedSkillName}!`,
            isCrit: true
          }, 700);
          if (isStun) showFloatingText(firstTarget.id, language === 'ja' ? '⚡ 気絶！' : '⚡ STUN!', 'text-yellow-300');
        }
      } catch (err) {
        console.error("Error in executeSkill:", err);
      } finally {
        resolvePostActionTurn(attacker.id, scoredKill);
      }
    }, delayMs(240));
  }, [language, setProcessing, triggerAnim, executeSkillEffect, emitFx, showFloatingText, resolvePostActionTurn, delayMs]);

  // Smart AI Logic (used for enemy team AND Delegated Auto-Battle)
  const runAI = useCallback((actor) => {
    if (!actor || actor.isDead || actor.currentHp <= 0) {
      nextTurn();
      return;
    }

    const opponents = unitsRef.current.filter(u => u.isPlayer !== actor.isPlayer && !u.isDead && u.currentHp > 0);
    const allies = unitsRef.current.filter(u => u.isPlayer === actor.isPlayer && !u.isDead && u.currentHp > 0);
    if (opponents.length === 0) {
      nextTurn();
      return;
    }

    const targetMode = getSkillTargetMode(actor.skillName);
    const canUseSkill = targetMode !== 'passive' && (actor.currentMp || 0) >= (actor.skillCost || 0);
    const skillObj = { id: actor.skillName, name: actor.skillName, cost: actor.skillCost };
    const healSkills = ["Supply Lines", "Mother's Love", "Wabi-Sabi", "Kamakura Law", "Azai Blessing", "Shield of Sendai", "Graceful Prayer", "Red Guard Vow", "Field Ration"];

    // 1. Smart Healing Skills (solo unit in late rounds fights instead of stalling forever!)
    const allowHeal = !(allies.length === 1 && roundRef.current >= 5);
    if (allowHeal && canUseSkill && healSkills.includes(actor.skillName)) {
      const injuredAllies = allies.filter(u => (u.currentHp / u.maxHp) < 0.72);
      if (actor.skillName === "Kamakura Law") {
        if ((actor.currentHp / actor.maxHp) < 0.7) {
          executeSkill(actor, skillObj, [actor]);
          return;
        }
      } else if (injuredAllies.length > 0) {
        const lowestAlly = [...injuredAllies].sort((a, b) => (a.currentHp / a.maxHp) - (b.currentHp / b.maxHp))[0];
        executeSkill(actor, skillObj, [lowestAlly]);
        return;
      }
    }

    // 2. AoE / Buff / Offensive Skills
    if (canUseSkill && !healSkills.includes(actor.skillName)) {
      const castChance = targetMode === 'all_enemies' ? 0.65 : (targetMode === 'all_allies' ? 0.45 : 0.45);
      if (Math.random() < castChance) {
        if (targetMode === 'self') {
          executeSkill(actor, skillObj, [actor]);
          return;
        }
        if (targetMode === 'all_allies') {
          executeSkill(actor, skillObj, allies);
          return;
        }
        if (targetMode === 'all_enemies') {
          executeSkill(actor, skillObj, opponents);
          return;
        }
        const sortedOpponents = [...opponents].sort((a, b) => a.currentHp - b.currentHp);
        const skillTarget = Math.random() < 0.7 ? sortedOpponents[0] : opponents[Math.floor(Math.random() * opponents.length)];
        executeSkill(actor, skillObj, [skillTarget]);
        return;
      }
    }

    // 3. Basic Attack (respects active enemy Sentinel taunt)
    const enemySentinel = opponents.find(u => u.isSentinel);
    let target;
    if (enemySentinel) {
      target = enemySentinel;
    } else {
      const sortedOpponents = [...opponents].sort((a, b) => a.currentHp - b.currentHp);
      target = Math.random() < 0.65 ? sortedOpponents[0] : opponents[Math.floor(Math.random() * opponents.length)];
    }

    executeAttack(actor, target);
  }, [unitsRef, nextTurn, executeAttack, executeSkill]);

  // Manual Player Action Handler
  const handleAction = useCallback((type, targetId, _units, currentActorId) => {
    if (type === 'instant_win') {
      setBattleLog(prev => [...prev, language === 'ja' ? '⚡ 強制勝利を発動！' : '⚡ Force Victory triggered!']);
      setPhase('victory');
      return;
    }

    if (processingRef.current) return;

    const actor = unitsRef.current.find(u => u.id === currentActorId);
    if (!actor || actor.isDead || actor.currentHp <= 0) return;
    if (!actor.isPlayer) return;
    if (isAutoBattleRef.current) return;

    // Defend / Sentinel Stance
    if (type === 'defend') {
      triggerSound('guard');
      setProcessing(true);
      setSelectedAction(null);
      const canSentinel = actor.role === 'Guardian' && (actor.currentSentinelCharges || 0) > 0;
      updateUnitsSync(prev => prev.map(u => u.id === actor.id ? {
        ...u,
        isGuarding: true,
        isSentinel: canSentinel ? true : u.isSentinel,
        currentSentinelCharges: canSentinel ? u.currentSentinelCharges - 1 : u.currentSentinelCharges,
        currentMp: Math.min(u.maxMp || 100, (u.currentMp || 0) + 15)
      } : u));
      const actorName = getUnitDisplayName(actor, language);
      if (canSentinel) {
        setBattleLog(prev => [...prev, language === 'ja'
          ? `🛡️ ${actorName}が鉄壁の挑発！（敵の攻撃を引きつける＆MP+15）`
          : `🛡️ ${actorName} enters SENTINEL STANCE! (Taunting enemy attacks, +15 MP)`]);
      } else {
        setBattleLog(prev => [...prev, language === 'ja'
          ? `🛡️ ${actorName}は身を守っている！（MP+15）`
          : `🛡️ ${actorName} takes a defensive stance. (+15 MP)`]);
      }
      setTimeout(nextTurn, delayMs(360));
      return;
    }

    // Immediate execution for Self / All Allies / All Enemies skills
    if (type === 'skill' && !targetId) {
      const mode = getSkillTargetMode(actor.skillName);
      if (mode === 'passive') return;
      if ((actor.currentMp || 0) < (actor.skillCost || 0)) return;

      if (mode === 'self' || mode === 'all_allies' || mode === 'all_enemies') {
        setSelectedAction(null);
        const skillObj = { id: actor.skillName, name: actor.skillName, cost: actor.skillCost };
        const targets = mode === 'self'
          ? [actor]
          : mode === 'all_allies'
            ? unitsRef.current.filter(u => u.isPlayer && !u.isDead && u.currentHp > 0)
            : unitsRef.current.filter(u => !u.isPlayer && !u.isDead && u.currentHp > 0);
        executeSkill(actor, skillObj, targets);
        return;
      }

      // Otherwise enter target selection mode
      setSelectedAction('skill');
      return;
    }

    if (!targetId) {
      setSelectedAction(type);
      return;
    }

    const target = unitsRef.current.find(u => u.id === targetId);
    if (!target || target.isDead || target.currentHp <= 0) return;

    if (type === 'attack') {
      // Only allow attacking enemies
      if (target.isPlayer) return;
      // Enforce enemy Sentinel taunt on basic attacks
      const enemySentinel = unitsRef.current.find(u => !u.isPlayer && u.isSentinel && !u.isDead && u.currentHp > 0);
      if (enemySentinel && target.id !== enemySentinel.id) return;

      setSelectedAction(null);
      executeAttack(actor, target);
    } else if (type === 'skill') {
      const mode = getSkillTargetMode(actor.skillName);
      if (mode === 'ally' && !target.isPlayer) return;
      if (mode === 'enemy' && target.isPlayer) return;
      if ((actor.currentMp || 0) < (actor.skillCost || 0)) return;

      setSelectedAction(null);
      const skillObj = { id: actor.skillName, name: actor.skillName, cost: actor.skillCost };
      executeSkill(actor, skillObj, [target]);
    }
  }, [unitsRef, language, setBattleLog, setPhase, executeAttack, executeSkill, updateUnitsSync, setProcessing, setSelectedAction, nextTurn]);

  return {
    triggerAnim,
    applyDamage,
    nextTurn,
    executeAttack,
    executeSkill,
    executeSkillEffect,
    runAI,
    handleAction
  };
};
