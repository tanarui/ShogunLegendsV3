// Battle utilities - damage calculation and effects

// Calculate damage based on attacker and target stats
export const calculateDamage = (attacker, target) => {
    // Get effective stats
    const atkPower = attacker.atk || 0;
    const defPower = target.def || 0;

    // Base damage formula: ATK - (DEF / 2)
    // Minimum 1 damage
    const baseDamage = Math.max(1, atkPower - Math.floor(defPower / 2));

    // Critical hit chance (10% base)
    const critChance = 0.1;
    const isCrit = Math.random() < critChance;

    // Apply crit multiplier
    const finalDamage = isCrit ? Math.floor(baseDamage * 1.5) : baseDamage;

    return {
        damage: finalDamage,
        isCrit: isCrit
    };
};

// Trigger sound effects (stub for now - requires audio implementation)
export const triggerSound = (soundType) => {
    // Sound effects would be implemented here
    // For now, this is a no-op
    // Future implementation could use Web Audio API or HTML5 audio
    console.log(`Sound effect: ${soundType}`);
};
