(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {get(k){try{return localStorage.getItem(k)}catch{return null}}, set(k,v){try{localStorage.setItem(k,v)}catch{}}};
  const el = html => { document.body.insertAdjacentHTML('beforeend', html); return document.body.lastElementChild; };

  if (!still && !sessionStorageSeen()) {
    const intro = el('<div class="intro" aria-hidden="true"><b>H↗</b>HIKARI<i></i></div>');
    setTimeout(() => intro.remove(), 1800);
  }
  function sessionStorageSeen(){try{const s=sessionStorage.getItem('intro');sessionStorage.setItem('intro','1');return s}catch{return false}}

  const wipe = el('<div class="wipe" aria-hidden="true"></div>');
  const go = id => {
    if (!still) { wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go'); }
    setTimeout(() => { document.getElementById(id)?.scrollIntoView({behavior: still ? 'auto' : 'smooth'}); history.replaceState(null,'','#'+id); }, still ? 0 : 180);
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.hash.slice(1)); }));

  let sound = store.get('sound') === '1', ctx;
  const beep = () => {
    if (!sound) return;
    try {
      ctx ??= new AudioContext();
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.frequency.value = 660; g.gain.setValueAtTime(.04,t); g.gain.exponentialRampToValueAtTime(.001,t+.06);
      o.connect(g).connect(ctx.destination); o.start(); o.stop(t+.06);
    } catch {}
  };
  document.addEventListener('click', e => { if (e.target.closest('a,button')) beep(); });

  const bar = el('<div class="toolbar"><button class="tool-btn" id="bCmd">Ctrl K</button><button class="tool-btn" id="bTerm">~/</button><button class="tool-btn" id="bSound"></button><input type="color" id="accent" aria-label="Warna aksen"></div>');
  const label = () => { $('#bSound').textContent = sound ? '🔊' : '🔇'; $('#bSound').setAttribute('aria-label','Suara'); $('#bSound').setAttribute('aria-pressed',sound); };
  $('#bSound').onclick = () => { sound = !sound; store.set('sound', sound ? '1' : '0'); label(); beep(); };
  label();
  const setAccent = c => { document.documentElement.style.setProperty('--lime', c); $('#accent').value = c; };
  setAccent(store.get('accent') || '#c5ee34');
  $('#accent').oninput = e => { setAccent(e.target.value); store.set('accent', e.target.value); };

  const dialog = (name, html) => {
    const d = el(`<dialog aria-label="${name}"><button class="x-btn" aria-label="Tutup">ESC ✕</button>${html}</dialog>`);
    d.querySelector('.x-btn').onclick = () => d.close();
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    return d;
  };
  const show = d => { $$('dialog[open]').forEach(o => o.close()); d.showModal(); };

  const term = dialog('Terminal', '<p>hikari://terminal</p><div id="termOut" aria-live="polite">Ketik help\n</div><input id="termIn" aria-label="Perintah terminal" autocomplete="off" autocapitalize="off">');
  const text = s => $(s)?.innerText.trim() || '';
  const titles = () => $$('.project-card h3').map((h,i) => `${i+1}. ${h.innerText}`).join('\n');
  const run = raw => {
    const c = raw.trim().toLowerCase().replace(/^(cd |cat )?~\//,''), out = $('#termOut');
    if (c === 'clear') return out.textContent = '';
    let r = 'command not found: ' + c;
    if (c === 'help') r = '~/about  ~/projects  ~/contact  open <nomor>  clear';
    else if (c === 'about') r = text('.about-body');
    else if (c === 'projects') r = titles();
    else if (c === 'contact') r = Object.values(window.HIKARI_PROFILE?.links || {}).join('\n');
    else if (/^open \d+$/.test(c) && $$('.project-card')[c.slice(5)-1]) return preview($$('.project-card')[c.slice(5)-1]);
    out.textContent += `$ ${raw}\n${r}\n`; out.scrollTop = out.scrollHeight;
  };
  $('#termIn').onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { run(e.target.value); e.target.value = ''; } };
  const openTerm = () => { show(term); $('#termIn').focus(); };

  const view = dialog('Preview proyek', '<div id="peekBody"></div>');
  function preview(card){
    const copy = card.cloneNode(true);
    copy.querySelector('.peek')?.remove();
    copy.removeAttribute('style'); copy.classList.add('is-visible'); copy.classList.remove('reveal');
    $('#peekBody').replaceChildren(copy); show(view);
  }
  $$('.project-card').forEach(card => {
    const b = document.createElement('button');
    b.className = 'peek'; b.textContent = 'Preview ▸'; b.onclick = () => preview(card);
    card.append(b);
  });

  const commands = [
    ...[['home','Overview'],['about','About'],['projects','Projects'],['stack','Toolkit'],['contact','Contact']].map(([id,n]) => ['Buka '+n, () => go(id)]),
    ['Terminal', openTerm],
    ['Suara on/off', () => $('#bSound').click()],
    ...$$('.project-card').map(c => ['Preview ' + c.querySelector('h3').innerText, () => preview(c)]),
    ['GitHub', () => open(window.HIKARI_PROFILE?.links?.github, '_blank', 'noopener')]
  ];
  const pal = dialog('Command palette', '<input id="cmdIn" placeholder="Cari perintah…" aria-label="Cari perintah" autocomplete="off"><div id="cmdList"></div>');
  let found = [], sel = 0;
  const pick = i => { const f = found[i]; if (f) { pal.close(); f[1](); } };
  const draw = () => {
    const q = $('#cmdIn').value.toLowerCase();
    found = commands.filter(c => c[0].toLowerCase().includes(q));
    $('#cmdList').replaceChildren(...found.map((c,i) => { const b = document.createElement('button'); b.textContent = c[0]; b.className = i === sel ? 'sel' : ''; b.onclick = () => pick(i); return b; }));
    $('#cmdList .sel')?.scrollIntoView({block:'nearest'});
  };
  const openPal = () => { $('#cmdIn').value = ''; sel = 0; draw(); show(pal); $('#cmdIn').focus(); };
  $('#cmdIn').oninput = () => { sel = 0; draw(); };
  $('#cmdIn').onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % (found.length || 1); draw(); }
    if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
  };
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPal(); } });
  $('#bCmd').onclick = openPal; $('#bTerm').onclick = openTerm;
})();

(() => {
  document.addEventListener('click', e => {
    const b = e.target.closest('.copy'); if (!b) return;
    navigator.clipboard?.writeText(b.previousElementSibling.textContent).then(() => b.textContent = 'Tersalin ✓', () => b.textContent = 'Gagal, salin manual');
  });
  document.querySelectorAll('.gh').forEach(async el => {
    try {
      const r = await fetch('https://api.github.com/repos/nexterade/' + el.dataset.repo);
      if (!r.ok) return;
      const d = await r.json();
      el.textContent = `★ ${d.stargazers_count} · diperbarui ${new Date(d.pushed_at).toLocaleDateString('id-ID')}`;
    } catch {}
  });
  const fromHash = () => document.querySelector('#p-' + CSS.escape(location.hash.slice(1)) + ' > .peek')?.click();
  addEventListener('hashchange', fromHash); fromHash();
})();
