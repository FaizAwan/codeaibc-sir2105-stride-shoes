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
   Posters are SVG wrappers (assets/poster-N.svg) that embed an external
   webp via <image href>. An <img> tag would block that external reference
   (SVG-in-img security), so each slide renders an <object type="image/svg+xml">
   instead — objects allow external resources. pointer-events:none on the
   object keeps slide click + swipe working. */
(() => {
  window._g = document.querySelector('.hero-grid');
  window._s = document.querySelector('.hero-stage');
  window._r = document.querySelector('.hero-right');
  if (_g && _s) _g.appendChild(_s);
  if (_g && _r) _g.appendChild(_r);
  window._P = [
    ['assets/poster-1.svg', 'MSD3 Brand New Berlin', 'Rs. 8,999', 'MSD3'],
    ['assets/poster-2.svg', 'Flash Tan Deluxe', 'Rs. 4,999', 'Flash Tan'],
    ['assets/poster-3.svg', 'White JK2319', 'Rs. 8,999', 'JK2319'],
    ['assets/poster-4.svg', 'Clark Mustard Buff Leather', 'Rs. 5,999', 'Clark Mustard'],
    ['assets/poster-5.svg', '1997 Grey Imported', 'Rs. 9,999', '1997 Grey']
  ];
  window._sec = document.createElement('section');
  _sec.className = 'poster-slider';
  window._h = document.createElement('h2');
  _h.textContent = 'Featured Collection';
  _sec.appendChild(_h);
  window._w = document.createElement('div');
  _w.className = 'ps-wrap';
  window._v = document.createElement('div');
  _v.className = 'ps-viewport';
  window._t = document.createElement('div');
  _t.className = 'ps-track';
  _v.appendChild(_t);
  _w.appendChild(_v);
  _sec.appendChild(_w);
  window._cap = document.createElement('div');
  _cap.className = 'ps-caption';
  _sec.appendChild(_cap);
  window._dots = document.createElement('div');
  _dots.className = 'ps-dots';
  _sec.appendChild(_dots);
  window._hero = document.getElementById('hero');
  _hero.after(_sec);
  window._i = 0;
  window._timer = null;
  window._go = (n) => {
    _i = (n + 5) % 5;
    _t.style.transform = 'translateX(-' + (_i * 100) + '%)';
    _cap.textContent = _P[_i][1] + ' - ' + _P[_i][2];
    [..._dots.children].forEach((d, k) => d.classList.toggle('active', k === _i));
    clearInterval(_timer);
    _timer = setInterval(() => _go(_i + 1), 3000);
  };
  _P.forEach((p, k) => {
    window._d = document.createElement('div');
    _d.className = 'ps-slide';
    // <object> instead of <img>: SVG loaded via <img> blocks external <image href>.
    window._obj = document.createElement('object');
    _obj.type = 'image/svg+xml';
    _obj.data = p[0];
    _obj.setAttribute('aria-label', p[1]);
    _obj.setAttribute('role', 'img');
    _obj.style.pointerEvents = 'none'; // slide click / swipe still reach the slide
    _d.appendChild(_obj);
    _d.onclick = () => {
      window._q = document.getElementById('searchInput');
      if (_q) {
        _q.value = p[3];
        _q.dispatchEvent(new window.Event('input', { bubbles: true }));
      }
      window._all = [...document.querySelectorAll('h2')].find((e) => e.textContent.includes('All'));
      if (_all) _all.scrollIntoView({ behavior: 'smooth' });
    };
    _t.appendChild(_d);
    window._dot = document.createElement('button');
    _dot.className = 'ps-dot';
    _dot.onclick = () => _go(k);
    _dots.appendChild(_dot);
  });
  window._prev = document.createElement('button');
  _prev.className = 'ps-arrow ps-prev';
  _prev.textContent = '‹';
  _prev.onclick = () => _go(_i - 1);
  _w.appendChild(_prev);
  window._next = document.createElement('button');
  _next.className = 'ps-arrow ps-next';
  _next.textContent = '›';
  _next.onclick = () => _go(_i + 1);
  _w.appendChild(_next);
  window._x = 0;
  _v.addEventListener('touchstart', (e) => _x = e.touches[0].clientX);
  _v.addEventListener('touchend', (e) => {
    window._dx = e.changedTouches[0].clientX - _x;
    if (Math.abs(_dx) > 40) _go(_i + (_dx < 0 ? 1 : -1));
  });
  _go(0);
})();