/* ============================================================
   STRIDE — Storefront + Seller Admin + Amazon/Shopify CSV Engine
   Uses IndexedDB for persistent uploaded shoe photos & orders
   ============================================================ */

(() => {
  'use strict';

  const DB_NAME = 'StrideShoesDB';
  const DB_VERSION = 1;
  const STORE_STATE = 'app_state';

  const FALLBACK_SHOE_IMG = (Array.isArray(window.STRIDEDRIFT_CATALOG) && window.STRIDEDRIFT_CATALOG[0] && window.STRIDEDRIFT_CATALOG[0].images[0])
    || 'https://justwear.com.pk/wp-content/uploads/2026/08/WhatsApp-Image-2026-08-05-at-6.32.22-PM-2.jpeg';

  const DEFAULT_SETTINGS = {
    brandName: 'StrideDrift',
    whatsapp: '923000000000',
    heroHeadline: 'ENGINEERED FOR EVERY STEP.',
    heroSubcopy: 'Imported athletic joggers, genuine buff leather shoes, and everyday street sneakers — delivered nationwide with Cash on Delivery.',
    usdRate: 278,
    currency: 'PKR'
  };

  const CATALOG_VERSION = window.STRIDEDRIFT_CATALOG_VERSION || 2;
  const DEFAULT_PRODUCTS = Array.isArray(window.STRIDEDRIFT_CATALOG) && window.STRIDEDRIFT_CATALOG.length
    ? window.STRIDEDRIFT_CATALOG
    : [];

  // Application state
  let state = {
    catalogVersion: CATALOG_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    products: JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)),
    cart: [],
    favorites: [],
    orders: [],
    promoApplied: false
  };

  let activeNavFilter = 'All';
  let activeCategory = 'All';
  let activeSizeFilter = 'All';
  let searchQuery = '';
  let sortMode = 'featured';
  let currentProduct = null;
  let selectedSize = null;
  let selectedColor = null;
  let pendingUploadedImages = [];

  // ==================== IndexedDB Persistence ====================
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveState() {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_STATE, 'readwrite');
        tx.objectStore(STORE_STATE).put(state, 'main');
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn('IndexedDB save fallback:', err);
      try {
        localStorage.setItem('stride_state_fallback', JSON.stringify(state));
      } catch (_) {}
    }
  }

  async function loadState() {
    try {
      const db = await openDB();
      const saved = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_STATE, 'readonly');
        const req = tx.objectStore(STORE_STATE).get('main');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (saved && Array.isArray(saved.products) && saved.products.length > 0) {
        const mergedSettings = { ...DEFAULT_SETTINGS, ...(saved.settings || {}) };
        if (mergedSettings.brandName === 'STRIDE') {
          mergedSettings.brandName = 'StrideDrift';
        }
        const needsCatalogUpgrade = (saved.catalogVersion || 1) < CATALOG_VERSION;
        state = {
          catalogVersion: CATALOG_VERSION,
          settings: mergedSettings,
          products: needsCatalogUpgrade ? JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)) : saved.products,
          cart: needsCatalogUpgrade ? [] : (saved.cart || []),
          favorites: needsCatalogUpgrade ? [] : (saved.favorites || []),
          orders: saved.orders || [],
          promoApplied: Boolean(saved.promoApplied)
        };
        if (needsCatalogUpgrade) {
          saveState();
        }
      }
    } catch (err) {
      console.warn('IndexedDB load fallback:', err);
    }
  }

  // ==================== Helpers ====================
  function formatPrice(pkr) {
    const num = Number(pkr) || 0;
    if (state.settings.currency === 'USD') {
      const usd = (num / (state.settings.usdRate || 278)).toFixed(2);
      return `$${usd}`;
    }
    return `Rs. ${Math.round(num).toLocaleString('en-PK')}`;
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 3000);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function csvEscape(val) {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  function downloadFile(filename, content, mime = 'text/csv;charset=utf-8;') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ==================== Render Settings & Badges ====================
  function applySettingsToUI() {
    const s = state.settings;
    document.title = `${s.brandName} — Official Footwear Store`;
    const brandEl = document.getElementById('brandNameDisplay');
    brandEl.textContent = s.brandName.toUpperCase();
    document.getElementById('footerBrandName').textContent = s.brandName.toUpperCase();
    document.getElementById('copyrightBrand').textContent = s.brandName;
    document.getElementById('heroHeadline').textContent = s.heroHeadline;
    document.getElementById('heroSubcopy').textContent = s.heroSubcopy;
    document.getElementById('currencyLabel').textContent = s.currency;
    document.getElementById('footerWhatsappDisplay').textContent = `WhatsApp Orders: +${s.whatsapp}`;

    // Sync settings form inputs
    document.getElementById('sBrandName').value = s.brandName;
    document.getElementById('sWhatsapp').value = s.whatsapp;
    document.getElementById('sHeroHeadline').value = s.heroHeadline;
    document.getElementById('sHeroSubcopy').value = s.heroSubcopy;
    document.getElementById('sUsdRate').value = s.usdRate;
  }

  function updateHeaderBadges() {
    const totalCart = state.cart.reduce((sum, i) => sum + i.qty, 0);
    const cartBadge = document.getElementById('cartCount');
    cartBadge.textContent = totalCart;
    cartBadge.classList.toggle('hidden', totalCart === 0);

    const favBadge = document.getElementById('favCount');
    favBadge.textContent = state.favorites.length;
    favBadge.classList.toggle('hidden', state.favorites.length === 0);

    document.getElementById('adminInvCount').textContent = state.products.length;
    document.getElementById('adminOrdersCount').textContent = state.orders.length;
  }

  // ==================== Filter & Render Product Grid ====================
  function getFilteredProducts() {
    let list = [...state.products];

    // Top Nav filter
    if (activeNavFilter === 'Men') {
      list = list.filter((p) => p.gender === 'Men' || p.gender === 'Unisex');
    } else if (activeNavFilter === 'Women') {
      list = list.filter((p) => p.gender === 'Women' || p.gender === 'Unisex');
    } else if (activeNavFilter === 'Sale') {
      list = list.filter((p) => p.tag === 'Sale' || (p.comparePkr && p.comparePkr > p.pricePkr));
    } else if (activeNavFilter !== 'All') {
      list = list.filter((p) => p.category === activeNavFilter);
    }

    // Pill category filter
    if (activeCategory === 'Favorites') {
      list = list.filter((p) => state.favorites.includes(p.id));
    } else if (activeCategory === 'Sale') {
      list = list.filter((p) => p.tag === 'Sale' || (p.comparePkr && p.comparePkr > p.pricePkr));
    } else if (activeCategory !== 'All') {
      list = list.filter((p) => p.category === activeCategory);
    }

    // Size filter
    if (activeSizeFilter !== 'All') {
      list = list.filter((p) => Array.isArray(p.sizes) && p.sizes.includes(activeSizeFilter));
    }

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.colors.join(' ').toLowerCase().includes(q)
      );
    }

    // Sort
    if (sortMode === 'price-asc') {
      list.sort((a, b) => a.pricePkr - b.pricePkr);
    } else if (sortMode === 'price-desc') {
      list.sort((a, b) => b.pricePkr - a.pricePkr);
    } else if (sortMode === 'newest') {
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }

    return list;
  }

  function renderProducts() {
    const grid = document.getElementById('productGrid');
    const empty = document.getElementById('emptyState');
    const products = getFilteredProducts();

    document.getElementById('productCount').textContent = `(${products.length})`;

    if (products.length === 0) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    grid.innerHTML = products.map((p) => {
      const isFav = state.favorites.includes(p.id);
      const mainImg = (p.images && p.images[0]) || FALLBACK_SHOE_IMG;
      const hasDiscount = p.comparePkr && Number(p.comparePkr) > Number(p.pricePkr);
      const discountPct = hasDiscount
        ? Math.round(((Number(p.comparePkr) - Number(p.pricePkr)) / Number(p.comparePkr)) * 100)
        : 0;
      const tagClass = p.tag === 'Sale' ? 'product-tag sale' : 'product-tag';
      const genderLabel = p.gender === 'Unisex' ? 'Unisex' : `${p.gender}'s`;
      const sizeChipsHtml = (p.sizes || []).map((sz) => `<span class="card-size-chip">${escapeHtml(sz)}</span>`).join('');

      return `
        <article class="product-card" data-id="${escapeHtml(p.id)}">
          <div class="product-img-box">
            <img src="${escapeHtml(mainImg)}" alt="${escapeHtml(p.name)}" loading="lazy" />
            ${hasDiscount ? `<span class="card-discount-badge">${discountPct}% OFF</span>` : ''}
            <button class="card-fav-btn ${isFav ? 'active' : ''}" data-fav-id="${escapeHtml(p.id)}" aria-label="Save to favorites">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
            </button>
            <button class="card-quick-add" data-open-id="${escapeHtml(p.id)}">Select Size &amp; Buy (${(p.images || []).length} Photos)</button>
          </div>
          <div class="product-meta">
            ${p.tag ? `<span class="${tagClass}">${escapeHtml(p.tag)}</span>` : ''}
            <h3 class="product-title">${escapeHtml(p.name)}</h3>
            <p class="product-subtitle">${escapeHtml(genderLabel)} ${escapeHtml(p.category)} &bull; ${escapeHtml((p.colors || ['Classic']).join(', '))}</p>
            <div class="card-size-chips" title="Available EU Sizes">${sizeChipsHtml}</div>
            <div class="product-price-line">
              <span class="product-price">${formatPrice(p.pricePkr)}</span>
              ${hasDiscount ? `<span class="product-compare">${formatPrice(p.comparePkr)}</span>` : ''}
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  // ==================== Product Detail Modal ====================
  function openProductModal(productId) {
    const p = state.products.find((item) => item.id === productId);
    if (!p) return;

    currentProduct = p;
    selectedSize = null;
    selectedColor = p.colors[0] || 'Standard';

    const imgs = (p.images && p.images.length) ? p.images : [FALLBACK_SHOE_IMG];
    document.getElementById('pdMainImage').src = imgs[0];
    document.getElementById('pdMainImage').alt = p.name;

    const badge = document.getElementById('pdBadge');
    if (p.tag) {
      badge.textContent = p.tag;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }

    const thumbsEl = document.getElementById('pdThumbs');
    thumbsEl.innerHTML = imgs.length > 1
      ? imgs.map((src, idx) => `
          <button class="pd-thumb ${idx === 0 ? 'active' : ''}" data-thumb-src="${escapeHtml(src)}">
            <img src="${escapeHtml(src)}" alt="View ${idx + 1}" />
          </button>
        `).join('')
      : '';

    document.getElementById('pdCategory').textContent = `${p.gender === 'Unisex' ? 'Unisex' : p.gender + "'s"} ${p.category} Shoe`;
    document.getElementById('pdTitle').textContent = p.name;
    document.getElementById('pdPrice').textContent = formatPrice(p.pricePkr);
    document.getElementById('pdSku').textContent = `SKU: ${p.sku}`;

    const compareEl = document.getElementById('pdCompare');
    if (p.comparePkr && Number(p.comparePkr) > Number(p.pricePkr)) {
      compareEl.textContent = formatPrice(p.comparePkr);
      compareEl.classList.remove('hidden');
    } else {
      compareEl.classList.add('hidden');
    }

    document.getElementById('pdStockHint').textContent = p.stock > 0 ? `In Stock (${p.stock} pairs)` : 'Out of Stock';
    document.getElementById('pdDescription').textContent = p.description || 'Premium comfort and athletic styling crafted for daily wear.';
    document.getElementById('pdSizeError').classList.add('hidden');

    renderPdColors();
    renderPdSizes();

    document.getElementById('productModalBackdrop').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function renderPdColors() {
    document.getElementById('pdSelectedColor').textContent = selectedColor;
    document.getElementById('pdColors').innerHTML = currentProduct.colors.map((c) => `
      <button class="color-chip ${c === selectedColor ? 'active' : ''}" data-color="${escapeHtml(c)}">${escapeHtml(c)}</button>
    `).join('');
  }

  function renderPdSizes() {
    document.getElementById('pdSizes').innerHTML = currentProduct.sizes.map((sz) => `
      <button class="size-btn ${sz === selectedSize ? 'active' : ''}" data-size="${escapeHtml(sz)}">EU ${escapeHtml(sz)}</button>
    `).join('');
  }

  function closeProductModal() {
    document.getElementById('productModalBackdrop').classList.add('hidden');
    document.body.style.overflow = '';
  }

  // ==================== Shopping Bag & Checkout ====================
  function addToCart(product, size, color) {
    const existing = state.cart.find(
      (i) => i.productId === product.id && i.size === size && i.color === color
    );
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        pricePkr: Number(product.pricePkr),
        image: (product.images && product.images[0]) || FALLBACK_SHOE_IMG,
        size,
        color,
        qty: 1
      });
    }
    saveState();
    updateHeaderBadges();
    renderCartDrawer();
    showToast(`Added "${product.name}" (EU ${size}) to your bag`);
  }

  function getCartTotals() {
    const subtotal = state.cart.reduce((sum, i) => sum + i.pricePkr * i.qty, 0);
    const discount = state.promoApplied ? Math.round(subtotal * 0.1) : 0;
    const afterDiscount = Math.max(0, subtotal - discount);
    const shipping = afterDiscount === 0 || afterDiscount >= 8000 ? 0 : 350;
    return { subtotal, discount, shipping, total: afterDiscount + shipping };
  }

  function renderCartDrawer() {
    const container = document.getElementById('cartItemsContainer');
    const footer = document.getElementById('cartFooter');
    const count = state.cart.reduce((sum, i) => sum + i.qty, 0);
    document.getElementById('drawerBagCount').textContent = `(${count})`;

    if (state.cart.length === 0) {
      container.innerHTML = `
        <div class="cart-empty">
          <h3>Your bag is empty</h3>
          <p style="margin-top:8px;">Pick a pair of shoes to get started.</p>
        </div>
      `;
      footer.classList.add('hidden');
      return;
    }

    footer.classList.remove('hidden');
    container.innerHTML = state.cart.map((item, idx) => `
      <div class="cart-item">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
        <div>
          <div class="cart-item-title">${escapeHtml(item.name)}</div>
          <div class="cart-item-meta">${escapeHtml(item.color)} &bull; EU ${escapeHtml(item.size)}</div>
          <div class="cart-item-bottom">
            <div class="qty-control">
              <button data-qty-idx="${idx}" data-delta="-1" aria-label="Decrease">&minus;</button>
              <span>${item.qty}</span>
              <button data-qty-idx="${idx}" data-delta="1" aria-label="Increase">+</button>
            </div>
            <strong>${formatPrice(item.pricePkr * item.qty)}</strong>
            <button class="remove-link" data-remove-idx="${idx}">Remove</button>
          </div>
        </div>
      </div>
    `).join('');

    const { subtotal, discount, shipping, total } = getCartTotals();
    document.getElementById('cartSubtotal').textContent = formatPrice(subtotal);
    document.getElementById('discountLine').classList.toggle('hidden', discount === 0);
    document.getElementById('cartDiscount').textContent = `- ${formatPrice(discount)}`;
    document.getElementById('cartShipping').textContent = shipping === 0 ? 'Free' : formatPrice(shipping);
    document.getElementById('cartTotal').textContent = formatPrice(total);
  }

  function openCartDrawer() {
    renderCartDrawer();
    document.getElementById('cartDrawerBackdrop').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    document.getElementById('cartDrawerBackdrop').classList.add('hidden');
    document.getElementById('checkoutFormWrap').classList.add('hidden');
    document.getElementById('proceedCheckoutBtn').classList.remove('hidden');
    document.body.style.overflow = '';
  }

  function buildWhatsappUrl(message) {
    const cleanNum = String(state.settings.whatsapp || '923000000000').replace(/\D/g, '');
    return `https://wa.me/${cleanNum}?text=${encodeURIComponent(message)}`;
  }

  // ==================== Seller Admin Panel ====================
  function openAdminModal(tabName = 'upload') {
    switchAdminTab(tabName);
    renderAdminInventory();
    renderAdminOrders();
    document.getElementById('adminModalBackdrop').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeAdminModal() {
    document.getElementById('adminModalBackdrop').classList.add('hidden');
    document.body.style.overflow = '';
  }

  function switchAdminTab(tabName) {
    document.querySelectorAll('.admin-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.admin-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.id === `pane-${tabName}`);
    });
  }

  function renderAdminInventory() {
    const listEl = document.getElementById('adminInventoryList');
    if (state.products.length === 0) {
      listEl.innerHTML = '<p class="muted-text">No shoes in inventory yet.</p>';
      return;
    }

    listEl.innerHTML = state.products.map((p) => `
      <div class="inv-row">
        <img src="${escapeHtml((p.images && p.images[0]) || FALLBACK_SHOE_IMG)}" alt="${escapeHtml(p.name)}" />
        <div>
          <div class="inv-title">${escapeHtml(p.name)}</div>
          <div class="inv-meta">
            SKU: ${escapeHtml(p.sku)} &bull; ${escapeHtml(p.gender)} / ${escapeHtml(p.category)} &bull;
            <strong>${formatPrice(p.pricePkr)}</strong> &bull; Stock: ${p.stock}
          </div>
        </div>
        <div class="inv-actions">
          <button class="btn btn-outline-dark btn-sm" data-edit-id="${escapeHtml(p.id)}">Edit</button>
          <button class="btn btn-outline-dark btn-sm" data-delete-id="${escapeHtml(p.id)}">Delete</button>
        </div>
      </div>
    `).join('');
  }

  function renderAdminOrders() {
    const listEl = document.getElementById('adminOrdersList');
    if (state.orders.length === 0) {
      listEl.innerHTML = '<p class="muted-text">No customer COD orders placed yet. Orders from the storefront Checkout appear here automatically.</p>';
      return;
    }

    listEl.innerHTML = state.orders.map((o) => `
      <div class="order-card">
        <div class="order-head">
          <strong>Order #${escapeHtml(o.id)} &mdash; ${escapeHtml(o.customer.name)}</strong>
          <span class="order-status">${escapeHtml(o.status)}</span>
        </div>
        <p class="inv-meta">${escapeHtml(o.customer.phone)} &bull; ${escapeHtml(o.customer.city)} &bull; ${escapeHtml(o.customer.address)}</p>
        <p style="font-size:13px; margin:8px 0;">
          ${o.items.map((i) => `${escapeHtml(i.name)} (EU ${escapeHtml(i.size)}) &times; ${i.qty}`).join(', ')}
        </p>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>Total: ${formatPrice(o.totalPkr)}</strong>
          <select class="sort-select" data-order-status-id="${escapeHtml(o.id)}">
            ${['Pending', 'Confirmed', 'Shipped', 'Delivered'].map((st) =>
              `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`
            ).join('')}
          </select>
        </div>
      </div>
    `).join('');
  }

  function resetProductForm() {
    document.getElementById('productForm').reset();
    document.getElementById('editProductId').value = '';
    document.getElementById('saveProductBtn').textContent = 'Publish Shoe to Store';
    document.getElementById('cancelEditBtn').classList.add('hidden');
    pendingUploadedImages = [];
    document.getElementById('fImagePreview').innerHTML = '';
  }

  function loadProductIntoForm(productId) {
    const p = state.products.find((item) => item.id === productId);
    if (!p) return;

    document.getElementById('editProductId').value = p.id;
    document.getElementById('fName').value = p.name;
    document.getElementById('fSku').value = p.sku;
    document.getElementById('fCategory').value = p.category;
    document.getElementById('fGender').value = p.gender;
    document.getElementById('fTag').value = p.tag || '';
    document.getElementById('fPricePkr').value = p.pricePkr;
    document.getElementById('fComparePkr').value = p.comparePkr || '';
    document.getElementById('fStock').value = p.stock;
    document.getElementById('fColors').value = p.colors.join(', ');
    document.getElementById('fDescription').value = p.description || '';
    document.getElementById('fImageUrl').value = '';

    document.querySelectorAll('#fSizesGroup input[type="checkbox"]').forEach((cb) => {
      cb.checked = p.sizes.includes(cb.value);
    });

    pendingUploadedImages = [...(p.images || [])];
    renderUploadPreviews();

    document.getElementById('saveProductBtn').textContent = 'Update Shoe';
    document.getElementById('cancelEditBtn').classList.remove('hidden');
    switchAdminTab('upload');
  }

  function renderUploadPreviews() {
    document.getElementById('fImagePreview').innerHTML = pendingUploadedImages
      .map((src) => `<img src="${escapeHtml(src)}" alt="Preview" />`)
      .join('');
  }

  // ==================== Marketplace CSV Exports & Import ====================
  function exportAmazonCsv() {
    const headers = [
      'item_sku',
      'item_name',
      'brand_name',
      'external_product_id_type',
      'item_type',
      'standard_price',
      'currency',
      'quantity',
      'main_image_url',
      'color_name',
      'size_name',
      'department_name',
      'bullet_point1',
      'bullet_point2',
      'product_description'
    ];
    const rows = [headers.join(',')];
    const rate = state.settings.usdRate || 278;

    state.products.forEach((p) => {
      const usdPrice = (Number(p.pricePkr) / rate).toFixed(2);
      const imgVal = (p.images && p.images[0] && !p.images[0].startsWith('data:'))
        ? p.images[0]
        : 'https://stridedrift.com/images/' + p.sku + '.jpg';
      p.sizes.forEach((sz) => {
        rows.push([
          `${p.sku}-EU${sz}`,
          `${state.settings.brandName} ${p.name} - ${p.gender}'s ${p.category} Shoe (EU ${sz})`,
          state.settings.brandName,
          'GTIN-EXEMPT',
          `${p.category.toLowerCase()}-shoes`,
          usdPrice,
          'USD',
          Math.max(1, Math.floor((p.stock || 10) / Math.max(1, p.sizes.length))),
          imgVal,
          p.colors[0] || 'Black',
          `EU ${sz}`,
          p.gender.toLowerCase(),
          'Breathable performance upper with responsive cushioned midsole',
          'Durable traction rubber outsole designed for everyday comfort',
          p.description || ''
        ].map(csvEscape).join(','));
      });
    });

    downloadFile(`${state.settings.brandName.toLowerCase()}-amazon-catalog.csv`, rows.join('\n'));
    showToast('Amazon Seller CSV downloaded!');
  }

  function exportShopifyCsv() {
    const headers = [
      'Handle', 'Title', 'Body (HTML)', 'Vendor', 'Product Category', 'Type', 'Tags',
      'Published', 'Option1 Name', 'Option1 Value', 'Variant SKU', 'Variant Inventory Qty',
      'Variant Price', 'Variant Compare At Price', 'Image Src'
    ];
    const rows = [headers.join(',')];

    state.products.forEach((p) => {
      const handle = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const imgVal = (p.images && p.images[0] && !p.images[0].startsWith('data:'))
        ? p.images[0]
        : '';
      p.sizes.forEach((sz, idx) => {
        rows.push([
          handle,
          idx === 0 ? p.name : '',
          idx === 0 ? `<p>${p.description || ''}</p>` : '',
          idx === 0 ? state.settings.brandName : '',
          idx === 0 ? 'Apparel & Accessories > Shoes' : '',
          idx === 0 ? p.category : '',
          idx === 0 ? `${p.gender}, ${p.category}, ${p.tag || 'Footwear'}` : '',
          idx === 0 ? 'TRUE' : '',
          'Size',
          `EU ${sz}`,
          `${p.sku}-EU${sz}`,
          Math.max(1, Math.floor((p.stock || 10) / Math.max(1, p.sizes.length))),
          p.pricePkr,
          p.comparePkr || '',
          idx === 0 ? imgVal : ''
        ].map(csvEscape).join(','));
      });
    });

    downloadFile(`${state.settings.brandName.toLowerCase()}-shopify-products.csv`, rows.join('\n'));
    showToast('Shopify Product CSV downloaded!');
  }

  function exportDarazCsv() {
    const headers = [
      'SellerSKU', 'Name', 'Brand', 'Category', 'Gender', 'Price_PKR', 'SpecialPrice_PKR',
      'Stock', 'ColorFamily', 'Size_EU', 'MainImage', 'ShortDescription'
    ];
    const rows = [headers.join(',')];

    state.products.forEach((p) => {
      const imgVal = (p.images && p.images[0] && !p.images[0].startsWith('data:'))
        ? p.images[0]
        : '';
      p.sizes.forEach((sz) => {
        rows.push([
          `${p.sku}-EU${sz}`,
          `${state.settings.brandName} ${p.name} (${p.colors[0] || 'Classic'})`,
          state.settings.brandName,
          `Shoes > ${p.gender} > ${p.category}`,
          p.gender,
          p.comparePkr && p.comparePkr > p.pricePkr ? p.comparePkr : p.pricePkr,
          p.pricePkr,
          Math.max(1, Math.floor((p.stock || 10) / Math.max(1, p.sizes.length))),
          p.colors[0] || 'Black',
          sz,
          imgVal,
          p.description || ''
        ].map(csvEscape).join(','));
      });
    });

    downloadFile(`${state.settings.brandName.toLowerCase()}-daraz-catalog.csv`, rows.join('\n'));
    showToast('Daraz Seller Center CSV downloaded!');
  }

  function parseSimpleCsv(text) {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return [];
    const splitRow = (row) => {
      const result = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (ch === '"') {
          if (inQuotes && row[i + 1] === '"') { cur += '"'; i++; }
          else inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
          result.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      result.push(cur.trim());
      return result;
    };

    const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
    return lines.slice(1).map((line) => {
      const vals = splitRow(line);
      const obj = {};
      headers.forEach((h, i) => { obj[h] = vals[i] || ''; });
      return obj;
    });
  }

  // ==================== Event Listeners ====================
  function bindEvents() {
    // Currency toggle
    document.getElementById('currencyToggleBtn').addEventListener('click', () => {
      state.settings.currency = state.settings.currency === 'PKR' ? 'USD' : 'PKR';
      saveState();
      applySettingsToUI();
      renderProducts();
      renderCartDrawer();
      renderAdminInventory();
      showToast(`Switched currency to ${state.settings.currency}`);
    });

    // Main nav links
    document.querySelectorAll('.main-nav .nav-link').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeNavFilter = btn.dataset.filter;
        activeCategory = 'All';
        document.querySelectorAll('.main-nav .nav-link').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('#categoryPills .pill').forEach((p) => p.classList.toggle('active', p.dataset.cat === 'All'));
        renderProducts();
        document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Category filter pills
    document.getElementById('categoryPills').addEventListener('click', (e) => {
      const pill = e.target.closest('.pill');
      if (!pill) return;
      activeCategory = pill.dataset.cat;
      document.querySelectorAll('#categoryPills .pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      renderProducts();
    });

    // Hero real shoe tiles -> open Product Detail Modal directly
    document.querySelectorAll('[data-hero-product]').forEach((tile) => {
      tile.addEventListener('click', () => openProductModal(tile.dataset.heroProduct));
    });

    // Editorial cards & footer category jumps
    document.querySelectorAll('[data-jump-cat], [data-footer-cat]').forEach((el) => {
      el.addEventListener('click', () => {
        const cat = el.dataset.jumpCat || el.dataset.footerCat;
        activeNavFilter = 'All';
        activeCategory = cat;
        document.querySelectorAll('#categoryPills .pill').forEach((p) => p.classList.toggle('active', p.dataset.cat === cat));
        renderProducts();
        document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Size filter pills
    document.getElementById('sizeFilterBar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-size-filter]');
      if (!btn) return;
      activeSizeFilter = btn.dataset.sizeFilter;
      document.querySelectorAll('#sizeFilterBar .size-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderProducts();
    });

    // Search & Sort
    document.getElementById('searchInput').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderProducts();
    });

    document.getElementById('sortSelect').addEventListener('change', (e) => {
      sortMode = e.target.value;
      renderProducts();
    });

    document.getElementById('resetFiltersBtn').addEventListener('click', () => {
      activeNavFilter = 'All';
      activeCategory = 'All';
      activeSizeFilter = 'All';
      searchQuery = '';
      document.getElementById('searchInput').value = '';
      document.querySelectorAll('#categoryPills .pill').forEach((p) => p.classList.toggle('active', p.dataset.cat === 'All'));
      document.querySelectorAll('#sizeFilterBar .size-pill').forEach((b) => b.classList.toggle('active', b.dataset.sizeFilter === 'All'));
      document.querySelectorAll('.main-nav .nav-link').forEach((b) => b.classList.toggle('active', b.dataset.filter === 'All'));
      renderProducts();
    });

    // Favorites header button
    document.getElementById('favoritesBtn').addEventListener('click', () => {
      activeNavFilter = 'All';
      activeCategory = 'Favorites';
      document.querySelectorAll('#categoryPills .pill').forEach((p) => p.classList.toggle('active', p.dataset.cat === 'Favorites'));
      renderProducts();
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    });

    // Product Grid clicks (card open & favorite toggle)
    document.getElementById('productGrid').addEventListener('click', (e) => {
      const favBtn = e.target.closest('[data-fav-id]');
      if (favBtn) {
        e.stopPropagation();
        const id = favBtn.dataset.favId;
        if (state.favorites.includes(id)) {
          state.favorites = state.favorites.filter((x) => x !== id);
        } else {
          state.favorites.push(id);
        }
        saveState();
        updateHeaderBadges();
        renderProducts();
        return;
      }

      const card = e.target.closest('.product-card');
      if (card) {
        openProductModal(card.dataset.id);
      }
    });

    // Product Detail Modal interactions
    document.getElementById('closeProductModal').addEventListener('click', closeProductModal);
    document.getElementById('productModalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'productModalBackdrop') closeProductModal();
    });

    document.getElementById('pdThumbs').addEventListener('click', (e) => {
      const thumb = e.target.closest('.pd-thumb');
      if (!thumb) return;
      document.getElementById('pdMainImage').src = thumb.dataset.thumbSrc;
      document.querySelectorAll('.pd-thumb').forEach((t) => t.classList.remove('active'));
      thumb.classList.add('active');
    });

    document.getElementById('pdColors').addEventListener('click', (e) => {
      const chip = e.target.closest('.color-chip');
      if (!chip) return;
      selectedColor = chip.dataset.color;
      renderPdColors();
    });

    document.getElementById('pdSizes').addEventListener('click', (e) => {
      const btn = e.target.closest('.size-btn');
      if (!btn) return;
      selectedSize = btn.dataset.size;
      document.getElementById('pdSizeError').classList.add('hidden');
      renderPdSizes();
    });

    document.getElementById('pdAddToBagBtn').addEventListener('click', () => {
      if (!selectedSize) {
        document.getElementById('pdSizeError').classList.remove('hidden');
        return;
      }
      addToCart(currentProduct, selectedSize, selectedColor);
      closeProductModal();
      openCartDrawer();
    });

    document.getElementById('pdWhatsappBtn').addEventListener('click', () => {
      if (!selectedSize) {
        document.getElementById('pdSizeError').classList.remove('hidden');
        return;
      }
      const msg = `Assalam-o-Alaikum! I want to order from ${state.settings.brandName}:\n• Shoe: ${currentProduct.name} (${currentProduct.sku})\n• Color: ${selectedColor}\n• Size: EU ${selectedSize}\n• Price: ${formatPrice(currentProduct.pricePkr)}`;
      window.open(buildWhatsappUrl(msg), '_blank', 'noopener');
    });

    // Cart Drawer interactions
    document.getElementById('cartBtn').addEventListener('click', openCartDrawer);
    document.getElementById('closeCartDrawer').addEventListener('click', closeCartDrawer);
    document.getElementById('cartDrawerBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'cartDrawerBackdrop') closeCartDrawer();
    });

    document.getElementById('cartItemsContainer').addEventListener('click', (e) => {
      const qtyBtn = e.target.closest('[data-qty-idx]');
      if (qtyBtn) {
        const idx = Number(qtyBtn.dataset.qtyIdx);
        const delta = Number(qtyBtn.dataset.delta);
        state.cart[idx].qty += delta;
        if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
        saveState();
        updateHeaderBadges();
        renderCartDrawer();
        return;
      }
      const remBtn = e.target.closest('[data-remove-idx]');
      if (remBtn) {
        state.cart.splice(Number(remBtn.dataset.removeIdx), 1);
        saveState();
        updateHeaderBadges();
        renderCartDrawer();
      }
    });

    document.getElementById('applyPromoBtn').addEventListener('click', () => {
      const code = document.getElementById('promoCodeInput').value.trim().toUpperCase();
      if (code === 'DRIFT10' || code === 'STRIDE10') {
        state.promoApplied = true;
        saveState();
        renderCartDrawer();
        showToast('Promo code DRIFT10 applied (10% off)!');
      } else {
        showToast('Invalid promo code. Try DRIFT10');
      }
    });

    document.getElementById('proceedCheckoutBtn').addEventListener('click', () => {
      document.getElementById('checkoutFormWrap').classList.remove('hidden');
      document.getElementById('proceedCheckoutBtn').classList.add('hidden');
    });

    document.getElementById('confirmOrderBtn').addEventListener('click', () => {
      const name = document.getElementById('coName').value.trim();
      const phone = document.getElementById('coPhone').value.trim();
      const city = document.getElementById('coCity').value.trim();
      const address = document.getElementById('coAddress').value.trim();

      if (!name || !phone || !city || !address) {
        showToast('Please fill in all delivery fields.');
        return;
      }

      const totals = getCartTotals();
      const order = {
        id: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
        createdAt: new Date().toISOString(),
        status: 'Pending',
        customer: { name, phone, city, address },
        items: JSON.parse(JSON.stringify(state.cart)),
        totalPkr: totals.total
      };

      state.orders.unshift(order);
      state.cart = [];
      state.promoApplied = false;
      saveState();
      updateHeaderBadges();
      closeCartDrawer();
      showToast(`Order #${order.id} placed! View it inside Seller Admin → Orders.`);
    });

    document.getElementById('checkoutWhatsappBtn').addEventListener('click', () => {
      const name = document.getElementById('coName').value.trim() || 'Customer';
      const city = document.getElementById('coCity').value.trim() || '-';
      const address = document.getElementById('coAddress').value.trim() || '-';
      const totals = getCartTotals();
      const lines = state.cart.map((i) => `• ${i.name} (EU ${i.size}, ${i.color}) x${i.qty}`).join('\n');
      const msg = `New Order for ${state.settings.brandName}:\n${lines}\n\nTotal: ${formatPrice(totals.total)}\nName: ${name}\nCity: ${city}\nAddress: ${address}`;
      window.open(buildWhatsappUrl(msg), '_blank', 'noopener');
    });

    // Open Seller Admin buttons
    ['topAdminBtn', 'openAdminHeaderBtn', 'heroUploadBtn', 'bannerAdminBtn', 'footerUploadBtn'].forEach((id) => {
      document.getElementById(id).addEventListener('click', () => openAdminModal('upload'));
    });

    ['bannerExportBtn', 'footerCsvBtn'].forEach((id) => {
      document.getElementById(id).addEventListener('click', () => openAdminModal('marketplace'));
    });

    document.getElementById('closeAdminModal').addEventListener('click', closeAdminModal);
    document.getElementById('adminModalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'adminModalBackdrop') closeAdminModal();
    });

    document.querySelectorAll('.admin-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchAdminTab(btn.dataset.tab));
    });

    // Image file uploads (FileReader -> DataURL stored in IndexedDB)
    document.getElementById('fImageFiles').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      for (const file of files) {
        const dataUrl = await new Promise((res) => {
          const reader = new FileReader();
          reader.onload = () => res(reader.result);
          reader.readAsDataURL(file);
        });
        pendingUploadedImages.push(dataUrl);
      }
      renderUploadPreviews();
    });

    // Save / Publish Product
    document.getElementById('productForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = document.getElementById('editProductId').value;
      const name = document.getElementById('fName').value.trim();
      const sku = document.getElementById('fSku').value.trim();
      const category = document.getElementById('fCategory').value;
      const gender = document.getElementById('fGender').value;
      const tag = document.getElementById('fTag').value;
      const pricePkr = Number(document.getElementById('fPricePkr').value);
      const comparePkr = Number(document.getElementById('fComparePkr').value) || 0;
      const stock = Number(document.getElementById('fStock').value) || 10;
      const colors = document.getElementById('fColors').value.split(',').map((c) => c.trim()).filter(Boolean);
      const sizes = Array.from(document.querySelectorAll('#fSizesGroup input:checked')).map((cb) => cb.value);
      const urlImg = document.getElementById('fImageUrl').value.trim();
      const description = document.getElementById('fDescription').value.trim();

      const images = [...pendingUploadedImages];
      if (urlImg) images.unshift(urlImg);
      if (images.length === 0) images.push(FALLBACK_SHOE_IMG);

      const record = {
        id: editId || 'prod-' + Date.now(),
        sku,
        name,
        category,
        gender,
        tag,
        pricePkr,
        comparePkr,
        stock,
        colors: colors.length ? colors : ['Black'],
        sizes: sizes.length ? sizes : ['40', '41', '42', '43'],
        images,
        description,
        createdAt: Date.now()
      };

      if (editId) {
        const idx = state.products.findIndex((p) => p.id === editId);
        if (idx >= 0) state.products[idx] = record;
        showToast(`Updated "${name}"!`);
      } else {
        state.products.unshift(record);
        showToast(`Published "${name}" to your storefront!`);
      }

      saveState();
      resetProductForm();
      updateHeaderBadges();
      renderProducts();
      renderAdminInventory();
      switchAdminTab('inventory');
    });

    document.getElementById('cancelEditBtn').addEventListener('click', resetProductForm);

    // Inventory Edit / Delete
    document.getElementById('adminInventoryList').addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-id]');
      if (editBtn) {
        loadProductIntoForm(editBtn.dataset.editId);
        return;
      }
      const delBtn = e.target.closest('[data-delete-id]');
      if (delBtn) {
        const id = delBtn.dataset.deleteId;
        state.products = state.products.filter((p) => p.id !== id);
        saveState();
        updateHeaderBadges();
        renderProducts();
        renderAdminInventory();
        showToast('Shoe removed from catalog.');
      }
    });

    document.getElementById('applyBulkMarkupBtn').addEventListener('click', () => {
      const margin = Number(document.getElementById('bulkMarkupInput').value);
      if (!margin || isNaN(margin)) {
        showToast('Enter a valid PKR amount (e.g. 500 or -500).');
        return;
      }
      state.products.forEach((p) => {
        p.pricePkr = Math.max(500, Number(p.pricePkr) + margin);
        if (p.comparePkr && p.comparePkr > 0) {
          p.comparePkr = Math.max(p.pricePkr, Number(p.comparePkr) + margin);
        }
      });
      saveState();
      renderProducts();
      renderAdminInventory();
      document.getElementById('bulkMarkupInput').value = '';
      showToast(`Updated all ${state.products.length} shoe prices by ${margin > 0 ? '+' : ''}Rs. ${margin}!`);
    });

    document.getElementById('resetDemoBtn').addEventListener('click', () => {
      state.products = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
      saveState();
      updateHeaderBadges();
      renderProducts();
      renderAdminInventory();
      showToast('All 32 original catalog shoes & prices restored.');
    });

    // Order Status Update
    document.getElementById('adminOrdersList').addEventListener('change', (e) => {
      const sel = e.target.closest('[data-order-status-id]');
      if (!sel) return;
      const order = state.orders.find((o) => o.id === sel.dataset.orderStatusId);
      if (order) {
        order.status = sel.value;
        saveState();
        renderAdminOrders();
        showToast(`Order #${order.id} marked as ${sel.value}`);
      }
    });

    // Marketplace CSV Export / Import
    document.getElementById('exportAmazonBtn').addEventListener('click', exportAmazonCsv);
    document.getElementById('exportShopifyBtn').addEventListener('click', exportShopifyCsv);
    document.getElementById('exportDarazBtn').addEventListener('click', exportDarazCsv);

    document.getElementById('csvImportInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const text = await file.text();
      const rows = parseSimpleCsv(text);
      let added = 0;

      rows.forEach((r, idx) => {
        const title = r.title || r.name || r.item_name;
        if (!title) return;
        const pricePkr = Number(r.price_pkr || r.price || 8500);
        state.products.unshift({
          id: 'imp-' + Date.now() + '-' + idx,
          sku: r.sku || r.item_sku || 'IMP-' + (100 + idx),
          name: title,
          category: r.category || 'Running',
          gender: r.gender || 'Unisex',
          tag: r.tag || 'Just In',
          pricePkr: isNaN(pricePkr) ? 8500 : pricePkr,
          comparePkr: Number(r.compare_pkr || 0) || 0,
          stock: Number(r.stock || 20) || 20,
          colors: (r.colors || 'Black, White').split(/[,;|]/).map((c) => c.trim()).filter(Boolean),
          sizes: (r.sizes || '40,41,42,43,44').split(/[,;|]/).map((s) => s.trim()).filter(Boolean),
          images: [r.image_url || FALLBACK_SHOE_IMG],
          description: r.description || 'Imported footwear listing.',
          createdAt: Date.now()
        });
        added++;
      });

      if (added > 0) {
        saveState();
        updateHeaderBadges();
        renderProducts();
        renderAdminInventory();
        document.getElementById('csvImportStatus').textContent = `Successfully imported ${added} shoes!`;
        showToast(`Imported ${added} shoes from CSV!`);
      } else {
        document.getElementById('csvImportStatus').textContent = 'No valid product rows found. Check CSV headers.';
      }
      e.target.value = '';
    });

    // Store Settings Form
    document.getElementById('settingsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.settings.brandName = document.getElementById('sBrandName').value.trim() || 'StrideDrift';
      state.settings.whatsapp = document.getElementById('sWhatsapp').value.trim() || '923000000000';
      state.settings.heroHeadline = document.getElementById('sHeroHeadline').value.trim() || DEFAULT_SETTINGS.heroHeadline;
      state.settings.heroSubcopy = document.getElementById('sHeroSubcopy').value.trim() || DEFAULT_SETTINGS.heroSubcopy;
      state.settings.usdRate = Number(document.getElementById('sUsdRate').value) || 278;

      saveState();
      applySettingsToUI();
      renderProducts();
      showToast('Store settings saved & applied live!');
    });

    // Launch Guide Modal
    ['openGuideModalBtn', 'footerGuideBtn'].forEach((id) => {
      document.getElementById(id).addEventListener('click', () => {
        document.getElementById('guideModalBackdrop').classList.remove('hidden');
        document.body.style.overflow = 'hidden';
      });
    });

    document.getElementById('closeGuideModal').addEventListener('click', () => {
      document.getElementById('guideModalBackdrop').classList.add('hidden');
      document.body.style.overflow = '';
    });

    document.getElementById('guideModalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'guideModalBackdrop') {
        document.getElementById('guideModalBackdrop').classList.add('hidden');
        document.body.style.overflow = '';
      }
    });

    // Escape key closes modals/drawers
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeProductModal();
        closeCartDrawer();
        closeAdminModal();
        document.getElementById('guideModalBackdrop').classList.add('hidden');
        document.body.style.overflow = '';
      }
    });
  }

  // ==================== Init ====================
  async function init() {
    await loadState();
    applySettingsToUI();
    updateHeaderBadges();
    renderProducts();
    bindEvents();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
