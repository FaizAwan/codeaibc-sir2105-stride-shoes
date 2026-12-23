/* StrideDrift — color-shifting hero: 4 shoe states, auto-advance, dot jump.
   Uses ONLY transparent cutout PNGs at assets/images/shoe1..4.png.
   No catalog-photo fallback: if a cutout is missing, the image hides
   (never a white rectangle). */

window.SD_HERO = (() => {
  'use strict';
  const S = window.SD;
  const $ = (id) => document.getElementById(id);

  const STATES = [
    { color: 'var(--c-teal)',   id: 'sd-102', img: 'https://codeaibc.commandercity.org/uploads/109/fce557d31084cae96f2d.png' },
    { color: 'var(--c-orange)', id: 'sd-120', img: 'https://codeaibc.commandercity.org/uploads/109/f88dc13b8610cf0bf88d.png' },
    { color: 'var(--c-pink)',   id: 'sd-118', img: 'https://codeaibc.commandercity.org/uploads/109/08e5c67a52ef9a5fd978.png' },
    { color: 'var(--c-green)',  id: 'sd-119', img: 'https://codeaibc.commandercity.org/uploads/109/ef5080377448a0150c95.png' }
  ];
  const INTERVAL = 2600;
  let current = 0;
  let timer = null;
  let swapping = false;

  function productFor(state) {
    return S.state.products.find((p) => p.id === state.id) || null;
  }

  function applyState(index, animate) {
    const state = STATES[index];
    const product = productFor(state);
    const hero = $('hero');
    const img = $('heroShoeImg');
    if (!hero || !img) return;

    hero.style.setProperty('--hero-bg', state.color);

    const swap = () => {
      img.onerror = () => {
        // Cutout PNG not uploaded yet: hide the shoe, never show a white box.
        img.onerror = null;
        img.style.display = 'none';
      };
      img.style.display = '';
      img.src = state.img;
      img.alt = product ? product.name : 'Featured StrideDrift shoe';
      img.classList.remove('is-out');
      img.classList.add('is-in');
      setTimeout(() => img.classList.remove('is-in'), 650);
      swapping = false;
    };

    if (animate && !swapping) {
      swapping = true;
      img.classList.add('is-out');
      setTimeout(swap, 430);
    } else if (!swapping) {
      swap();
    }

    if (product) {
      const nameEl = $('heroShoeName');
      const priceEl = $('heroShoePrice');
      if (nameEl) nameEl.textContent = product.name;
      if (priceEl) priceEl.textContent = S.formatPrice(product.pricePkr);
    }

    document.querySelectorAll('.hero-dot').forEach((d) =>
      d.classList.toggle('active', Number(d.dataset.state) === index));
    current = index;
  }

  function restartTimer() {
    clearInterval(timer);
    timer = setInterval(() => applyState((current + 1) % STATES.length, true), INTERVAL);
  }

  function setHeroBrand() {
    const wa = $('heroWaLink');
    if (wa) wa.href = S.whatsappUrl('Assalam-o-Alaikum! I want to order a shoe from StrideDrift.');
  }

  function bindEvents() {
    const dots = $('heroDots');
    if (dots) {
      dots.addEventListener('click', (e) => {
        const dot = e.target.closest('.hero-dot');
        if (!dot) return;
        applyState(Number(dot.dataset.state), true);
        restartTimer();
      });
    }
    const sizes = $('heroSizes');
    if (sizes) {
      sizes.addEventListener('click', (e) => {
        const b = e.target.closest('.hero-size');
        if (!b) return;
        S.state.heroSize = b.dataset.size;
        document.querySelectorAll('.hero-size').forEach((x) =>
          x.classList.toggle('active', x === b));
        S.toast(`Size EU ${b.dataset.size} selected — we will pre-select it at checkout.`);
      });
    }
  }

  function init() {
    S.state.heroSize = null;
    bindEvents();
    setHeroBrand();
    applyState(0, false);
    restartTimer();
  }

  return { init };
})();

/* Featured Collection poster slider.
   Posters are SVG wrappers (assets/poster-N.svg) embedding an external
   webp via <image href> + <image xlink:href>. Both <img> and <object>
   load the SVG as a separate document, where the server policy blocks
   the external image — so the poster appeared black/blank live.
   Definitive fix: fetch each .svg as TEXT and inject it as an INLINE
   <svg> inside the slide. Inline SVG runs in the page's own context,
   so its <image> loads the webp normally. An <object> placeholder is
   kept first and replaced once the fetch succeeds. */
