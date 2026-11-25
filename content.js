(() => {
  if (window.__lg) return; window.__lg = 1;
  const NS = 'http://www.w3.org/2000/svg';
  const CFG = Object.assign({ pill: true, lens: true, sbBlur: 40, pillWidth: 980 }, { bezel: 22, scale: -90, chroma: 0, blurKeep: 0.28, minRadius: 6, rim: true, sidebar: false, mirror: false, pauseMotionArt: true,
    tint: 'linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,0)),rgba(22,22,28,.42)' }, (() => { try { return JSON.parse(localStorage.lg || '{}'); } catch (e) { return {}; } })());   // tweak me / overridable via localStorage.lg

  /* ---------- pill / blur -> liquid glass ---------- */
  const mkSvg = () => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('width', 0); s.setAttribute('height', 0);
    s.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none'; s.innerHTML = '<defs></defs>'; return s; };
  const mainSvg = mkSvg(); document.documentElement.appendChild(mainSvg);
  const defsOf = el => { const r = el.getRootNode(); if (r === document) return mainSvg.firstChild;
    if (!r._lgDefs) { const s = mkSvg(); r.appendChild(s); r._lgDefs = s.firstChild; } return r._lgDefs; };
  function makeMap(w, h, r, b) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data, hw = w / 2, hh = h / 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + .5 - hw, py = y + .5 - hh, qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
      const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)), dist = -(out + Math.min(Math.max(qx, qy), 0) - r);
      let nx = 0, ny = 0;
      if (qx > 0 && qy > 0) { nx = Math.sign(px) * qx / out; ny = Math.sign(py) * qy / out; }
      else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
      const m = (dist >= 0 && dist < b) ? Math.pow(1 - dist / b, 2.2) : 0, i = (y * w + x) * 4;
      d[i] = 128 + 127 * nx * m; d[i + 1] = 128 + 127 * ny * m; d[i + 2] = 128; d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0); return c.toDataURL();
  }
  const parts = o => o.replace(/blur\(([\d.]+)px\)/g, (_, n) => `blur(${(+n * CFG.blurKeep).toFixed(1)}px)`);
  const rules = new WeakMap();
  function setRule(el, key, css) {
    const root = el.getRootNode(); let r = rules.get(root);
    if (!r) { const s = document.createElement('style'); (root === document ? document.head : root).appendChild(s); r = { s, m: {} }; rules.set(root, r); }
    r.m[key] = css; r.s.textContent = Object.values(r.m).join('\n');
  }
  function build(el, p, st) {
    const cs = getComputedStyle(el, p || null), rc = el.getBoundingClientRect();
    let w = Math.round(parseFloat(cs.width)), h = Math.round(parseFloat(cs.height));
    if (!(w > 0)) w = Math.round(rc.width); if (!(h > 0)) h = Math.round(rc.height);
    if (st.size === w + 'x' + h) return;
    const r = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, h / 2, w / 2);
    if (w < 40 || h < 20 || w * h > 700000 || r < CFG.minRadius) return;
    st.size = w + 'x' + h;
    const id = st.id, D = defsOf(el), S = CFG.scale, k = CFG.chroma;
    if (!CFG.lens) { st.size = w + 'x' + h; } 
    const old = D.querySelector('#' + id); if (old) old.remove();
    const f = document.createElementNS(NS, 'filter'); f.id = id;
    ['filterUnits', 'primitiveUnits'].forEach(a => f.setAttribute(a, 'userSpaceOnUse'));
    f.setAttribute('x', 0); f.setAttribute('y', 0); f.setAttribute('width', w); f.setAttribute('height', h);
    f.setAttribute('color-interpolation-filters', 'sRGB');
    const ch = (n, s, row) => `<feDisplacementMap in="SourceGraphic" in2="map" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" type="matrix" values="${row}" result="c${n}"/>`;
    f.innerHTML = `<feImage href="${makeMap(w, h, r, Math.min(CFG.bezel, r * .8))}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>` + (k > 0 ?
      `${ch('r', S, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0')}${ch('g', S * (1 - k), '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0')}${ch('b', S * (1 - 2 * k), '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0')}
      <feBlend in="cr" in2="cg" mode="screen" result="rg"/><feBlend in="rg" in2="cb" mode="screen"/>` :
      `<feDisplacementMap in="SourceGraphic" in2="map" scale="${S}" xChannelSelector="R" yChannelSelector="G"/>`);
    if (CFG.lens) D.appendChild(f);
    const v = CFG.lens ? `url(#${id}) ${parts(st.orig)}` : st.orig;
    const rim = CFG.rim ? (st.shadow && st.shadow !== 'none' ? st.shadow + ',' : '') + 'inset 0 0 0 .5px rgba(255,255,255,.16),inset 0 .5px .5px rgba(255,255,255,.2)' : null;
    if (!p) { el.style.setProperty('backdrop-filter', v, 'important'); el.style.setProperty('-webkit-backdrop-filter', v, 'important');
      if (rim) el.style.setProperty('box-shadow', rim, 'important'); el.style.setProperty('background', CFG.tint, 'important');
    } else { el.setAttribute('data-' + id, '');
      setRule(el, id, `[data-${id}]${p}{backdrop-filter:${v}!important;-webkit-backdrop-filter:${v}!important;${rim ? 'box-shadow:' + rim + '!important;' : ''}background:${CFG.tint}!important;}`); }
  }
  function adopt(el, p, orig, shadow) {
    const st = { id: 'lgf' + Math.random().toString(36).slice(2, 8), orig, shadow, size: '' };
    (el._lg || (el._lg = {}))[p] = st;
    if (!p && el.matches && el.matches('.chrome-player') && CFG.pillWidth) setRule(el, 'pillw', `.chrome-player{width:min(${CFG.pillWidth}px,calc(100vw - 340px))!important;max-width:none!important}`);
    else if (p === '::before' && el.matches && el.matches('.chrome-player') && CFG.pillWidth) setRule(el, 'pillw', `.chrome-player{width:min(${CFG.pillWidth}px,calc(100vw - 340px))!important;max-width:none!important}`);
    if (!el._lgRO) { let t; el._lgRO = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { for (const k in el._lg) build(el, k, el._lg[k]); }, 150); }); el._lgRO.observe(el); }
    build(el, p, st);
  }

  /* ---------- cheap scanning: idle-time queue, each element checked once, new nodes only ---------- */
  const seen = new WeakSet(), Q = []; let busy = 0;
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2000 }) : f => setTimeout(() => f({ timeRemaining: () => 8 }), 50);
  function check(e) {
    if (seen.has(e)) return; seen.add(e);
    if (e.classList && [...e.classList].some(c => c.startsWith('lg-'))) return;
    for (const p of ['', '::before', '::after']) {
      const cs = getComputedStyle(e, p || null), bf = cs.backdropFilter;
      if (CFG.pill && bf && bf !== 'none' && /blur\(/.test(bf) && !/url\(/.test(bf)) adopt(e, p, bf, cs.boxShadow);
    }
  }
  function pump(dl) {
    let n = 0;
    while (Q.length && (n < 40 || dl.timeRemaining() > 4) && n < 600) {
      const e = Q.pop(); n++; check(e);
      for (const c of e.children) Q.push(c); if (e.shadowRoot) for (const c of e.shadowRoot.children) Q.push(c);
    }
    if (Q.length) idle(pump); else busy = 0;
  }
  function enqueue(e) { if (e.nodeType !== 1 || seen.has(e)) return; Q.push(e); if (!busy) { busy = 1; idle(pump); } }
  new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(enqueue); }).observe(document.documentElement, { childList: true, subtree: true });
  enqueue(document.documentElement);

  /* ---------- animated artwork (Heavy Rotation etc.): stop the looping video so nothing behind the glass re-renders every frame ---------- */
  if (CFG.pauseMotionArt) {
    const deco = v => (v.muted || v.defaultMuted || v.volume === 0) && !v.controls && !v.closest('[class*="player"],[class*="chrome-player"]') && !/music-video|\/video\//.test(location.pathname);
    const stop = v => { try { if (deco(v)) { v.autoplay = false; v.removeAttribute('autoplay'); if (!v.paused) v.pause(); } } catch (e) {} };
    document.addEventListener('play', e => { if (e.target.tagName === 'VIDEO') stop(e.target); }, true);
    document.addEventListener('playing', e => { if (e.target.tagName === 'VIDEO') stop(e.target); }, true);
    const sweep = () => document.querySelectorAll('video').forEach(stop);
    setInterval(sweep, 1500); sweep();
  }

  /* ---------- sidebar: real blur over the artwork that is on screen ---------- */
  if (CFG.sidebar) {
    const st = document.createElement('style');
    st.textContent = `.lg-sbb{background:rgba(26,26,32,.52)!important;-webkit-backdrop-filter:blur(${CFG.sbBlur}px) saturate(1.8)!important;backdrop-filter:blur(${CFG.sbBlur}px) saturate(1.8)!important}
    .lg-bd{position:fixed;pointer-events:none;z-index:0}
    .lg-sbb,.lg-sbb *{pointer-events:auto}`;
    document.head.appendChild(st);
    let SB = null, cv = null, cx = null, imgs = [], raf = 0, tries = 0, lastBox = '';
    const find = () => {
      let best = null;
      for (const y of [.45, .3, .6]) { let e = document.elementFromPoint(30, innerHeight * y);
        while (e && e !== document.body) { const r = e.getBoundingClientRect();
          if (r.left < 40 && r.width > 180 && r.width < 380 && r.height > innerHeight * .6 && /Search/.test(e.textContent) && /Radio/.test(e.textContent)) best = e;
          e = e.parentElement; }
        if (best) return best; }
      return null;
    };
    const draw = () => {
      raf = 0; if (!SB || !SB.isConnected) { SB = null; return; }
      const r = SB.getBoundingClientRect(), W = Math.max(1, r.width / 4 | 0), H = Math.max(1, r.height / 4 | 0), box = [r.left, r.top, r.width, r.height].join();
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (box !== lastBox) { lastBox = box; Object.assign(cv.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); }
      cx.fillStyle = '#1b1b21'; cx.fillRect(0, 0, W, H);
      let n = 0;
      for (const im of imgs) {
        const b = im.getBoundingClientRect();
        if (b.bottom < 0 || b.top > innerHeight || b.left < r.right - 2) continue;
        const x = b.left - r.right - 24;                         // content "continues" under the sidebar
        if (x > r.width || x + b.width < 0) continue;
        try { cx.drawImage(im, x / 4, (b.top - r.top) / 4, b.width / 4, b.height / 4); } catch (e) {}
        if (++n > 40) break;
      }
    };
    const sched = () => { if (!raf && SB && cv) raf = requestAnimationFrame(draw); };
    const refresh = () => {
      if (!SB) { if (tries++ > 40) return; SB = find(); if (SB) {
        SB.classList.add('lg-sbb');
        if (CFG.mirror) { cv = document.createElement('canvas'); cv.className = 'lg-bd'; cx = cv.getContext('2d'); SB.parentElement.insertBefore(cv, SB); }
        const cs = getComputedStyle(SB);                       // never lower the site's own stacking: only raise if unset
        if (cs.position === 'static') SB.style.setProperty('position', 'relative', 'important');
        if (cs.zIndex === 'auto') SB.style.setProperty('z-index', '100', 'important'); } }
      if (SB && CFG.mirror) { imgs = [...document.images].filter(i => i.complete && i.naturalWidth && i.width > 30 && !SB.contains(i)); sched(); }
    };
    addEventListener('scroll', sched, { capture: true, passive: true }); addEventListener('resize', sched);
    setInterval(refresh, 1200); setTimeout(refresh, 800);
  }
})();
