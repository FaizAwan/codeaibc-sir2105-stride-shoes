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