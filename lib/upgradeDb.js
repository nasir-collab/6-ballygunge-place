const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'db.json');
const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));

// 1. Keep ONLY the 5 physical branches as outlets (WhatsApp is a sales channel, not an outlet)
db.outlets = [
  {
    id: 'outlet_ballygunge',
    name: 'Ballygunge Flagship (6 Ballygunge Place)',
    code: '6BP-BLG',
    location: '6 Ballygunge Place, Ballygunge, Kolkata 700019',
    manager: 'Joydeep Sen',
    phone: '+91 98300 11221',
    targetDaily: 165000,
    currentShift: 'Evening Dinner Rush',
    type: 'Dine-in & Heritage Catering',
    isFlagship: true,
    hours: '12:00 PM – 10:30 PM',
    deliveryZones: ['Ballygunge', 'Gariahat', 'Alipore', 'Southern Avenue', 'Kalighat'],
    gstin: '19AABCS6291K1Z5',
    receiptHeader: '6 Ballygunge Place — Heritage Flagship',
    seatingCapacity: 96,
    active: true
  },
  {
    id: 'outlet_saltlake',
    name: 'Salt Lake (Sector V IT Hub)',
    code: '6BP-SLK',
    location: 'Block EP & GP, Sector V, Salt Lake, Kolkata 700091',
    manager: 'Subhasish Roy',
    phone: '+91 98301 44552',
    targetDaily: 135000,
    currentShift: 'Corporate Dinner',
    type: 'Buffet & Express Delivery',
    isFlagship: false,
    hours: '12:00 PM – 10:30 PM',
    deliveryZones: ['Sector V', 'Salt Lake', 'Kankurgachi', 'Lake Town'],
    gstin: '19AABCS6291K1Z5',
    receiptHeader: '6 Ballygunge Place — Salt Lake Sector V',
    seatingCapacity: 84,
    active: true
  },
  {
    id: 'outlet_parkstreet',
    name: 'Park Street Heritage',
    code: '6BP-PKS',
    location: '18 Park Street, Kolkata 700016',
    manager: 'Debashis Mukherjee',
    phone: '+91 98302 77883',
    targetDaily: 145000,
    currentShift: 'Dinner Service',
    type: 'Fine Dining & Bar',
    isFlagship: false,
    hours: '12:00 PM – 11:00 PM',
    deliveryZones: ['Park Street', 'Camac Street', 'Theatre Road', 'Esplanade'],
    gstin: '19AABCS6291K1Z5',
    receiptHeader: '6 Ballygunge Place — Park Street',
    seatingCapacity: 78,
    active: true
  },
  {
    id: 'outlet_southcity',
    name: 'South City Mall',
    code: '6BP-SCM',
    location: '375 Prince Anwar Shah Road, Kolkata 700068',
    manager: 'Moumita Ghosh',
    phone: '+91 98303 99004',
    targetDaily: 105000,
    currentShift: 'Mall Evening Rush',
    type: 'Express Counter & Takeaway',
    isFlagship: false,
    hours: '11:30 AM – 10:30 PM',
    deliveryZones: ['Jadavpur', 'Tollygunge', 'Golf Green', 'Prince Anwar Shah'],
    gstin: '19AABCS6291K1Z5',
    receiptHeader: '6 Ballygunge Place — South City Mall',
    seatingCapacity: 52,
    active: true
  },
  {
    id: 'outlet_newtown',
    name: 'New Town (Action Area 1)',
    code: '6BP-NTN',
    location: 'City Centre II & Eco Park Zone, New Town, Kolkata 700156',
    manager: 'Arindam Bhattacharya',
    phone: '+91 98304 33225',
    targetDaily: 95000,
    currentShift: 'Family Dinner',
    type: 'Dine-in & Cloud Kitchen',
    isFlagship: false,
    hours: '12:00 PM – 10:30 PM',
    deliveryZones: ['New Town AA1', 'New Town AA2', 'Rajarhat', 'Chinar Park'],
    gstin: '19AABCS6291K1Z5',
    receiptHeader: '6 Ballygunge Place — New Town',
    seatingCapacity: 64,
    active: true
  }
];

