// Plays random games in a real browser and checks the rules and odds.
const { chromium, devices } = require('playwright');
const assert = require('assert');
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext(devices['iPhone 13'])).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + __dirname + '/index.html');
  const r = await page.evaluate(() => {
    const out = {games: 0, refills: 0, sevens: 0};
    const ok = (x, m) => { if (!x) throw Error(m); };
    const fix = (hand, o = {}) => { S = newGame(['A', 'B', 'C'], {oneCard: true, sevenEnds: true}); for (const c of hand) { S.players[0].nums.push(c); S.deck[c]--; } Object.assign(S.players[0], o); };
    ok(sum(FULL) === 94, 'deck size');
    fix(['12', '5']); ok(Math.abs(odds(S.players[0]).bust - 15 / 92) < 1e-9, 'bust odds');
    ok(Math.abs(bustIn(S.players[0], 1) - 15 / 92) < 1e-9, 'bustIn 1');
    ok(score({nums: ['12', '5'], mods: ['x2', '+4'], st: 'in'}) === 38, 'score');
    // three-card odds against simulation
    let hits = 0; const T = 60000, bag = CARDS.flatMap(c => Array(S.deck[c]).fill(c));
    for (let t = 0; t < T; t++) {
      const d = [...bag], h = new Set(['12', '5']); let sc = 0;
      for (let k = 0; k < 3; k++) { const c = d.splice(Math.random() * d.length | 0, 1)[0];
        if (c === 'Second Chance') sc = 1; else if (isNum(c)) { if (!h.has(c)) h.add(c); else if (sc) sc = 0; else { hits++; break; } } }
    }
    ok(Math.abs(hits / T - bustIn(S.players[0], 3)) < .01, 'bustIn 3');
    fix(['5']); S.players[0].sc = 1; S.deck['Second Chance']--; draw('5');
    ok(S.players[0].st === 'in' && !S.players[0].sc && S.cur === 1, 'second chance');
    fix(['5']); draw('Flip Three'); ok(ask(), 'ask'); give(1); draw('Freeze'); ok(!ask() && who() === 1, 'freeze held');
    draw('3'); draw('4'); ok(ask().card === 'Freeze' && ask().by === 1, 'freeze after three'); give(0);
    ok(S.players[0].st === 'frozen' && S.cur === 1, 'turn passes on');
    fix(['1', '2', '3', '4', '5', '6']); draw('7'); ok(S.phase === 'over' && S.players[0].total === 43, 'flip 7 bonus');
    // House turns: keep flipping until stay, bust or freeze
    fix(['5']); S.oneCard = false; draw('6'); draw('+4'); ok(S.cur === 0, 'keeps turn');
    draw('Flip Three'); give(1); draw('1'); draw('2'); ok(who() === 1, 'target flips'); draw('3'); ok(who() === 0, 'back to drawer');
    draw('Freeze'); give(2); ok(S.cur === 0, 'still drawing'); draw('6'); ok(S.players[0].st === 'bust' && S.cur === 1, 'bust passes');
    fix(['5']); S.oneCard = false; stay(); ok(S.cur === 1, 'stay passes'); draw('Freeze'); give(1); ok(S.cur === 2, 'freeze passes');
    // House Flip 7: that player banks with +15, the others play on
    fix(['1', '2', '3', '4', '5', '6']); S.oneCard = S.sevenEnds = false; draw('7');
    ok(S.phase === 'play' && S.cur === 1 && score(S.players[0]) === 43, 'plays on after flip 7');
    draw('9'); stay(); stay(); ok(S.phase === 'over' && S.players[0].total === 43 && S.players[1].total === 9, 'house flip 7 scores');
    fix(['1', '2', '3', '4', '5', '6']); S.oneCard = S.sevenEnds = false; draw('Flip Three'); give(0); draw('Freeze'); draw('7');
    ok(!flip() && ask().card === 'Freeze' && !targets(ask()).includes(0), 'held freeze still given'); give(1); ok(who() === 2, 'next after freeze');
    fix([]); S.deck['0'] = 0; S.gone['0'] = 1; draw('0'); ok(!S.players[0].nums.length, 'count blocks');
    plain = true; draw('0'); ok(S.players[0].nums.length === 1 && !S.gone['0'], 'scores only never blocks'); plain = false;
    // Seats: roles follow the player, not the chair
    fix(['5']); S.oneCard = false; draw('Flip Three'); give(2); draw('Freeze'); swapSeats(2, 1); swapSeats(1, 0);
    ok(S.players.map(p => p.name).join('') === 'CAB' && who() === 0 && S.cur === 1 && S.first === 1, 'roles move');
    draw('1'); draw('2'); ok(ask().by === 0, 'asker moves'); give(0); ok(S.cur === 1 && S.players[1].nums[0] === '5', 'hand moves');
    stay(); ok(S.players[S.cur].name === 'B', 'new order'); stay(); ok(S.phase === 'over', 'over'); nextRound(); ok(S.players[S.cur].name === 'B', 'next starter');
    // Opening deal: one card each, then full turns from the first player
    S = newGame(['A', 'B', 'C']); ok(S.deal, 'deal on by default');
    draw('5'); ok(S.cur === 1, 'deal passes'); draw('Freeze'); give(2); ok(!S.deal && S.cur === 0, 'frozen skipped, deal over');
    draw('6'); draw('7'); ok(S.cur === 0, 'then keeps flipping'); stay(); ok(S.cur === 1, 'B next'); draw('3'); stay();
    ok(S.phase === 'over', 'over'); nextRound(); ok(S.deal && S.cur === 1, 'deals each round');
    draw('Flip Three'); give(2); draw('1'); draw('2'); draw('3'); ok(S.cur === 2 && S.deal, 'flip three target still dealt'); draw('4'); draw('8'); ok(!S.deal && S.cur === 1, 'back to starter');
    S = newGame(['A', 'B', 'C']); draw('5'); setRule('noDeal'); ok(!S.deal && S.cur === 0, 'off mid-deal'); setRule('noDeal'); ok(!S.deal, 'on waits for next round');
    S = newGame(['A', 'B']); setRule('noDeal'); ok(!S.deal, 'off before start'); draw('5'); ok(S.cur === 0, 'no deal');
    // Joining between rounds
    S = newGame(['A', 'B']); draw('5'); ok(!canJoin(), 'not mid-round'); draw('6'); stay(); stay(); ok(S.phase === 'over' && canJoin(), 'on scores');
    join('C', 12); swapSeats(2, 1); nextRound(); ok(S.players[S.cur].name === 'C' && S.deal && canJoin(), 'newcomer is dealt in');
    join('D', 0); draw('1'); draw('2'); draw('3'); ok(S.deal && S.players[S.cur].name === 'A', 'order'); draw('4'); ok(!S.deal && S.players[S.cur].name === 'C', 'all dealt');
    for (let i = 0; i < 4; i++) stay(); ok(S.players.map(p => p.name + p.total).join() === 'A9,C13,B8,D3', S.players.map(p => p.name + p.total).join());
    // Leaving
    const who3 = () => S.players[S.cur].name, total = () => sum(S.deck) + sum(S.gone) + S.players.reduce((a, p) => a + p.nums.length + p.mods.length + p.acts.length + p.sc, 0);
    S = newGame(['A', 'B', 'C']); leave(0); ok(who3() === 'B' && S.deal, 'starter leaves in deal'); draw('5'); leave(1); ok(!S.deal && who3() === 'B', 'last undealt leaves');
    S = newGame(['A', 'B', 'C']); draw('5'); draw('6'); draw('7'); leave(2); ok(who3() === 'A' && total() === 94, 'later seat leaves'); stay(); leave(1); ok(S.phase === 'over' && S.players[0].total === 5, 'round ends');
    S = newGame(['A', 'B', 'C']); draw('5'); draw('6'); draw('7'); stay(); leave(1); ok(who3() === 'C', 'on turn leaves'); leave(0); ok(who3() === 'C' && !canLeave(), 'last one stays'); leave(0); ok(S.players.length === 1, 'never empty');
    S = newGame(['A', 'B', 'C']); draw('5'); draw('6'); draw('7'); stay(); stay(); stay(); leave(0); ok(S.gone['5'] === 1, 'cards discarded'); nextRound(); ok(who3() === 'B', 'next starter after leave'); 
    S = newGame(['A', 'B']); draw('Flip Three'); give(1); ok(!canLeave(), 'not in flip three');
    const count = () => sum(S.deck) + sum(S.gone) + S.asks.length + S.flips.reduce((a, f) => a + f.held.length, 0) + S.players.reduce((a, p) => a + p.nums.length + p.mods.length + p.acts.length + p.sc, 0);
    for (let g = 0; g < 300; g++) {
      S = newGame(['A', 'B', 'C', 'D'].slice(0, 1 + g % 4), {oneCard: g % 8 > 3, sevenEnds: g % 16 > 7, noDeal: g % 32 > 15});
      for (let k = 0; k < 5000; k++) {
        ok(count() === 94, 'card lost');
        if (S.players.length > 2 && canLeave() && Math.random() < .002) { leave(Math.random() * S.players.length | 0); continue; }
        if (S.phase === 'over') { if (S.players.some(p => p.st === 'flip7')) out.sevens++; if (winner()) break; nextRound(); continue; }
        if (ask()) { const t = targets(ask()); give(t[Math.random() * t.length | 0]); continue; }
        ok(sum(S.deck) > 0, 'empty deck'); ok(S.players[who()].st === 'in', 'inactive turn');
        if (!flip() && !S.deal && score(S.players[S.cur]) > 25) { stay(); continue; }
        const d = CARDS.flatMap(c => Array(S.deck[c]).fill(c)); draw(d[Math.random() * d.length | 0]);
        if (S.msg.startsWith('Deck ran')) out.refills++;
      }
      ok(winner(), 'game never ended'); out.games++;
    }
    S = blank(['', '', '']); past = []; render(); return out;
  });
  assert(r.games === 300 && r.refills > 0);
  // Through the interface
  await page.fill('#n0', 'Ana <b>'); await page.fill('#n1', 'Ben'); 
  const rule = async k => { await page.tap('#rules'); await page.tap('#r-' + k); if (process.argv[2]) await page.screenshot({path: process.argv[2] + '/rules.png'}); await page.tap('[data-do=close]'); };
  assert((await page.innerText('#rules')).includes('3 of 3')); await rule('sevenEnds'); await rule('sevenEnds'); await rule('oneCard'); await page.tap('#start');
  const card = c => page.tap(`.pad [data-v="${c}"]`);
  for (const c of ['12', '9', '8', '7', '+4', '11']) await card(c);
  await card('Flip Three'); await page.tap('dialog [data-v="1"]');
  assert(await page.isDisabled('#stay'));
  await page.tap('#undo'); await page.tap('dialog [data-do=undo]');
  const text = await page.innerText('.odds'); assert(text.includes('Ana <b>'), text);
  await page.reload(); assert.equal(await page.innerText('.odds'), text);
  for (const w of [360, 390, 720]) {
    await page.setViewportSize({width: w, height: 760});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow ' + w);
  }
  await page.tap('#menu'); await rule('oneCard'); await card('2'); assert((await page.innerText('.odds h2')) === 'Ana <b>');
  await page.tap('#undo'); await page.tap('#undo');
  // Changing seats
  await page.tap('#menu'); await page.tap('#seats'); await page.tap('#u2');
  if (process.argv[2]) await page.screenshot({path: process.argv[2] + '/seats.png'});
  await page.tap('[data-do=close]'); assert((await page.innerText('.players')).replace(/\n/g, ' ').match(/Ana.*Player 3.*Ben/)); await page.tap('#undo');
  // Scores only
  const seen = () => page.innerText('#app');
  const flick = async () => { await page.tap('#menu'); await page.tap('#plain'); await page.tap('[data-do=close]'); };
  await flick(); const t = await seen();
  assert(!/%| left|in deck|bust on|averages/.test(t) && /points in hand/.test(t), t); assert(!await page.$('#deck'));
  await card('Flip Three'); assert(!(await page.innerText('dialog')).includes('%')); await page.tap('dialog [data-do=undo]');
  await page.reload(); assert.equal(await seen(), t);
  if (process.argv[2]) await page.screenshot({path: process.argv[2] + '/plain.png', fullPage: true});
  await flick(); assert(/bust on[^]*averages[^]* left/.test(await seen()));
  if (process.argv[2]) {
    const d = process.argv[2]; await page.setViewportSize({width: 390, height: 700});
    await page.screenshot({path: d + '/play.png', fullPage: true});
    await card('Flip Three'); await page.screenshot({path: d + '/ask.png'}); await page.tap('dialog [data-v="0"]');
    await card('12'); await page.tap('#stay'); await page.tap('#stay');
    await page.tap('#seats2'); await page.tap('#x1'); await page.screenshot({path: d + '/leave.png'}); await page.tap('#leave');
    assert(!(await page.innerText('dialog')).includes('Ben')); await page.tap('[data-do=close]'); await page.tap('#undo'); assert((await page.innerText('.res')).includes('Ben'));
    await page.setViewportSize({width: 360, height: 700}); await page.tap('#seats2'); assert(await page.evaluate(() => Math.abs($('u1').getBoundingClientRect().top - $('x1').getBoundingClientRect().top) < 1), 'seat row wraps'); await page.fill('#g-name', 'Cy <i>'); await page.fill('#g-pts', '25'); await page.screenshot({path: d + '/seats.png'});
    await page.tap('#join'); assert.equal(await page.inputValue('#g-name'), ''); await page.tap('[data-do=close]');
    assert((await page.innerText('.res')).includes('Cy <i>')); await page.waitForTimeout(2700); await page.screenshot({path: d + '/over.png'});
    await page.tap('#menu'); await page.tap('[data-do=setup]'); await page.screenshot({path: d + '/setup.png'});
  }
  assert.deepEqual(errors, []);
  console.log('ok', r); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
