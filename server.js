const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;
const IS_VERCEL = Boolean(process.env.VERCEL);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const SEED_STORE_PATH = path.join(DATA_DIR, 'store.json');
const STORE_PATH = IS_VERCEL ? path.join(os.tmpdir(), 'dineflow-store.json') : SEED_STORE_PATH;

const DEFAULT_SLUG = 'darbar-tandoor';

const DEFAULT_INDIAN_MENU = [
  {
    id: 'm1',
    name: 'Dahi Puri Chaat',
    category: 'Chaat & Starters',
    price: 180,
    diet: 'Veg',
    special: false,
    available: true,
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
    available: true,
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
    available: true,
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
    available: true,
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
    available: true,
    prepTime: '18 min',
    emoji: '🍛',
    description: 'Tandoori chicken tikka simmered in velvety tomato-butter gravy finished with cream & kasuri methi.',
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
    available: true,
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
    available: true,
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
    available: true,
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
    available: true,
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
    available: true,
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
    available: true,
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
    available: true,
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
    available: true,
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
    available: true,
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
    available: true,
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
    available: true,
    prepTime: '5 min',
    emoji: '🍨',
    description: 'Traditional slow-reduced milk kulfi infused with saffron, green cardamom & roasted Iranian pistachios.',
    addons: [
      { id: 'a19', name: 'Falooda Sev Topping', price: 45 }
    ]
  }
];

const DEFAULT_RESTAURANT = {
  slug: DEFAULT_SLUG,
  name: 'Darbar & Tandoor',
  tagline: 'Royal Indian Kitchen & Chai Bar',
  emoji: '🪔',
  city: 'New Delhi',
  ownerName: 'Darbar Hospitality',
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
  taxRate: 0.05,
  services: {
    waiterCall: true,
    wifiAccess: true,
    arcadeGames: true
  },
  plan: {
    name: 'DineFlow Pro',
    fee: 999,
    billing: 'Monthly',
    status: 'Active',
    licenseKey: 'DF-PRO-DARBAR',
    paidAt: '2026-11-01T10:00:00.000Z',
    paymentMethod: 'UPI'
  },
  menu: DEFAULT_INDIAN_MENU
};

function createInitialStore() {
  return {
    restaurants: [JSON.parse(JSON.stringify(DEFAULT_RESTAURANT))],
    orders: [],
    waiterCalls: [],
    coupons: [
      {
        code: 'WELCOME10',
        discountPercent: 10,
        flatDiscount: 0,
        label: '10% Welcome Discount',
        restaurantSlug: 'ALL',
        table: 'ALL',
        used: false
      }
    ]
  };
}

function ensureStore() {
  if (!IS_VERCEL && !fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    if (IS_VERCEL && fs.existsSync(SEED_STORE_PATH)) {
      fs.copyFileSync(SEED_STORE_PATH, STORE_PATH);
    } else {
      fs.writeFileSync(STORE_PATH, JSON.stringify(createInitialStore(), null, 2));
    }
  }
}

function readStore() {
  ensureStore();
  try {
    const data = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
    if (!Array.isArray(data.restaurants) || data.restaurants.length === 0) {
      data.restaurants = [JSON.parse(JSON.stringify(DEFAULT_RESTAURANT))];
    }
    if (!Array.isArray(data.orders)) data.orders = [];
    if (!Array.isArray(data.waiterCalls)) data.waiterCalls = [];
    if (!Array.isArray(data.coupons)) data.coupons = [];
    if (!Array.isArray(data.leads)) data.leads = [];
    return data;
  } catch {
    return createInitialStore();
  }
}

function writeStore(data) {
  ensureStore();
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2));
}

function getRestaurant(store, slugParam) {
  const slug = String(slugParam || DEFAULT_SLUG).trim().toLowerCase();
  return store.restaurants.find((r) => r.slug === slug) || store.restaurants[0];
}

