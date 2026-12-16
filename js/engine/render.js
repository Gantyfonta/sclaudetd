export const TILE = 64;
const images = {};
export function draw(c, g, selected) {
    const mid = (v) => (v + 0.5) * TILE;
    const sprite = (id, x, y, r) => {
        const a = g.data.assets[id] ?? { shape: 'circle', color: '#fff' };
        if (a.image) {
            const img = images[a.image] ??= Object.assign(new Image(), { src: a.image });
            if (img.complete && img.naturalWidth)
                return c.drawImage(img, x - r, y - r, r * 2, r * 2);
        }
        c.fillStyle = a.color;
        c.beginPath();
        if (a.shape === 'circle')
            c.arc(x, y, r, 0, 7);
        else if (a.shape === 'square')
            c.rect(x - r, y - r, r * 2, r * 2);
        else {
            c.moveTo(x, y - r);
            c.lineTo(x + r, a.shape === 'diamond' ? y : y + r);
            if (a.shape === 'diamond')
                c.lineTo(x, y + r);
            c.lineTo(x - r, a.shape === 'diamond' ? y : y + r);
        }
        c.fill();
    };
    g.map.tiles.forEach((row, y) => [...row].forEach((_, x) => {
        const t = g.tile(x, y);
        c.fillStyle = t === 'P' ? '#d9bd85' : (x + y) % 2 ? '#5f9a63' : '#66a36a';
        c.fillRect(x * TILE, y * TILE, TILE, TILE);
        if (t === '#') {
            c.fillStyle = '#6d7378';
            c.beginPath();
            c.arc(mid(x), mid(y), 22, 0, 7);
            c.fill();
        }
    }));
    for (const t of g.towers) {
        sprite(t.id, mid(t.x), mid(t.y), 22);
        c.fillStyle = '#fff';
        c.fillRect(t.x * TILE + 8, t.y * TILE + 54, t.level * 12, 4);
    }
    for (const e of g.enemies) {
        const x = mid(e.x), y = mid(e.y);
        sprite(e.id, x, y, 14);
        c.fillStyle = e.status.stunT > 0 ? '#ffe14d' : e.status.slow ? '#8fd8f0' : '#e0443a';
        c.fillRect(x - 16, y - 23, 32 * Math.max(0, e.hp / e.max), 4);
    }
    c.fillStyle = '#fff';
    for (const p of g.shots)
        c.fillRect(mid(p.x) - 3, mid(p.y) - 3, 6, 6);
    if (selected) {
        const s = g.stats(selected);
        c.strokeStyle = '#fff';
        c.beginPath();
        c.arc(mid(selected.x), mid(selected.y), (s.range ?? s.buffRange) * TILE, 0, 7);
        c.stroke();
    }
}