(() => {
  'use strict';
  const grid = document.querySelector('.hero-grid');
  const stage = document.querySelector('.hero-stage');
  const right = document.querySelector('.hero-right');
  if (grid && stage) grid.appendChild(stage);
  if (grid && right) grid.appendChild(right);

  const POSTERS = [
    ['assets/poster-1.svg', 'MSD3 Brand New Berlin', 'Rs. 8,999', 'MSD3'],
    ['assets/poster-2.svg', 'Flash Tan Deluxe', 'Rs. 4,999', 'Flash Tan'],
    ['assets/poster-3.svg', 'White JK2319', 'Rs. 8,999', 'JK2319'],
    ['assets/poster-4.svg', 'Clark Mustard Buff Leather', 'Rs. 5,999', 'Clark Mustard'],
    ['assets/poster-5.svg', '1997 Grey Imported', 'Rs. 9,999', '1997 Grey']
  ];

  const sec = document.createElement('section');
  sec.className = 'poster-slider';
  const head = document.createElement('h2');
  head.textContent = 'Featured Collection';
  sec.appendChild(head);

  const wrap = document.createElement('div');
  wrap.className = 'ps-wrap';
  const viewport = document.createElement('div');
  viewport.className = 'ps-viewport';
  const track = document.createElement('div');
  track.className = 'ps-track';
  viewport.appendChild(track);
  wrap.appendChild(viewport);
  sec.appendChild(wrap);

  const caption = document.createElement('div');
  caption.className = 'ps-caption';
  sec.appendChild(caption);

  const dots = document.createElement('div');
  dots.className = 'ps-dots';
  sec.appendChild(dots);

  const hero = document.getElementById('hero');
  if (hero) hero.after(sec);

  let index = 0;
  let autoTimer = null;

  function go(n) {
    index = (n + POSTERS.length) % POSTERS.length;
    track.style.transform = 'translateX(-' + (index * 100) + '%)';
    caption.textContent = POSTERS[index][1] + ' - ' + POSTERS[index][2];
    Array.from(dots.children).forEach((d, k) => d.classList.toggle('active', k === index));
    clearInterval(autoTimer);
    autoTimer = setInterval(() => go(index + 1), 3000);
  }

  /* Fetch the .svg file as text and inject it as an inline <svg> so the
     wrapped external webp loads in the page context (no document-level
     blocking). Falls back to the <object> placeholder on any failure. */
  function inlinePoster(slide, src, label) {
    fetch(src, { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then((text) => {
        const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
        const svg = doc.documentElement;
        if (!svg || svg.nodeName.toLowerCase() !== 'svg') throw new Error('bad svg');
        // Fill the slide, contain (meet), never cropped, centered.
        svg.setAttribute('width', '100%');
        svg.setAttribute('height', '100%');
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        svg.setAttribute('class', 'ps-poster');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', label);
        svg.style.pointerEvents = 'none'; // slide click / swipe still work
        const placeholder = slide.querySelector('object');
        if (placeholder) placeholder.remove();
        slide.appendChild(svg);
      })
      .catch((err) => {
        // Keep the <object> placeholder; log without hiding the error.
        console.warn('Poster inline load failed for ' + src, err);
      });
  }

  POSTERS.forEach((p, k) => {
    const slide = document.createElement('div');
    slide.className = 'ps-slide';

    // Initial placeholder (replaced by the inline <svg> on fetch success).
    const placeholder = document.createElement('object');
    placeholder.type = 'image/svg+xml';
    placeholder.data = p[0];
    placeholder.setAttribute('aria-label', p[1]);
    placeholder.setAttribute('role', 'img');
    placeholder.style.pointerEvents = 'none';
    slide.appendChild(placeholder);

    inlinePoster(slide, p[0], p[1]);

    slide.onclick = () => {
      const q = document.getElementById('searchInput');
      if (q) {
        q.value = p[3];
        q.dispatchEvent(new window.Event('input', { bubbles: true }));
      }
      const all = Array.from(document.querySelectorAll('h2')).find((e) => e.textContent.includes('All'));
      if (all) all.scrollIntoView({ behavior: 'smooth' });
    };
    track.appendChild(slide);

    const dot = document.createElement('button');
    dot.className = 'ps-dot';
    dot.setAttribute('aria-label', 'Go to poster ' + (k + 1));
    dot.onclick = () => go(k);
    dots.appendChild(dot);
  });

  const prev = document.createElement('button');
  prev.className = 'ps-arrow ps-prev';
  prev.textContent = '‹';
  prev.setAttribute('aria-label', 'Previous poster');
  prev.onclick = () => go(index - 1);
  wrap.appendChild(prev);

  const next = document.createElement('button');
  next.className = 'ps-arrow ps-next';
  next.textContent = '›';
  next.setAttribute('aria-label', 'Next poster');
  next.onclick = () => go(index + 1);
  wrap.appendChild(next);

  let touchX = 0;
  viewport.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  viewport.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
  });

  go(0);
})();