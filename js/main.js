import { Game } from './engine/game.js';
import { draw, TILE } from './engine/render.js';
const names = ['towers', 'enemies', 'waves', 'maps', 'assets'];
const loaded = await Promise.all(names.map(async (n) => (await fetch(`data/${n}.json`)).json()));
let data = Object.fromEntries(names.map((n, i) => [n, loaded[i]]));
let game = new Game(data), build = 'bolt', speed = 1, selected, shown = '';
const $ = (s) => document.querySelector(s);
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
function resize() { canvas.width = game.map.tiles[0].length * TILE; canvas.height = game.map.tiles.length * TILE; }
function button(parent, label, fn, on = false, off = false) {
    const b = parent.appendChild(document.createElement('button'));
    b.textContent = label;
    b.className = on ? 'on' : '';
    b.disabled = off;
    b.onclick = () => { fn(); hud(true); };
}
function hud(force = false) {
    $('#stats').textContent = game.lives <= 0 ? `Defeated on wave ${game.wave}. Reload to retry.` : `Gold ${game.gold} · Lives ${game.lives} · Wave ${game.wave}`;
    const key = [game.gold, game.active, selected?.level, selected?.priority, build, speed].join();
    if (!force && key === shown)
        return;
    shown = key;
    const bar = $('#bar'), panel = $('#panel');
    bar.innerHTML = panel.innerHTML = '';
    for (const [id, d] of Object.entries(data.towers))
        button(bar, `${d.name} ${d.cost}`, () => { build = id; selected = undefined; }, build === id);
    bar.appendChild(document.createElement('hr'));
    button(bar, 'Start wave', () => game.startWave(), false, game.active);
    for (const n of [1, 2, 3])
        button(bar, `${n}x`, () => speed = n, speed === n);
    const t = selected;
    if (!t)
        return;
    const def = data.towers[t.id];
    panel.appendChild(document.createElement('pre')).textContent = def.name + '\n' + Object.entries(game.stats(t)).map(([k, v]) => `${k}: ${+v.toFixed(2)}`).join('\n');
    def.paths.forEach((path, i) => {
        const up = path[t.level];
        if (up && (t.branch < 0 || t.branch === i))
            button(panel, `${up.name} ${up.cost}`, () => game.upgrade(t, i), false, game.gold < up.cost);
    });
    for (const p of ['First', 'Last', 'Strong', 'Close'])
        button(panel, p, () => t.priority = p, t.priority === p);
    button(panel, `Sell ${Math.floor(t.spent * data.waves.sellRefund)}`, () => { game.sell(t); selected = undefined; });
}
canvas.onclick = ev => {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor((ev.clientX - r.left) / r.width * canvas.width / TILE), y = Math.floor((ev.clientY - r.top) / r.height * canvas.height / TILE);
    selected = game.towerAt(x, y);
    if (!selected) {
        if (game.tile(x, y) === '#')
            game.clear(x, y);
        else
            game.place(build, x, y);
    }
    hud(true);
};
function sandbox() {
    const dev = $('#dev');
    button(dev, '+1000 gold', () => game.gold += 1000);
    button(dev, 'Skip wave', () => game.skipWave());
    for (const id of Object.keys(data.enemies))
        button(dev, `Spawn ${id}`, () => { game.spawn(id); game.active = true; });
    const box = document.createElement('textarea');
    box.value = JSON.stringify(data, null, 1);
    button(dev, 'Apply JSON and restart', () => {
        try {
            const next = JSON.parse(box.value), g = new Game(next);
            data = next;
            game = g;
            selected = undefined;
            build = Object.keys(data.towers)[0];
            resize();
        }
        catch (e) {
            alert(`Could not apply: ${e}`);
        }
    });
    button(dev, 'Export JSON', () => {
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([box.value])), download: 'balance.json' });
        a.click();
        URL.revokeObjectURL(a.href);
    });
    dev.appendChild(box);
}
addEventListener('keydown', e => { if (e.code === 'Backquote' && !(e.target instanceof HTMLTextAreaElement))
    $('#dev').hidden = !$('#dev').hidden; });
let last = performance.now();
function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (let i = 0; i < speed; i++)
        game.update(dt);
    if (selected && !game.towers.includes(selected))
        selected = undefined;
    draw(ctx, game, selected);
    hud();
    requestAnimationFrame(frame);
}
resize();
sandbox();
hud(true);
requestAnimationFrame(frame);
