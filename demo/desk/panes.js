/* Split view (a second tab, read only) and the brightness slider. */
'use strict';
{
  const css = document.createElement('style');
  css.textContent = `
#split{display:none;position:fixed;z-index:8;background:var(--bg);flex-direction:column;left:0;right:0;bottom:var(--bnh);height:var(--sph,var(--sphd,38vh));border-top:2px solid var(--ac)}
body.split.editing #split{--sphd:28vh}
#split.on{display:flex}
#split header{display:flex;align-items:center;gap:6px;padding:4px 8px;background:var(--card);border-bottom:1px solid var(--bd);touch-action:none;cursor:ns-resize}
#split header b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 12px var(--mono)}
#split header button{padding:3px 10px;font-size:12px}
#split .body{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:12px 16px}
#split .body pre.raw{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.55 var(--mono);margin:0}
#split .body img{max-width:100%}
#split iframe{width:100%;height:100%;border:0;background:#fff}
body.split main{padding-bottom:calc(var(--sph,38vh) + var(--bnh) + 40px)}
body.split.editing main{padding-bottom:0}
body.split #fab,body.split #up{display:none}
@media (min-width:900px){
  #split{left:auto;top:var(--hh,90px);bottom:0;height:auto;width:44vw;border-top:0;border-left:2px solid var(--ac)}
  #split header{cursor:default}
  body.split #wrap{margin-right:44vw}
  body.split main{padding-bottom:96px}
}
@media (max-width:899px){body.kb #split{display:none}}
#dim{position:fixed;inset:0;z-index:2147483646;pointer-events:none;display:none}
#menu .brt{padding:6px 0}
.brt{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;font-size:12px;color:var(--mut);padding:6px 0}
.brt input{width:100%;accent-color:var(--ac);min-width:0}
.brt button{min-width:44px;padding:2px 6px;font:12px var(--mono)}`;
  document.head.append(css);

  /* ---- brightness: a layer over the app; 0 is untouched ---- */
  const dim = document.createElement('div');
  dim.id = 'dim';
  document.body.append(dim);
  const rows = [];
  const paint = () => {
    const v = Math.max(-80, Math.min(50, +S.bright || 0));
    dim.style.display = v ? 'block' : 'none';
    dim.style.background = v < 0 ? '#000' : '#fff';
    dim.style.opacity = v < 0 ? -v / 100 : v / 200;
    dim.style.mixBlendMode = v > 0 ? 'screen' : 'normal';
    for (const r of rows) { r.querySelector('input').value = v; r.querySelector('button').textContent = (v > 0 ? '+' : '') + v; }
  };
  const set = v => { S.bright = Math.abs(v) < 4 ? 0 : v; saveS(); paint(); };
  const slider = () => {
    const r = document.createElement('div');
    r.className = 'brt';
    r.innerHTML = '<span>☀</span><input type="range" min="-80" max="50" step="1" aria-label="Brightness"><button type="button" title="Reset to 0"></button>';
    r.querySelector('input').oninput = e => set(+e.target.value);
    r.querySelector('button').onclick = () => set(0);
    rows.push(r);
    return r;
  };
  const theme = document.querySelector('#menu .sbtop');
  theme.after(slider());
  const mode = document.querySelector('#mode');
  if (mode) (mode.closest('label') || mode).after(slider());
  paint();

  /* ---- split view ---- */
  const pane = document.createElement('section');
  pane.id = 'split';
  pane.setAttribute('aria-label', 'Split view');
  pane.innerHTML = '<header><b></b><button type="button" data-s="swap" title="Swap the two files">⇅ Swap</button><button type="button" data-s="close" aria-label="Close split view">×</button></header><div class="body"></div>';
  document.body.append(pane);
  const body = pane.querySelector('.body');
  let id = null, shownSig = '';
  try { id = localStorage.getItem('hv-split') || null; } catch (e) {}
  const can = d => d && !isBin(d.type);
  const wide = () => innerWidth >= 900;
  window.hvSplitRoom = () => id && !wide() && !document.body.classList.contains('kb') ? pane.offsetHeight : 0;
  const textOf = d => ed && ed.id === d.id ? document.querySelector('#edta').value : d.text || '';

  function draw(d, text) {
    if (d.type === 'img') { const i = new Image(); i.src = text; i.alt = d.name; return body.replaceChildren(i); }
    if (d.type === 'html') {
      const f = document.createElement('iframe');
      f.setAttribute('sandbox', ''); f.title = d.name; f.srcdoc = text;
      return body.replaceChildren(f);
    }
    if (d.type === 'md' && text.length < 400000) {
      /* md() records headings and resolves files for the open document: put those back */
      const keep = [slugs, toc, curBase, att];
      slugs = {}; toc = []; curBase = d.baseUrl || null; att = (d.setId && setCache[d.setId]) || Object.create(null);
      try { body.innerHTML = md(text); } finally { [slugs, toc, curBase, att] = keep; }
      body.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
      return;
    }
    const p = document.createElement('pre');
    p.className = 'raw';
    p.textContent = text.length > 400000 ? text.slice(0, 400000) + '\n…' : text;
    body.replaceChildren(p);
  }

  window.hvSplit = () => {
    const d = id && byId(id);
    const on = !!can(d);
    if (id && !d && hist.length) { id = null; try { localStorage.removeItem('hv-split'); } catch (e) {} }
    const was = pane.classList.contains('on');
    pane.classList.toggle('on', on);
    document.body.classList.toggle('split', on);
    if (on) {
      pane.querySelector('b').textContent = d.name;
      const text = textOf(d), sig = d.id + '\n' + text;
      if (sig !== shownSig) {
        const top = shownSig.startsWith(d.id + '\n') ? body.scrollTop : 0;
        shownSig = sig; draw(d, text); body.scrollTop = top;
      }
    } else shownSig = '';
    if (on !== was && ed) requestAnimationFrame(edSize);
  };
  const open2 = next => {
    id = next;
    try { next ? localStorage.setItem('hv-split', next) : localStorage.removeItem('hv-split'); } catch (e) {}
    hvSplit();
  };
  window.splitActs = tab => {
    const list = [[id === tab ? 'Close split view' : 'Split view', () => {
      if (id === tab) return open2(null);
      if (!can(byId(tab))) return toast('PDF, Office and other binary files cannot be split yet');
      open2(tab);
    }, true]];
    if (id && id !== tab) list.push(['Close split view', () => open2(null), true]);
    return list;
  };
  pane.querySelector('[data-s=close]').onclick = () => open2(null);
  pane.querySelector('[data-s=swap]').onclick = () => {
    const other = id;
    if (!active || other === active) return toast('Open another tab first, then swap');
    if (!can(byId(active))) return toast('This file cannot move to the split view');
    open2(active);
    openDoc(other);
  };
  /* drag the header to resize (phones) */
  const head = pane.querySelector('header');
  head.addEventListener('pointerdown', e => {
    if (wide() || e.target.closest('button')) return;
    const h0 = pane.offsetHeight, y0 = e.clientY;
    head.setPointerCapture(e.pointerId);
    const move = m => {
      document.documentElement.style.setProperty('--sph', Math.max(110, Math.min(innerHeight * .65, h0 + y0 - m.clientY)) + 'px');
      if (ed) edSize();
    };
    const up = () => { head.removeEventListener('pointermove', move); head.removeEventListener('pointerup', up); head.removeEventListener('pointercancel', up); };
    head.addEventListener('pointermove', move); head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
  });
  let t = 0;
  document.querySelector('#edta').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { if (ed && ed.id === id) hvSplit(); }, 500); });

  document.querySelector('#modbar [data-ed=md]').addEventListener('click', () => {
    S.mdbar = !S.mdbar; saveS(); syncSet(); fmtBar(); edSize();
    toast(S.mdbar ? 'Format bar on' : 'Format bar off');
  });
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.k === 'mdbar' && ed) { fmtBar(); edSize(); } });
  hvSplit();
}