// 2. Fix Daily Collections: Separate Sales Channels vs. Payment Methods (Zero Double Counting!)
db.dailyCollections = [
  {
    id: 'COL-20261208-BLG',
    outletId: 'outlet_ballygunge',
    outletName: 'Ballygunge Flagship (6 Ballygunge Place)',
    date: '2026-12-08',
    openingCash: 10000,
    cash: 38400,
    upi: 68200,
    card: 49800,
    bankTransfer: 12000,
    aggregatorPrepaid: 14600,
    paymentMethodBreakdown: { cash: 38400, upi: 68200, card: 49800, bankTransfer: 12000, aggregatorPrepaid: 14600 },
    channelBreakdown: { dineIn: 98500, whatsapp: 34200, website: 14700, swiggy: 14600, takeaway: 9000, catering: 12000 },
    grossTotal: 183000,
    expenses: 4200,
    countedCash: 44200,
    variance: 0,
    netDeposit: 178800,
    target: 165000,
    status: 'settled',
    locked: true,
    settledBy: 'Joydeep Sen (General Manager)',
    settledAt: '10:45 PM',
    notes: 'Winter feast advance bookings & strong WhatsApp direct checkout routed to Ballygunge kitchen.',
    denominations: { '100': 8, '200': 18, '500': 68, coins: 0 },
    reopenHistory: []
  },
  {
    id: 'COL-20261208-SLK',
    outletId: 'outlet_saltlake',
    outletName: 'Salt Lake (Sector V IT Hub)',
    date: '2026-12-08',
    openingCash: 8000,
    cash: 22100,
    upi: 58500,
    card: 39200,
    bankTransfer: 8500,
    aggregatorPrepaid: 16100,
    paymentMethodBreakdown: { cash: 22100, upi: 58500, card: 39200, bankTransfer: 8500, aggregatorPrepaid: 16100 },
    channelBreakdown: { dineIn: 76000, whatsapp: 28400, website: 10400, swiggy: 16100, takeaway: 5000, catering: 8500 },
    grossTotal: 144400,
    expenses: 2800,
    countedCash: 27300,
    variance: 0,
    netDeposit: 141600,
    target: 135000,
    status: 'settled',
    locked: true,
    settledBy: 'Subhasish Roy',
    settledAt: '10:30 PM',
    notes: 'TCS corporate team lunch settled via bank transfer; WhatsApp delivery orders peaked at 8 PM.',
    denominations: { '100': 7, '200': 12, '500': 38, coins: 0 },
    reopenHistory: []
  },
  {
    id: 'COL-20261208-PKS',
    outletId: 'outlet_parkstreet',
    outletName: 'Park Street Heritage',
    date: '2026-12-08',
    openingCash: 8000,
    cash: 28600,
    upi: 56400,
    card: 48900,
    bankTransfer: 0,
    aggregatorPrepaid: 11200,
    paymentMethodBreakdown: { cash: 28600, upi: 56400, card: 48900, bankTransfer: 0, aggregatorPrepaid: 11200 },
    channelBreakdown: { dineIn: 96400, whatsapp: 22500, website: 9800, swiggy: 11200, takeaway: 5200, catering: 0 },
    grossTotal: 145100,
    expenses: 3100,
    countedCash: 33100,
    variance: -400,
    netDeposit: 142000,
    target: 145000,
    status: 'pending_audit',
    locked: false,
    settledBy: 'Debashis Mukherjee',
    settledAt: '10:50 PM',
    notes: '₹400 cash drawer variance flagged for manager review; EDC batch 2 reconciliation pending.',
    denominations: { '100': 4, '200': 11, '500': 52, coins: 0 },
    reopenHistory: []
  },
  {
    id: 'COL-20261208-SCM',
    outletId: 'outlet_southcity',
    outletName: 'South City Mall',
    date: '2026-12-08',
    openingCash: 5000,
    cash: 16400,
    upi: 48200,
    card: 29500,
    bankTransfer: 0,
    aggregatorPrepaid: 10800,
    paymentMethodBreakdown: { cash: 16400, upi: 48200, card: 29500, bankTransfer: 0, aggregatorPrepaid: 10800 },
    channelBreakdown: { dineIn: 48200, whatsapp: 21800, website: 6400, swiggy: 10800, takeaway: 17700, catering: 0 },
    grossTotal: 104900,
    expenses: 1500,
    countedCash: 19900,
    variance: 0,
    netDeposit: 103400,
    target: 105000,
    status: 'settled',
    locked: true,
    settledBy: 'Moumita Ghosh',
    settledAt: '10:15 PM',
    notes: 'Strong mall takeaway & WhatsApp pickup orders.',
    denominations: { '100': 4, '200': 10, '500': 28, coins: 0 },
    reopenHistory: []
  },
  {
    id: 'COL-20261208-NTN',
    outletId: 'outlet_newtown',
    outletName: 'New Town (Action Area 1)',
    date: '2026-12-08',
    openingCash: 5000,
    cash: 18500,
    upi: 47200,
    card: 28000,
    bankTransfer: 4500,
    aggregatorPrepaid: 13500,
    paymentMethodBreakdown: { cash: 18500, upi: 47200, card: 28000, bankTransfer: 4500, aggregatorPrepaid: 13500 },
    channelBreakdown: { dineIn: 56200, whatsapp: 24500, website: 7500, swiggy: 13500, takeaway: 5500, catering: 4500 },
    grossTotal: 111700,
    expenses: 1200,
    countedCash: 22300,
    variance: 0,
    netDeposit: 110500,
    target: 95000,
    status: 'open',
    locked: false,
    settledBy: 'Arindam Bhattacharya',
    settledAt: 'In Progress',
    notes: 'Evening shift active; Eco Park family orders coming via WhatsApp.',
    denominations: { '100': 5, '200': 15, '500': 30, coins: 0 },
    reopenHistory: []
  }
];

// 3. Enrich Products (Menu Master + Schedules + Allergens + Outlet Pricing)
db.products = (db.products || []).map((p, idx) => ({
  ...p,
  allergens: p.category === 'seafood' || p.name.toLowerCase().includes('chingri') || p.name.toLowerCase().includes('ilish') || p.name.toLowerCase().includes('bhetki')
    ? ['Shellfish / Fish', 'Mustard']
    : p.category === 'dessert' ? ['Dairy'] : ['Mustard / Spices'],
  ingredients: p.ingredients || 'Authentic Bengali spice blend, cold-pressed mustard oil, fresh local produce',
  mealSchedule: p.mealSchedule || (idx % 3 === 0 ? 'all_day' : idx % 3 === 1 ? 'lunch_dinner' : 'festive'),
  packagingCharge: p.packagingCharge ?? 25,
  variants: p.variants || [{ label: 'Regular', priceDelta: 0 }, { label: 'Family Portion (Serves 4)', priceDelta: Math.round(p.price * 0.75) }],
  addOns: p.addOns || [{ label: 'Steamed Gobindobhog Rice', price: 140 }, { label: 'Luchi (4 pcs)', price: 110 }],
  outletAvailability: p.outletAvailability || {
    outlet_ballygunge: true,
    outlet_saltlake: true,
    outlet_parkstreet: true,
    outlet_southcity: idx !== 7,
    outlet_newtown: true
  },
  catalogId: p.catalogId || `META-CAT-${String(idx + 1).padStart(3, '0')}`,
  catalogSyncStatus: p.catalogSyncStatus || 'synced'
}));

