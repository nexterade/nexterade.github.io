/* A small local music player: your files, playlists, shuffle and repeat. Nothing is uploaded. */
'use strict';
const Music = (() => {
  const RX = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|weba)$/i;
  /* some pickers give no type for these, and a typed blob plays more reliably */
  const TYPES = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav', flac: 'audio/flac', weba: 'audio/webm' };
  const typed = t => { const k = TYPES[t.name.split('.').pop().toLowerCase()]; return k && !(t.blob.type || '').startsWith('audio/') ? t.blob.slice(0, t.blob.size, k) : t.blob; };
  const css = document.createElement('style');
  css.textContent = `
#mp{display:none;position:fixed;inset:0;z-index:45;background:#0008;align-items:flex-end;justify-content:center}
#mp.on{display:flex}
#mp .box{width:min(520px,100%);max-height:82vh;max-height:82dvh;display:flex;flex-direction:column;background:var(--card);border:1px solid var(--bd);border-radius:14px 14px 0 0;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px))}
#mp .r{display:flex;gap:6px;align-items:center;margin:4px 0}
#mp h2{font:700 13px var(--mono);margin:0;flex:1}
#mp select{flex:1;min-width:0;padding:6px;border-radius:8px;border:1px solid var(--bd);background:var(--bg);color:var(--fg)}
#mp button{padding:6px 10px;font-size:12.5px;white-space:nowrap}
#mp ul{list-style:none;margin:6px 0;padding:0;overflow:auto;flex:1;min-height:90px;border:1px solid var(--bd);border-radius:10px}
#mp li{display:flex;gap:4px;align-items:center;border-bottom:1px solid var(--bd);padding:2px 4px}
#mp li button{border:0;background:none}
#mp li .t{flex:1;min-width:0;text-align:left;overflow:hidden;text-overflow:ellipsis;font-size:13px;padding:9px 6px}
#mp li.cur .t{color:var(--ac);font-weight:700}
#mp li.none{padding:16px;color:var(--mut);font-size:13px;justify-content:center;text-align:center;border:0}
#mp .now{font:12px var(--mono);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
#mp input[type=range]{flex:1;min-width:0;accent-color:var(--ac)}
#mp small{font:11px var(--mono);color:var(--mut)}
#mp .ctl button{flex:1;min-height:38px;font-size:14px}
#mp [aria-pressed=true]{background:var(--fill);border-color:var(--fill);color:var(--ink)}
#mpm{display:none;align-items:center;gap:4px;padding:2px 8px 4px;border-top:1px solid var(--bd)}
#mpm.on{display:flex}
#mpm button{padding:2px 10px;font-size:13px;min-height:28px}
#mpm .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left;border:0;background:none;font:12px var(--mono)}`;
  document.head.append(css);

  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };
  const panel = el(`<div id="mp" role="dialog" aria-label="Music player"><div class="box">
  <div class="r"><h2>♫ MUSIC</h2><button data-m="add">＋ Add files</button><button data-m="close" aria-label="Close player">×</button></div>
  <div class="r"><select aria-label="Playlist"></select><button data-m="new">New</button><button data-m="rename">Rename</button><button data-m="drop">Delete</button></div>
  <ul></ul>
  <div class="r"><span class="now">Nothing playing</span></div>
  <div class="r"><small class="at">0:00</small><input class="seek" type="range" min="0" max="1000" value="0" aria-label="Position"><small class="len">0:00</small></div>
  <div class="r ctl"><button data-m="shuffle" aria-pressed="false">🔀 Shuffle</button><button data-m="prev" aria-label="Previous">⏮</button><button data-m="play" aria-label="Play or pause">▶</button><button data-m="next" aria-label="Next">⏭</button><button data-m="repeat">🔁 Off</button></div>
  <div class="r"><small>Volume</small><input class="vol" type="range" min="0" max="100" aria-label="Volume"></div>
  <input type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.oga,.opus,.wav,.flac,.weba" multiple hidden>
</div></div>`);
  const mini = el('<div id="mpm"><button class="t" data-m="open"></button><button data-m="prev" aria-label="Previous">⏮</button><button data-m="play" aria-label="Play or pause">▶</button><button data-m="next" aria-label="Next">⏭</button><button data-m="stop" aria-label="Stop">×</button></div>');
  document.body.append(panel);
  document.querySelector('#top').append(mini);
  const q = s => panel.querySelector(s), list = q('ul'), sel = q('select'), file = q('input[type=file]');
  const audio = new Audio();
  audio.preload = 'metadata';

  let folder = null;                 // ids of the folder being played, if any
  let tracks = [], lists = [], view = '', cur = null, queue = [], url = '', fails = 0;
  let pref = { shuffle: false, repeat: 'off', vol: 100 };
  try { Object.assign(pref, JSON.parse(localStorage.getItem('hv-music')) || {}); } catch (e) {}
  const keep = () => { try { localStorage.setItem('hv-music', JSON.stringify(pref)); } catch (e) {} };

  /* its own database, so the documents database is left alone */
  let db = null;
  const open = () => db || (db = new Promise((res, rej) => {
    const r = indexedDB.open('hikari-music', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('tracks', { keyPath: 'id' }); r.result.createObjectStore('lists', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const run = (store, mode, op) => open().then(d => new Promise((res, rej) => {
    const t = d.transaction(store, mode), r = op(t.objectStore(store));
    t.oncomplete = () => res(r.result);
    t.onerror = t.onabort = () => rej(t.error);
  }));
  const save = (store, v) => run(store, 'readwrite', o => o.put(v));
  const remove = (store, k) => run(store, 'readwrite', o => o.delete(k));
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const ready = Promise.all([run('tracks', 'readonly', o => o.getAll()), run('lists', 'readonly', o => o.getAll())])
    .then(([t, l]) => { tracks = t.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); lists = l; })
    .catch(() => {}).then(() => draw());

  const byTrack = id => tracks.find(t => t.id === id);
  const inView = () => { const l = lists.find(x => x.id === view); return l ? l.ids.map(byTrack).filter(Boolean) : tracks; };
  const clock = s => isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00';
  const shuffled = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const order = first => {
    let ids = folder ? folder.filter(byTrack) : inView().map(t => t.id);
    if (pref.shuffle) { ids = shuffled(ids.filter(x => x !== first)); if (first) ids.unshift(first); }
    queue = ids;
  };

  function draw() {
    if (view && !lists.some(l => l.id === view)) view = '';
    sel.replaceChildren(new Option('All tracks (' + tracks.length + ')', ''), ...lists.map(l => new Option(l.name + ' (' + l.ids.filter(byTrack).length + ')', l.id)));
    sel.value = view;
    panel.querySelector('[data-m=rename]').disabled = panel.querySelector('[data-m=drop]').disabled = !view;
    const rows = inView().map(t => {
      const li = el('<ul><li><button class="t" data-m="pick"></button><button data-m="to" title="Add to playlist" aria-label="Add to playlist">＋</button><button data-m="out" aria-label="Remove">×</button></li></ul>').firstElementChild;
      li.dataset.id = t.id;
      li.classList.toggle('cur', !!cur && cur.id === t.id);
      li.firstElementChild.textContent = t.name.replace(RX, '');
      return li;
    });
    if (!rows.length) rows.push(el('<ul><li class="none"></li></ul>').firstElementChild), rows[0].textContent = view ? 'Empty playlist. Use ＋ on a track in All tracks.' : 'No music yet. Tap ＋ Add files.';
    list.replaceChildren(...rows);
    state();
  }
  function state() {
    const playing = !audio.paused;
    for (const root of [panel, mini]) root.querySelector('[data-m=play]').textContent = playing ? '⏸' : '▶';
    q('.now').textContent = cur ? cur.name.replace(RX, '') : 'Nothing playing';
    mini.querySelector('.t').textContent = cur ? '♫ ' + cur.name.replace(RX, '') : '';
    q('[data-m=shuffle]').setAttribute('aria-pressed', pref.shuffle);
    q('[data-m=repeat]').textContent = { off: '🔁 Off', all: '🔁 All', one: '🔂 One' }[pref.repeat];
    q('[data-m=repeat]').setAttribute('aria-pressed', pref.repeat !== 'off');
    tell();
    const was = mini.classList.contains('on');
    mini.classList.toggle('on', !!cur);
    if (was !== !!cur) { setHH(); if (ed) edSize(); }
  }

  /* The Android app holds a notification and keeps itself awake while this says so. */
  function tell() {
    if (!window.hvMedia) return;
    if (cur && S.bgplay) window.hvMedia.update(cur.name.replace(RX, ''), !audio.paused);
    else window.hvMedia.stop();
  }
  window.hvMediaKey = k => {
    if (k === 'stop') return stop();
    if (!cur) return;
    if (k === 'play') audio.play().catch(() => {});
    else if (k === 'pause') audio.pause();
    else if (k === 'next') step(1);
    else if (k === 'prev') step(-1);
  };
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.k === 'bgplay') setTimeout(tell, 0); });

  async function play(t) {
    if (!t) return;
    cur = t;
    if (url) URL.revokeObjectURL(url);
    url = t.blob ? URL.createObjectURL(typed(t)) : '';
    audio.src = url || fileUrl(t.path);
    draw();
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: t.name.replace(RX, ''), artist: 'HIKARI ./DESK' });
    try { await audio.play(); } catch (e) { if (e.name === 'NotAllowedError') toast('Tap ▶ to start'); }
    state();
  }
  function step(dir, ended) {
    if (!cur) return play(inView()[0]);
    if (!queue.includes(cur.id)) order(cur.id);
    let i = queue.indexOf(cur.id) + dir;
    if (i >= queue.length || i < 0) {
      if (ended && pref.repeat !== 'all') return state();
      i = (i + queue.length) % queue.length;
    }
    play(byTrack(queue[i]));
  }
  function stop() {
    audio.pause(); audio.removeAttribute('src'); audio.load();
    if (url) URL.revokeObjectURL(url);
    url = ''; cur = null; draw();
  }

  audio.addEventListener('play', state);
  audio.addEventListener('pause', state);
  audio.addEventListener('playing', () => { fails = 0; });
  audio.addEventListener('ended', () => { if (pref.repeat === 'one') { audio.currentTime = 0; audio.play(); } else step(1, true); });
  audio.addEventListener('error', () => {
    if (!cur) return;
    toast('Cannot play ' + cur.name);
    if (++fails < Math.min(queue.length, 5)) step(1, true);
  });
  let seeking = false;
  audio.addEventListener('timeupdate', () => {
    q('.at').textContent = clock(audio.currentTime);
    if (!seeking && audio.duration) q('.seek').value = Math.round(audio.currentTime / audio.duration * 1000) || 0;
  });
  audio.addEventListener('durationchange', () => { q('.len').textContent = clock(audio.duration); });
  q('.seek').addEventListener('input', () => { seeking = true; });
  q('.seek').addEventListener('change', e => { seeking = false; if (audio.duration && isFinite(audio.duration)) audio.currentTime = e.target.value / 1000 * audio.duration; });
  q('.vol').value = pref.vol; audio.volume = pref.vol / 100;
  q('.vol').addEventListener('input', e => { pref.vol = +e.target.value; audio.volume = pref.vol / 100; keep(); });
  /* Background play off: pause when the app is hidden, carry on when it comes back */
  let held = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (!S.bgplay && !audio.paused) { held = true; audio.pause(); } }
    else if (held) { held = false; if (cur) audio.play().catch(() => {}); }
  });
  if ('mediaSession' in navigator) {
    for (const [name, fn] of [['play', () => audio.play()], ['pause', () => audio.pause()], ['previoustrack', () => step(-1)], ['nexttrack', () => step(1)]]) {
      try { navigator.mediaSession.setActionHandler(name, fn); } catch (e) {}
    }
  }

  async function add(files, start) {
    await ready;
    let first = null, n = 0;
    for (const f of files) {
      if (!RX.test(f.name) && !(f.type || '').startsWith('audio/')) continue;
      let t = tracks.find(x => x.blob && x.name === f.name && x.size === f.size);
      if (!t) {
        t = { id: newId(), name: f.name, size: f.size, blob: f };
        try { await save('tracks', t); } catch (e) { toast('Storage is full: ' + f.name + ' was not added'); break; }
        tracks.push(t); n++;
      }
      const l = lists.find(x => x.id === view);
      if (l && !l.ids.includes(t.id)) { l.ids.push(t.id); await save('lists', l); }
      first = first || t;
    }
    queue = []; draw();
    if (n) toast(n + (n > 1 ? ' tracks added' : ' track added'));
    if (start && first) { order(first.id); play(first); }
  }
  /* files inside the served folder are remembered by their path, not copied */
  async function byPath(p) {
    let t = tracks.find(x => x.path === p);
    if (!t) {
      t = { id: newId(), name: p.split('/').pop(), path: p, size: 0 };
      tracks.push(t);
      try { await save('tracks', t); } catch (e) {}
    }
    return t;
  }
  /* every song in one folder, in name order */
  async function songs(dir) {
    try {
      const r = await fetch('api/ls?p=' + encodeURIComponent(dir), { cache: 'no-store' });
      if (!r.ok) return [];
      return (await r.json()).items.filter(x => !x.d && RX.test(x.n)).sort((a, b) => a.n.localeCompare(b.n, undefined, { numeric: true })).map(x => x.p);
    } catch (e) { return []; }
  }
  async function playPath(p) {
    await ready;
    const t = await byPath(p), ids = [];
    for (const x of await songs(p.split('/').slice(0, -1).join('/'))) ids.push((await byPath(x)).id);
    folder = ids.includes(t.id) ? ids : null;
    view = ''; order(t.id); play(t);
  }
  async function playFolder(dir) {
    await ready;
    const ids = [];
    for (const x of await songs(dir)) ids.push((await byPath(x)).id);
    if (!ids.length) return toast('No music in this folder');
    folder = ids; view = ''; order();
    play(byTrack(queue[0]));
    toast('Playing ' + ids.length + (ids.length > 1 ? ' tracks' : ' track'));
  }
  const show = on => { panel.classList.toggle('on', on); if (on) ready.then(draw); };
  async function newList(seed) {
    const name = ((await nameAsk('New playlist', '')) || '').trim();
    if (!name) return;
    const l = { id: newId(), name: name.slice(0, 60), ids: seed ? [seed] : [] };
    lists.push(l); await save('lists', l);
    if (!seed) view = l.id;
    draw();
  }
  const nameAsk = async (title, value) => prompt(title, value);

  async function act(e) {
    const b = e.target.closest('[data-m]');
    if (!b) { if (e.target === panel) show(false); return; }
    e.stopPropagation();
    const k = b.dataset.m, id = b.closest('li')?.dataset.id, l = lists.find(x => x.id === view);
    if (k === 'close') show(false);
    else if (k === 'open') show(true);
    else if (k === 'add') file.click();
    else if (k === 'play') { if (!cur) { order(); play(byTrack(queue[0])); } else audio.paused ? audio.play() : audio.pause(); }
    else if (k === 'next') step(1);
    else if (k === 'prev') { if (audio.currentTime > 3) audio.currentTime = 0; else step(-1); }
    else if (k === 'stop') stop();
    else if (k === 'shuffle') { pref.shuffle = !pref.shuffle; keep(); order(cur && cur.id); state(); }
    else if (k === 'repeat') { pref.repeat = { off: 'all', all: 'one', one: 'off' }[pref.repeat]; keep(); state(); }
    else if (k === 'pick') { folder = null; order(id); play(byTrack(id)); }
    else if (k === 'new') newList();
    else if (k === 'rename' && l) { const n = ((await nameAsk('Rename playlist', l.name)) || '').trim(); if (n) { l.name = n.slice(0, 60); await save('lists', l); draw(); } }
    else if (k === 'drop' && l) { if (await ask('Delete the playlist "' + l.name + '"? The tracks stay in All tracks.', 'Delete')) { lists = lists.filter(x => x !== l); await remove('lists', l.id); view = ''; draw(); } }
    else if (k === 'to') pickList(b, id);
    else if (k === 'out') {
      if (l) { l.ids = l.ids.filter(x => x !== id); await save('lists', l); }
      else {
        if (!await ask('Remove "' + byTrack(id).name + '" from the player? Your original file is not touched.', 'Remove')) return;
        if (cur && cur.id === id) stop();
        tracks = tracks.filter(t => t.id !== id); await remove('tracks', id);
        for (const x of lists) if (x.ids.includes(id)) { x.ids = x.ids.filter(y => y !== id); await save('lists', x); }
      }
      queue = []; draw();
    }
  }
  function pickList(btn, id) {
    if (!lists.length) return newList(id);
    const s = document.createElement('select');
    s.setAttribute('aria-label', 'Add to playlist');
    s.replaceChildren(new Option('Add to…', ''), ...lists.map(l => new Option(l.name, l.id)), new Option('＋ New playlist', '+'));
    s.onchange = async () => {
      if (s.value === '+') { draw(); return newList(id); }
      const l = lists.find(x => x.id === s.value);
      if (l && !l.ids.includes(id)) { l.ids.push(id); await save('lists', l); toast('Added to ' + l.name); }
      draw();
    };
    s.onblur = () => s.isConnected && draw();
    btn.replaceWith(s);
    s.focus();
  }
  panel.addEventListener('click', act);
  mini.addEventListener('click', act);
  sel.addEventListener('change', () => { folder = null; view = sel.value; queue = []; draw(); });
  file.addEventListener('change', () => { add([...file.files]); file.value = ''; });
  addEventListener('keydown', e => { if (e.key === 'Escape') show(false); });
  document.addEventListener('click', e => { if (e.target.closest('[data-a="music"]')) { if (innerWidth < 900) setSb(false); show(true); } });

  return { add, playPath, playFolder, show, isAudio: n => RX.test(n), get current() { return cur; }, audio };
})();
window.Music = Music;
