/**
 * shop.js — Customer Store JS
 * Handles: shop page, category page, product details page, dashboard popular medicines
 * API: GET /api/inventory (public) for shop/category pages
 *      GET /api/customer/medicines (auth) — also used when logged in
 */
(function () {
    'use strict';

    /* ─── Helpers ──────────────────────────────────────────────────── */
    const esc = v => String(v ?? '').replace(/[&<>'"]/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c]);

    const money = v => `Rs.&nbsp;${Number(v || 0).toFixed(2)}`;

    const GENERIC = '/images/medicines/generic-medicine.png';

    function stockState(m) {
        const qty = Number(m.stockQuantity ?? 0);
        const min = Number(m.minimumStock || 20);
        if (qty <= 0) return ['out', 'Out of Stock', 'availability-out-of-stock'];
        if (qty <= min) return ['low', 'Limited Stock', 'availability-low-stock'];
        return ['in', 'In Stock', 'availability-in-stock'];
    }

    /* ─── Product Card HTML ─────────────────────────────────────────── */
    function renderProductCard(m) {
        const [state, stockLabel, stockClass] = stockState(m);
        const isOut = state === 'out';
        const isRx = Boolean(m.prescriptionRequired);
        const imgSrc = m.imageUrl ? esc(m.imageUrl) : GENERIC;
        const descSnippet = m.description
            ? esc(m.description.length > 76 ? m.description.substring(0, 76) + '…' : m.description)
            : '';
        const rxUploadHref = `/customer/prescriptions/upload?medicineId=${encodeURIComponent(m.id)}&medicineName=${encodeURIComponent(m.name || '')}`;

        return `
        <div class="product-card" data-medicine-id="${m.id}">
            ${isRx
                ? '<div class="prescription-badge rx-badge-required" title="Doctor prescription required">Rx Required</div>'
                : '<div class="prescription-badge rx-badge-otc" title="Over The Counter">OTC</div>'}
            <a href="/customer/medicines/${m.id}" class="product-image-link" tabindex="-1">
                <div class="product-image-container">
                    <img src="${imgSrc}"
                         alt="${esc(m.name)}"
                         loading="lazy"
                         onerror="this.onerror=null;this.src='${GENERIC}'">
                </div>
            </a>
            <div class="product-body">
                <div class="product-meta-row">
                    <div class="product-category">${esc(m.category ? m.category.name : 'Pharmacy Product')}</div>
                    <div class="product-availability ${stockClass}"><span class="stock-dot"></span><span>${stockLabel}</span></div>
                </div>
                <h3 class="product-title"><a href="/customer/medicines/${m.id}" style="color:inherit;text-decoration:none;">${esc(m.name)}</a></h3>
                ${m.genericName ? `<div class="product-generic"><span class="generic-label">Generic:</span> <span class="generic-name">${esc(m.genericName)}</span></div>` : ''}
                ${descSnippet ? `<div class="product-desc">${descSnippet}</div>` : ''}
                <div class="product-price">Rs. ${Number(m.unitPrice || 0).toFixed(2)}</div>
            </div>
            <div class="product-actions">
                ${isOut
                    ? `<button class="btn btn-secondary btn-sm product-btn-cart" disabled style="opacity:0.65;cursor:not-allowed;">Out of Stock</button>`
                    : isRx
                    ? `<a href="${rxUploadHref}" class="btn btn-rx-verify btn-sm product-btn-cart" title="Upload doctor prescription for verification">Upload Rx</a>`
                    : `<button class="btn btn-primary btn-sm product-btn-cart" data-add-cart="${m.id}" data-medicine-name="${esc(m.name)}">Add to Cart</button>`
                }
                <a href="/customer/medicines/${m.id}" class="btn btn-secondary btn-sm product-btn-details">Details</a>
            </div>
        </div>`;
    }

    /* ─── Add to Cart ───────────────────────────────────────────────── */
    function bindAddToCart(container) {
        container.querySelectorAll('[data-add-cart]').forEach(btn => {
            btn.addEventListener('click', async e => {
                e.preventDefault();
                e.stopPropagation();
                const id = btn.dataset.addCart;
                const orig = btn.innerHTML;
                btn.innerHTML = 'Adding…';
                btn.disabled = true;

                try {
                    const res = await fetch('/api/customer/cart/items', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                        body: JSON.stringify({ medicineId: Number(id), quantity: 1 })
                    });

                    if (res.ok) {
                        btn.innerHTML = '✓ Added!';
                        btn.classList.add('btn-success-flash');
                        document.dispatchEvent(new Event('cartUpdated'));
                        setTimeout(() => {
                            btn.innerHTML = 'Add to Cart';
                            btn.disabled = false;
                            btn.classList.remove('btn-success-flash');
                        }, 2200);
                    } else if (res.status === 401 || res.status === 403) {
                        window.location.href = '/login';
                    } else {
                        const data = await res.json().catch(() => ({}));
                        showToast(data.message || 'Could not add to cart.', 'error');
                        btn.innerHTML = orig;
                        btn.disabled = false;
                    }
                } catch {
                    showToast('Network error. Please try again.', 'error');
                    btn.innerHTML = orig;
                    btn.disabled = false;
                }
            });
        });
    }

    /* ─── Toast Notification ────────────────────────────────────────── */
    function showToast(msg, type = 'info') {
        let toast = document.getElementById('shop-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'shop-toast';
            document.body.appendChild(toast);
        }
        toast.className = `shop-toast shop-toast-${type} show`;
        toast.textContent = msg;
        clearTimeout(toast._t);
        toast._t = setTimeout(() => toast.classList.remove('show'), 3000);
    }

    /* ─── Empty / Error State ───────────────────────────────────────── */
    function showError(el, msg) {
        if (!el) return;
        el.innerHTML = `<div class="alert-box alert-error">⚠ ${esc(msg)}</div>`;
        el.hidden = false;
    }

    function showEmpty(grid, msg = 'No medicines or products found matching your search.') {
        grid.innerHTML = `
        <div class="shop-empty-state" style="grid-column:1/-1">
            <div class="shop-empty-icon">💊</div>
            <h3>No products found</h3>
            <p>${esc(msg)}</p>
            <a href="/customer/medicines" class="btn btn-primary" style="margin-top:16px;">Browse All Medicines</a>
        </div>`;
    }

    /* ─── Fetch medicines ───────────────────────────────────────────── */
    async function fetchMedicines(params = {}) {
        const url = new URL('/api/inventory', window.location.origin);
        Object.entries(params).forEach(([k, v]) => { if (v) url.searchParams.set(k, v); });
        const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error('Unable to load medicines. Please try again.');
        return res.json();
    }

    async function fetchCategories() {
        const res = await fetch('/api/inventory/categories', { headers: { Accept: 'application/json' } });
        if (!res.ok) return [];
        return res.json();
    }

    /* ─── Sort Medicines Client-Side ────────────────────────────────── */
    function sortMedicines(list, sortKey) {
        return [...list].sort((a, b) => {
            switch (sortKey) {
                case 'price_asc':    return Number(a.unitPrice) - Number(b.unitPrice);
                case 'price_desc':   return Number(b.unitPrice) - Number(a.unitPrice);
                case 'name_desc':    return b.name.localeCompare(a.name);
                case 'availability': return Number(b.stockQuantity || 0) - Number(a.stockQuantity || 0);
                default:             return a.name.localeCompare(b.name); // name A-Z
            }
        });
    }

    /* ══════════════════════════════════════════════════════════════════
     * SHOP PAGE (shop-grid)
     * ══════════════════════════════════════════════════════════════════ */
    async function initShopPage() {
        const grid    = document.getElementById('shop-grid');
        const errEl   = document.getElementById('shop-error');
        const infoEl  = document.getElementById('shop-results-info');
        if (!grid) return;

        // Read initial category from data attr (set by Thymeleaf) or URL param
        const dataEl  = document.getElementById('shop-data');
        const urlParams = new URLSearchParams(window.location.search);
        let activeCategory = (dataEl?.dataset.category) || urlParams.get('category') || '';

        let allMedicines = [];

        // ─ Build category chip bar ─
        async function buildCategoryChips(cats) {
            const chipBar = document.getElementById('category-chips');
            if (!chipBar) return;
            const allChip = `<button class="shop-filter-chip${!activeCategory ? ' active' : ''}" data-cat="all">All Categories</button>`;
            chipBar.innerHTML = allChip + cats.map(cat =>
                `<button class="shop-filter-chip${cat.id == activeCategory ? ' active' : ''}" data-cat="${cat.id}">${esc(cat.name)}</button>`
            ).join('');

            chipBar.querySelectorAll('.shop-filter-chip').forEach(chip => {
                chip.addEventListener('click', () => {
                    activeCategory = chip.dataset.cat === 'all' ? '' : chip.dataset.cat;
                    chipBar.querySelectorAll('.shop-filter-chip').forEach(c => c.classList.remove('active'));
                    chip.classList.add('active');
                    renderFiltered();
                });
            });
        }

        // ─ Render filtered results ─
        function renderFiltered() {
            const query = (document.getElementById('medicine-search')?.value || '').toLowerCase().trim();
            const sort  = document.getElementById('sort-select')?.value || 'name';

            let list = allMedicines;
            if (activeCategory) list = list.filter(m => m.category && m.category.id == activeCategory);
            if (query) {
                list = list.filter(m => {
                    const name = (m.name || '').toLowerCase();
                    const generic = (m.genericName || '').toLowerCase();
                    const cat = (m.category && m.category.name ? m.category.name : '').toLowerCase();
                    const sku = (m.sku || '').toLowerCase();
                    const desc = (m.description || '').toLowerCase();
                    return name.includes(query) || generic.includes(query) || cat.includes(query) || sku.includes(query) || desc.includes(query);
                });
            }
            list = sortMedicines(list, sort);

            // Update page title
            const title    = document.getElementById('shop-page-title');
            const subtitle = document.getElementById('shop-page-subtitle');
            const breadcrumb = document.getElementById('breadcrumb-label');
            if (activeCategory) {
                const activeCatObj = catsData.find(c => c.id == activeCategory);
                const activeCatName = activeCatObj ? activeCatObj.name : 'Category';
                if (title) title.textContent = activeCatName + ' Products';
                if (subtitle) subtitle.textContent = `Browse pharmacy products in the ${activeCatName} category.`;
                if (breadcrumb) breadcrumb.textContent = activeCatName;
            } else {
                if (title) title.textContent = 'All Medicines';
                if (subtitle) subtitle.textContent = 'Browse medicines and pharmacy products available from our pharmacy.';
                if (breadcrumb) breadcrumb.textContent = 'All Medicines';
            }

            if (infoEl) {
                infoEl.textContent = `${list.length} product${list.length !== 1 ? 's' : ''} available`;
                infoEl.hidden = false;
            }

            if (!list.length) { showEmpty(grid); return; }
            grid.innerHTML = list.map(renderProductCard).join('');
            bindAddToCart(grid);
        }

        let catsData = [];
        try {
            const [meds, cats] = await Promise.all([fetchMedicines(), fetchCategories()]);
            allMedicines = meds;
            catsData = cats;
            await buildCategoryChips(cats);
            renderFiltered();

            // Bind events
            document.getElementById('medicine-search')?.addEventListener('input', renderFiltered);
            document.getElementById('shop-search-btn')?.addEventListener('click', renderFiltered);
            document.getElementById('sort-select')?.addEventListener('change', renderFiltered);
        } catch (err) {
            showError(errEl, err.message);
            grid.innerHTML = '';
        }
    }

    /* ══════════════════════════════════════════════════════════════════
     * CATEGORY PAGE (uses same shop-grid, but pre-filtered)
     * ══════════════════════════════════════════════════════════════════ */
    async function initCategoryPage() {
        // Category page uses same shop-grid ID — initShopPage handles everything
        // but we also need the pre-filtered category from Thymeleaf
        await initShopPage();
    }

    /* ══════════════════════════════════════════════════════════════════
     * PRODUCT DETAILS PAGE
     * ══════════════════════════════════════════════════════════════════ */
    async function initProductDetails() {
        const target  = document.getElementById('product-details');
        const loading = document.getElementById('product-loading');
        const errEl   = document.getElementById('product-error');
        if (!target) return;

        const id = window.location.pathname.split('/').pop();

        try {
            const res = await fetch(`/api/inventory/${id}`, { headers: { Accept: 'application/json' } });
            if (res.status === 404) throw new Error('Medicine not found.');
            if (!res.ok) throw new Error('Unable to load medicine details.');
            const m = await res.json();

            // Update breadcrumb
            const breadcrumb = document.getElementById('breadcrumb-medicine-name');
            if (breadcrumb) breadcrumb.textContent = m.name;

            const [state, stockLabel, stockClass] = stockState(m);
            const isOut = state === 'out';
            const isRx = Boolean(m.prescriptionRequired);
            const imgSrc = m.imageUrl ? esc(m.imageUrl) : GENERIC;
            const rxUploadHref = `/customer/prescriptions/upload?medicineId=${encodeURIComponent(m.id)}&medicineName=${encodeURIComponent(m.name || '')}`;

            // Minimal stock status label (no exact quantity exposed on customer views)
            const stockDetail = stockLabel;

            target.innerHTML = `
                <div class="product-details-image">
                    <img src="${imgSrc}" alt="${esc(m.name)}"
                         onerror="this.onerror=null;this.src='${GENERIC}'"
                         style="max-height:340px; object-fit:contain; max-width:100%;">
                </div>
                <div class="product-details-info">
                    <div class="product-details-category">${esc(m.category ? m.category.name : 'Pharmacy Product')}</div>
                    <h1 class="product-details-title">${esc(m.name)}</h1>

                    ${m.genericName ? `
                    <div class="product-detail-field" style="margin-bottom: 10px;">
                        <span class="product-detail-label" style="font-size: 13px; font-weight: 600; color: var(--text-muted); display: block;">Generic Name:</span>
                        <span class="product-detail-val" style="font-weight: 700; color: var(--text-main); font-size: 16px;">${esc(m.genericName)}</span>
                    </div>` : ''}

                    <div class="product-detail-field" style="margin-bottom: 10px;">
                        <span class="product-detail-label" style="font-size: 13px; font-weight: 600; color: var(--text-muted); display: block;">Category:</span>
                        <span class="product-detail-val" style="font-weight: 600; color: var(--primary); font-size: 14px;">${esc(m.category ? m.category.name : 'Pharmacy Product')}</span>
                    </div>

                    <div class="product-details-price" style="font-size: 26px; font-weight: 800; color: var(--text-main); margin: 12px 0 16px;">
                        Rs. ${Number(m.unitPrice || 0).toFixed(2)}
                    </div>

                    <div class="product-detail-field" style="margin-bottom: 12px; display: flex; align-items: center; gap: 10px;">
                        <span class="product-detail-label" style="font-size: 13px; font-weight: 600; color: var(--text-muted);">Availability:</span>
                        <span class="product-availability ${stockClass}" style="margin-bottom: 0;"><span class="stock-dot"></span><span>${stockDetail}</span></span>
                    </div>

                    <div class="product-detail-field" style="margin-bottom: 18px; display: flex; align-items: center; gap: 10px;">
                        <span class="product-detail-label" style="font-size: 13px; font-weight: 600; color: var(--text-muted);">Prescription:</span>
                        ${isRx 
                            ? '<span class="rx-pill rx-required">Prescription Required</span>' 
                            : '<span class="rx-pill rx-otc">OTC (Over The Counter)</span>'}
                    </div>

                    ${isRx ? `
                        <div class="alert-box alert-warning" style="margin-bottom: 20px; padding: 14px 16px; border-radius: 8px;">
                            <div style="display: flex; gap: 10px; align-items: flex-start;">
                                <span style="font-size: 18px;">⚠️</span>
                                <div>
                                    <strong style="color: #92400e; display: block; margin-bottom: 4px;">Prescription Verification Required</strong>
                                    <span style="font-size: 13px; color: #78350f; line-height: 1.5;">This medication requires a valid doctor\'s prescription verified by our licensed pharmacist before dispensing.</span>
                                    <div style="margin-top: 8px;">
                                        <a href="${rxUploadHref}" class="btn btn-secondary btn-sm" style="background: white; border-color: #fde68a; color: #92400e; font-weight: 600;">Upload Prescription Now →</a>
                                    </div>
                                </div>
                            </div>
                        </div>` : ''}

                    <div class="product-details-description">
                        <h4 style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-muted); margin-bottom: 8px;">Description</h4>
                        <p style="margin: 0; line-height: 1.6; font-size: 14px; color: var(--text-main);">${esc(m.description || 'Quality pharmaceutical product sourced from verified distributors.')}</p>
                    </div>

                    <div class="product-details-actions" style="margin-top: 24px;">
                        ${!isRx ? `
                        <div class="qty-selector" style="height: 48px;">
                            <button type="button" class="qty-btn"
                                onclick="const i=this.nextElementSibling; if(Number(i.value)>1) i.value=Number(i.value)-1">−</button>
                            <input type="number" class="qty-input" value="1" min="1"
                                   max="${m.stockQuantity || 1}" ${isOut ? 'disabled' : ''} id="detail-qty"
                                   style="width: 60px;">
                            <button type="button" class="qty-btn"
                                onclick="const i=this.previousElementSibling; if(Number(i.value)<Number(i.max)) i.value=Number(i.value)+1">+</button>
                        </div>` : ''}
                        ${isOut
                            ? `<button class="btn btn-secondary" disabled style="flex: 1; height: 48px; font-size: 16px; opacity: 0.6; cursor: not-allowed;">Out of Stock</button>`
                            : isRx
                            ? `<a href="${rxUploadHref}" class="btn btn-rx-verify" style="flex: 1; height: 48px; font-size: 15px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; text-decoration: none;">Upload Prescription for Verification</a>`
                            : `<button class="btn btn-primary" id="detail-add-cart" style="flex: 1; height: 48px; font-size: 16px; font-weight: 600;">
                                Add to Cart
                               </button>`
                        }
                    </div>
                </div>`;

            if (loading) loading.style.display = 'none';
            target.style.display = '';

            // Bind add-to-cart for detail page
            const addBtn = document.getElementById('detail-add-cart');
            if (addBtn) {
                addBtn.addEventListener('click', async () => {
                    const qty = parseInt(document.getElementById('detail-qty')?.value || '1') || 1;
                    const orig = addBtn.innerHTML;
                    addBtn.innerHTML = 'Adding…';
                    addBtn.disabled = true;

                    try {
                        const r = await fetch('/api/customer/cart/items', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                            body: JSON.stringify({ medicineId: Number(m.id), quantity: qty })
                        });

                        if (r.ok) {
                            addBtn.innerHTML = '✓ Added to Cart!';
                            addBtn.classList.add('btn-success-flash');
                            document.dispatchEvent(new Event('cartUpdated'));
                            showToast(`${m.name} added to cart ✓`, 'success');
                            setTimeout(() => {
                                addBtn.innerHTML = 'Add to Cart';
                                addBtn.disabled = false;
                                addBtn.classList.remove('btn-success-flash');
                            }, 2500);
                        } else if (r.status === 401 || r.status === 403) {
                            window.location.href = '/login';
                        } else {
                            const data = await r.json().catch(() => ({}));
                            showToast(data.message || 'Failed to add to cart.', 'error');
                            addBtn.innerHTML = orig;
                            addBtn.disabled = false;
                        }
                    } catch {
                        showToast('Network error. Please try again.', 'error');
                        addBtn.innerHTML = orig;
                        addBtn.disabled = false;
                    }
                });
            }

        } catch (err) {
            if (loading) loading.style.display = 'none';
            showError(errEl, err.message);
        }
    }

    /* ══════════════════════════════════════════════════════════════════
     * DASHBOARD — Popular Medicines section
     * ══════════════════════════════════════════════════════════════════ */
    async function initPopularMedicines() {
        const grid = document.getElementById('popular-medicines-grid');
        if (!grid) return;

        try {
            const meds = await fetchMedicines();
            // Show first 8 active, sorted by name
            const popular = meds
                .filter(m => m.active !== false)
                .sort((a, b) => a.name.localeCompare(b.name))
                .slice(0, 8);

            if (!popular.length) {
                showEmpty(grid, 'No medicines in catalog yet.');
                return;
            }

            grid.innerHTML = popular.map(renderProductCard).join('');
            bindAddToCart(grid);
        } catch (err) {
            grid.innerHTML = `<div class="alert-box alert-error" style="grid-column:1/-1">⚠ ${esc(err.message)}</div>`;
        }
    }

    /* ─── Bootstrap ─────────────────────────────────────────────────── */
    if (document.getElementById('product-details') || document.getElementById('product-loading')) {
        initProductDetails();
    } else if (document.getElementById('shop-grid')) {
        // Both shop.html and category.html share shop-grid
        initShopPage();
    }

    if (document.getElementById('popular-medicines-grid')) {
        initPopularMedicines();
    }

})();