// 4. Decouple Order, Payment, and Delivery Statuses on all orders
const outletIds = ['outlet_ballygunge', 'outlet_saltlake', 'outlet_parkstreet', 'outlet_southcity', 'outlet_newtown'];
db.orders = [
  {
    id: '#W-9851',
    customerId: 'anirban',
    customer: 'Anirban Chatterjee',
    outletId: 'outlet_ballygunge',
    channel: 'whatsapp',
    orderType: 'delivery',
    items: [{ productId: 'prod1', name: 'Daab Chingri', qty: 1, unitPrice: 675 }, { productId: 'prod2', name: 'Bhapa Ilish', qty: 1, unitPrice: 725 }],
    products: 'Daab Chingri × 1, Bhapa Ilish × 1',
    subtotal: 1400,
    tax: 70,
    packagingTotal: 50,
    deliveryFee: 0,
    discount: 0,
    totalAmount: 1520,
    total: '₹1520.00',
    paymentMethod: 'upi',
    orderStatus: 'new', // Paid while still awaiting kitchen acceptance!
    paymentStatus: 'paid',
    deliveryStatus: 'unassigned',
    status: 'paid',
    source: 'whatsapp',
    rider: null,
    kitchenNotes: 'Less spicy mustard paste on Bhapa Ilish',
    createdAt: '2026-12-08T16:55:00+05:30',
    timeline: [
      { time: '4:55 PM', event: 'Order placed via WhatsApp Checkout' },
      { time: '4:56 PM', event: 'UPI Payment verified (₹1,520) — awaiting kitchen acceptance' }
    ]
  },
  {
    id: '#W-9850',
    customerId: 'priyanka',
    customer: 'Priyanka Sen',
    outletId: 'outlet_saltlake',
    channel: 'whatsapp',
    orderType: 'delivery',
    items: [{ productId: 'prod3', name: 'Kosha Mangsho', qty: 2, unitPrice: 595 }, { productId: 'prod11', name: 'Baked Rosogolla', qty: 2, unitPrice: 240 }],
    products: 'Kosha Mangsho × 2, Baked Rosogolla × 2',
    subtotal: 1670,
    tax: 84,
    packagingTotal: 80,
    deliveryFee: 0,
    discount: 150,
    totalAmount: 1684,
    total: '₹1684.00',
    paymentMethod: 'card',
    orderStatus: 'preparing',
    paymentStatus: 'paid',
    deliveryStatus: 'assigned',
    status: 'paid',
    source: 'whatsapp',
    rider: { name: 'Raju Mondal', provider: '6BP Fleet', phone: '+91 98310 55412', eta: '18 mins' },
    kitchenNotes: 'Pack gravy separately',
    createdAt: '2026-12-08T16:30:00+05:30',
    timeline: [
      { time: '4:30 PM', event: 'Order placed via WhatsApp' },
      { time: '4:31 PM', event: 'Card payment verified (₹1,684)' },
      { time: '4:34 PM', event: 'Kitchen accepted — preparing' }
    ]
  },
  {
    id: '#W-9849',
    customerId: 'rahul',
    customer: 'Rahul Banerjee',
    outletId: 'outlet_parkstreet',
    channel: 'website',
    orderType: 'takeaway',
    items: [{ productId: 'prod7', name: 'Grand Bengali Non-Veg Thali', qty: 2, unitPrice: 999 }],
    products: 'Grand Bengali Non-Veg Thali × 2',
    subtotal: 1998,
    tax: 100,
    packagingTotal: 50,
    deliveryFee: 0,
    discount: 0,
    totalAmount: 2148,
    total: '₹2148.00',
    paymentMethod: 'upi',
    orderStatus: 'ready',
    paymentStatus: 'paid',
    deliveryStatus: 'not_applicable',
    status: 'paid',
    source: 'website',
    rider: null,
    kitchenNotes: 'Customer pickup at 5:30 PM',
    createdAt: '2026-12-08T16:15:00+05:30',
    timeline: [
      { time: '4:15 PM', event: 'Website takeaway order placed' },
      { time: '4:16 PM', event: 'UPI payment verified' },
      { time: '4:42 PM', event: 'Ready at pickup counter' }
    ]
  },
  {
    id: '#D-4412',
    customerId: 'sanjay',
    customer: 'Sanjay Dutta',
    outletId: 'outlet_ballygunge',
    channel: 'dine_in',
    orderType: 'dine_in',
    tableNo: 'T-04',
    items: [{ productId: 'prod8', name: 'Royal Seafood Platter', qty: 1, unitPrice: 1499 }, { productId: 'prod6', name: 'Kolkata Mutton Biryani', qty: 2, unitPrice: 540 }],
    products: 'Royal Seafood Platter × 1, Kolkata Mutton Biryani × 2',
    subtotal: 2579,
    tax: 129,
    packagingTotal: 0,
    deliveryFee: 0,
    discount: 200,
    totalAmount: 2508,
    total: '₹2508.00',
    paymentMethod: 'card',
    orderStatus: 'accepted',
    paymentStatus: 'unpaid',
    deliveryStatus: 'not_applicable',
    status: 'pending',
    source: 'table_qr',
    rider: null,
    kitchenNotes: 'Table T-04 — serve platter first',
    createdAt: '2026-12-08T16:40:00+05:30',
    timeline: [
      { time: '4:40 PM', event: 'Table QR order placed at T-04' },
      { time: '4:42 PM', event: 'Accepted by Ballygunge Kitchen' }
    ]
  },
  {
    id: '#W-9848',
    customerId: 'anirban',
    customer: 'Anirban Chatterjee',
    outletId: 'outlet_newtown',
    channel: 'swiggy',
    orderType: 'delivery',
    items: [{ productId: 'prod4', name: 'Bhetki Paturi', qty: 2, unitPrice: 525 }],
    products: 'Bhetki Paturi × 2',
    subtotal: 1050,
    tax: 53,
    packagingTotal: 50,
    deliveryFee: 0,
    discount: 0,
    totalAmount: 1153,
    total: '₹1153.00',
    paymentMethod: 'aggregator_prepaid',
    orderStatus: 'completed',
    paymentStatus: 'paid',
    deliveryStatus: 'delivered',
    status: 'shipped',
    source: 'swiggy',
    rider: { name: 'Subrata Das', provider: 'Swiggy', phone: '+91 98309 11220', eta: 'Delivered' },
    kitchenNotes: '',
    createdAt: '2026-12-08T14:10:00+05:30',
    timeline: [
      { time: '2:10 PM', event: 'Swiggy order synced' },
      { time: '2:48 PM', event: 'Delivered with proof of handover' }
    ]
  }
];

