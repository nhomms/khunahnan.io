/* ── ATOMIC PORTFOLIO INTERACTIONS ── */

const noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Page intro: typewriter ── */
(function() {
  const overlay = document.getElementById('intro');
  if (!overlay) return;
  const replay = location.search.includes('replay');
  if (noMotion || window.matchMedia('(max-width: 768px)').matches || (!replay && sessionStorage.getItem('atomic_intro'))) {
    overlay.remove(); return;
  }
  if (!replay) sessionStorage.setItem('atomic_intro', '1');

  function collectTextNodes(root) {
    const skip = '#intro,.cursor,.cursor__dot,.cursor__ring,script,style,noscript,.marquee';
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

  setTimeout(() => {
    overlay.classList.add('fade');
    setTimeout(() => overlay.remove(), 500);

    // Sort nodes top-to-bottom
    const sorted = nodes.map((n, i) => ({
      node: n, orig: originals[i], y: positions[i]
    })).sort((a, b) => a.y - b.y);

    const maxY    = sorted[sorted.length - 1]?.y || 1;
    const STAGGER = 400;
    const AFTER_FADE = 100;

    sorted.forEach(({ node, orig, y }) => {
      const charMs   = Math.max(2, Math.min(20, 400 / orig.length));
      const startAt  = AFTER_FADE + (y / maxY) * STAGGER;
      let i = 0;

      setTimeout(function type() {
        i++;
        node.textContent = orig.slice(0, i);
        if (i < orig.length) setTimeout(type, charMs);
      }, startAt);
    });
  }, 200);

  // Failsafe
  setTimeout(() => {
    nodes.forEach((n, i) => { n.textContent = originals[i]; });
    overlay.remove();
  }, 8000);
})();

/* ── Custom Cursor ── */
(function() {
  if (window.matchMedia('(hover:none)').matches) return;

  const cursor = document.querySelector('.cursor');
  const dot = document.querySelector('.cursor__dot');
  const ring = document.querySelector('.cursor__ring');

  if (!cursor || !dot || !ring) return;

  let mouseX = 0, mouseY = 0;
  let ringX = 0, ringY = 0;

  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = mouseX + 'px';
    dot.style.top = mouseY + 'px';
  });

  // Smooth ring follow
  function animateRing() {
    ringX += (mouseX - ringX) * 0.15;
    ringY += (mouseY - ringY) * 0.15;
    ring.style.left = ringX + 'px';
    ring.style.top = ringY + 'px';
    requestAnimationFrame(animateRing);
  }
  animateRing();

  // Hover states
  document.querySelectorAll('a, button, .project').forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('hover'));
  });
})();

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

/* ── Smooth scroll for anchor links ── */
(function() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
})();

/* ── Scroll-triggered animations ── */
(function() {
  if (noMotion) return;

  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, observerOptions);

  // Observe sections
  document.querySelectorAll('.about, .work, .recognition, .contact').forEach(section => {
    section.style.opacity = '0';
    section.style.transform = 'translateY(30px)';
    section.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
    observer.observe(section);
  });

  // Add visible class styles
  const style = document.createElement('style');
  style.textContent = `
    .about.visible, .work.visible, .recognition.visible, .contact.visible {
      opacity: 1 !important;
      transform: translateY(0) !important;
    }
  `;
  document.head.appendChild(style);
})();

/* ── Parallax effect on hero grid ── */
(function() {
  if (noMotion) return;

  const heroGrid = document.querySelector('.hero__grid');
  if (!heroGrid) return;

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const maxScroll = window.innerHeight;
    const progress = Math.min(scrollY / maxScroll, 1);
    heroGrid.style.transform = `perspective(500px) rotateX(60deg) translateY(${progress * 100}px)`;
  });
})();
