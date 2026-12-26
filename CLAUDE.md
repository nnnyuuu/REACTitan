# REACTitan
Two-player browser game (the owner and their dad), inspired by Titan. Goal: shorter and simpler, playable on phones. French by default, English switch. The owner tests by hand: run automated checks only, unless asked.

## Layout
- The game is at the root: `index.html`, the scripts below, `style.css`, `art/`. There is only one version: no version folders or names.
- `404.html`: opens the game, keeping the invite code after `#`. It catches links made when the game was in a subfolder: keep it.
- `config.js`: `FIREBASE_URL` and `SITE_URL` (public addresses).
- `database.rules.json`: rules pasted in the Firebase console. Keep in step with `put()`/`connect()`.
- React 18 UMD from cdnjs, no build step, no JSX (`h()` calls).

## The game
Plain scripts sharing globals, loaded in this order: `rules.js` (pure rules, no screen), `bot.js`, `net.js` (saving, sync, picture pack), `text.js` (translations), `draw.js` (icons, tiles, map, battle board), `tuto.js` (tutorial), `app.js` (screens). `style.css` for the look.
- Modes (`MODES`): `beginner` (27 lands, 6 per warband, battles on the board without obstacles, 5 rounds), `medium` (27 lands, 7 per warband, battles on the board, obstacles only), `advanced` (96 lands, all effects, screens of 900px and more only). Battles are always played by hand, in every mode: never resolve them automatically. Strikes back come once all the attacks of a player are done, as in Titan; automatic or by hand (`cfg.back`), chosen for each new game.
- Play online, or against the bot (`g.bot` = `{seat, level}`, 0 easy, 1 hard). `botStep()` plays one action. It splits its full warbands, in `advanced` too, up to `BANDS` warbands: without that they stay full, recruit nothing, and games hardly end. `FEAR` is the weight of danger on the map. It flees only hopeless battles: fleeing more often made it lose more games. It must never read the creatures of the other player's warbands: it guesses from their size. It gets bolder with time so that games end.
- Two bots (`g.bot.both`, a switch in the popup of the bot game): for the owner's tests. Both seats are played, every action is delayed, seen from seat 0. Same popups as any game, but nobody taps: the dice roll by themselves and the popups follow the closing time of the settings; no turn summary.
- Tutorial (`tuto.js`): session type `tuto`, never saved. The real rules and screens with chosen dice (`tutoDice`: the player always wins the battle), a scripted bot (`tutoFoe` in battle), and `Coach`: a magenta frame and a bubble that block every other tap except the menu. `tutoPlace` keeps the bubble off its target and off the panel it talks about. Tall windows and the battle use a popup with OK first (`first`, `free`); in the battle the player then plays alone. A lost battle starts again. A change to the maps, rules or button classes can break it: play it through again. It covers the game only, not the settings. Round 1: what is on the screen, the help buttons, a first move. Round 2: latest actions, splitting, entering a tower. Round 3: a small battle that the player wins, whatever they took in the tower.
- Practice (`practiceGame()`, session type `practice`, never saved): opened from the battle guide, only on the home page. One battle against the easy bot, two random warbands of about the same worth, without titans, obstacles optional.
- A shared link ending in `tuto` makes it compulsory before the first game (`titan2Learn`), once per device (`titan2Learned`). No skip button in the bubbles (tapped by mistake): leaving is in the menu, with a confirmation.
- One popup sums up each turn of the bot or of the other player online (always: the owner wants these windows, there is no setting to hide them). Battles are not summed up: they are followed scene by scene (`Scene`, queue `scenes`), one popup per roll of the dice and one per change of turn. Every main action opens in a popup of the same kind (`todo` in `app.js`, one at a time, in the order of the turn): split a full warband, summon an angel, recruit (the best creature is ready, a tap takes another), roll, after a move, move another warband (the main button; the time only closes the popup, it never ends the moves while a warband can still move) or finish moving, go to the battle, end the turn, game over; in battle: reinforcement, summon, place or move, strike, strike back, go on to the attack. When the time of the settings is up the action is done by itself (`still`: never), but not while the page is hidden, nor in the tutorial. The second button closes the popup (`off`); the bottom panel still has every action. A new main action needs its popup. A small icon plays for the player (`forMe`). Each action of the bot has its own popup too (`diceScenes` with `deeds`), then the summary of its turn. The summary of the other side's turn (sheet `report`) has no timer and only its button closes it: a player who was away must read it before playing, online and against the bot (`unread` shows it again after a reload). `battleScene` waits too, and in a battle the first popup of the player's turn lists what the other side did (`theirTurn`) and waits. Between two bots nothing waits. No undo: the owner wants players to live with their choices. When the other side starts a battle, `battleScene` tells it and lists what they did on the map. `now` is the real game, `g` the one on the screen, late by the scenes still to show; `act()` and the bot wait for the queue to be empty. The player taps the dice to roll their own, those of the other side roll by themselves after a short pause; the wounds show after (`reveal`). Then the popup closes with OK or by itself: 10 seconds, changed in the settings (`titan2Pause`, 0 for OK only). The last field of a `hit` event holds the wounds of everyone, so that the other device can replay each strike online. The bot moves one creature per action (`moveUnit`).
- On the battle board a creature shows numbers, not a bar: health on the left (left/full in red once hurt), skill on the right. Tapping any creature shows its card in the bottom panel (`look`). An enemy in reach carries only the number to roll ("4+"); the sentence below says it in full with the real dice (`aimText`). A success is a "coup réussi" in French, never a "touche" (confused with "touchez"). The selected one is larger with a green aura, the one looked at (or just moved by the other side) larger with a white aura: no gold frame, the color of its owner stays visible.
- Storage: `titan2Bot`, `titan2Live`, `titan2Last`, `titan2Name`. State version: `VERSION` in `rules.js`.
- Splitting happens in a popup with two groups, "Restent" and "Partent". Every creature is shown on its own there: no "×2" or "1|1" counters. In the bottom panel identical creatures are one card with "× 2".
- After moving, a warband that gets no recruit is told why.
- Pictures: `art/*.svg` by default. The owner's photos of the published game are in `private/images.pack.js`, which is ignored by git and must stay so. It loads by itself on a local copy, and also holds the legion markers traced from the owner's sheet (red beasts, blue instruments; `SYM` emblems without the pack). To reach phones, the owner's computer (local copy) sends a reduced copy to the database under a secret key with its first online game: a phone gets it from the game it joins (`g.pk`) or a `#p=` link, then keeps it. No screen to manage pictures: only an "Images / Dessins" switch in the settings. Without the pictures it says how to get them. Never put that key in the repo.

