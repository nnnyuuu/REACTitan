# REACTitan
Two-player browser game (the owner and their dad), inspired by Titan. Goal: shorter and simpler, playable on phones. French by default, English switch. The owner tests by hand: run automated checks only, unless asked.

## Layout
- `index.html`: start page, links to both versions. The owner will pick one later.
- `v1/`: first version, simple battles. Frozen: do not change unless asked.
- `v2/`: current version. Real battle boards, terrain effects, look based on the owner's own copy of the game.
- `config.js`: `FIREBASE_URL` (public address), shared by both.
- `database.rules.json`: rules pasted in the Firebase console. Keep in step with `put()`/`connect()`.
- Each version: `index.html` (page and CSS), `game.js` (everything else), `art/`. React 18 UMD from cdnjs, no build step, no JSX (`h()` calls).
- `art/<name>.svg`: bundled drawings. The owner may add `<name>.png` or `.jpg`, which win over the SVG. Never delete or overwrite those.

## Rules: what must match Titan
Movement signs, one legion per land, forced split 4/4 on turn 1, must move one warband, split only before rolling, recruit chart and counts, creature power/skill, turn order (split, roll, move, fight, recruit), flee/concede, reinforcement on battle round 4, one angel summon per turn, points, 7 battle rounds, tower deployment, teleports.
## Simplified on purpose, do not "fix"
- Small configurable map (19 or 37 lands), d4 or d6, warband limit, opening truce.
- Teleport triggers on the highest face of the chosen die; its land range is the map size, not 6.
- Not done: negotiated settlements, limited creature supply, choosing a higher strike number for carry-over. Angels won by points are added automatically.
- v1 has no terrain effects. v2 has them as a new-game option (`cfg.hz`), on by default.

## v2 battle boards
27 flat-top hexes, columns A-F, numbered from the top (`spot("C2")`). `BOARDS` was transcribed from photos of the real boards. Marks on a hex side belong to the higher hex. `odds()` returns the number to roll and dice for any strike. Shots may cross a marked side only if the shooter or target stands on its top; shading (elevation) is not modelled.

## State
`g`: `p` active player, `ph` phase (0 split/roll, 1 move, 2 fight, 3 recruit), `t` turn, `w` warbands (`o` owner, `h` land index, `c` creatures, `m` moved, `from` approach side, `r` recruited, `due` defender may recruit later, `sm` may summon), `b` battle or null. Every change goes through `act()`. If the shape changes, bump `v` in `fresh()` and `read()`, and the storage key. v1 and v2 use different storage keys because they share a domain.

## Sync
Firebase Realtime Database over REST + EventSource, no SDK. One record at `games/<40 hex chars>` = `{r, s}`: revision and encoded game. Writes must be revision + 1, so a stale device cannot overwrite. The code lives only in the invite link and localStorage. NEVER put a code in the repo, logs or docs.

## Conventions
- All text through `tr(french, english)`, names through `FR`/`nm`.
- Check with `node --check v2/game.js`.
- Public repo: art must be original. Never commit photos, scans or crops of the published game.
- Menu > debug mode shows all warbands and adds "auto-resolve" in battles.

## Git workflow
- Never commit on or push to `main`: it is protected on GitHub. GitHub Pages publishes from it.
- Start from an up-to-date `main`, create `feature/<short-name>`, commit there. The owner opens and merges the pull request; never merge it for them.
- Commits use the repo-local placeholder author, so the owner's name and email stay private.
- Pages carry a `noindex` tag on purpose: the repo is public but should stay discreet.
