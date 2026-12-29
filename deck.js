// Card carousel and headline morph.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const deck = document.querySelector('.deck');
  const cards = [...deck.children], last = cards.length - 1;
  let pos = 2, startX = 0, startPos = 0, moved = false, down = false, wheel = 0;
  const clamp = v => Math.max(0, Math.min(last, v));
  const draw = () => cards.forEach((c, i) => {
    const d = i - Math.round(pos);
    c.style.setProperty('--a', (i - pos) / cards.length);
    c.style.zIndex = cards.length - Math.abs(d);
    c.style.opacity = Math.max(.25, 1 - Math.abs(d) * .25);
  });
  const go = v => { pos = clamp(v); draw(); };
  deck.addEventListener('pointerdown', e => { down = true; moved = false; startX = e.clientX; startPos = pos; });
  addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 6) { moved = true; deck.classList.add('dragging'); }
    if (moved) go(startPos - dx / 130);
  });
  const up = () => { if (!down) return; down = false; deck.classList.remove('dragging'); go(Math.round(pos)); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  // A drag is not a click; a click on a side card brings it to the front first.
  deck.addEventListener('click', e => {
    const card = e.target.closest('.deck-card'); if (!card) return;
    const i = cards.indexOf(card);
    if (moved || i !== Math.round(pos)) { e.preventDefault(); e.stopImmediatePropagation(); if (!moved) go(i); return; }
    if (card.hash) { e.preventDefault(); document.querySelector(card.hash).scrollIntoView(); }
  }, true);
  // The wheel turns the cards, then hands back to the page at either end.
  deck.addEventListener('wheel', e => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if ((d < 0 && pos <= 0) || (d > 0 && pos >= last)) return;
    e.preventDefault(); wheel += d;
    if (Math.abs(wheel) >= 50) { go(Math.round(pos) + Math.sign(wheel)); wheel = 0; }
  }, { passive: false });
  deck.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); go(Math.round(pos) + step); }
  });
  deck.addEventListener('focusin', e => { const i = cards.indexOf(e.target); if (i >= 0 && !down) go(i); });
  document.querySelectorAll('[data-step]').forEach(b => b.onclick = () => go(Math.round(pos) + +b.dataset.step));
  draw();

  // Gooey morph: two stacked words blur into each other, an alpha threshold keeps the edges solid.
  const morph = document.querySelector('.morph');
  if (still || !morph) return;
  document.body.insertAdjacentHTML('beforeend', '<svg aria-hidden="true" width="0" height="0" style="position:absolute"><filter id="goo"><feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 255 -140"/></filter></svg>');
  const words = morph.dataset.words.split('|');
  morph.setAttribute('aria-label', words[0]);
  morph.innerHTML = `<b aria-hidden="true">${words[0]}</b><b aria-hidden="true"></b>`;
  const [a, b] = morph.children;
  const set = (el, f) => { el.style.filter = f >= 1 ? '' : `blur(${Math.min(4 / f - 4, 40)}px)`; el.style.opacity = f ** .4; };
  let n = 0;
  const run = () => {
    if (document.hidden || morph.getBoundingClientRect().bottom < 0) return setTimeout(run, 2600);
    b.textContent = words[(n + 1) % words.length];
    morph.classList.add('busy');
    let t0;
    const step = t => {
      t0 ??= t;
      const f = Math.min(1, (t - t0) / 900);
      set(a, Math.max(1 - f, .0001)); set(b, Math.max(f, .0001));
      if (f < 1) return requestAnimationFrame(step);
      n = (n + 1) % words.length;
      a.textContent = words[n]; b.textContent = '';
      set(a, 1); b.style.opacity = 0; morph.classList.remove('busy');
      setTimeout(run, 2600);
    };
    requestAnimationFrame(step);
  };
  b.style.opacity = 0;
  setTimeout(run, 2600);
})();
