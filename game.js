// The rules of the party, with no web page code in here.
// Every move takes a game and returns a new one, which makes Undo easy.
//
// A game moves through these phases:
//   win    players without a present take turns at challenges; a win lets them pick one
//   steal  everyone has a present, so each player may trade for someone else's
//   swap   the first player gets one last trade (optional)
//   done   the party's over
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

  // Draws a random challenge. None repeat until the whole deck has been used.
  const deal = (g, rng) => {
    if (!g.challenges) { g.dare = null; return g; }
    if (!g.deck.length) g.deck = shuffle([...Array(g.challenges).keys()], rng);
    g.dare = { id: g.deck.pop(), won: null };
    return g;
  };

  // maxSteals: how often one gift can be stolen before it locks (0 = no limit).
  // challenges: how many challenges there are to pick from (0 = play without them).
  const create = (names, { maxSteals = 3, finalSwap = true, shuffled = true, challenges = 0 } = {}, rng) => deal({
    players: shuffled ? shuffle(names, rng) : [...names],
    gifts: names.map(() => ({ name: '', owner: null, steals: 0 })),
    maxSteals,
    finalSwap,
    challenges,
    deck: [],
    dare: null,   // the challenge being played: { id, won }
    active: 0,    // whose turn it is
    phase: 'win',
    log: [],
  }, rng);

  const hasGift = (g, player) => g.gifts.some(x => x.owner === player);

  // The challenge that must be finished before anything else, if any.
  const pending = g => (g.phase === 'win' && g.dare && g.dare.won === null ? g.dare : null);

  // Why a gift can't be stolen right now, or '' if it can.
  const blocked = (g, i) => {
    const gift = g.gifts[i];
    if (g.phase === 'done') return 'over';
    if (gift.owner === null) return 'wrapped';
    if (g.phase === 'win') return 'not yet';
    if (gift.owner === g.active) return 'yours';
    if (g.maxSteals && gift.steals >= g.maxSteals) return 'locked';
    return '';
  };

  // Finds who steals next, skipping anyone with nothing left to steal.
  const nextThief = (g, from) => {
    const canSteal = () => g.gifts.some((_, i) => !blocked(g, i));
    if (g.phase === 'steal') {
      for (g.active = from; g.active < g.players.length; g.active++) if (canSteal()) return g;
      g.phase = 'swap';
      g.active = 0;
      if (g.finalSwap && canSteal()) return g;
    }
    g.phase = 'done';
    g.active = 0;
    return g;
  };

  // Passes the turn to the next player without a present, going round and round.
  const nextChallenger = g => {
    const n = g.players.length;
    for (let step = 1; step <= n; step++) {
      const player = (g.active + step) % n;
      if (!hasGift(g, player)) {
        g.active = player;
        return deal(g);
      }
    }
    g.phase = 'steal';
    g.dare = null;
    return nextThief(g, 0);
  };

  const finishDare = (game, won) => {
    if (!pending(game)) return game;
    const g = copy(game);
    g.dare.won = won;
    g.log.push({ type: 'dare', by: g.active, won });
    return won ? g : nextChallenger(g);
  };

  // Swaps the current challenge for a different one.
  const redeal = game => (pending(game) ? deal(copy(game)) : game);

  const open = (game, i, name) => {
    if (game.phase !== 'win' || pending(game) || game.gifts[i].owner !== null) return game;
    const g = copy(game);
    g.gifts[i].name = name;
    g.gifts[i].owner = g.active;
    g.log.push({ type: 'open', by: g.active, gift: i });
    return nextChallenger(g);
  };

  // A steal is a trade: the victim gets the thief's present, so nobody is left empty-handed.
  const steal = (game, i) => {
    if (blocked(game, i)) return game;
    const g = copy(game);
    const thief = g.active;
    const victim = g.gifts[i].owner;
    const gave = g.gifts.findIndex(x => x.owner === thief);
    g.gifts[gave].owner = victim;
    g.gifts[i].owner = thief;
    g.gifts[i].steals++;
    g.log.push({ type: 'steal', by: thief, from: victim, gift: i, gave });
    return nextThief(g, thief + 1);
  };

  const keep = game => {
    if (game.phase !== 'steal' && game.phase !== 'swap') return game;
    const g = copy(game);
    g.log.push({ type: 'keep', by: g.active });
    return nextThief(g, g.active + 1);
  };

  const rename = (game, i, name) => {
    const g = copy(game);
    g.gifts[i].name = name;
    return g;
  };

  // Games saved under the older rules had a 'play' phase. Carry on from the same presents.
  const upgrade = (old, challenges) => {
    if (!old || 'deck' in old) return old;
    const g = { ...copy(old), challenges: old.dares?.length ? challenges : 0, deck: [], dare: null };
    if (g.phase !== 'play') return g;
    g.phase = 'win';
    return deal(g);
  };

  const Game = { create, shuffle, hasGift, pending, blocked, finishDare, redeal, open, steal, keep, rename, upgrade };
  if (typeof module !== 'undefined') module.exports = Game; // for the tests
  else window.Game = Game;                                  // for the web page
}
