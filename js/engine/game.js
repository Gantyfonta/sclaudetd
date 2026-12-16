import * as L from './logic.js';
export class Game {
    data;
    map;
    gold;
    lives;
    wave = 0;
    active = false;
    towers = [];
    enemies = [];
    shots = [];
    cleared = new Set();
    queue = [];
    clock = 0;
    constructor(data, map = data.maps.meadow) {
        this.data = data;
        this.map = map;
        this.gold = data.waves.startGold;
        this.lives = data.waves.lives;
    }
    tile(x, y) { const c = this.map.tiles[y]?.[x]; return this.cleared.has(`${x},${y}`) ? '.' : c; }
    towerAt(x, y) { return this.towers.find(t => t.x === x && t.y === y); }
    pay(cost) { if (this.gold < cost)
        return false; this.gold -= cost; return true; }
    place(id, x, y) {
        const cost = this.data.towers[id].cost;
        if (this.tile(x, y) !== '.' || this.towerAt(x, y) || !this.pay(cost))
            return;
        this.towers.push({ id, x, y, branch: -1, level: 0, spent: cost, wait: 0, priority: 'First' });
    }
    clear(x, y) { if (this.tile(x, y) === '#' && this.pay(this.map.obstacleCost))
        this.cleared.add(`${x},${y}`); }
    upgrade(t, branch) {
        const up = this.data.towers[t.id].paths[branch][t.level];
        if (!up || (t.branch >= 0 && t.branch !== branch) || !this.pay(up.cost))
            return;
        t.branch = branch;
        t.level++;
        t.spent += up.cost;
    }
    sell(t) { this.gold += L.sellValue(t.spent, this.data.waves.sellRefund); this.towers = this.towers.filter(o => o !== t); }
    own(t) {
        const def = this.data.towers[t.id], s = { ...def.stats };
        for (const up of def.paths[t.branch]?.slice(0, t.level) ?? [])
            for (const [k, v] of Object.entries(up.add))
                s[k] = (s[k] ?? 0) + v;
        return s;
    }
    /** Own stats plus the strongest nearby buff of each kind (buffs do not stack). */
    stats(t) {
        const s = this.own(t);
        let dmg = 0, spd = 0;
        for (const o of this.towers) {
            const b = this.own(o);
            if (o !== t && b.buffRange && Math.hypot(o.x - t.x, o.y - t.y) <= b.buffRange) {
                dmg = Math.max(dmg, b.buffDamagePercent ?? 0);
                spd = Math.max(spd, b.buffSpeedPercent ?? 0);
            }
        }
        if (s.damage)
            s.damage *= 1 + dmg;
        if (s.cooldown)
            s.cooldown /= 1 + spd;
        return s;
    }
    spawn(id, hpMult = 1, bountyMult = 1) {
        const d = this.data.enemies[id], [x, y] = this.map.waypoints[0], hp = d.hp * hpMult;
        this.enemies.push({ id, hp, max: hp, dist: 0, x, y, bounty: Math.round(d.bounty * bountyMult), status: L.newStatus() });
    }
    startWave() {
        if (this.active || this.lives <= 0)
            return;
        const spec = L.waveSpec(this.data.waves, ++this.wave);
        let at = 0;
        this.queue = spec.groups.flatMap(g => Array.from({ length: g.count }, () => ({ id: g.enemy, at: (at += g.gap), hp: spec.hpMult, bounty: spec.bountyMult })));
        this.clock = 0;
        this.active = true;
    }
    skipWave() { if (!this.active)
        this.wave++;
    else {
        this.queue = [];
        this.enemies = [];
        this.shots = [];
    } }
    hit(target, s) {
        const splash = s.aoeRadius ? this.enemies.filter(e => Math.hypot(e.x - target.x, e.y - target.y) <= s.aoeRadius) : [target];
        for (const e of splash) {
            const r = this.data.enemies[e.id].resist;
            e.hp -= s.damage * (1 - (r.damage ?? 0));
            L.applyStatus(e.status, s, r);
            if (Math.random() < (s.knockbackChance ?? 0))
                e.dist = Math.max(0, e.dist - s.knockbackDistance * (1 - (r.knockback ?? 0)));
        }
    }
    update(dt) {
        if (this.lives <= 0)
            return;
        this.clock += dt;
        while (this.queue[0]?.at <= this.clock) {
            const q = this.queue.shift();
            this.spawn(q.id, q.hp, q.bounty);
        }
        const end = L.pathLength(this.map.waypoints);
        for (const e of this.enemies) {
            const { damage, speed } = L.tickStatus(e.status, dt);
            e.hp -= damage;
            e.dist += this.data.enemies[e.id].speed * speed * dt;
            [e.x, e.y] = L.positionAt(this.map.waypoints, e.dist);
        }
        for (const t of this.towers) {
            const s = this.stats(t);
            t.wait -= dt;
            if (!s.damage || t.wait > 0)
                continue;
            const target = L.pickTarget(this.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - t.x, e.y - t.y) <= s.range), t.priority, t.x, t.y);
            if (target) {
                this.shots.push({ x: t.x, y: t.y, target, stats: s });
                t.wait = s.cooldown;
            }
        }
        this.shots = this.shots.filter(p => {
            const dx = p.target.x - p.x, dy = p.target.y - p.y, d = Math.hypot(dx, dy), step = 9 * dt;
            if (d <= step) {
                this.hit(p.target, p.stats);
                return false;
            }
            p.x += dx / d * step;
            p.y += dy / d * step;
            return true;
        });
        this.enemies = this.enemies.filter(e => {
            if (e.hp <= 0) {
                this.gold += e.bounty;
                return false;
            }
            if (e.dist >= end) {
                this.lives -= this.data.enemies[e.id].leak;
                return false;
            }
            return true;
        });
        if (this.active && !this.queue.length && !this.enemies.length) {
            this.active = false;
            this.shots = [];
            if (this.lives > 0)
                this.gold += L.clearReward(this.gold, this.wave, this.data.waves);
        }
    }
}
