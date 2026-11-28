(function () {
  let slug = 'darbar-tandoor';
  let config = null;
  let restaurants = [];
  let menu = [];

  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  async function init() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('r')) slug = params.get('r');

    await loadRestaurants();
    await loadRestaurantContext();
    await refreshAll();
    connectSSE();
    setInterval(refreshAll, 5000);
  }

  async function loadRestaurants() {
    const res = await fetch('/api/restaurants');
    restaurants = await res.json();
    const sel = $('staffRestSelect');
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
      await loadRestaurantContext();
      await refreshAll();
    };
  }

  async function loadRestaurantContext() {
    const rQuery = `r=${encodeURIComponent(slug)}`;
    const [cfgRes, menuRes] = await Promise.all([
      fetch(`/api/config?${rQuery}`),
      fetch(`/api/menu?${rQuery}`)
    ]);
    config = await cfgRes.json();
    menu = await menuRes.json();

    $('staffLogo').textContent = config.emoji || '🍽️';
    $('staffRestName').textContent = `${config.name} — Staff Command`;
    $('staffPlanBadge').textContent = `${config.plan?.name || 'DineFlow Pro'} (₹${config.plan?.fee || 999}/mo) • Key: ${config.plan?.licenseKey || 'ACTIVE'}`;
    $('staffCustLink').href = `/?r=${encodeURIComponent(slug)}&table=T-01`;

    $('toggleSvcWaiter').checked = config.services?.waiterCall !== false;
    $('toggleSvcWifi').checked = config.services?.wifiAccess !== false;
    $('toggleSvcArcade').checked = config.services?.arcadeGames !== false;

    const sel = $('qrTableSelect');
    sel.innerHTML = '';
    config.tables.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = `Table ${t}`;
      sel.appendChild(opt);
    });
    sel.onchange = () => renderTableQR(sel.value);
    renderTableQR(config.tables[0]);
    renderMenuManager();
  }

  function renderTableQR(table) {
    const targetUrl = `${window.location.origin}/?r=${encodeURIComponent(slug)}&table=${encodeURIComponent(table)}`;
    $('tableQrBox').innerHTML = QRGen.toSVG(targetUrl, 190);
    $('tableQrUrl').textContent = targetUrl;
  }

  async function refreshAll() {
    const rQuery = `r=${encodeURIComponent(slug)}`;
    const [ordersRes, callsRes] = await Promise.all([
      fetch(`/api/orders?${rQuery}`),
      fetch(`/api/waiter-calls?${rQuery}`)
    ]);
    const orders = await ordersRes.json();
    const calls = await callsRes.json();
    renderKPIs(orders, calls);
    renderCalls(calls);
    renderOrders(orders);
  }

  function renderKPIs(orders, calls) {
    const rev = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const activeOrders = orders.filter((o) => o.status !== 'Served').length;
    const openCalls = calls.filter((c) => c.status !== 'Resolved').length;
    $('kpiRevenue').textContent = `₹${rev}`;
    $('kpiActiveOrders').textContent = String(activeOrders);
    $('kpiOpenCalls').textContent = String(openCalls);
    $('kpiMenuCount').textContent = String(menu.length);
  }

  function renderCalls(calls) {
    const active = calls.filter((c) => c.status !== 'Resolved');
    $('staffCallCount').textContent = String(active.length);
    const el = $('staffCallsList');

    if (calls.length === 0) {
      el.innerHTML = '<p style="font-size:0.86rem;color:var(--text-muted);">No waiter calls yet.</p>';
      return;
    }

    el.innerHTML = calls.slice(0, 12).map((c) => `
      <div style="padding:10px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <div style="font-weight:700;font-size:0.9rem;">🪑 ${c.table} — ${c.reason}</div>
          ${c.note ? `<div style="font-size:0.8rem;color:var(--text-muted);">"${c.note}"</div>` : ''}
          <span class="status-pill status-${c.status}" style="margin-top:4px;">${c.status}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${c.status === 'Waiting' ? `<button class="btn btn-soft btn-sm" data-call-ack="${c.id}">Acknowledge</button>` : ''}
          ${c.status !== 'Resolved' ? `<button class="btn btn-success btn-sm" data-call-res="${c.id}">Resolve</button>` : ''}
        </div>
      </div>
    `).join('');

    el.querySelectorAll('[data-call-ack]').forEach((b) => {
      b.addEventListener('click', () => updateCall(b.dataset.callAck, 'Acknowledged'));
    });
    el.querySelectorAll('[data-call-res]').forEach((b) => {
      b.addEventListener('click', () => updateCall(b.dataset.callRes, 'Resolved'));
    });
  }

  async function updateCall(id, status) {
    await fetch(`/api/waiter-calls/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    refreshAll();
  }

  function renderOrders(orders) {
    const active = orders.filter((o) => o.status !== 'Served');
    $('staffOrderCount').textContent = String(active.length);
    const el = $('staffOrdersList');

    if (orders.length === 0) {
      el.innerHTML = '<p style="font-size:0.86rem;color:var(--text-muted);">No orders received yet.</p>';
      return;
    }

    const NEXT = {
      Received: 'Preparing',
      Preparing: 'Ready',
      Ready: 'Served'
    };

    el.innerHTML = orders.map((o) => {
      const nextStatus = NEXT[o.status];
      return `
        <div style="padding:12px 0;border-bottom:1px solid var(--border);">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
            <div>
              <strong>🪑 ${o.table}</strong> • <span>${o.id}</span>
              <span style="font-size:0.8rem;color:var(--text-muted);">(${new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})</span>
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <span class="status-pill status-${o.paymentStatus.split(' ')[0]}">${o.paymentMethod}: ${o.paymentStatus}</span>
              <span class="status-pill status-${o.status}">${o.status}</span>
            </div>
          </div>

          <div style="font-size:0.85rem;margin-bottom:8px;">
            ${o.items.map((i) => `
              <div>• <strong>${i.qty}× ${i.name}</strong> (${i.portion}, ${i.spice})
                ${i.addons && i.addons.length ? ` + ${i.addons.map((a) => a.name).join(', ')}` : ''}
                ${i.notes ? `<span style="color:var(--danger);font-weight:600;"> [Note: ${i.notes}]</span>` : ''}
              </div>
            `).join('')}
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <strong>Total: ₹${o.total}</strong>
            <div style="display:flex;gap:6px;">
              ${o.paymentStatus === 'Cash Pending' ? `<button class="btn btn-outline btn-sm" data-mark-paid="${o.id}">Mark Cash Paid</button>` : ''}
              ${nextStatus ? `<button class="btn btn-primary btn-sm" data-next-status="${o.id}" data-status="${nextStatus}">Mark ${nextStatus} →</button>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    el.querySelectorAll('[data-next-status]').forEach((b) => {
      b.addEventListener('click', async () => {
        await fetch(`/api/orders/${b.dataset.nextStatus}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: b.dataset.status })
        });
        refreshAll();
      });
    });

    el.querySelectorAll('[data-mark-paid]').forEach((b) => {
      b.addEventListener('click', async () => {
        await fetch(`/api/orders/${b.dataset.markPaid}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paymentStatus: 'Paid' })
        });
        refreshAll();
      });
    });
  }

  function renderMenuManager() {
    $('kpiMenuCount').textContent = String(menu.length);
    const el = $('staffMenuList');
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
        await loadRestaurantContext();
      });
    });

    el.querySelectorAll('[data-del-menu]').forEach((b) => {
      b.addEventListener('click', async () => {
        await fetch(`/api/menu/${b.dataset.delMenu}?r=${encodeURIComponent(slug)}`, { method: 'DELETE' });
        showToast('Dish removed from menu');
        await loadRestaurantContext();
      });
    });
  }

  $('addDishBtn').addEventListener('click', async () => {
    const name = $('newDishName').value.trim();
    const price = Number($('newDishPrice').value);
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
        category: $('newDishCat').value.trim() || 'Curries & Mains',
        diet: $('newDishDiet').value,
        emoji: $('newDishEmoji').value.trim() || '🍽️',
        description: $('newDishDesc').value.trim()
      })
    });
    if (res.ok) {
      $('newDishName').value = '';
      $('newDishPrice').value = '';
      $('newDishDesc').value = '';
      showToast(`Added "${name}" to menu!`);
      await loadRestaurantContext();
    }
  });

  $('saveServicesBtn').addEventListener('click', async () => {
    const res = await fetch(`/api/restaurants/${encodeURIComponent(slug)}/services`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        services: {
          waiterCall: $('toggleSvcWaiter').checked,
          wifiAccess: $('toggleSvcWifi').checked,
          arcadeGames: $('toggleSvcArcade').checked
        }
      })
    });
    if (res.ok) {
      showToast('Restaurant services updated!');
    }
  });

  function connectSSE() {
    const es = new EventSource('/api/events');
    es.addEventListener('order_created', (ev) => {
      const o = JSON.parse(ev.data);
      if (!o.restaurantSlug || o.restaurantSlug === slug) {
        showToast(`New Order ${o.id} from Table ${o.table}!`);
        refreshAll();
      }
    });
    es.addEventListener('order_updated', refreshAll);
    es.addEventListener('waiter_called', (ev) => {
      const c = JSON.parse(ev.data);
      if (!c.restaurantSlug || c.restaurantSlug === slug) {
        showToast(`🔔 Table ${c.table} called waiter: ${c.reason}`);
        refreshAll();
      }
    });
    es.addEventListener('waiter_updated', refreshAll);
    es.addEventListener('restaurant_onboarded', () => loadRestaurants());
  }

  init();
})();
