# REACTitan
Two-player browser game (the owner and their dad), inspired by Titan. Goal: shorter and simpler, playable on phones. French by default, English switch. The owner tests by hand: run automated checks only, unless asked.

## Layout
- The game is at the root: `index.html`, the scripts below, `style.css`, `art/`. There is only one version: no version folders or names.
- `404.html`: opens the game, keeping the invite code after `#`. It catches links made when the game was in a subfolder: keep it.
- `README.md`: a short note on purpose (a fun personal side project). The owner wants nothing there on how to install, configure or play.
- `config.js`: `FIREBASE_URL` and `SITE_URL` (public addresses).
- `database.rules.json`: rules pasted in the Firebase console. Keep in step with `put()`/`connect()`.
- React 18 UMD from cdnjs, no build step, no JSX (`h()` calls).

## The game
Plain scripts sharing globals, loaded in this order: `rules.js` (pure rules, no screen), `bot.js`, `net.js` (saving, sync, picture pack), `text.js` (translations), `sound.js` (sounds, music), `draw.js` (icons, tiles, map, battle board), `tuto.js` (tutorial), `app.js` (screens). `style.css` for the look.
- Modes (`MODES`): `beginner` (30 lands, 5 creatures at the start, battles on the board without obstacles, 5 rounds), `medium` (30 lands, 6 at the start, battles on the board, obstacles only), `advanced` (96 lands, all effects, screens of 900px and more only). Battles are always played by hand, in every mode: never resolve them automatically. Strikes back come once all the attacks of a player are done, as in Titan; automatic or by hand (`cfg.back`), chosen for each new game.
- A warband holds 7 creatures at most in every mode, as in Titan (`cap()`): the owner wants the same number everywhere. A game with a single warband each, never split and without a limit, was tried and dropped by the owner.
- Play online, or against the bot (`g.bot` = `{seat, level}`, 0 easy, 1 hard). `botStep()` plays one action. It splits its full warbands, in `advanced` too, up to `BANDS` warbands: without that they stay full, recruit nothing, and games hardly end. `FEAR` is the weight of danger on the map. It flees only hopeless battles: fleeing more often made it lose more games. It must never read the creatures of the other player's warbands: it guesses from their size. It gets bolder with time so that games end.
- Two bots (`g.bot.both`, a switch in the popup of the bot game): for the owner's tests. Both seats are played, every action is delayed, seen from seat 0. Everything plays in the bottom panel, nobody taps: the dice roll by themselves; no turn summary.
- Tutorial (`tuto.js`): session type `tuto`, never saved. The real rules and screens with chosen dice (`tutoDice`: the player always wins the battle), a scripted bot (`tutoFoe` in battle), and `Coach`: a magenta frame and a bubble that block every other tap except the menu. `tutoPlace` keeps the bubble off its target and off the panel it talks about. Tall windows and the battle use a popup with OK first (`first`, `free`); in the battle the player then plays alone. A lost battle starts again. A change to the maps, rules or button classes can break it: play it through again. It covers the game only, not the settings. Round 1: what is on the screen, the help buttons, a first move. Round 2: latest actions, splitting, entering a tower. Round 3: a small battle that the player wins, whatever they took in the tower.
- Practice (`practiceGame()`, session type `practice`, never saved): opened from the battle guide, only on the home page. One battle against the easy bot, two random warbands of about the same worth, without titans, obstacles optional.
- A shared link ending in `tuto` makes it compulsory before the first game (`titan2Learn`), once per device (`titan2Learned`). No skip button in the bubbles (tapped by mistake): leaving is in the menu, with a confirmation.
- Few windows: the owner found that popups were too many and hid the map. What happens and what to do next is shown by `Scene` in the bottom panel (`flat`, class `box`), in place of the usual panel, without darkening anything. A window over the game (`pop`) only for: being attacked (`battleScene`, waits), the result of a battle (`resultScene`), an angel or a reinforcement to choose, the end of the game, confirmations. Do not add others.
- Scenes (queue `scenes`): one per roll of the dice and one per action of the other side, bot or player online (`diceScenes` with `deeds`; not online when more than six come at once). Each closes by itself after a short time (`stay`), sooner with OK or a tap on the map. The place is marked: `spot` on the map, striker and target on the board. `now` is the real game, `g` the one on the screen, late by the scenes still to show; `act()` and the bot wait for the queue to be empty. The player taps the dice to roll their own, those of the other side roll by themselves; the wounds show after (`reveal`). The last field of a `hit` event holds the wounds of everyone, so that the other device can replay each strike online. The bot moves one creature per action (`moveUnit`), and each has its own scene (`walkScene`), against a player as between two bots: the owner wants to follow a battle action by action.
- Time between actions (`titan2Pace`, 2 seconds by default, 0 for "on tap"): games with a bot only, chosen in the new-game window and in the settings during the game. It is how long every scene stays. Online games and the tutorial keep their own times (`stay`).
- Main actions (`todo` in `app.js`, one at a time, in the order of the turn): split a full warband, recruit (the best creature is ready, a tap takes another), roll, finish moving, go to the battle, end the turn; in battle: go on to the attack. After the time of the settings (`titan2Pause`, 10 seconds, 0 for never) the action is done by itself, but not while the page is hidden, nor in the tutorial. A tap on the map or "Pas tout de suite" closes the box (`off`): the usual panel offers the same actions, without a delay. Nothing presses the player while a warband can still move, or while creatures can still move or strike.
- The first box of the player turn says only what the player has to do, with a small button to the latest actions when the other side just played: the list in the box looked like part of the instruction. It has no timer: a player who was away must have the time to look. In a battle the list is in the panel until the player acts. The tutorial has its own summary (sheet `report` with `turn`, drawn in the panel).
- A small icon plays for the player (`forMe`). No undo: the owner wants players to live with their choices.
- Around the battle board (`Gates`), the side where each warband comes in has a line in its color, with its emblem and the player's name in the corner. Arrows in round 1, then only while creatures can still come in. In a tower the line of the defender goes around the center.
- On the battle board a creature shows numbers, not a bar: health on the left (left/full in red once hurt), skill on the right. Tapping any creature shows its card in the bottom panel (`look`). An enemy in reach carries only the number to roll ("4+"); the sentence below says it in full with the real dice (`aimText`). A success is a "coup réussi" in French, never a "touche" (confused with "touchez"). The selected one is larger with a green aura, the one looked at (or just moved by the other side) larger with a white aura: no gold frame, the color of its owner stays visible.
- Storage: `titan2Bot`, `titan2Live`, `titan2Last`, `titan2Name`. State version: `VERSION` in `rules.js`.
- Splitting happens in a popup with two groups, "Restent" and "Partent". Every creature is shown on its own there: no "×2" or "1|1" counters. In the bottom panel identical creatures are one card with "× 2".
- Moving takes two taps (`aim` in `app.js`): the first one on a land in reach shows in the bottom panel all that the land gives (`Ways`: the whole chain, in color what the warband could take, greyed the rest, and what is missing for the next one), and the size of the enemy if there is one; the second one, or "Y aller", goes there. Every land in reach carries the same footprints, never a suggested creature: the player chooses.
- After moving, a warband that gets no recruit is told why.
- Pictures: `art/*.svg` by default. The owner's photos of the published game are in `private/images.pack.js`, which is ignored by git and must stay so. It loads by itself on a local copy, and also holds the legion markers traced from the owner's sheet (red beasts, blue instruments; `SYM` emblems without the pack). To reach phones, the owner's computer (local copy) sends a reduced copy to the database under a secret key with its first online game: a phone gets it from the game it joins (`g.pk`) or a `#p=` link, then keeps it. No screen to manage pictures: only an "Images / Dessins" switch in the settings. Without the pictures it says how to get them. Never put that key in the repo.

