const test = require('node:test');
const assert = require('node:assert');
const G = require('../game.js');

const start = opts => G.create(['Ann', 'Bo', 'Cy'], { shuffled: false, ...opts });
const owners = g => g.gifts.map(x => x.owner);
const [ANN, BO, CY] = [0, 1, 2];

// Skips ahead to the stealing, with Ann, Bo and Cy holding gifts 0, 1 and 2.
const stealing = opts => [0, 1, 2].reduce((g, i) => G.open(g, i, 'Gift ' + i), start(opts));

test('you must win a challenge before picking a present', () => {
  let g = start({ challenges: 5 });
  assert.equal(G.open(g, 0, 'Socks'), g);
  g = G.finishDare(g, true);
  assert.equal(g.active, ANN);
  g = G.open(g, 0, 'Socks');
  assert.equal(g.gifts[0].owner, ANN);
  assert.equal(g.active, BO);
  assert.ok(G.pending(g));
});

test('players without a present keep cycling until everyone has one', () => {
  let g = start({ challenges: 5 });
  const turns = [];
  // Ann loses, Bo wins, Cy loses, Ann wins, then Cy loses twice before winning.
  for (const won of [false, true, false, true, false, false, true]) {
    turns.push(g.active);
    assert.equal(g.phase, 'win');
    g = G.finishDare(g, won);
    if (won) g = G.open(g, g.gifts.findIndex(x => x.owner === null), 'Gift');
  }
  assert.deepEqual(turns, [ANN, BO, CY, ANN, CY, CY, CY]);
  assert.equal(g.phase, 'steal');
  assert.equal(g.active, ANN);
});

test('nobody can steal until everyone has a present', () => {
  const g = G.open(start(), 0, 'Socks');
  assert.equal(G.blocked(g, 0), 'not yet');
  assert.equal(G.steal(g, 0), g);
});

test('stealing trades presents and passes the turn on', () => {
  const g = G.steal(stealing(), 2);
  assert.deepEqual(owners(g), [CY, BO, ANN]);
  assert.equal(g.active, BO);
});

test('a gift locks at the steal limit, and 0 means no limit', () => {
  assert.equal(G.blocked(G.steal(stealing({ maxSteals: 1 }), 2), 2), 'locked');
  assert.equal(G.blocked(G.steal(stealing({ maxSteals: 0 }), 2), 2), '');
});

test('everyone gets one chance to steal, then the first player gets a final swap', () => {
  let g = stealing();
  for (const player of [ANN, BO, CY]) {
    assert.equal(g.phase, 'steal');
    assert.equal(g.active, player);
    g = G.keep(g);
  }
  assert.equal(g.phase, 'swap');
  assert.equal(g.active, ANN);
  assert.equal(G.keep(g).phase, 'done');
  assert.equal(G.steal(g, 1).phase, 'done');
});

test('the final swap can be turned off', () => {
  assert.equal(G.keep(G.keep(G.keep(stealing({ finalSwap: false })))).phase, 'done');
});

test('challenges only repeat once they have all been used', () => {
  let g = start({ challenges: 4 });
  const seen = [];
  for (let i = 0; i < 8; i++) { seen.push(g.dare.id); g = G.finishDare(g, false); }
  assert.deepEqual(seen.slice(0, 4).sort(), [0, 1, 2, 3]);
  assert.deepEqual(seen.slice(4).sort(), [0, 1, 2, 3]);
});

test('a game saved under the old rules carries on', () => {
  const old = { players: ['A', 'B'], gifts: [{ name: 'Mug', owner: 1, steals: 1 }, { name: '', owner: null, steals: 0 }],
    maxSteals: 3, finalSwap: true, turn: 1, active: 0, stolenNow: [0], dares: [{}, {}], phase: 'play', log: [] };
  const g = G.upgrade(old, 5);
  assert.ok(G.pending(g));
  assert.equal(G.open(G.finishDare(g, true), 1, 'Socks').phase, 'steal');
});

test('random games always finish with one gift each', () => {
  for (let run = 0; run < 500; run++) {
    const n = 2 + (run % 12);
    let g = G.create(Array.from({ length: n }, (_, i) => 'P' + i), { maxSteals: run % 4, challenges: run % 3, stealChallenges: run % 5 });
    let moves = 0;
    while (g.phase !== 'done') {
      assert.ok(moves++ < 1000, 'game never ended');
      const can = g.gifts.map((_, i) => i).filter(i => !G.blocked(g, i));
      if (G.pending(g)) g = G.finishDare(g, Math.random() < 0.5);
      else if (g.phase === 'win') g = G.open(g, g.gifts.findIndex(x => x.owner === null), 'Gift');
      else if (Math.random() < 0.7) g = G.steal(g, can[Math.floor(Math.random() * can.length)]);
      else g = G.keep(g);
    }
    assert.deepEqual(owners(g).sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i));
  }
});

test('a steal can take a challenge: win it and the trade happens', () => {
  const g = { ...stealing({ stealChallenges: 5 }), toll: true };
  const trying = G.steal(g, 2);
  assert.ok(G.pending(trying));
  assert.deepEqual(owners(trying), [ANN, BO, CY]);
  assert.equal(G.keep(trying), trying);
  assert.equal(G.steal(trying, 1), trying);
  const won = G.finishDare(trying, true);
  assert.deepEqual(owners(won), [CY, BO, ANN]);
  assert.equal(won.active, BO);
  assert.equal(G.pending(won), null);
});

test('losing a steal challenge keeps your present and ends your turn', () => {
  const g = G.finishDare(G.steal({ ...stealing({ stealChallenges: 5 }), toll: true }, 2), false);
  assert.deepEqual(owners(g), [ANN, BO, CY]);
  assert.equal(g.gifts[2].steals, 0);
  assert.equal(g.active, BO);
});

test('without the challenge a steal happens right away', () => {
  assert.deepEqual(owners(G.steal({ ...stealing({ stealChallenges: 5 }), toll: false }, 2)), [CY, BO, ANN]);
});

test('about half of all steals take a challenge, or none when turned off', () => {
  const count = stealChallenges => Array.from({ length: 4000 }, () => stealing({ stealChallenges })).filter(g => g.toll).length;
  const half = count(5);
  assert.ok(half > 1800 && half < 2200, `got ${half} of 4000`);
  assert.equal(count(0), 0);
});