## Rules: what must match Titan
Movement signs, one legion per land, forced split 4/4 on turn 1 (`advanced`), must move one warband, split only before rolling, recruit chart and counts, creature power/skill, turn order (split, roll, move, fight, recruit), flee/concede, reinforcement on battle round 4, one angel summon per turn, points, 7 battle rounds, tower deployment, teleports.
## Simplified on purpose, do not "fix"
- Titan counts above apply to `advanced`, which is for computers only. The other two must be phone friendly.
- Splitting (`cfg.lax`): `beginner` and `medium` have no split on turn 1, then only a full warband must split (`mustSplit()`). `advanced` keeps the forced 4/4.
- Entry side in battle (`from`) is one distinct side per neighbour, not checked against the printed board.
- Towers: entered only with a first step (`arch`) from a neighbour, so with a 1, on every map, as on the original board. Teleports excepted.
- No reroll: the owner sees it as cheating.
- Map size is configurable (27 or 96 lands), also d4 or d6, warband limit, opening truce. The truce of `medium` lasts two rounds and a half: the player who starts won two games out of three when they could also attack first.
- Who starts is drawn at random in `fresh()`, for every game (online, bot, two bots, rematch). Only the tutorial and practice choose.
- Teleport triggers on the highest face of the chosen die. Tower range is 6 steps on the 96-land map, 2 steps on the small one.
- Not done: negotiated settlements, limited creature supply, choosing a higher strike number for carry-over. Angels won by points are added automatically.
- Terrain effects are chosen for each new game (`cfg.hz`): 0 none, 1 all, 2 obstacles only (`shown()`). Each mode only sets the default.

## Small map (`cfg.size` 2)
`setWheels()`: wheels of six lands side by side, some with a tower as a hub, the others hollow. Outer lands turn one way, inner ones the other, spokes go both ways. Land indexes: 0 top tower, 1 bottom tower, 2 center, then four per wheel (spoke, two outer, inner). Whatever changes: no land may send a warband back where it came from, every land must have a move with every roll, and both halves must stay identical (fair).

## Original map (`cfg.size` 5)
`setWorld()` was transcribed from a picture of the real board; every terrain was checked against its colours. Land indexes: 0-5 towers, 6-11 inner ring (1000-6000), 12-53 middle track (1-42), 54-95 outer track (101-142). Outer track turns clockwise, middle track counterclockwise. Signs repeat every 60 degrees. `mid()` and `outline()` draw it.

