const express = require('express');
const router = express.Router();
const { readDB, writeDB, appendAudit } = require('../lib/db');
const { calculateOrderTotals, validateRedeemCode, reconcileChannelAndPayment } = require('../lib/rules');

const filterByOutlet = (arr = [], outletId) => {
  if (!outletId || outletId === 'all') return arr;
  return arr.filter(item => !item.outletId || item.outletId === outletId || item.preferredOutlet === outletId);
};

// 0. Bootstrap & Sandbox Metadata
router.get('/bootstrap', (req, res) => {
  const db = readDB();
  const isLiveWA = Boolean(process.env.META_ACCESS_TOKEN && process.env.PHONE_NUMBER_ID);
  const pendingApprovals = (db.approvals || []).filter(a => a.status === 'pending').length;
  const openComplaints = (db.feedbackComplaints || []).filter(f => f.status !== 'resolved').length;
  const pendingReservations = (db.reservations || []).filter(r => r.status === 'requested' || r.status === 'under_review').length;
  res.json({
    systemSettings: db.systemSettings || { sandboxMode: !isLiveWA, sourceOfTruth: 'CRM-owned (All-in-one)' },
    isLiveWhatsApp: isLiveWA,
    outlets: db.outlets || [],
    badges: {
      approvals: pendingApprovals,
      alerts: openComplaints + pendingReservations + pendingApprovals,
      reservations: pendingReservations,
      ordersAwaitingKitchen: (db.orders || []).filter(o => o.orderStatus === 'new').length
    }
  });
});

// 1. Overview: Executive Dashboard, Outlet Performance, Funnel, Alerts & Approvals
router.get('/overview', (req, res) => {
  const db = readDB();
  const outletId = req.query.outletId || 'all';
  const collections = filterByOutlet(db.dailyCollections || [], outletId);
  const orders = filterByOutlet(db.orders || [], outletId);
  const reservations = filterByOutlet(db.reservations || [], outletId);
  const catering = filterByOutlet(db.cateringEnquiries || [], outletId);
  const refunds = filterByOutlet(db.refundRequests || [], outletId);
  const approvals = filterByOutlet(db.approvals || [], outletId);
  const customers = Object.values(db.customers || {});

  const totalSales = collections.reduce((s, c) => s + Number(c.grossTotal || 0), 0);
  const totalTarget = collections.reduce((s, c) => s + Number(c.target || 0), 0);
  const cancelledCount = orders.filter(o => o.orderStatus === 'cancelled').length;
  const avgBillValue = orders.length ? Math.round(orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0) / orders.length) : 0;

  const channelTotals = { dineIn: 0, whatsapp: 0, website: 0, swiggy: 0, takeaway: 0, catering: 0 };
  const paymentTotals = { cash: 0, upi: 0, card: 0, bankTransfer: 0, aggregatorPrepaid: 0 };
  collections.forEach(c => {
    const ch = c.channelBreakdown || {};
    const pm = c.paymentMethodBreakdown || {};
    Object.keys(channelTotals).forEach(k => { channelTotals[k] += Number(ch[k] || 0); });
    Object.keys(paymentTotals).forEach(k => { paymentTotals[k] += Number(pm[k] || 0); });
  });

  const alerts = [
    ...orders.filter(o => o.paymentStatus === 'paid' && o.orderStatus === 'new').map(o => ({
      id: `ALT-ORD-${o.id}`, severity: 'high', category: 'Kitchen Acceptance',
      title: `Order ${o.id} is PAID (₹${o.totalAmount}) and awaiting kitchen acceptance`,
      outletId: o.outletId, targetSection: 'commerce:kitchen'
    })),
    ...reservations.filter(r => r.status === 'requested' || r.status === 'under_review').map(r => ({
      id: `ALT-RES-${r.id}`, severity: 'medium', category: 'Reservation Request',
      title: `${r.guestName} requested table for ${r.guests} on ${r.date} at ${r.slot}`,
      outletId: r.outletId, targetSection: 'dinein:reservations'
    })),
    ...collections.filter(c => Number(c.variance || 0) !== 0).map(c => ({
      id: `ALT-VAR-${c.id}`, severity: 'high', category: 'Collection Discrepancy',
      title: `${c.outletName} has a ₹${c.variance} cash drawer variance`,
      outletId: c.outletId, targetSection: 'finance:eod'
    })),
    ...approvals.filter(a => a.status === 'pending').map(a => ({
      id: `ALT-APR-${a.id}`, severity: 'medium', category: 'Pending Approval',
      title: a.title, outletId: a.outletId, targetSection: 'overview:approvals'
    }))
  ];

  res.json({
    kpis: {
      todaySales: totalSales,
      targetSales: totalTarget,
      achievementPct: totalTarget ? Number(((totalSales / totalTarget) * 100).toFixed(1)) : 0,
      ordersCount: orders.length,
      reservationsCount: reservations.length,
      cateringCount: catering.length,
      newMembers: customers.length,
      repeatCustomers: customers.filter(c => (c.visitCount || 0) >= 3).length,
      pendingPayments: orders.filter(o => o.paymentStatus !== 'paid').length,
      pendingRefunds: refunds.filter(r => r.status === 'pending_approval').length,
      avgBillValue,
      cancellationRate: orders.length ? Number(((cancelledCount / orders.length) * 100).toFixed(1)) : 0
    },
    funnel: [
      { stage: 'WhatsApp / Web Enquiry', count: 312, pct: 100 },
      { stage: 'Menu Viewed', count: 218, pct: 70 },
      { stage: 'Cart Created', count: 124, pct: 40 },
      { stage: 'Checkout Initiated', count: 88, pct: 28 },
      { stage: 'Verified Payment', count: 74, pct: 24 },
      { stage: 'Completed Order', count: 69, pct: 22 }
    ],
    channelTotals,
    paymentTotals,
    reconciliation: reconcileChannelAndPayment(channelTotals, paymentTotals),
    outletPerformance: collections.map(c => ({
      outletId: c.outletId,
      outletName: c.outletName,
      actual: c.grossTotal,
      target: c.target,
      pct: c.target ? Number(((c.grossTotal / c.target) * 100).toFixed(1)) : 0,
      variance: c.variance || 0,
      status: c.status
    })),
    alerts,
    approvals
  });
});

