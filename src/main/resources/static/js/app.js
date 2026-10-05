/**
 * Northstar Pharmacy Management System — UI Motion & Micro-interactions
 * Professional, performant, accessible animation layer.
 */
(function () {
    'use strict';

    // ── 1. Check prefers-reduced-motion ──────────────────────────────────
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ── 2. Sidebar Navigation (Mobile & Desktop) ────────────────────────
    const toggle = document.querySelector('[data-sidebar-toggle]');
    const backdrop = document.querySelector('[data-sidebar-backdrop]');

    function closeNavigation() {
        document.body.classList.remove('nav-open');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
    }

    if (toggle) {
        toggle.addEventListener('click', function () {
            const isOpen = document.body.classList.toggle('nav-open');
            toggle.setAttribute('aria-expanded', String(isOpen));
        });
    }

    if (backdrop) backdrop.addEventListener('click', closeNavigation);

    document.querySelectorAll('.sidebar-nav a, .nav-links a').forEach(function (link) {
        link.addEventListener('click', function () {
            if (window.innerWidth <= 992) {
                closeNavigation();
            }
        });
    });

    // ── 2b. Sync Active Sidebar Navigation Link ─────────────────────────
    (function syncActiveSidebar() {
        const path = window.location.pathname.replace(/\/+$/, '') || '/';
        const isHistory = path.includes('order-history') || path.endsWith('/history');
        const links = Array.from(document.querySelectorAll('.sidebar-nav a'));

        let exactMatch = null;

        links.forEach(function (link) {
            const href = (link.getAttribute('href') || '').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
            if (href === path) {
                exactMatch = link;
            } else if (isHistory && (href.includes('order-history') || href.endsWith('/history'))) {
                exactMatch = link;
            }
        });

        if (exactMatch) {
            links.forEach(function (l) { l.classList.remove('active'); });
            exactMatch.classList.add('active');
        }
    })();

    // ── 3. Smooth Modal Open & Close Animations ──────────────────────────
    function setupModalAnimations() {
        // Intercept close buttons
        document.querySelectorAll('.modal-close, [id^="cancel-"], [data-close-modal]').forEach(function (btn) {
            if (btn.__modalBound) return;
            btn.__modalBound = true;

            btn.addEventListener('click', function (e) {
                const modal = btn.closest('.modal-backdrop');
                if (modal && modal.style.display !== 'none' && !modal.classList.contains('modal-closing')) {
                    e.preventDefault();
                    e.stopPropagation();
                    closeModalWithAnimation(modal);
                }
            });
        });

        // Close on backdrop click (outside card)
        document.querySelectorAll('.modal-backdrop').forEach(function (backdropEl) {
            if (backdropEl.__backdropBound) return;
            backdropEl.__backdropBound = true;

            backdropEl.addEventListener('click', function (e) {
                if (e.target === backdropEl && !backdropEl.classList.contains('modal-closing')) {
                    closeModalWithAnimation(backdropEl);
                }
            });
        });
    }

    window.closeModalWithAnimation = function (modal) {
        if (!modal) return;
        if (prefersReducedMotion) {
            modal.style.display = 'none';
            return;
        }
        modal.classList.add('modal-closing');
        setTimeout(function () {
            modal.style.display = 'none';
            modal.classList.remove('modal-closing');
        }, 190);
    };

    window.openModalWithAnimation = function (modal) {
        if (!modal) return;
        modal.classList.remove('modal-closing');
        modal.style.display = 'flex';
    };

    // ── 4. Number Count-up Animation for Statistics ─────────────────────
    function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    function animateNumber(element, start, end, prefix, suffix, duration) {
        if (prefersReducedMotion) {
            element.textContent = prefix + (end.toLocaleString()) + suffix;
            return;
        }

        const startTime = performance.now();
        const isDecimal = String(end).includes('.');
        const decimals = isDecimal ? 2 : 0;

        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const currentVal = start + (end - start) * easeOutCubic(progress);

            if (isDecimal) {
                element.textContent = prefix + currentVal.toFixed(decimals) + suffix;
            } else {
                element.textContent = prefix + Math.round(currentVal).toLocaleString() + suffix;
            }

            if (progress < 1) {
                requestAnimationFrame(update);
            } else {
                element.textContent = prefix + (isDecimal ? end.toFixed(decimals) : end.toLocaleString()) + suffix;
            }
        }
        requestAnimationFrame(update);
    }

    function scanAndAnimateKPIs() {
        const kpiElements = document.querySelectorAll(
            '.kpi-info h3, .customer-kpi strong, .kpi-stat-val'
        );

        kpiElements.forEach(function (el) {
            if (el.dataset.animating === 'true') return;
            const rawText = el.textContent.trim();
            if (!rawText || rawText === '-' || rawText === '...') return;

            // Detect prefix/suffix
            let prefix = '';
            let suffix = '';
            let clean = rawText;

            if (clean.startsWith('$')) {
                prefix = '$';
                clean = clean.slice(1);
            } else if (clean.startsWith('Rs.') || clean.startsWith('Rs ')) {
                prefix = 'Rs. ';
                clean = clean.replace(/^Rs\.?\s*/, '');
            }

            if (clean.endsWith('%')) {
                suffix = '%';
                clean = clean.slice(0, -1);
            }

            clean = clean.replace(/,/g, '');
            const targetNum = parseFloat(clean);
            if (isNaN(targetNum)) return;

            // Only animate if value changed or first run
            const prevVal = el.dataset.prevVal !== undefined ? parseFloat(el.dataset.prevVal) : 0;
            if (prevVal === targetNum && el.dataset.hasAnimated === 'true') return;

            el.dataset.animating = 'true';
            el.dataset.prevVal = targetNum;
            el.dataset.hasAnimated = 'true';

            animateNumber(el, prevVal, targetNum, prefix, suffix, 700);

            setTimeout(function () {
                el.dataset.animating = 'false';
            }, 750);
        });
    }

    // Observe changes to KPI containers so dynamically fetched stats automatically count up
    const observer = new MutationObserver(function (mutations) {
        let shouldScan = false;
        mutations.forEach(function (mutation) {
            if (mutation.type === 'characterData' || mutation.type === 'childList') {
                shouldScan = true;
            }
        });
        if (shouldScan) {
            scanAndAnimateKPIs();
        }
    });

    const kpiContainers = document.querySelectorAll('.kpi-grid, .customer-kpi-grid, #metrics, .split-layout');
    kpiContainers.forEach(function (container) {
        observer.observe(container, { childList: true, subtree: true, characterData: true });
    });

    // ── 5. Button Click Micro-Interaction (Ripple Effect) ───────────────
    function setupButtonRipples() {
        document.querySelectorAll('.btn, button[type="submit"], .btn-chip').forEach(function (btn) {
            if (btn.__rippleBound) return;
            btn.__rippleBound = true;

            btn.addEventListener('pointerdown', function (e) {
                if (prefersReducedMotion || btn.classList.contains('is-loading')) return;

                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;

                const ripple = document.createElement('span');
                ripple.className = 'btn-ripple';
                ripple.style.left = x + 'px';
                ripple.style.top = y + 'px';

                btn.appendChild(ripple);

                setTimeout(function () {
                    ripple.remove();
                }, 450);
            });
        });
    }

    // ── 6. Form Submit Button Loading State ─────────────────────────────
    function setupFormLoadingStates() {
        document.querySelectorAll('form').forEach(function (form) {
            if (form.__loadingBound) return;
            form.__loadingBound = true;

            form.addEventListener('submit', function () {
                const submitBtn = form.querySelector('button[type="submit"]:not(.no-spin)');
                if (submitBtn && !submitBtn.classList.contains('is-loading')) {
                    // Slight delay to allow HTML5 form validation to fire first
                    setTimeout(function () {
                        if (form.checkValidity && form.checkValidity()) {
                            submitBtn.classList.add('is-loading');
                        }
                    }, 20);
                }
            });
        });
    }

    // ── 7. Alert / Notification Smooth Dismissal ────────────────────────
    function setupAlertDismissals() {
        document.querySelectorAll('.alert-box').forEach(function (alert) {
            if (alert.__dismissBound) return;
            alert.__dismissBound = true;

            // Make clickable to dismiss smoothly
            alert.style.cursor = 'pointer';
            alert.setAttribute('title', 'Click to dismiss');
            alert.addEventListener('click', function () {
                alert.classList.add('alert-dismissing');
                setTimeout(function () {
                    alert.remove();
                }, 260);
            });
        });
    }

    // ── 8. Table Row & Action Hover Polish ───────────────────────────────
    function setupTableAnimations() {
        document.querySelectorAll('.custom-table tbody tr').forEach(function (row) {
            row.addEventListener('mouseenter', function () {
                const badge = row.querySelector('.badge-danger, .badge-warning');
                if (badge) badge.classList.add('badge-hover-lift');
            });
            row.addEventListener('mouseleave', function () {
                const badge = row.querySelector('.badge-danger, .badge-warning');
                if (badge) badge.classList.remove('badge-hover-lift');
            });
        });
    }

    // ── 9. Initial Execution & DOM Ready ────────────────────────────────
    function init() {
        setupModalAnimations();
        setupButtonRipples();
        setupFormLoadingStates();
        setupAlertDismissals();
        setupTableAnimations();
        scanAndAnimateKPIs();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Run again shortly after load to catch asynchronous stats fetchers
    window.addEventListener('load', function () {
        setTimeout(init, 200);
        setTimeout(scanAndAnimateKPIs, 600);
    });

})();