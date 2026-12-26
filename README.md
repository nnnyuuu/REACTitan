# REACTitan
Jeu de plateau pour deux joueurs, sur téléphone ou ordinateur. En français, avec l'anglais dans le menu.
A two-player board game for phone or computer. In French, with English in the menu.

## Play online
Choose Commencez une partie, then send the invite link once. One device or browser tab per player. It can also be played alone against the computer, easy or hard.

## Set up the database (free Spark plan)
1. On https://console.firebase.google.com create a project. Google Analytics is not needed.
2. Open Realtime Database, choose Create database, pick the nearest location, and start in locked mode.
3. In the Rules tab, replace everything with the content of `database.rules.json` and publish.
4. In the Data tab, copy the address that starts with `https://` and put it in `config.js`.

The address is public by design. The secret is the 40-character game code in the invite link: never commit it.

## Modes
- Débutant: small map, battles on a simple board without obstacles.
- Intermédiaire: small map, battles on the board with obstacles.
- Avancé (computer only): the original 96-land map with all the rules.
