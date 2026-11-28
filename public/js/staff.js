(function () {
  let slug = 'darbar-tandoor';
  let config = null;
  let restaurants = [];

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
    const cfgRes = await fetch(`/api/config?r=${encodeURIComponent(slug)}`);
    config = await cfgRes.json();

    $('staffLogo').textContent = config.emoji || '🍽️';
    $('staffRestName').textContent = `${config.name} — Staff & Kitchen`;
    document.title = `${config.name} — Staff & Kitchen`;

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
    renderCalls(calls);
    renderOrders(orders);
  }

  function renderCalls(calls) {
    const active = calls.filter((c) => c.status !== 'Resolved');
    $('staffCallCount').textContent = String(active.length);
    const el = $('staffCallsList');

    if (calls.length === 0) {
      el.innerHTML = '<p style="font-size:0.86rem;color:var(--text-muted);">No waiter calls yet.</p>';
      return;
    }

    el.innerHTML = calls.slice(0, 15).map((c) => `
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