// 5. Enrich Customers for Customer 360 + Fan Club + Consent + Queues
const customerExtras = {
  anirban: {
    memberId: '6BP-FC-1042',
    fanClubStatus: 'active',
    fanClubTier: 'Heritage Gold',
    joinSource: 'WhatsApp Menu',
    preferredOutlet: 'outlet_ballygunge',
    birthday: '1988-12-14',
    language: 'English / Bengali',
    addresses: ['42 Hindustan Park, Gariahat, Kolkata 700029'],
    tags: ['VIP', 'Seafood Lover', 'WhatsApp Buyer'],
    segments: ['High Spenders', 'Frequent Visitors', 'Delivery Customers'],
    loyaltyPoints: 1420,
    lifetimeSpend: 38450,
    visitCount: 16,
    assignedAgent: 'Joydeep Sen',
    queue: 'assigned_to_me',
    consent: { marketingOptIn: true, source: 'WhatsApp Opt-in Flow', date: '2026-03-18', channels: ['whatsapp', 'email'], suppressionHistory: [] },
    privateNotes: [{ id: 'N-1', author: 'Joydeep Sen', time: '2026-12-07', text: 'Prefers less spicy mustard paste for Bhapa Ilish.' }],
    followUps: [{ id: 'FU-1', title: 'Send Birthday Hilsa Feast offer (Dec 14)', due: '2026-12-12', owner: 'Joydeep Sen', status: 'open' }]
  },
  priyanka: {
    memberId: '6BP-FC-1089',
    fanClubStatus: 'active',
    fanClubTier: 'Royal Silver',
    joinSource: 'Dine-in QR',
    preferredOutlet: 'outlet_saltlake',
    birthday: '1992-04-22',
    language: 'English',
    addresses: ['CD-148 Salt Lake Sector I, Kolkata 700064'],
    tags: ['Corporate', 'Weekend Diner'],
    segments: ['Dining Customers', 'Corporate Clients'],
    loyaltyPoints: 680,
    lifetimeSpend: 19200,
    visitCount: 9,
    assignedAgent: 'Unassigned',
    queue: 'unassigned',
    consent: { marketingOptIn: true, source: 'Table QR Registration', date: '2026-06-11', channels: ['whatsapp'], suppressionHistory: [] },
    privateNotes: [],
    followUps: []
  },
  rahul: {
    memberId: '6BP-FC-1115',
    fanClubStatus: 'active',
    fanClubTier: 'Member',
    joinSource: 'Website',
    preferredOutlet: 'outlet_parkstreet',
    birthday: '1985-08-09',
    language: 'Bengali',
    addresses: ['22 Loudon Street, Park Street, Kolkata 700017'],
    tags: ['Thali Fan', 'Takeaway'],
    segments: ['Delivery Customers', 'Frequent Visitors'],
    loyaltyPoints: 340,
    lifetimeSpend: 11800,
    visitCount: 6,
    assignedAgent: 'Support Team',
    queue: 'team_queue',
    consent: { marketingOptIn: false, source: 'WhatsApp STOP', date: '2026-11-02', channels: [], suppressionHistory: [{ date: '2026-11-02', reason: 'Customer opted out of promo broadcasts' }] },
    privateNotes: [],
    followUps: []
  },
  sanjay: {
    memberId: '6BP-FC-1008',
    fanClubStatus: 'active',
    fanClubTier: 'Heritage Gold',
    joinSource: 'Flagship Host',
    preferredOutlet: 'outlet_ballygunge',
    birthday: '1979-11-28',
    language: 'English / Bengali',
    addresses: ['11A Alipore Road, Kolkata 700027'],
    tags: ['Catering Lead', 'Heritage Regular'],
    segments: ['High Spenders', 'Dining Customers', 'Corporate Clients'],
    loyaltyPoints: 2350,
    lifetimeSpend: 86400,
    visitCount: 28,
    assignedAgent: 'Joydeep Sen',
    queue: 'assigned_to_me',
    consent: { marketingOptIn: true, source: 'Fan Club Card', date: '2025-10-01', channels: ['whatsapp', 'email', 'sms'], suppressionHistory: [] },
    privateNotes: [{ id: 'N-2', author: 'Joydeep Sen', time: '2026-12-06', text: 'Interested in 120-pax family wedding catering in January.' }],
    followUps: [{ id: 'FU-2', title: 'Follow up on Wedding Catering Quote Q-204', due: '2026-12-09', owner: 'Catering Desk', status: 'open' }]
  }
};

for (const [cid, cust] of Object.entries(db.customers || {})) {
  const extra = customerExtras[cid] || {
    memberId: `6BP-FC-${Math.floor(1200 + Math.random() * 800)}`,
    fanClubStatus: 'active',
    fanClubTier: 'Member',
    joinSource: 'WhatsApp',
    preferredOutlet: 'outlet_ballygunge',
    birthday: '1990-01-15',
    language: 'English',
    addresses: ['Kolkata'],
    tags: ['Regular'],
    segments: ['Delivery Customers'],
    loyaltyPoints: 250,
    lifetimeSpend: 4500,
    visitCount: 3,
    assignedAgent: 'Unassigned',
    queue: 'unassigned',
    consent: { marketingOptIn: true, source: 'WhatsApp', date: '2026-08-01', channels: ['whatsapp'], suppressionHistory: [] },
    privateNotes: [],
    followUps: []
  };
  db.customers[cid] = { ...cust, ...extra };
}

// 6. Corporate Accounts
db.corporateAccounts = [
  {
    id: 'CORP-01',
    companyName: 'TCS Kolkata — Gitanjali Park',
    gstin: '19AAACT2727Q1Z1',
    billingAddress: 'Action Area II, New Town, Kolkata 700156',
    creditLimit: 250000,
    creditTerms: 'Net 15 Days',
    outstandingBalance: 48500,
    authorisedBuyers: [
      { name: 'Priyanka Sen', role: 'Admin Lead', phone: '+91 98301 22901' },
      { name: 'Souvik Mitra', role: 'HR Events', phone: '+91 98302 88120' }
    ],
    status: 'approved',
    preferredOutlet: 'outlet_saltlake'
  },
  {
    id: 'CORP-02',
    companyName: 'Bengal Chamber of Commerce',
    gstin: '19AABCB1102M1Z4',
    billingAddress: '6 Netaji Subhas Road, Kolkata 700001',
    creditLimit: 400000,
    creditTerms: 'Net 30 Days',
    outstandingBalance: 0,
    authorisedBuyers: [
      { name: 'Sanjay Dutta', role: 'Executive Secretary', phone: '+91 98300 77812' }
    ],
    status: 'approved',
    preferredOutlet: 'outlet_ballygunge'
  }
];

// 7. WhatsApp Templates, 4-Option Customer Menu, Automations & Delivery Logs
db.templates = [
  { id: 'TPL-01', name: 'welcome_fan_club', category: 'UTILITY', language: 'en_IN', status: 'approved', variables: ['customer_name', 'member_id'], body: 'Nomoshkar {{1}}! Welcome to the 6 Ballygunge Place Fan Club ({{2}}). Tap below to check Loyalty Points, Menu, Order or Offers.' },
  { id: 'TPL-02', name: 'order_status_update', category: 'UTILITY', language: 'en_IN', status: 'approved', variables: ['order_id', 'order_status', 'eta'], body: 'Update on your 6BP order {{1}}: Status is now *{{2}}*. Estimated time: {{3}}.' },
  { id: 'TPL-03', name: 'payment_link_reminder', category: 'UTILITY', language: 'en_IN', status: 'approved', variables: ['customer_name', 'amount', 'link'], body: 'Hi {{1}}, your secure payment link for ₹{{2}} is ready: {{3}}' },
  { id: 'TPL-04', name: 'reservation_confirmed', category: 'UTILITY', language: 'en_IN', status: 'approved', variables: ['guest_name', 'outlet', 'date_time', 'guests'], body: 'Your table for {{4}} at {{2}} on {{3}} is confirmed, {{1}}! We look forward to hosting you.' },
  { id: 'TPL-05', name: 'catering_quote_ready', category: 'UTILITY', language: 'en_IN', status: 'approved', variables: ['client_name', 'quote_id', 'total'], body: 'Dear {{1}}, your customised catering quotation {{2}} (₹{{3}}) is ready for review & acceptance.' },
  { id: 'TPL-06', name: 'birthday_heritage_offer', category: 'MARKETING', language: 'bn_IN', status: 'pending_approval', variables: ['customer_name', 'redeem_code'], body: 'Shubho Jonmodin {{1}}! Enjoy a complimentary Baked Rosogolla & 15% off with your personal code {{2}}.' }
];

