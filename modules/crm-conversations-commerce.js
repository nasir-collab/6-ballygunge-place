(function () {
  const { api, money, outletName, activeOutlet, toast } = window.CRM;

  // ==========================================
  // MODULE 3: WHATSAPP COMMUNICATION (Templates, 4-Option Menu, Automations, Delivery Logs)
  // ==========================================
  window.CRM.register('conversations', async function (root, subtab) {
    const data = await api('/conversations-meta');
    const tab = subtab || 'templates';

    root.innerHTML = `
      <div class="crm-subtabs">
        <button class="crm-subtab-btn" onclick="window.CRM.openRoute('native:inbox')">← Unified Inbox & Simulator</button>
        <button class="crm-subtab-btn ${tab === 'templates' ? 'active' : ''}" onclick="window.CRM.openRoute('conversations:templates')">Templates (${data.templates.length})</button>
        <button class="crm-subtab-btn ${tab === 'automation' ? 'active' : ''}" onclick="window.CRM.openRoute('conversations:automation')">4-Option Menu & Automations</button>
        <button class="crm-subtab-btn ${tab === 'followups' ? 'active' : ''}" onclick="window.CRM.openRoute('conversations:followups')">Delivery Monitoring (${data.deliveryLogs.length})</button>
      </div>
      <div id="conv-body"></div>
    `;

    const body = root.querySelector('#conv-body');

    if (tab === 'templates') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-file-lines" style="color:var(--bp-crimson);"></i> Create Heritage Message Template Draft</h3></div>
          <form id="add-tpl-form" class="crm-form-inline">
            <div class="crm-field"><label>Template Name</label><input name="name" required placeholder="e.g. poila_boishakh_invite"></div>
            <div class="crm-field"><label>Category</label><select name="category"><option>UTILITY</option><option>MARKETING</option></select></div>
            <div class="crm-field"><label>Language</label><select name="language"><option value="en_IN">English (IN)</option><option value="bn_IN">Bengali (IN)</option><option value="hi_IN">Hindi (IN)</option></select></div>
            <div class="crm-field" style="min-width:260px;"><label>Message Body (with {{1}} vars)</label><input name="body" required placeholder="Namaskar {{1}}, enjoy our festive Bengali thali..."></div>
            <button type="submit" class="crm-btn-sm primary" style="height:35px;">Submit Draft</button>
          </form>
        </div>
        <div class="crm-card">
          <div class="crm-card-header">
            <h3><i class="fa-brands fa-whatsapp" style="color:#188642;"></i> Approved &amp; Pending Bengali Heritage Templates</h3>
            <span class="crm-pill gold">${data.templates.length} Branded Templates</span>
          </div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Name</th><th>Category</th><th>Lang</th><th>Message Preview</th><th>Status</th><th>Inspect</th></tr></thead>
              <tbody>
                ${data.templates.map((t, idx) => `
                  <tr>
                    <td><code>${t.name}</code></td>
                    <td><span class="crm-pill blue">${t.category}</span></td>
                    <td>${t.language}</td>
                    <td style="max-width:400px;font-size:12.5px;color:var(--bp-ink-soft);line-height:1.45;">${t.body}</td>
                    <td><span class="crm-pill ${t.status === 'approved' ? 'green' : 'amber'}">${t.status.replace('_', ' ')}</span></td>
                    <td><button class="crm-btn-sm" data-tpl-preview="${idx}"><i class="fa-regular fa-eye"></i> Preview</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div id="tpl-live-preview-box" style="display:none;margin-top:18px;padding-top:16px;border-top:1px dashed var(--border-color);"></div>
        </div>
      `;
      body.querySelectorAll('[data-tpl-preview]').forEach(btn => {
        btn.addEventListener('click', () => {
          const tpl = data.templates[Number(btn.dataset.tplPreview)];
          if (!tpl) return;
          const rendered = (tpl.body || '')
            .replace(/\{\{1\}\}/g, 'Anirban Chatterjee')
            .replace(/\{\{2\}\}/g, '#W-6BP-2048')
            .replace(/\{\{3\}\}/g, '₹2,450')
            .replace(/\{\{4\}\}/g, 'Ballygunge Flagship (4 Guests)');
          const box = body.querySelector('#tpl-live-preview-box');
          box.style.display = 'block';
          box.innerHTML = `
            <div style="text-align:center;font-size:12px;font-weight:700;color:var(--bp-crimson);text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">
              Live Branded WhatsApp Preview — <code>${tpl.name}</code>
            </div>
            <div class="wa-preview-shell">
              <div class="wa-preview-header">
                <img src="https://ik.imagekit.io/x0v0dcp2t/images/logo-1.png" alt="6BP" onerror="this.style.display='none'">
                <div>
                  <div style="font-weight:700;font-size:13px;">6 Ballygunge Place <i class="fa-solid fa-circle-check" style="color:#4ADE80;font-size:11px;"></i></div>
                  <div style="font-size:10.5px;opacity:0.85;">Official WhatsApp Business Account</div>
                </div>
              </div>
              <div class="wa-preview-bubble">${rendered}</div>
              <div class="wa-preview-footer">
                <span>6 Ballygunge Place · Atithyeota</span>
                <span>Just now ✓✓</span>
              </div>
            </div>
          `;
          box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });
      body.querySelector('#add-tpl-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        await api('/templates', { method: 'POST', body: fd });
        toast('Template draft submitted for approval.');
        window.CRM.openRoute('conversations:templates');
      });
    } else if (tab === 'automation') {
      const menu = data.customerMenuConfig || { openingOptions: [] };
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-sitemap" style="color:#DAA520;"></i> WhatsApp Customer Menu (4 Opening Options)</h3></div>
          <p style="font-size:13px;color:var(--bp-ink-muted);margin-bottom:14px;">Greeting: <em style="color:var(--bp-ink);">"${menu.greeting}"</em></p>
          <div class="crm-grid-4">
            ${(menu.openingOptions || []).map(opt => `
              <div class="crm-kpi-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <strong style="color:var(--bp-crimson);"><i class="fa-solid ${opt.icon}"></i> ${opt.label}</strong>
                  <span class="crm-pill green">Active</span>
                </div>
                <ul style="margin:0;padding-left:16px;font-size:12px;color:var(--bp-ink-soft);line-height:1.7;">
                  ${(opt.branches || []).map(b => `<li>${b}</li>`).join('')}
                </ul>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-robot" style="color:#15803D;"></i> Automation Journeys (Deterministic Rules + Heritage Templates)</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Journey</th><th>Trigger</th><th>Channel</th><th>Runs Today</th><th>Conversion</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${data.automations.map(a => `
                  <tr>
                    <td><strong>${a.name}</strong></td>
                    <td>${a.trigger}</td>
                    <td><span class="crm-pill blue">${a.channel || 'WhatsApp'}</span></td>
                    <td>${a.runsToday}</td>
                    <td><span class="crm-pill gold">${a.conversionRate}</span></td>
                    <td><span class="crm-pill ${a.status === 'active' ? 'green' : 'gray'}">${a.status}</span></td>
                    <td><button class="crm-btn-sm" data-auto="${a.id}">${a.status === 'active' ? 'Pause' : 'Activate'}</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-auto]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/automations/${btn.dataset.auto}`, { method: 'PUT', body: {} });
          toast('Automation journey toggled.');
          window.CRM.openRoute('conversations:automation');
        });
      });
    } else {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-satellite-dish" style="color:#60a5fa;"></i> WhatsApp Message Delivery & Opt-out Monitoring</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Message ID</th><th>Recipient</th><th>Template</th><th>Status</th><th>Time</th><th>Error / Opt-out</th><th>Action</th></tr></thead>
              <tbody>
                ${data.deliveryLogs.map(l => `
                  <tr>
                    <td><code>${l.id}</code></td>
                    <td>${l.phone || l.recipient || '—'}</td>
                    <td><code>${l.template}</code></td>
                    <td><span class="crm-pill ${l.status === 'read' ? 'green' : l.status === 'delivered' ? 'blue' : 'red'}">${l.status}</span></td>
                    <td>${l.time}</td>
                    <td style="font-size:12px;color:#f87171;">${l.error || '—'}</td>
                    <td>${l.status === 'failed' ? `<button class="crm-btn-sm" data-retry="${l.id}">Retry</button>` : '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-retry]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/delivery-logs/${btn.dataset.retry}/retry`, { method: 'POST' });
          toast('Message retry dispatched.');
          window.CRM.openRoute('conversations:followups');
        });
      });
    }
  });

  // ==========================================
  // MODULE 4: MENU, CATALOG & ORDERING (Decoupled Statuses, KDS, Delivery)
  // ==========================================
  window.CRM.register('commerce', async function (root, subtab) {
    const data = await api('/orders?outletId=' + encodeURIComponent(activeOutlet()));
    const orders = data.orders || [];
    const products = data.products || [];
    const tab = subtab || 'orders';

    root.innerHTML = `
      <div class="crm-subtabs">
        <button class="crm-subtab-btn ${tab === 'orders' ? 'active' : ''}" onclick="window.CRM.openRoute('commerce:orders')">Orders & Staff Entry (${orders.length})</button>
        <button class="crm-subtab-btn ${tab === 'menu' ? 'active' : ''}" onclick="window.CRM.openRoute('commerce:menu')">Menu Master (${products.length})</button>
        <button class="crm-subtab-btn" onclick="window.CRM.openRoute('native:catalog')">Catalog Sync</button>
        <button class="crm-subtab-btn ${tab === 'kitchen' ? 'active' : ''}" onclick="window.CRM.openRoute('commerce:kitchen')">Kitchen Display (KDS)</button>
        <button class="crm-subtab-btn ${tab === 'delivery' ? 'active' : ''}" onclick="window.CRM.openRoute('commerce:delivery')">Delivery Dispatch</button>
      </div>
      <div id="commerce-body"></div>
    `;

    const body = root.querySelector('#commerce-body');

    if (tab === 'orders') {
      const ORDER_STEPS = [
        { value: 'placed', label: 'Placed' },
        { value: 'accepted', label: 'Accepted' },
        { value: 'ready', label: 'Ready' },
        { value: 'out_for_delivery', label: 'Out for delivery' },
        { value: 'delivered', label: 'Delivered' },
        { value: 'completed', label: 'Completed' }
      ];
      const normalizeOrderStep = (o) => {
        const raw = (o.orderStatus || '').toLowerCase();
        if (ORDER_STEPS.some(s => s.value === raw)) return raw;
        if (raw === 'new' || raw === 'confirmed') return 'placed';
        if (raw === 'preparing') return 'accepted';
        if (o.deliveryStatus === 'out_for_delivery') return 'out_for_delivery';
        if (o.deliveryStatus === 'delivered') return 'delivered';
        if (o.status === 'shipped') return 'completed';
        return 'placed';
      };
      const stepLabel = (val) => (ORDER_STEPS.find(s => s.value === val) || { label: val }).label;
      const stepPillClass = (val) => {
        if (val === 'completed' || val === 'delivered') return 'green';
        if (val === 'placed') return 'amber';
        if (val === 'ready' || val === 'out_for_delivery') return 'gold';
        return 'blue';
      };

      const activeOrdersCount = orders.filter(o => normalizeOrderStep(o) !== 'completed').length;
      const completedOrdersCount = orders.length - activeOrdersCount;

      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-plus-circle" style="color:var(--bp-crimson);"></i> Staff Order Entry (Deterministic Pricing, Tax & Points Rules)</h3></div>
          <form id="staff-order-form" class="crm-form-inline">
            <div class="crm-field"><label>Customer Name</label><input name="customerName" required placeholder="e.g. Anirban Chatterjee"></div>
            <div class="crm-field"><label>Fulfilling Branch</label>
              <select name="outletId">
                <option value="outlet_ballygunge">Ballygunge Flagship</option>
                <option value="outlet_saltlake">Salt Lake Sector V</option>
                <option value="outlet_parkstreet">Park Street</option>
                <option value="outlet_southcity">South City Mall</option>
                <option value="outlet_newtown">New Town</option>
              </select>
            </div>
            <div class="crm-field"><label>Sales Channel</label>
              <select name="channel"><option value="whatsapp">WhatsApp</option><option value="website">Website</option><option value="dine_in">Dine-in</option><option value="takeaway">Takeaway</option><option value="swiggy">Swiggy</option></select>
            </div>
            <div class="crm-field"><label>Order Type</label>
              <select name="orderType"><option value="delivery">Delivery</option><option value="takeaway">Takeaway</option><option value="dine_in">Dine-in</option></select>
            </div>
            <div class="crm-field"><label>Dish</label>
              <select name="productId">${products.map(p => `<option value="${p.id}">${p.name} (₹${p.price})</option>`).join('')}</select>
            </div>
            <div class="crm-field" style="max-width:80px;"><label>Qty</label><input name="qty" type="number" min="1" value="1"></div>
            <div class="crm-field"><label>Payment Method</label>
              <select name="paymentMethod"><option value="upi">UPI</option><option value="card">Card</option><option value="cash">Cash</option><option value="bank_transfer">Bank Transfer</option></select>
            </div>
            <button type="submit" class="crm-btn-sm primary" style="height:35px;">Create Order</button>
          </form>
        </div>

        <div class="crm-card">
          <div class="crm-card-header">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <h3><i class="fa-solid fa-fire-flame-curved" style="color:var(--bp-crimson);"></i> Live Orders &amp; WhatsApp Buyer Updates</h3>
              <span class="crm-pill amber">${activeOrdersCount} Active</span>
              <span class="crm-pill green">${completedOrdersCount} Completed</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;" id="orders-filter-bar">
              <button type="button" class="crm-btn-sm primary" data-ord-filter="active">Active Orders (${activeOrdersCount})</button>
              <button type="button" class="crm-btn-sm" data-ord-filter="all">All Orders (${orders.length})</button>
              <button type="button" class="crm-btn-sm" data-ord-filter="completed">Completed (${completedOrdersCount})</button>
            </div>
          </div>
          <p style="font-size:12px;color:var(--bp-ink-muted);margin-bottom:14px;">
            <i class="fa-brands fa-whatsapp" style="color:#188642;"></i> Updating any order's status automatically sends a branded <strong>6 Ballygunge Place</strong> heritage update to the buyer's WhatsApp thread &amp; delivery log.
          </p>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Order</th><th>Customer &amp; Branch</th><th>Channel / Method</th><th>Items</th><th>Total</th><th>Payment</th><th>Order Status Flow (Notify Buyer)</th></tr></thead>
              <tbody id="orders-table-body">
                ${orders.map(o => {
                  const step = normalizeOrderStep(o);
                  const stepIdx = ORDER_STEPS.findIndex(s => s.value === step);
                  const nextStep = stepIdx >= 0 && stepIdx < ORDER_STEPS.length - 1 ? ORDER_STEPS[stepIdx + 1] : null;
                  const paymentStatus = o.paymentStatus || (o.status === 'paid' ? 'paid' : 'pending');
                  const orderType = o.orderType || 'delivery';
                  const channel = o.channel || o.source || 'whatsapp';
                  const paymentMethod = o.paymentMethod || 'online';
                  const totalVal = o.totalAmount !== undefined ? money(o.totalAmount) : (o.total || '₹0');
                  const isActive = step !== 'completed';
                  return `
                  <tr data-order-active="${isActive ? 'true' : 'false'}">
                    <td>
                      <strong>${o.id}</strong>
                      ${isActive ? '<span class="crm-pill gold" style="margin-left:4px;font-size:9.5px;padding:1px 6px;">Active</span>' : ''}
                      <div style="font-size:11px;color:var(--bp-ink-muted);">${orderType}</div>
                    </td>
                    <td>${o.customer || 'Valued Guest'}<div style="font-size:11px;color:var(--bp-ink-muted);">${outletName(o.outletId || 'outlet_ballygunge')}</div></td>
                    <td><span class="crm-pill blue">${channel}</span> <span class="crm-pill gray">${paymentMethod}</span></td>
                    <td style="font-size:12px;max-width:210px;">${o.products || '—'}</td>
                    <td><strong>${totalVal}</strong></td>
                    <td><span class="crm-pill ${paymentStatus === 'paid' ? 'green' : 'amber'}">${paymentStatus}</span></td>
                    <td>
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <select class="order-status-select" data-order-id="${encodeURIComponent(o.id)}" data-customer="${(o.customer || 'Guest').replace(/"/g, '&quot;')}" style="padding:5px 8px;border-radius:7px;border:1px solid rgba(181,133,42,0.4);background:#FFFDF9;color:var(--bp-ink);font-size:12px;font-weight:600;cursor:pointer;">
                          ${ORDER_STEPS.map(s => `<option value="${s.value}" ${s.value === step ? 'selected' : ''}>${s.label}</option>`).join('')}
                        </select>
                        ${nextStep ? `<button type="button" class="crm-btn-sm primary order-next-btn" data-order-id="${encodeURIComponent(o.id)}" data-next-status="${nextStep.value}" data-next-label="${nextStep.label}" data-customer="${(o.customer || 'Guest').replace(/"/g, '&quot;')}" title="Advance & notify buyer on WhatsApp">${nextStep.label.replace(/^\d+\.\s*/, '')} →</button>` : `<span class="crm-pill green"><i class="fa-solid fa-check"></i> Done</span>`}
                      </div>
                    </td>
                  </tr>
                `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      // Filter Active / All / Completed (default: show Active Orders first)
      const applyOrderFilter = (mode) => {
        body.querySelectorAll('#orders-filter-bar [data-ord-filter]').forEach(b => {
          b.classList.toggle('primary', b.dataset.ordFilter === mode);
        });
        body.querySelectorAll('#orders-table-body tr').forEach(tr => {
          const isAct = tr.dataset.orderActive === 'true';
          if (mode === 'active') tr.style.display = isAct ? '' : 'none';
          else if (mode === 'completed') tr.style.display = !isAct ? '' : 'none';
          else tr.style.display = '';
        });
      };
      applyOrderFilter('active');
      body.querySelectorAll('#orders-filter-bar [data-ord-filter]').forEach(btn => {
        btn.addEventListener('click', () => applyOrderFilter(btn.dataset.ordFilter));
      });

      const updateOrderFlow = async (encodedId, newStatus, customerName) => {
        const res = await api(`/orders/${encodedId}/status`, {
          method: 'PATCH',
          body: { orderStatus: newStatus }
        });
        const label = stepLabel(newStatus);
        toast(`Order ${decodeURIComponent(encodedId)} → ${label}. WhatsApp update sent to ${customerName}!`);
        window.CRM.openRoute('commerce:orders');
        return res;
      };

      body.querySelectorAll('.order-status-select').forEach(sel => {
        sel.addEventListener('change', async () => {
          sel.disabled = true;
          await updateOrderFlow(sel.dataset.orderId, sel.value, sel.dataset.customer);
        });
      });

      body.querySelectorAll('.order-next-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          await updateOrderFlow(btn.dataset.orderId, btn.dataset.nextStatus, btn.dataset.customer);
        });
      });

      body.querySelector('#staff-order-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        await api('/orders', {
          method: 'POST',
          body: {
            customerName: fd.customerName,
            outletId: fd.outletId,
            channel: fd.channel,
            orderType: fd.orderType,
            paymentMethod: fd.paymentMethod,
            paymentStatus: 'paid',
            items: [{ productId: fd.productId, qty: Number(fd.qty || 1) }]
          }
        });
        toast('Order created with deterministic tax/packaging calculation!');
        window.CRM.openRoute('commerce:orders');
      });
    } else if (tab === 'menu') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Menu Master (Allergens, Schedules, Packaging & Catalog Mapping)</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Dish & SKU</th><th>Category</th><th>Price / Pack</th><th>Schedule</th><th>Allergens</th><th>Prep Time</th><th>Stock</th><th>Meta ID</th></tr></thead>
              <tbody>
                ${products.map(p => `
                  <tr>
                    <td><strong>${p.name}</strong> <span class="crm-pill ${p.isVeg ? 'green' : 'red'}">${p.isVeg ? 'Veg' : 'Non-Veg'}</span><div style="font-size:11px;color:#94a3b8;">${p.sku}</div></td>
                    <td>${p.category}</td>
                    <td><strong>${money(p.price)}</strong> <span style="font-size:11px;color:#94a3b8;">(+₹${p.packagingCharge || 25})</span></td>
                    <td><span class="crm-pill gold">${(p.mealSchedule || 'all_day').replace('_', ' ')}</span></td>
                    <td style="font-size:12px;">${(p.allergens || []).join(', ')}</td>
                    <td>${p.prepTime}</td>
                    <td><span class="crm-pill ${p.stockStatus === 'in_stock' ? 'green' : 'red'}">${p.stockCount} left</span></td>
                    <td><code>${p.catalogId || '—'}</code></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === 'kitchen') {
      const kdsOrders = orders.filter(o => o.orderStatus !== 'completed' && o.orderStatus !== 'cancelled');
      const nextMap = { new: 'accepted', accepted: 'preparing', preparing: 'ready', ready: 'completed' };
      body.innerHTML = `
        <div class="crm-grid-3">
          ${kdsOrders.map(o => {
            const st = o.orderStatus || 'new';
            const paySt = o.paymentStatus || (o.status === 'paid' ? 'paid' : 'pending');
            const oType = (o.orderType || 'delivery').toUpperCase();
            return `
            <div class="crm-card" style="border-top:3px solid ${st === 'new' ? '#D97706' : st === 'preparing' ? '#1D4ED8' : '#15803D'};">
              <div class="crm-card-header">
                <h3>${o.id} · ${oType}</h3>
                <span class="crm-pill ${paySt === 'paid' ? 'green' : 'amber'}">${paySt}</span>
              </div>
              <div style="font-size:12px;color:var(--bp-ink-muted);margin-bottom:8px;">${outletName(o.outletId || 'outlet_ballygunge')} · ${o.customer || 'Valued Guest'}</div>
              <div style="font-size:13.5px;color:var(--bp-ink);font-weight:600;margin-bottom:8px;">${o.products || '—'}</div>
              ${o.kitchenNotes ? `<div style="font-size:12px;background:#FEF3C7;color:#92400E;padding:6px 8px;border-radius:6px;margin-bottom:10px;"><i class="fa-solid fa-note-sticky"></i> ${o.kitchenNotes}</div>` : ''}
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="crm-pill blue">Kitchen: ${st}</span>
                ${nextMap[st] ? `<button class="crm-btn-sm primary" data-kds="${encodeURIComponent(o.id)}" data-next="${nextMap[st]}">Mark ${nextMap[st]}</button>` : ''}
              </div>
            </div>
          `;
          }).join('') || '<div class="crm-card">No active kitchen tickets right now.</div>'}
        </div>
      `;
      body.querySelectorAll('[data-kds]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/orders/${btn.dataset.kds}/status`, { method: 'PATCH', body: { orderStatus: btn.dataset.next } });
          toast(`Kitchen ticket advanced to ${btn.dataset.next}.`);
          window.CRM.openRoute('commerce:kitchen');
        });
      });
    } else if (tab === 'delivery') {
      const delOrders = orders.filter(o => o.orderType === 'delivery');
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Delivery Dispatch & Rider Handover</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Order</th><th>Outlet</th><th>Customer</th><th>Kitchen Status</th><th>Delivery Status</th><th>Rider / Provider</th><th>Action</th></tr></thead>
              <tbody>
                ${delOrders.map(o => `
                  <tr>
                    <td><strong>${o.id}</strong></td>
                    <td>${outletName(o.outletId)}</td>
                    <td>${o.customer}</td>
                    <td><span class="crm-pill blue">${o.orderStatus}</span></td>
                    <td><span class="crm-pill ${o.deliveryStatus === 'delivered' ? 'green' : 'amber'}">${o.deliveryStatus}</span></td>
                    <td>${o.rider ? `${o.rider.name} (${o.rider.provider})` : '<span style="color:#94a3b8;">Unassigned</span>'}</td>
                    <td>
                      ${o.deliveryStatus === 'unassigned' ? `<button class="crm-btn-sm primary" data-del="${encodeURIComponent(o.id)}" data-step="assigned">Assign Rider</button>` : ''}
                      ${o.deliveryStatus === 'assigned' ? `<button class="crm-btn-sm" data-del="${encodeURIComponent(o.id)}" data-step="picked_up">Mark Picked Up</button>` : ''}
                      ${o.deliveryStatus === 'picked_up' ? `<button class="crm-btn-sm primary" data-del="${encodeURIComponent(o.id)}" data-step="delivered">Confirm Handover</button>` : ''}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-del]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const step = btn.dataset.step;
          const payload = { deliveryStatus: step };
          if (step === 'assigned') payload.rider = { name: 'Tapas Mondal', provider: '6BP Fleet', phone: '+91 98305 11902', eta: '22 mins' };
          if (step === 'delivered') payload.orderStatus = 'completed';
          await api(`/orders/${btn.dataset.del}/status`, { method: 'PATCH', body: payload });
          toast(`Delivery updated to ${step}.`);
          window.CRM.openRoute('commerce:delivery');
        });
      });
    }
  });
})();
