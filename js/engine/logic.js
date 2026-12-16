export function waveSpec(cfg, n) {
    const over = Math.max(0, n - cfg.waves.length);
    const base = cfg.waves[(n - 1) % cfg.waves.length];
    const e = cfg.endless;
    return {
        groups: base.map(g => ({ ...g, count: Math.round(g.count * e.countGrowth ** over) })),
        hpMult: e.hpGrowth ** over,
        bountyMult: e.bountyGrowth ** over,
    };
}
export const sellValue = (spent, rate) => Math.floor(spent * rate);
export const clearReward = (gold, wave, c) => c.clearBonus + c.bonusPerWave * wave + Math.min(c.interestCap, Math.floor(gold * c.interestRate));
export const newStatus = () => ({ slow: 0, slowT: 0, stunT: 0, dots: [] });
/** Slow: strongest wins. Stun: longest wins. DoT: stacks, max 5. */
export function applyStatus(s, a, resist, roll = Math.random()) {
    const slow = (a.slowPercent ?? 0) * (1 - (resist.slow ?? 0));
    if (slow > 0 && slow >= s.slow) {
        s.slow = Math.min(0.9, slow);
        s.slowT = a.slowDuration;
    }
    if (roll < (a.stunChance ?? 0) * (1 - (resist.stun ?? 0)))
        s.stunT = Math.max(s.stunT, a.stunDuration);
    if (a.dotDps && s.dots.length < 5)
        s.dots.push({ dps: a.dotDps, t: a.dotDuration });
}
/** Advances timers; returns DoT damage and the speed multiplier for this step. */
export function tickStatus(s, dt) {
    const speed = s.stunT > 0 ? 0 : 1 - s.slow;
    let damage = 0;
    for (const d of s.dots) {
        damage += d.dps * Math.min(dt, d.t);
        d.t -= dt;
    }
    s.dots = s.dots.filter(d => d.t > 0);
    s.stunT = Math.max(0, s.stunT - dt);
    s.slowT -= dt;
    if (s.slowT <= 0)
        s.slow = 0;
    return { damage, speed };
}
const seg = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const pathLength = (w) => w.slice(1).reduce((sum, p, i) => sum + seg(w[i], p), 0);
export function positionAt(w, d) {
    for (let i = 1; i < w.length; i++) {
        const len = seg(w[i - 1], w[i]);
        if (d <= len)
            return w[i].map((v, k) => w[i - 1][k] + (v - w[i - 1][k]) * Math.max(0, d) / len);
        d -= len;
    }
    return w[w.length - 1];
}
export function pickTarget(list, p, x, y) {
    const score = (e) => p === 'First' ? e.dist : p === 'Last' ? -e.dist : p === 'Strong' ? e.hp : -Math.hypot(e.x - x, e.y - y);
    return list.reduce((best, e) => !best || score(e) > score(best) ? e : best, undefined);
}
