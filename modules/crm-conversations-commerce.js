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
          <div class="crm-card-header"><h3><i class="fa-solid fa-file-lines" style="color:#DAA520;"></i> Create Message Template Draft</h3></div>
          <form id="add-tpl-form" class="crm-form-inline">
            <div class="crm-field"><label>Template Name</label><input name="name" required placeholder="e.g. poila_boishakh_invite"></div>
            <div class="crm-field"><label>Category</label><select name="category"><option>UTILITY</option><option>MARKETING</option></select></div>
            <div class="crm-field"><label>Language</label><select name="language"><option value="en_IN">English (IN)</option><option value="bn_IN">Bengali (IN)</option><option value="hi_IN">Hindi (IN)</option></select></div>
            <div class="crm-field" style="min-width:260px;"><label>Message Body (with {{1}} vars)</label><input name="body" required placeholder="Hi {{1}}, enjoy our festive Bengali thali..."></div>
            <button type="submit" class="crm-btn-sm primary" style="height:35px;">Submit Draft</button>
          </form>
        </div>
        <div class="crm-card">
          <div class="crm-card-header"><h3>Approved & Pending WhatsApp Templates</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Name</th><th>Category</th><th>Lang</th><th>Preview</th><th>Status</th></tr></thead>
              <tbody>
                ${data.templates.map(t => `
                  <tr>
                    <td><code>${t.name}</code></td>
                    <td><span class="crm-pill blue">${t.category}</span></td>
                    <td>${t.language}</td>
                    <td style="max-width:420px;font-size:12.5px;color:#cbd5e1;">${t.body}</td>
                    <td><span class="crm-pill ${t.status === 'approved' ? 'green' : 'amber'}">${t.status.replace('_', ' ')}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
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
          <p style="font-size:12.5px;color:#94a3b8;margin-bottom:14px;">Greeting: <em style="color:#fff;">"${menu.greeting}"</em></p>
          <div class="crm-grid-4">
            ${(menu.openingOptions || []).map(opt => `
              <div class="crm-kpi-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <strong style="color:#DAA520;"><i class="fa-solid ${opt.icon}"></i> ${opt.label}</strong>
                  <span class="crm-pill green">Active</span>
                </div>
                <ul style="margin:0;padding-left:16px;font-size:12px;color:#cbd5e1;line-height:1.7;">
                  ${(opt.branches || []).map(b => `<li>${b}</li>`).join('')}
                </ul>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-robot" style="color:#10B981;"></i> Automation Journeys (Deterministic Rules + AI Assist)</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Journey</th><th>Trigger</th><th>Runs Today</th><th>Conversion</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${data.automations.map(a => `
                  <tr>
                    <td><strong>${a.name}</strong></td>
                    <td>${a.trigger}</td>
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
                    <td>${l.phone}</td>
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
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-plus-circle" style="color:#DAA520;"></i> Staff Order Entry (Deterministic Pricing, Tax & Points Rules)</h3></div>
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
            <h3>All Orders (Separate Order · Payment · Delivery Statuses)</h3>
            <span style="font-size:12px;color:#94a3b8;">Notice: An order can be Paid while still awaiting Kitchen acceptance.</span>
          </div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Order</th><th>Customer & Branch</th><th>Channel / Method</th><th>Items</th><th>Total</th><th>Order Status</th><th>Payment Status</th><th>Delivery Status</th></tr></thead>
              <tbody>
                ${orders.map(o => `
                  <tr>
                    <td><strong>${o.id}</strong><div style="font-size:11px;color:#94a3b8;">${o.orderType}</div></td>
                    <td>${o.customer}<div style="font-size:11px;color:#94a3b8;">${outletName(o.outletId)}</div></td>
                    <td><span class="crm-pill blue">${o.channel}</span> <span class="crm-pill gray">${o.paymentMethod}</span></td>
                    <td style="font-size:12px;">${o.products}</td>
                    <td><strong>${money(o.totalAmount)}</strong></td>
                    <td><span class="crm-pill ${o.orderStatus === 'completed' ? 'green' : o.orderStatus === 'new' ? 'amber' : 'blue'}">${o.orderStatus}</span></td>
                    <td><span class="crm-pill ${o.paymentStatus === 'paid' ? 'green' : 'amber'}">${o.paymentStatus}</span></td>
                    <td><span class="crm-pill ${o.deliveryStatus === 'delivered' ? 'green' : o.deliveryStatus === 'not_applicable' ? 'gray' : 'blue'}">${o.deliveryStatus.replace('_', ' ')}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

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
          ${kdsOrders.map(o => `
            <div class="crm-card" style="border-top:3px solid ${o.orderStatus === 'new' ? '#fbbf24' : o.orderStatus === 'preparing' ? '#60a5fa' : '#10B981'};">
              <div class="crm-card-header">
                <h3>${o.id} · ${o.orderType.toUpperCase()}</h3>
                <span class="crm-pill ${o.paymentStatus === 'paid' ? 'green' : 'amber'}">${o.paymentStatus}</span>
              </div>
              <div style="font-size:12px;color:#94a3b8;margin-bottom:8px;">${outletName(o.outletId)} · ${o.customer}</div>
              <div style="font-size:13.5px;color:#fff;font-weight:600;margin-bottom:8px;">${o.products}</div>
              ${o.kitchenNotes ? `<div style="font-size:12px;background:rgba(245,158,11,0.1);color:#fbbf24;padding:6px 8px;border-radius:6px;margin-bottom:10px;"><i class="fa-solid fa-note-sticky"></i> ${o.kitchenNotes}</div>` : ''}
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="crm-pill blue">Kitchen: ${o.orderStatus}</span>
                ${nextMap[o.orderStatus] ? `<button class="crm-btn-sm primary" data-kds="${encodeURIComponent(o.id)}" data-next="${nextMap[o.orderStatus]}">Mark ${nextMap[o.orderStatus]}</button>` : ''}
              </div>
            </div>
          `).join('') || '<div class="crm-card">No active kitchen tickets right now.</div>'}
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
