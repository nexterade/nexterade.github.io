/* The main menu: look, text size, app actions, About and updates. */
'use strict';
const Menu = (() => {
  const REPO = 'https://github.com/nexterade/hikari-desk';
  const API = 'https://api.github.com/repos/nexterade/hikari-desk/releases/latest';
  const el = document.querySelector('#menu');
  const q = s => el.querySelector(s);
  const main = q('.mmain'), about = q('.mabout'), box = q('.box');
  const still = () => !S.menuAnim || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let found = null, busy = false;
  /* what this version brought, shown in About; a test keeps it in step with VERSION and the changelog */
  const WHATSNEW = {
    version: '1.35.0',
    items: [
      'Did you know: the ticker waits until you have read it, and stays while you type',
      'The Home card changes with a swipe and opens into all terms, with examples and fun facts',
      'Text size moved from the menu to Settings, Layout',
      'Open URL takes links to files only; downloads show a percentage'
    ]
  };
  const list = (into, lines) => { into.textContent = ''; for (const t of lines) into.appendChild(document.createElement('li')).textContent = t; };
  /* release notes come from GitHub as Markdown: keep the text, drop the marks, never treat it as HTML */
  const plain = body => String(body || '').split('\n').map(l => l.replace(/^\s*(#{1,6}|[-*+])\s+/, '').replace(/\*\*|`/g, '').trim()).filter(Boolean).slice(0, 30);
  function notes(tag, body) {
    const lines = tag ? plain(body) : [];
    q('.unotes').hidden = !lines.length;
    q('.unotes h3').textContent = 'New in ' + tag;
    list(q('.unotes ul'), lines);
  }

  function page(name) {
    main.hidden = name !== 'main';
    about.hidden = name !== 'about';
    box.scrollTop = 0;
  }
  function open(name) {
    el.classList.toggle('still', still());
    closeTabMenu();
    if (sbOpen && innerWidth < 900) setSb(false);
    if (document.activeElement) document.activeElement.blur();
    page(name || 'main');
    el.classList.add('on');
    document.querySelector('#menubtn').setAttribute('aria-expanded', 'true');
  }
  function close() {
    if (!el.classList.contains('on')) return false;
    el.classList.remove('on');
    document.querySelector('#menubtn').setAttribute('aria-expanded', 'false');
    return true;
  }

  /* ---- updates ---- */
  const nums = v => String(v).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  const newer = (a, b) => { const x = nums(a), y = nums(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  function say(text, action) {
    q('.ubar').hidden = true;
    q('.ustat').textContent = text;
    const b = q('[data-mn=install]');
    b.hidden = !action;
    if (action) b.textContent = action;
  }
  async function check() {
    if (busy) return;
    busy = true; found = null;
    say('Checking…');
    notes();
    try {
      const r = await fetch(API, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } });
      if (r.status === 404) return say('No published release yet.');
      if (!r.ok) throw Error(r.status);
      const j = await r.json(), tag = String(j.tag_name || '');
      if (!/^v?\d+\.\d+\.\d+$/.test(tag)) return say('The latest release has no version number.');
      if (!newer(tag, VERSION)) return say('You are up to date (v' + VERSION + ').');
      notes('v' + tag.replace(/^v/, ''), j.body);
      const apk = (j.assets || []).find(a => /\.apk$/i.test(a.name));
      const app = /HikariApp/.test(navigator.userAgent);
      found = { tag, apk: apk && apk.browser_download_url };
      const v = 'v' + tag.replace(/^v/, '') + ' is available';
      if (app) {
        if (!found.apk) return say(v + ', but its APK is not attached yet. Try again later.');
        if (window.hvUpdate) return say(v + '.', 'Download and install');
        return say(v + '. Install it from the release page once; later updates work from here.', 'Open release page');
      }
      if (SRV && SRV.w) return say(v + '.', 'Update the server files');
      return say(v + '.', 'Open release page');
    } catch (e) {
      say('Could not reach GitHub. Check your connection.');
    } finally { busy = false; }
  }
  async function install() {
    if (!found || busy) return;
    const app = /HikariApp/.test(navigator.userAgent);
    if (app && window.hvUpdate) { say('Downloading…'); return window.hvUpdate.install(found.apk); }
    if (app || !SRV || !SRV.w) return void window.open(REPO + '/releases/latest', '_blank', 'noopener');
    if (!await ask('Replace the app files with ' + found.tag + '? A copy of the old files is kept in .update-backup.', 'Update')) return;
    busy = true; say('Downloading and installing…');
    try {
      const r = await fetch('api/update', { method: 'POST', headers: { 'X-HV': '1' } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error || r.status);
      say(j.updated ? 'Updated to v' + j.version + '. Restart the server, then reload this page.' : 'Already up to date.');
    } catch (e) {
      say('Update failed: ' + e.message);
    } finally { busy = false; }
  }
  /* the app reports how much of the APK has arrived */
  window.hvUpdateProgress = (done, total) => {
    const mb = n => (n / 1048576).toFixed(1) + ' MB', p = total > 0 ? Math.min(100, Math.floor(done * 100 / total)) : null;
    say(p === null ? 'Downloading… ' + mb(done) : 'Downloading… ' + p + '% (' + mb(done) + ' of ' + mb(total) + ')');
    const bar = q('.ubar');
    bar.hidden = false;
    if (p === null) bar.removeAttribute('value'); else bar.value = p;
  };
  window.hvUpdateStatus = text => say(String(text), found && found.apk ? 'Try again' : '');

  el.addEventListener('click', e => {
    const b = e.target.closest('[data-mn],[data-a]');
    if (!b) return;
    const k = b.dataset.mn;
    if (k === 'close') close();
    else if (k === 'about') page('about');
    else if (k === 'back') page('main');
    else if (k === 'check') { page('about'); check(); q('.ustat').scrollIntoView({ block: 'nearest' }); }
    else if (k === 'install') install();
    else if (k === 'full') { close(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => toast('Full screen is not available here')); }
    else if (b.dataset.a && !/^thset$/.test(b.dataset.a)) close();   // the action itself runs next
  });
  /* the Settings button for updates lives outside the menu */
  document.addEventListener('click', e => {
    if (e.target.closest('[data-a=mainmenu]')) open();
    else if (e.target.closest('[data-a=update]')) { document.querySelector('#st').classList.remove('on'); open('about'); check(); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && close()) e.stopImmediatePropagation(); }, true);
  q('.mver').textContent = 'v' + VERSION;
  q('.wnew h3').textContent = 'What is new in v' + WHATSNEW.version;
  list(q('.wnew ul'), WHATSNEW.items);
  /* after an update, show the list once; a first install has no history and is left alone */
  setTimeout(() => {
    let seen = null;
    try { seen = localStorage.getItem('hv-seen'); localStorage.setItem('hv-seen', VERSION); } catch (e) { return; }
    if (seen !== VERSION && hist.length && !ed && !document.querySelector('#bk')) toast('Updated to v' + VERSION + ' · see What is new in About');
  }, 1800);
  return { open, close, check, newer, get isOpen() { return el.classList.contains('on'); } };
})();
window.Menu = Menu;
