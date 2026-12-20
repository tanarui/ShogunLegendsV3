

import { useCallback, useEffect, useRef } from 'react';
import { calculateDamage, getSkillTargetMode, triggerSound } from '../utils/battleUtils';
import { getEffectiveStats } from '../utils/unitUtils';
import { getHeroName, getSkillName } from '../modules/translations.js';

export const useBattleLogic = ({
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
  setTurnToken,
  processing,
  isAutoBattle
}) => {

  const processingRef = useRef(processing);
  const isAutoBattleRef = useRef(isAutoBattle);
  useEffect(() => { processingRef.current = processing; }, [processing]);
  useEffect(() => { isAutoBattleRef.current = isAutoBattle; }, [isAutoBattle]);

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

  // Visual effects trigger
  const triggerAnim = useCallback((id, type) => {
    updateUnitsSync(prev => prev.map(u => u.id === id ? { ...u, anim: type } : u));
    setTimeout(() => {
      updateUnitsSync(prev => prev.map(u => u.id === id ? { ...u, anim: null } : u));
    }, 450);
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
        setBattleLog(prev => [...prev, `🤖 ${guardDroid.name} intercepts the attack on ${target.name}!`]);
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

    if (shieldAbsorbed) {
      setBattleLog(prev => [...prev, `🛡️ ${target.name}'s shield absorbed the damage!`]);
    } else if (shieldBroke) {
      setBattleLog(prev => [...prev, `💥 ${target.name}'s shield broke!`]);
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
      setBattleLog(prev => [...prev, `🛡️ ${target.name}'s Sentinel Stance broke!`]);
    }

    if (isDead) {
      setBattleLog(prev => [...prev, `💀 ${target.name} is defeated!`]);
      updateTurnQueueSync(prev => prev.filter(id => id !== targetId));

      // Leader death demoralize effect (-15% ATK/DEF for teammates)
      if (target.isLeader) {
        const teamLabel = target.isPlayer ? "Your army" : "Enemy army";
        setBattleLog(prev => [...prev, `💔 Leader ${target.name} fell! ${teamLabel} suffers -15% ATK/DEF morale loss!`]);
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
      }
    }

    if (actualDamage > 0) {
      setScreenShake(true);
      setTimeout(() => setScreenShake(false), 250);
    }

    return { damage: actualDamage, killed: isDead, actualTargetId: targetId };
  }, [unitsRef, updateUnitsSync, updateTurnQueueSync, setBattleLog, setScreenShake]);

  // Next turn logic
  const nextTurn = useCallback(() => {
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

      setBattleStats(prev => ({ ...prev, turns: prev.turns + 1 }));

      // Reduce cooldowns, regenerate MP, process regen
      updateUnitsSync(prev => prev.map(u => {
        if (u.isDead || u.currentHp <= 0) return u;
        let newHp = u.currentHp;
        if (u.regen > 0) {
          newHp = Math.min(u.maxHp, u.currentHp + Math.floor(u.maxHp * 0.1));
        }
        return {
          ...u,
          currentHp: newHp,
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

    // Clear temporary guard/sentinel at start of unit's own turn (Guardians keep passive guard unless broken, non-Guardians clear guard)
    if ((nextActor.isGuarding && nextActor.role !== 'Guardian') || nextActor.isSentinel) {
      updateUnitsSync(prev => prev.map(u => u.id === nextActorId ? {
        ...u,
        isGuarding: u.role === 'Guardian' ? u.isGuarding : false,
        isSentinel: false
      } : u));
    }

    // Handle Stunned unit skipping their turn
    if (nextActor.status === 'stun') {
      setProcessing(true);
      const actorName = nextActor.mbti ? getHeroName(nextActor.mbti, language) : nextActor.name;
      setBattleLog(prev => [...prev, `⚡ ${actorName} is stunned and skips their turn!`]);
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

  // Execute Basic Attack
  const executeAttack = useCallback((attacker, target) => {
    setProcessing(true);
    const attackerName = attacker.mbti ? getHeroName(attacker.mbti, language) : attacker.name;
    const targetName = target.mbti ? getHeroName(target.mbti, language) : target.name;
    try {
      triggerAnim(attacker.id, 'shake');
      triggerSound('attack');
    } catch (e) {
      console.error("Error in attack start effect:", e);
    }

    setTimeout(() => {
      try {
        const liveAttacker = unitsRef.current.find(u => u.id === attacker.id) || attacker;
        const liveTarget = unitsRef.current.find(u => u.id === target.id) || target;
        const calc = calculateDamage(liveAttacker, liveTarget, unitsRef.current);
        triggerAnim(liveTarget.id, 'slash');
        const res = applyDamage(liveTarget.id, calc.damage, calc.isCrit, liveAttacker.id);

        const critTag = calc.isCrit ? ' CRIT!' : '';
        const guardTag = calc.protectedByGuard ? ' (Guarded)' : '';
        setBattleLog(prev => [...prev, `⚔️ ${attackerName} attacks ${targetName} for ${res.damage} DMG!${critTag}${guardTag}`]);

        // Gain MP on attack
        updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? {
          ...u,
          currentMp: Math.min(u.maxMp || 100, (u.currentMp || 0) + 15)
        } : u));
      } catch (err) {
        console.error("Error in executeAttack:", err);
      } finally {
        setTimeout(() => {
          nextTurn();
        }, 500);
      }
    }, 280);
  }, [language, unitsRef, setProcessing, setBattleLog, triggerAnim, applyDamage, updateUnitsSync, nextTurn]);

  // Execute Unique Hero Skill Effects
  const executeSkillEffect = useCallback((attacker, skill, targets) => {
    const liveAttacker = unitsRef.current.find(u => u.id === attacker.id) || attacker;
    const skillName = skill.name || liveAttacker.skillName;
    const actorName = liveAttacker.mbti ? getHeroName(liveAttacker.mbti, language) : liveAttacker.name;
    const translatedSkillName = liveAttacker.mbti ? getSkillName(liveAttacker.mbti, language) : skillName;
    const target = targets && targets[0] ? (unitsRef.current.find(u => u.id === targets[0].id) || targets[0]) : null;
    const effStats = getEffectiveStats(liveAttacker);

    // Deduct MP cost first
    updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? {
      ...u,
      currentMp: Math.max(0, (u.currentMp || 0) - (skill.cost ?? liveAttacker.skillCost ?? 0)),
      cooldowns: { ...(u.cooldowns || {}), [skill.id || skillName]: skill.cooldown || 0 }
    } : u));

    // --- SINGLE-TARGET OFFENSIVE SKILLS ---
    if (skillName === "Tenka Fubu" && target) {
      triggerAnim(target.id, 'slash');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 1.8, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      setBattleLog(prev => [...prev, `🔥 ${actorName} unleashes ${translatedSkillName} on ${target.name} for ${res.damage} DMG!`]);
    }
    else if (skillName === "Dragon Roar" && target) {
      triggerAnim(target.id, 'slash');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 1.45, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      updateUnitsSync(prev => prev.map(u => u.id === res.actualTargetId ? { ...u, def: Math.max(0, u.def - 6) } : u));
      setBattleLog(prev => [...prev, `🐉 ${actorName}'s ${translatedSkillName} deals ${res.damage} DMG and lowers ${target.name}'s DEF!`]);
    }
    else if (skillName === "Death Charge" && target) {
      triggerAnim(target.id, 'slash');
      const missingRatio = 1 - (liveAttacker.currentHp / Math.max(1, liveAttacker.maxHp));
      const mult = 1.4 + (missingRatio * 1.1);
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: mult, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      setBattleLog(prev => [...prev, `🩸 ${actorName}'s ${translatedSkillName} hits ${target.name} for ${res.damage} DMG!`]);
    }
    else if (skillName === "Two Heavens" && target) {
      triggerAnim(target.id, 'slash');
      const calc1 = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 0.8, isSkill: true });
      const res1 = applyDamage(target.id, calc1.damage, calc1.isCrit, liveAttacker.id);
      let total = res1.damage;
      const targetAfter1 = unitsRef.current.find(u => u.id === target.id);
      if (targetAfter1 && !targetAfter1.isDead && targetAfter1.currentHp > 0) {
        const calc2 = calculateDamage(liveAttacker, targetAfter1, unitsRef.current, { multiplier: 0.8, isSkill: true });
        const res2 = applyDamage(target.id, calc2.damage, calc2.isCrit, liveAttacker.id);
        total += res2.damage;
      }
      setBattleLog(prev => [...prev, `⚔️ ${actorName}'s ${translatedSkillName} strikes ${target.name} twice for ${total} total DMG!`]);
    }
    else if (skillName === "Bishamonten" && target) {
      triggerAnim(target.id, 'slash');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 2.0, ignoreDefRatio: 1.0, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      setBattleLog(prev => [...prev, `⚡ ${actorName}'s ${translatedSkillName} deals ${res.damage} Holy DMG (ignores DEF) to ${target.name}!`]);
    }
    else if (skillName === "Assassinate" && target) {
      triggerAnim(target.id, 'slash');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 1.5, ignoreDefRatio: 0.5, guaranteedCrit: true, isSkill: true });
      const res = applyDamage(target.id, calc.damage, true, liveAttacker.id);
      setBattleLog(prev => [...prev, `🗡️ ${actorName}'s ${translatedSkillName} critically strikes ${target.name} for ${res.damage} DMG!`]);
    }
    else if (skillName === "Eight Gates" && target) {
      triggerAnim(target.id, 'shake');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 0.9, isSkill: true });
      const res = applyDamage(target.id, calc.damage, false, liveAttacker.id);
      if (!res.killed) {
        updateUnitsSync(prev => prev.map(u => u.id === res.actualTargetId ? { ...u, status: 'stun' } : u));
      }
      setBattleLog(prev => [...prev, `🌀 ${actorName}'s ${translatedSkillName} deals ${res.damage} DMG and STUNS ${target.name}!`]);
    }

    // --- AOE OFFENSIVE SKILLS ---
    else if (skillName === "Honno-ji Fire") {
      const enemies = unitsRef.current.filter(u => u.isPlayer !== liveAttacker.isPlayer && !u.isDead && u.currentHp > 0);
      const fireDmg = Math.max(25, Math.floor(22 + effStats.atk * 0.7));
      let totalDmg = 0;
      enemies.forEach(e => {
        triggerAnim(e.id, 'slash');
        const res = applyDamage(e.id, fireDmg, false, liveAttacker.id);
        totalDmg += res.damage;
      });
      setBattleLog(prev => [...prev, `🔥 ${actorName}'s ${translatedSkillName} scorches all enemies (${fireDmg} DMG each, ${totalDmg} total)!`]);
    }
    else if (skillName === "Make America Great Again") {
      const enemies = unitsRef.current.filter(u => u.isPlayer !== liveAttacker.isPlayer && !u.isDead && u.currentHp > 0);
      enemies.forEach(e => {
        triggerAnim(e.id, 'slash');
        applyDamage(e.id, 40, false, liveAttacker.id);
      });
      updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id && !u.isDead ? {
        ...u,
        currentHp: Math.min(u.maxHp, u.currentHp + 30),
        anim: 'heal'
      } : u));
      setBattleLog(prev => [...prev, `🔥 ${actorName} uses ${translatedSkillName}: 40 DMG to all enemies and heals 30 HP!`]);
    }

    // --- PARTY BUFF SKILLS ---
    else if (["Sunomata", "Furinkazan", "Matsuri Beat"].includes(skillName)) {
      const stat = skillName === "Sunomata" ? 'atk' : (skillName === "Matsuri Beat" ? 'spd' : 'def');
      const buffAmt = skillName === "Sunomata" ? 7 : 5;
      updateUnitsSync(prev => prev.map(u => {
        if (u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0) {
          const newBuffs = [...(u.buffs || []), stat];
          let currentVal = u[stat];
          if (newBuffs.length > 5) {
            const removed = newBuffs.shift();
            if (removed === stat) currentVal = Math.max(1, currentVal - buffAmt);
          }
          return { ...u, [stat]: currentVal + buffAmt, buffs: newBuffs, anim: 'buff' };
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
      setBattleLog(prev => [...prev, `⬆️ ${actorName} uses ${translatedSkillName}! Party ${stat.toUpperCase()} +${buffAmt}!`]);
      setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
    }

    // --- SELF BUFF / HEAL SKILLS ---
    else if (skillName === "Great Peace") {
      updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? {
        ...u,
        def: u.def + 15,
        isGuarding: true,
        buffs: [...(u.buffs || []), 'def'].slice(-5),
        anim: 'buff'
      } : u));
      setBattleLog(prev => [...prev, `🛡️ ${actorName} invokes ${translatedSkillName}! Self DEF +15 & Guarding!`]);
      setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
    }
    else if (skillName === "Kamakura Law") {
      const healAmt = Math.max(40, Math.floor(liveAttacker.maxHp * 0.35));
      updateUnitsSync(prev => prev.map(u => u.id === liveAttacker.id ? {
        ...u,
        currentHp: Math.min(u.maxHp, u.currentHp + healAmt),
        def: u.def + 6,
        buffs: [...(u.buffs || []), 'def'].slice(-5),
        anim: 'heal'
      } : u));
      setBattleLog(prev => [...prev, `💚 ${actorName} invokes ${translatedSkillName}! Heals ${healAmt} HP & DEF +6!`]);
      setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
    }

    // --- HEALING SKILLS ---
    else if (skillName === "Supply Lines") {
      updateUnitsSync(prev => prev.map(u => {
        if (u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0) {
          const healAmt = Math.max(30, Math.floor(u.maxHp * 0.30));
          return { ...u, currentHp: Math.min(u.maxHp, u.currentHp + healAmt), anim: 'heal' };
        }
        return u;
      }));
      setBattleLog(prev => [...prev, `💚 ${actorName} deploys ${translatedSkillName}! Party vitality restored!`]);
      setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
    }
    else if (skillName === "Mother's Love") {
      const allyTarget = target && target.isPlayer === liveAttacker.isPlayer && !target.isDead
        ? target
        : unitsRef.current
            .filter(u => u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0)
            .sort((a, b) => (a.currentHp / a.maxHp) - (b.currentHp / b.maxHp))[0];
      if (allyTarget) {
        const healAmt = Math.max(60, Math.floor(allyTarget.maxHp * 0.55));
        updateUnitsSync(prev => prev.map(u => u.id === allyTarget.id ? {
          ...u,
          currentHp: Math.min(u.maxHp, u.currentHp + healAmt),
          anim: 'heal'
        } : u));
        setBattleLog(prev => [...prev, `💚 ${actorName} casts ${translatedSkillName} on ${allyTarget.name} (+${healAmt} HP)!`]);
        setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
      }
    }
    else if (skillName === "Wabi-Sabi") {
      updateUnitsSync(prev => prev.map(u => {
        if (u.isPlayer === liveAttacker.isPlayer && !u.isDead && u.currentHp > 0) {
          const healAmt = Math.max(25, Math.floor(u.maxHp * 0.25));
          return {
            ...u,
            currentHp: Math.min(u.maxHp, u.currentHp + healAmt),
            currentMp: Math.min(u.maxMp || 100, (u.currentMp || 0) + 15),
            anim: 'heal'
          };
        }
        return u;
      }));
      setBattleLog(prev => [...prev, `🍵 ${actorName} serves ${translatedSkillName}! Party restores HP & +15 MP!`]);
      setTimeout(() => updateUnitsSync(prev => prev.map(u => ({ ...u, anim: null }))), 500);
    }

    // --- FALLBACK GENERIC SKILL ---
    else if (target) {
      triggerAnim(target.id, 'slash');
      const calc = calculateDamage(liveAttacker, target, unitsRef.current, { multiplier: 1.5, isSkill: true });
      const res = applyDamage(target.id, calc.damage, calc.isCrit, liveAttacker.id);
      setBattleLog(prev => [...prev, `✨ ${actorName} uses ${translatedSkillName} on ${target.name} for ${res.damage} DMG!`]);
    }
  }, [language, unitsRef, updateUnitsSync, updateTurnQueueSync, triggerAnim, applyDamage, setBattleLog]);

  // Execute Skill Wrapper
  const executeSkill = useCallback((attacker, skill, targets) => {
    setProcessing(true);
    try {
      triggerAnim(attacker.id, 'buff');
      triggerSound('skill');
    } catch (e) {
      console.error("Error in skill start effect:", e);
    }

    setTimeout(() => {
      try {
        executeSkillEffect(attacker, skill, targets);
      } catch (err) {
        console.error("Error in executeSkill:", err);
      } finally {
        setTimeout(() => {
          nextTurn();
        }, 550);
      }
    }, 300);
  }, [setProcessing, triggerAnim, executeSkillEffect, nextTurn]);

  // Smart AI Logic (used for enemy team AND Auto-Battle)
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

    // 1. Check Healing Skills (smart: only cast when someone is injured!)
    if (canUseSkill && ["Supply Lines", "Mother's Love", "Wabi-Sabi", "Kamakura Law"].includes(actor.skillName)) {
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

    // 2. Check AoE / Buff / Offensive Skills
    if (canUseSkill && !["Supply Lines", "Mother's Love", "Wabi-Sabi", "Kamakura Law"].includes(actor.skillName)) {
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
        // Single-target offensive skill (bypasses Sentinel taunt; prefer high-threat or finishable target)
        const sortedOpponents = [...opponents].sort((a, b) => a.currentHp - b.currentHp);
        const skillTarget = Math.random() < 0.65 ? sortedOpponents[0] : opponents[Math.floor(Math.random() * opponents.length)];
        executeSkill(actor, skillObj, [skillTarget]);
        return;
      }
    }

    // 3. Basic Attack (must respect active enemy Sentinel taunt)
    const enemySentinel = opponents.find(u => u.isSentinel);
    let target;
    if (enemySentinel) {
      target = enemySentinel;
    } else {
      const sortedOpponents = [...opponents].sort((a, b) => a.currentHp - b.currentHp);
      target = Math.random() < 0.6 ? sortedOpponents[0] : opponents[Math.floor(Math.random() * opponents.length)];
    }

    executeAttack(actor, target);
  }, [unitsRef, nextTurn, executeAttack, executeSkill]);

  // Manual Player Action Handler
  const handleAction = useCallback((type, targetId, _units, currentActorId) => {
    if (type === 'instant_win') {
      setBattleLog(prev => [...prev, "⚡ Force Victory triggered!"]);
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
      const actorName = actor.mbti ? getHeroName(actor.mbti, language) : actor.name;
      if (canSentinel) {
        setBattleLog(prev => [...prev, `🛡️ ${actorName} enters SENTINEL STANCE! (Taunting enemy attacks, +15 MP)`]);
      } else {
        setBattleLog(prev => [...prev, `🛡️ ${actorName} takes a defensive stance. (+15 MP)`]);
      }
      setTimeout(nextTurn, 500);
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