## Rules: what must match Titan
Movement signs, one legion per land, forced split 4/4 on turn 1 (`advanced`), must move one warband, split only before rolling, recruit chart and counts, creature power/skill, turn order (split, roll, move, fight, recruit), flee/concede, reinforcement on battle round 4, one angel summon per turn, points, 7 battle rounds, tower deployment, teleports.
## Simplified on purpose, do not "fix"
- Titan counts above apply to `advanced`, which is for computers only. The other two must be phone friendly.
- Splitting (`cfg.lax`): `beginner` and `medium` have no split on turn 1, then only a full warband must split (`mustSplit()`). `advanced` keeps the forced 4/4.
- Entry side in battle (`from`) is one distinct side per neighbour, not checked against the printed board.
- Towers: entered only with a first step (`arch`) from a neighbour, so stopping there takes a 1, on every map, as on the original board. Teleports excepted. With 2 or more that first step may cross the tower and leave by one of its arrows, also as on the original board: keep it.
- No reroll: the owner sees it as cheating.
- Map size is configurable (30 or 96 lands), also d4 or d6, warband limit, opening truce. The truce of `medium` lasts two rounds and a half: the player who starts won two games out of three when they could also attack first.
- Who starts is drawn at random in `fresh()`, for every game (online, bot, two bots, rematch). Only the tutorial and practice choose.
- Teleport triggers on the highest face of the chosen die. Tower range is 6 steps on the 96-land map, 2 steps on the small one.
- Not done: negotiated settlements, limited creature supply, choosing a higher strike number for carry-over. Angels won by points are added automatically.
- Terrain effects are chosen for each new game (`cfg.hz`): 0 none, 1 all, 2 obstacles only (`shown()`). Each mode only sets the default.

## Small map (`cfg.size` 2)
`setWheels()`: nine wheels of six lands side by side, all empty in the middle (the owner wants no land there). Four towers only (the owner finds them powerful), all on the outer edge: top and bottom, where the players start, then left and right. `RIM`, the outer edge, turns one way (backwards only as a first step), the inner ring the other, the other passages go both ways. Land indexes: four per sixth of the center (spoke, two outer, inner), then three added on the left and three on the right. Towers: 1 top, 13 bottom, 24 left, 27 right. Two or three of each terrain, never the same one twice side by side. Whatever changes: no land may send a warband back where it came from, every land must have a move with every roll, and the paths of both halves must stay identical (fair; a few terrains differ).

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

