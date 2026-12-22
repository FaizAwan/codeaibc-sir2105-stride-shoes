/* StrideDrift — menu-style storefront: catalog render, product modal, bag, WhatsApp orders.
   Data lives in this browser's localStorage only. */

(() => {
  'use strict';

  const WHATSAPP = '923000000000';
  const STORAGE_KEY = 'stridedrift_bag_v1';
  const FALLBACK_IMG = 'https://justwear.com.pk/wp-content/uploads/2026/08/WhatsApp-Image-2026-08-05-at-6.32.22-PM-2.jpeg';
  const CATALOG = Array.isArray(window.STRIDEDRIFT_CATALOG) ? window.STRIDEDRIFT_CATALOG : [];

  let bag = [];
  let activeCategory = 'All';
  let currentProduct = null;
  let selectedSize = null;

  // ---------- helpers ----------
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatPrice(pkr) {
    return `Rs. ${Math.round(Number(pkr) || 0).toLocaleString('en-PK')}`;
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function saveBag() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
    } catch (err) {
      console.warn('Could not save bag:', err);
    }
  }

  function loadBag() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) bag = parsed;
    } catch (err) {
      console.warn('Could not load bag:', err);
      bag = [];
    }
  }

  function whatsappUrl(message) {
    return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;
  }

  // ---------- render menu ----------
  function getFiltered() {
    const list = activeCategory === 'All'
      ? [...CATALOG]
      : CATALOG.filter((p) => p.category === activeCategory);
    return list;
  }

  function renderMenu() {
    const grid = document.getElementById('menuGrid');
    const empty = document.getElementById('emptyNote');
    const items = getFiltered();

    if (!items.length) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');
    grid.innerHTML = items.map((p) => {
      const tag = p.tag ? `<span class="card-tag tag-${escapeHtml(p.tag.toLowerCase().replace(/\s+/g, '-'))}">${escapeHtml(p.tag)}</span>` : '';
      const compare = p.comparePkr && Number(p.comparePkr) > Number(p.pricePkr)
        ? `<s class="card-compare">${formatPrice(p.comparePkr)}</s>`
        : '';
      return `
      <button class="menu-card" data-id="${escapeHtml(p.id)}">
        <span class="card-media">
          <img src="${escapeHtml((p.images && p.images[0]) || FALLBACK_IMG)}" alt="${escapeHtml(p.name)}" loading="lazy" />
          ${tag}
        </span>
        <div class="menu-card-body">
          <h3>${escapeHtml(p.name)}</h3>
          <span class="card-meta">${escapeHtml(p.category)} &bull; sizes ${escapeHtml((p.sizes || []).join(', '))}</span>
          <span class="card-price">${compare}${formatPrice(p.pricePkr)}</span>
        </div>
      </button>`;
    }).join('');
  }

  // ---------- product modal ----------
  function openModal(product) {
    currentProduct = product;
    selectedSize = null;
    document.getElementById('pdImage').src = (product.images && product.images[0]) || FALLBACK_IMG;
    document.getElementById('pdImage').alt = product.name;
    document.getElementById('pdTitle').textContent = product.name;
    // textContent does not parse HTML entities, so use the real character.
    document.getElementById('pdMeta').textContent = `${product.category} · SKU ${product.sku} · stock: ${product.stock}`;
    document.getElementById('pdPrice').textContent = formatPrice(product.pricePkr);
    document.getElementById('pdDesc').textContent = product.description || 'Quality-checked footwear delivered with Cash on Delivery.';
    document.getElementById('sizeError').classList.add('hidden');
    document.getElementById('sizeRow').innerHTML = (product.sizes || []).map((sz) =>
      `<button class="size-btn" data-size="${escapeHtml(sz)}">EU ${escapeHtml(sz)}</button>`
    ).join('');
    document.querySelectorAll('.size-btn').forEach((b) => b.classList.remove('active'));
    document.getElementById('modalBackdrop').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    document.getElementById('modalBackdrop').classList.add('hidden');
    document.body.style.overflow = '';
  }

  // ---------- bag ----------
  function updateCartBadge() {
    const count = bag.reduce((sum, i) => sum + i.qty, 0);
    document.getElementById('cartCount').textContent = count;
  }

  function renderDrawer() {
    const body = document.getElementById('drawerBody');
    const total = bag.reduce((sum, i) => sum + i.pricePkr * i.qty, 0);
    document.getElementById('drawerTotal').textContent = formatPrice(total);

    if (!bag.length) {
      body.innerHTML = '<p class="cart-empty">Your bag is empty — pick a pair from the menu.</p>';
      return;
    }
    body.innerHTML = bag.map((item, idx) => `
      <div class="cart-item">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
        <div>
          <h4>${escapeHtml(item.name)}</h4>
          <p>EU ${escapeHtml(item.size)} &bull; ${formatPrice(item.pricePkr)} &times; ${item.qty}</p>
          <button class="remove-link" data-remove-idx="${idx}">Remove</button>
        </div>
      </div>
    `).join('');
  }

  function openDrawer() {
    renderDrawer();
    document.getElementById('drawerBackdrop').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    document.getElementById('drawerBackdrop').classList.add('hidden');
    document.body.style.overflow = '';
  }

  function addToBag(product, size) {
    const existing = bag.find((i) => i.sku === product.sku && i.size === size);
    if (existing) {
      existing.qty += 1;
    } else {
      bag.push({
        sku: product.sku,
        name: product.name,
        pricePkr: Number(product.pricePkr),
        image: (product.images && product.images[0]) || FALLBACK_IMG,
        size,
        qty: 1
      });
    }
    saveBag();
    updateCartBadge();
    showToast(`Added ${product.name} (EU ${size}) to your bag`);
  }

  // ---------- scroll reveal (subtle, reduced-motion safe) ----------
  function initReveal() {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const targets = document.querySelectorAll('.section-head, .offer-card, .review-card, .order-inner');
    targets.forEach((t) => t.classList.add('js-reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    targets.forEach((t) => io.observe(t));
  }

  // ---------- events ----------
  function bindEvents() {
    document.getElementById('filterRow').addEventListener('click', (e) => {
      const chip = e.target.closest('.filter-chip');
      if (!chip) return;
      activeCategory = chip.dataset.cat;
      document.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderMenu();
    });

    document.getElementById('menuGrid').addEventListener('click', (e) => {
      const card = e.target.closest('.menu-card');
      if (!card) return;
      const product = CATALOG.find((p) => p.id === card.dataset.id);
      if (product) openModal(product);
    });

    document.getElementById('sizeRow').addEventListener('click', (e) => {
      const btn = e.target.closest('.size-btn');
      if (!btn) return;
      selectedSize = btn.dataset.size;
      document.getElementById('sizeError').classList.add('hidden');
      document.querySelectorAll('.size-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });

    document.getElementById('pdAddBtn').addEventListener('click', () => {
      if (!selectedSize) {
        document.getElementById('sizeError').classList.remove('hidden');
        return;
      }
      addToBag(currentProduct, selectedSize);
      closeModal();
      openDrawer();
    });

    document.getElementById('pdWhatsappBtn').addEventListener('click', () => {
      if (!selectedSize) {
        document.getElementById('sizeError').classList.remove('hidden');
        return;
      }
      const msg = `Assalam-o-Alaikum! I want to order:\n${currentProduct.name} (SKU ${currentProduct.sku})\nSize: EU ${selectedSize}\nPrice: ${formatPrice(currentProduct.pricePkr)}`;
      window.open(whatsappUrl(msg), '_blank', 'noopener');
    });

    document.getElementById('modalClose').addEventListener('click', closeModal);
    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeModal();
    });

    document.getElementById('cartBtn').addEventListener('click', openDrawer);
    document.getElementById('drawerClose').addEventListener('click', closeDrawer);
    document.getElementById('drawerBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'drawerBackdrop') closeDrawer();
    });

    document.getElementById('drawerBody').addEventListener('click', (e) => {
      const rem = e.target.closest('[data-remove-idx]');
      if (!rem) return;
      bag.splice(Number(rem.dataset.removeIdx), 1);
      saveBag();
      updateCartBadge();
      renderDrawer();
    });

    document.getElementById('sendOrderBtn').addEventListener('click', () => {
      if (!bag.length) {
        showToast('Your bag is empty.');
        return;
      }
      const lines = bag.map((i) => `${i.name} (EU ${i.size}) x${i.qty}`).join('\n');
      const total = bag.reduce((sum, i) => sum + i.pricePkr * i.qty, 0);
      const msg = `New order for StrideDrift:\n${lines}\n\nTotal: ${formatPrice(total)}\nCash on Delivery, please.`;
      window.open(whatsappUrl(msg), '_blank', 'noopener');
    });

    document.getElementById('orderWhatsappBtn').addEventListener('click', (e) => {
      e.preventDefault();
      window.open(whatsappUrl('Assalam-o-Alaikum! I want to order shoes from StrideDrift.'), '_blank', 'noopener');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        closeDrawer();
      }
    });
  }

  // ---------- init ----------
  function init() {
    loadBag();
    updateCartBadge();
    renderMenu();
    bindEvents();
    initReveal();
  }

  document.addEventListener('DOMContentLoaded', init);
})();