## Battle boards
27 flat-top hexes, columns A-F, numbered from the top (`spot("C2")`). `BOARDS` was transcribed from photos of the real boards. Marks on a hex side belong to the higher hex. `odds()` returns the number to roll and dice for any strike. Shots may cross a marked side only if the shooter or target stands on its top; shading (elevation) is not modelled.

## State
`g`: `p` active player, `ph` phase (0 split/roll, 1 move, 2 fight, 3 recruit), `t` turn, `w` warbands (`o` owner, `h` land index, `c` creatures, `m` moved, `from` approach side, `r` recruited, `due` defender may recruit later, `sm` may summon, `raw` starting warband not split yet), `b` battle or null. Every change goes through `act()`. If the shape changes, bump `VERSION`.

## Sync
Firebase Realtime Database over REST + EventSource, no SDK. One record at `games/<40 hex chars>` = `{r, s}`: revision and encoded game. Writes must be revision + 1, so a stale device cannot overwrite. The code lives only in the invite link and localStorage. NEVER put a code in the repo, logs or docs.

## Home page
One device or browser tab per player online, so nobody sees the other's warbands. An ongoing game opens directly. Each tab keeps its seat in sessionStorage, so two tabs can test a game.

The page has only: play a two-player game (online), play against a bot, tutorial, battle guide, then apart from them the settings, continue when there is a game, and a small link: "Partager le jeu" (a `#p=` link: pictures, no online game). Player names are required. No "join" button: joining is opening the invite link. No link to pictures.

Giving up goes back to the home page. A game given up (`g.quit`) is closed for good: both devices forget its code, no "continue" and no rematch on the same link, and opening the link only says who gave up.

## Menu
Home, settings (language, pictures, closing time of the popups; also on the home page), copy link (online), separator, creature guide, recruiting guide, movement guide, battle guide, separator, give up. Every line has an icon. Keep that order. In a battle the battle guide replaces the movement guide among the buttons. Three guides also have buttons that are always visible under the top bar: one tap instead of two, with an icon for the latest actions (`g.log`) next to them.

No notifications: the owner found it too complicated. While waiting online, a button opens the phone's share menu with "À toi de jouer !" and the invite link.

## Look
- French word for a warband is "compagnie". Each has a medieval emblem (`SYM`, SVG paths): no hearts or card suits. Buttons acting on a warband show its emblem (`Emblem`).
- Map stays uncluttered: no creature count on warbands, no highlighted arrows. The column on its left (`.crew`) lists every warband in its player's color, with the count: yours, then the enemy's. Gold: can still move.
- Lands in reach have an outline, the others are dimmed: green to move, red to attack, dashed purple to teleport. Green also on the battle board. Creature pictures are square: never put them in a circle.
- Latest actions: the player of the device on the left, the other on the right (like the names at the top), with the emblem of the warband. Every line is full width (`Said`, used by all lists of actions), so that the backgrounds line up. Never more than this round and the one before (`lately()`), so that nobody can work out what a warband contains.
- Bottom panel: fixed height, so the map never moves. One row of actions: one button with its name, the others are icons (`Tool`) with a short name under them on phones, a tooltip on computers. Longer lists of actions go above, one per line.
- Colors of the players: chosen for each new game (`cfg.col`, places in `PALETTE`, mauve and cyan by default, never the same twice). In the new-game window a square before each name opens the choices (`Player`). `setColors()` fills `COL`, and `DEEP` for the markers of the picture pack. Never write a player's color in a text, except in the tutorial (always the default ones).
- Backgrounds are dark red/black, not brown.

## Conventions
- All text through `tr(french, english)`, names through `FR`/`nm`.
- Check with `node --check` on every `.js` file. It does not see a name of `App` that hides a global one: a local `put` once broke the creation of online games. Check that new names in `app.js` are not used in the other files.
- Public repo: art must be original. Never commit photos, scans or crops of the published game.

## Git workflow
- Work locally: commit on the feature branch, but push and prepare a pull request only when the owner says so.
- Never commit on or push to `main`: it is protected on GitHub. GitHub Pages publishes from it.
- Start from an up-to-date `main`, create `feature/<short-name>`, commit there. The owner opens and merges the pull request; never merge it for them.
- Commits use the repo-local placeholder author, so the owner's name and email stay private.
- Pages carry a `noindex` tag on purpose: the repo is public but should stay discreet.
