import { describe, it, expect } from 'vitest';
import { calculateMastery } from './mastery';

describe('calculateMastery', () => {
  describe('XP Calculation', () => {
    it('should calculate 0 XP for 0 focus hours and 0 tasks', () => {
      const stats = calculateMastery(0, 0);
      expect(stats.xp).toBe(0);
      expect(stats.level).toBe(1);
      expect(stats.tier).toBe('Bronze');
    });

    it('should correctly calculate XP from focus hours', () => {
      // 1 hour = 100 XP
      const stats = calculateMastery(1, 0);
      expect(stats.xp).toBe(100);
    });

    it('should correctly calculate XP from tasks completed', () => {
      // 1 task = 50 XP
      const stats = calculateMastery(0, 1);
      expect(stats.xp).toBe(50);
    });

    it('should correctly calculate combined XP', () => {
      // 2 hours (200) + 3 tasks (150) = 350 XP
      const stats = calculateMastery(2, 3);
      expect(stats.xp).toBe(350);
    });

    it('should truncate decimal values using Math.floor', () => {
      // 1.5 hours (150) + 0 tasks = 150 XP
      const stats = calculateMastery(1.5, 0);
      expect(stats.xp).toBe(150);
    });
  });

  describe('Level Calculation', () => {
    it('should be level 1 for xp < 500', () => {
      expect(calculateMastery(4.9, 0).level).toBe(1); // 490 xp
    });

    it('should be level 2 at exactly 500 xp', () => {
      // XP = 500 * (level - 1)^1.5 -> level 2 = 500
      expect(calculateMastery(5, 0).level).toBe(2); // 500 xp
    });

    it('should correctly calculate higher levels based on the curve', () => {
      // Level 3: 500 * (3 - 1)^1.5 = 500 * 2^1.5 ≈ 1414.21
      expect(calculateMastery(14.14, 0).level).toBe(2); // 1414 xp -> barely misses level 3
      expect(calculateMastery(14.15, 0).level).toBe(3); // 1415 xp -> enough for level 3

      // Level 5: 500 * (5 - 1)^1.5 = 500 * 4^1.5 = 500 * 8 = 4000
      expect(calculateMastery(40, 0).level).toBe(5); // 4000 xp
    });
  });

  describe('Tier Assignment', () => {
    it('should assign Bronze tier for levels < 5', () => {
      const stats = calculateMastery(5, 0); // Level 2 (500 xp)
      expect(stats.level).toBe(2);
      expect(stats.tier).toBe('Bronze');
    });

    it('should assign Silver tier for levels 5 to 9', () => {
      const stats = calculateMastery(40, 0); // Level 5 (4000 xp)
      expect(stats.level).toBe(5);
      expect(stats.tier).toBe('Silver');

      // Level 9: 500 * (9-1)^1.5 = 500 * 8^1.5 ≈ 11313.7
      const stats9 = calculateMastery(113.14, 0); // 11314 xp
      expect(stats9.level).toBe(9);
      expect(stats9.tier).toBe('Silver');
    });

    it('should assign Gold tier for levels 10 to 14', () => {
      // Level 10: 500 * (10-1)^1.5 = 500 * 9^1.5 = 500 * 27 = 13500
      const stats = calculateMastery(135, 0); // Level 10 (13500 xp)
      expect(stats.level).toBe(10);
      expect(stats.tier).toBe('Gold');

      // Level 14: 500 * (14-1)^1.5 = 500 * 13^1.5 ≈ 23436.08
      const stats14 = calculateMastery(234.37, 0); // 23437 xp
      expect(stats14.level).toBe(14);
      expect(stats14.tier).toBe('Gold');
    });

    it('should assign Platinum tier for levels >= 15', () => {
      // Level 15: 500 * (15-1)^1.5 = 500 * 14^1.5 ≈ 26191.6
      const stats = calculateMastery(261.92, 0); // Level 15 (26192 xp)
      expect(stats.level).toBe(15);
      expect(stats.tier).toBe('Platinum');

      // Much higher level
      const statsHigh = calculateMastery(1000, 0);
      expect(statsHigh.level).toBeGreaterThan(15);
      expect(statsHigh.tier).toBe('Platinum');
    });
  });

  describe('Progress Tracking', () => {
    it('should calculate accurate progress for level 1', () => {
      const stats = calculateMastery(2.5, 0); // 250 xp
      // Level 1 start = 0, Level 2 start = 500
      expect(stats.currentLevelXp).toBe(250);
      expect(stats.nextLevelXp).toBe(500); // 500 - 0
      expect(stats.progress).toBe(50); // 250 / 500 * 100
    });

    it('should calculate accurate progress for intermediate levels', () => {
      // We want to test level 2 progress
      // Level 2 start = 500
      // Level 3 start = 500 * 2^1.5 = 1414
      // Let's aim for ~957 xp which is halfway (500 + 457)
      const stats = calculateMastery(9.57, 0); // 957 xp

      expect(stats.level).toBe(2);
      expect(stats.currentLevelXp).toBe(957 - 500); // 457
      expect(stats.nextLevelXp).toBe(1414 - 500); // 914
      expect(stats.progress).toBe((457 / 914) * 100); // exactly 50
    });
  });
});
