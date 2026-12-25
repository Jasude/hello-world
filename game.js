// The rules of white elephant, with no web page code in here.
// Every move takes a game and returns a new one, which makes Undo easy.
{
  const copy = g => JSON.parse(JSON.stringify(g));

  // rng is a function like Math.random, passed in so tests can be predictable.
  const shuffle = (list, rng = Math.random) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // Deals one random challenge number to each player, with no repeats until all are used.
  const deal = (players, total, rng) => {
    let deck = [];
    return Array.from({ length: players }, () => {
      if (!deck.length) deck = shuffle([...Array(total).keys()], rng);
      return { id: deck.pop(), won: null, prize: '' };
    });
  };

  // challenges: how many challenges there are to pick from (0 = play without them).
  // maxSteals: how often one gift can be stolen before it locks (0 = no limit).
  const create = (names, { maxSteals = 3, finalSwap = true, shuffled = true, challenges = 0 } = {}, rng) => ({
    players: shuffled ? shuffle(names, rng) : [...names],
    gifts: names.map(() => ({ name: '', owner: null, steals: 0 })),
    maxSteals,
    finalSwap,
    turn: 0,        // whose number was called
    active: 0,      // who is choosing now (changes when someone is stolen from)
    stolenNow: [],  // gifts already stolen this turn, so they can't be stolen straight back
    dares: challenges ? deal(names.length, challenges, rng) : [], // one challenge per player
    shields: {},    // player: the last turn their steal shield covers
    phase: 'play',  // play, then swap (first player's last chance), then done
    log: [],
  });

  // The challenge that must be finished before this turn's gift is chosen, if any.
  const pending = g => {
    const dare = g.phase === 'play' && g.dares?.[g.turn];
    return dare && dare.won === null ? dare : null;
  };

  const finishDare = (game, won, prize = '', shield = false) => {
    if (!pending(game)) return game;
    const g = copy(game);
    Object.assign(g.dares[g.turn], { won, prize: won ? prize : '' });
    if (won && shield) g.shields[g.turn] = g.turn + 1; // safe through the next turn
    g.log.push({ type: 'dare', by: g.turn, won, prize });
    return g;
  };

  // Why a gift can't be stolen right now, or '' if it can.
  const blocked = (g, i) => {
    const gift = g.gifts[i];
    if (g.phase === 'done') return 'over';
    if (pending(g)) return 'challenge first';
    if (gift.owner === null) return 'wrapped';
    if (gift.owner === g.active) return 'yours';
    if (g.maxSteals && gift.steals >= g.maxSteals) return 'locked';
    if (g.shields?.[gift.owner] >= g.turn) return 'shielded';
    if (g.stolenNow.includes(i)) return 'just stolen';
    return '';
  };

  const nextTurn = g => {
    g.turn++;
    g.stolenNow = [];
    if (g.turn < g.players.length) {
      g.active = g.turn;
      return g;
    }
    g.active = 0;
    g.phase = 'swap';
    if (!g.finalSwap || !g.gifts.some((_, i) => !blocked(g, i))) g.phase = 'done';
    return g;
  };

  const open = (game, i, name) => {
    if (game.phase !== 'play' || pending(game) || game.gifts[i].owner !== null) return game;
    const g = copy(game);
    g.gifts[i].name = name;
    g.gifts[i].owner = g.active;
    g.log.push({ type: 'open', by: g.active, gift: i });
    return nextTurn(g);
  };

  const steal = (game, i) => {
    if (blocked(game, i)) return game;
    const g = copy(game);
    const thief = g.active;
    const victim = g.gifts[i].owner;
    if (g.phase === 'swap') {
      // The last move is a straight trade, so nobody ends up empty-handed.
      g.gifts.find(x => x.owner === thief).owner = victim;
      g.phase = 'done';
    } else {
      g.stolenNow.push(i);
      g.active = victim;
    }
    g.gifts[i].owner = thief;
    g.gifts[i].steals++;
    g.log.push({ type: 'steal', by: thief, from: victim, gift: i });
    return g;
  };

  const keep = game => {
    if (game.phase !== 'swap') return game;
    const g = copy(game);
    g.log.push({ type: 'keep', by: 0 });
    g.phase = 'done';
    return g;
  };

  const rename = (game, i, name) => {
    const g = copy(game);
    g.gifts[i].name = name;
    return g;
  };

  const Game = { create, shuffle, blocked, pending, finishDare, open, steal, keep, rename };
  if (typeof module !== 'undefined') module.exports = Game; // for the tests
  else window.Game = Game;                                  // for the web page
}
