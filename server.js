const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;
const IS_VERCEL = Boolean(process.env.VERCEL);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const SEED_STORE_PATH = path.join(DATA_DIR, 'store.json');
const STORE_PATH = IS_VERCEL ? '/tmp/dineflow-store.json' : SEED_STORE_PATH;

const RESTAURANT_CONFIG = {
  name: 'Darbar & Tandoor',
  tagline: 'Royal Indian Kitchen & Chai Bar',
  wifi: {
    ssid: 'DarbarGuest_5G',
    password: 'MasalaChai2026',
    security: 'WPA'
  },
  upi: {
    vpa: 'darbartandoor@okicici',
    merchantName: 'Darbar & Tandoor'
  },
  tables: Array.from({ length: 12 }, (_, i) => `T-${String(i + 1).padStart(2, '0')}`),
  taxRate: 0.05 // 5% GST
};

const MENU_ITEMS = [
  {
    id: 'm1',
    name: 'Dahi Puri Chaat',
    category: 'Chaat & Starters',
    price: 180,
    diet: 'Veg',
    special: false,
    prepTime: '8 min',
    emoji: '🥟',
    description: 'Crisp hollow puris stuffed with spiced potatoes, chilled sweet yogurt, tamarind & mint-coriander chutneys.',
    addons: [
      { id: 'a1', name: 'Extra Sev & Pomegranate', price: 30 },
      { id: 'a2', name: 'Extra Sweet Yogurt', price: 35 }
    ]
  },
  {
    id: 'm2',
    name: 'Samosa Chaat Platter',
    category: 'Chaat & Starters',
    price: 190,
    diet: 'Vegan',
    special: false,
    prepTime: '10 min',
    emoji: '🥙',
    description: 'Crushed Punjabi samosas topped with tangy chana masala, tamarind glaze, red onions & fresh coriander.',
    addons: [
      { id: 'a1', name: 'Extra Sev & Pomegranate', price: 30 },
      { id: 'a3', name: 'Mint Chutney Bowl', price: 25 }
    ]
  },
  {
    id: 'm3',
    name: 'Smoked Paneer Tikka',
    category: 'Tandoor & Kebabs',
    price: 320,
    diet: 'Veg',
    special: true,
    prepTime: '14 min',
    emoji: '🍢',
    description: 'Char-grilled cottage cheese marinated in hung curd, Kashmiri chili, and kasuri methi with mint chutney.',
    addons: [
      { id: 'a3', name: 'Extra Mint Chutney', price: 25 },
      { id: 'a4', name: 'Amul Butter Glaze', price: 45 }
    ]
  },
  {
    id: 'm4',
    name: 'Murgh Malai Kebab',
    category: 'Tandoor & Kebabs',
    price: 380,
    diet: 'Non-Veg',
    special: true,
    prepTime: '16 min',
    emoji: '🍗',
    description: 'Succulent chicken morsels marinated in cashew cream, green cardamom, white pepper & roasted in the tandoor.',
    addons: [
      { id: 'a3', name: 'Extra Mint Chutney', price: 25 },
      { id: 'a5', name: 'Lachha Onion Salad', price: 40 }
    ]
  },
  {
    id: 'm5',
    name: 'Old Delhi Butter Chicken',
    category: 'Curries & Mains',
    price: 460,
    diet: 'Non-Veg',
    special: true,
    prepTime: '18 min',
    emoji: '🍛',
    description: 'Tandoori chicken tikka simmered in velvety San Marzano tomato-butter gravy finished with cream & kasuri methi.',
    addons: [
      { id: 'a6', name: 'Garlic Butter Naan', price: 65 },
      { id: 'a7', name: 'Jeera Rice Bowl', price: 120 }
    ]
  },
  {
    id: 'm6',
    name: 'Paneer Butter Masala',
    category: 'Curries & Mains',
    price: 380,
    diet: 'Veg',
    special: false,
    prepTime: '15 min',
    emoji: '🧈',
    description: 'Soft malai paneer cubes cooked in rich spiced tomato-cashew makhani sauce with a swirl of fresh cream.',
    addons: [
      { id: 'a6', name: 'Garlic Butter Naan', price: 65 },
      { id: 'a8', name: 'Extra Paneer Cubes', price: 85 }
    ]
  },
  {
    id: 'm7',
    name: 'Slow-Simmered Dal Makhani',
    category: 'Curries & Mains',
    price: 340,
    diet: 'Veg',
    special: true,
    prepTime: '15 min',
    emoji: '🍲',
    description: '24-hour slow-cooked whole black urad lentils finished with white butter, ginger juliennes & cream.',
    addons: [
      { id: 'a6', name: 'Garlic Butter Naan', price: 65 },
      { id: 'a9', name: 'Desi Ghee Tadka', price: 45 }
    ]
  },
  {
    id: 'm8',
    name: 'Amritsari Chana Masala',
    category: 'Curries & Mains',
    price: 290,
    diet: 'Vegan',
    special: false,
    prepTime: '14 min',
    emoji: '🫘',
    description: 'Slow-braised chickpeas in roasted anardana, black cardamom, and ginger-tea masala.',
    addons: [
      { id: 'a10', name: 'Tandoori Roti (2 pcs)', price: 70 },
      { id: 'a7', name: 'Jeera Rice Bowl', price: 120 }
    ]
  },
  {
    id: 'm9',
    name: 'Hyderabadi Chicken Dum Biryani',
    category: 'Biryani & Breads',
    price: 440,
    diet: 'Non-Veg',
    special: true,
    prepTime: '20 min',
    emoji: '🍚',
    description: 'Long-grain aged basmati rice layered with saffron-marinated chicken, caramelized onions & mint, served with raita.',
    addons: [
      { id: 'a11', name: 'Extra Boondi Raita', price: 45 },
      { id: 'a12', name: 'Mirchi Ka Salan', price: 55 }
    ]
  },
  {
    id: 'm10',
    name: 'Subz Dum Biryani',
    category: 'Biryani & Breads',
    price: 360,
    diet: 'Vegan',
    special: false,
    prepTime: '18 min',
    emoji: '🌿',
    description: 'Fragrant basmati rice slow-steamed with seasonal vegetables, rose water, saffron & whole garam masala.',
    addons: [
      { id: 'a12', name: 'Mirchi Ka Salan', price: 55 },
      { id: 'a13', name: 'Roasted Papad & Pickle', price: 35 }
    ]
  },
  {
    id: 'm11',
    name: 'Garlic Butter Naan Basket',
    category: 'Biryani & Breads',
    price: 130,
    diet: 'Veg',
    special: false,
    prepTime: '8 min',
    emoji: '🫓',
    description: 'Two blistered tandoori naans brushed with roasted garlic, fresh coriander & salted butter.',
    addons: [
      { id: 'a14', name: 'Stuffed Cheese Upgrade', price: 60 }
    ]
  },
  {
    id: 'm12',
    name: 'Kesar Mango Lassi',
    category: 'Beverages',
    price: 160,
    diet: 'Veg',
    special: true,
    prepTime: '5 min',
    emoji: '🥭',
    description: 'Chilled Alphonso mango & churned dahi smoothie topped with Kashmiri saffron strands and crushed pistachios.',
    addons: [
      { id: 'a15', name: 'Extra Pistachio & Almond', price: 40 }
    ]
  },
  {
    id: 'm13',
    name: 'Kulhad Masala Chai',
    category: 'Beverages',
    price: 90,
    diet: 'Veg',
    special: false,
    prepTime: '6 min',
    emoji: '🫖',
    description: 'Assam CTC tea simmered with crushed ginger, green cardamom, cloves & milk, served in an earthen clay cup.',
    addons: [
      { id: 'a16', name: 'Bun Maska Side', price: 65 }
    ]
  },
  {
    id: 'm14',
    name: 'Fresh Nimbu Shikanji',
    category: 'Beverages',
    price: 110,
    diet: 'Vegan',
    special: false,
    prepTime: '4 min',
    emoji: '🍋',
    description: 'Sparkling lime cooler spiced with roasted cumin, black salt, mint leaves & jaggery syrup.',
    addons: [
      { id: 'a17', name: 'Sabja (Basil) Seeds', price: 25 }
    ]
  },
  {
    id: 'm15',
    name: 'Warm Gulab Jamun with Rabri',
    category: 'Desserts',
    price: 180,
    diet: 'Veg',
    special: true,
    prepTime: '8 min',
    emoji: '🍮',
    description: 'Melt-in-mouth khoya dumplings soaked in warm cardamom-rose syrup, served over chilled saffron rabri.',
    addons: [
      { id: 'a18', name: 'Vanilla Bean Ice Cream Scoop', price: 65 }
    ]
  },
  {
    id: 'm16',
    name: 'Kesar Pista Matka Kulfi',
    category: 'Desserts',
    price: 170,
    diet: 'Veg',
    special: false,
    prepTime: '5 min',
    emoji: '🍨',
    description: 'Traditional slow-reduced milk kulfi infused with saffron, green cardamom & roasted Iranian pistachios.',
    addons: [
      { id: 'a19', name: 'Falooda Sev Topping', price: 45 }
    ]
  }
];