db.customerMenuConfig = {
  greeting: 'Nomoshkar! Welcome to 6 Ballygunge Place. How may we serve you today?',
  openingOptions: [
    { id: 'opt_loyalty', label: 'Loyalty Points', icon: 'fa-award', enabled: true, branches: ['Check Balance & Tier', 'View Personal Redeem Codes', 'Recent Points History'] },
    { id: 'opt_menu', label: 'Menu', icon: 'fa-utensils', enabled: true, branches: ['Signature Bengali Delicacies', 'Thalis & Platters', 'Veg Specials', 'Festive Hilsa Menu'] },
    { id: 'opt_order', label: 'Order', icon: 'fa-bag-shopping', enabled: true, branches: ['Start Delivery Order', 'Takeaway Pickup', 'Track Active Order', 'Bulk / Catering Enquiry'] },
    { id: 'opt_offers', label: 'Offers', icon: 'fa-tags', enabled: true, branches: ['Claim Personal Offer Code', 'Weekend Dine-in Privileges', 'Upcoming Food Festivals'] }
  ]
};

db.automations = [
  { id: 'AUTO-01', name: 'Fan Club Registration & Welcome', trigger: 'First WhatsApp message', status: 'active', runsToday: 42, conversionRate: '68%' },
  { id: 'AUTO-02', name: 'Abandoned Checkout Recovery', trigger: 'Cart inactive 15 mins', status: 'active', runsToday: 19, conversionRate: '31%' },
  { id: 'AUTO-03', name: 'Table Reservation Intake', trigger: 'Keyword: book / table', status: 'active', runsToday: 27, conversionRate: '84%' },
  { id: 'AUTO-04', name: 'Bulk & Catering Enquiry Capture', trigger: 'Guest count >= 20', status: 'active', runsToday: 6, conversionRate: '50%' },
  { id: 'AUTO-05', name: 'Post-Visit Feedback & Rating', trigger: '2 hrs after bill settlement', status: 'active', runsToday: 64, conversionRate: '44%' },
  { id: 'AUTO-06', name: 'Staff Handover & Escalation', trigger: 'Complaint / Manager request', status: 'active', runsToday: 5, conversionRate: '100%' }
];

db.deliveryLogs = [
  { id: 'MSG-901', phone: '+91 98300 41201', template: 'order_status_update', status: 'read', time: '4:56 PM', error: null },
  { id: 'MSG-902', phone: '+91 98301 22901', template: 'payment_link_reminder', status: 'delivered', time: '4:32 PM', error: null },
  { id: 'MSG-903', phone: '+91 98302 99123', template: 'birthday_heritage_offer', status: 'failed', time: '3:10 PM', error: '131026: Customer opted out of marketing' },
  { id: 'MSG-904', phone: '+91 98300 77812', template: 'catering_quote_ready', status: 'read', time: '2:15 PM', error: null }
];

// 8. Dine-in: Reservations, Waitlist, Tables & QR Sessions, Dining Bills
db.reservations = [
  { id: 'RES-301', customerId: 'anirban', guestName: 'Anirban Chatterjee', phone: '+91 98300 41201', outletId: 'outlet_ballygunge', date: '2026-12-08', slot: '8:00 PM', guests: 4, occasion: 'Family Dinner', seatingPref: 'Heritage Verandah', status: 'requested', notes: 'High chair not needed; prefers quiet corner' },
  { id: 'RES-302', customerId: 'priyanka', guestName: 'Priyanka Sen', phone: '+91 98301 22901', outletId: 'outlet_saltlake', date: '2026-12-08', slot: '7:30 PM', guests: 8, occasion: 'Corporate Team Dinner', seatingPref: 'Private Dining', status: 'confirmed', notes: 'Pre-ordered 2 Royal Seafood Platters' },
  { id: 'RES-303', customerId: 'sanjay', guestName: 'Sanjay Dutta', phone: '+91 98300 77812', outletId: 'outlet_ballygunge', date: '2026-12-08', slot: '1:30 PM', guests: 6, occasion: 'Anniversary', seatingPref: 'Main Heritage Hall', status: 'seated', notes: 'Table T-04 assigned' },
  { id: 'RES-304', customerId: 'rahul', guestName: 'Rahul Banerjee', phone: '+91 98302 99123', outletId: 'outlet_parkstreet', date: '2026-12-09', slot: '8:30 PM', guests: 2, occasion: 'Date Night', seatingPref: 'Window Booth', status: 'under_review', notes: 'Requested live Rabindra Sangeet view' }
];

db.waitlist = [
  { id: 'WL-01', guestName: 'Rituparna Ghosh', phone: '+91 98311 44092', outletId: 'outlet_ballygunge', guests: 4, quotedWait: '20 mins', arrivedAt: '4:50 PM', status: 'waiting' },
  { id: 'WL-02', guestName: 'Debanjan Paul', phone: '+91 98312 77811', outletId: 'outlet_parkstreet', guests: 2, quotedWait: '10 mins', arrivedAt: '5:02 PM', status: 'waiting' }
];

