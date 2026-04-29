const noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Page intro: typewriter ── */
(function() {
  const overlay = document.getElementById('intro');
  if (!overlay) return;
  const replay = location.search.includes('replay');
  if (noMotion || window.matchMedia('(max-width: 768px)').matches || (!replay && sessionStorage.getItem('jk_intro'))) {
    overlay.remove(); return;
  }
  if (!replay) sessionStorage.setItem('jk_intro', '1');

  function collectTextNodes(root) {
    const skip = '#intro,#cursor,script,style,noscript';
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.textContent.trim()) return NodeFilter.FILTER_REJECT;
        if (!node.parentElement) return NodeFilter.FILTER_REJECT;
        if (node.parentElement.closest(skip)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = []; let n;
    while ((n = walker.nextNode())) nodes.push(n);
    return nodes;
  }

  const nodes    = collectTextNodes(document.body);
  const originals = nodes.map(n => n.textContent);

  // Measure positions before clearing
  const positions = nodes.map(n => {
    const r = n.parentElement.getBoundingClientRect();
    return r.top + window.scrollY;
  });

  // Clear all text (hidden under overlay)
  nodes.forEach(n => { n.textContent = ''; });

  // Blinking cursor bar
  const cur = document.createElement('span');
  cur.id = 'type-cursor';
  document.body.appendChild(cur);

  function placeCursor(node) {
    try {
      const range = document.createRange();
      range.setStart(node, node.length);
      range.collapse(true);
      const rect = range.getBoundingClientRect();
      const pr   = node.parentElement.getBoundingClientRect();
      const left = rect.height ? rect.left : pr.right;
      const top  = rect.height ? rect.top  : pr.top;
      cur.style.cssText = `position:fixed;left:${left}px;top:${top + 1}px;height:${(rect.height || pr.height) * 0.78}px;width:2px;background:rgba(248,248,248,.75);pointer-events:none;z-index:9998;animation:tc-blink .5s step-end infinite;`;
    } catch(e) {}
  }

  setTimeout(() => {
    overlay.classList.add('fade');
    setTimeout(() => overlay.remove(), 500);

    // Sort nodes top-to-bottom
    const sorted = nodes.map((n, i) => ({
      node: n, orig: originals[i], y: positions[i]
    })).sort((a, b) => a.y - b.y);

    const maxY    = sorted[sorted.length - 1]?.y || 1;
    const STAGGER = 550; // ms from first to last start
    const AFTER_FADE = 160;

    sorted.forEach(({ node, orig, y }) => {
      // Speed: short text types slowly (deliberate), long text types fast
      const charMs   = Math.max(2, Math.min(28, 480 / orig.length));
      const startAt  = AFTER_FADE + (y / maxY) * STAGGER;
      let i = 0;

      setTimeout(function type() {
        i++;
        node.textContent = orig.slice(0, i);
        placeCursor(node);
        if (i < orig.length) setTimeout(type, charMs);
      }, startAt);
    });

    // Hide cursor after everything is typed
    const totalMs = AFTER_FADE + STAGGER + Math.max(2, Math.min(28, 480 / (sorted[sorted.length-1]?.orig.length || 1))) * (sorted[sorted.length-1]?.orig.length || 0) + 400;
    setTimeout(() => { cur.style.opacity = '0'; setTimeout(() => cur.remove(), 200); }, totalMs);
  }, 280);

  // Failsafe
  setTimeout(() => {
    nodes.forEach((n, i) => { n.textContent = originals[i]; });
    overlay.remove(); cur.remove();
  }, 10000);
})();

/* ── Custom cursor ── */
const cur = document.getElementById('cursor');
document.addEventListener('mousemove', e => {
  cur.style.left = e.clientX + 'px';
  cur.style.top  = e.clientY + 'px';
});
document.querySelectorAll('a, button').forEach(el => {
  el.addEventListener('mouseenter', () => cur.classList.add('big'));
  el.addEventListener('mouseleave', () => cur.classList.remove('big'));
});

/* ── bfcache fix: remove intro overlay on back-button restore ── */
window.addEventListener('pageshow', () => {
  const intro = document.getElementById('intro');
  if (intro) intro.remove();
});

/* ── Page transitions ── */
(function(){
  document.querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('mailto') || href.startsWith('#') || href.startsWith('//')) return;
    a.addEventListener('click', e => {
      e.preventDefault();
      location.href = a.href;
    });
  });
})();

/* ── Code cloud following mouse ── */
(function(){
  if (window.matchMedia('(hover:none)').matches) return;
  const chars = '{}[]<>/\\01=+*#;:.~&^'.split('');
  let last = 0;
  document.addEventListener('mousemove', e => {
    const now = Date.now();
    if (now - last < 40) return;
    last = now;
    for (let n = 0; n < 2; n++) {
      const el = document.createElement('span');
      el.textContent = chars[Math.floor(Math.random() * chars.length)];
      const ox = (Math.random()-0.5)*32, oy = (Math.random()-0.5)*32;
      el.style.cssText = 'position:fixed;left:'+(e.clientX+ox)+'px;top:'+(e.clientY+oy)+'px;font-family:monospace;font-size:'+(10+Math.random()*6).toFixed(0)+'px;color:var(--fg);opacity:'+(0.25+Math.random()*0.35).toFixed(2)+';pointer-events:none;z-index:9997;transform:translate(-50%,-50%);transition:opacity .55s,transform .55s;will-change:opacity,transform;';
      document.body.appendChild(el);
      const dx = (Math.random()-0.5)*50, dy = -15-Math.random()*35;
      requestAnimationFrame(() => { el.style.opacity='0'; el.style.transform='translate(calc(-50% + '+dx.toFixed(0)+'px),calc(-50% + '+dy.toFixed(0)+'px))'; });
      setTimeout(() => el.remove(), 600);
    }
  });
})();

/* ── Cursor trail ── */
(function(){
  if (window.matchMedia('(hover:none)').matches) return;
  const N = 4;
  const pos = Array.from({length:N}, () => ({x:-200,y:-200}));
  let mx = -200, my = -200;
  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
  const dots = pos.map((_,i) => {
    const d = document.createElement('div');
    d.className = 'trail-dot';
    const sz = (3.5 - i * 0.55).toFixed(1);
    d.style.cssText = 'width:'+sz+'px;height:'+sz+'px;opacity:'+(0.28 - i*0.055).toFixed(3)+';';
    document.body.appendChild(d);
    return d;
  });
  const L = 0.22;
  requestAnimationFrame(function tick(){
    pos[0].x += (mx - pos[0].x)*L; pos[0].y += (my - pos[0].y)*L;
    for (let i=1;i<N;i++){
      pos[i].x += (pos[i-1].x - pos[i].x)*L;
      pos[i].y += (pos[i-1].y - pos[i].y)*L;
    }
    dots.forEach((d,i) => { d.style.left=pos[i].x+'px'; d.style.top=pos[i].y+'px'; });
    requestAnimationFrame(tick);
  });
})();
