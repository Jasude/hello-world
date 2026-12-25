// TV mode: fits each screen on one wide page, with no scrolling, for AirPlay or a TV cable.
// The page is laid out on an imaginary screen of a set size, then scaled to fit the
// real one. A phone, a laptop and a TV all end up showing the same picture.
{
  const root = document.documentElement;
  const all = sel => document.querySelectorAll(sel);

  // Centers an item in the space around it, scaled to fit.
  const place = (el, width, height, scale) => {
    const box = el.parentElement;
    el.style.transform = `translate(${(box.clientWidth - width * scale) / 2}px, ${(box.clientHeight - height * scale) / 2}px) scale(${scale})`;
  };
  const scaleFor = (el, width, height, most) =>
    Math.min(el.parentElement.clientWidth / width, el.parentElement.clientHeight / height, most);

  const fitBox = (el, width, most) => {
    el.style.width = `${width}px`;
    place(el, width, el.offsetHeight, scaleFor(el, width, el.offsetHeight, most));
  };

  // Tries every number of columns and keeps whichever makes the items biggest.
  const fitGrid = (el, itemWidth, gap, most) => {
    let best = { scale: 0 };
    const set = cols => {
      const width = cols * (itemWidth + gap) - gap;
      el.style.width = `${width}px`;
      el.style.gridTemplateColumns = `repeat(${cols}, ${itemWidth}px)`;
      return { cols, width, height: el.offsetHeight };
    };
    for (let cols = 1; cols <= el.children.length; cols++) {
      const size = set(cols);
      const scale = scaleFor(el, size.width, size.height, most);
      if (scale > best.scale) best = { ...size, scale };
    }
    set(best.cols);
    place(el, best.width, best.height, best.scale);
  };

  // Long guest lists get smaller name tags. If that isn't enough, only the players
  // coming up next are shown, so the text stays readable from the couch.
  const fitOrder = list => {
    const side = list.closest('.top');
    const tooTall = () => side.scrollHeight > side.clientHeight;
    for (let size = 19; size >= 14 && tooTall(); size--) list.style.fontSize = `${size}px`;
    if (!tooTall()) return;
    const tags = [...list.children];
    const now = tags.findIndex(x => x.className === 'now');
    const upNext = [...tags.slice(now), ...tags.slice(0, now)];
    const more = document.createElement('li');
    more.className = 'more';
    list.append(more);
    for (let shown = tags.length - 1; shown >= 1 && tooTall(); shown--) {
      upNext[shown].hidden = true;
      more.textContent = `+ ${tags.length - shown} more`;
    }
  };

  // Call after anything on the page changes size.
  const fit = on => {
    const wide = innerWidth > innerHeight;
    document.getElementById('hint').hidden = !on || wide;
    root.classList.toggle('tv', on && wide);
    for (const el of all('.fit, .order')) el.removeAttribute('style');
    for (const el of all('.order .more')) el.remove();
    for (const el of all('.order [hidden]')) el.hidden = false;
    if (!on || !wide) return;

    // The scene runs edge to edge, but the game stays clear of notches and app buttons.
    const safe = getComputedStyle(document.getElementById('safe'));
    const edge = (side, least) => Math.max(parseFloat(safe[`padding${side}`]) || 0, least);
    const pads = z => ({ top: edge('Top', 72 * z), right: edge('Right', 24 * z), bottom: edge('Bottom', 18 * z), left: edge('Left', 24 * z) });
    // The game itself needs 1150 x 585. Find the biggest zoom where that fits.
    let zoom = Math.min(innerWidth / 1150, innerHeight / 585);
    let pad = pads(zoom);
    while (pad.left + pad.right + 1150 * zoom > innerWidth || pad.top + pad.bottom + 585 * zoom > innerHeight) {
      zoom *= .99;
      pad = pads(zoom);
    }
    root.style.setProperty('--zoom', zoom);
    root.style.setProperty('--wide', `${innerWidth / zoom}px`);
    root.style.setProperty('--tall', `${innerHeight / zoom}px`);
    for (const side in pad) root.style.setProperty(`--${side}`, `${pad[side] / zoom}px`);
    // With a tall strip at the top, the game's name moves up there to free some room.
    root.classList.toggle('strip', pad.top / zoom > 110);

    for (const list of all('.order')) fitOrder(list);
    for (const el of all('.gifts')) fitGrid(el, 190, 18, 1.5);
    for (const el of all('.haul')) fitGrid(el, 270, 28, 1.4);
    for (const el of all('.stage .fit')) fitBox(el, 680, 1.3);
    for (const el of all('.panel')) fitBox(el, 540, 1.1);
  };

  // Hides the browser bars and keeps the screen awake, on devices that allow it.
  let lock;
  const awake = async on => {
    try {
      if (!on) { await lock?.release(); lock = null; }
      else if (document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen');
    } catch { /* not allowed here; TV mode still works */ }
  };
  const fullscreen = async on => {
    try {
      if (on) await root.requestFullscreen();
      else if (document.fullscreenElement) await document.exitFullscreen();
    } catch { /* iPhones don't allow it; TV mode still works */ }
  };

  window.TV = { fit, awake, fullscreen };
}
