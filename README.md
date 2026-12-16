# Gridguard
Plain HTML, CSS and JavaScript with no build step. Press `~` for the sandbox.

**GitHub Pages:** upload the contents of this folder (not the folder itself) to a repository, then in Settings → Pages choose "Deploy from a branch", `main`, `/ (root)`.

**Local play:** run `python3 -m http.server` here and open http://localhost:8000. Opening `index.html` directly will not work, because browsers block loading the JSON files.

**Tests (optional):** `npm install`, then `npm test`.

Click a tile to build, a rock to clear it, a tower to upgrade or sell.

## Content schema (`data`)
Distances are in tiles, times in seconds, percents and chances are 0–1.

**towers.json**: `{id: {name, cost, stats, paths}}`. `paths` is a list of branches, each a list of `{name, cost, add}`. `add` values are summed onto `stats` (negative is allowed). Buying one branch locks the others.
Stats: `damage range cooldown aoeRadius slowPercent slowDuration stunChance stunDuration knockbackChance knockbackDistance dotDps dotDuration buffRange buffDamagePercent buffSpeedPercent`.
A tower with damage needs `range` and `cooldown`; an effect needs its duration or distance.

**enemies.json**: `{id: {name, hp, speed, bounty, leak, resist}}`. `leak` is lives lost. `resist` takes `damage slow stun knockback`.

**waves.json**: `startGold, lives, clearBonus, bonusPerWave, interestRate, interestCap, sellRefund`; `waves` is a list of waves, each a list of `{enemy, count, gap}`; `endless` has per-wave `hpGrowth, countGrowth, bountyGrowth`. After the last authored wave the list repeats with compounding growth.

**maps.json**: `{id: {name, tiles, waypoints, obstacleCost}}`. Tiles: `.` buildable, `P` path, `#` obstacle. `waypoints` are `[x,y]` from spawn to exit. The game loads `meadow`.

**assets.json**: `{entityId: {shape, color, image}}`. Shapes: `circle square triangle diamond`. Put a sprite in `sprites/` and set `"image": "sprites/name.png"`.

**Adding content:** a new tower or enemy needs a JSON entry and an assets entry. A new kind of effect needs code in `js/engine`.

Sandbox edits last until reload. Export downloads all five files' contents as one `balance.json`; copy sections back into `data`.
