/**
 * Card Preview & Interactive Visual Card Formatter
 */
(() => {
    'use strict';

    function detectBrand(number) {
        const clean = (number || '').replace(/\D/g, '');
        if (/^4/.test(clean)) return 'VISA';
        if (/^(5[1-5]|222[1-9]|22[3-9][0-9]|2[3-6][0-9]{2}|27[01][0-9]|2720)/.test(clean)) return 'MASTERCARD';
        if (/^(34|37)/.test(clean)) return 'AMEX';
        if (/^(6011|65|64[4-9])/.test(clean)) return 'DISCOVER';
        return 'VISA';
    }

    function formatCardNumber(value) {
        const clean = (value || '').replace(/\D/g, '').substring(0, 16);
        const parts = [];
        for (let i = 0; i < clean.length; i += 4) {
            parts.push(clean.substring(i, i + 4));
        }
        return parts.join(' ');
    }

    function initCardPreview() {
        const numInput = document.getElementById('card-number-input');
        const nameInput = document.getElementById('card-holder-input');
        const monthSelect = document.getElementById('card-month-select');
        const yearSelect = document.getElementById('card-year-select');

        const cardNumDisplay = document.getElementById('visual-card-number-display');
        const cardNameDisplay = document.getElementById('visual-card-name-display');
        const cardExpiryDisplay = document.getElementById('visual-card-expiry-display');
        const cardLogoDisplay = document.getElementById('visual-card-logo-display');

        if (!numInput || !cardNumDisplay) return;

        numInput.addEventListener('input', (e) => {
            const cursor = e.target.selectionStart;
            const formatted = formatCardNumber(e.target.value);
            e.target.value = formatted;

            cardNumDisplay.textContent = formatted || '•••• •••• •••• ••••';

            const brand = detectBrand(formatted);
            if (cardLogoDisplay) {
                cardLogoDisplay.textContent = brand;
            }
        });

        if (nameInput && cardNameDisplay) {
            nameInput.addEventListener('input', (e) => {
                const val = e.target.value.trim().toUpperCase();
                cardNameDisplay.textContent = val || 'CARDHOLDER NAME';
            });
        }

        const updateExpiry = () => {
            if (!cardExpiryDisplay) return;
            const m = monthSelect ? monthSelect.value : 'MM';
            const y = yearSelect ? (yearSelect.value ? yearSelect.value.slice(-2) : 'YY') : 'YY';
            cardExpiryDisplay.textContent = `${m || 'MM'}/${y || 'YY'}`;
        };

        if (monthSelect) monthSelect.addEventListener('change', updateExpiry);
        if (yearSelect) yearSelect.addEventListener('change', updateExpiry);
    }

    document.addEventListener('DOMContentLoaded', initCardPreview);
})();