db.tables = [
  { id: 'TBL-BLG-01', outletId: 'outlet_ballygunge', floor: 'Ground — Heritage Hall', tableNo: 'T-01', capacity: 4, status: 'available', waiter: 'Suman Roy', qrSession: null },
  { id: 'TBL-BLG-04', outletId: 'outlet_ballygunge', floor: 'Ground — Heritage Hall', tableNo: 'T-04', capacity: 6, status: 'occupied', waiter: 'Suman Roy', qrSession: { sessionId: 'QR-8812', guestName: 'Sanjay Dutta', startedAt: '4:35 PM', active: true } },
  { id: 'TBL-BLG-08', outletId: 'outlet_ballygunge', floor: 'First — Verandah', tableNo: 'T-08', capacity: 4, status: 'reserved', waiter: 'Bikash Das', qrSession: null },
  { id: 'TBL-SLK-02', outletId: 'outlet_saltlake', floor: 'Corporate Wing', tableNo: 'S-02', capacity: 8, status: 'reserved', waiter: 'Tapas Sen', qrSession: null },
  { id: 'TBL-PKS-05', outletId: 'outlet_parkstreet', floor: 'Main Dining', tableNo: 'P-05', capacity: 4, status: 'occupied', waiter: 'Anupam Ghosh', qrSession: { sessionId: 'QR-8819', guestName: 'Walk-in Guest', startedAt: '4:48 PM', active: true } }
];

db.diningBills = [
  { id: 'BILL-2026-881', outletId: 'outlet_ballygunge', tableNo: 'T-04', customerId: 'sanjay', guestName: 'Sanjay Dutta', orderId: '#D-4412', subtotal: 2579, discount: 200, tax: 119, grandTotal: 2498, redeemCode: '6BP-GOLD-200', status: 'open', paymentMethod: null },
  { id: 'BILL-2026-879', outletId: 'outlet_parkstreet', tableNo: 'P-05', customerId: 'rahul', guestName: 'Rahul Banerjee', orderId: '#W-9849', subtotal: 1998, discount: 0, tax: 100, grandTotal: 2098, redeemCode: null, status: 'settled', paymentMethod: 'upi' }
];

// 9. Bulk Orders & Catering
db.cateringEnquiries = [
  {
    id: 'CAT-204',
    customerId: 'sanjay',
    clientName: 'Sanjay Dutta (Family Wedding Reception)',
    phone: '+91 98300 77812',
    outletId: 'outlet_ballygunge',
    occasion: 'Wedding Reception',
    eventDate: '2027-01-18',
    eventTime: '7:00 PM',
    guestCount: 150,
    venue: 'Ballygunge Cultural Lawns, Kolkata',
    serviceType: 'Full-Service Live Counters & Staffing',
    dietaryNotes: '30% Pure Veg section, separate Jain counter',
    budget: 275000,
    stage: 'quote_sent',
    capacityApproved: true,
    quotes: [
      { version: 'v1', perPerson: 1650, setupCharges: 22000, tax: 13475, total: 282975, status: 'superseded', createdAt: '2026-12-05' },
      { version: 'v2', perPerson: 1550, setupCharges: 18000, tax: 12525, total: 263025, status: 'sent', createdAt: '2026-12-07' }
    ],
    advanceRequired: 80000,
    advancePaid: 0,
    balanceDue: 263025,
    productionChecklist: ['Confirm 30kg fresh Bhetki & Golda Prawn procurement', 'Assign 12 heritage liveried servers', 'Pack 150 brass thali sets']
  },
  {
    id: 'CAT-205',
    customerId: 'priyanka',
    clientName: 'TCS Kolkata — Annual Heritage Lunch',
    phone: '+91 98301 22901',
    outletId: 'outlet_saltlake',
    occasion: 'Corporate Townhall',
    eventDate: '2026-12-20',
    eventTime: '1:00 PM',
    guestCount: 80,
    venue: 'Gitanjali Park Auditorium, New Town',
    serviceType: 'Executive Meal Boxes + Dessert Counter',
    dietaryNotes: '50 Non-Veg Thali Boxes, 30 Veg Thali Boxes',
    budget: 85000,
    stage: 'advance_verified',
    capacityApproved: true,
    quotes: [
      { version: 'v1', perPerson: 950, setupCharges: 4500, tax: 4025, total: 84525, status: 'accepted', createdAt: '2026-12-04' }
    ],
    advanceRequired: 40000,
    advancePaid: 40000,
    balanceDue: 44525,
    productionChecklist: ['80 branded eco-boxes ready', 'Dispatch van scheduled for 11:45 AM']
  }
];

// 10. Loyalty, Offers & Personal Redeem Codes
db.loyaltyRules = {
  earnRatePer100: 5,
  pointValueInr: 1,
  minEligibleSpend: 300,
  maxRedemptionPercent: 20,
  expiryDays: 365,
  exclusions: ['Alcohol', 'Packaging Charges', 'Delivery Fee'],
  tiers: [
    { name: 'Member', minSpend: 0, multiplier: 1.0 },
    { name: 'Royal Silver', minSpend: 15000, multiplier: 1.25 },
    { name: 'Heritage Gold', minSpend: 35000, multiplier: 1.5 }
  ]
};

db.pointsLedger = [
  { id: 'PTS-501', customerId: 'anirban', customerName: 'Anirban Chatterjee', type: 'earned', points: 70, ref: '#W-9851', outletId: 'outlet_ballygunge', date: '2026-12-08', note: 'WhatsApp delivery order' },
  { id: 'PTS-502', customerId: 'sanjay', customerName: 'Sanjay Dutta', type: 'reserved', points: -200, ref: 'BILL-2026-881', outletId: 'outlet_ballygunge', date: '2026-12-08', note: 'Reserved against T-04 dining bill' },
  { id: 'PTS-503', customerId: 'priyanka', customerName: 'Priyanka Sen', type: 'redeemed', points: -150, ref: '#W-9850', outletId: 'outlet_saltlake', date: '2026-12-08', note: 'Applied at checkout' },
  { id: 'PTS-504', customerId: 'rahul', customerName: 'Rahul Banerjee', type: 'adjusted', points: 100, ref: 'APR-102', outletId: 'outlet_parkstreet', date: '2026-12-07', note: 'Manager-approved goodwill credit' }
];

db.offers = [
  { id: 'OFF-01', title: 'Heritage Gold ₹200 Dining Privilege', type: 'dining', discountType: 'flat', discountValue: 200, minSpend: 1200, outlets: ['all'], segment: 'High Spenders', usageLimit: 1, stackable: false, validUntil: '2026-12-31', active: true },
  { id: 'OFF-02', title: 'Birthday 15% Off + Free Rosogolla', type: 'birthday', discountType: 'percentage', discountValue: 15, maxDiscount: 500, minSpend: 800, outlets: ['all'], segment: 'All Fan Club', usageLimit: 1, stackable: false, validUntil: '2026-12-31', active: true },
  { id: 'OFF-03', title: 'WhatsApp Direct 10% Checkout', type: 'online', discountType: 'percentage', discountValue: 10, maxDiscount: 300, minSpend: 700, outlets: ['all'], segment: 'Delivery Customers', usageLimit: 3, stackable: false, validUntil: '2026-12-31', active: true }
];

