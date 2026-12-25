# hello-world
Trial repository
Well, this is my first time trying out github and learning to code, we'll see what happens.


## Christmas 2026

The Suarez white elephant party.

A web app for running a white elephant gift exchange on one shared screen. It shuffles the order and gives players random challenges. Winning one lets you pick a present, and players without a present keep cycling until everybody has one. Then the stealing starts: each player may trade for someone else's present, with a 50/50 chance of having to win a challenge first, up to the steal limit, and the first player gets a final swap.

**To play:** download the files and open `index.html` in a browser. There is nothing to install.

**On a TV:** start Screen Mirroring (AirPlay) on your iPhone, iPad or Mac, press **TV mode** in the game, and hold a phone or tablet sideways. If the game is hosted on a website, open it in Safari and choose Share, then Add to Home Screen, to play with no browser bars.

| File | What it does |
| --- | --- |
| `index.html` | The page, plus the elephant and Christmas village drawings |
| `style.css` | Colors, fonts and layout |
| `game.js` | The rules of the game |
| `tv.js` | TV mode, which fits the game to a wide screen |
| `manifest.json`, `icon.png` | Home Screen app name and icon |
| `challenges.js` | The list of challenges, easy to add to |
| `app.js` | Draws the screens and handles clicks |
| `tests/game.test.js` | Checks the rules (run `node --test`, needs Node.js) |
