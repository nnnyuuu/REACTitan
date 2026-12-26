# REACTitan
Jeu de plateau pour deux joueurs, sur téléphone ou ordinateur. En français, avec l'anglais dans le menu.
A two-player board game for phone or computer. In French, with English in the menu.

## Play online
Menu ☰ > Jouer en ligne, choose who you are, then send the invite link once. Moves appear on both devices by themselves. Anyone with that link can see and play the game, so keep it private.

Without a database, use "Copier le lien" after each turn instead.

## Set up the database (free Spark plan)
1. On https://console.firebase.google.com create a project. Google Analytics is not needed.
2. Open Realtime Database, choose Create database, pick the nearest location, and start in locked mode.
3. In the Rules tab, replace everything with the content of `database.rules.json` and publish.
4. In the Data tab, copy the address that starts with `https://` and put it in `config.js`.

The address is public by design. The secret is the 40-character game code in the invite link: never commit it.

## Your own art
Menu ☰ > Images turns pictures on or off. To replace one, put a square `dragon.png` (or `.jpg`) in `v2/art/`. It is used instead of the bundled `dragon.svg`. See `v2/art/README.txt` for the names.

## Versions
- `v1/`: simple battles without terrain effects.
- `v2/`: battle boards with terrain effects (can be switched off when starting a game).

Both keep a small map and an opening truce on purpose.
