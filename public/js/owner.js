(function () {
  const $ = (id) => document.getElementById(id);
  let slug = 'darbar-tandoor';
  let restaurants = [];
  let config = null;
  let menu = [];
  const starterMenu = [];
  let paymentMethod = 'UPI';

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 3000);
  }

  document.querySelectorAll('[data-otab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-otab]').forEach((b) => b.classList.toggle('active', b === btn));
      $('otab-manage').classList.toggle('hidden', btn.dataset.otab !== 'manage');
      $('otab-onboard').classList.toggle('hidden', btn.dataset.otab !== 'onboard');
    });
  });

  let selectedPlanName = 'DineFlow Pro';
  let selectedPlanFee = 999;

  async function init() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('r')) slug = params.get('r');
    if (params.get('plan')) selectedPlanName = params.get('plan');
    if (params.get('fee')) selectedPlanFee = Number(params.get('fee')) || 999;
    if (params.get('tab') === 'onboard' || window.location.pathname === '/partners' || window.location.pathname === '/onboard') {
      document.querySelector('[data-otab="onboard"]').click();
    }
    const payBtn = $('payOnboardBtn');
    if (payBtn) payBtn.textContent = `Pay ₹${selectedPlanFee}/mo (${selectedPlanName}) & Launch →`;

    renderMemUpiQr();
    renderStarterMenu();
    await loadRestaurants();
    await loadOwnerContext();
  }

  async function loadRestaurants() {
    const res = await fetch('/api/restaurants');
    restaurants = await res.json();

    const sel = $('ownerRestSelect');
    sel.innerHTML = restaurants.map((r) => `<option value="${r.slug}">${r.emoji} ${r.name}</option>`).join('');
    if (restaurants.some((r) => r.slug === slug)) {
      sel.value = slug;
    } else if (restaurants.length > 0) {
      slug = restaurants[0].slug;
      sel.value = slug;
    }
    sel.onchange = async () => {
      slug = sel.value;
      const u = new URL(window.location.href);
      u.searchParams.set('r', slug);
      window.history.replaceState({}, '', u);
      await loadOwnerContext();
    };

    $('partnerCount').textContent = String(restaurants.length);
    $('partnersList').innerHTML = restaurants.map((r) => `
      <div style="padding:12px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div>
          <div style="font-weight:700;">${r.emoji} ${r.name} <span class="status-pill status-Paid" style="margin-left:4px;">₹${r.plan.fee}/mo</span></div>
          <div style="font-size:0.78rem;color:var(--text-muted);">${r.city} • ${r.menuCount} dishes • ${r.tableCount} tables</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <a class="btn btn-soft btn-sm" style="text-decoration:none;" href="/?r=${encodeURIComponent(r.slug)}&table=T-01" target="_blank">Customer</a>
          <a class="btn btn-outline btn-sm" style="text-decoration:none;" href="/staff?r=${encodeURIComponent(r.slug)}" target="_blank">Staff</a>
          <a class="btn btn-primary btn-sm" style="text-decoration:none;" href="/owner?r=${encodeURIComponent(r.slug)}">Owner</a>
        </div>
      </div>
    `).join('');
  }

  async function loadOwnerContext() {
    const rQuery = `r=${encodeURIComponent(slug)}`;
    const [cfgRes, menuRes, ordersRes] = await Promise.all([
      fetch(`/api/config?${rQuery}`),
      fetch(`/api/menu?${rQuery}`),
      fetch(`/api/orders?${rQuery}`)
    ]);
    config = await cfgRes.json();
    menu = await menuRes.json();
    const orders = await ordersRes.json();

    $('ownerLogo').textContent = config.emoji || '👑';
    $('ownerTitle').textContent = `${config.name} — Owner Portal`;
    $('ownerSub').textContent = `${config.plan?.name || 'DineFlow Pro'} • Key: ${config.plan?.licenseKey || 'ACTIVE'}`;
    $('linksRestName').textContent = config.name;

    const origin = window.location.origin;
    const custUrl = `${origin}/?r=${encodeURIComponent(slug)}&table=T-01`;
    const staffUrl = `${origin}/staff?r=${encodeURIComponent(slug)}`;
    const ownerUrl = `${origin}/owner?r=${encodeURIComponent(slug)}`;

    $('linkCustomerText').textContent = custUrl;
    $('linkCustomerOpen').href = custUrl;
    $('linkStaffText').textContent = staffUrl;
    $('linkStaffOpen').href = staffUrl;
    $('linkOwnerText').textContent = ownerUrl;

    $('copyCustomerBtn').onclick = () => copyLink(custUrl, 'Customer link');
    $('copyStaffBtn').onclick = () => copyLink(staffUrl, 'Staff link');
    $('copyOwnerBtn').onclick = () => copyLink(ownerUrl, 'Owner link');

    const rev = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    $('oKpiRevenue').textContent = `₹${rev}`;
    $('oKpiOrders').textContent = String(orders.length);
    $('oKpiMenu').textContent = String(menu.length);
    const planStatus = config.plan?.status || 'Active';
    $('oKpiPlan').textContent = `₹${config.plan?.fee || 999} / month`;
    $('oKpiLicense').textContent = `${planStatus} • ${config.plan?.licenseKey || 'ACTIVE'}`;
    $('oMembershipInfo').textContent = planStatus === 'Cancelled'
      ? `Status: Cancelled • ₹999/month plan cancelled on ${new Date(config.plan.cancelledAt).toLocaleDateString()}.`
      : `Status: Active • Billed monthly at ₹999/month (License: ${config.plan?.licenseKey || 'ACTIVE'}). Cancel anytime.`;
    $('oCancelMembershipBtn').disabled = planStatus === 'Cancelled';
    $('oCancelMembershipBtn').textContent = planStatus === 'Cancelled' ? 'Membership Cancelled' : 'Cancel Membership';

    $('oSvcWaiter').checked = config.services?.waiterCall !== false;
    $('oSvcWifi').checked = config.services?.wifiAccess !== false;
    $('oSvcArcade').checked = config.services?.arcadeGames !== false;
    $('oWifiSsid').value = config.wifi?.ssid || '';
    $('oWifiPass').value = config.wifi?.password || '';
    $('oUpiVpa').value = config.upi?.vpa || '';

    renderMenuManager();
  }

  async function copyLink(url, label) {
    try {
      await navigator.clipboard.writeText(url);
      showToast(`${label} copied!`);
    } catch {
      showToast(url);
    }
  }

  function renderMenuManager() {
    const el = $('oMenuList');
    if (menu.length === 0) {
      el.innerHTML = '<p style="font-size:0.84rem;color:var(--text-muted);">No dishes yet. Add your first dish above!</p>';
      return;
    }
    el.innerHTML = menu.map((m) => `
      <div style="padding:8px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div>
          <span style="font-weight:700;font-size:0.88rem;">${m.emoji} ${m.name}</span>
          <span style="font-size:0.78rem;color:var(--text-muted);"> • ₹${m.price} • ${m.category}</span>
          ${m.available === false ? '<span class="status-pill status-Waiting" style="margin-left:4px;">Sold Out</span>' : ''}
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-outline btn-sm" data-toggle-avail="${m.id}" data-avail="${m.available !== false}">${m.available === false ? 'Mark Available' : 'Sold Out'}</button>
          <button class="btn btn-sm" style="background:var(--red-soft);color:#f87171;" data-del-menu="${m.id}">Delete</button>
        </div>
      </div>
    `).join('');

    el.querySelectorAll('[data-toggle-avail]').forEach((b) => {
      b.addEventListener('click', async () => {
        const nextAvail = b.dataset.avail !== 'true';
        await fetch(`/api/menu/${b.dataset.toggleAvail}?r=${encodeURIComponent(slug)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ available: nextAvail })
        });
        await loadOwnerContext();
      });
    });

    el.querySelectorAll('[data-del-menu]').forEach((b) => {
      b.addEventListener('click', async () => {
        await fetch(`/api/menu/${b.dataset.delMenu}?r=${encodeURIComponent(slug)}`, { method: 'DELETE' });
        showToast('Dish removed from menu');
        await loadOwnerContext();
      });
    });
  }

  $('oAddDishBtn').addEventListener('click', async () => {
    const name = $('oDishName').value.trim();
    const price = Number($('oDishPrice').value);
    if (!name || !price || price < 10) {
      showToast('Enter a valid dish name and price (₹10+).');
      return;
    }
    const res = await fetch(`/api/menu?r=${encodeURIComponent(slug)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        price,
        category: $('oDishCat').value.trim() || 'Curries & Mains',
        diet: $('oDishDiet').value,
        emoji: $('oDishEmoji').value.trim() || '🍽️',
        description: $('oDishDesc').value.trim()
      })
    });
    if (res.ok) {
      $('oDishName').value = '';
      $('oDishPrice').value = '';
      $('oDishDesc').value = '';
      showToast(`Added "${name}" to menu!`);
      await loadOwnerContext();
    }
  });

  $('oSaveSettingsBtn').addEventListener('click', async () => {
    const res = await fetch(`/api/restaurants/${encodeURIComponent(slug)}/services`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        services: {
          waiterCall: $('oSvcWaiter').checked,
          wifiAccess: $('oSvcWifi').checked,
          arcadeGames: $('oSvcArcade').checked
        },
        wifi: {
          ssid: $('oWifiSsid').value.trim(),
          password: $('oWifiPass').value.trim()
        },
        upiVpa: $('oUpiVpa').value.trim()
      })
    });
    if (res.ok) {
      showToast('Services, Wi-Fi & UPI settings saved!');
    }
  });

  $('oCancelMembershipBtn').addEventListener('click', async () => {
    if (!confirm(`Cancel the ₹999/month membership for ${config.name}?`)) return;
    const res = await fetch(`/api/restaurants/${encodeURIComponent(slug)}/cancel-membership`, {
      method: 'PATCH'
    });
    if (res.ok) {
      showToast('Monthly membership cancelled.');
      await loadRestaurants();
      await loadOwnerContext();
    }
  });

  $('oDeleteRestBtn').addEventListener('click', async () => {
    if (!confirm(`Permanently delete ${config.name} and all its menu/orders?`)) return;
    const res = await fetch(`/api/restaurants/${encodeURIComponent(slug)}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Could not delete restaurant.');
      return;
    }
    showToast('Restaurant deleted.');
    slug = 'darbar-tandoor';
    await loadRestaurants();
    await loadOwnerContext();
  });

  // Onboarding Tab
  function renderMemUpiQr() {
    const uri = `upi://pay?pa=dineflow.saas@okicici&pn=DineFlow%20QR%20SaaS&am=${selectedPlanFee}&cu=INR&tn=${encodeURIComponent(selectedPlanName)}`;
    $('memUpiQr').innerHTML = renderQRCodeSVG(uri, 140);
  }

  function renderStarterMenu() {
    const el = $('starterMenuList');
    if (starterMenu.length === 0) {
      el.textContent = 'No custom dishes added yet (a House Special Thali starter will be included).';
      return;
    }
    el.innerHTML = starterMenu.map((d, i) => `
      <div class="addon-row">
        <span>${d.emoji} <strong>${d.name}</strong> • ₹${d.price} (${d.diet})</span>
        <button type="button" style="color:var(--red);font-size:0.78rem;" data-del-dish="${i}">Remove</button>
      </div>
    `).join('');
    el.querySelectorAll('[data-del-dish]').forEach((b) => {
      b.addEventListener('click', () => {
        starterMenu.splice(Number(b.dataset.delDish), 1);
        renderStarterMenu();
      });
    });
  }

  $('addStarterDishBtn').addEventListener('click', () => {
    const name = $('sDishName').value.trim();
    const price = Number($('sDishPrice').value);
    const diet = $('sDishDiet').value;
    if (!name || !price || price < 10) {
      showToast('Enter a valid dish name and price (₹10+).');
      return;
    }
    starterMenu.push({
      name,
      price,
      diet,
      category: 'Signature Dishes',
      emoji: diet === 'Non-Veg' ? '🍗' : diet === 'Vegan' ? '🥗' : '🍛',
      prepTime: '15 min'
    });
    $('sDishName').value = '';
    $('sDishPrice').value = '';
    renderStarterMenu();
  });

  $('memPayMethods').querySelectorAll('.option-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('memPayMethods').querySelectorAll('.option-pill').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      paymentMethod = btn.dataset.method;
      $('memPanelUPI').classList.toggle('hidden', paymentMethod !== 'UPI');
      $('memPanelCard').classList.toggle('hidden', paymentMethod !== 'Card');
      $('memPanelNetBanking').classList.toggle('hidden', paymentMethod !== 'NetBanking');
    });
  });

  $('payOnboardBtn').addEventListener('click', async () => {
    const name = $('pName').value.trim();
    if (!name) {
      showToast('Please enter your restaurant name.');
      return;
    }
    if (paymentMethod === 'Card' && $('memCardNum').value.replace(/\s+/g, '').length < 12) {
      showToast('Please enter a valid card number.');
      return;
    }

    const res = await fetch('/api/restaurants/onboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        tagline: $('pTagline').value.trim(),
        emoji: $('pEmoji').value,
        ownerName: $('pOwner').value.trim(),
        city: $('pCity').value.trim(),
        tableCount: Number($('pTables').value) || 10,
        upiVpa: $('pUpi').value.trim(),
        wifiSsid: $('pWifiSsid').value.trim(),
        wifiPassword: $('pWifiPass').value.trim(),
        menu: starterMenu,
        planName: selectedPlanName,
        planFee: selectedPlanFee,
        paymentMethod
      })
    });

    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Onboarding failed.');
      return;
    }

    $('activationCard').classList.remove('hidden');
    const custUrl = `/?r=${encodeURIComponent(data.slug)}&table=T-01`;
    const staffUrl = `/staff?r=${encodeURIComponent(data.slug)}`;
    const ownerUrl = `/owner?r=${encodeURIComponent(data.slug)}`;
    $('activationDetails').innerHTML = `
      <p style="margin-bottom:8px;"><strong>${data.emoji} ${data.name}</strong> is now live on DineFlow Pro!</p>
      <div style="background:var(--surface-2);padding:10px;border-radius:10px;margin-bottom:10px;font-family:monospace;font-size:0.8rem;">
        License Key: <strong>${data.plan.licenseKey}</strong><br/>
        Plan Paid: ₹${data.plan.fee} (${data.plan.paymentMethod} • ${data.plan.paymentRef})
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn btn-primary btn-sm" style="text-decoration:none;" href="${custUrl}" target="_blank">🍽️ Customer Link</a>
        <a class="btn btn-success btn-sm" style="text-decoration:none;" href="${staffUrl}" target="_blank">🧑‍🍳 Staff Link</a>
        <a class="btn btn-outline btn-sm" style="text-decoration:none;" href="${ownerUrl}">👑 Owner Link</a>
      </div>
    `;

    slug = data.slug;
    showToast(`🎉 ${data.name} activated!`);
    await loadRestaurants();
    await loadOwnerContext();
  });

  init();
})();
