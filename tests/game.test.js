const test = require('node:test');
const assert = require('node:assert');
const G = require('../game.js');

const start = opts => G.create(['Ann', 'Bo', 'Cy'], { shuffled: false, ...opts });
const [ANN, BO, CY] = [0, 1, 2];

test('opening a gift passes the turn on', () => {
  const g = G.open(start(), 1, 'Socks');
  assert.equal(g.gifts[1].owner, ANN);
  assert.equal(g.active, BO);
});

test('a robbed player chooses next and cannot steal straight back', () => {
  let g = G.steal(G.open(start(), 0, 'Socks'), 0);
  assert.equal(g.active, ANN);
  g.active = ANN;
  assert.equal(G.blocked(g, 0), 'just stolen');
  assert.equal(G.steal(g, 0), g);
  g = G.open(g, 1, 'Mug');
  assert.equal(g.active, CY);
  assert.equal(G.blocked(g, 0), '');
});

test('a gift locks at the steal limit, and 0 means no limit', () => {
  const play = max => G.open(G.steal(G.open(start({ maxSteals: max }), 0, 'Socks'), 0), 1, 'Mug');
  assert.equal(G.blocked(play(1), 0), 'locked');
  assert.equal(G.blocked(play(0), 0), '');
});

test('the final swap trades two gifts', () => {
  let g = start();
  for (const i of [0, 1, 2]) g = G.open(g, i, 'Gift');
  assert.equal(g.phase, 'swap');
  const kept = G.keep(g);
  assert.equal(kept.phase, 'done');
  g = G.steal(g, 2);
  assert.equal(g.phase, 'done');
  assert.deepEqual(g.gifts.map(x => x.owner), [CY, BO, ANN]);
});

test('the final swap can be turned off', () => {
  let g = start({ finalSwap: false });
  for (const i of [0, 1, 2]) g = G.open(g, i, 'Gift');
  assert.equal(g.phase, 'done');
});

test('random games always finish with one gift each', () => {
  for (let run = 0; run < 500; run++) {
    const n = 2 + (run % 12);
    let g = G.create(Array.from({ length: n }, (_, i) => 'P' + i), { maxSteals: run % 4, challenges: run % 3 });
    let moves = 0;
    while (g.phase !== 'done') {
      assert.ok(moves++ < 1000, 'game never ended');
      if (G.pending(g)) { g = G.finishDare(g, Math.random() < 0.5, 'Prize', Math.random() < 0.5); continue; }
      const can = g.gifts.map((_, i) => i).filter(i => !G.blocked(g, i));
      if (can.length && Math.random() < 0.7) g = G.steal(g, can[Math.floor(Math.random() * can.length)]);
      else if (g.phase === 'swap') g = G.keep(g);
      else g = G.open(g, g.gifts.findIndex(x => x.owner === null), 'Gift');
    }
    assert.equal(new Set(g.gifts.map(x => x.owner)).size, n);
    assert.ok(!g.gifts.some(x => x.owner === null));
  }
});

test('every player gets exactly one challenge, before choosing a gift', () => {
  let g = start({ challenges: 5 });
  assert.equal(new Set(g.dares.map(d => d.id)).size, 3);
  for (const i of [0, 1, 2]) {
    assert.ok(G.pending(g));
    assert.equal(G.open(g, i, 'Gift'), g);
    g = G.finishDare(g, false);
    assert.equal(G.pending(g), null);
    g = G.open(g, i, 'Gift');
  }
  assert.deepEqual(g.log.filter(x => x.type === 'dare').map(x => x.by), [ANN, BO, CY]);
});

test('challenges only repeat once they have all been used', () => {
  const g = G.create(['A', 'B', 'C', 'D', 'E', 'F'], { challenges: 3 });
  assert.deepEqual(g.dares.map(d => d.id).sort(), [0, 0, 1, 1, 2, 2]);
});

test('a steal shield lasts through the next turn only', () => {
  let g = G.finishDare(start({ challenges: 5 }), true, 'Shield', true);
  g = G.finishDare(G.open(g, 0, 'Socks'), false);
  assert.equal(G.blocked(g, 0), 'shielded');
  g = G.finishDare(G.open(g, 1, 'Mug'), false);
  assert.equal(G.blocked(g, 0), '');
});