db.redeemCodes = [
  { code: '6BP-ANIR-BDAY', offerId: 'OFF-02', offerTitle: 'Birthday 15% Off + Free Rosogolla', customerId: 'anirban', customerName: 'Anirban Chatterjee', status: 'issued', issuedAt: '2026-12-08', expiresAt: '2026-12-21', billRef: null, outletId: null },
  { code: '6BP-GOLD-200', offerId: 'OFF-01', offerTitle: 'Heritage Gold ₹200 Dining Privilege', customerId: 'sanjay', customerName: 'Sanjay Dutta', status: 'reserved', issuedAt: '2026-12-01', expiresAt: '2026-12-31', billRef: 'BILL-2026-881', outletId: 'outlet_ballygunge' },
  { code: '6BP-PRIY-WA10', offerId: 'OFF-03', offerTitle: 'WhatsApp Direct 10% Checkout', customerId: 'priyanka', customerName: 'Priyanka Sen', status: 'redeemed', issuedAt: '2026-12-05', expiresAt: '2026-12-31', billRef: '#W-9850', outletId: 'outlet_saltlake' }
];

// 11. Marketing Attribution, Events, Customer Videos & Feedback/Complaints
db.attributionSettings = {
  windowDays: 7,
  method: 'last_non_direct_whatsapp_click',
  deduplicateRepeatOrders: true,
  utmPrefix: '6bp_wa_'
};

db.events = [
  { id: 'EVT-01', title: 'Winter Hilsa & Pithe Puli Utsav', outletId: 'outlet_ballygunge', date: '2026-12-19', time: '7:30 PM', capacity: 80, booked: 62, ticketPrice: 1499, status: 'open', guests: [{ name: 'Anirban Chatterjee', seats: 2, dietary: 'Non-Veg', paid: true, checkedIn: false }, { name: 'Sanjay Dutta', seats: 4, dietary: 'Mixed', paid: true, checkedIn: false }] },
  { id: 'EVT-02', title: 'Christmas Eve Heritage Dinner', outletId: 'outlet_parkstreet', date: '2026-12-24', time: '8:00 PM', capacity: 70, booked: 48, ticketPrice: 1899, status: 'open', guests: [{ name: 'Priyanka Sen', seats: 2, dietary: 'Non-Veg', paid: true, checkedIn: false }] }
];

db.customerVideos = [
  { id: 'VID-01', customerId: 'anirban', customerName: 'Anirban Chatterjee', source: 'WhatsApp Chat Attachment', caption: 'Unboxing Daab Chingri at home — incredible aroma!', submittedAt: '2026-12-07', moderationStatus: 'approved', consentStatus: 'granted', consentText: 'I grant 6 Ballygunge Place permission to feature this video on Instagram & WhatsApp promo pages.', publishedChannels: ['Instagram Reels', 'Promo Page'] },
  { id: 'VID-02', customerId: 'priyanka', customerName: 'Priyanka Sen', source: 'Direct Upload', caption: 'Team dinner celebration at Salt Lake Sector V', submittedAt: '2026-12-08', moderationStatus: 'pending_review', consentStatus: 'requested', consentText: 'Pending customer WhatsApp reply YES to publishing terms.', publishedChannels: [] }
];

db.feedbackComplaints = [
  { id: 'FB-101', customerId: 'anirban', customerName: 'Anirban Chatterjee', outletId: 'outlet_ballygunge', rating: 5, category: 'Food Quality', comment: 'Daab Chingri & Bhapa Ilish were extraordinary as always.', priority: 'low', owner: 'Joydeep Sen', status: 'resolved', createdAt: '2026-12-07' },
  { id: 'FB-102', customerId: 'rahul', customerName: 'Rahul Banerjee', outletId: 'outlet_parkstreet', rating: 2, category: 'Delivery Delay', comment: 'Order arrived 20 mins late and packaging lid was slightly loose.', priority: 'high', owner: 'Debashis Mukherjee', status: 'in_progress', createdAt: '2026-12-08' }
];

// 12. Finance: Payment Transactions & Refund Requests
db.paymentTransactions = [
  { id: 'TXN-88201', refId: '#W-9851', type: 'order', customerName: 'Anirban Chatterjee', outletId: 'outlet_ballygunge', channel: 'whatsapp', paymentMethod: 'upi', amount: 1520, gatewayFee: 0, status: 'verified', reconciled: true, timestamp: '2026-12-08 4:56 PM' },
  { id: 'TXN-88202', refId: '#W-9850', type: 'order', customerName: 'Priyanka Sen', outletId: 'outlet_saltlake', channel: 'whatsapp', paymentMethod: 'card', amount: 1684, gatewayFee: 34, status: 'verified', reconciled: true, timestamp: '2026-12-08 4:31 PM' },
  { id: 'TXN-88203', refId: 'CAT-205', type: 'catering_advance', customerName: 'TCS Kolkata', outletId: 'outlet_saltlake', channel: 'catering', paymentMethod: 'bank_transfer', amount: 40000, gatewayFee: 0, status: 'verified', reconciled: true, timestamp: '2026-12-05 11:20 AM' },
  { id: 'TXN-88204', refId: '#W-9849', type: 'order', customerName: 'Rahul Banerjee', outletId: 'outlet_parkstreet', channel: 'website', paymentMethod: 'upi', amount: 2148, gatewayFee: 0, status: 'pending', reconciled: false, timestamp: '2026-12-08 4:16 PM' }
];

db.refundRequests = [
  { id: 'REF-401', txnId: 'TXN-88204', orderId: '#W-9849', customerName: 'Rahul Banerjee', outletId: 'outlet_parkstreet', amount: 250, reason: 'Partial goodwill refund for packaging spillage', status: 'pending_approval', requestedBy: 'Support Team', approvedBy: null, createdAt: '2026-12-08' }
];

