
// Defense Module - Handles border raid & invasion resolution using Captain Level

export const resolveInvasion = (conquest, enemyLevel = 2) => {
    const captainLevel = conquest?.captainLevel || 1;
    const stabilityBonus = (conquest?.stability ?? 100) >= 60 ? 0.10 : ((conquest?.stability ?? 100) < 30 ? -0.15 : 0);

    // Base 50% + 8% per level advantage + stability bonus
    const levelDiff = captainLevel - enemyLevel;
    let winChance = 0.5 + (levelDiff * 0.08) + stabilityBonus;

    // Clamp between 15% and 95%
    winChance = Math.max(0.15, Math.min(0.95, winChance));

    const roll = Math.random();
    const isWin = roll < winChance;

    return {
        isWin,
        winChance,
        roll,
        rewards: isWin ? { gold: 25 + captainLevel * 5, captainExp: 10 } : null,
        penalty: !isWin ? { stabilityLoss: 5 } : null
    };
};

export const getInvasionChance = (node, conquest) => {
    let chance = 0.25;
    if ((conquest?.stability ?? 100) < 50) chance += 0.15;
    if ((conquest?.stability ?? 100) < 20) chance += 0.20;
    return Math.min(0.8, chance);
};
