// Draws the page and handles clicks. The rules live in game.js.
{
  const NAME = 'Suarez Christmas 2026';
  const SUBTITLE = 'A white elephant party';
  const KEY = 'white-elephant';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  const SILLY = ['Singing fish plaque', 'Half-used candle', 'Banana slicer', 'Inflatable cactus', 'Taco-shaped blanket',
    'Tiny desk vacuum', 'Mystery VHS tape', 'Pickle-flavored candy canes', 'Cat-face oven mitts', 'Glow-in-the-dark toilet paper',
    'Garden gnome on a motorbike', 'Lava lamp', 'Socks for table legs', 'Novelty foam finger', 'Avocado night light',
    'Jigsaw puzzle, one piece missing', 'Emergency clown nose', 'Electric fondue pot', 'Shower beer holder', 'Yodeling keychain',
    'Fanny pack with a printed belly', 'Disco ball helmet', 'Bacon-scented soap', 'World’s okayest cook apron', 'Desktop bowling set',
    'Llama-shaped teapot', 'Remote-control cockroach', 'Giant wine glass', 'Ugly sweater for a bottle', 'Rubber chicken'];

  let state = {
    guests: ['Priya', 'Marcus', 'Elena', 'Tom', 'Aisha', 'Jules'],
    sample: true,
    opts: { maxSteals: 3, finalSwap: true, shuffled: true, challenges: true, stealChallenges: true },
    sound: true,
    tv: false,
    game: null,
    past: [], // earlier versions of the game, for Undo
  };
  let pop = null;   // the open pop-up: { type: 'open' | 'rename' | 'quit', gift, text }
  let error = '';

  /* ---- Pictures ---- */
  const WRAPS = [['#8f1d2c', '#4a0d16', '#e3bf6b'], ['#24604a', '#0f3024', '#f4ecdd'], ['#d9b765', '#8a6a26', '#8f1d2c'],
    ['#35508c', '#16264f', '#e3bf6b'], ['#e9dfcb', '#9c8a66', '#24604a'], ['#6b3f6e', '#351c38', '#e3bf6b']];
  const SHAPES = [[24, 62, 152, 118], [42, 40, 116, 140], [12, 86, 176, 94], [32, 54, 136, 126]];

  const giftSvg = (i, opened) => {
    const [base, shade, ribbon] = WRAPS[i % 6];
    const [x, y, w, h] = SHAPES[(i * 3 + (i >> 2)) % 4];
    const mid = x + w / 2;
    const paper = `url(#p${(i + (i / 6 | 0)) % 4})`;
    const block = (X, Y, W, H) => `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="3" fill="${base}"/><rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="3" fill="${paper}"/>`;
    const lid = block(x - 6, y - 14, w + 12, 28)
      + `<rect x="${x - 6}" y="${y + 9}" width="${w + 12}" height="7" fill="${shade}" opacity=".45"/>
         <rect x="${mid - 11}" y="${y - 14}" width="22" height="28" fill="${ribbon}"/>
         <path d="M${mid} ${y - 13}c-42 0-46-28-26-28 16 0 24 14 26 28 2-14 10-28 26-28 20 0 16 28-26 28z" fill="${ribbon}"/>
         <path d="M${mid} ${y - 15}c-20-2-24-16-17-16 8 0 15 8 17 16 2-8 9-16 17-16 7 0 3 14-17 16z" fill="${shade}" opacity=".5"/>`;
    const box = block(x, y, w, h)
      + `<rect x="${x + w * .76}" y="${y}" width="${w * .24}" height="${h}" fill="${shade}" opacity=".35"/>
         <rect x="${mid - 11}" y="${y}" width="22" height="${h}" fill="${ribbon}"/>`;
    const art = opened
      ? `<path d="M${x + 6} ${y + 6}l6-34 20 16 14-30 ${w / 2 - 40} 22 ${w / 2 - 46}-26 18 32 24-18 4 38z" fill="#fff"/>
         <path d="M${x + 24} ${y + 6}l14-26 16 26zM${mid + 6} ${y + 6}l18-30 18 30z" fill="#e9d5e4"/>${box}
         <g transform="rotate(-16 ${x} ${y}) translate(-6 -26)">${lid}</g>`
      : `${box}${lid}<circle cx="${x + 24}" cy="${y + h - 24}" r="17" fill="#fff"/>
         <text x="${x + 24}" y="${y + h - 17}" text-anchor="middle" font-family="Playfair Display, serif" font-weight="700" font-size="19" fill="#1b2142">${i + 1}</text>`;
    return `<svg viewBox="0 -14 200 194" aria-hidden="true">${art}</svg>`;
  };
  const elephant = () => $('elephant').innerHTML;

  /* ---- Sound: made in code, so there are no audio files ---- */
  let audio;
  const play = kind => {
    if (!state.sound) return;
    try {
      audio ??= new AudioContext();
      const tone = (freq, at, len, type, slideTo) => {
        const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + at;
        o.type = type;
        o.frequency.setValueAtTime(freq, t);
        if (slideTo) o.frequency.linearRampToValueAtTime(slideTo, t + len);
        v.gain.setValueAtTime(.12, t);
        v.gain.exponentialRampToValueAtTime(.001, t + len);
        o.connect(v).connect(audio.destination);
        o.start(t);
        o.stop(t + len);
      };
      if (kind === 'open') [523, 659, 784].forEach((f, i) => tone(f, i * .08, .25, 'triangle'));
      if (kind === 'steal') [311, 293, 277].forEach((f, i) => tone(f, i * .22, i === 2 ? .7 : .2, 'sawtooth', i === 2 ? 235 : 0));
      if (kind === 'done') [523, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * .13, .4, 'triangle'));
    } catch { /* the game works fine without sound */ }
  };

  /* ---- Saving, so a refresh doesn't end the party ---- */
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ } };

  /* ---- Screens ---- */
  const tvButton = () => `<button id="tv" data-do="tv" aria-pressed="${state.tv}">${state.tv ? 'Exit TV' : 'TV mode'}</button>`;

  const setupScreen = () => {
    const { guests, opts, sample } = state;
    const check = (id, on, text) => `<label for="${id}"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}>${text}</label>`;
    return `<div class="setup">
      <section class="hero"><div><h1>${NAME.replace(' ', ' <br>')}</h1><p class="sub">${SUBTITLE}</p>
        <p>Pile up the presents, win a challenge to pick one, and let the stealing begin.</p>
        <div class="row cast">${tvButton()}</div></div>${elephant()}</section>
      <div class="space"><section class="panel fit">
        <h2>Who’s playing?</h2>
        <form class="add" id="addForm"><input type="text" id="guest" aria-label="Guest names" placeholder="Name, or several with commas" autocomplete="off"><button id="add">Add</button></form>
        <p class="err" role="alert">${esc(error)}</p>
        <ul>${guests.map((n, i) => `<li>${esc(n)}<button data-do="remove" data-i="${i}" aria-label="Remove ${esc(n)}">×</button></li>`).join('')}</ul>
        <div class="row note"><span>${guests.length} ${guests.length === 1 ? 'guest' : 'guests'}, one wrapped gift each.${sample ? ' These names are samples.' : ''}</span>
          ${guests.length ? '<button class="soft" id="clear" data-do="clear">Clear names</button>' : ''}</div>
        <div>
          <label for="maxSteals">Steals before a gift locks
            <select id="maxSteals">${[[1, '1'], [2, '2'], [3, '3'], [0, 'No limit']].map(([v, t]) => `<option value="${v}" ${v === opts.maxSteals ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          ${check('shuffled', opts.shuffled, 'Shuffle the turn order')}
          ${check('finalSwap', opts.finalSwap, 'First player gets a final swap')}
          ${check('challenges', opts.challenges, 'Win a random challenge to pick a present')}
          ${check('stealChallenges', opts.stealChallenges, '50/50 chance of a challenge before a steal')}
        </div>
        <button class="go" id="start" data-do="start">Start the exchange</button>
      </section></div></div>
      <section class="band rules"><h2>How it works</h2><ol>
        <li><h3>Win a present</h3><p>Beat a random challenge and you get to pick any wrapped present from the pile.</p></li>
        <li><h3>Missed? Go again</h3><p>Players without a present keep taking turns at new challenges until everybody has one.</p></li>
        <li><h3>Start stealing</h3><p>Then each player, in order, keeps their present or trades it for someone else’s. Half the time, you’ll have to win a challenge first. A gift that hits the steal limit locks.</p></li>
        <li><h3>One last swap</h3><p>Going first is a rough deal, so the first player may trade again at the very end.</p></li>
        <li><h3>On the big screen</h3><p>Start Screen Mirroring (AirPlay) on your iPhone, iPad or Mac, then turn on TV mode.</p></li></ol></section>`;
  };

  // What just happened, then what to do now.
  const story = g => {
    if (g.phase !== 'win' && Game.pending(g)) return `Not so fast! Win this challenge to steal ${esc(g.gifts[g.target].name)}.`;
    const last = g.log.at(-1);
    const gift = i => esc(g.gifts[i].name);
    const who = last && esc(g.players[last.by]);
    const news = !last ? 'You’re first!'
      : last.type === 'dare' ? (last.won ? 'Challenge won!' : last.by === g.active ? 'So close! Have another go.' : `No luck for ${who}, who’ll get another try.`)
      : last.type === 'open' ? `${who} opened ${gift(last.gift)}.`
      : last.type === 'failed' ? `${who} lost the challenge, so ${gift(last.gift)} stays put.`
      : last.type === 'keep' ? `${who} is sticking with ${gift(g.gifts.findIndex(x => x.owner === last.by))}.`
      : `${{ free: 'A free steal! ', earned: 'Challenge won! ' }[last.how] ?? ''}${who} stole ${gift(last.gift)} from ${esc(g.players[last.from])}${last.gave >= 0 ? `, who gets ${gift(last.gave)}` : ''}!`;
    const now = {
      win: Game.pending(g) ? 'Win this challenge to pick a present.' : 'Pick any wrapped present.',
      steal: `${last?.type === 'open' ? 'Everybody has a present, so let the stealing begin! ' : ''}${g.stealChallenges ? 'Keep yours or try to steal one. You might have to win a challenge first.' : 'Steal a present or keep yours.'}`,
      swap: 'Trade with anyone, or keep what you have.',
    }[g.phase] ?? '';
    return `${news} ${now}`;
  };

  const tools = () => `<button id="undo" data-do="undo" ${state.past.length ? '' : 'hidden'}>Undo</button>
    <button id="sound" data-do="sound">Sound ${state.sound ? 'on' : 'off'}</button>${tvButton()}`;

  /* ---- Challenges ---- */
  const stage = dare => {
    const g = state.game;
    const stakes = g.phase === 'win'
      ? `${g.gifts.filter(x => x.owner !== null).length} of ${g.gifts.length} presents won so far`
      : `Win and ${esc(g.gifts[g.target].name)} is yours. Lose and you keep what you have.`;
    if (!dare.seen) return `<section class="band floor stage"><div class="fit"><p>${stakes}</p>
      <h2 id="reel">What will it be?</h2><button class="go" id="spin" data-do="spin">Pick my challenge</button></div></section>`;
    const c = CHALLENGES[dare.id];
    const arena = {
      clock: '<div class="big" id="num">0.0</div><button class="go" id="clock" data-do="clock">Start</button>',
      boxes: `<div class="boxes">${[0, 1, 2].map(i => `<button id="b${i}" data-do="box" data-i="${i}" aria-label="Box ${i + 1}">${giftSvg(i)}</button>`).join('')}</div>`,
      taps: '<div class="big" id="num">0</div><button class="go" id="tap" data-do="tap">Tap to start</button>',
    }[c.play] ?? `<div class="big" id="num">${c.secs}</div><button class="go" id="timer" data-do="timer">Start the timer</button>
      <p>The room decides:</p><div class="row"><button id="won" data-do="finish" data-i="1">They did it</button><button id="lost" data-do="finish" data-i="0">Not this time</button></div>`;
    return `<section class="band floor stage"><div class="fit"><h2>${esc(c.name)}</h2><p>${esc(c.text)}</p>
      <div class="arena" id="arena">${arena}</div><button class="soft" id="reroll" data-do="reroll">Give me a different one</button></div></section>`;
  };

  // A running countdown or mini-game. Redrawing the page always stops it.
  let ticker, mini = null;
  const stopTicker = () => { clearInterval(ticker); mini = null; };
  const every = fn => { clearInterval(ticker); ticker = setInterval(fn, 50); };
  const since = () => (performance.now() - mini.from) / 1000;

  // Mini-games announce their own result, then wait for one tap to carry on.
  const verdict = (won, text) => {
    stopTicker();
    play(won ? 'done' : 'steal');
    $('reroll').hidden = true;
    $('arena').insertAdjacentHTML('beforeend', `<p role="status"><b>${text}</b></p><button class="go" id="next" data-do="finish" data-i="${won ? 1 : 0}">${!won ? 'Carry on' : state.game.phase === 'win' ? 'Pick my present' : 'Steal it!'}</button>`);
    TV.fit(state.tv);
    $('next').focus();
  };

  const playScreen = g => {
    const dare = Game.pending(g);
    const name = esc(g.players[g.active]);
    const title = dare && g.phase !== 'win' ? `${name}, earn that steal` : { win: dare ? `${name}, challenge time` : `${name}, pick a present`, steal: `${name}, steal or keep?`, swap: `${name}, last chance to swap` }[g.phase];
    const finished = i => (g.phase === 'win' ? Game.hasGift(g, i) : g.phase === 'steal' && i < g.active);
    const tile = (x, i) => {
      const why = Game.blocked(g, i);
      if (why === 'wrapped') return `<div class="gift"><button class="pick" id="g${i}" data-do="open" data-i="${i}">${giftSvg(i)}<span class="tag"><b>Gift ${i + 1}</b><span class="act">Open</span></span></button></div>`;
      const left = g.maxSteals - x.steals;
      const label = { yours: 'Yours', locked: 'Locked' }[why] ?? '';
      return `<div class="gift"><button class="pick" id="g${i}" data-do="steal" data-i="${i}" ${why ? 'disabled' : ''}>${giftSvg(i, true)}<span class="tag"><b>${esc(x.name)}</b>
        <span>${esc(g.players[x.owner])} has it</span>${g.maxSteals && left > 0 ? `<span>${left} ${left === 1 ? 'steal' : 'steals'} left</span>` : ''}
        ${why ? `<span class="no">${label}</span>` : `<span class="act">${g.phase === 'swap' ? 'Swap' : 'Steal'}</span>`}</span></button>
        <button class="edit" id="e${i}" data-do="rename" data-i="${i}" aria-label="Rename ${esc(x.name)}">Rename</button></div>`;
    };
    return `<header class="band top"><div><p class="brand">${NAME}</p><div aria-live="polite"><h1>${title}</h1><p>${story(g)}</p></div>
        <ol class="order" aria-label="Turn order">${g.players.map((p, i) => `<li class="${i === g.active ? 'now' : finished(i) ? 'had' : ''}">${i + 1}. ${esc(p)}</li>`).join('')}</ol>
        <div class="row">${g.phase !== 'win' && !dare ? '<button class="go" id="keep" data-do="keep">Keep my gift</button>' : ''}${tools()}<button id="quit" data-do="quit">End game</button></div></div>
        ${elephant()}</header>
      ${dare ? stage(dare) : `<section class="band floor"><div class="space"><div class="gifts fit">${g.gifts.map(tile).join('')}</div></div></section>`}`;
  };

  const doneScreen = g => {
    const steals = g.log.filter(x => x.type === 'steal');
    const count = g.players.map((_, i) => steals.filter(x => x.by === i).length);
    const top = Math.max(...count);
    const thieves = g.players.filter((_, i) => count[i] === top);
    const most = Math.max(...g.gifts.map(x => x.steals));
    const hot = g.gifts.filter(x => x.steals === most);
    const tries = g.players.map((_, i) => g.log.filter(x => x.type === 'dare' && x.by === i).length);
    const slow = Math.max(...tries);
    const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
    return `<header class="band top"><div><p class="brand">${NAME}</p><div aria-live="polite"><h1>That’s a wrap!</h1><p>${story(g)}</p></div>
        <div class="row"><button class="go" id="again" data-do="again">Play again</button><button id="copy" data-do="copy">Copy results</button>${tools()}</div></div>${elephant()}</header>
      <section class="band awards">${steals.length ? `
        <div><h2>${esc(thieves.join(' and '))}</h2><p>${thieves.length > 1 ? 'Tied for sneakiest thief, stealing' : 'Sneakiest thief, stealing'} ${times(top)}</p></div>
        <div><h2>${esc(hot.map(x => x.name).join(' and '))}</h2><p>Most wanted, stolen ${times(most)}${hot.length > 1 ? ' each' : ''}</p></div>`
        : '<div><h2>Nobody stole a thing</h2><p>The politest white elephant ever played.</p></div>'}
        ${slow > 1 ? `<div><h2>${esc(g.players.filter((_, i) => tries[i] === slow).join(' and '))}</h2><p>Never gave up, winning a present on try ${slow}</p></div>` : ''}</section>
      <section class="band floor"><div class="card"><h2>Who got what</h2><div class="space"><ul class="haul fit">${g.players.map((p, i) => {
        const at = g.gifts.findIndex(x => x.owner === i);
        return `<li>${giftSvg(at, true)}<div><b>${esc(g.gifts[at].name)}</b>${esc(p)}</div></li>`;
      }).join('')}</ul></div></div></section>`;
  };

  const draw = () => {
    const focused = document.activeElement?.id;
    const g = state.game;
    stopTicker();
    $('app').innerHTML = !g ? setupScreen() : g.phase === 'done' ? doneScreen(g) : playScreen(g);
    TV.fit(state.tv);
    if (focused) $(focused)?.focus({ preventScroll: true });
    save();
  };

  /* ---- Pop-up ---- */
  const showPop = p => {
    pop = p;
    const { type, gift, text = '' } = p;
    $('dlg').innerHTML = type === 'quit'
      ? `<form><h2 id="dlgTitle">End this game?</h2><p>Your guest list stays, but the gifts and steals so far are cleared.</p>
          <div class="row"><button class="go" id="ok">End game</button><button type="button" class="soft" id="cancel" data-do="cancel">Keep playing</button></div></form>`
      : `<form><div class="${type === 'open' ? 'pop' : ''}">${giftSvg(gift, true)}</div>
          <h2 id="dlgTitle">${type === 'open' ? `What’s in gift ${gift + 1}?` : 'Rename this gift'}</h2>
          <input type="text" id="giftName" aria-label="Gift name" maxlength="60" autocomplete="off" placeholder="Type what you unwrapped" value="${esc(text)}">
          <button type="button" class="soft" id="silly" data-do="silly">Make something up</button>
          <div class="row"><button class="go" id="ok">${type === 'open' ? 'Show it off' : 'Save name'}</button><button type="button" class="soft" id="cancel" data-do="cancel">Go back</button></div></form>`;
    if (!$('dlg').open) $('dlg').showModal();
    $('giftName')?.focus();
  };
  const closePop = () => { pop = null; $('dlg').close(); };

  /* ---- Moves ---- */
  const move = next => {
    if (next === state.game) return;
    state.past.push(state.game);
    state.game = next;
    draw();
    if (next.phase === 'done') { play('done'); scrollTo(0, 0); }
  };

  const addGuests = text => {
    const repeats = [];
    error = '';
    for (const name of text.split(/[,\n]/).map(s => s.trim().slice(0, 40)).filter(Boolean)) {
      if (state.guests.some(x => x.toLowerCase() === name.toLowerCase())) repeats.push(name);
      else if (state.guests.length >= 40) { error = 'That’s the limit: 40 guests.'; break; }
      else { state.guests.push(name); state.sample = false; }
    }
    if (repeats.length) error = `Already on the list: ${repeats.join(', ')}. Add an initial to tell them apart.`;
  };

  const actions = {
    remove: i => { state.guests.splice(i, 1); error = ''; draw(); },
    clear: () => { state.guests = []; state.sample = false; error = ''; draw(); $('guest').focus(); },
    start: () => {
      // Include a name that was typed but not added yet.
      const typed = $('guest').value;
      addGuests(typed);
      if (!error && state.guests.length < 2) error = 'Add at least two guests to start.';
      if (error) return draw();
      state.game = Game.create(state.guests, {
        ...state.opts,
        challenges: state.opts.challenges ? CHALLENGES.length : 0,
        stealChallenges: state.opts.stealChallenges ? CHALLENGES.length : 0,
      });
      state.past = [];
      draw();
      scrollTo(0, 0);
    },
    open: i => { play('open'); showPop({ type: 'open', gift: i }); },
    rename: i => showPop({ type: 'rename', gift: i, text: state.game.gifts[i].name }),
    steal: i => {
      const next = Game.steal(state.game, i);
      play(Game.pending(next) ? 'open' : 'steal');
      move(next);
      scrollTo({ top: 0, behavior: 'smooth' });
    },
    keep: () => move(Game.keep(state.game)),
    undo: () => { state.game = state.past.pop() ?? state.game; draw(); },
    // Only the button changes, so a running countdown keeps going.
    sound: () => { state.sound = !state.sound; $('sound').textContent = `Sound ${state.sound ? 'on' : 'off'}`; save(); },
    spin: () => {
      const dare = Game.pending(state.game);
      const land = () => { dare.seen = true; draw(); play('open'); };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return land();
      $('spin').disabled = true;
      mini = { from: performance.now() };
      const names = Game.shuffle(CHALLENGES.map(c => c.name));
      every(() => {
        if (since() > 1.5) return land();
        $('reel').textContent = names[Math.floor(since() * 12) % names.length];
      });
    },
    reroll: () => { state.game = Game.redeal(state.game); draw(); },
    finish: won => {
      if (won) play('done');
      move(Game.finishDare(state.game, Boolean(won)));
      scrollTo(0, 0);
    },
    timer: () => {
      const { secs } = CHALLENGES[Game.pending(state.game).id];
      mini = { from: performance.now() };
      $('timer').textContent = 'Restart the timer';
      every(() => {
        const left = Math.max(0, secs - since());
        $('num').textContent = left ? Math.ceil(left) : 'Time!';
        if (!left) { stopTicker(); play('steal'); }
      });
    },
    clock: () => {
      if (!mini) {
        mini = { from: performance.now() };
        $('clock').textContent = 'Stop';
        $('reroll').hidden = true;
        return every(() => { $('num').textContent = since() < 3 ? since().toFixed(1) : '?'; });
      }
      const time = since();
      $('clock').hidden = true;
      $('num').textContent = time.toFixed(2);
      verdict(Math.abs(time - 7) <= .5, Math.abs(time - 7) <= .5 ? 'So close to 7 it counts!' : time < 7 ? 'Too early!' : 'Too late!');
    },
    box: i => {
      const at = Math.floor(Math.random() * 3);
      for (const n of [0, 1, 2]) {
        $(`b${n}`).disabled = true;
        if (n === at) $(`b${n}`).innerHTML = elephant();
        else $(`b${n}`).className = 'miss';
      }
      verdict(i === at, i === at ? 'You found the elephant!' : `The elephant was in box ${at + 1}.`);
    },
    tap: () => {
      if (!mini) {
        mini = { from: performance.now(), taps: 0 };
        $('reroll').hidden = true;
        every(() => {
          $('tap').textContent = `Tap! ${Math.max(0, 6 - since()).toFixed(1)}`;
          if (since() < 6) return;
          const { taps } = mini;
          $('tap').hidden = true;
          verdict(false, `Time! You got to ${taps}.`);
        });
      }
      $('num').textContent = ++mini.taps;
      if (mini.taps >= 30) { $('tap').hidden = true; verdict(true, '30 taps. Those are fast fingers!'); }
    },
    tv: () => {
      state.tv = !state.tv;
      TV.fullscreen(state.tv);
      TV.awake(state.tv);
      // Keep a challenge that's under way; only the button needs to change.
      for (const b of document.querySelectorAll('#tv')) b.textContent = state.tv ? 'Exit TV' : 'TV mode';
      if (mini) { TV.fit(state.tv); save(); } else draw();
    },
    quit: () => showPop({ type: 'quit' }),
    again: () => { state.game = null; state.past = []; draw(); scrollTo(0, 0); },
    cancel: closePop,
    silly: () => {
      const used = [...state.game.gifts.map(x => x.name), $('giftName').value];
      const left = SILLY.filter(x => !used.includes(x));
      $('giftName').value = Game.shuffle(left.length ? left : SILLY)[0];
    },
    copy: async () => {
      const g = state.game;
      const text = `${NAME}\n` + g.players.map((p, i) => `${p}: ${g.gifts.find(x => x.owner === i).name}`).join('\n');
      try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; }
      catch { $('copy').textContent = 'Copy was blocked'; }
    },
  };

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (b) actions[b.dataset.do](Number(b.dataset.i));
  });

  document.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'addForm') {
      addGuests($('guest').value);
      draw();
      $('guest').focus();
      return;
    }
    const { type, gift } = pop;
    const name = $('giftName')?.value.trim() || `Gift ${(gift ?? 0) + 1}`;
    closePop();
    if (type === 'quit') actions.again();
    if (type === 'rename') move(Game.rename(state.game, gift, name));
    if (type === 'open') { move(Game.open(state.game, gift, name)); scrollTo({ top: 0, behavior: 'smooth' }); }
  });

  document.addEventListener('change', e => {
    const { id, checked, value } = e.target;
    if (id === 'maxSteals') state.opts.maxSteals = Number(value);
    if (id === 'shuffled' || id === 'finalSwap' || id === 'challenges' || id === 'stealChallenges') state.opts[id] = checked;
    save();
  });

  $('dlg').addEventListener('close', () => { pop = null; });

  // Refit when the device turns, but not when an on-screen keyboard opens.
  const typing = () => document.activeElement?.matches('input[type=text]');
  addEventListener('resize', () => { if (!typing()) TV.fit(state.tv); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!typing()) TV.fit(state.tv); }, 300));
  document.addEventListener('visibilitychange', () => { if (state.tv) TV.awake(true); });
  document.fonts?.ready.then(() => TV.fit(state.tv));

  /* ---- Start up ---- */
  const boot = kept => {
    try {
      const old = kept?.state ?? JSON.parse(localStorage.getItem(KEY));
      // Saves from before a setting existed still get its default.
      if (old) state = { ...state, ...old, opts: { ...state.opts, ...old.opts } };
      if (state.game && !('deck' in state.game)) {
        state.game = Game.upgrade(state.game, CHALLENGES.length);
        state.past = [];
      }
    } catch { /* start fresh */ }
    draw();
    if (kept?.guest && $('guest')) $('guest').value = kept.guest;
    if (kept?.pop) showPop(kept.pop);
  };
  // When published as a Claude artifact, carry the game across page updates.
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ state, guest: $('guest')?.value, pop: pop && { ...pop, text: $('giftName')?.value } }));
  if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