"Quitter la partie" is giving up, with a confirmation, and goes back to the home page; between two bots it ends the game without a winner. It works while a scene is shown (`leave` starts from the real game, not through `act()`). A game given up (`g.quit`) is closed for good: both devices forget its code, no "continue" and no rematch on the same link, and opening the link only says who gave up.

## Menu
Home, settings (three pages: general with language and pictures, game with the delays, sound with the piece and the volumes; also on the home page), copy link (online), separator, creature guide, recruiting guide, movement guide, battle guide, separator, leave the game. Every line has an icon. Keep that order. In a battle the battle guide replaces the movement guide among the buttons. Three guides also have buttons that are always visible in a corner of the map (under the board in a battle on phones), icons only, with one for the latest actions (`g.log`).

No notifications: the owner found it too complicated. While waiting online, a button opens the phone's share menu with "À toi de jouer !" and the invite link.

## Sound
- `sound.js`, a single global `Sound`. Everything is computed on the device (Web Audio): no audio file, nothing recorded, nothing to license. The tune is original: keep it so.
- Three volumes in the settings, 0 to 100: music (`titan2Music`, 40 by default), battles (`titan2Fight`, 70: everything of a battle, its dice too) and interface (`titan2Interface`, 60: buttons, turns, actions on the map). `FULL` sets the balance between them.
- Two original pieces in the settings (`titan2Track`, `PIECES`), the chosen one plays for the whole game: 1 "Ville", slow and theatrical, in the spirit of the cities of The Lord of the Rings, a background; 2 "Combat" (default, chosen by the owner), with low strings that march and drums. Never a tune of the films: they are protected. No harp nor any plucked string, no drone, no note that slides: the owner did not like them ("guitar", "Asian"). Sounds that are intuitive and pleasant, never random, and not too short. Two notes going down: a turn is over; going up: it is the player's turn.
- The two horn notes of the recruit, which the owner loves: once, when it is time for the player to recruit (`hiring` in `app.js`), never at each creature recruited, and without a drum before.
- What the other side does and every dice roll are heard from `Scene`; what the player does on their own has no scene and is heard from `act()`. Do not play the same event in both. The blows follow the result: a blow per hit up to three, a whistle for a miss, a fall for a creature slain.
- Browsers allow sound only after a first tap: nothing plays before, nor waits to be played later. All is silent while the page is hidden, except the bell of an online turn that comes back (in battle it rings only then).
- Blows must keep overtones (`thud`): the small speaker of a phone plays nothing low.

## Look
- French word for a warband is "compagnie". Each has a medieval emblem (`SYM`, SVG paths): no hearts or card suits. Buttons acting on a warband show its emblem (`Emblem`).
- Map stays uncluttered: no creature count on warbands, no highlighted arrows. `.crew` lists every warband in its player's color, with the count: yours, then the enemy's. On computers they float on the left of the map, each group under two letters for the player (`initials`) and the score. A thin bar at the top holds the menu, the round and the steps of the turn; the time left before an action is done runs right under it (`.timer`), across the screen. On phones the steps and the timer stay in the panel. On phones a thin bar with the names, then a row above the map. Gold: can still move.
- On computers a battle opens in a window over the map (`.arena`); the warbands stay on the left but cannot be clicked. On phones the board takes the place of the map, which stays loaded, hidden. The owner likes the phone version as it is.
- `MapView` holds the map in its own frame: it scrolls and zooms (two fingers, the wheel, − and +, kept in `titan2Zoom`) without moving the rest of the screen; with a mouse it is dragged. By default it fills the height, so that on phones the sides are reached with a finger; it goes by itself to the chosen warband, its lands in reach, or the place where the other side acts.
- Lands in reach have an outline, the others are dimmed: green to move, red to attack, dashed purple to teleport. The movement signs are drawn above the outlines and never dimmed: the player counts moves with them. Green also on the battle board. Creature pictures are square: never put them in a circle.
- Latest actions: every line is read from left to right, for both players: the color of its owner (band, light background, name) and the emblem of the warband tell who. Every line is full width (`Said`, used by all lists of actions). The creatures moved in a battle are pieces that are never cut (`chip-of`): picture, name and count, without the names from four kinds. Never more than this round and the one before (`lately()`), so that nobody can work out what a warband contains.
- Bottom panel, on computers too (text, creatures, actions side by side): fixed height, so the map never moves; no box in a box, only a band on its left in the color of the player who acts; on phones as low as its content allows, a little higher in battle. Check it at 393 × 659 and 360 × 660: what an iPhone and a Samsung show once the bars of the browser are there. Buttons are short: "Recruter", "Scinder", without the name of what the screen already shows as chosen. One row of actions: one button with its name, the others are icons (`Tool`) with a short name under them on phones, a tooltip on computers. Longer lists of actions go above, one per line.
- On computers the player sizes the panel with the line that separates it from the map (`Grip`: drag, click, arrows; its content grows with it, `--grow`), or puts it on the right in the settings (`titan2Side`). Check both places.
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
