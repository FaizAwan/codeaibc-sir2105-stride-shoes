/* StrideDrift — storefront: catalog render, product modal, favorites, bag drawer,
   COD checkout and WhatsApp orders. Depends on js/store.js (window.SD) and js/admin.js. */

(() => {
  'use strict';
  const S = window.SD;
  const $ = (id) => document.getElementById(id);

  // ---------- catalog rendering ----------
  function getFiltered() {
    const f = S.state.filters;
    let list = [...S.state.products];
    if (f.cat === 'Sale') {
      list = list.filter((p) => p.tag === 'Sale' || (Number(p.comparePkr) > Number(p.pricePkr)));
    } else if (f.cat === 'Favorites') {
      list = list.filter((p) => S.state.favs.includes(p.id));
    } else if (f.cat !== 'All') {
      list = list.filter((p) => p.category === f.cat);
    }
    if (f.size !== 'All') list = list.filter((p) => (p.sizes || []).includes(f.size));
    const q = f.search.trim().toLowerCase();
    if (q) {
      list = list.filter((p) =>
        `${p.name} ${p.sku} ${p.category} ${(p.colors || []).join(' ')}`.toLowerCase().includes(q));
    }
    if (f.sort === 'price-asc') list.sort((a, b) => a.pricePkr - b.pricePkr);
    if (f.sort === 'price-desc') list.sort((a, b) => b.pricePkr - a.pricePkr);
    if (f.sort === 'newest') list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return list;
  }

  function renderCatalog() {
    const grid = $('productGrid');
    const empty = $('emptyState');
    const items = getFiltered();
    $('productCount').textContent = `(${items.length})`;

    if (!items.length) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');
    grid.innerHTML = items.map((p) => {
      const fav = S.state.favs.includes(p.id);
      const tag = p.tag ? `<span class="card-tag tag-${S.escapeHtml(p.tag.toLowerCase().replace(/\s+/g, '-'))}">${S.escapeHtml(p.tag)}</span>` : '';
      const compare = Number(p.comparePkr) > Number(p.pricePkr)
        ? `<s class="pd-compare-inline">${S.formatPrice(p.comparePkr)}</s>` : '';
      return `
      <article class="product-card" data-id="${S.escapeHtml(p.id)}">
        <button class="fav-toggle ${fav ? 'active' : ''}" data-fav-id="${S.escapeHtml(p.id)}" aria-label="Save to favorites" aria-pressed="${fav}">
          <svg viewBox="0 0 24 24" fill="${fav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>
        <button class="card-media" data-open-id="${S.escapeHtml(p.id)}" aria-label="View ${S.escapeHtml(p.name)}">
          <img src="${S.escapeHtml((p.images && p.images[0]) || S.FALLBACK_IMG)}" alt="${S.escapeHtml(p.name)}" loading="lazy" />
          ${tag}
        </button>
        <div class="product-card-body">
          <h3>${S.escapeHtml(p.name)}</h3>
          <span class="card-meta">${S.escapeHtml(p.category)} &bull; sizes ${(p.sizes || []).join(', ')}</span>
          <span class="card-price">${compare}<strong>${S.formatPrice(p.pricePkr)}</strong></span>
        </div>
      </article>`;
    }).join('');
  }

  function updateBadges() {
    const cartN = S.state.bag.reduce((s, i) => s + i.qty, 0);
    const cartEl = $('cartCount');
    cartEl.textContent = cartN;
    cartEl.classList.toggle('hidden', cartN === 0);
    const favEl = $('favCount');
    favEl.textContent = S.state.favs.length;
    favEl.classList.toggle('hidden', S.state.favs.length === 0);
  }

  // ---------- product modal ----------
  function openProductModal(product) {
    S.state.currentProduct = product;
    S.state.selectedSize = null;
    S.state.selectedColor = (product.colors && product.colors[0]) || null;

    const img = (product.images && product.images[0]) || S.FALLBACK_IMG;
    $('pdMainImage').src = img;
    $('pdMainImage').alt = product.name;
    $('pdCategory').textContent = `${product.gender || 'Men'}'s ${product.category}`;
    $('pdTitle').textContent = product.name;
    $('pdPrice').textContent = S.formatPrice(product.pricePkr);
    const cmp = $('pdCompare');
    if (Number(product.comparePkr) > Number(product.pricePkr)) {
      cmp.textContent = S.formatPrice(product.comparePkr);
      cmp.classList.remove('hidden');
    } else cmp.classList.add('hidden');
    $('pdSku').textContent = `SKU: ${product.sku}`;
    $('pdStockHint').textContent = Number(product.stock) > 0 ? `In Stock (${product.stock})` : 'Out of Stock';
    $('pdDescription').textContent = product.description || 'Quality-checked footwear delivered with Cash on Delivery.';
    $('pdSelectedColor').textContent = S.state.selectedColor || '—';

    const badge = $('pdBadge');
    if (product.tag) { badge.textContent = product.tag; badge.classList.remove('hidden'); }
    else badge.classList.add('hidden');

    $('pdThumbs').innerHTML = (product.images || []).map((src, i) => `
      <button class="pd-thumb ${i === 0 ? 'active' : ''}" data-thumb-src="${S.escapeHtml(src)}" aria-label="Photo ${i + 1}">
        <img src="${S.escapeHtml(src)}" alt="" loading="lazy" />
      </button>`).join('');

    $('pdColors').innerHTML = (product.colors || []).map((c, i) => `
      <button class="pd-color ${i === 0 ? 'active' : ''}" data-color="${S.escapeHtml(c)}">${S.escapeHtml(c)}</button>`).join('');

    $('pdSizes').innerHTML = (product.sizes || []).map((sz) => `
      <button class="pd-size" data-size="${S.escapeHtml(sz)}">EU ${S.escapeHtml(sz)}</button>`).join('');

    $('pdSizeError').classList.add('hidden');
    $('productModalBackdrop').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeProductModal() {
    $('productModalBackdrop').classList.add('hidden');
    document.body.style.overflow = '';
  }

  // ---------- bag ----------
  function bagTotals() {
    const subtotal = S.state.bag.reduce((s, i) => s + i.pricePkr * i.qty, 0);
    const discount = S.state.promoApplied ? Math.round(subtotal * 0.10) : 0;
    const shipping = (subtotal - discount) >= 8000 || subtotal === 0 ? 0 : 250;
    return { subtotal, discount, shipping, total: subtotal - discount + shipping };
  }

  function renderDrawer() {
    const body = $('cartItemsContainer');
    const t = bagTotals();
    $('drawerBagCount').textContent = `(${S.state.bag.reduce((s, i) => s + i.qty, 0)})`;
    $('cartSubtotal').textContent = S.formatPrice(t.subtotal);
    $('cartDiscount').textContent = `- ${S.formatPrice(t.discount)}`;
    $('discountLine').classList.toggle('hidden', !S.state.promoApplied);
    $('cartShipping').textContent = t.shipping === 0 ? 'Free' : S.formatPrice(t.shipping);
    $('cartTotal').textContent = S.formatPrice(t.total);

    if (!S.state.bag.length) {
      body.innerHTML = '<p class="cart-empty">Your bag is empty — pick a pair from the catalog.</p>';
      $('checkoutFormWrap').classList.add('hidden');
      $('proceedCheckoutBtn').classList.add('hidden');
      return;
    }
    $('proceedCheckoutBtn').classList.remove('hidden');
    body.innerHTML = S.state.bag.map((item, idx) => `
      <div class="cart-item">
        <img src="${S.escapeHtml(item.image)}" alt="${S.escapeHtml(item.name)}" />
        <div class="cart-item-info">
          <h4>${S.escapeHtml(item.name)}</h4>
          <p>EU ${S.escapeHtml(item.size)} &bull; ${S.formatPrice(item.pricePkr)}</p>
          <div class="qty-row">
            <button class="qty-btn" data-qty="-1" data-idx="${idx}" aria-label="Decrease quantity">&minus;</button>
            <span class="qty-num">${item.qty}</span>
            <button class="qty-btn" data-qty="1" data-idx="${idx}" aria-label="Increase quantity">+</button>
            <button class="remove-link" data-remove-idx="${idx}">Remove</button>
          </div>
        </div>
      </div>`).join('');
  }

  function openDrawer() {
    renderDrawer();
    $('cartDrawerBackdrop').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    $('cartDrawerBackdrop').classList.add('hidden');
    document.body.style.overflow = '';
  }

  function addToBag(product, size) {
    const existing = S.state.bag.find((i) => i.sku === product.sku && i.size === size);
    if (existing) existing.qty += 1;
    else {
      S.state.bag.push({
        sku: product.sku, name: product.name, pricePkr: Number(product.pricePkr),
        image: (product.images && product.images[0]) || S.FALLBACK_IMG, size, qty: 1
      });
    }
    S.persistBag();
    updateBadges();
    S.toast(`Added ${product.name} (EU ${size}) to your bag`);
  }

  function toggleFav(id) {
    const i = S.state.favs.indexOf(id);
    if (i >= 0) S.state.favs.splice(i, 1);
    else S.state.favs.push(id);
    S.persistFavs();
    updateBadges();
    renderCatalog();
  }

  function setCategory(cat) {
    S.state.filters.cat = cat;
    document.querySelectorAll('#categoryPills .pill').forEach((b) =>
      b.classList.toggle('active', b.dataset.cat === cat));
    document.querySelectorAll('.nav-link').forEach((b) =>
      b.classList.toggle('active', b.dataset.filter === cat));
    renderCatalog();
  }

  // ---------- checkout ----------
  function orderMessage() {
    const t = bagTotals();
    const lines = S.state.bag.map((i) => `${i.name} (EU ${i.size}) x${i.qty} = ${S.formatPrice(i.pricePkr * i.qty)}`);
    return `New order for ${S.state.settings.brandName}:\n${lines.join('\n')}\n\nSubtotal: ${S.formatPrice(t.subtotal)}${t.discount ? `\nDiscount (DRIFT10): - ${S.formatPrice(t.discount)}` : ''}\nDelivery: ${t.shipping === 0 ? 'Free' : S.formatPrice(t.shipping)}\nTotal: ${S.formatPrice(t.total)}\nCash on Delivery, please.`;
  }

  function placeCodOrder() {
    const name = $('coName').value.trim();
    const phone = $('coPhone').value.trim();
    const city = $('coCity').value.trim();
    const address = $('coAddress').value.trim();
    if (!name || !phone || !city || !address) {
      S.toast('Please fill all delivery details.');
      return;
    }
    const t = bagTotals();
    S.state.orders.push({
      id: 'ORD-' + Date.now(),
      date: new Date().toISOString(),
      customer: { name, phone, city, address },
      items: S.state.bag.map((i) => ({ ...i })),
      totals: t,
      status: 'New (COD)'
    });
    S.persistOrders();
    S.state.bag = [];
    S.state.promoApplied = false;
    S.persistBag();
    updateBadges();
    renderDrawer();
    $('checkoutFormWrap').classList.add('hidden');
    if (window.SD_ADMIN) window.SD_ADMIN.renderOrders();
    S.toast('Order placed! We will call you to confirm delivery.');
  }

  // ---------- events ----------
  function bindEvents() {
    // Category pills + nav links
    $('categoryPills').addEventListener('click', (e) => {
      const pill = e.target.closest('.pill');
      if (pill) setCategory(pill.dataset.cat);
    });
    document.querySelectorAll('.nav-link').forEach((b) =>
      b.addEventListener('click', () => setCategory(b.dataset.filter)));

    // Size filter + sort + search
    $('sizeFilterBar').addEventListener('click', (e) => {
      const pill = e.target.closest('.size-pill');
      if (!pill) return;
      S.state.filters.size = pill.dataset.sizeFilter;
      document.querySelectorAll('.size-pill').forEach((p) =>
        p.classList.toggle('active', p === pill));
      renderCatalog();
    });
    $('sortSelect').addEventListener('change', (e) => {
      S.state.filters.sort = e.target.value;
      renderCatalog();
    });
    $('searchInput').addEventListener('input', (e) => {
      S.state.filters.search = e.target.value;
      renderCatalog();
    });
    $('resetFiltersBtn').addEventListener('click', () => {
      S.state.filters = { cat: 'All', size: 'All', search: '', sort: 'featured' };
      $('searchInput').value = '';
      $('sortSelect').value = 'featured';
      setCategory('All');
      document.querySelectorAll('.size-pill').forEach((p) =>
        p.classList.toggle('active', p.dataset.sizeFilter === 'All'));
    });

    // Catalog grid: open modal / favorite
    $('productGrid').addEventListener('click', (e) => {
      const fav = e.target.closest('[data-fav-id]');
      if (fav) { toggleFav(fav.dataset.favId); return; }
      const card = e.target.closest('[data-open-id]');
      if (!card) return;
      const product = S.state.products.find((p) => p.id === card.dataset.openId);
      if (product) openProductModal(product);
    });

    // Hero tiles + editorial cards + footer links
    document.querySelectorAll('[data-hero-product]').forEach((b) =>
      b.addEventListener('click', () => {
        const p = S.state.products.find((x) => x.id === b.dataset.heroProduct);
        if (p) openProductModal(p);
      }));
    document.querySelectorAll('[data-jump-cat]').forEach((card) =>
      card.addEventListener('click', () => {
        setCategory(card.dataset.jumpCat);
        $('catalog').scrollIntoView({ behavior: 'smooth' });
      }));
    document.querySelectorAll('[data-footer-cat]').forEach((a) =>
      a.addEventListener('click', () => setCategory(a.dataset.footerCat)));

    // Product modal internals
    $('pdThumbs').addEventListener('click', (e) => {
      const t = e.target.closest('.pd-thumb');
      if (!t) return;
      $('pdMainImage').src = t.dataset.thumbSrc;
      document.querySelectorAll('.pd-thumb').forEach((x) => x.classList.toggle('active', x === t));
    });
    $('pdColors').addEventListener('click', (e) => {
      const c = e.target.closest('.pd-color');
      if (!c) return;
      S.state.selectedColor = c.dataset.color;
      $('pdSelectedColor').textContent = c.dataset.color;
      document.querySelectorAll('.pd-color').forEach((x) => x.classList.toggle('active', x === c));
    });
    $('pdSizes').addEventListener('click', (e) => {
      const b = e.target.closest('.pd-size');
      if (!b) return;
      S.state.selectedSize = b.dataset.size;
      $('pdSizeError').classList.add('hidden');
      document.querySelectorAll('.pd-size').forEach((x) => x.classList.toggle('active', x === b));
    });
    $('pdAddToBagBtn').addEventListener('click', () => {
      if (!S.state.selectedSize) { $('pdSizeError').classList.remove('hidden'); return; }
      addToBag(S.state.currentProduct, S.state.selectedSize);
      closeProductModal();
      openDrawer();
    });
    $('pdWhatsappBtn').addEventListener('click', () => {
      if (!S.state.selectedSize) { $('pdSizeError').classList.remove('hidden'); return; }
      const p = S.state.currentProduct;
      const msg = `Assalam-o-Alaikum! I want to order:\n${p.name} (SKU ${p.sku})\nSize: EU ${S.state.selectedSize}\nColor: ${S.state.selectedColor || '—'}\nPrice: ${S.formatPrice(p.pricePkr)}`;
      window.open(S.whatsappUrl(msg), '_blank', 'noopener');
    });
    $('closeProductModal').addEventListener('click', closeProductModal);
    $('productModalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'productModalBackdrop') closeProductModal();
    });

    // Drawer
    $('cartBtn').addEventListener('click', openDrawer);
    $('closeCartDrawer').addEventListener('click', closeDrawer);
    $('cartDrawerBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'cartDrawerBackdrop') closeDrawer();
    });
    $('cartItemsContainer').addEventListener('click', (e) => {
      const qty = e.target.closest('.qty-btn');
      if (qty) {
        const item = S.state.bag[Number(qty.dataset.idx)];
        item.qty += Number(qty.dataset.qty);
        if (item.qty <= 0) S.state.bag.splice(Number(qty.dataset.idx), 1);
        S.persistBag(); updateBadges(); renderDrawer();
        return;
      }
      const rem = e.target.closest('[data-remove-idx]');
      if (rem) {
        S.state.bag.splice(Number(rem.dataset.removeIdx), 1);
        S.persistBag(); updateBadges(); renderDrawer();
      }
    });

    // Promo + checkout
    $('applyPromoBtn').addEventListener('click', () => {
      const code = $('promoCodeInput').value.trim().toUpperCase();
      if (code === 'DRIFT10') {
        S.state.promoApplied = true;
        S.toast('Promo DRIFT10 applied — 10% off!');
      } else {
        S.state.promoApplied = false;
        S.toast(code ? 'Invalid promo code.' : 'Enter a promo code.');
      }
      renderDrawer();
    });
    $('proceedCheckoutBtn').addEventListener('click', () => {
      $('checkoutFormWrap').classList.remove('hidden');
      $('proceedCheckoutBtn').classList.add('hidden');
      $('coName').focus();
    });
    $('confirmOrderBtn').addEventListener('click', placeCodOrder);
    $('checkoutWhatsappBtn').addEventListener('click', () => {
      const t = bagTotals();
      const info = `Name: ${$('coName').value}\nPhone: ${$('coPhone').value}\nCity: ${$('coCity').value}\nAddress: ${$('coAddress').value}`;
      window.open(S.whatsappUrl(`${orderMessage()}\n\n${info}`), '_blank', 'noopener');
      if (t.total > 0) placeCodOrder();
    });

    // Favorites shortcut
    $('favoritesBtn').addEventListener('click', () => {
      setCategory('Favorites');
      $('catalog').scrollIntoView({ behavior: 'smooth' });
    });

    // Currency toggle
    $('currencyToggleBtn').addEventListener('click', () => {
      S.state.settings.currency = S.state.settings.currency === 'PKR' ? 'USD' : 'PKR';
      S.persistSettings();
      $('currencyLabel').textContent = S.state.settings.currency;
      renderCatalog();
      renderDrawer();
      S.toast(`Prices now shown in ${S.state.settings.currency}.`);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      closeProductModal();
      closeDrawer();
      if (window.SD_ADMIN) window.SD_ADMIN.closeModals();
    });
  }

  // ---------- settings -> DOM ----------
  function applySettings() {
    const s = S.state.settings;
    $('brandNameDisplay').textContent = s.brandName.toUpperCase();
    $('footerBrandName').textContent = s.brandName.toUpperCase();
    $('copyrightBrand').textContent = s.brandName;
    $('heroHeadline').textContent = s.heroHeadline;
    $('heroSubcopy').textContent = s.heroSubcopy;
    $('footerWhatsappDisplay').textContent = `WhatsApp Orders: +${s.whatsapp}`;
    $('currencyLabel').textContent = s.currency;
  }

  function refreshAll() {
    applySettings();
    renderCatalog();
    updateBadges();
  }

  document.addEventListener('DOMContentLoaded', () => {
    S.init();
    bindEvents();
    refreshAll();
    if (window.SD_ADMIN) window.SD_ADMIN.init(refreshAll);
  });
})();