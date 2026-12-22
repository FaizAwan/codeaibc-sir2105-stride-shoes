/* StrideDrift — Seller Admin: upload/edit shoes, inventory, bulk markup,
   Amazon/Shopify/Daraz CSV export, CSV import, orders, settings, guide modal. */

window.SD_ADMIN = (() => {
  'use strict';
  const S = window.SD;
  const $ = (id) => document.getElementById(id);
  let pendingImages = [];
  let onCatalogChange = () => {};

  // ---------- modal helpers ----------
  function openAdmin() {
    $('adminModalBackdrop').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    renderInventory();
    renderOrders();
  }
  function closeAdmin() {
    $('adminModalBackdrop').classList.add('hidden');
    document.body.style.overflow = '';
  }
  function openGuide() {
    $('guideModalBackdrop').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
  function closeGuide() {
    $('guideModalBackdrop').classList.add('hidden');
    document.body.style.overflow = '';
  }
  function closeModals() { closeAdmin(); closeGuide(); }

  // ---------- tabs ----------
  function switchTab(tab) {
    document.querySelectorAll('.admin-tab').forEach((b) =>
      b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.admin-pane').forEach((p) =>
      p.classList.toggle('active', p.id === `pane-${tab}`));
    if (tab === 'inventory') renderInventory();
    if (tab === 'orders') renderOrders();
  }

  // ---------- upload form ----------
  function resetForm() {
    $('productForm').reset();
    $('editProductId').value = '';
    $('fStock').value = 25;
    $('fColors').value = 'Black, White';
    pendingImages = [];
    renderPreview();
    $('cancelEditBtn').classList.add('hidden');
    $('saveProductBtn').textContent = 'Publish Shoe to Store';
  }

  function renderPreview() {
    $('fImagePreview').innerHTML = pendingImages.map((src) =>
      `<img src="${S.escapeHtml(src)}" alt="Upload preview" />`).join('');
  }

  function fillForm(product) {
    $('editProductId').value = product.id;
    $('fName').value = product.name;
    $('fSku').value = product.sku;
    $('fCategory').value = product.category;
    $('fGender').value = product.gender || 'Men';
    $('fTag').value = product.tag || '';
    $('fPricePkr').value = product.pricePkr;
    $('fComparePkr').value = product.comparePkr || '';
    $('fStock').value = product.stock || 0;
    $('fColors').value = (product.colors || []).join(', ');
    $('fDescription').value = product.description || '';
    document.querySelectorAll('#fSizesGroup input').forEach((c) =>
      c.checked = (product.sizes || []).includes(c.value));
    pendingImages = [...(product.images || [])];
    renderPreview();
    $('cancelEditBtn').classList.remove('hidden');
    $('saveProductBtn').textContent = 'Save Changes';
    switchTab('upload');
  }

  function handleFiles(files) {
    Array.from(files).slice(0, 5).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        pendingImages.push(reader.result);
        renderPreview();
      };
      reader.readAsDataURL(file);
    });
  }

  function submitProduct(e) {
    e.preventDefault();
    const name = $('fName').value.trim();
    const sku = $('fSku').value.trim();
    const price = Number($('fPricePkr').value);
    if (!name || !sku || !price) { S.toast('Title, SKU and price are required.'); return; }

    const sizes = Array.from(document.querySelectorAll('#fSizesGroup input:checked'))
      .map((c) => c.value);
    if (!sizes.length) { S.toast('Pick at least one size.'); return; }

    let images = pendingImages.slice();
    const url = $('fImageUrl').value.trim();
    if (url && !images.includes(url)) images.unshift(url);
    if (!images.length) images = [S.FALLBACK_IMG];

    const editId = $('editProductId').value;
    const product = {
      id: editId || 'up-' + Date.now(),
      sku,
      name,
      category: $('fCategory').value,
      gender: $('fGender').value,
      tag: $('fTag').value,
      pricePkr: price,
      comparePkr: Number($('fComparePkr').value) || 0,
      stock: Number($('fStock').value) || 0,
      colors: $('fColors').value.split(',').map((c) => c.trim()).filter(Boolean),
      sizes,
      images,
      description: $('fDescription').value.trim(),
      createdAt: editId ? undefined : Date.now()
    };
    if (!editId) product.createdAt = Date.now();

    S.upsertProduct(product);
    resetForm();
    onCatalogChange();
    renderInventory();
    S.toast(editId ? 'Shoe updated.' : 'Shoe published to your store!');
  }

  // ---------- inventory ----------
  function renderInventory() {
    const list = $('adminInventoryList');
    $('adminInvCount').textContent = S.state.products.length;
    if (!S.state.products.length) {
      list.innerHTML = '<p class="cart-empty">No shoes in inventory yet — upload your first pair.</p>';
      return;
    }
    list.innerHTML = S.state.products.map((p) => `
      <div class="inv-row">
        <img src="${S.escapeHtml((p.images && p.images[0]) || S.FALLBACK_IMG)}" alt="" />
        <div class="inv-info">
          <strong>${S.escapeHtml(p.name)}</strong>
          <span>${S.escapeHtml(p.sku)} &bull; ${S.escapeHtml(p.category)} &bull; stock ${p.stock}</span>
        </div>
        <span class="inv-price">${S.formatPrice(p.pricePkr)}</span>
        <div class="inv-actions">
          <button class="btn btn-outline-dark btn-sm" data-edit-id="${S.escapeHtml(p.id)}">Edit</button>
          <button class="btn btn-outline-dark btn-sm inv-delete" data-del-id="${S.escapeHtml(p.id)}">Delete</button>
        </div>
      </div>`).join('');
  }

  // ---------- CSV exports ----------
  function exportAmazon() {
    const rate = Number(S.state.settings.usdRate) || 278;
    const brand = S.state.settings.brandName;
    const rows = [['item_sku', 'item_name', 'brand_name', 'external_product_id_type', 'item_type', 'standard_price', 'currency', 'quantity', 'main_image_url', 'color_name', 'size_name', 'department_name', 'bullet_point1', 'bullet_point2', 'product_description']];
    S.state.products.forEach((p) => {
      (p.sizes || []).forEach((sz) => {
        rows.push([
          `${p.sku}-EU${sz}`, `${brand} ${p.name} (EU ${sz})`, brand, 'GTIN-EXEMPT',
          p.category.toLowerCase().replace(/\s+/g, '-'), (p.pricePkr / rate).toFixed(2), 'USD',
          Math.max(1, Math.round((p.stock || 1) / (p.sizes || [1]).length)),
          (p.images && p.images[0]) || '', (p.colors || ['Standard']).join('/ '), `EU ${sz}`,
          (p.gender || 'men').toLowerCase(), 'Premium materials with cushioned insole for all-day comfort',
          'Durable traction outsole ideal for daily and casual wear', p.description || ''
        ]);
      });
    });
    S.downloadCsv('stridedrift-amazon.csv', rows);
    S.toast('Amazon CSV downloaded.');
  }

  function exportShopify() {
    const brand = S.state.settings.brandName;
    const rows = [['Handle', 'Title', 'Body (HTML)', 'Vendor', 'Type', 'Tags', 'Published', 'Option1 Name', 'Option1 Value', 'Variant Inventory Qty', 'Variant Price', 'Variant SKU', 'Image Src', 'Image Position']];
    S.state.products.forEach((p) => {
      const handle = p.sku.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      (p.sizes || []).forEach((sz, i) => {
        rows.push([
          handle, i === 0 ? p.name : '', i === 0 ? `<p>${p.description || ''}</p>` : '',
          brand, p.category, [p.category, p.tag].filter(Boolean).join(', '), 'TRUE',
          'Size', `EU ${sz}`, Math.max(0, Math.round((p.stock || 0) / (p.sizes || [1]).length)),
          (p.pricePkr / (Number(S.state.settings.usdRate) || 278)).toFixed(2),
          `${p.sku}-EU${sz}`, i === 0 ? ((p.images && p.images[0]) || '') : '', i === 0 ? 1 : ''
        ]);
      });
    });
    S.downloadCsv('stridedrift-shopify.csv', rows);
    S.toast('Shopify CSV downloaded.');
  }

  function exportDaraz() {
    const rows = [['SellerSku', 'Name', 'variation', 'price', 'special_price', 'seller_color', 'seller_size', 'quantity', 'package_weight', 'MainImage']];
    S.state.products.forEach((p) => {
      (p.sizes || []).forEach((sz) => {
        rows.push([
          `${p.sku}-EU${sz}`, p.name, 'size', p.pricePkr, p.pricePkr,
          (p.colors || ['Standard']).join('/ '), `EU ${sz}`,
          Math.max(1, Math.round((p.stock || 1) / (p.sizes || [1]).length)),
          '1.2', (p.images && p.images[0]) || ''
        ]);
      });
    });
    S.downloadCsv('stridedrift-daraz.csv', rows);
    S.toast('Daraz CSV downloaded.');
  }

  // ---------- CSV import ----------
  function importCsv(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rows = S.parseCsv(reader.result);
        if (rows.length < 2) { S.toast('CSV appears empty.'); return; }
        const header = rows[0].map((h) => h.trim().toLowerCase());
        const idx = (name) => header.indexOf(name);
        let count = 0;
        rows.slice(1).forEach((r) => {
          const title = r[idx('title')];
          if (!title) return;
          S.upsertProduct({
            id: 'csv-' + (r[idx('sku')] || title).toString().toLowerCase().replace(/\s+/g, '-'),
            sku: r[idx('sku')] || title,
            name: title,
            category: r[idx('category')] || 'Joggers',
            gender: r[idx('gender')] || 'Men',
            tag: r[idx('tag')] || '',
            pricePkr: Number(r[idx('price_pkr')]) || 0,
            comparePkr: Number(r[idx('compare_pkr')]) || 0,
            stock: Number(r[idx('stock')]) || 10,
            colors: (r[idx('colors')] || '').split(';').filter(Boolean),
            sizes: (r[idx('sizes')] || '').split(';').filter(Boolean),
            images: [r[idx('image_url')] || S.FALLBACK_IMG],
            description: r[idx('description')] || '',
            createdAt: Date.now()
          });
          count++;
        });
        onCatalogChange();
        renderInventory();
        $('csvImportStatus').textContent = `Imported ${count} shoes successfully.`;
        S.toast(`Imported ${count} shoes.`);
      } catch (err) {
        console.warn(err);
        S.toast('Could not read that CSV — check the column names.');
      }
    };
    reader.readAsText(file);
  }

  // ---------- orders ----------
  function renderOrders() {
    const list = $('adminOrdersList');
    $('adminOrdersCount').textContent = S.state.orders.length;
    if (!S.state.orders.length) {
      list.innerHTML = '<p class="cart-empty">No orders yet — place a COD order from the storefront to see it here.</p>';
      return;
    }
    list.innerHTML = S.state.orders.slice().reverse().map((o) => `
      <div class="order-row">
        <div class="order-head">
          <strong>${S.escapeHtml(o.id)}</strong>
          <span>${new Date(o.date).toLocaleString()}</span>
          <span class="order-status">${S.escapeHtml(o.status)}</span>
        </div>
        <p class="order-customer">${S.escapeHtml(o.customer.name)} &bull; ${S.escapeHtml(o.customer.phone)} &bull; ${S.escapeHtml(o.customer.city)}</p>
        <p class="order-address">${S.escapeHtml(o.customer.address)}</p>
        <ul class="order-items">
          ${o.items.map((i) => `<li>${S.escapeHtml(i.name)} (EU ${S.escapeHtml(i.size)}) x${i.qty} — ${S.formatPrice(i.pricePkr * i.qty)}</li>`).join('')}
        </ul>
        <p class="order-total">Total: ${S.formatPrice(o.totals.total)} (COD)</p>
      </div>`).join('');
  }

  // ---------- settings ----------
  function submitSettings(e) {
    e.preventDefault();
    const s = S.state.settings;
    s.brandName = $('sBrandName').value.trim() || s.brandName;
    s.whatsapp = ($('sWhatsapp').value || '').replace(/[^0-9]/g, '') || s.whatsapp;
    s.heroHeadline = $('sHeroHeadline').value.trim() || s.heroHeadline;
    s.heroSubcopy = $('sHeroSubcopy').value.trim() || s.heroSubcopy;
    s.usdRate = Number($('sUsdRate').value) || s.usdRate;
    S.persistSettings();
    onCatalogChange();
    S.toast('Store settings saved.');
  }

  function loadSettingsForm() {
    const s = S.state.settings;
    $('sBrandName').value = s.brandName;
    $('sWhatsapp').value = s.whatsapp;
    $('sHeroHeadline').value = s.heroHeadline;
    $('sHeroSubcopy').value = s.heroSubcopy;
    $('sUsdRate').value = s.usdRate;
  }

  // ---------- events ----------
  function bindEvents() {
    $('topAdminBtn').addEventListener('click', openAdmin);
    $('openAdminHeaderBtn').addEventListener('click', openAdmin);
    $('heroUploadBtn').addEventListener('click', openAdmin);
    $('bannerAdminBtn').addEventListener('click', openAdmin);
    $('footerUploadBtn').addEventListener('click', openAdmin);
    $('bannerExportBtn').addEventListener('click', exportAmazon);
    $('footerCsvBtn').addEventListener('click', () => { openAdmin(); switchTab('marketplace'); });
    $('footerGuideBtn').addEventListener('click', openGuide);
    $('openGuideModalBtn').addEventListener('click', openGuide);
    $('closeAdminModal').addEventListener('click', closeAdmin);
    $('adminModalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'adminModalBackdrop') closeAdmin();
    });
    $('closeGuideModal').addEventListener('click', closeGuide);
    $('guideModalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'guideModalBackdrop') closeGuide();
    });

    document.querySelectorAll('.admin-tab').forEach((b) =>
      b.addEventListener('click', () => switchTab(b.dataset.tab)));

    $('productForm').addEventListener('submit', submitProduct);
    $('cancelEditBtn').addEventListener('click', resetForm);
    $('fImageFiles').addEventListener('change', (e) => handleFiles(e.target.files));

    $('adminInventoryList').addEventListener('click', (e) => {
      const edit = e.target.closest('[data-edit-id]');
      if (edit) {
        const p = S.state.products.find((x) => x.id === edit.dataset.editId);
        if (p) fillForm(p);
        return;
      }
      const del = e.target.closest('[data-del-id]');
      if (del && window.confirm('Delete this shoe from your store?')) {
        S.deleteProduct(del.dataset.delId);
        onCatalogChange();
        renderInventory();
        S.toast('Shoe removed from store.');
      }
    });

    $('applyBulkMarkupBtn').addEventListener('click', () => {
      const amount = Number($('bulkMarkupInput').value);
      if (!amount || amount <= 0) { S.toast('Enter a markup amount first.'); return; }
      S.applyBulkMarkup(Math.round(amount));
      onCatalogChange();
      renderInventory();
      S.toast(`Added Rs. ${amount.toLocaleString('en-PK')} to every price.`);
    });
    $('resetDemoBtn').addEventListener('click', () => {
      if (!window.confirm('Reset all prices and remove uploaded shoes?')) return;
      S.resetCatalog();
      onCatalogChange();
      renderInventory();
      S.toast('Catalog reset to original prices.');
    });

    $('exportAmazonBtn').addEventListener('click', exportAmazon);
    $('exportShopifyBtn').addEventListener('click', exportShopify);
    $('exportDarazBtn').addEventListener('click', exportDaraz);
    $('csvImportInput').addEventListener('change', (e) => {
      if (e.target.files[0]) importCsv(e.target.files[0]);
      e.target.value = '';
    });

    $('settingsForm').addEventListener('submit', submitSettings);
  }

  function init(refresh) {
    onCatalogChange = refresh || (() => {});
    bindEvents();
    loadSettingsForm();
  }

  return { init, openAdmin, closeModals, renderOrders };
})();