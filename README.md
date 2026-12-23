# hello-world
Trial repository
Well, this is my first time trying out github and learning to code, we'll see what happens.

## Flip 7 odds tracker
`index.html` is a phone web app for the card game Flip 7. One phone tracks the table: tap each card as it is flipped to see the current player's bust chance, the odds of every next card, and running scores to 200.

House rules, each optional under House rules: everyone is dealt one card to start, a turn lasts until you stay or bust, and a Flip 7 scores +15 without ending the round. The Show setting hides the odds and card counts, leaving a plain scorekeeper.

Under Game, Players and seats, players can be reordered or leave at any time and new ones can join between rounds.

It is a single file with no build step. Open it in any browser. The game in progress is saved on that phone.

Test: `node test.js` (needs Playwright).
