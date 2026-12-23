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
(()=>{window._g=document.querySelector('.hero-grid');window._s=document.querySelector('.hero-stage');window._r=document.querySelector('.hero-right');if(_g&&_s)_g.appendChild(_s);if(_g&&_r)_g.appendChild(_r);window._P=[['https://codeaibc.commandercity.org/uploads/109/13bc4464cb686a149509.webp','MSD3\u0020Brand\u0020New\u0020Berlin','Rs.\u00208,999','MSD3'],['https://codeaibc.commandercity.org/uploads/109/e18f7c7bc4b076dc90d0.webp','Flash\u0020Tan\u0020Deluxe','Rs.\u00204,999','Flash\u0020Tan'],['https://codeaibc.commandercity.org/uploads/109/432ead09fb6332b5e8c3.webp','White\u0020JK2319','Rs.\u00208,999','JK2319'],['https://codeaibc.commandercity.org/uploads/109/a304502ec8f4c24cdf18.webp','Clark\u0020Mustard\u0020Buff\u0020Leather','Rs.\u00205,999','Clark\u0020Mustard'],['https://codeaibc.commandercity.org/uploads/109/79a252442aecf18cdaab.webp','1997\u0020Grey\u0020Imported','Rs.\u00209,999','1997\u0020Grey']];window._sec=document.createElement('section');_sec.className='poster-slider';window._h=document.createElement('h2');_h.textContent='Featured\u0020Collection';_sec.appendChild(_h);window._w=document.createElement('div');_w.className='ps-wrap';window._v=document.createElement('div');_v.className='ps-viewport';window._t=document.createElement('div');_t.className='ps-track';_v.appendChild(_t);_w.appendChild(_v);_sec.appendChild(_w);window._cap=document.createElement('div');_cap.className='ps-caption';_sec.appendChild(_cap);window._dots=document.createElement('div');_dots.className='ps-dots';_sec.appendChild(_dots);window._hero=document.getElementById('hero');_hero.after(_sec);window._i=0;window._timer=null;window._go=(n)=>{_i=(n+5)%5;_t.style.transform='translateX(-'+(_i*100)+'%)';_cap.textContent=_P[_i][1]+'\u0020-\u0020'+_P[_i][2];[..._dots.children].forEach((d,k)=>d.classList.toggle('active',k===_i));clearInterval(_timer);_timer=setInterval(()=>_go(_i+1),3000)};_P.forEach((p,k)=>{window._d=document.createElement('div');_d.className='ps-slide';window._im=document.createElement('img');_im.src=p[0];_im.alt=p[1];_d.appendChild(_im);_d.onclick=()=>{window._q=document.getElementById('searchInput');if(_q){_q.value=p[3];_q.dispatchEvent(new(window.Event)('input',{bubbles:true}))}window._all=[...document.querySelectorAll('h2')].find(e=>e.textContent.includes('All'));if(_all)_all.scrollIntoView({behavior:'smooth'})};_t.appendChild(_d);window._dot=document.createElement('button');_dot.className='ps-dot';_dot.onclick=()=>_go(k);_dots.appendChild(_dot)});window._prev=document.createElement('button');_prev.className='ps-arrow\u0020ps-prev';_prev.textContent='\u2039';_prev.onclick=()=>_go(_i-1);_w.appendChild(_prev);window._next=document.createElement('button');_next.className='ps-arrow\u0020ps-next';_next.textContent='\u203a';_next.onclick=()=>_go(_i+1);_w.appendChild(_next);window._x=0;_v.addEventListener('touchstart',e=>_x=e.touches[0].clientX);_v.addEventListener('touchend',e=>{window._dx=e.changedTouches[0].clientX-_x;if(Math.abs(_dx)>40)_go(_i+(_dx<0?1:-1))});_go(0)})();