// 13. Approvals, Users & 9 Roles, Integrations (Sandbox Mode), Audit Trail & System Settings
db.approvals = [
  { id: 'APR-101', type: 'refund', title: 'Partial Refund ₹250 — Rahul Banerjee (#W-9849)', outletId: 'outlet_parkstreet', requestedBy: 'Support Team', amount: 250, status: 'pending', createdAt: '2026-12-08 4:45 PM' },
  { id: 'APR-102', type: 'collection_variance', title: 'Park Street EOD Cash Variance (-₹400)', outletId: 'outlet_parkstreet', requestedBy: 'Debashis Mukherjee', amount: 400, status: 'pending', createdAt: '2026-12-08 10:50 PM' },
  { id: 'APR-103', type: 'catering_quote', title: 'Wedding Catering Quote v2 (₹2,63,025) — Sanjay Dutta', outletId: 'outlet_ballygunge', requestedBy: 'Catering Desk', amount: 263025, status: 'pending', createdAt: '2026-12-07 6:15 PM' },
  { id: 'APR-104', type: 'loyalty_adjustment', title: 'Manual +150 Points Adjustment — Priyanka Sen', outletId: 'outlet_saltlake', requestedBy: 'Subhasish Roy', amount: 150, status: 'pending', createdAt: '2026-12-08 2:30 PM' }
];

db.users = [
  { id: 'USR-01', name: 'Joydeep Sen', email: 'joydeep@6ballygungeplace.in', role: 'Head Office', outlets: ['all'], approvalLimit: 500000, active: true },
  { id: 'USR-02', name: 'Subhasish Roy', email: 'subhasish@6ballygungeplace.in', role: 'Outlet Manager', outlets: ['outlet_saltlake'], approvalLimit: 10000, active: true },
  { id: 'USR-03', name: 'Debashis Mukherjee', email: 'debashis@6ballygungeplace.in', role: 'Outlet Manager', outlets: ['outlet_parkstreet'], approvalLimit: 10000, active: true },
  { id: 'USR-04', name: 'Riya Bose', email: 'riya.host@6ballygungeplace.in', role: 'Host', outlets: ['outlet_ballygunge'], approvalLimit: 0, active: true },
  { id: 'USR-05', name: 'Chef Pradip Das', email: 'kitchen.blg@6ballygungeplace.in', role: 'Kitchen', outlets: ['outlet_ballygunge'], approvalLimit: 0, active: true },
  { id: 'USR-06', name: 'Ananya Sen', email: 'catering@6ballygungeplace.in', role: 'Catering Sales', outlets: ['all'], approvalLimit: 25000, active: true },
  { id: 'USR-07', name: 'Soham Roy', email: 'finance@6ballygungeplace.in', role: 'Finance', outlets: ['all'], approvalLimit: 100000, active: true }
];

db.roles = [
  { name: 'Head Office', modules: ['all'], canExport: true, maxDiscountPct: 100, approvalLimit: 500000 },
  { name: 'Outlet Manager', modules: ['overview', 'customers', 'conversations', 'commerce', 'dinein', 'loyalty', 'finance'], canExport: true, maxDiscountPct: 20, approvalLimit: 10000 },
  { name: 'Cashier', modules: ['commerce', 'dinein', 'loyalty', 'finance'], canExport: false, maxDiscountPct: 5, approvalLimit: 500 },
  { name: 'Host', modules: ['dinein', 'customers'], canExport: false, maxDiscountPct: 0, approvalLimit: 0 },
  { name: 'Kitchen', modules: ['commerce'], canExport: false, maxDiscountPct: 0, approvalLimit: 0 },
  { name: 'Catering Sales', modules: ['catering', 'customers', 'conversations'], canExport: true, maxDiscountPct: 10, approvalLimit: 25000 },
  { name: 'Marketing', modules: ['marketing', 'experiences', 'loyalty', 'customers'], canExport: true, maxDiscountPct: 15, approvalLimit: 15000 },
  { name: 'Support', modules: ['conversations', 'customers', 'commerce', 'experiences'], canExport: false, maxDiscountPct: 10, approvalLimit: 1000 },
  { name: 'Finance', modules: ['finance', 'reports', 'catering'], canExport: true, maxDiscountPct: 0, approvalLimit: 100000 }
];

db.integrations = [
  { id: 'INT-WA', name: 'WhatsApp Cloud API (Meta)', mode: 'sandbox', status: 'simulated', lastSync: '2026-12-08 5:12 PM', failures: 0, retryQueue: 0, note: 'META_ACCESS_TOKEN not configured — running in Sandbox Simulator' },
  { id: 'INT-CAT', name: 'Meta Commerce Catalog Sync', mode: 'sandbox', status: 'simulated', lastSync: '2026-12-08 4:30 PM', failures: 0, retryQueue: 0, note: 'CRM is source of truth for menu & prices' },
  { id: 'INT-PAY', name: 'Razorpay / UPI Payment Gateway', mode: 'sandbox', status: 'simulated', lastSync: '2026-12-08 4:56 PM', failures: 1, retryQueue: 1, note: '1 webhook callback pending verification (TXN-88204)' },
  { id: 'INT-DEL', name: 'Delivery Partner Dispatch (Porter/Shadowfax)', mode: 'sandbox', status: 'simulated', lastSync: '2026-12-08 4:35 PM', failures: 0, retryQueue: 0, note: 'Simulated rider assignment active' },
  { id: 'INT-WEB', name: '6BP Storefront & Promo Pages', mode: 'sandbox', status: 'connected', lastSync: '2026-12-08 5:00 PM', failures: 0, retryQueue: 0, note: 'Served locally via Express' }
];

db.auditTrail = [
  { id: 'AUD-1001', timestamp: '2026-12-08T16:56:00+05:30', actor: 'System Rules Engine', role: 'System', action: 'PAYMENT_VERIFIED', entity: 'Order', entityId: '#W-9851', outletId: 'outlet_ballygunge', before: 'unpaid', after: 'paid', reason: 'UPI payment confirmed; order awaiting kitchen acceptance' },
  { id: 'AUD-1002', timestamp: '2026-12-08T16:40:00+05:30', actor: 'Joydeep Sen', role: 'Head Office', action: 'DATA_MODEL_MIGRATION', entity: 'Outlets', entityId: 'all', outletId: 'all', before: '6 outlets incl. WhatsApp Hub', after: '5 physical branches; WhatsApp as sales channel', reason: 'Eliminated channel/payment double counting' }
];

db.systemSettings = {
  brandName: '6 Ballygunge Place',
  sourceOfTruth: 'CRM-owned (All-in-one)',
  sandboxMode: true,
  currency: 'INR',
  gstRatePercent: 5,
  receiptPrefix: '6BP-INV',
  retentionDays: 730
};

fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
console.log('Successfully upgraded db.json with all 10 CRM modules and data-model fixes.');
