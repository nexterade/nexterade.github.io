// Gradual blur and scroll parallax.
(() => {
  // Stacked backdrop-filter layers: blur grows exponentially toward the bottom edge.
  const LAYERS = 6, STRENGTH = 2;
  const blur = document.createElement('div');
  blur.className = 'gblur'; blur.setAttribute('aria-hidden', 'true');
  for (let i = 1; i <= LAYERS; i++) {
    const p = i / LAYERS, eased = p * p * (3 - 2 * p), step = 100 / LAYERS;
    const stops = [`transparent ${step * (i - 1)}%`, `black ${step * i}%`];
    if (i + 1 <= LAYERS) stops.push(`black ${step * (i + 1)}%`);
    if (i + 2 <= LAYERS) stops.push(`transparent ${step * (i + 2)}%`);
    const layer = document.createElement('i'), mask = `linear-gradient(${stops})`;
    const filter = `blur(${(2 ** (eased * 4) * .0625 * STRENGTH).toFixed(3)}rem)`;
    Object.assign(layer.style, { maskImage: mask, webkitMaskImage: mask, backdropFilter: filter, webkitBackdropFilter: filter });
    blur.append(layer);
  }
  document.body.append(blur);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 861px)');
  const hero = document.querySelector('.hero');
  // [selector, speed]: positive lags behind the scroll (far), negative runs ahead (near).
  const layers = [['.visual-grid', .16], ['.visual-glow', .24], ['.orbit-one', -.07], ['.orbit-two', .1],
    ['.hero-symbol', .06], ['.chip-top', -.14], ['.chip-bottom', -.09], ['.hero-copy', .12]]
    .map(([s, speed]) => [document.querySelector(s), speed]).filter(([el]) => el);
  const heads = [...document.querySelectorAll('.head h2')];
  let queued = false;
  const frame = () => {
    queued = false;
    // Hide the blur near the end so the footer stays readable.
    blur.classList.toggle('off', scrollY >= document.documentElement.scrollHeight - innerHeight - 90);
    const off = still.matches, y = Math.min(scrollY, hero.offsetHeight);
    layers.forEach(([el, speed]) => {
      const skip = off || (!wide.matches && el.matches('.hero-copy, .chip-top'));
      // The symbol and chips already animate `translate` in hero.css, which would override it.
      const prop = el.matches('.hero-symbol, .float-chip') ? 'transform' : 'translate';
      const shift = (y * speed).toFixed(1);
      el.style[prop] = skip ? '' : prop === 'transform' ? `translateY(${shift}px)${el.matches('.hero-symbol') ? ' rotate(-8deg)' : ''}` : `0 ${shift}px`;
    });
    heads.forEach(h => {
      const d = h.parentElement.getBoundingClientRect().top - innerHeight / 2;
      h.style.translate = off ? '' : `0 ${Math.max(-18, Math.min(18, d * .06)).toFixed(1)}px`;
    });
  };
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  still.addEventListener?.('change', request);
  request();
})();
