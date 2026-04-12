export interface MasteryStats {
  xp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
  tier: string;
}

export function calculateMastery(totalFocusTimeHours: number, totalTasksCompleted: number): MasteryStats {
  // Base XP Calculation
  const xp = Math.floor((totalFocusTimeHours * 100) + (totalTasksCompleted * 50));
  
  // Leveling Curve: XP = 500 * (level - 1)^1.5
  // Inverse: Level = (XP / 500)^(1/1.5) + 1
  // We add a tiny epsilon to handle floating point precision errors (e.g. Math.pow(8, 2/3) = 3.9999999999999996)
  let level = Math.floor(Math.pow(xp / 500, 1 / 1.5) + 1e-9) + 1;
  if (xp < 500) level = 1;

  const getXpForLevel = (lvl: number) => {
    if (lvl <= 1) return 0;
    return Math.floor(500 * Math.pow(lvl - 1, 1.5));
  };

  const levelStart = getXpForLevel(level);
  const levelEnd = getXpForLevel(level + 1);
  const currentLevelXp = xp - levelStart;
  const nextLevelXp = levelEnd - levelStart;
  const progress = (currentLevelXp / nextLevelXp) * 100;

  // Tiers
  let tier = "Bronze";
  if (level >= 15) tier = "Platinum";
  else if (level >= 10) tier = "Gold";
  else if (level >= 5) tier = "Silver";

  return {
    xp,
    level,
    currentLevelXp,
    nextLevelXp,
    progress,
    tier
  };
}

export const MASTERY_COLORS: Record<string, string> = {
  Bronze: "#cd7f32",
  Silver: "#c0c0c0",
  Gold: "#ffd700",
  Platinum: "#e5e4e2"
};

export const TIERS = [
  { name: "Bronze Novice", minLevel: 1, color: "#cd7f32" },
  { name: "Silver Scholar", minLevel: 5, color: "#9ca3af" },
  { name: "Gold Master", minLevel: 10, color: "#fbbf24" },
  { name: "Platinum Legend", minLevel: 15, color: "#f8fafc" },
];
