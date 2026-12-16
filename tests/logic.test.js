import { describe, expect, it } from 'vitest';
import * as L from '../js/engine/logic.js';
const cfg = { waves: [[{ enemy: 'a', count: 10, gap: 1 }]], endless: { hpGrowth: 1.5, countGrowth: 1.2, bountyGrowth: 1.1 } };
describe('rules', () => {
  it('scales endless waves', () => {
    expect(L.waveSpec(cfg, 1).hpMult).toBe(1);
    expect(L.waveSpec(cfg, 3).hpMult).toBe(2.25);
    expect(L.waveSpec(cfg, 2).groups[0].count).toBe(12);
  });
  it('does currency and sell math', () => {
    expect(L.sellValue(155, 0.7)).toBe(108);
    expect(L.clearReward(2000, 2, { clearBonus: 30, bonusPerWave: 5, interestRate: 0.05, interestCap: 50 })).toBe(90);
  });
  it('stacks statuses', () => {
    const s = L.newStatus();
    L.applyStatus(s, { slowPercent: 0.5, slowDuration: 2, dotDps: 4, dotDuration: 1 }, {});
    L.applyStatus(s, { slowPercent: 0.2, slowDuration: 9, dotDps: 6, dotDuration: 1 }, {});
    expect(s.slow).toBe(0.5);
    expect(L.tickStatus(s, 1)).toEqual({ damage: 10, speed: 0.5 });
  });
  it('completes a path', () => {
    const w = [[0, 0], [3, 0], [3, 4]];
    expect(L.pathLength(w)).toBe(7);
    expect(L.positionAt(w, 5)).toEqual([3, 2]);
    expect(L.positionAt(w, 99)).toEqual([3, 4]);
  });
});