function ensureStore() {
  if (!IS_VERCEL && !fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    if (IS_VERCEL && fs.existsSync(SEED_STORE_PATH)) {
      fs.copyFileSync(SEED_STORE_PATH, STORE_PATH);
      return;
    }
    const initial = {
      orders: [],
      waiterCalls: [],
      coupons: [
        { code: 'WELCOME10', discountPercent: 10, flatDiscount: 0, label: '10% Welcome Discount', table: 'ALL', used: false }
      ]
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2));
  }
}

function readStore() {
  ensureStore();
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  } catch {
    return { orders: [], waiterCalls: [], coupons: [] };
  }
}

function writeStore(data) {
  ensureStore();
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2));
}

// SSE clients
const sseClients = new Set();

function broadcastEvent(event, payload) {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch {
      sseClients.delete(res);
    }
  }
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache'
  });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
      if (body.length > 1e6) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function serveStatic(req, res, pathname) {
  let target = pathname === '/' ? '/index.html' : pathname;
  if (target === '/staff') target = '/staff.html';

  const safePath = path.normalize(target).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not Found');
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

async function requestHandler(req, res) {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;
  const method = req.method;

  // SSE stream
  if (method === 'GET' && pathname === '/api/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });
    res.write('event: connected\ndata: {"ok":true}\n\n');
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    return;
  }

  // Config & Menu
  if (method === 'GET' && pathname === '/api/config') {
    return sendJson(res, 200, RESTAURANT_CONFIG);
  }

  if (method === 'GET' && pathname === '/api/menu') {
    return sendJson(res, 200, MENU_ITEMS);
  }

  // Orders
  if (method === 'GET' && pathname === '/api/orders') {
    const store = readStore();
    const table = parsed.query.table;
    const orders = table
      ? store.orders.filter((o) => o.table === table)
      : store.orders;
    return sendJson(res, 200, orders);
  }

  if (method === 'POST' && pathname === '/api/orders') {
    try {
      const body = await parseBody(req);
      if (!body.table || !Array.isArray(body.items) || body.items.length === 0) {
        return sendJson(res, 400, { error: 'Table and at least one item are required.' });
      }

      const store = readStore();
      const orderId = `ORD-${Date.now().toString().slice(-6)}`;
      const subtotal = Number(body.subtotal) || 0;
      let discount = 0;

      if (body.couponCode) {
        const coupon = store.coupons.find(
          (c) => c.code.toUpperCase() === String(body.couponCode).toUpperCase() && !c.used
        );
        if (coupon) {
          discount = coupon.flatDiscount > 0
            ? Math.min(coupon.flatDiscount, subtotal)
            : Math.round((subtotal * coupon.discountPercent) / 100);
          if (coupon.table !== 'ALL') {
            coupon.used = true;
          }
        }
      }

      const taxable = Math.max(0, subtotal - discount);
      const tax = Math.round(taxable * RESTAURANT_CONFIG.taxRate);
      const tip = Number(body.tip) || 0;
      const total = taxable + tax + tip;

      const paymentMethod = body.paymentMethod || 'UPI';
      const paymentStatus = paymentMethod === 'Cash' ? 'Cash Pending' : 'Paid';

      const newOrder = {
        id: orderId,
        table: body.table,
        customerName: body.customerName || 'Guest',
        items: body.items,
        subtotal,
        discount,
        couponCode: body.couponCode || null,
        tax,
        tip,
        total,
        paymentMethod,
        paymentStatus,
        paymentRef: paymentStatus === 'Paid' ? `TXN-${Math.random().toString(36).substring(2, 8).toUpperCase()}` : null,
        status: 'Received',
        createdAt: new Date().toISOString()
      };

      store.orders.unshift(newOrder);
      writeStore(store);
      broadcastEvent('order_created', newOrder);
      return sendJson(res, 201, newOrder);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (method === 'PATCH' && pathname.startsWith('/api/orders/')) {
    try {
      const id = pathname.split('/').pop();
      const body = await parseBody(req);
      const store = readStore();
      const order = store.orders.find((o) => o.id === id);
      if (!order) return sendJson(res, 404, { error: 'Order not found' });

      if (body.status) order.status = body.status;
      if (body.paymentStatus) order.paymentStatus = body.paymentStatus;
      order.updatedAt = new Date().toISOString();

      writeStore(store);
      broadcastEvent('order_updated', order);
      return sendJson(res, 200, order);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Waiter Calls
  if (method === 'GET' && pathname === '/api/waiter-calls') {
    const store = readStore();
    const table = parsed.query.table;
    const calls = table
      ? store.waiterCalls.filter((c) => c.table === table)
      : store.waiterCalls;
    return sendJson(res, 200, calls);
  }

  if (method === 'POST' && pathname === '/api/waiter-calls') {
    try {
      const body = await parseBody(req);
      if (!body.table) return sendJson(res, 400, { error: 'Table is required' });

      const store = readStore();
      const call = {
        id: `CALL-${Date.now().toString().slice(-5)}`,
        table: body.table,
        reason: body.reason || 'Need Assistance',
        note: body.note || '',
        status: 'Waiting',
        createdAt: new Date().toISOString()
      };

      store.waiterCalls.unshift(call);
      writeStore(store);
      broadcastEvent('waiter_called', call);
      return sendJson(res, 201, call);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (method === 'PATCH' && pathname.startsWith('/api/waiter-calls/')) {
    try {
      const id = pathname.split('/').pop();
      const body = await parseBody(req);
      const store = readStore();
      const call = store.waiterCalls.find((c) => c.id === id);
      if (!call) return sendJson(res, 404, { error: 'Call not found' });

      if (body.status) call.status = body.status;
      call.updatedAt = new Date().toISOString();
      writeStore(store);
      broadcastEvent('waiter_updated', call);
      return sendJson(res, 200, call);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Coupons
  if (method === 'GET' && pathname === '/api/coupons') {
    const store = readStore();
    const table = parsed.query.table;
    const coupons = store.coupons.filter(
      (c) => !c.used && (!table || c.table === 'ALL' || c.table === table)
    );
    return sendJson(res, 200, coupons);
  }

  if (method === 'POST' && pathname === '/api/coupons/claim') {
    try {
      const body = await parseBody(req);
      const store = readStore();
      const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      const code = `${(body.prefix || 'WIN')}${suffix}`;
      const coupon = {
        code,
        discountPercent: Number(body.discountPercent) || 0,
        flatDiscount: Number(body.flatDiscount) || 0,
        label: body.label || 'Game Reward Coupon',
        game: body.game || 'Arcade',
        table: body.table || 'T-01',
        used: false,
        createdAt: new Date().toISOString()
      };
      store.coupons.unshift(coupon);
      writeStore(store);
      return sendJson(res, 201, coupon);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (method === 'POST' && pathname === '/api/coupons/validate') {
    try {
      const body = await parseBody(req);
      const store = readStore();
      const code = String(body.code || '').trim().toUpperCase();
      const subtotal = Number(body.subtotal) || 0;
      const coupon = store.coupons.find((c) => c.code.toUpperCase() === code && !c.used);

      if (!coupon) {
        return sendJson(res, 404, { valid: false, error: 'Invalid or already used coupon code.' });
      }

      const discountAmount = coupon.flatDiscount > 0
        ? Math.min(coupon.flatDiscount, subtotal)
        : Math.round((subtotal * coupon.discountPercent) / 100);

      return sendJson(res, 200, {
        valid: true,
        coupon,
        discountAmount
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Static files
  if (method === 'GET') {
    return serveStatic(req, res, pathname);
  }

  res.writeHead(404);
  res.end('Not Found');
}

module.exports = requestHandler;

if (require.main === module) {
  ensureStore();
  const server = http.createServer(requestHandler);
  server.listen(PORT, () => {
    console.log(`DineFlow QR Server running at http://localhost:${PORT}`);
    console.log(`Customer Table View: http://localhost:${PORT}/?table=T-01`);
    console.log(`Waiter & Kitchen Staff Dashboard: http://localhost:${PORT}/staff`);
  });
}
