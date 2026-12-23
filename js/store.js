/* StrideDrift — shared state, storage and helpers.
   All data lives in this browser's localStorage (demo store, no backend). */

window.SD = (() => {
  'use strict';

  const KEYS = {
    products: 'stridedrift_products_v2', // uploaded / edited / deleted overrides
    bag: 'stridedrift_bag_v2',
    favs: 'stridedrift_favs_v2',
    orders: 'stridedrift_orders_v2',
    settings: 'stridedrift_settings_v2'
  };

  const FALLBACK_IMG = 'https://justwear.com.pk/wp-content/uploads/2026/08/WhatsApp-Image-2026-08-05-at-6.32.22-PM-2.jpeg';

  const DEFAULT_SETTINGS = {
    brandName: 'StrideDrift',
    whatsapp: '923012481127',
    email: 'aibcsuleman2105@gmail.com',
    heroHeadline: 'FIND YOUR GREATNESS',
    heroSubcopy: 'Imported athletic joggers, genuine buff leather formals and everyday street sneakers — delivered nationwide with Cash on Delivery.',
    usdRate: 278,
    currency: 'PKR'
  };

  const state = {
    products: [],      // merged working catalog
    overrides: {},     // id -> product (edited or uploaded)
    deletedIds: [],    // ids removed by seller
    bag: [],
    favs: [],
    orders: [],
    settings: { ...DEFAULT_SETTINGS },
    filters: { cat: 'All', size: 'All', search: '', sort: 'featured' },
    promoApplied: false,
    currentProduct: null,
    selectedSize: null,
    selectedColor: null
  };

  // ---------- persistence ----------
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      console.warn('Storage read failed:', err);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      // Most likely quota exceeded (large uploaded images).
      console.warn('Storage write failed:', err);
      if (window.SD && window.SD.toast) window.SD.toast('Storage full — try smaller images or fewer uploads.');
    }
  }

  function persistProducts() {
    write(KEYS.products, { overrides: state.overrides, deletedIds: state.deletedIds });
  }
  function persistBag() { write(KEYS.bag, state.bag); }
  function persistFavs() { write(KEYS.favs, state.favs); }
  function persistOrders() { write(KEYS.orders, state.orders); }
  function persistSettings() { write(KEYS.settings, state.settings); }

  // ---------- catalog ----------
  function rebuildProducts() {
    const base = Array.isArray(window.STRIDEDRIFT_CATALOG) ? window.STRIDEDRIFT_CATALOG : [];
    const map = new Map();
    base.forEach((p) => map.set(p.id, { ...p }));
    Object.values(state.overrides).forEach((p) => map.set(p.id, { ...p }));
    state.deletedIds.forEach((id) => map.delete(id));
    state.products = Array.from(map.values());
  }

  function upsertProduct(product) {
    state.overrides[product.id] = product;
    persistProducts();
    rebuildProducts();
  }

  function deleteProduct(id) {
    delete state.overrides[id];
    if (!state.deletedIds.includes(id)) state.deletedIds.push(id);
    persistProducts();
    rebuildProducts();
  }

  function applyBulkMarkup(amountPkr) {
    state.products.forEach((p) => {
      const next = { ...p, pricePkr: Math.max(100, Number(p.pricePkr) + amountPkr) };
      state.overrides[next.id] = next;
    });
    persistProducts();
    rebuildProducts();
  }

  function resetCatalog() {
    state.overrides = {};
    state.deletedIds = [];
    persistProducts();
    rebuildProducts();
  }

  // ---------- helpers ----------
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatPrice(pkr) {
    const n = Math.round(Number(pkr) || 0);
    if (state.settings.currency === 'USD') {
      const usd = n / (Number(state.settings.usdRate) || 278);
      return `$${usd.toFixed(2)}`;
    }
    return `Rs. ${n.toLocaleString('en-PK')}`;
  }

  function whatsappUrl(message) {
    return `https://wa.me/${state.settings.whatsapp}?text=${encodeURIComponent(message)}`;
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function downloadCsv(filename, rows) {
    const csv = rows.map((r) => r.map((cell) => {
      const s = String(cell ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  // Minimal CSV parser that handles quoted fields.
  function parseCsv(text) {
    const rows = [];
    let row = [], cell = '', inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else cell += ch;
      } else if (ch === '"') inQuotes = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = '';
        if (row.some((c) => c !== '')) rows.push(row);
        row = [];
      } else cell += ch;
    }
    row.push(cell);
    if (row.some((c) => c !== '')) rows.push(row);
    return rows;
  }

  // ---------- init ----------
  function init() {
    const savedProducts = read(KEYS.products, { overrides: {}, deletedIds: [] });
    state.overrides = savedProducts.overrides || {};
    state.deletedIds = savedProducts.deletedIds || [];
    state.bag = read(KEYS.bag, []);
    state.favs = read(KEYS.favs, []);
    state.orders = read(KEYS.orders, []);
    state.settings = { ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) };
    // Purane saved settings mein purana headline ho to bhi naya default use karo.
    if (!read(KEYS.settings, null)) state.settings.heroHeadline = DEFAULT_SETTINGS.heroHeadline;
    rebuildProducts();
  }

  return {
    KEYS, FALLBACK_IMG, DEFAULT_SETTINGS, state,
    persistBag, persistFavs, persistOrders, persistSettings,
    rebuildProducts, upsertProduct, deleteProduct, applyBulkMarkup, resetCatalog,
    escapeHtml, formatPrice, whatsappUrl, toast, downloadCsv, parseCsv,
    init
  };
})();