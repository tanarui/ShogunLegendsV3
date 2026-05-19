

import { useCallback, useEffect } from 'react';
import { calculateDamage, triggerSound } from '../utils/battleUtils';
import { CHARACTERS } from '../data/gameData.js';
import { t } from '../modules/translations.js';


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
  setTurnToken
}) => {

  // Visual effects trigger
  const triggerAnim = useCallback((id, type) => {
    setUnits(prev => prev.map(u => u.id === id ? { ...u, anim: type } : u));
    setTimeout(() => {
      setUnits(prev => prev.map(u => u.id === id ? { ...u, anim: null } : u));
    }, 500);
  }, [setUnits]);

  // Apply damage logic
  const applyDamage = useCallback((targetId, amount, isCrit, type = 'physical') => {
    let target = unitsRef.current.find(u => u.id === targetId);
    if (!target || target.isDead) return;

    // Apply shield mitigation
    let actualDamage = amount;
    let newShield = target.shield || 0;
    let newHp = target.currentHp;
    let shieldAbsorbed = false;
    let shieldBroke = false;

    if (newShield > 0) {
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

    // Apply damage to HP
    newHp = Math.max(0, newHp - actualDamage);
    const isDead = newHp <= 0;

    if (shieldAbsorbed) {
      setBattleLog(prev => [...prev, `${target.name}'s shield absorbed the damage!`]);
    } else if (shieldBroke) {
      setBattleLog(prev => [...prev, `${target.name}'s shield broke!`]);
    }

    // Update stats
    setUnits(prev => prev.map(u => u.id === targetId ? { ...u, currentHp: newHp, shield: newShield, isDead: isDead || u.isDead } : u));

    if (isDead) {
      setBattleLog(prev => [...prev, `💀 ${target.name} is defeated!`]);

      // Remove from turn queue
      setTurnQueue(prev => prev.filter(id => id !== targetId));
    }

    if (amount > 0) setScreenShake(true);
    setTimeout(() => setScreenShake(false), 300);

  }, [unitsRef, setUnits, setBattleLog, setScreenShake, setTurnQueue]);

  // Next turn logic
  const nextTurn = useCallback(() => {
    // Check win/loss
    const alivePlayers = unitsRef.current.filter(u => u.isPlayer && !u.isDead);
    const aliveEnemies = unitsRef.current.filter(u => !u.isPlayer && !u.isDead);

    if (aliveEnemies.length === 0) {
      setPhase('victory');
      return;
    }
    if (alivePlayers.length === 0) {
      setPhase('defeat');
      return;
    }

    let nextQueue = [...turnQueueRef.current];
    if (nextQueue.length === 0) {
      // New round
      nextQueue = unitsRef.current.filter(u => !u.isDead).sort((a, b) => b.spd - a.spd).map(u => u.id);
      setBattleStats(prev => ({ ...prev, turns: prev.turns + 1 }));

      // Reduce cooldowns, regenerate energy, process DoTs
      setUnits(prev => prev.map(u => {
        if (u.isDead) return u;
        let newHp = u.currentHp;

        // Regen
        if (u.regen > 0) {
          newHp = Math.min(u.hp, u.currentHp + Math.floor(u.hp * 0.1));
        }

        // Burn/Poison (simple implementation)
        // ...

        return {
          ...u,
          currentHp: newHp,
          cooldowns: Object.fromEntries(Object.entries(u.cooldowns || {}).map(([k, v]) => [k, Math.max(0, v - 1)])),
          currentMp: Math.min(u.maxMp || 100, (u.currentMp || 0) + 10)
        };
      }));
    }

    // Get next actor
    const nextActorId = nextQueue.shift();
    setTurnQueue(nextQueue);
    setCurrentActorId(nextActorId);
    setProcessing(false);
    setSelectedAction(null);
    setTurnToken(prev => prev + 1); // Trigger effect in App.jsx

  }, [unitsRef, turnQueueRef, setPhase, setBattleStats, setUnits, setTurnQueue, setCurrentActorId, setProcessing, setSelectedAction, setTurnToken]);

  // Execute Attack
  const executeAttack = useCallback((attacker, target) => {
    setProcessing(true);
    setBattleLog(prev => [...prev, `⚔️ ${attacker.name} attacks ${target.name}!`]);
    triggerAnim(attacker.id, 'shake');
    triggerSound('attack');

    setTimeout(() => {
      try {
        triggerAnim(target.id, 'slash');
        const dmg = calculateDamage(attacker, target); // Returns { damage, isCrit }
        applyDamage(target.id, dmg.damage, dmg.isCrit);

        // Gain energy
        setUnits(prev => prev.map(u => u.id === attacker.id ? { ...u, currentMp: Math.min(u.maxMp || 100, (u.currentMp || 0) + 20), totalDmgDealt: (u.totalDmgDealt || 0) + dmg.damage } : u));
      } catch (err) {
        console.error("Error in executeAttack animation phase:", err);
      } finally {
        setTimeout(() => {
          nextTurn();
        }, 800);
      }
    }, 400);
  }, [setProcessing, setBattleLog, triggerAnim, applyDamage, setUnits, nextTurn]);

  // Execute Skill Effect
  const executeSkillEffect = useCallback((attacker, skill, targets) => {
    // Basic skill effect implementation
    // In a real game, this would efficiently dispatch effects based on Skill ID

    targets.forEach(target => {
      // Damage?
      let damage = 0;
      if (skill.power) {
        // Simple skill damage calc
        const baseDmg = (attacker.atk * (skill.power / 100)); // e.g. 150% ATK
        // Mitigation
        const mitigation = target.def / (target.def + 100);
        damage = Math.floor(baseDmg * (1 - mitigation));

        // Apply
        applyDamage(target.id, damage, false, 'skill');
      }

      // Status Effects?
      // Buffs?
      // Heals?
    });

    // Apply costs
    setUnits(prev => prev.map(u => u.id === attacker.id ? {
      ...u,
      currentMp: u.currentMp - (skill.cost || 0),
      cooldowns: { ...(u.cooldowns || {}), [skill.id || skill.name]: skill.cooldown || 0 },
      totalDmgDealt: u.totalDmgDealt // + damage total? (simpler to track in applyDamage actually, but we need to track it there)
    } : u));

  }, [applyDamage, setUnits]);

  // Execute Skill Wrapper
  const executeSkill = useCallback((attacker, skill, targets) => {
    setProcessing(true);
    setBattleLog(prev => [...prev, `✨ ${attacker.name} uses ${skill.name}!`]);
    triggerAnim(attacker.id, 'buff');
    triggerSound('skill');

    setTimeout(() => {
      try {
        targets.forEach(t => triggerAnim(t.id, 'slash'));
        executeSkillEffect(attacker, skill, targets);
      } catch (err) {
        console.error("Error in executeSkill animation phase:", err);
      } finally {
        setTimeout(() => {
          nextTurn();
        }, 1000);
      }
    }, 500);
  }, [setProcessing, setBattleLog, triggerAnim, executeSkillEffect, nextTurn]);


  // AI Logic
  const runAI = useCallback((actor, executeSkillCallback) => {
    if (actor.isDead) { // Should be filtered out by nextTurn, but safety first
      nextTurn();
      return;
    }

    // Simple AI: 
    // 1. Check if can use skill (energy + cooldown)
    // 2. Otherwise Attack random valid target

    const opponents = unitsRef.current.filter(u => u.isPlayer !== actor.isPlayer && !u.isDead);
    if (opponents.length === 0) {
      nextTurn();
      return;
    }

    // Try to find a skill
    // For now, let's just use basic attack 80% of time, skill 20% if ready
    // (This is a placeholder for better AI)
    const canUseSkill = actor.currentMp >= actor.skillCost;
    const useSkill = canUseSkill && Math.random() < 0.2;

    const target = opponents[Math.floor(Math.random() * opponents.length)];
    if (useSkill) {
      const skillObj = { id: actor.skillName, name: actor.skillName, cost: actor.skillCost, power: 150 };
      executeSkill(actor, skillObj, [target]);
    } else {
      executeAttack(actor, target);
    }

  }, [unitsRef, nextTurn, executeAttack, executeSkill]);

  const handleAction = useCallback((type, targetId, units, currentActorId) => {
    if (type === 'instant_win') {
      setBattleLog(prev => [...prev, "⚡ Force Victory triggered!"]);
      setPhase('victory');
      return;
    }

    const actor = unitsRef.current.find(u => u.id === currentActorId);
    if (!actor) return;

    if (type === 'defend') {
      setProcessing(true);
      setUnits(prev => prev.map(u => u.id === actor.id ? {
        ...u,
        isGuarding: true,
        currentMp: Math.min(u.maxMp || 100, (u.currentMp || 0) + 15)
      } : u));
      setBattleLog(prev => [...prev, `🛡️ ${actor.name} takes a defensive stance.`]);
      setTimeout(nextTurn, 600);
      return;
    }

    if (!targetId) { setSelectedAction(type); return; }

    const target = unitsRef.current.find(u => u.id === targetId);
    if (!target) return;

    if (type === 'attack') {
      executeAttack(actor, target);
    } else if (type === 'skill') {
      const skillObj = { id: actor.skillName, name: actor.skillName, cost: actor.skillCost, power: 150 };
      executeSkill(actor, skillObj, [target]);
    }
  }, [unitsRef, setBattleLog, setPhase, executeAttack, executeSkill, setUnits, setProcessing, setSelectedAction, nextTurn]);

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
