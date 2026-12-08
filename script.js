(() => {
  'use strict';

  const TAX_RATE = 0.05;
  const STORAGE_KEY = 'noqs_inr_cart_v1';

  const TRACKING_STAGES = [
    { label: 'Order Placed', pill: 'Order Placed' },
    { label: 'Confirmed', pill: 'Confirmed' },
    { label: 'Preparing', pill: 'Preparing' },
    { label: 'Ready', pill: 'Ready' },
    { label: 'Served', pill: 'Served' },
  ];

  const state = {
    cart: new Map(),
    tableLabel: 'Table #12',
    activeCategory: 'all',
    activeDiet: 'all',
    searchQuery: '',
    promoCode: '',
    trackStage: 2,
    trackTimer: null,
    toastTimer: null,
    lastFocused: null,
  };

  const els = {
    navToggle: document.getElementById('nav-toggle'),
    primaryNav: document.getElementById('primary-nav'),
    headerTableLabel: document.getElementById('header-table-label'),
    heroTableLabel: document.getElementById('hero-table-label'),
    drawerTableLabel: document.getElementById('drawer-table-label'),
    menuSearch: document.getElementById('menu-search'),
    searchClearBtn: document.getElementById('search-clear-btn'),
    filterButtons: document.querySelectorAll('.filter-btn'),
    dietButtons: document.querySelectorAll('.diet-btn'),
    productCards: document.querySelectorAll('.product-card'),
    menuStatus: document.getElementById('menu-status'),
    menuEmpty: document.getElementById('menu-empty'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    showFeaturedBtn: document.getElementById('show-featured-btn'),
    offerButtons: document.querySelectorAll('.btn-offer[data-promo]'),
    cartOpenBtn: document.getElementById('cart-open-btn'),
    cartCloseBtn: document.getElementById('cart-close-btn'),
    cartDrawer: document.getElementById('cart-drawer'),
    cartBackdrop: document.getElementById('cart-backdrop'),
    cartCount: document.getElementById('cart-count'),
    cartItems: document.getElementById('cart-items'),
    cartEmpty: document.getElementById('cart-empty'),
    orderConfirmation: document.getElementById('order-confirmation'),
    confirmMessage: document.getElementById('confirm-message'),
    viewTrackerBtn: document.getElementById('view-tracker-btn'),
    newOrderBtn: document.getElementById('new-order-btn'),
    checkoutSection: document.getElementById('checkout-section'),
    cartFooter: document.getElementById('cart-footer'),
    promoInput: document.getElementById('promo-input'),
    applyPromoBtn: document.getElementById('apply-promo-btn'),
    promoFeedback: document.getElementById('promo-feedback'),
    customerName: document.getElementById('customer-name'),
    diningMode: document.getElementById('dining-mode'),
    kitchenNotes: document.getElementById('kitchen-notes'),
    cartSubtotal: document.getElementById('cart-subtotal'),
    discountRow: document.getElementById('discount-row'),
    cartDiscount: document.getElementById('cart-discount'),
    cartTax: document.getElementById('cart-tax'),
    cartTotal: document.getElementById('cart-total'),
    cartClearBtn: document.getElementById('cart-clear-btn'),
    placeOrderBtn: document.getElementById('place-order-btn'),
    qrOpenBtn: document.getElementById('qr-open-btn'),
    heroQrBtn: document.getElementById('hero-qr-btn'),
    qrModal: document.getElementById('qr-modal'),
    qrBackdrop: document.getElementById('qr-backdrop'),
    qrCloseBtn: document.getElementById('qr-close-btn'),
    tableChoiceBtns: document.querySelectorAll('.table-choice-btn'),
    qrSelectedTable: document.getElementById('qr-selected-table'),
    qrConfirmBtn: document.getElementById('qr-confirm-btn'),
    trackOrderId: document.getElementById('track-order-id'),
    trackTableMeta: document.getElementById('track-table-meta'),
    trackStatusPill: document.getElementById('track-status-pill'),
    advanceStageBtn: document.getElementById('advance-stage-btn'),
    progressSteps: document.querySelectorAll('#progress-steps .progress-step'),
    trackItemsSummary: document.getElementById('track-items-summary'),
    trackTotalSummary: document.getElementById('track-total-summary'),
    toastRegion: document.getElementById('toast-region'),
  };

  function formatINR(amount) {
    const safe = Math.max(0, Number(amount) || 0);
    const rounded = Math.round(safe * 100) / 100;
    return Number.isInteger(rounded) ? `₹${rounded}` : `₹${rounded.toFixed(2)}`;
  }

  function createFallbackSvg(label) {
    const safeLabel = (label || 'NoQs Dish').replace(/[<>&"']/g, '');
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
        <defs>
          <linearGradient id="noqsGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#F3ECFA"/>
            <stop offset="100%" stop-color="#DFCEF2"/>
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#noqsGrad)"/>
        <circle cx="200" cy="130" r="52" fill="#FFFFFF" stroke="#48128C" stroke-width="6"/>
        <circle cx="200" cy="130" r="30" fill="#B58CE8"/>
        <text x="200" y="224" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#48128C">${safeLabel}</text>
      </svg>
    `.trim();
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function setupImageFallbacks() {
    document.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', () => {
        if (img.dataset.fallbackApplied) return;
        img.dataset.fallbackApplied = 'true';
        const card = img.closest('.product-card');
        const label = card ? card.dataset.name : 'NoQs Digital Menu';
        img.src = createFallbackSvg(label);
      });
    });
  }

  function showToast(message) {
    if (!els.toastRegion) return;
    els.toastRegion.textContent = message;
    els.toastRegion.classList.add('is-visible');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toastRegion.classList.remove('is-visible');
    }, 2400);
  }

  function bumpCartBadge() {
    els.cartCount.classList.remove('is-bumped');
    void els.cartCount.offsetWidth;
    els.cartCount.classList.add('is-bumped');
  }

  function saveState() {
    try {
      const payload = {
        tableLabel: state.tableLabel,
        promoCode: state.promoCode,
        items: Array.from(state.cart.values()),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors in restricted modes
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.tableLabel === 'string') {
        state.tableLabel = parsed.tableLabel;
      }
      if (parsed && typeof parsed.promoCode === 'string') {
        state.promoCode = parsed.promoCode;
      }
      if (parsed && Array.isArray(parsed.items)) {
        parsed.items.forEach((item) => {
          if (item && item.id && item.name && Number(item.price) > 0 && Number(item.qty) > 0) {
            state.cart.set(item.id, {
              id: item.id,
              name: item.name,
              price: Number(item.price),
              image: item.image || '',
              qty: Number(item.qty),
            });
          }
        });
      }
    } catch {
      // Ignore storage errors
    }
  }

  function syncTableLabels() {
    els.headerTableLabel.textContent = state.tableLabel;
    els.heroTableLabel.textContent = state.tableLabel;
    els.drawerTableLabel.textContent = state.tableLabel;
    els.qrSelectedTable.textContent = state.tableLabel;

    els.tableChoiceBtns.forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.table === state.tableLabel);
    });

    const servedDesc = document.querySelector('#progress-steps [data-step="4"] .step-info span');
    if (servedDesc) {
      servedDesc.textContent = `Delivered to ${state.tableLabel}`;
    }
  }

  function computeDiscount(subtotal, itemCount) {
    const code = state.promoCode.trim().toUpperCase();
    if (!code) return { amount: 0, message: '' };

    if (code === 'NOQS20') {
      if (subtotal >= 300) {
        return {
          amount: subtotal * 0.2,
          message: 'NOQS20 applied: 20% off your order!',
        };
      }
      return {
        amount: 0,
        message: `Add ${formatINR(300 - subtotal)} more to unlock 20% off with NOQS20.`,
      };
    }

    if (code === 'COMBO50') {
      if (itemCount >= 3) {
        return {
          amount: Math.min(50, subtotal),
          message: 'COMBO50 applied: ₹50 combo savings!',
        };
      }
      return {
        amount: 0,
        message: 'Add at least 3 items to unlock ₹50 off with COMBO50.',
      };
    }

    return {
      amount: 0,
      message: 'Code not recognized. Try NOQS20 or COMBO50.',
    };
  }

  function renderCart() {
    const items = Array.from(state.cart.values());
    const totalCount = items.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const promo = computeDiscount(subtotal, totalCount);
    const discountedSubtotal = Math.max(0, subtotal - promo.amount);
    const tax = discountedSubtotal * TAX_RATE;
    const grandTotal = discountedSubtotal + tax;

    els.cartCount.textContent = String(totalCount);
    els.cartItems.replaceChildren();

    const hasItems = items.length > 0;
    const isConfirming = !els.orderConfirmation.hidden;

    els.cartEmpty.hidden = hasItems || isConfirming;
    els.checkoutSection.hidden = !hasItems || isConfirming;
    els.cartFooter.hidden = !hasItems || isConfirming;

    items.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'cart-item';

      const img = document.createElement('img');
      img.className = 'cart-item-img';
      img.src = item.image || createFallbackSvg(item.name);
      img.alt = item.name;
      img.addEventListener('error', () => {
        if (!img.dataset.fallbackApplied) {
          img.dataset.fallbackApplied = 'true';
          img.src = createFallbackSvg(item.name);
        }
      });

      const info = document.createElement('div');
      info.className = 'cart-item-info';

      const nameEl = document.createElement('span');
      nameEl.className = 'cart-item-name';
      nameEl.textContent = item.name;

      const priceEl = document.createElement('span');
      priceEl.className = 'cart-item-price';
      priceEl.textContent = `${formatINR(item.price)} x ${item.qty} = ${formatINR(item.price * item.qty)}`;

      info.append(nameEl, priceEl);

      const controls = document.createElement('div');
      controls.className = 'cart-item-controls';

      const decBtn = document.createElement('button');
      decBtn.type = 'button';
      decBtn.className = 'qty-btn';
      decBtn.textContent = '-';
      decBtn.setAttribute('aria-label', `Decrease quantity of ${item.name}`);
      decBtn.addEventListener('click', () => updateQuantity(item.id, -1));

      const qtySpan = document.createElement('span');
      qtySpan.className = 'qty-value';
      qtySpan.textContent = String(item.qty);

      const incBtn = document.createElement('button');
      incBtn.type = 'button';
      incBtn.className = 'qty-btn';
      incBtn.textContent = '+';
      incBtn.setAttribute('aria-label', `Increase quantity of ${item.name}`);
      incBtn.addEventListener('click', () => updateQuantity(item.id, 1));

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'remove-btn';
      removeBtn.textContent = 'x';
      removeBtn.setAttribute('aria-label', `Remove ${item.name}`);
      removeBtn.addEventListener('click', () => removeItem(item.id));

      controls.append(decBtn, qtySpan, incBtn, removeBtn);
      li.append(img, info, controls);
      els.cartItems.appendChild(li);
    });

    if (state.promoCode) {
      els.promoInput.value = state.promoCode;
      els.promoFeedback.textContent = promo.message;
    } else {
      els.promoFeedback.textContent = '';
    }

    els.cartSubtotal.textContent = formatINR(subtotal);
    els.discountRow.hidden = promo.amount <= 0;
    els.cartDiscount.textContent = `-${formatINR(promo.amount)}`;
    els.cartTax.textContent = formatINR(tax);
    els.cartTotal.textContent = formatINR(grandTotal);

    saveState();
    return { items, totalCount, grandTotal };
  }

  function addItemFromCard(card, button) {
    const { id, name, price } = card.dataset;
    const imgEl = card.querySelector('img');
    const image = imgEl ? imgEl.src : '';
    const numericPrice = Number(price);

    if (!id || !name || Number.isNaN(numericPrice)) return;

    els.orderConfirmation.hidden = true;

    const existing = state.cart.get(id);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.set(id, { id, name, price: numericPrice, image, qty: 1 });
    }

    renderCart();
    bumpCartBadge();
    showToast(`Added ${name} to Your Cart`);

    if (button) {
      button.textContent = 'Added ✓';
      button.classList.add('is-added');
      clearTimeout(button._resetTimer);
      button._resetTimer = setTimeout(() => {
        button.textContent = 'Add to Cart';
        button.classList.remove('is-added');
      }, 900);
    }
  }

  function updateQuantity(id, delta) {
    const item = state.cart.get(id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart.delete(id);
    }
    renderCart();
  }

  function removeItem(id) {
    const item = state.cart.get(id);
    if (!item) return;
    state.cart.delete(id);
    renderCart();
    showToast(`Removed ${item.name}`);
  }

  function clearCart() {
    state.cart.clear();
    state.promoCode = '';
    els.promoInput.value = '';
    els.orderConfirmation.hidden = true;
    renderCart();
    showToast('Your Cart has been cleared');
  }

  function applyPromoCode(codeRaw) {
    const code = (codeRaw || '').trim().toUpperCase();
    state.promoCode = code;
    renderCart();
    if (code) {
      showToast(els.promoFeedback.textContent || `Applied ${code}`);
    }
  }

  function applyMenuFilters() {
    const query = state.searchQuery.trim().toLowerCase();
    let visibleCount = 0;

    els.filterButtons.forEach((btn) => {
      const active = btn.dataset.category === state.activeCategory;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    els.dietButtons.forEach((btn) => {
      const active = btn.dataset.diet === state.activeDiet;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    els.productCards.forEach((card) => {
      const cat = card.dataset.category || '';
      const diet = card.dataset.diet || 'veg';
      const isFeatured = card.dataset.featured === 'true';
      const title = (card.dataset.name || '').toLowerCase();
      const desc = (card.querySelector('.card-desc')?.textContent || '').toLowerCase();
      const catLabel = (card.querySelector('.card-category')?.textContent || '').toLowerCase();

      const matchesCategory =
        state.activeCategory === 'all' ||
        (state.activeCategory === 'featured' ? isFeatured : cat === state.activeCategory);
      const matchesDiet = state.activeDiet === 'all' || diet === state.activeDiet;
      const matchesSearch =
        !query || title.includes(query) || desc.includes(query) || catLabel.includes(query);

      const shouldShow = matchesCategory && matchesDiet && matchesSearch;
      card.hidden = !shouldShow;
      if (shouldShow) {
        visibleCount += 1;
        card.classList.add('is-visible');
      }
    });

    els.menuEmpty.hidden = visibleCount > 0;
    els.searchClearBtn.hidden = query.length === 0;

    const noun = visibleCount === 1 ? 'dish' : 'dishes';
    els.menuStatus.textContent = `Showing ${visibleCount} ${noun}`;
  }

  function renderTrackingStage() {
    const stageInfo = TRACKING_STAGES[state.trackStage] || TRACKING_STAGES[0];
    els.trackStatusPill.textContent = stageInfo.pill;
    els.trackStatusPill.classList.toggle('is-done', state.trackStage === TRACKING_STAGES.length - 1);

    els.progressSteps.forEach((stepEl, index) => {
      const dot = stepEl.querySelector('.step-dot');
      stepEl.classList.remove('is-completed', 'is-active');

      if (index < state.trackStage || state.trackStage === TRACKING_STAGES.length - 1) {
        stepEl.classList.add('is-completed');
        if (dot) dot.textContent = '✓';
      } else if (index === state.trackStage) {
        stepEl.classList.add('is-active');
        if (dot) dot.textContent = String(index + 1);
      } else if (dot) {
        dot.textContent = String(index + 1);
      }
    });
  }

  function startSimulatedTracking() {
    clearInterval(state.trackTimer);
    state.trackTimer = setInterval(() => {
      if (state.trackStage < TRACKING_STAGES.length - 1) {
        state.trackStage += 1;
        renderTrackingStage();
      } else {
        clearInterval(state.trackTimer);
      }
    }, 4500);
  }

  function placeOrder() {
    const summary = renderCart();
    if (summary.items.length === 0) return;

    const orderNumber = Math.floor(1000 + Math.random() * 9000);
    const guest = (els.customerName.value || '').trim();
    const diningMode = els.diningMode.value;
    const paymentEl = document.querySelector('input[name="payment"]:checked');
    const payment = paymentEl ? paymentEl.value : 'UPI / QR (Demo)';

    const itemsSummaryText = summary.items.map((item) => `${item.qty}x ${item.name}`).join(', ');
    const guestPart = guest ? `${guest} - ` : '';

    els.trackOrderId.textContent = `Order #NQ-${orderNumber}`;
    els.trackTableMeta.textContent = `${guestPart}${state.tableLabel} - ${diningMode} - ${payment}`;
    els.trackItemsSummary.textContent = itemsSummaryText;
    els.trackTotalSummary.textContent = `Total: ${formatINR(summary.grandTotal)}`;

    state.trackStage = 0;
    renderTrackingStage();
    startSimulatedTracking();

    state.cart.clear();
    state.promoCode = '';
    els.promoInput.value = '';
    els.kitchenNotes.value = '';

    els.confirmMessage.textContent = `Order #NQ-${orderNumber} (${formatINR(summary.grandTotal)}) confirmed for ${state.tableLabel}.`;
    els.orderConfirmation.hidden = false;
    renderCart();
    showToast(`Order #NQ-${orderNumber} confirmed (Simulated)`);
  }

  function openCart() {
    state.lastFocused = document.activeElement;
    els.cartDrawer.hidden = false;
    els.cartBackdrop.hidden = false;
    els.cartOpenBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    els.cartCloseBtn.focus();
  }

  function closeCart() {
    els.cartDrawer.hidden = true;
    els.cartBackdrop.hidden = true;
    els.cartOpenBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (state.lastFocused && typeof state.lastFocused.focus === 'function') {
      state.lastFocused.focus();
    }
  }

  function openQrModal() {
    state.lastFocused = document.activeElement;
    els.qrModal.hidden = false;
    els.qrBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    els.qrCloseBtn.focus();
  }

  function closeQrModal() {
    els.qrModal.hidden = true;
    els.qrBackdrop.hidden = true;
    document.body.style.overflow = '';
    if (state.lastFocused && typeof state.lastFocused.focus === 'function') {
      state.lastFocused.focus();
    }
  }

  function trapFocus(container, event) {
    if (event.key !== 'Tab' || container.hidden) return;
    const focusable = Array.from(
      container.querySelectorAll('button:not([disabled]):not([hidden]), [href], input:not([disabled]), select:not([disabled])')
    ).filter((el) => el.offsetParent !== null);

    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function setupMobileNav() {
    if (!els.navToggle || !els.primaryNav) return;
    els.navToggle.addEventListener('click', () => {
      const open = els.primaryNav.classList.toggle('is-open');
      els.navToggle.setAttribute('aria-expanded', String(open));
    });
    els.primaryNav.querySelectorAll('a, button').forEach((node) => {
      node.addEventListener('click', () => {
        els.primaryNav.classList.remove('is-open');
        els.navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function setupScrollReveal() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) return;

    document.documentElement.classList.add('js-reveal-ready');
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -20px 0px' }
    );

    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
  }

  function bindEvents() {
    els.menuSearch.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      applyMenuFilters();
    });

    els.searchClearBtn.addEventListener('click', () => {
      state.searchQuery = '';
      els.menuSearch.value = '';
      applyMenuFilters();
      els.menuSearch.focus();
    });

    els.filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeCategory = btn.dataset.category;
        applyMenuFilters();
      });
    });

    els.dietButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeDiet = btn.dataset.diet;
        applyMenuFilters();
      });
    });

    els.resetFiltersBtn.addEventListener('click', () => {
      state.activeCategory = 'all';
      state.activeDiet = 'all';
      state.searchQuery = '';
      els.menuSearch.value = '';
      applyMenuFilters();
    });

    els.showFeaturedBtn.addEventListener('click', () => {
      state.activeCategory = 'featured';
      applyMenuFilters();
      document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
    });

    els.offerButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyPromoCode(btn.dataset.promo);
        if (state.cart.size > 0) {
          openCart();
        }
      });
    });

    els.productCards.forEach((card) => {
      const addBtn = card.querySelector('.btn-add');
      if (addBtn) {
        addBtn.addEventListener('click', () => addItemFromCard(card, addBtn));
      }
    });

    els.cartOpenBtn.addEventListener('click', openCart);
    els.cartCloseBtn.addEventListener('click', closeCart);
    els.cartBackdrop.addEventListener('click', closeCart);
    els.cartClearBtn.addEventListener('click', clearCart);
    els.applyPromoBtn.addEventListener('click', () => applyPromoCode(els.promoInput.value));
    els.placeOrderBtn.addEventListener('click', placeOrder);

    els.viewTrackerBtn.addEventListener('click', () => {
      els.orderConfirmation.hidden = true;
      renderCart();
      closeCart();
      document.getElementById('order-tracking')?.scrollIntoView({ behavior: 'smooth' });
    });

    els.newOrderBtn.addEventListener('click', () => {
      els.orderConfirmation.hidden = true;
      renderCart();
      closeCart();
      document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
    });

    els.qrOpenBtn.addEventListener('click', openQrModal);
    els.heroQrBtn.addEventListener('click', openQrModal);
    els.qrCloseBtn.addEventListener('click', closeQrModal);
    els.qrBackdrop.addEventListener('click', closeQrModal);

    els.tableChoiceBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tableLabel = btn.dataset.table;
        syncTableLabels();
        saveState();
      });
    });

    els.qrConfirmBtn.addEventListener('click', () => {
      closeQrModal();
      showToast(`QR synced to ${state.tableLabel}`);
      document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
    });

    els.advanceStageBtn.addEventListener('click', () => {
      state.trackStage = (state.trackStage + 1) % TRACKING_STAGES.length;
      renderTrackingStage();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (!els.qrModal.hidden) {
          closeQrModal();
        } else if (!els.cartDrawer.hidden) {
          closeCart();
        } else if (els.primaryNav.classList.contains('is-open')) {
          els.primaryNav.classList.remove('is-open');
          els.navToggle.setAttribute('aria-expanded', 'false');
          els.navToggle.focus();
        }
      }
      trapFocus(els.cartDrawer, event);
      trapFocus(els.qrModal, event);
    });
  }

  function init() {
    setupImageFallbacks();
    setupMobileNav();
    setupScrollReveal();
    loadState();
    syncTableLabels();
    applyMenuFilters();
    renderCart();
    renderTrackingStage();
    bindEvents();
  }

  init();
})();
