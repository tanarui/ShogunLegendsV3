
// Defense Module - Handles invasion resolution

export const resolveInvasion = (conquest, enemyLevel) => {
    const difficultyFactor = 1.0;

    // Captain Level vs Enemy Level
    // Win Chance = CaptainLevel / (EnemyLevel * Difficulty)
    // 50 vs 50 => 100%? No, should be 50%.
    // Let's do: Base Chance 50% + (Diff * 2)%

    const levelDiff = conquest.captainLevel - enemyLevel;
    let winChance = 0.5 + (levelDiff * 0.02); // 2% per level diff

    // Clamp
    winChance = Math.max(0.1, Math.min(0.95, winChance));

    const roll = Math.random();
    const isWin = roll < winChance;

    return {
        isWin,
        winChance,
        roll,
        rewards: isWin ? { gold: 50, captainExp: 10 } : null,
        penalty: !isWin ? { status: 'hostile' } : null
    };
};

export const getInvasionChance = (node, conquest) => {
    // Base chance
    let chance = 0.05;

    // Modifiers?
    // Low stability increases chance?
    if (conquest.stability < 50) chance += 0.05;
    if (conquest.stability < 20) chance += 0.10;

    return chance;
};
