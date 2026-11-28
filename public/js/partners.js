(function () {
  const $ = (id) => document.getElementById(id);
  const starterMenu = [];
  let paymentMethod = 'UPI';

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 3000);
  }

  function renderMemUpiQr() {
    const uri = 'upi://pay?pa=dineflow.saas@okicici&pn=DineFlow%20QR%20SaaS&am=999&cu=INR&tn=DineFlow%20Pro%20Membership';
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
        services: {
          waiterCall: $('svcWaiter').checked,
          wifiAccess: $('svcWifi').checked,
          arcadeGames: $('svcArcade').checked
        },
        menu: starterMenu,
        planFee: 999,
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
    $('activationDetails').innerHTML = `
      <p style="margin-bottom:8px;"><strong>${data.emoji} ${data.name}</strong> is now live on DineFlow Pro!</p>
      <div style="background:var(--surface-2);padding:10px;border-radius:10px;margin-bottom:10px;font-family:monospace;font-size:0.8rem;">
        License Key: <strong>${data.plan.licenseKey}</strong><br/>
        Plan Paid: ₹${data.plan.fee} (${data.plan.paymentMethod} • ${data.plan.paymentRef})
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn btn-primary btn-sm" style="text-decoration:none;" href="${custUrl}">🍽️ Open Customer Menu</a>
        <a class="btn btn-outline btn-sm" style="text-decoration:none;" href="${staffUrl}">🧑‍🍳 Open Staff &amp; Menu Manager</a>
      </div>
    `;

    showToast(`🎉 ${data.name} activated!`);
    loadPartners();
  });

  async function loadPartners() {
    const res = await fetch('/api/restaurants');
    const list = await res.json();
    $('partnerCount').textContent = String(list.length);
    $('partnersList').innerHTML = list.map((r) => `
      <div style="padding:12px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div>
          <div style="font-weight:700;">${r.emoji} ${r.name} <span class="status-pill status-Paid" style="margin-left:4px;">${r.plan.name} • ₹${r.plan.fee}</span></div>
          <div style="font-size:0.78rem;color:var(--text-muted);">${r.city} • ${r.menuCount} dishes • ${r.tableCount} tables</div>
        </div>
        <div style="display:flex;gap:6px;">
          <a class="btn btn-soft btn-sm" style="text-decoration:none;" href="/?r=${encodeURIComponent(r.slug)}&table=T-01">Menu</a>
          <a class="btn btn-outline btn-sm" style="text-decoration:none;" href="/staff?r=${encodeURIComponent(r.slug)}">Staff</a>
        </div>
      </div>
    `).join('');
  }

  renderMemUpiQr();
  renderStarterMenu();
  loadPartners();
})();