// 2. Customers, Fan Club, Segments, Consent & Corporate Accounts
router.get('/customers', (req, res) => {
  const db = readDB();
  const list = Object.entries(db.customers || {}).map(([id, c]) => ({ id, ...c }));
  res.json({ customers: list, corporateAccounts: db.corporateAccounts || [] });
});

router.post('/customers', (req, res) => {
  const db = readDB();
  const { name, phone, preferredOutlet, birthday, language, address, tags = [], marketingOptIn = true } = req.body;
  if (!name || !phone) return res.status(400).json({ error: 'Name and WhatsApp phone are required.' });
  const id = name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) + '_' + Date.now().toString().slice(-3);
  const newCustomer = {
    name,
    phone,
    email: req.body.email || '',
    avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=DAA520&color=000`,
    status: 'Online',
    agentTakeover: false,
    unreadCount: 0,
    cart: [],
    messages: [],
    memberId: `6BP-FC-${Math.floor(1200 + Math.random() * 800)}`,
    fanClubStatus: 'active',
    fanClubTier: 'Member',
    joinSource: req.body.joinSource || 'CRM Manual Entry',
    preferredOutlet: preferredOutlet || 'outlet_ballygunge',
    birthday: birthday || '',
    language: language || 'English',
    addresses: address ? [address] : [],
    tags: Array.isArray(tags) ? tags : String(tags).split(',').map(t => t.trim()).filter(Boolean),
    segments: ['New Members'],
    loyaltyPoints: 50,
    lifetimeSpend: 0,
    visitCount: 0,
    assignedAgent: 'Unassigned',
    queue: 'unassigned',
    consent: { marketingOptIn: Boolean(marketingOptIn), source: 'CRM Registration', date: new Date().toISOString().slice(0, 10), channels: marketingOptIn ? ['whatsapp'] : [], suppressionHistory: [] },
    privateNotes: [],
    followUps: []
  };
  db.customers[id] = newCustomer;
  appendAudit(db, { action: 'CUSTOMER_CREATED', entity: 'Customer', entityId: id, outletId: newCustomer.preferredOutlet, after: { name, phone, memberId: newCustomer.memberId } });
  writeDB(db);
  res.status(201).json({ id, customer: newCustomer });
});

router.post('/customers/:id/notes', (req, res) => {
  const db = readDB();
  const cust = db.customers?.[req.params.id];
  if (!cust) return res.status(404).json({ error: 'Customer not found' });
  cust.privateNotes = cust.privateNotes || [];
  const note = { id: `N-${Date.now().toString().slice(-5)}`, author: req.body.author || 'Joydeep Sen', time: new Date().toISOString().slice(0, 10), text: req.body.text || '' };
  cust.privateNotes.unshift(note);
  writeDB(db);
  res.json({ note, privateNotes: cust.privateNotes });
});

router.put('/customers/:id/consent', (req, res) => {
  const db = readDB();
  const cust = db.customers?.[req.params.id];
  if (!cust) return res.status(404).json({ error: 'Customer not found' });
  const prev = cust.consent ? { ...cust.consent } : null;
  const optIn = Boolean(req.body.marketingOptIn);
  cust.consent = cust.consent || { suppressionHistory: [] };
  cust.consent.marketingOptIn = optIn;
  cust.consent.date = new Date().toISOString().slice(0, 10);
  cust.consent.source = req.body.source || 'CRM Preference Update';
  cust.consent.channels = optIn ? (req.body.channels || ['whatsapp']) : [];
  if (!optIn) {
    cust.consent.suppressionHistory = cust.consent.suppressionHistory || [];
    cust.consent.suppressionHistory.unshift({ date: cust.consent.date, reason: req.body.reason || 'Opted out via CRM' });
  }
  appendAudit(db, { action: 'CONSENT_UPDATED', entity: 'Customer', entityId: req.params.id, before: prev, after: cust.consent, reason: req.body.reason || '' });
  writeDB(db);
  res.json({ consent: cust.consent });
});

router.post('/corporate', (req, res) => {
  const db = readDB();
  db.corporateAccounts = db.corporateAccounts || [];
  const corp = {
    id: `CORP-${String(db.corporateAccounts.length + 1).padStart(2, '0')}`,
    companyName: req.body.companyName,
    gstin: req.body.gstin || '',
    billingAddress: req.body.billingAddress || '',
    creditLimit: Number(req.body.creditLimit || 100000),
    creditTerms: req.body.creditTerms || 'Net 15 Days',
    outstandingBalance: 0,
    authorisedBuyers: req.body.buyerName ? [{ name: req.body.buyerName, role: 'Primary Buyer', phone: req.body.buyerPhone || '' }] : [],
    status: 'approved',
    preferredOutlet: req.body.preferredOutlet || 'outlet_ballygunge'
  };
  db.corporateAccounts.push(corp);
  appendAudit(db, { action: 'CORPORATE_CREATED', entity: 'CorporateAccount', entityId: corp.id, after: corp });
  writeDB(db);
  res.status(201).json(corp);
});

// 3. Conversations: Templates, Customer Menu, Automations, Delivery Logs
router.get('/conversations-meta', (req, res) => {
  const db = readDB();
  res.json({
    templates: db.templates || [],
    customerMenuConfig: db.customerMenuConfig || { openingOptions: [] },
    automations: db.automations || [],
    deliveryLogs: db.deliveryLogs || []
  });
});

router.post('/templates', (req, res) => {
  const db = readDB();
  db.templates = db.templates || [];
  const tpl = {
    id: `TPL-${String(db.templates.length + 1).padStart(2, '0')}`,
    name: req.body.name || 'custom_template',
    category: req.body.category || 'UTILITY',
    language: req.body.language || 'en_IN',
    status: 'pending_approval',
    variables: req.body.variables || ['customer_name'],
    body: req.body.body || ''
  };
  db.templates.unshift(tpl);
  writeDB(db);
  res.status(201).json(tpl);
});

router.put('/automations/:id', (req, res) => {
  const db = readDB();
  const auto = (db.automations || []).find(a => a.id === req.params.id);
  if (!auto) return res.status(404).json({ error: 'Automation not found' });
  auto.status = req.body.status || (auto.status === 'active' ? 'paused' : 'active');
  writeDB(db);
  res.json(auto);
});

router.post('/delivery-logs/:id/retry', (req, res) => {
  const db = readDB();
  const log = (db.deliveryLogs || []).find(l => l.id === req.params.id);
  if (!log) return res.status(404).json({ error: 'Delivery log not found' });
  log.status = 'delivered';
  log.error = null;
  log.time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  writeDB(db);
  res.json(log);
});

// 4. Commerce: Orders (Decoupled Statuses), Staff Order Entry, KDS & Delivery Dispatch
router.get('/orders', (req, res) => {
  const db = readDB();
  const orders = filterByOutlet(db.orders || [], req.query.outletId);
  res.json({ orders, products: db.products || [] });
});

router.post('/orders', (req, res) => {
  const db = readDB();
  const { customerId, customerName, outletId = 'outlet_ballygunge', channel = 'whatsapp', orderType = 'delivery', items = [], paymentMethod = 'upi', paymentStatus = 'unpaid', kitchenNotes = '' } = req.body;
  const calc = calculateOrderTotals({
    items,
    products: db.products || [],
    orderType,
    couponDiscount: req.body.couponDiscount || 0,
    pointsToRedeem: req.body.pointsToRedeem || 0,
    loyaltyRules: db.loyaltyRules || {}
  });
  if (calc.stockErrors.length) return res.status(400).json({ error: calc.stockErrors.join('; ') });

  const orderId = `#W-${Math.floor(9900 + Math.random() * 900)}`;
  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const newOrder = {
    id: orderId,
    customerId: customerId || 'walkin',
    customer: customerName || (db.customers?.[customerId]?.name) || 'Walk-in Guest',
    outletId,
    channel,
    orderType,
    items: calc.lineItems,
    products: calc.lineItems.map(i => `${i.name} × ${i.qty}`).join(', '),
    subtotal: calc.subtotal,
    tax: calc.tax,
    packagingTotal: calc.packagingTotal,
    deliveryFee: calc.deliveryFee,
    discount: calc.couponDiscount + calc.pointsDiscount,
    totalAmount: calc.grandTotal,
    total: `₹${calc.grandTotal.toFixed(2)}`,
    paymentMethod,
    orderStatus: 'new',
    paymentStatus,
    deliveryStatus: orderType === 'delivery' ? 'unassigned' : 'not_applicable',
    status: paymentStatus === 'paid' ? 'paid' : 'pending',
    source: channel,
    rider: null,
    kitchenNotes,
    createdAt: new Date().toISOString(),
    timeline: [{ time: nowStr, event: `Order created via ${channel} (${orderType}) — Total ₹${calc.grandTotal}` }]
  };

  db.orders = db.orders || [];
  db.orders.unshift(newOrder);
  if (calc.pointsEarned > 0 && db.customers?.[customerId]) {
    db.customers[customerId].loyaltyPoints = (db.customers[customerId].loyaltyPoints || 0) + calc.pointsEarned;
    db.pointsLedger = db.pointsLedger || [];
    db.pointsLedger.unshift({
      id: `PTS-${Date.now().toString().slice(-4)}`, customerId, customerName: newOrder.customer,
      type: 'earned', points: calc.pointsEarned, ref: orderId, outletId, date: new Date().toISOString().slice(0, 10), note: `Order ${orderId} earned points`
    });
  }
  appendAudit(db, { action: 'ORDER_CREATED', entity: 'Order', entityId: orderId, outletId, after: { totalAmount: calc.grandTotal, channel, paymentMethod } });
  writeDB(db);
  res.status(201).json({ order: newOrder, calculation: calc });
});

