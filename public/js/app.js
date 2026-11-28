(function () {
  const state = {
    slug: 'darbar-tandoor',
    config: null,
    menu: [],
    table: 'T-01',
    category: 'All',
    diet: 'All',
    search: '',
    cart: [],
    coupons: [
      { code: 'WELCOME10', label: '10% Welcome Discount', discountPercent: 10, flatDiscount: 0, game: 'Welcome Gift' }
    ],
    appliedCoupon: null,
    discountAmount: 0,
    tip: 0,
    paymentMethod: 'UPI',
    orders: [],
    activeItem: null,
    modalQty: 1
  };

  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 3200);
  }

  function openModal(id) { $(id).classList.add('open'); }
  function closeModal(id) { $(id).classList.remove('open'); }

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) bd.classList.remove('open');
    });
  });

  function switchTab(tabName) {
    document.querySelectorAll('.nav-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.tab === tabName);
    });
    ['menu', 'arcade', 'orders'].forEach((name) => {
      $(`tab-${name}`).classList.toggle('hidden', name !== tabName);
    });
    if (tabName === 'arcade') {
      DineGames.drawWheel();
    }
  }

  document.querySelectorAll('.nav-tab').forEach((t) => {
    t.addEventListener('click', () => switchTab(t.dataset.tab));
  });

  async function init() {
    const params = new URLSearchParams(window.location.search);
    const urlTable = params.get('table');
    if (params.get('r')) state.slug = params.get('r');

    const rQuery = `r=${encodeURIComponent(state.slug)}`;
    const [cfgRes, menuRes] = await Promise.all([
      fetch(`/api/config?${rQuery}`),
      fetch(`/api/menu?${rQuery}`)
    ]);
    state.config = await cfgRes.json();
    state.slug = state.config.slug || state.slug;
    state.menu = await menuRes.json();

    if (urlTable && state.config.tables.includes(urlTable)) {
      state.table = urlTable;
    } else if (state.config.tables.length > 0) {
      state.table = state.config.tables[0];
    }

    const sel = $('tableSelect');
    sel.innerHTML = state.config.tables.map((t) => `<option value="${t}">${t}</option>`).join('');
    sel.value = state.table;
    sel.addEventListener('change', () => {
      state.table = sel.value;
      const u = new URL(window.location.href);
      u.searchParams.set('r', state.slug);
      u.searchParams.set('table', state.table);
      window.history.replaceState({}, '', u);
      syncTableLabels();
      loadCoupons();
      loadOrders();
    });

    $('restLogo').textContent = state.config.emoji || '🍽️';
    $('restName').textContent = state.config.name;
    $('restTagline').textContent = state.config.tagline;
    document.title = `${state.config.name} — Smart QR Table Waiter`;
    $('staffLinkBtn').href = `/staff?r=${encodeURIComponent(state.slug)}`;

    applyServiceToggles();
    syncTableLabels();
    renderCategories();
    renderMenu();
    await loadCoupons();
    setupWifiModal();
    setupArcade();
    await loadOrders();
    connectSSE();
    setInterval(loadOrders, 5000);
  }

  function applyServiceToggles() {
    const svc = (state.config && state.config.services) || { waiterCall: true, wifiAccess: true, arcadeGames: true };
    $('fabCallWaiter').classList.toggle('hidden', !svc.waiterCall);
    $('heroCallWaiter').classList.toggle('hidden', !svc.waiterCall);
    $('openWifiBtn').classList.toggle('hidden', !svc.wifiAccess);
    $('heroWifi').classList.toggle('hidden', !svc.wifiAccess);
    $('heroGames').classList.toggle('hidden', !svc.arcadeGames);
    const arcadeTab = document.querySelector('.nav-tab[data-tab="arcade"]');
    if (arcadeTab) arcadeTab.classList.toggle('hidden', !svc.arcadeGames);
  }

  function syncTableLabels() {
    $('waiterTableBadge').textContent = state.table;
    $('ordersTableLabel').textContent = state.table;
  }

  function renderCategories() {
    const cats = ['All', ...new Set(state.menu.map((m) => m.category))];
    const wrap = $('categoryPills');
    wrap.innerHTML = cats.map((c) => `
      <button class="chip ${c === state.category ? 'active' : ''}" data-cat="${c}">${c}</button>
    `).join('');
    wrap.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.cat;
        renderCategories();
        renderMenu();
      });
    });
  }

  function renderMenu() {
    const q = state.search.toLowerCase();
    const filtered = state.menu.filter((item) => {
      if (state.category !== 'All' && item.category !== state.category) return false;
      if (state.diet === 'Special' && !item.special) return false;
      if (['Veg', 'Vegan', 'Non-Veg'].includes(state.diet) && item.diet !== state.diet) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) return false;
      return true;
    });

    const grid = $('menuGrid');
    if (filtered.length === 0) {
      grid.innerHTML = '<p style="color:var(--text-muted);grid-column:1/-1;">No dishes match your filter.</p>';
      return;
    }

    grid.innerHTML = filtered.map((item) => `
      <article class="menu-card">
        <div>
          <div class="menu-card-top">
            <div class="dish-emoji">${item.emoji}</div>
            <div>
              <div class="dish-meta">
                <span class="diet-tag diet-${item.diet}">${item.diet}</span>
                ${item.special ? '<span class="special-tag">⭐ Chef\'s Special</span>' : ''}
              </div>
              <h3 class="dish-title">${item.name}</h3>
            </div>
          </div>
          <p class="dish-desc">${item.description}</p>
        </div>
        <div class="menu-card-bottom">
          <div>
            <div class="price">₹${item.price}</div>
            <div class="prep-time">⏱️ ${item.prepTime}</div>
          </div>
          ${item.available === false
            ? '<span class="status-pill status-Waiting">Sold Out</span>'
            : `<button class="add-btn" data-id="${item.id}">+ Customize</button>`}
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('.add-btn').forEach((btn) => {
      btn.addEventListener('click', () => openItemModal(btn.dataset.id));
    });
  }

  $('searchInput').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderMenu();
  });

  $('dietFilters').querySelectorAll('.chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.diet = btn.dataset.diet;
      $('dietFilters').querySelectorAll('.chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderMenu();
    });
  });

  // Item Customization Modal
  function openItemModal(id) {
    const item = state.menu.find((m) => m.id === id);
    if (!item) return;
    state.activeItem = item;
    state.modalQty = 1;

    $('mItemTitle').textContent = `${item.emoji} ${item.name}`;
    $('mItemDesc').textContent = item.description;
    $('itemNotes').value = '';
    $('mQty').textContent = '1';

    $('portionOptions').querySelectorAll('.option-pill').forEach((p, idx) => p.classList.toggle('selected', idx === 0));
    $('spiceOptions').querySelectorAll('.option-pill').forEach((p, idx) => p.classList.toggle('selected', idx === 1));

    const addonsList = $('addonsList');
    if (item.addons && item.addons.length) {
      $('addonsGroup').classList.remove('hidden');
      addonsList.innerHTML = item.addons.map((a) => `
        <label class="addon-row">
          <span><input type="checkbox" value="${a.id}" data-name="${a.name}" data-price="${a.price}" /> ${a.name}</span>
          <strong>+₹${a.price}</strong>
        </label>
      `).join('');
      addonsList.querySelectorAll('input').forEach((cb) => cb.addEventListener('change', updateModalPrice));
    } else {
      $('addonsGroup').classList.add('hidden');
      addonsList.innerHTML = '';
    }

    updateModalPrice();
    openModal('itemModal');
  }

  function setupOptionGroup(groupId, onChange) {
    $(groupId).querySelectorAll('.option-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        $(groupId).querySelectorAll('.option-pill').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        if (onChange) onChange(btn);
      });
    });
  }

  setupOptionGroup('portionOptions', updateModalPrice);
  setupOptionGroup('spiceOptions');
  setupOptionGroup('waiterReasons');
  setupOptionGroup('tipOptions', (btn) => {
    state.tip = Number(btn.dataset.tip) || 0;
    renderCartModal();
  });
  setupOptionGroup('paymentMethods', (btn) => {
    state.paymentMethod = btn.dataset.method;
    $('payPanelUPI').classList.toggle('hidden', state.paymentMethod !== 'UPI');
    $('payPanelCard').classList.toggle('hidden', state.paymentMethod !== 'Card');
    $('payPanelCash').classList.toggle('hidden', state.paymentMethod !== 'Cash');
    renderCartModal();
  });

  function getModalUnitPrice() {
    if (!state.activeItem) return 0;
    const portion = $('portionOptions').querySelector('.selected');
    const portionExtra = portion ? Number(portion.dataset.extra) : 0;
    let addonsExtra = 0;
    $('addonsList').querySelectorAll('input:checked').forEach((cb) => {
      addonsExtra += Number(cb.dataset.price);
    });
    return state.activeItem.price + portionExtra + addonsExtra;
  }

  function updateModalPrice() {
    const total = getModalUnitPrice() * state.modalQty;
    $('addToCartConfirm').textContent = `Add to Order • ₹${total}`;
  }

  $('qtyMinus').addEventListener('click', () => {
    if (state.modalQty > 1) {
      state.modalQty--;
      $('mQty').textContent = String(state.modalQty);
      updateModalPrice();
    }
  });
  $('qtyPlus').addEventListener('click', () => {
    state.modalQty++;
    $('mQty').textContent = String(state.modalQty);
    updateModalPrice();
  });

  $('addToCartConfirm').addEventListener('click', () => {
    const item = state.activeItem;
    if (!item) return;
    const portion = $('portionOptions').querySelector('.selected').dataset.portion;
    const spice = $('spiceOptions').querySelector('.selected').dataset.spice;
    const addons = [];
    $('addonsList').querySelectorAll('input:checked').forEach((cb) => {
      addons.push({ name: cb.dataset.name, price: Number(cb.dataset.price) });
    });
    const notes = $('itemNotes').value.trim();
    const unitPrice = getModalUnitPrice();

    state.cart.push({
      id: item.id,
      name: item.name,
      emoji: item.emoji,
      portion,
      spice,
      addons,
      notes,
      qty: state.modalQty,
      unitPrice
    });

    closeModal('itemModal');
    updateCartBar();
    showToast(`Added ${state.modalQty}× ${item.name} to order`);
  });

  function getCartSubtotal() {
    return state.cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  }

  function updateCartBar() {
    const bar = $('cartBar');
    const count = state.cart.reduce((s, i) => s + i.qty, 0);
    if (count === 0) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    $('cartSummaryText').textContent = `${count} item${count > 1 ? 's' : ''} in order`;
    $('cartTotalText').textContent = `₹${getCartSubtotal()} • Checkout →`;
  }

  $('cartBar').addEventListener('click', () => {
    renderCartModal();
    openModal('cartModal');
  });

  function renderCartModal() {
    const list = $('cartItemsList');
    if (state.cart.length === 0) {
      list.innerHTML = '<p style="color:var(--text-muted);">Your cart is empty.</p>';
    } else {
      list.innerHTML = state.cart.map((c, idx) => `
        <div class="addon-row" style="align-items:flex-start;">
          <div>
            <strong>${c.qty}× ${c.name}</strong>
            <div style="font-size:0.76rem;color:var(--text-muted);">
              ${c.portion} • ${c.spice}
              ${c.addons.length ? ' • +' + c.addons.map((a) => a.name).join(', ') : ''}
              ${c.notes ? `<br/>Note: "${c.notes}"` : ''}
            </div>
          </div>
          <div style="text-align:right;">
            <div><strong>₹${c.unitPrice * c.qty}</strong></div>
            <button style="color:var(--red);font-size:0.75rem;" data-remove="${idx}">Remove</button>
          </div>
        </div>
      `).join('');

      list.querySelectorAll('[data-remove]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.cart.splice(Number(btn.dataset.remove), 1);
          updateCartBar();
          if (state.cart.length === 0) closeModal('cartModal');
          else renderCartModal();
        });
      });
    }

    const subtotal = getCartSubtotal();
    let discount = 0;
    if (state.appliedCoupon) {
      discount = state.appliedCoupon.flatDiscount > 0
        ? Math.min(state.appliedCoupon.flatDiscount, subtotal)
        : Math.round((subtotal * state.appliedCoupon.discountPercent) / 100);
    }
    state.discountAmount = discount;

    const taxable = Math.max(0, subtotal - discount);
    const tax = Math.round(taxable * (state.config ? state.config.taxRate : 0.05));
    const total = taxable + tax + state.tip;

    $('billSummary').innerHTML = `
      <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Subtotal</span><span>₹${subtotal}</span></div>
      ${discount > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:4px;color:var(--green);"><span>Coupon (${state.appliedCoupon.code})</span><span>−₹${discount}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>GST (5%)</span><span>₹${tax}</span></div>
      ${state.tip > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Waiter Tip</span><span>₹${state.tip}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid var(--border);font-weight:700;font-size:1rem;">
        <span>Total Payable</span><span>₹${total}</span>
      </div>
    `;

    $('placeOrderBtn').textContent = state.paymentMethod === 'Cash'
      ? `Place Order (Pay ₹${total} Cash at Table)`
      : `Confirm & Pay ₹${total}`;

    if (state.config && state.paymentMethod === 'UPI') {
      const upiUri = `upi://pay?pa=${encodeURIComponent(state.config.upi.vpa)}&pn=${encodeURIComponent(state.config.upi.merchantName)}&am=${total}&cu=INR&tn=${encodeURIComponent('Table ' + state.table)}`;
      $('upiQrBox').innerHTML = renderQRCodeSVG(upiUri, 150);
      $('upiVpaText').textContent = `UPI ID: ${state.config.upi.vpa}`;
    }
  }

  $('applyCouponBtn').addEventListener('click', async () => {
    const code = $('couponInput').value.trim().toUpperCase();
    const fb = $('couponFeedback');
    if (!code) return;

    const res = await fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, subtotal: getCartSubtotal(), restaurantSlug: state.slug })
    });
    const data = await res.json();
    if (!res.ok) {
      fb.style.color = 'var(--red)';
      fb.textContent = data.error || 'Invalid coupon';
      return;
    }
    state.appliedCoupon = data.coupon;
    fb.style.color = 'var(--green)';
    fb.textContent = `✅ Applied ${data.coupon.code} (−₹${data.discountAmount})`;
    renderCartModal();
  });

  $('placeOrderBtn').addEventListener('click', async () => {
    if (state.cart.length === 0) return;

    if (state.paymentMethod === 'Card') {
      const num = $('cardNumber').value.replace(/\s+/g, '');
      if (num.length < 12) {
        showToast('Please enter a valid card number.');
        return;
      }
    }

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        restaurantSlug: state.slug,
        table: state.table,
        customerName: $('guestName').value.trim() || 'Guest',
        items: state.cart,
        subtotal: getCartSubtotal(),
        couponCode: state.appliedCoupon ? state.appliedCoupon.code : null,
        tip: state.tip,
        paymentMethod: state.paymentMethod
      })
    });

    const order = await res.json();
    if (!res.ok) {
      showToast(order.error || 'Could not place order');
      return;
    }

    state.cart = [];
    state.appliedCoupon = null;
    state.tip = 0;
    $('couponInput').value = '';
    $('couponFeedback').textContent = '';
    updateCartBar();
    closeModal('cartModal');
    await Promise.all([loadOrders(), loadCoupons()]);
    showReceipt(order);
  });

  function showReceipt(order) {
    $('receiptBody').innerHTML = `
      <div class="printable-receipt" style="background:var(--surface-2);padding:14px;border-radius:12px;font-size:0.86rem;">
        <div style="text-align:center;margin-bottom:10px;padding-bottom:8px;border-bottom:1px dashed var(--border);">
          <div style="font-weight:700;font-size:1rem;">${state.config ? state.config.name : 'Saffron & Ember Bistro'}</div>
          <div style="font-size:0.76rem;color:var(--text-muted);">${new Date(order.createdAt).toLocaleString()}</div>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
          <strong>${order.id}</strong>
          <span>Table ${order.table} • ${order.customerName}</span>
        </div>
        <div style="color:var(--text-muted);margin-bottom:10px;">
          Payment: <strong>${order.paymentMethod}</strong> (${order.paymentStatus})
          ${order.paymentRef ? `<br/>Ref: ${order.paymentRef}` : ''}
        </div>
        ${order.items.map((i) => `<div style="display:flex;justify-content:space-between;margin-bottom:4px;">
          <span>${i.qty}× ${i.name} (${i.portion}, ${i.spice})</span>
          <span>₹${i.unitPrice * i.qty}</span>
        </div>`).join('')}
        <div style="border-top:1px dashed var(--border);margin-top:8px;padding-top:8px;font-size:0.82rem;">
          <div style="display:flex;justify-content:space-between;margin-bottom:3px;"><span>Subtotal</span><span>₹${order.subtotal}</span></div>
          ${order.discount > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:3px;color:var(--green);"><span>Discount (${order.couponCode || 'Coupon'})</span><span>−₹${order.discount}</span></div>` : ''}
          <div style="display:flex;justify-content:space-between;margin-bottom:3px;"><span>GST (5%)</span><span>₹${order.tax}</span></div>
          ${order.tip > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:3px;"><span>Waiter Tip</span><span>₹${order.tip}</span></div>` : ''}
        </div>
        <div style="border-top:1px solid var(--border);margin-top:8px;padding-top:8px;display:flex;justify-content:space-between;font-weight:700;font-size:0.98rem;">
          <span>Total ${order.paymentStatus === 'Paid' ? 'Paid' : 'Due'}</span><span>₹${order.total}</span>
        </div>
      </div>
    `;
    openModal('receiptModal');
  }

  $('receiptPlayBtn').addEventListener('click', () => {
    closeModal('receiptModal');
    switchTab('arcade');
  });

  // Call Waiter
  function openWaiterModal() { openModal('waiterModal'); }
  $('fabCallWaiter').addEventListener('click', openWaiterModal);
  $('heroCallWaiter').addEventListener('click', openWaiterModal);

  $('sendWaiterCallBtn').addEventListener('click', async () => {
    const reason = $('waiterReasons').querySelector('.selected').dataset.reason;
    const note = $('waiterNote').value.trim();
    const res = await fetch('/api/waiter-calls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ restaurantSlug: state.slug, table: state.table, reason, note })
    });
    if (res.ok) {
      closeModal('waiterModal');
      $('waiterNote').value = '';
      showToast(`🔔 Waiter notified for Table ${state.table} (${reason})`);
    }
  });

  // Wi-Fi Modal
  function setupWifiModal() {
    const { ssid, password, security } = state.config.wifi;
    $('wifiSsidText').textContent = ssid;
    $('wifiPassText').textContent = password;
    const wifiStr = `WIFI:T:${security};S:${ssid};P:${password};;`;
    $('wifiQrContainer').innerHTML = renderQRCodeSVG(wifiStr, 170);

    const openWifi = () => openModal('wifiModal');
    $('openWifiBtn').addEventListener('click', openWifi);
    $('heroWifi').addEventListener('click', openWifi);
    $('copyWifiBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(password);
        showToast('📶 Wi-Fi password copied!');
      } catch {
        showToast(`Password: ${password}`);
      }
    });
  }

  // Arcade & Coupon Wallet
  function setupArcade() {
    $('heroGames').addEventListener('click', () => switchTab('arcade'));
    DineGames.drawWheel();
    $('spinBtn').addEventListener('click', () => DineGames.spinWheel(claimGameCoupon));
    DineGames.initMemoryGame(claimGameCoupon);
    $('resetMemoryBtn').addEventListener('click', () => DineGames.initMemoryGame(claimGameCoupon));
    DineGames.initTrivia(claimGameCoupon);
  }

  async function loadCoupons() {
    const res = await fetch(`/api/coupons?r=${encodeURIComponent(state.slug)}&table=${encodeURIComponent(state.table)}`);
    if (res.ok) {
      state.coupons = await res.json();
      renderCouponWallet();
    }
  }

  async function claimGameCoupon(payload) {
    const res = await fetch('/api/coupons/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, restaurantSlug: state.slug, table: state.table })
    });
    if (!res.ok) return null;
    const coupon = await res.json();
    state.coupons.unshift(coupon);
    renderCouponWallet();
    showToast(`🎁 Unlocked coupon: ${coupon.code}`);
    return coupon;
  }

  function renderCouponWallet() {
    $('couponBadge').textContent = String(state.coupons.length);
    const wrap = $('couponWallet');
    wrap.innerHTML = state.coupons.map((c) => `
      <div class="coupon-card">
        <div style="font-size:0.75rem;color:var(--text-muted);">${c.game || 'Reward'}</div>
        <div style="font-weight:700;">${c.label}</div>
        <div class="coupon-code">${c.code}</div>
        <button class="chip" style="margin-top:4px;width:fit-content;" data-use-coupon="${c.code}">Use at Checkout →</button>
      </div>
    `).join('');

    wrap.querySelectorAll('[data-use-coupon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.useCoupon;
        $('couponInput').value = code;
        if (state.cart.length > 0) {
          renderCartModal();
          openModal('cartModal');
          $('applyCouponBtn').click();
        } else {
          showToast(`Coupon ${code} copied! Add food to cart to apply.`);
          switchTab('menu');
        }
      });
    });
  }

  // Live Orders
  async function loadOrders() {
    const res = await fetch(`/api/orders?r=${encodeURIComponent(state.slug)}&table=${encodeURIComponent(state.table)}`);
    state.orders = await res.json();
    renderOrders();
  }

  function renderOrders() {
    const badge = $('ordersBadge');
    if (state.orders.length > 0) {
      badge.classList.remove('hidden');
      badge.textContent = String(state.orders.length);
    } else {
      badge.classList.add('hidden');
    }

    const wrap = $('ordersList');
    if (state.orders.length === 0) {
      wrap.innerHTML = '<p style="color:var(--text-muted);">No orders placed for this table yet. Browse the menu to order!</p>';
      return;
    }

    const steps = ['Received', 'Preparing', 'Ready', 'Served'];
    wrap.innerHTML = state.orders.map((o) => {
      const curIdx = steps.indexOf(o.status);
      return `
        <div class="order-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${o.id} • ₹${o.total}</strong>
            <span class="chip">${o.paymentMethod} (${o.paymentStatus})</span>
          </div>
          <div class="status-steps">
            ${steps.map((s, idx) => `
              <div class="step ${idx < curIdx ? 'done' : idx === curIdx ? 'current' : ''}">${s}</div>
            `).join('')}
          </div>
          <div style="font-size:0.84rem;color:var(--text-muted);">
            ${o.items.map((i) => `${i.qty}× ${i.name} (${i.spice}${i.notes ? ', ' + i.notes : ''})`).join('<br/>')}
          </div>
        </div>
      `;
    }).join('');
  }

  function connectSSE() {
    const es = new EventSource('/api/events');
    es.addEventListener('order_updated', (e) => {
      const order = JSON.parse(e.data);
      if (order.table === state.table && (!order.restaurantSlug || order.restaurantSlug === state.slug)) {
        loadOrders();
        showToast(`🍽️ Order ${order.id} is now ${order.status}`);
      }
    });
    es.addEventListener('waiter_updated', (e) => {
      const call = JSON.parse(e.data);
      if (call.table === state.table && (!call.restaurantSlug || call.restaurantSlug === state.slug)) {
        showToast(`👋 Waiter update: ${call.status}`);
      }
    });
  }

  init();
})();
