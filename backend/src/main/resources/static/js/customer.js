(function () {
    const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
    const formatDate = value => value ? new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'Date unavailable';
    const money = value => `LKR ${Number(value || 0).toFixed(2)}`;
    const statusClass = value => String(value || '').toLowerCase();
    const showError = (id, message) => { const element = document.getElementById(id); if (element) { element.textContent = message; element.hidden = false; } };
    const showMessage = (message, success) => { const element = document.getElementById('customer-upload-message'); if (!element) return; element.textContent = message; element.className = `alert-box ${success ? 'alert-success' : 'alert-error'}`; element.hidden = false; };

    function orderMarkup(order) {
        const items = order.items && order.items.length > 0
            ? order.items.map(item => `${escapeHtml(item.medicine)} &times; <strong>${item.quantity}</strong>`).join(', ')
            : 'No items';
        const typeBadge = order.orderType === 'PRESCRIPTION'
            ? '<span class="badge badge-info" style="font-size:11px;">PRESCRIPTION</span>'
            : '<span class="badge badge-secondary" style="font-size:11px;">NORMAL</span>';
        const rxBadge = order.prescriptionId
            ? `<span class="badge badge-warning" style="font-size:11px;font-family:monospace;">RX-${String(order.prescriptionId).padStart(4, '0')}</span>`
            : '';
        const payStatusClass = order.paymentStatus === 'PAID' ? 'badge-success' : 'badge-warning';
        const payMethodText = order.paymentMethod ? ` · Method: ${escapeHtml(order.paymentMethod)}` : '';
        const hasItems = order.items && order.items.length > 0;
        const canPay = hasItems && ['PENDING', 'CONFIRMED', 'READY'].includes(order.status) && order.paymentStatus !== 'PAID' && order.paymentMethod !== 'CASH';
        const receiptBtn = (order.hasReceipt || order.paymentStatus === 'PAID')
            ? `<a class="btn btn-secondary btn-sm" href="/customer/receipt/${order.id}">Receipt</a>`
            : '';
        const payNowBtn = canPay
            ? `<a class="btn btn-primary btn-sm" href="/customer/payment?orderId=${order.id}">Pay Now</a>`
            : '';
        const cancelBtn = order.cancellable
            ? `<button class="btn btn-secondary btn-sm" data-cancel-order="${order.id}">Cancel</button>`
            : '';

        return `
            <article class="customer-order-card" style="display:flex; justify-content:space-between; align-items:flex-start; gap:16px; padding:20px; margin-bottom:16px; border:1px solid var(--border); border-radius:8px; background:var(--bg-card);">
                <div style="flex:1;">
                    <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
                        <a class="record-id" href="/customer/orders/${order.id}" style="font-weight:700; color:var(--primary); text-decoration:none;">ORD-${String(order.id).padStart(4, '0')}</a>
                        ${typeBadge}
                        ${rxBadge}
                        <span class="badge ${payStatusClass}" style="font-size:11px;">${escapeHtml(order.paymentStatus || 'UNPAID')}</span>
                    </div>
                    <div style="font-size:14px; color:var(--text-main); margin-bottom:6px;">${items}</div>
                    <small style="color:var(--text-muted); font-size:13px;">${formatDate(order.createdAt)} · <strong>${money(order.total)}</strong>${payMethodText}</small>
                </div>
                <div class="customer-order-actions" style="display:flex; flex-direction:column; align-items:flex-end; gap:8px;">
                    <span class="customer-status status-${statusClass(order.status)}">${escapeHtml(order.status)}</span>
                    <div style="display:flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
                        <a class="btn btn-secondary btn-sm" href="/customer/orders/${order.id}">View Details</a>
                        ${receiptBtn}
                        ${payNowBtn}
                        ${cancelBtn}
                    </div>
                </div>
            </article>
        `;
    }

    function renderOrders(orders, targetId) {
        const target = document.getElementById(targetId);
        if (!target) return;
        if (!orders.length) { target.innerHTML = '<div class="empty-state">No orders found yet.</div>'; return; }
        target.innerHTML = orders.map(orderMarkup).join('');
        target.querySelectorAll('[data-cancel-order]').forEach(button => button.addEventListener('click', () => cancelOrder(button.dataset.cancelOrder)));
    }

    async function getOrders() {
        const response = await fetch('/api/customer/orders', { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error('Unable to load your orders.');
        return response.json();
    }

    async function loadOrdersPage() {
        try { renderOrders(await getOrders(), 'customer-orders-list'); } catch (error) { showError('customer-orders-error', error.message); }
    }

    async function loadDashboard() {
        try {
            const [ordersResponse, prescriptionsResponse] = await Promise.all([fetch('/api/customer/orders'), fetch('/api/customer/prescriptions')]);
            if (!ordersResponse.ok || !prescriptionsResponse.ok) throw new Error('Unable to load your account activity.');
            const orders = await ordersResponse.json();
            const prescriptions = await prescriptionsResponse.json();
            const pending = orders.filter(order => ['PENDING', 'CONFIRMED', 'READY'].includes(order.status)).length;
            const completed = orders.filter(order => order.status === 'DISPENSED').length;
            document.getElementById('customer-order-count').textContent = orders.length;
            document.getElementById('customer-pending-count').textContent = pending;
            document.getElementById('customer-completed-count').textContent = completed;
            document.getElementById('customer-prescription-count').textContent = prescriptions.length;
            renderOrders(orders.slice(0, 4), 'customer-recent-orders');
        } catch (error) { showError('customer-dashboard-error', error.message); }
    }

    async function loadPrescriptions() {
        const target = document.getElementById('customer-prescriptions-list');
        try {
            const response = await fetch('/api/customer/prescriptions', { headers: { Accept: 'application/json' } });
            if (!response.ok) throw new Error('Unable to load your prescriptions.');
            const prescriptions = await response.json();
            if (!prescriptions.length) { target.innerHTML = '<div class="empty-state">No prescriptions found yet.</div>'; return; }
            target.innerHTML = prescriptions.map(item => {
                const medsHtml = item.medicines && item.medicines.length > 0 ? `
                    <div style="margin-top: 8px; padding: 6px 10px; background: #f8fafc; border-radius: 4px; border: 1px solid var(--border); font-size: 12px;">
                        <strong style="color: var(--text-main);">Prescription Medicines:</strong>
                        <ul style="margin: 4px 0 0 16px; padding: 0; color: var(--text-main);">
                            ${item.medicines.map(m => `<li>${escapeHtml(m.medicineName)} &times; <strong>${m.quantity}</strong></li>`).join('')}
                        </ul>
                    </div>
                ` : '';

                const orderButtonHtml = item.relatedOrderId && item.status === 'VERIFIED' ? `
                    <a class="btn btn-primary btn-sm" href="/customer/payment?orderId=${item.relatedOrderId}">Pay Order</a>
                    <a class="btn btn-secondary btn-sm" href="/customer/orders/${item.relatedOrderId}">Order #ORD-${String(item.relatedOrderId).padStart(4, '0')}</a>
                ` : '';

                return `
                    <article class="customer-prescription-card" style="display: flex; align-items: flex-start; gap: 16px; padding: 16px; border: 1px solid var(--border); border-radius: 8px; margin-bottom: 12px;">
                        <div class="prescription-preview" style="width: 70px; height: 70px; overflow: hidden; border-radius: 6px; border: 1px solid var(--border); flex-shrink: 0;">
                            <img src="/api/prescriptions/${item.id}/file" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='/images/generic-medicine.png'" alt="Prescription">
                        </div>
                        <div style="flex: 1;">
                            <span class="record-id" style="font-weight: 700; color: var(--primary);">RX-${String(item.id).padStart(4, '0')}</span>
                            <h3 style="margin: 2px 0 4px 0; font-size: 16px;">${escapeHtml(item.doctorName || 'Prescribing doctor not specified')}</h3>
                            <small style="color: var(--text-muted);">Uploaded ${formatDate(item.createdAt)}${item.fileName ? ` · ${escapeHtml(item.fileName)}` : ''}</small>
                            ${item.reviewRemarks ? `<p style="margin: 4px 0 0 0; font-size: 12px; color: var(--text-muted);">Remarks: ${escapeHtml(item.reviewRemarks)}</p>` : ''}
                            ${item.rejectionReason ? `<p class="rejection-note" style="color: var(--danger); margin-top: 4px; font-size: 12px;">Reason: ${escapeHtml(item.rejectionReason)}</p>` : ''}
                            ${medsHtml}
                        </div>
                        <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
                            <span class="customer-status status-${statusClass(item.status)}">${escapeHtml(item.status)}</span>
                            <div style="display: flex; gap: 6px; margin-top: 4px;">
                                <a class="btn btn-secondary btn-sm" href="/api/prescriptions/${item.id}/file" target="_blank">View File</a>
                                ${orderButtonHtml}
                            </div>
                        </div>
                    </article>
                `;
            }).join('');
        } catch (error) { showError('customer-prescriptions-error', error.message); }
    }

    async function cancelOrder(id) {
        if (!window.confirm('Cancel this order? This action cannot be undone.')) return;
        try {
            const response = await fetch(`/api/customer/orders/${id}/cancel`, { method: 'PUT', headers: { Accept: 'application/json' } });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.message || 'This order could not be cancelled.');
            await loadOrdersPage();
        } catch (error) { showError('customer-orders-error', error.message); }
    }

    async function loadOrderDetail() {
        const target = document.getElementById('order-detail');
        if (!target) return;
        const id = window.location.pathname.split('/').pop();
        try {
            const response = await fetch(`/api/customer/orders/${id}`, { headers: { Accept: 'application/json' } });
            const order = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(order.message || 'Unable to load order details.');
            const stages = ['PENDING', 'CONFIRMED', 'READY', 'DISPENSED'];
            const currentIndex = stages.indexOf(order.status);
            const hasItems = order.items && order.items.length > 0;
            const canPay = hasItems && ['PENDING', 'CONFIRMED', 'READY'].includes(order.status) && order.paymentStatus !== 'PAID' && order.paymentMethod !== 'CASH';
            const payActionHtml = canPay ? `<a class="btn btn-primary" href="/customer/payment?orderId=${order.id}">Pay Now</a>` : '';
            const receiptActionHtml = (order.hasReceipt || order.paymentStatus === 'PAID') ? `<a class="btn btn-secondary" href="/customer/receipt/${order.id}">View Receipt</a>` : '';
            const cancelActionHtml = order.cancellable ? `<button class="btn btn-secondary" data-detail-cancel="${order.id}">Cancel order</button>` : '';
            target.innerHTML = `<section class="customer-panel"><div class="customer-order-heading"><div><span class="record-id">ORD-${String(order.id).padStart(4, '0')}</span><h1>Order details</h1><small>${formatDate(order.createdAt)}</small></div><span class="customer-status status-${statusClass(order.status)}">${escapeHtml(order.status)}</span></div><div class="order-timeline">${stages.map((stage, index) => `<div class="timeline-step ${index <= currentIndex ? 'complete' : ''}"><span>${index + 1}</span><small>${stage}</small></div>`).join('')}</div><div class="customer-detail-items">${order.items.map(item => `<div><span>${escapeHtml(item.medicine)} ×${item.quantity}</span><strong>${money(item.unitPrice * item.quantity)}</strong></div>`).join('')}</div><div class="customer-total"><span>Order total</span><strong>${money(order.total)}</strong></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">${payActionHtml}${receiptActionHtml}${cancelActionHtml}</div></section>`;
            target.querySelector('[data-detail-cancel]')?.addEventListener('click', () => cancelOrder(id));
        } catch (error) { showError('order-detail-error', error.message); }
    }

    function bindUploadForm() {
        const form = document.getElementById('customer-prescription-form');
        if (!form) return;
        const params = new URLSearchParams(window.location.search);
        const requestedMedicine = params.get('medicineName');
        const notesInput = document.getElementById('notes');
        if (requestedMedicine && notesInput && !notesInput.value) {
            notesInput.value = `Requested Prescription Medicine: ${requestedMedicine}`;
        }
        form.addEventListener('submit', async event => {
            event.preventDefault();
            const button = form.querySelector('button[type="submit"]');
            button.disabled = true; button.textContent = 'Uploading...';
            try {
                const response = await fetch('/api/customer/prescriptions', { method: 'POST', body: new FormData(form) });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(data.message || 'Prescription upload failed.');
                form.reset(); showMessage('Prescription uploaded successfully. It is pending pharmacist review.', true);
            } catch (error) { showMessage(error.message, false); }
            finally { button.disabled = false; button.textContent = 'Submit for Review →'; }
        });
    }

    async function loadCart() {
        const target = document.getElementById('cart-items');
        if (!target) return;
        try {
            const response = await fetch('/api/customer/cart', { headers: { Accept: 'application/json' } });
            const cart = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(cart.message || 'Unable to load your cart.');
            
            const summaryTarget = document.getElementById('cart-summary');
            const proceedBtn = document.getElementById('btn-proceed-checkout');
            
            if (!cart.items || !cart.items.length) { 
                target.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 48px; color: var(--text-muted);">Your cart is empty. <br><a href="/customer/medicines" class="btn btn-primary" style="margin-top: 16px;">Browse Medicines</a></td></tr>'; 
                if(summaryTarget) summaryTarget.innerHTML = '<div style="display: flex; justify-content: space-between;"><span>Subtotal</span><strong>LKR 0.00</strong></div><div style="display: flex; justify-content: space-between; font-size: 18px;"><span>Total</span><strong>LKR 0.00</strong></div>';
                if(proceedBtn) { proceedBtn.style.pointerEvents = 'none'; proceedBtn.style.opacity = '0.5'; }
                return; 
            }
            
            if(proceedBtn) { proceedBtn.style.pointerEvents = 'auto'; proceedBtn.style.opacity = '1'; }
            
            target.innerHTML = cart.items.map(item => {
                const imgSrc = item.imageUrl ? escapeHtml(item.imageUrl) : '/images/generic-medicine.png';
                return `
                <tr>
                    <td>
                        <div style="display: flex; align-items: center; gap: 16px;">
                            <img src="${imgSrc}" style="width: 50px; height: 50px; object-fit: contain; background: #f8fafc; border-radius: var(--radius-sm); border: 1px solid var(--border);" onerror="this.src='/images/generic-medicine.png'">
                            <div>
                                <strong style="display: block; font-size: 15px;">${escapeHtml(item.medicine)}</strong>
                                <span style="font-size: 12px; color: var(--text-muted);">${money(item.unitPrice)} each</span>
                            </div>
                        </div>
                    </td>
                    <td style="text-align: center;">
                        <div class="qty-selector" style="display: inline-flex; width: 100px;">
                            <button type="button" class="qty-btn" style="flex: 1;" onclick="const input = this.nextElementSibling; if(input.value > 1) { input.value--; input.dispatchEvent(new Event('change')); }">-</button>
                            <input type="number" class="qty-input" value="${item.quantity}" min="1" data-cart-quantity="${item.id}" style="width: 40px;">
                            <button type="button" class="qty-btn" style="flex: 1;" onclick="const input = this.previousElementSibling; input.value++; input.dispatchEvent(new Event('change'));">+</button>
                        </div>
                    </td>
                    <td style="text-align: right; font-weight: 600;">${money(item.unitPrice)}</td>
                    <td style="text-align: right; font-weight: 700; color: var(--primary);">${money(item.subtotal)}</td>
                    <td style="text-align: right;">
                        <button type="button" class="btn btn-secondary btn-sm" data-remove-cart="${item.id}" title="Remove item" style="padding: 8px 10px; background: #fee2e2; border: 1px solid #fecaca; color: #dc2626; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; transition: all 0.2s;">
                            <svg style="pointer-events: none;" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                    </td>
                </tr>`;
            }).join('');
            
            if (summaryTarget) {
                summaryTarget.innerHTML = `
                    <div style="display: flex; justify-content: space-between; color: var(--text-muted); font-size: 14px;">
                        <span>Subtotal</span>
                        <strong>${money(cart.total)}</strong>
                    </div>
                    <div style="display: flex; justify-content: space-between; color: var(--text-main); font-size: 18px; font-weight: 800; border-top: 1px dashed var(--border); padding-top: 16px; margin-top: 8px;">
                        <span>Total</span>
                        <span>${money(cart.total)}</span>
                    </div>
                `;
            }
            
            target.querySelectorAll('[data-remove-cart]').forEach(button => button.addEventListener('click', async (e) => { 
                e.preventDefault();
                const itemId = button.dataset.removeCart;
                if (!itemId) return;
                button.disabled = true;
                button.style.opacity = '0.5';
                button.style.cursor = 'wait';
                try {
                    const res = await fetch(`/api/customer/cart/items/${itemId}`, { 
                        method: 'DELETE',
                        headers: { Accept: 'application/json' }
                    }); 
                    if (!res.ok) {
                        const errData = await res.json().catch(() => ({}));
                        showError('cart-error', errData.message || 'Unable to remove item from cart.');
                        button.disabled = false;
                        button.style.opacity = '1';
                        button.style.cursor = 'pointer';
                    } else {
                        document.dispatchEvent(new Event('cartUpdated'));
                        await loadCart(); 
                    }
                } catch (err) {
                    showError('cart-error', 'Network error while removing item.');
                    button.disabled = false;
                    button.style.opacity = '1';
                    button.style.cursor = 'pointer';
                }
            }));
            
            target.querySelectorAll('[data-cart-quantity]').forEach(input => input.addEventListener('change', async () => { 
                const qty = Number(input.value);
                input.disabled = true;
                try {
                    const res = await fetch(`/api/customer/cart/items/${input.dataset.cartQuantity}?quantity=${qty}`, { 
                        method: 'PUT',
                        headers: { Accept: 'application/json' }
                    }); 
                    if (!res.ok) {
                        const errData = await res.json().catch(() => ({}));
                        showError('cart-error', errData.message || 'Unable to update item quantity.');
                    } else {
                        document.dispatchEvent(new Event('cartUpdated'));
                        await loadCart();
                    }
                } catch (err) {
                    showError('cart-error', 'Network error while updating quantity.');
                } finally {
                    input.disabled = false;
                }
            }));
            
        } catch (error) { showError('cart-error', error.message); }
    }

    async function loadCheckout() {
        const target = document.getElementById('checkout-summary');
        if (!target) return;
        try {
            const response = await fetch('/api/customer/cart', { headers: { Accept: 'application/json' } });
            const cart = await response.json();
            if (!response.ok || !cart.items || !cart.items.length) throw new Error('Your cart is empty.');
            
            target.innerHTML = `
                <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px; border-bottom: 1px solid var(--border); padding-bottom: 24px;">
                    ${cart.items.map(item => `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span style="font-size: 14px; color: var(--text-main);">${escapeHtml(item.medicine)} <strong style="color: var(--text-muted);">×${item.quantity}</strong></span>
                            <strong style="font-size: 14px;">${money(item.subtotal)}</strong>
                        </div>
                    `).join('')}
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 18px; font-weight: 800; color: var(--primary);">
                    <span>Total Amount</span>
                    <span>${money(cart.total)}</span>
                </div>
            `;
            
            const btn = document.getElementById('place-order');
            if (btn) {
                btn.addEventListener('click', async () => {
                    btn.disabled = true; 
                    btn.textContent = 'Processing...';
                    
                    const checkedMethod = document.querySelector('[name=paymentMethod]:checked');
                    const selectedMethod = checkedMethod ? checkedMethod.value : 'CARD';
                    
                    const result = await fetch('/api/customer/checkout', { 
                        method: 'POST', 
                        headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, 
                        body: JSON.stringify({ paymentMethod: selectedMethod }) 
                    });
                    
                    const data = await result.json().catch(() => ({}));
                    const message = document.getElementById('checkout-message'); 
                    message.hidden = false;
                    
                    if (!result.ok) { 
                        message.className = 'alert-box alert-error'; 
                        message.textContent = data.message || 'Unable to place order.'; 
                        btn.disabled = false; 
                        btn.textContent = 'Continue to Payment'; 
                        return; 
                    }
                    
                    window.location.href = `/customer/payment?orderId=${data.orderId}&method=${selectedMethod}`;
                });
            }
        } catch (error) { 
            const message = document.getElementById('checkout-message'); 
            if(message) {
                message.hidden = false; 
                message.className = 'alert-box alert-error'; 
                message.textContent = error.message; 
            }
        }
    }

    if (document.getElementById('customer-orders-list')) loadOrdersPage();
    if (document.getElementById('customer-recent-orders')) loadDashboard();
    if (document.getElementById('customer-prescriptions-list')) loadPrescriptions();
    if (document.getElementById('order-detail')) loadOrderDetail();
    if (document.getElementById('cart-items')) loadCart();
    if (document.getElementById('checkout-summary')) loadCheckout();
    bindUploadForm();
})();
