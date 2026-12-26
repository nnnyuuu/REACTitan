# REACTitan
Two-player browser game (the owner and their dad), inspired by Titan. Goal: shorter and simpler, playable on phones. French by default, English switch. The owner tests by hand: run automated checks only, unless asked.

## Layout
- `index.html`: choice between the versions. Invites go straight to theirs: `#g=` is v1, `#j=` is v2.
- `v1/`: the previous version, still playable and linking to v2 (home page and New Game popup), with three modes in the New Game popup (`MODES`). Real battle boards, terrain effects, look based on the owner's own copy of the game.
- `v2/`: the current version, phone first (see "Version 2"). `#g=` invites opened there are sent to `v1/`: keep that.
- `config.js`: `FIREBASE_URL` (public address), shared by all versions.
- `database.rules.json`: rules pasted in the Firebase console. Keep in step with `put()`/`connect()`.
- `v1/`: `index.html` (page and CSS), `game.js` (everything else), `art/`. React 18 UMD from cdnjs, no build step, no JSX (`h()` calls).
- `art/<name>.svg`: bundled drawings. The owner may add `<name>.png` or `.jpg`, which win over the SVG. Never delete or overwrite those.

## Version 2
Plain scripts sharing globals, loaded in this order: `rules.js` (pure rules, no screen), `bot.js`, `net.js` (saving, sync, picture pack), `text.js` (translations), `draw.js` (icons, tiles, map, battle board), `app.js` (screens). `style.css` for the look. The rule sections below apply to it too, except where this one says otherwise.
- Modes (`MODES`): `beginner` (19 lands, 6 per warband, battles resolved automatically: `quick`), `medium` (19 lands, 7 per warband, battles on the board, obstacles only), `advanced` (96 lands, all effects, screens of 900px and more only). In the first two, strikes back are automatic (`back`).
- Play online, or against the bot (`g.bot` = `{seat, level}`, 0 easy, 1 hard). `botStep()` plays one action. It must never read the creatures of the other player's warbands: it guesses from their size. It gets bolder with time so that games end.
- Storage: `titan2Bot`, `titan2Live`, `titan2Last`, `titan2Name`. State version: `VERSION` in `rules.js`.
- Splitting happens in a popup with two groups, "Restent" and "Partent" (v1 too). Every creature is shown on its own: no "×2" or "1|1" counters.
- After moving, a warband that gets no recruit is told why.
- Pictures: `v2/art/*.svg` by default. The owner's photos of the published game are in `v2/private/images.pack.js`, which is ignored by git and must stay so. It loads by itself on a local copy, and also holds the legion markers traced from the owner's sheet (red beasts, blue instruments; `SYM` emblems without the pack). To reach phones, the owner's computer (local copy) sends a reduced copy to the database under a secret key with its first online game: a phone gets it from the game it joins (`g.pk`) or a `#p=` link, then keeps it. No screen to manage pictures: only an "Images / Dessins" switch in the game menu, under the language one, shown when the device has them. Never put that key in the repo.

## Rules: what must match Titan
Movement signs, one legion per land, forced split 4/4 on turn 1 (`desktop`), must move one warband, split only before rolling, recruit chart and counts, creature power/skill, turn order (split, roll, move, fight, recruit), flee/concede, reinforcement on battle round 4, one angel summon per turn, points, 7 battle rounds, tower deployment, teleports.
## Simplified on purpose, do not "fix"
- Modes (`MODES`): `simple` (19 lands, no terrain effects, to learn), `mobile` (19 lands, 6 starting creatures, warbands of 5, 5 battle rounds, obstacles only), `desktop` ("Classique", the original 96 lands, warbands of 7, all terrain effects). All use a d6. Titan counts above apply to `desktop`.
- `simple` and `mobile` must be phone friendly. `desktop` is for computers only: hidden from the popup on small screens, full-width layout (`.app.wide`).
- Splitting (`cfg.lax`): `simple` and `mobile` have no split on turn 1, then only a full warband must split (`mustSplit()`). `desktop` keeps the forced 4/4.
- Entry side in battle (`from`) is one distinct side per neighbour, not checked against the printed board.
- No reroll: the owner sees it as cheating.
- Map size is configurable (19, 37 or 96 lands), also d4 or d6, warband limit, opening truce.
- Teleport triggers on the highest face of the chosen die. Tower range is 6 steps on the 96-land map, the map size on the small ones.
- Not done: negotiated settlements, limited creature supply, choosing a higher strike number for carry-over. Angels won by points are added automatically.
- Terrain effects are a new-game option (`cfg.hz`): 0 none, 1 all, 2 obstacles only (`shown()`).

