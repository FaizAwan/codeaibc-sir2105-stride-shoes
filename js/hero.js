/* StrideDrift — color-shifting hero: 4 shoe states, auto-advance, dot jump.
   Images live at assets/images/shoe1..4.png; falls back to the catalog photo
   until the cutout PNGs are attached. */

window.SD_HERO = (() => {
  'use strict';
  const S = window.SD;
  const $ = (id) => document.getElementById(id);

  const STATES = [
    { color: 'var(--c-teal)',   id: 'sd-102', img: 'assets/images/shoe1.png', fallback: 'https://justwear.com.pk/wp-content/uploads/2026/08/WhatsApp-Image-2026-08-05-at-6.31.10-PM.jpeg' },
    { color: 'var(--c-orange)', id: 'sd-120', img: 'assets/images/shoe2.png', fallback: 'https://justwear.com.pk/wp-content/uploads/2026/08/WhatsApp-Image-2026-08-05-at-6.21.47-PM.jpeg' },
    { color: 'var(--c-pink)',   id: 'sd-118', img: 'assets/images/shoe3.png', fallback: 'https://justwear.com.pk/wp-content/uploads/2026/08/WhatsApp-Image-2026-08-05-at-6.24.49-PM-1.jpeg' },
    { color: 'var(--c-green)',  id: 'sd-119', img: 'assets/images/shoe4.png', fallback: 'https://justwear.com.pk/wp-content/uploads/2026/08/WhatsApp-Image-2026-08-05-at-6.25.51-PM.jpeg' }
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

    hero.style.setProperty('--hero-bg', state.color);

    const swap = () => {
      img.src = state.img;
      img.onerror = () => { img.onerror = null; img.src = state.fallback; };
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
      $('heroShoeName').textContent = product.name;
      $('heroShoePrice').textContent = S.formatPrice(product.pricePkr);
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
    $('heroDots').addEventListener('click', (e) => {
      const dot = e.target.closest('.hero-dot');
      if (!dot) return;
      applyState(Number(dot.dataset.state), true);
      restartTimer();
    });
    $('heroSizes').addEventListener('click', (e) => {
      const b = e.target.closest('.hero-size');
      if (!b) return;
      S.state.heroSize = b.dataset.size;
      document.querySelectorAll('.hero-size').forEach((x) =>
        x.classList.toggle('active', x === b));
      S.toast(`Size EU ${b.dataset.size} selected — we will pre-select it at checkout.`);
    });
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