function slugify(text) {
  return String(text || 'restaurant')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'restaurant';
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
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      try {
        return Promise.resolve(req.body ? JSON.parse(req.body) : {});
      } catch {
        return Promise.reject(new Error('Invalid JSON'));
      }
    }
    return Promise.resolve(req.body || {});
  }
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
  if (target === '/owner' || target === '/partners' || target === '/onboard') target = '/owner.html';
  if (target === '/pricing' || target === '/sell') target = '/pricing.html';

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
    if (IS_VERCEL) {
      res.write('retry: 15000\nevent: connected\ndata: {"ok":true}\n\n');
      return res.end();
    }
    res.write('event: connected\ndata: {"ok":true}\n\n');
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    return;
  }

  // Sales Leads (from /pricing)
  if (method === 'GET' && pathname === '/api/leads') {
    const store = readStore();
    return sendJson(res, 200, store.leads);
  }

  if (method === 'POST' && pathname === '/api/leads') {
    try {
      const body = await parseBody(req);
      if (!body.phone || !body.restaurantName) {
        return sendJson(res, 400, { error: 'Restaurant name and phone/WhatsApp are required.' });
      }
      const store = readStore();
      const lead = {
        id: `LEAD-${Date.now().toString().slice(-5)}`,
        ownerName: String(body.ownerName || 'Owner').trim(),
        restaurantName: String(body.restaurantName).trim(),
        phone: String(body.phone).trim(),
        city: String(body.city || '').trim(),
        createdAt: new Date().toISOString()
      };
      store.leads.unshift(lead);
      writeStore(store);
      return sendJson(res, 201, lead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Restaurants list & onboarding (Multi-tenant SaaS)
  if (method === 'GET' && pathname === '/api/restaurants') {
    const store = readStore();
    const list = store.restaurants.map((r) => ({
      slug: r.slug,
      name: r.name,
      tagline: r.tagline,
      emoji: r.emoji,
      city: r.city,
      tableCount: r.tables.length,
      menuCount: r.menu.length,
      services: r.services,
      plan: r.plan
    }));
    return sendJson(res, 200, list);
  }

  if (method === 'POST' && pathname === '/api/restaurants/onboard') {
    try {
      const body = await parseBody(req);
      const name = String(body.name || '').trim();
      if (!name) {
        return sendJson(res, 400, { error: 'Restaurant name is required.' });
      }
      const planFee = Number(body.planFee) || 999;
      if (planFee < 499) {
        return sendJson(res, 400, { error: 'Valid monthly membership plan (₹499+) is required to activate.' });
      }
      const planName = String(body.planName || (planFee >= 2499 ? 'Enterprise' : planFee >= 999 ? 'DineFlow Pro' : 'Starter'));

      const store = readStore();
      let baseSlug = slugify(body.slug || name);
      let slug = baseSlug;
      let counter = 2;
      while (store.restaurants.some((r) => r.slug === slug)) {
        slug = `${baseSlug}-${counter++}`;
      }

      const tableCount = Math.min(30, Math.max(2, Number(body.tableCount) || 10));
      const tables = Array.from({ length: tableCount }, (_, i) => `T-${String(i + 1).padStart(2, '0')}`);

      const initialMenu = Array.isArray(body.menu) && body.menu.length > 0
        ? body.menu.map((item, idx) => ({
            id: `m-${Date.now()}-${idx}`,
            name: String(item.name || 'Chef Special Dish').trim(),
            category: String(item.category || 'Mains').trim(),
            price: Math.max(10, Number(item.price) || 250),
            diet: ['Veg', 'Vegan', 'Non-Veg'].includes(item.diet) ? item.diet : 'Veg',
            special: Boolean(item.special),
            available: true,
            prepTime: String(item.prepTime || '15 min'),
            emoji: String(item.emoji || '🍽️'),
            description: String(item.description || 'Prepared fresh to order.').trim(),
            addons: Array.isArray(item.addons) ? item.addons : []
          }))
        : [
            {
              id: `m-${Date.now()}-0`,
              name: 'House Special Thali',
              category: 'Curries & Mains',
              price: 320,
              diet: 'Veg',
              special: true,
              available: true,
              prepTime: '15 min',
              emoji: '🍛',
              description: 'Signature chef platter served fresh with breads, rice & accompaniments.',
              addons: [{ id: 'a-ext', name: 'Extra Butter Naan', price: 50 }]
            }
          ];

      const licenseKey = `DF-PRO-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      const newRestaurant = {
        slug,
        name,
        tagline: String(body.tagline || 'Freshly Crafted Dining Experience').trim(),
        emoji: String(body.emoji || '🍽️').trim(),
        city: String(body.city || 'India').trim(),
        ownerName: String(body.ownerName || 'Partner Owner').trim(),
        wifi: {
          ssid: String(body.wifiSsid || `${name.replace(/\s+/g, '')}_Guest`).slice(0, 32),
          password: String(body.wifiPassword || 'GuestWifi2026'),
          security: 'WPA'
        },
        upi: {
          vpa: String(body.upiVpa || `${slug.replace(/-/g, '')}@okicici`).trim(),
          merchantName: name
        },
        tables,
        taxRate: 0.05,
        services: {
          waiterCall: body.services?.waiterCall !== false,
          wifiAccess: body.services?.wifiAccess !== false,
          arcadeGames: body.services?.arcadeGames !== false
        },
        plan: {
          name: planName,
          fee: planFee,
          billing: 'Monthly',
          status: 'Active',
          licenseKey,
          paidAt: new Date().toISOString(),
          paymentMethod: String(body.paymentMethod || 'UPI'),
          paymentRef: `MEM-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
        },
        menu: initialMenu
      };

      store.restaurants.push(newRestaurant);
      writeStore(store);
      broadcastEvent('restaurant_onboarded', { slug: newRestaurant.slug, name: newRestaurant.name });
      return sendJson(res, 201, newRestaurant);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (method === 'PATCH' && pathname.startsWith('/api/restaurants/') && pathname.endsWith('/services')) {
    try {
      const parts = pathname.split('/');
      const slug = parts[3];
      const body = await parseBody(req);
      const store = readStore();
      const rest = store.restaurants.find((r) => r.slug === slug);
      if (!rest) return sendJson(res, 404, { error: 'Restaurant not found' });

      if (body.services) {
        rest.services = {
          waiterCall: Boolean(body.services.waiterCall),
          wifiAccess: Boolean(body.services.wifiAccess),
          arcadeGames: Boolean(body.services.arcadeGames)
        };
      }
      if (body.wifi) {
        rest.wifi = {
          ssid: String(body.wifi.ssid || rest.wifi.ssid),
          password: String(body.wifi.password || rest.wifi.password),
          security: 'WPA'
        };
      }
      if (body.upiVpa) {
        rest.upi.vpa = String(body.upiVpa).trim();
      }
      writeStore(store);
      return sendJson(res, 200, rest);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (method === 'PATCH' && pathname.startsWith('/api/restaurants/') && pathname.endsWith('/cancel-membership')) {
    const parts = pathname.split('/');
    const slug = parts[3];
    const store = readStore();
    const rest = store.restaurants.find((r) => r.slug === slug);
    if (!rest) return sendJson(res, 404, { error: 'Restaurant not found' });

    rest.plan.status = 'Cancelled';
    rest.plan.cancelledAt = new Date().toISOString();
    writeStore(store);
    return sendJson(res, 200, rest);
  }

  if (method === 'DELETE' && pathname.startsWith('/api/restaurants/')) {
    const slug = pathname.split('/')[3];
    const store = readStore();
    const idx = store.restaurants.findIndex((r) => r.slug === slug);
    if (idx === -1) return sendJson(res, 404, { error: 'Restaurant not found' });
    if (store.restaurants.length <= 1) {
      return sendJson(res, 400, { error: 'Cannot delete the last restaurant. You can cancel its membership instead.' });
    }

    store.restaurants.splice(idx, 1);
    store.orders = store.orders.filter((o) => o.restaurantSlug !== slug);
    store.waiterCalls = store.waiterCalls.filter((c) => c.restaurantSlug !== slug);
    store.coupons = store.coupons.filter((c) => c.restaurantSlug !== slug);
    writeStore(store);
    return sendJson(res, 200, { deleted: true, slug });
  }

  // Config & Menu (scoped by ?r=<slug>)
  if (method === 'GET' && pathname === '/api/config') {
    const store = readStore();
    const rest = getRestaurant(store, parsed.query.r);
    return sendJson(res, 200, {
      slug: rest.slug,
      name: rest.name,
      tagline: rest.tagline,
      emoji: rest.emoji,
      city: rest.city,
      wifi: rest.wifi,
      upi: rest.upi,
      tables: rest.tables,
      taxRate: rest.taxRate,
      services: rest.services,
      plan: rest.plan
    });
  }

  if (method === 'GET' && pathname === '/api/menu') {
    const store = readStore();
    const rest = getRestaurant(store, parsed.query.r);
    return sendJson(res, 200, rest.menu);
  }

  if (method === 'POST' && pathname === '/api/menu') {
    try {
      const body = await parseBody(req);
      const store = readStore();
      const rest = getRestaurant(store, parsed.query.r || body.restaurantSlug);
      if (!body.name || !body.price) {
        return sendJson(res, 400, { error: 'Dish name and price are required.' });
      }
      const newItem = {
        id: `m-${Date.now().toString().slice(-6)}`,
        name: String(body.name).trim(),
        category: String(body.category || 'Curries & Mains').trim(),
        price: Math.max(10, Number(body.price)),
        diet: ['Veg', 'Vegan', 'Non-Veg'].includes(body.diet) ? body.diet : 'Veg',
        special: Boolean(body.special),
        available: true,
        prepTime: String(body.prepTime || '15 min'),
        emoji: String(body.emoji || '🍽️'),
        description: String(body.description || 'Freshly prepared by our kitchen.').trim(),
        addons: Array.isArray(body.addons) ? body.addons : []
      };
      rest.menu.unshift(newItem);
      writeStore(store);
      return sendJson(res, 201, newItem);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (method === 'PATCH' && pathname.startsWith('/api/menu/')) {
    try {
      const id = pathname.split('/').pop();
      const body = await parseBody(req);
      const store = readStore();
      const rest = getRestaurant(store, parsed.query.r || body.restaurantSlug);
      const item = rest.menu.find((m) => m.id === id);
      if (!item) return sendJson(res, 404, { error: 'Menu item not found' });
      if (typeof body.available === 'boolean') item.available = body.available;
      if (body.price !== undefined) item.price = Math.max(10, Number(body.price));
      writeStore(store);
      return sendJson(res, 200, item);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (method === 'DELETE' && pathname.startsWith('/api/menu/')) {
    const id = pathname.split('/').pop();
    const store = readStore();
    const rest = getRestaurant(store, parsed.query.r);
    const before = rest.menu.length;
    rest.menu = rest.menu.filter((m) => m.id !== id);
    if (rest.menu.length === before) return sendJson(res, 404, { error: 'Menu item not found' });
    writeStore(store);
    return sendJson(res, 200, { deleted: true, id });
  }

  // Orders
  if (method === 'GET' && pathname === '/api/orders') {
    const store = readStore();
    const rest = getRestaurant(store, parsed.query.r);
    const table = parsed.query.table;
    const orders = store.orders.filter(
      (o) => (o.restaurantSlug || DEFAULT_SLUG) === rest.slug && (!table || o.table === table)
    );
    return sendJson(res, 200, orders);
  }

  if (method === 'POST' && pathname === '/api/orders') {
    try {
      const body = await parseBody(req);
      if (!body.table || !Array.isArray(body.items) || body.items.length === 0) {
        return sendJson(res, 400, { error: 'Table and at least one item are required.' });
      }

      const store = readStore();
      const rest = getRestaurant(store, body.restaurantSlug || parsed.query.r);
      const orderId = `ORD-${Date.now().toString().slice(-6)}`;
      const subtotal = Number(body.subtotal) || 0;
      let discount = 0;

      if (body.couponCode) {
        const coupon = store.coupons.find(
          (c) =>
            c.code.toUpperCase() === String(body.couponCode).toUpperCase() &&
            !c.used &&
            (c.restaurantSlug === 'ALL' || !c.restaurantSlug || c.restaurantSlug === rest.slug)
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
      const tax = Math.round(taxable * rest.taxRate);
      const tip = Number(body.tip) || 0;
      const total = taxable + tax + tip;

      const paymentMethod = body.paymentMethod || 'UPI';
      const paymentStatus = paymentMethod === 'Cash' ? 'Cash Pending' : 'Paid';

      const newOrder = {
        id: orderId,
        restaurantSlug: rest.slug,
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
    const rest = getRestaurant(store, parsed.query.r);
    const table = parsed.query.table;
    const calls = store.waiterCalls.filter(
      (c) => (c.restaurantSlug || DEFAULT_SLUG) === rest.slug && (!table || c.table === table)
    );
    return sendJson(res, 200, calls);
  }

  if (method === 'POST' && pathname === '/api/waiter-calls') {
    try {
      const body = await parseBody(req);
      if (!body.table) return sendJson(res, 400, { error: 'Table is required' });

      const store = readStore();
      const rest = getRestaurant(store, body.restaurantSlug || parsed.query.r);
      const call = {
        id: `CALL-${Date.now().toString().slice(-5)}`,
        restaurantSlug: rest.slug,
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
    const rest = getRestaurant(store, parsed.query.r);
    const table = parsed.query.table;
    const coupons = store.coupons.filter(
      (c) =>
        !c.used &&
        (c.restaurantSlug === 'ALL' || !c.restaurantSlug || c.restaurantSlug === rest.slug) &&
        (!table || c.table === 'ALL' || c.table === table)
    );
    return sendJson(res, 200, coupons);
  }

  if (method === 'POST' && pathname === '/api/coupons/claim') {
    try {
      const body = await parseBody(req);
      const store = readStore();
      const rest = getRestaurant(store, body.restaurantSlug || parsed.query.r);
      const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      const code = `${(body.prefix || 'WIN')}${suffix}`;
      const coupon = {
        code,
        discountPercent: Number(body.discountPercent) || 0,
        flatDiscount: Number(body.flatDiscount) || 0,
        label: body.label || 'Game Reward Coupon',
        game: body.game || 'Arcade',
        restaurantSlug: rest.slug,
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
      const rest = getRestaurant(store, body.restaurantSlug || parsed.query.r);
      const code = String(body.code || '').trim().toUpperCase();
      const subtotal = Number(body.subtotal) || 0;
      const coupon = store.coupons.find(
        (c) =>
          c.code.toUpperCase() === code &&
          !c.used &&
          (c.restaurantSlug === 'ALL' || !c.restaurantSlug || c.restaurantSlug === rest.slug)
      );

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
    console.log(`Staff & Kitchen Dashboard: http://localhost:${PORT}/staff`);
    console.log(`Owner Portal (₹999 Plan): http://localhost:${PORT}/owner`);
  });
}