## Original map (`cfg.size` 5)
`setWorld()` was transcribed from a picture of the real board; every terrain was checked against its colours. Land indexes: 0-5 towers, 6-11 inner ring (1000-6000), 12-53 middle track (1-42), 54-95 outer track (101-142). Outer track turns clockwise, middle track counterclockwise. Signs repeat every 60 degrees. `mid()` and `outline()` draw it.

## Battle boards
27 flat-top hexes, columns A-F, numbered from the top (`spot("C2")`). `BOARDS` was transcribed from photos of the real boards. Marks on a hex side belong to the higher hex. `odds()` returns the number to roll and dice for any strike. Shots may cross a marked side only if the shooter or target stands on its top; shading (elevation) is not modelled.

## State
`g`: `p` active player, `ph` phase (0 split/roll, 1 move, 2 fight, 3 recruit), `t` turn, `w` warbands (`o` owner, `h` land index, `c` creatures, `m` moved, `from` approach side, `r` recruited, `due` defender may recruit later, `sm` may summon, `raw` starting warband not split yet), `b` battle or null. Every change goes through `act()`. If the shape changes, bump `v` in `fresh()` and `read()`, and the storage key. Versions share a domain, so v2 must use its own storage keys. `idle` marks the placeholder game behind the home page; it is never saved.

## Sync
Firebase Realtime Database over REST + EventSource, no SDK. One record at `games/<40 hex chars>` = `{r, s}`: revision and encoded game. Writes must be revision + 1, so a stale device cannot overwrite. The code lives only in the invite link and localStorage. NEVER put a code in the repo, logs or docs.

## Home page (v1)
Games are online only, one device or browser tab per player, so nobody sees the other's warbands. An ongoing game opens directly. Otherwise: New Game (popup with mode, names, options) and Join (paste a link). The invite link is needed once; a new game against the same opponent reuses it. Each tab keeps its seat in sessionStorage, so two tabs can test a game.

The v2 home page has only: start a game (online), play against the bot, continue. No "join" button: joining is opening the invite link. No link to v1 or pictures.

A game given up (`g.quit`, both versions) is closed for good: both devices forget its code, no "continue" and no rematch on the same link, and opening the link only says who gave up.

## Menu
Creature guide, recruiting guide (v2 adds how to play), copy link, separator, home, give up, FR/EN as small text. Keep that order. Pictures are always on.

## Look
- French word for a warband is "compagnie". Each has a medieval emblem (`SYM`, SVG paths): no hearts or card suits. Buttons acting on a warband show its emblem (`tbtn`).
- Map stays uncluttered: no creature count on warbands (tap one, even an enemy's, to see it), no highlighted arrows.
- Backgrounds are dark red/black, not brown. Text panels are black on white.

## Conventions
- All text through `tr(french, english)`, names through `FR`/`nm`.
- Check with `node --check` on `v1/game.js` and `v2/*.js`.
- Public repo: art must be original. Never commit photos, scans or crops of the published game.
- Debug (v1): open `v1/index.html?debug` to show all warbands and add "auto-resolve" in battles.

## Git workflow
- Work locally: commit on the feature branch, but push and prepare a pull request only when the owner says so.
- Never commit on or push to `main`: it is protected on GitHub. GitHub Pages publishes from it.
- Start from an up-to-date `main`, create `feature/<short-name>`, commit there. The owner opens and merges the pull request; never merge it for them.
- Commits use the repo-local placeholder author, so the owner's name and email stay private.
- Pages carry a `noindex` tag on purpose: the repo is public but should stay discreet.
