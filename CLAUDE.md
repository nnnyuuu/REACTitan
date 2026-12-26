# Clash of Crowns
Two-player browser game (the owner and their dad), inspired by Titan. Goal: shorter and simpler, playable on phones. French by default, English switch.

## Files
- `index.html`: page and all CSS. React 18 UMD from cdnjs, no build step, no JSX (`h()` calls).
- `config.js`: `FIREBASE_URL` (public address). Empty = online play hidden, link sharing only.
- `game.js`: everything else, in order: data, map, movement, recruiting, battle, texts, art, sync, `App`.
- `art/<name>.svg`: bundled drawings. The owner may add `<name>.png` or `.jpg`, which win over the SVG. Never delete or overwrite those.
- `database.rules.json`: rules to paste in the Firebase console. Keep in step with `put()`/`connect()`.

## Rules: what must match Titan
Movement signs, one legion per land, forced split 4/4 on turn 1, must move one warband, split only before rolling, recruit chart and counts, creature power/skill, turn order (split, roll, move, fight, recruit), flee/concede, reinforcement on battle round 4, one angel summon per turn, points, 7 battle rounds, tower deployment, teleports.
## Rules: simplified on purpose, do not "fix"
- Small configurable map (19 or 37 lands), d4 or d6, warband limit, opening truce.
- No battle terrain hazards, bonuses or penalties (screen clutter, beginners).
- Teleport triggers on the highest face of the chosen die; its land range is the map size, not 6.
- Not done: negotiated settlements, limited creature supply. Angels won by points are added automatically.

## State
`g`: `p` active player, `ph` phase (0 split/roll, 1 move, 2 fight, 3 recruit), `t` turn, `w` warbands (`o` owner, `h` land index, `c` creatures, `m` moved, `r` recruited, `due` defender may recruit later, `sm` may summon), `b` battle or null. Every change goes through `act()`. If the shape changes, bump `v` in `fresh()` and `read()`, and the `clash6` storage key.

## Sync
Firebase Realtime Database over REST + EventSource, no SDK. One record at `games/<40 hex chars>` = `{r, s}`: revision and encoded game. Writes must be revision + 1, so a stale device cannot overwrite. The code lives only in the invite link and `localStorage.crownsLive`. NEVER put a code in the repo, logs or docs.

## Conventions
- All text through `tr(french, english)`, names through `FR`/`nm`.
- Check with `node --check game.js`, then play at 375 px wide. Serve over http to test (`npx serve`), and use two origins (localhost and 127.0.0.1) as two players.
- Art must be original: do not copy the published Titan artwork (public repo).
- Menu > debug mode shows all warbands and adds "auto-resolve" in battles.