router.patch('/orders/:id/status', (req, res) => {
  const db = readDB();
  const id = decodeURIComponent(req.params.id);
  const order = (db.orders || []).find(o => o.id === id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const before = { orderStatus: order.orderStatus, paymentStatus: order.paymentStatus, deliveryStatus: order.deliveryStatus };

  if (req.body.orderStatus) {
    order.orderStatus = req.body.orderStatus;
    if (req.body.orderStatus === 'out_for_delivery' && !req.body.deliveryStatus) {
      order.deliveryStatus = 'out_for_delivery';
    } else if ((req.body.orderStatus === 'delivered' || req.body.orderStatus === 'completed') && order.orderType !== 'dine_in' && !req.body.deliveryStatus) {
      order.deliveryStatus = 'delivered';
    }
  }
  if (req.body.paymentStatus) order.paymentStatus = req.body.paymentStatus;
  if (req.body.deliveryStatus) order.deliveryStatus = req.body.deliveryStatus;
  if (req.body.rider) order.rider = req.body.rider;
  order.status = order.paymentStatus === 'paid' ? 'paid' : (order.orderStatus === 'completed' || order.orderStatus === 'delivered' ? 'shipped' : 'pending');

  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  order.timeline = order.timeline || [];
  order.timeline.push({ time: nowStr, event: req.body.note || `Updated status → Order: ${order.orderStatus}, Payment: ${order.paymentStatus}, Delivery: ${order.deliveryStatus}` });

  // Branded Bengali Heritage Step-by-Step Buyer Notification (only on actual state transitions, no duplicates)
  const stageChanged = (req.body.orderStatus && req.body.orderStatus !== before.orderStatus) ||
                       (req.body.deliveryStatus && req.body.deliveryStatus !== before.deliveryStatus);
  let notificationSent = false;
  let notificationPreview = '';
  if (stageChanged) {
    const guestName = order.customer || 'Valued Guest';
    const itemsText = order.products ? ` (${order.products})` : '';
    let tplName = 'order_status_update';
    let msgText = '';
    const st = order.orderStatus;

    if (st === 'placed' || st === 'new') {
      tplName = 'order_received';
      msgText = `🙏 *Order Placed — Your Bengali food journey begins!*\n\nNamaskar ${guestName}, we have received your order *${order.id}*${itemsText} at *6 Ballygunge Place*. Our kitchen will confirm shortly.`;
    } else if (st === 'accepted' || st === 'confirmed' || st === 'preparing') {
      tplName = 'order_preparing';
      msgText = `🔥 *Order Accepted & Being Prepared!*\n\nNamaskar ${guestName}, our Ballygunge Kitchen has accepted your order *${order.id}*. Good things take time, especially when tradition meets flavour!`;
    } else if (st === 'ready') {
      tplName = 'order_ready_dispatch';
      msgText = `🍲 *Order Ready for Dispatch!*\n\nNamaskar ${guestName}, your order *${order.id}* has passed our Ballygunge Kitchen quality check and is packed piping hot in heritage thermal packaging.`;
    } else if (st === 'out_for_delivery' || order.deliveryStatus === 'out_for_delivery' || order.deliveryStatus === 'dispatched') {
      tplName = 'order_ready_dispatch';
      msgText = `🛵 *Out for Delivery!*\n\nYour favourite Bengali flavours from *6 Ballygunge Place* (Order *${order.id}*) are on their way${order.rider && order.rider.name ? ` with ${order.rider.name}` : ''}. Get the table ready!`;
    } else if (st === 'delivered' || order.deliveryStatus === 'delivered') {
      tplName = 'order_delivered';
      msgText = `✨ *Shubho Bhojon! Order Delivered!*\n\nNamaskar ${guestName}, your order *${order.id}* has been delivered. We hope every bite brings warmth, happiness, and the unmistakable taste of Bengal to your table.`;
    } else if (st === 'completed') {
      tplName = 'feedback_invitation';
      msgText = `💛 *Thank You for Dining with 6 Ballygunge Place!*\n\nNamaskar ${guestName}, your order *${order.id}* is now complete. Every memorable meal deserves a story — reply anytime to share your experience with us!`;
    }

    if (msgText) {
      const matchedCust = (order.customerId && db.customers && db.customers[order.customerId]) ||
        Object.values(db.customers || {}).find(c =>
          c.name && order.customer && c.name.toLowerCase() === order.customer.toLowerCase()
        );
      db.deliveryLogs = db.deliveryLogs || [];
      db.deliveryLogs.unshift({
        id: 'MSG-' + Math.floor(10000 + Math.random() * 89999),
        phone: (matchedCust && matchedCust.phone) || guestName,
        recipient: guestName,
        template: tplName,
        status: 'delivered',
        time: nowStr,
        error: ''
      });
      if (matchedCust && Array.isArray(matchedCust.chatHistory)) {
        matchedCust.chatHistory.push({ sender: 'bot', text: msgText, time: nowStr, isTemplate: true, templateType: tplName });
        matchedCust.unread = (matchedCust.unread || 0) + 1;
      }
      notificationSent = true;
      notificationPreview = msgText;
    }
  }

  appendAudit(db, { action: 'ORDER_STATUS_UPDATED', entity: 'Order', entityId: order.id, outletId: order.outletId, before, after: { orderStatus: order.orderStatus, paymentStatus: order.paymentStatus, deliveryStatus: order.deliveryStatus } });
  writeDB(db);
  res.json({ ...order, notificationSent, notificationPreview });
});

// 5. Dine-in: Reservations, Waitlist, Tables & QR Sessions, Dining Bills
router.get('/dinein', (req, res) => {
  const db = readDB();
  const outletId = req.query.outletId;
  res.json({
    reservations: filterByOutlet(db.reservations || [], outletId),
    waitlist: filterByOutlet(db.waitlist || [], outletId),
    tables: filterByOutlet(db.tables || [], outletId),
    diningBills: filterByOutlet(db.diningBills || [], outletId)
  });
});

router.post('/reservations', (req, res) => {
  const db = readDB();
  db.reservations = db.reservations || [];
  const resObj = {
    id: `RES-${Math.floor(310 + Math.random() * 680)}`,
    customerId: req.body.customerId || null,
    guestName: req.body.guestName,
    phone: req.body.phone || '',
    outletId: req.body.outletId || 'outlet_ballygunge',
    date: req.body.date || new Date().toISOString().slice(0, 10),
    slot: req.body.slot || '8:00 PM',
    guests: Number(req.body.guests || 2),
    occasion: req.body.occasion || 'Dining',
    seatingPref: req.body.seatingPref || 'Main Hall',
    status: 'requested',
    notes: req.body.notes || ''
  };
  db.reservations.unshift(resObj);
  writeDB(db);
  res.status(201).json(resObj);
});

router.patch('/reservations/:id', (req, res) => {
  const db = readDB();
  const item = (db.reservations || []).find(r => r.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Reservation not found' });
  const before = item.status;
  item.status = req.body.status || item.status;
  if (req.body.slot) item.slot = req.body.slot;
  appendAudit(db, { action: 'RESERVATION_STATUS', entity: 'Reservation', entityId: item.id, outletId: item.outletId, before, after: item.status });
  writeDB(db);
  res.json(item);
});

router.patch('/tables/:id', (req, res) => {
  const db = readDB();
  const tbl = (db.tables || []).find(t => t.id === req.params.id);
  if (!tbl) return res.status(404).json({ error: 'Table not found' });
  if (req.body.status) tbl.status = req.body.status;
  if (req.body.action === 'open_qr') {
    tbl.status = 'occupied';
    tbl.qrSession = { sessionId: `QR-${Math.floor(1000 + Math.random() * 9000)}`, guestName: req.body.guestName || 'Walk-in Guest', startedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), active: true };
  } else if (req.body.action === 'close_qr') {
    tbl.status = 'available';
    tbl.qrSession = null;
  }
  writeDB(db);
  res.json(tbl);
});

router.post('/dining-bills/:id/settle', (req, res) => {
  const db = readDB();
  const bill = (db.diningBills || []).find(b => b.id === req.params.id);
  if (!bill) return res.status(404).json({ error: 'Bill not found' });
  bill.status = 'settled';
  bill.paymentMethod = req.body.paymentMethod || 'upi';
  // Confirm any reserved redeem code on this bill
  if (bill.redeemCode) {
    const codeRec = (db.redeemCodes || []).find(c => c.code === bill.redeemCode);
    if (codeRec && codeRec.status === 'reserved') codeRec.status = 'redeemed';
  }
  appendAudit(db, { action: 'DINING_BILL_SETTLED', entity: 'DiningBill', entityId: bill.id, outletId: bill.outletId, after: { paymentMethod: bill.paymentMethod, grandTotal: bill.grandTotal } });
  writeDB(db);
  res.json(bill);
});

// 6. Bulk Orders & Catering
router.get('/catering', (req, res) => {
  const db = readDB();
  res.json({ enquiries: filterByOutlet(db.cateringEnquiries || [], req.query.outletId) });
});

router.post('/catering', (req, res) => {
  const db = readDB();
  db.cateringEnquiries = db.cateringEnquiries || [];
  const guests = Number(req.body.guestCount || 50);
  const perPerson = Number(req.body.perPerson || 1200);
  const setup = Number(req.body.setupCharges || 10000);
  const subtotal = guests * perPerson + setup;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + tax;
  const enq = {
    id: `CAT-${Math.floor(210 + Math.random() * 780)}`,
    clientName: req.body.clientName,
    phone: req.body.phone || '',
    outletId: req.body.outletId || 'outlet_ballygunge',
    occasion: req.body.occasion || 'Event Catering',
    eventDate: req.body.eventDate || '2026-12-28',
    eventTime: req.body.eventTime || '7:00 PM',
    guestCount: guests,
    venue: req.body.venue || 'Kolkata',
    serviceType: req.body.serviceType || 'Full-Service Catering',
    dietaryNotes: req.body.dietaryNotes || '',
    budget: Number(req.body.budget || total),
    stage: 'new_enquiry',
    capacityApproved: false,
    quotes: [{ version: 'v1', perPerson, setupCharges: setup, tax, total, status: 'draft', createdAt: new Date().toISOString().slice(0, 10) }],
    advanceRequired: Math.round(total * 0.35),
    advancePaid: 0,
    balanceDue: total,
    productionChecklist: ['Kitchen capacity confirmation', 'Raw material indent', 'Packaging & dispatch']
  };
  db.cateringEnquiries.unshift(enq);
  db.deliveryLogs = db.deliveryLogs || [];
  db.deliveryLogs.unshift({
    id: 'MSG-' + Math.floor(10000 + Math.random() * 89999),
    recipient: enq.clientName || 'Prospective Host',
    template: 'enquiry_acknowledgement',
    status: 'delivered',
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    error: ''
  });
  writeDB(db);
  res.status(201).json(enq);
});

router.patch('/catering/:id/stage', (req, res) => {
  const db = readDB();
  const enq = (db.cateringEnquiries || []).find(c => c.id === req.params.id);
  if (!enq) return res.status(404).json({ error: 'Catering enquiry not found' });
  const before = enq.stage;
  enq.stage = req.body.stage || enq.stage;
  if (req.body.advancePaid !== undefined) {
    enq.advancePaid = Number(req.body.advancePaid);
    const latestTotal = enq.quotes?.[enq.quotes.length - 1]?.total || enq.budget;
    enq.balanceDue = Math.max(0, latestTotal - enq.advancePaid);
  }
  if (enq.stage !== before && (enq.stage === 'quoted' || enq.stage === 'confirmed')) {
    db.deliveryLogs = db.deliveryLogs || [];
    db.deliveryLogs.unshift({
      id: 'MSG-' + Math.floor(10000 + Math.random() * 89999),
      recipient: enq.clientName || 'Prospective Host',
      template: enq.stage === 'quoted' ? 'catering_quote_ready' : 'reservation_confirmed',
      status: 'delivered',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      error: ''
    });
  }
  appendAudit(db, { action: 'CATERING_STAGE_UPDATED', entity: 'Catering', entityId: enq.id, outletId: enq.outletId, before, after: enq.stage });
  writeDB(db);
  res.json(enq);
});

// 7. Loyalty, Offers & Personal Redeem Codes
router.get('/loyalty', (req, res) => {
  const db = readDB();
  res.json({
    rules: db.loyaltyRules || {},
    ledger: db.pointsLedger || [],
    offers: db.offers || [],
    redeemCodes: db.redeemCodes || []
  });
});

router.put('/loyalty/rules', (req, res) => {
  const db = readDB();
  db.loyaltyRules = { ...(db.loyaltyRules || {}), ...req.body };
  appendAudit(db, { action: 'LOYALTY_RULES_UPDATED', entity: 'LoyaltyRules', entityId: 'global', after: db.loyaltyRules });
  writeDB(db);
  res.json(db.loyaltyRules);
});

router.post('/redeem-codes/issue', (req, res) => {
  const db = readDB();
  const offer = (db.offers || []).find(o => o.id === req.body.offerId);
  const cust = db.customers?.[req.body.customerId];
  if (!offer || !cust) return res.status(400).json({ error: 'Valid offer and customer required.' });
  const code = `6BP-${cust.name.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, 'X')}-${Math.floor(1000 + Math.random() * 8999)}`;
  const rec = {
    code,
    offerId: offer.id,
    offerTitle: offer.title,
    customerId: req.body.customerId,
    customerName: cust.name,
    status: 'issued',
    issuedAt: new Date().toISOString().slice(0, 10),
    expiresAt: offer.validUntil || '2026-12-31',
    billRef: null,
    outletId: null
  };
  db.redeemCodes = db.redeemCodes || [];
  db.redeemCodes.unshift(rec);
  writeDB(db);
  res.status(201).json(rec);
});

router.post('/redeem-codes/validate', (req, res) => {
  const db = readDB();
  const { code, customerId, outletId, billAmount } = req.body;
  const codeRecord = (db.redeemCodes || []).find(c => c.code.toUpperCase() === String(code || '').trim().toUpperCase());
  const offer = codeRecord ? (db.offers || []).find(o => o.id === codeRecord.offerId) : null;
  const result = validateRedeemCode({ codeRecord, offer, customerId, outletId, billAmount });
  res.json(result);
});

router.post('/redeem-codes/:code/transition', (req, res) => {
  const db = readDB();
  const rec = (db.redeemCodes || []).find(c => c.code === req.params.code);
  if (!rec) return res.status(404).json({ error: 'Code not found' });
  const before = rec.status;
  rec.status = req.body.status || rec.status;
  if (req.body.billRef !== undefined) rec.billRef = req.body.billRef;
  if (req.body.outletId !== undefined) rec.outletId = req.body.outletId;
  appendAudit(db, { action: 'REDEEM_CODE_TRANSITION', entity: 'RedeemCode', entityId: rec.code, outletId: rec.outletId || 'all', before, after: rec.status });
  writeDB(db);
  res.json(rec);
});

// 8. Marketing Attribution & Experiences (Events, Videos, Consent, Feedback/Complaints)
router.get('/experiences', (req, res) => {
  const db = readDB();
  res.json({
    attributionSettings: db.attributionSettings || {},
    events: filterByOutlet(db.events || [], req.query.outletId),
    customerVideos: db.customerVideos || [],
    feedbackComplaints: filterByOutlet(db.feedbackComplaints || [], req.query.outletId)
  });
});

router.patch('/videos/:id', (req, res) => {
  const db = readDB();
  const vid = (db.customerVideos || []).find(v => v.id === req.params.id);
  if (!vid) return res.status(404).json({ error: 'Video not found' });
  if (req.body.moderationStatus) vid.moderationStatus = req.body.moderationStatus;
  if (req.body.consentStatus) vid.consentStatus = req.body.consentStatus;
  writeDB(db);
  res.json(vid);
});

router.patch('/feedback/:id', (req, res) => {
  const db = readDB();
  const fb = (db.feedbackComplaints || []).find(f => f.id === req.params.id);
  if (!fb) return res.status(404).json({ error: 'Feedback not found' });
  if (req.body.status) fb.status = req.body.status;
  if (req.body.owner) fb.owner = req.body.owner;
  writeDB(db);
  res.json(fb);
});

// 9. Finance: Payment Transactions, Refunds, EOD Lock/Reopen & Channel/Payment Reconciliation
router.get('/finance', (req, res) => {
  const db = readDB();
  const outletId = req.query.outletId;
  res.json({
    transactions: filterByOutlet(db.paymentTransactions || [], outletId),
    refunds: filterByOutlet(db.refundRequests || [], outletId),
    collections: filterByOutlet(db.dailyCollections || [], outletId)
  });
});

router.patch('/refunds/:id', (req, res) => {
  const db = readDB();
  const ref = (db.refundRequests || []).find(r => r.id === req.params.id);
  if (!ref) return res.status(404).json({ error: 'Refund request not found' });
  const before = ref.status;
  ref.status = req.body.status || 'approved';
  ref.approvedBy = req.body.approvedBy || 'Joydeep Sen';
  appendAudit(db, { action: 'REFUND_DECISION', entity: 'Refund', entityId: ref.id, outletId: ref.outletId, before, after: ref.status, reason: ref.reason });
  writeDB(db);
  res.json(ref);
});

router.post('/collections/:id/lock', (req, res) => {
  const db = readDB();
  const col = (db.dailyCollections || []).find(c => c.id === req.params.id);
  if (!col) return res.status(404).json({ error: 'Collection record not found' });
  col.locked = true;
  col.status = 'settled';
  appendAudit(db, { action: 'EOD_LOCKED', entity: 'DailyCollection', entityId: col.id, outletId: col.outletId, reason: 'Manager approved & locked EOD' });
  writeDB(db);
  res.json(col);
});

router.post('/collections/:id/reopen', (req, res) => {
  const db = readDB();
  const col = (db.dailyCollections || []).find(c => c.id === req.params.id);
  if (!col) return res.status(404).json({ error: 'Collection record not found' });
  const reason = req.body.reason || 'Audited correction requested';
  col.locked = false;
  col.status = 'pending_audit';
  col.reopenHistory = col.reopenHistory || [];
  col.reopenHistory.unshift({ timestamp: new Date().toISOString(), by: req.body.actor || 'Joydeep Sen', reason });
  appendAudit(db, { action: 'EOD_REOPENED', entity: 'DailyCollection', entityId: col.id, outletId: col.outletId, reason });
  writeDB(db);
  res.json(col);
});

// 10. Approvals, Reports & Administration
router.patch('/approvals/:id', (req, res) => {
  const db = readDB();
  const apr = (db.approvals || []).find(a => a.id === req.params.id);
  if (!apr) return res.status(404).json({ error: 'Approval not found' });
  const before = apr.status;
  apr.status = req.body.status || 'approved';
  apr.decidedBy = req.body.decidedBy || 'Joydeep Sen';
  apr.decidedAt = new Date().toISOString();
  appendAudit(db, { action: 'APPROVAL_DECISION', entity: 'Approval', entityId: apr.id, outletId: apr.outletId, before, after: apr.status, reason: req.body.reason || '' });
  writeDB(db);
  res.json(apr);
});

router.get('/admin', (req, res) => {
  const db = readDB();
  res.json({
    outlets: db.outlets || [],
    users: db.users || [],
    roles: db.roles || [],
    integrations: db.integrations || [],
    auditTrail: db.auditTrail || [],
    systemSettings: db.systemSettings || {}
  });
});

router.post('/admin/integrations/:id/retry', (req, res) => {
  const db = readDB();
  const intg = (db.integrations || []).find(i => i.id === req.params.id);
  if (!intg) return res.status(404).json({ error: 'Integration not found' });
  intg.failures = 0;
  intg.retryQueue = 0;
  intg.lastSync = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  appendAudit(db, { action: 'INTEGRATION_RETRY', entity: 'Integration', entityId: intg.id, reason: 'Manual retry triggered' });
  writeDB(db);
  res.json(intg);
});

// 11. Promotional Landing Pages Builder (Create, Clone, Edit, Delete, Publish)
function defaultPromoPage() {
  return {
    id: 'PROMO-01',
    slug: 'sunday-heritage-feast',
    isDefault: true,
    campaignName: 'Sunday Heritage Bengali Feast',
    status: 'published',
    validUntil: '2026-12-31',
    whatsappPhone: '+91 9007378887',
    ribbonText: 'Est. 2003  ✦  6, Dr. Amiya Bose Sarani, Ballygunge  ✦  Kolkata',
    bengaliEyebrow: 'রবিবারের মহাভোজ',
    englishEyebrow: 'Heritage Dining Special',
    heroTitle: 'Sunday Heritage',
    heroAccent: 'Bengali Feast',
    scriptTagline: 'A Taste of Kolkata’s Bonedi Bari Sundays',
    subtitle: 'Gather the family around the timeless warmth of undivided Bengal — savour our signature Daab Chingri, slow-braised Kosha Mangsho, and fragrant Bhapa Ilish, freshly prepared in our Ballygunge kitchen and delivered to your table.',
    dishes: [
      { badge: 'Signature', bnName: 'ডাব চিংড়ি', name: 'Daab Chingri', note: 'Jumbo prawns in creamy mustard & tender coconut', image: 'images/daab-chingri.jpg' },
      { badge: 'Sunday Classic', bnName: 'কষা মাংস ও লুচি', name: 'Kosha Mangsho', note: 'Slow-braised spiced mutton with golden puffed luchi', image: 'images/kosha-mangsho.jpg' },
      { badge: 'Chef’s Pride', bnName: 'ভাপা ইলিশ', name: 'Bhapa Ilish', note: 'Silver Hilsa steamed in shorshe-posto & green chili', image: 'images/bhapa-ilish.jpg' }
    ],
    discountValue: '20%',
    discountLabel: 'OFF',
    offerTitle: 'Exclusive Sunday Feast Privilege',
    offerPerk: 'Plus complimentary Bhapa Mishti Doi on WhatsApp orders',
    countdownLabel: 'Sunday Kitchen Closes In',
    countdownHours: 2,
    ctaText: 'Claim 20% Sunday Feast on WhatsApp',
    ctaHref: 'https://wa.me/919007378887?text=Namaskar%206%20Ballygunge%20Place!%20I%20would%20like%20to%20claim%20the%20Sunday%20Heritage%20Bengali%20Feast%20(20%25%20OFF)%20offer.',
    footerNote: 'Reviving the lost recipes of undivided Bengal since 2003 — curated by Chef Sushanta Sengupta & 6 Ballygunge Place.',
    updatedAt: new Date().toISOString()
  };
}

function ensurePromoPages(db) {
  if (!Array.isArray(db.promoPages) || db.promoPages.length === 0) {
    db.promoPages = [defaultPromoPage()];
  }
  return db.promoPages;
}

function slugifyPromo(str) {
  return String(str || 'promo-page')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'promo-page';
}

router.get('/promo-pages', (req, res) => {
  const db = readDB();
  const pages = ensurePromoPages(db);
  res.json({ pages });
});

router.get('/promo-pages/:slugOrId', (req, res) => {
  const db = readDB();
  const pages = ensurePromoPages(db);
  const key = decodeURIComponent(req.params.slugOrId || '').toLowerCase();
  const found = pages.find(p => p.slug.toLowerCase() === key || p.id.toLowerCase() === key) || pages[0];
  res.json(found);
});

router.post('/promo-pages', (req, res) => {
  const db = readDB();
  const pages = ensurePromoPages(db);
  const base = defaultPromoPage();
  let slug = slugifyPromo(req.body.slug || req.body.campaignName || 'new-promo');
  if (pages.some(p => p.slug === slug)) {
    slug = `${slug}-${Math.floor(100 + Math.random() * 899)}`;
  }
  const newPage = {
    ...base,
    ...req.body,
    id: `PROMO-${Math.floor(100 + Math.random() * 899)}`,
    slug,
    isDefault: false,
    dishes: Array.isArray(req.body.dishes) && req.body.dishes.length ? req.body.dishes : base.dishes,
    updatedAt: new Date().toISOString()
  };
  pages.unshift(newPage);
  appendAudit(db, { action: 'PROMO_PAGE_CREATED', entity: 'PromoPage', entityId: newPage.id, after: { slug: newPage.slug, campaignName: newPage.campaignName } });
  writeDB(db);
  res.status(201).json(newPage);
});

router.post('/promo-pages/:id/clone', (req, res) => {
  const db = readDB();
  const pages = ensurePromoPages(db);
  const src = pages.find(p => p.id === req.params.id || p.slug === req.params.id);
  if (!src) return res.status(404).json({ error: 'Promo page not found' });
  const copyNum = pages.length + 1;
  let slug = `${src.slug}-copy`;
  if (pages.some(p => p.slug === slug)) slug = `${src.slug}-copy-${copyNum}`;
  const cloned = {
    ...JSON.parse(JSON.stringify(src)),
    id: `PROMO-${Math.floor(100 + Math.random() * 899)}`,
    slug,
    isDefault: false,
    campaignName: `${src.campaignName} (Copy)`,
    status: 'draft',
    updatedAt: new Date().toISOString()
  };
  pages.unshift(cloned);
  appendAudit(db, { action: 'PROMO_PAGE_CLONED', entity: 'PromoPage', entityId: cloned.id, after: { clonedFrom: src.id, slug: cloned.slug } });
  writeDB(db);
  res.status(201).json(cloned);
});

router.put('/promo-pages/:id', (req, res) => {
  const db = readDB();
  const pages = ensurePromoPages(db);
  const idx = pages.findIndex(p => p.id === req.params.id || p.slug === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Promo page not found' });
  const current = pages[idx];
  const updated = {
    ...current,
    ...req.body,
    id: current.id,
    isDefault: current.isDefault,
    slug: req.body.slug ? slugifyPromo(req.body.slug) : current.slug,
    updatedAt: new Date().toISOString()
  };
  pages[idx] = updated;
  appendAudit(db, { action: 'PROMO_PAGE_UPDATED', entity: 'PromoPage', entityId: updated.id, after: { slug: updated.slug, status: updated.status } });
  writeDB(db);
  res.json(updated);
});

router.delete('/promo-pages/:id', (req, res) => {
  const db = readDB();
  const pages = ensurePromoPages(db);
  const idx = pages.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Promo page not found' });
  if (pages[idx].isDefault) return res.status(400).json({ error: 'Flagship promo page cannot be deleted. You can edit or clone it instead.' });
  const [removed] = pages.splice(idx, 1);
  appendAudit(db, { action: 'PROMO_PAGE_DELETED', entity: 'PromoPage', entityId: removed.id });
  writeDB(db);
  res.json({ deleted: true, id: removed.id });
});

module.exports = router;
