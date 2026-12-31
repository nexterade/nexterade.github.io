(() => {
  const cfg = window.HIKARI_PROFILE || {}, links = cfg.links || {};
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  const copy = (text, btn) => {
    const done = t => { btn.textContent = t; setTimeout(() => btn.textContent = 'Copy', 1600); };
    navigator.clipboard ? navigator.clipboard.writeText(text).then(() => done('Copied ✓'), () => done('Copy manually')) : done('Copy manually');
  };

  $$('[data-profile]').forEach(el => { const v = cfg.profile?.[el.dataset.profile]; if (v) el.textContent = v; });
  $$('[data-link]').forEach(el => { const v = links[el.dataset.link]; if (v) el.href = v; });
  $('#year').textContent = new Date().getFullYear();
  const zone = cfg.timeZone || 'Asia/Jakarta';
  const tick = () => { const t = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone }).format(new Date()); $('#clock').textContent = t; $('#localTime').textContent = t + ' WIB'; };
  tick(); setInterval(tick, 10000);

  // Reveal, progress bar, active section
  if ('IntersectionObserver' in window) {
    root.classList.add('js');
    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .08 });
    $$('.reveal').forEach(el => seen.observe(el));
  }
  const sections = $$('main > section');
  const onScroll = () => {
    const max = root.scrollHeight - innerHeight;
    $('#progress').style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + '%';
    let cur = sections[0];
    sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = s; });
    if (max > 0 && scrollY >= max - 2) cur = sections[sections.length - 1];
    $$('.side-link,.dock-link').forEach(a => a.classList.toggle('active', a.hash === '#' + cur.id));
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
  if (matchMedia('(hover: hover)').matches) $$('.card').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px');
  }, { passive: true }));
  const go = id => { document.getElementById(id)?.scrollIntoView(); history.replaceState(null, '', '#' + id); };

  // Hero depth follows the pointer (mouse only)
  if (!still && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const hero = $('.hero'), visual = $('.hero-visual');
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      visual.style.translate = `${((e.clientX - r.left) / r.width - .5) * 8}px ${((e.clientY - r.top) / r.height - .5) * 8}px`;
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { visual.style.translate = ''; });
  }

  // Dropdown panels: only one open, never blocks the page
  const menuEl = $('#tools'), panels = ['#palette', '#terminal'].map($), toolsBtn = $('#toolsBtn');
  const behind = ['.topbar', '.shell', '.dock'].map($);
  const show = p => {
    const open = p === menuEl;
    menuEl.classList.toggle('open', open); menuEl.inert = !open;
    behind.forEach(el => el.inert = open);
    root.style.overflow = open ? 'hidden' : '';
    panels.forEach(x => x.hidden = x !== p);
    toolsBtn.setAttribute('aria-expanded', !!p);
  };
  const anyOpen = () => menuEl.classList.contains('open') || panels.some(p => !p.hidden);
  toolsBtn.onclick = () => { if (anyOpen()) return show(null); show(menuEl); $('#menuClose').focus({ preventScroll: true }); };
  $('#menuClose').onclick = () => { show(null); toolsBtn.focus({ preventScroll: true }); };
  document.addEventListener('pointerdown', e => { if (anyOpen() && !e.target.closest('#tools,.drop,#toolsBtn')) show(null); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && anyOpen()) { show(null); toolsBtn.focus(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
  });

  // Accent, theme, volume
  const COLORS = [['PERNAH Green', '#2bee34'], ['Cyan', '#4fd8e8'], ['Sakura', '#ff8fc7'], ['Amber', '#ffc247'], ['Violet', '#b49bff']];
  const custom = Object.assign(document.createElement('input'), { type: 'color', ariaLabel: 'Custom color' });
  const setAccent = c => {
    if (!/^#[0-9a-f]{6}$/i.test(c)) c = COLORS[0][1];
    root.style.setProperty('--accent', c); custom.value = c;
    const n = parseInt(c.slice(1), 16);
    root.style.setProperty('--on', ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 140 ? '#12160a' : '#fff');
    $$('#swatches button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c));
    store.set('hub-accent-pernah', c);
  };
  COLORS.forEach(([name, c]) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', ariaLabel: name, title: name });
    b.dataset.c = c; b.style.background = c; b.onclick = () => setAccent(c); $('#swatches').append(b);
  });
  custom.oninput = () => setAccent(custom.value); $('#swatches').append(custom);
  setAccent(store.get('hub-accent-pernah') || COLORS[0][1]);

  const light = matchMedia('(prefers-color-scheme: light)');
  let theme = store.get('hub-theme') || 'dark';
  const setTheme = t => {
    theme = t; store.set('hub-theme', t);
    root.dataset.theme = t === 'auto' ? (light.matches ? 'light' : 'dark') : t;
    $$('#themeSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t));
    $('meta[name=theme-color]').content = root.dataset.theme === 'light' ? '#f4f5ef' : '#141414';
  };
  $$('#themeSeg button').forEach(b => b.onclick = () => setTheme(b.dataset.t));
  light.addEventListener?.('change', () => setTheme(theme));
  setTheme(theme);

  let volume = Math.min(100, Math.max(0, Number(store.get('hub-volume')) || 0)), audio;
  const beep = () => {
    if (!volume) return;
    try {
      audio ??= new AudioContext();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.frequency.value = 660; g.gain.setValueAtTime(volume / 1000, t); g.gain.exponentialRampToValueAtTime(.0001, t + .07);
      o.connect(g).connect(audio.destination); o.start(); o.stop(t + .07);
    } catch {}
  };
  const showVolume = () => { $('#vol').value = volume; $('#volOut').textContent = volume ? volume + '%' : 'off'; };
  $('#vol').oninput = e => { volume = +e.target.value; store.set('hub-volume', volume); showVolume(); };
  $('#vol').onchange = beep; showVolume();
  document.addEventListener('click', e => { if (e.target.closest('a,button')) beep(); });

  // Live demo tabs
  const tabs = $$('[role=tab]');
  const tab = name => tabs.forEach(t => {
    const on = t.id === 't-' + name;
    t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
    $('#d-' + t.id.slice(2)).hidden = !on;
  });
  tabs.forEach((t, i) => {
    t.onclick = () => tab(t.id.slice(2));
    t.onkeydown = e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.click(); n.focus();
    };
  });
  tab('desk');

  // DESK: the real app in a frame, loaded only when asked
  let sample = 'welcome.md';
  const deskUrl = () => 'demo/desk/index.html?url=' + encodeURIComponent(new URL('demo/desk/samples/' + sample, location.href).href);
  const bootDesk = () => {
    const f = document.createElement('iframe');
    f.title = 'HIKARI ./DESK live demo'; f.src = deskUrl(); f.allow = 'fullscreen; clipboard-write';
    $('#frame').replaceChildren(f);
    $$('#samples button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === sample));
  };
  $('#boot').onclick = bootDesk;
  $$('#samples button').forEach(b => b.onclick = () => { sample = b.dataset.f; $('#full').href = deskUrl(); bootDesk(); });
  $('#full').href = deskUrl();

  const demo = name => { show(null); tab(name); go('demo'); if (name === 'desk' && !$('#frame iframe')) bootDesk(); };
  $$('[data-demo]').forEach(b => b.onclick = () => demo(b.dataset.demo));

  // CLASH: URI to Mihomo proxy entry
  const decode64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const unquote = s => { try { return decodeURIComponent(s); } catch { return s; } };
  function parse(raw) {
    const uri = raw.trim(), scheme = uri.split('://')[0].toLowerCase();
    if (!['vless', 'vmess', 'trojan', 'ss'].includes(scheme)) throw Error('Scheme must be vless, vmess, trojan or ss.');
    let p, net = 'tcp', host = '', path = '';
    if (scheme === 'vmess') {
      let j; try { j = JSON.parse(decode64(uri.slice(8).split('#')[0])); } catch { throw Error('The vmess body is not valid base64 JSON.'); }
      p = { name: j.ps || 'vmess', type: 'vmess', server: j.add, port: Number(j.port), uuid: j.id, alterId: Number(j.aid) || 0, cipher: j.scy || 'auto', udp: true };
      if (j.tls === 'tls') { p.tls = true; if (j.sni) p.servername = j.sni; }
      net = j.net || 'tcp'; host = j.host || ''; path = j.path || '';
    } else {
      let body = uri.slice(scheme.length + 3);
      const hash = body.indexOf('#'), name = hash < 0 ? scheme : unquote(body.slice(hash + 1)) || scheme;
      if (hash >= 0) body = body.slice(0, hash);
      if (scheme === 'ss' && !body.includes('@')) { try { body = decode64(body.split('?')[0]); } catch { throw Error('The ss body is not valid base64.'); } }
      const at = body.lastIndexOf('@');
      if (at < 0) throw Error('The user@server part is missing.');
      let user = unquote(body.slice(0, at));
      const [addr, query = ''] = body.slice(at + 1).split('?');
      const m = addr.replace(/\/$/, '').match(/^(\[[^\]]+\]|[^:]+):(\d+)$/);
      if (!m) throw Error('Server and port must look like server:port.');
      const q = new URLSearchParams(query);
      p = { name, type: scheme, server: m[1].replace(/^\[|\]$/g, ''), port: Number(m[2]) };
      if (scheme === 'ss') {
        if (!user.includes(':')) { try { user = decode64(user); } catch { throw Error('Cannot read the ss method and password.'); } }
        const c = user.indexOf(':');
        if (c < 1) throw Error('ss needs method:password.');
        p.cipher = user.slice(0, c); p.password = user.slice(c + 1); p.udp = true;
      } else {
        p[scheme === 'vless' ? 'uuid' : 'password'] = user; p.udp = true;
        const sec = q.get('security') || (scheme === 'trojan' ? 'tls' : 'none');
        if (scheme === 'vless' && sec !== 'none') p.tls = true;
        if (q.get('sni')) p[scheme === 'trojan' ? 'sni' : 'servername'] = q.get('sni');
        if (q.get('flow')) p.flow = q.get('flow');
        if (sec === 'reality') p['reality-opts'] = { 'public-key': q.get('pbk') || '', 'short-id': q.get('sid') || '' };
        net = q.get('type') || 'tcp'; host = q.get('host') || ''; path = q.get('path') || q.get('serviceName') || '';
      }
    }
    if (!p.server) throw Error('Server is empty.');
    if (!(p.port >= 1 && p.port <= 65535)) throw Error('Port must be 1 to 65535.');
    if ((p.type === 'vless' || p.type === 'vmess') && !p.uuid) throw Error('UUID is empty.');
    if (p.type === 'trojan' && !p.password) throw Error('Password is empty.');
    if (p.type !== 'ss') {
      if (!['tcp', 'ws', 'grpc'].includes(net)) throw Error('This demo supports only tcp, ws and grpc.');
      if (net !== 'tcp') p.network = net;
      if (net === 'ws') p['ws-opts'] = host ? { path: path || '/', headers: { Host: host } } : { path: path || '/' };
      if (net === 'grpc') p['grpc-opts'] = { 'grpc-service-name': path };
    }
    return p;
  }
  const yaml = (obj, pad) => Object.entries(obj).map(([k, v]) =>
    v && typeof v === 'object' ? `${pad}${k}:\n${yaml(v, pad + '  ')}` : `${pad}${k}: ${typeof v === 'string' ? JSON.stringify(v) : v}`).join('\n');
  let output = '';
  const convert = () => {
    try { output = 'proxies:\n  - ' + yaml(parse($('#uri').value), '    ').slice(4); $('#yaml').textContent = output; }
    catch (e) { output = ''; $('#yaml').textContent = '✗ ' + e.message; }
  };
  $('#convert').onclick = convert; convert();
  $('#copyYaml').onclick = e => output && copy(output, e.target);

  // LAB: scripted console where risky actions default to No
  const MENUS = {
    main: [['1', 'Local mode', () => menu('local', '')], ['2', 'Git mode', () => menu('git', '')]],
    local: [['s', 'Status', () => menu('local', 'branch main · 2 files changed (sample)')], ['l', 'Log', () => menu('local', 'a1f3 docs: update\n9c2e fix: sidebar (sample)')], ['b', 'Back', () => menu('main', '')]],
    git: [['c', 'Commit', () => menu('git', 'commit created (simulation)')], ['p', 'Push', ask], ['b', 'Back', () => menu('main', '')]],
    ask: [['y', 'Yes', () => menu('git', 'push done (simulation)')], ['n', 'No', cancel], ['Enter', 'Default', cancel]]
  };
  const TITLE = { main: 'Main menu', local: 'Local mode', git: 'Git mode', ask: 'Push to remote? [y/N]' };
  function ask() { menu('ask', 'Risky action.'); }
  function cancel() { menu('git', 'Cancelled. Nothing changed.'); }
  function menu(name, msg) {
    $('#labOut').textContent = `[] H I K A R I  ./GIT\n──────────────────────\n${msg ? msg + '\n\n' : ''}${TITLE[name]}\n${MENUS[name].map(m => `  ${m[0]}) ${m[1]}`).join('\n')}\n❯ `;
    $('#labKeys').replaceChildren(...MENUS[name].map(([key, label, run]) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: `${key} · ${label}` });
      b.onclick = () => { run(); $('#labKeys button')?.focus({ preventScroll: true }); }; return b;
    }));
  }
  menu('main', '');

  // Command palette
  const commands = [
    ...[['home', 'Overview'], ['products', 'Products'], ['demo', 'Live demo'], ['about', 'About'], ['contact', 'Contact']].map(([id, n]) => ['Open ' + n, () => go(id)]),
    ['Demo ./DESK', () => demo('desk')], ['Demo /.CLASH', () => demo('clash')], ['Demo ./GIT', () => demo('lab')],
    ['Terminal', () => openTerm()],
    ['GitHub', () => window.open(links.github, '_blank', 'noopener')]
  ];
  let found = [], sel = 0;
  const pick = i => { const f = found[i]; if (f) { show(null); f[1](); } };
  const draw = () => {
    const q = $('#cmdIn').value.toLowerCase();
    found = commands.filter(c => c[0].toLowerCase().includes(q));
    $('#cmdList').replaceChildren(...found.map((c, i) => { const b = Object.assign(document.createElement('button'), { textContent: c[0], className: i === sel ? 'sel' : '' }); b.onclick = () => pick(i); return b; }));
    $('#cmdList .sel')?.scrollIntoView({ block: 'nearest' });
  };
  function openPalette() { $('#cmdIn').value = ''; sel = 0; draw(); show($('#palette')); $('#cmdIn').focus(); }
  $('#cmdIn').oninput = () => { sel = 0; draw(); };
  $('#cmdIn').onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (found.length) sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; draw(); }
    if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
  };
  $('#bCmd').onclick = openPalette;

  // Terminal
  function openTerm() { show($('#terminal')); $('#termIn').focus(); }
  $('#bTerm').onclick = openTerm;
  const run = raw => {
    const c = raw.trim().toLowerCase().replace(/^(cd |cat )?~\//, ''), out = $('#termOut');
    if (c === 'clear') return out.textContent = '';
    const names = ['desk', 'clash', 'lab'];
    let r = 'command not found: ' + c;
    if (c === 'help') r = '~/about  ~/projects  ~/contact  demo <desk|clash|lab>  clear';
    else if (c === 'about') r = $('#about .about p').textContent;
    else if (c === 'projects') r = $$('.card h3').map((h, i) => `${i + 1}. ${h.textContent}`).join('\n');
    else if (c === 'contact') r = Object.values(links).join('\n');
    else if (c.startsWith('demo ') && names.includes(c.slice(5))) return demo(c.slice(5));
    out.textContent += `$ ${raw}\n${r}\n`; out.scrollTop = out.scrollHeight;
  };
  $('#termIn').onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { run(e.target.value); e.target.value = ''; } };

  $$('.copy').forEach(b => b.onclick = () => copy(b.previousElementSibling.textContent, b));
  $$('.gh').forEach(async el => {
    try {
      const r = await fetch('https://api.github.com/repos/nexterade/' + el.dataset.repo);
      if (!r.ok) return;
      const d = await r.json();
      el.textContent = `★ ${d.stargazers_count} · updated ${new Date(d.pushed_at).toLocaleDateString('en-GB')}`;
    } catch {}
  });

  // Deep links: #desk, #clash, #lab
  const fromHash = () => {
    const card = document.getElementById('p-' + location.hash.slice(1));
    if (!card) return;
    card.classList.add('in', 'flash'); card.scrollIntoView(); setTimeout(() => card.classList.remove('flash'), 2000);
  };
  addEventListener('hashchange', fromHash); fromHash();
})();
