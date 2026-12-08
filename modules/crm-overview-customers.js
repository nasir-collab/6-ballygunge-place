(function () {
  const { api, money, outletName, activeOutlet, toast } = window.CRM;

  // ==========================================
  // MODULE 1: OVERVIEW (Alerts, Approvals, Funnel, Outlet Performance)
  // ==========================================
  window.CRM.register('overview', async function (root, subtab) {
    const data = await api('/overview?outletId=' + encodeURIComponent(activeOutlet()));
    const tab = subtab || 'alerts';

    root.innerHTML = `
      <div class="crm-subtabs">
        <button class="crm-subtab-btn ${tab === 'alerts' ? 'active' : ''}" onclick="window.CRM.openRoute('overview:alerts')">Alerts & Funnel (${data.alerts.length})</button>
        <button class="crm-subtab-btn ${tab === 'approvals' ? 'active' : ''}" onclick="window.CRM.openRoute('overview:approvals')">Approval Centre (${data.approvals.filter(a => a.status === 'pending').length})</button>
        <button class="crm-subtab-btn" onclick="window.CRM.openRoute('native:dashboard')">← Executive Dashboard</button>
      </div>
      <div class="crm-grid-4" style="margin-bottom:16px;">
        <div class="crm-kpi-card"><div class="crm-kpi-label">Today's Sales vs Target</div><div class="crm-kpi-value">${money(data.kpis.todaySales)}</div><div class="crm-kpi-sub">${data.kpis.achievementPct}% of ${money(data.kpis.targetSales)}</div></div>
        <div class="crm-kpi-card"><div class="crm-kpi-label">Orders / Avg Bill Value</div><div class="crm-kpi-value">${data.kpis.ordersCount} · ${money(data.kpis.avgBillValue)}</div><div class="crm-kpi-sub">Cancellation rate: ${data.kpis.cancellationRate}%</div></div>
        <div class="crm-kpi-card"><div class="crm-kpi-label">Reservations & Catering</div><div class="crm-kpi-value">${data.kpis.reservationsCount} Res · ${data.kpis.cateringCount} Cat</div><div class="crm-kpi-sub">${data.kpis.repeatCustomers} repeat Fan Club members</div></div>
        <div class="crm-kpi-card"><div class="crm-kpi-label">Pending Payments / Refunds</div><div class="crm-kpi-value">${data.kpis.pendingPayments} Pay · ${data.kpis.pendingRefunds} Ref</div><div class="crm-kpi-sub">${data.reconciliation.isBalanced ? 'Channels & Payments Balanced' : 'Variance Detected'}</div></div>
      </div>
      <div id="overview-body"></div>
    `;

    const body = root.querySelector('#overview-body');
    if (tab === 'alerts') {
      body.innerHTML = `
        <div class="crm-grid-2">
          <div class="crm-card">
            <div class="crm-card-header"><h3><i class="fa-solid fa-bell" style="color:#fbbf24;"></i> Live Operational Alerts</h3></div>
            ${data.alerts.length ? data.alerts.map(a => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                <div>
                  <span class="crm-pill ${a.severity === 'high' ? 'red' : 'amber'}">${a.category}</span>
                  <div style="margin-top:5px;font-size:13px;color:#fff;">${a.title}</div>
                  <div style="font-size:11.5px;color:#94a3b8;">${outletName(a.outletId)}</div>
                </div>
                <button class="crm-btn-sm" onclick="window.CRM.openRoute('${a.targetSection}')">Review →</button>
              </div>
            `).join('') : '<p style="color:#94a3b8;">All clear — no pending operational alerts.</p>'}
          </div>
          <div class="crm-card">
            <div class="crm-card-header"><h3><i class="fa-solid fa-filter" style="color:#10B981;"></i> Customer Journey Funnel</h3></div>
            ${data.funnel.map(f => `
              <div class="funnel-bar-row">
                <div class="funnel-label">${f.stage}</div>
                <div class="funnel-track"><div class="funnel-fill" style="width:${f.pct}%;">${f.count} (${f.pct}%)</div></div>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-store" style="color:#DAA520;"></i> Outlet Performance (Actual vs. Target — 5 Physical Branches)</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Branch</th><th>Actual Sales</th><th>Daily Target</th><th>Achievement</th><th>Cash Variance</th><th>Status</th></tr></thead>
              <tbody>
                ${data.outletPerformance.map(o => `
                  <tr>
                    <td><strong>${o.outletName}</strong></td>
                    <td>${money(o.actual)}</td>
                    <td>${money(o.target)}</td>
                    <td><span class="crm-pill ${o.pct >= 100 ? 'green' : 'amber'}">${o.pct}%</span></td>
                    <td style="color:${o.variance === 0 ? '#34d399' : '#f87171'};">${o.variance === 0 ? '₹0 (Clean)' : money(o.variance)}</td>
                    <td><span class="crm-pill ${o.status === 'settled' ? 'green' : 'amber'}">${o.status.replace('_', ' ')}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-gavel" style="color:#DAA520;"></i> Pending & Decided Approvals</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>ID</th><th>Category</th><th>Request</th><th>Outlet</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${data.approvals.map(a => `
                  <tr>
                    <td><code>${a.id}</code></td>
                    <td><span class="crm-pill blue">${a.type.replace('_', ' ')}</span></td>
                    <td><strong>${a.title}</strong><div style="font-size:11px;color:#94a3b8;">By ${a.requestedBy} · ${a.createdAt}</div></td>
                    <td>${outletName(a.outletId)}</td>
                    <td><strong>${money(a.amount)}</strong></td>
                    <td><span class="crm-pill ${a.status === 'approved' ? 'green' : a.status === 'rejected' ? 'red' : 'amber'}">${a.status}</span></td>
                    <td>
                      ${a.status === 'pending' ? `
                        <button class="crm-btn-sm primary" data-apr="${a.id}" data-act="approved">Approve</button>
                        <button class="crm-btn-sm danger" data-apr="${a.id}" data-act="rejected">Reject</button>
                      ` : `<span style="font-size:11.5px;color:#94a3b8;">Decided</span>`}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-apr]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/approvals/${btn.dataset.apr}`, { method: 'PATCH', body: { status: btn.dataset.act } });
          toast(`Approval ${btn.dataset.apr} marked as ${btn.dataset.act}.`);
          window.CRM.openRoute('overview:approvals');
        });
      });
    }
  });

  // ==========================================
  // MODULE 2: CUSTOMER CRM & FAN CLUB (With 12-Tab Customer 360)
  // ==========================================
  let selectedCustomerId = null;
  let activeProfileTab = 'Overview';

  window.CRM.register('customers', async function (root, subtab) {
    const data = await api('/customers');
    const customers = data.customers || [];
    const tab = subtab || 'directory';

    root.innerHTML = `
      <div class="crm-subtabs">
        <button class="crm-subtab-btn ${tab === 'directory' ? 'active' : ''}" onclick="window.CRM.openRoute('customers:directory')">Directory & 360 (${customers.length})</button>
        <button class="crm-subtab-btn ${tab === 'fanclub' ? 'active' : ''}" onclick="window.CRM.openRoute('customers:fanclub')">Fan Club</button>
        <button class="crm-subtab-btn ${tab === 'segments' ? 'active' : ''}" onclick="window.CRM.openRoute('customers:segments')">Segments</button>
        <button class="crm-subtab-btn ${tab === 'corporate' ? 'active' : ''}" onclick="window.CRM.openRoute('customers:corporate')">Corporate Accounts (${data.corporateAccounts.length})</button>
      </div>
      <div id="customers-body"></div>
    `;

    const body = root.querySelector('#customers-body');

    if (tab === 'directory') {
      if (!selectedCustomerId && customers.length) selectedCustomerId = customers[0].id;
      const selected = customers.find(c => c.id === selectedCustomerId) || customers[0];
      const profileTabs = ['Overview', 'Conversations', 'Orders', 'Visits', 'Reservations', 'Catering', 'Loyalty', 'Offers', 'Payments', 'Feedback', 'Consent', 'Activity'];

      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header">
            <h3><i class="fa-solid fa-user-plus" style="color:#DAA520;"></i> Register Customer / Fan Club Member</h3>
          </div>
          <form id="add-customer-form" class="crm-form-inline">
            <div class="crm-field"><label>Full Name</label><input name="name" required placeholder="e.g. Ritwik Ghosh"></div>
            <div class="crm-field"><label>WhatsApp Number</label><input name="phone" required placeholder="+91 98300 XXXXX"></div>
            <div class="crm-field"><label>Preferred Branch</label>
              <select name="preferredOutlet">
                <option value="outlet_ballygunge">Ballygunge Flagship</option>
                <option value="outlet_saltlake">Salt Lake Sector V</option>
                <option value="outlet_parkstreet">Park Street</option>
                <option value="outlet_southcity">South City Mall</option>
                <option value="outlet_newtown">New Town</option>
              </select>
            </div>
            <div class="crm-field"><label>Birthday</label><input name="birthday" type="date"></div>
            <div class="crm-field"><label>Tags</label><input name="tags" placeholder="VIP, Seafood"></div>
            <button type="submit" class="crm-btn-sm primary" style="height:35px;">+ Add Member</button>
          </form>
        </div>

        <div class="crm-grid-2" style="grid-template-columns: 1fr 1.5fr;">
          <div class="crm-card">
            <div class="crm-card-header">
              <h3>Customer Directory</h3>
              <input id="cust-search-input" placeholder="Search name, phone, ID..." style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:6px;padding:6px 10px;color:#fff;font-size:12px;">
            </div>
            <div id="cust-dir-list">
              ${customers.map(c => `
                <div class="cust-row-item" data-cid="${c.id}" style="padding:10px;border-radius:8px;cursor:pointer;margin-bottom:6px;border:1px solid ${selected && c.id === selected.id ? '#DAA520' : 'rgba(255,255,255,0.06)'};background:${selected && c.id === selected.id ? 'rgba(218,165,32,0.1)' : 'rgba(255,255,255,0.02)'};">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong style="color:#fff;">${c.name}</strong>
                    <span class="crm-pill gold">${c.fanClubTier || 'Member'}</span>
                  </div>
                  <div style="font-size:12px;color:#94a3b8;margin-top:3px;">${c.phone} · ${c.memberId || 'N/A'} · ${c.loyaltyPoints || 0} pts</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="crm-card">
            ${selected ? `
              <div class="crm-card-header">
                <div>
                  <h3 style="margin-bottom:4px;">${selected.name} <span class="crm-pill gold">${selected.fanClubTier}</span></h3>
                  <div style="font-size:12px;color:#94a3b8;">${selected.memberId} · ${selected.phone} · Preferred: ${outletName(selected.preferredOutlet)}</div>
                </div>
                <span class="crm-pill ${selected.consent?.marketingOptIn ? 'green' : 'red'}">${selected.consent?.marketingOptIn ? 'Opted-in' : 'Opted-out'}</span>
              </div>
              <div class="crm-subtabs" style="gap:5px;padding-bottom:8px;margin-bottom:12px;">
                ${profileTabs.map(t => `<button class="crm-subtab-btn ${activeProfileTab === t ? 'active' : ''}" data-ptab="${t}" style="padding:4px 9px;font-size:11.5px;">${t}</button>`).join('')}
              </div>
              <div id="cust-360-tab-content">${renderCustomer360Tab(selected, activeProfileTab)}</div>
            ` : '<p>Select a customer to view 360 profile.</p>'}
          </div>
        </div>
      `;

      body.querySelector('#add-customer-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        const res = await api('/customers', { method: 'POST', body: fd });
        selectedCustomerId = res.id;
        toast('Customer registered in Fan Club!');
        window.CRM.openRoute('customers:directory');
      });

      body.querySelectorAll('.cust-row-item').forEach(el => {
        el.addEventListener('click', () => {
          selectedCustomerId = el.dataset.cid;
          window.CRM.openRoute('customers:directory');
        });
      });

      body.querySelectorAll('[data-ptab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeProfileTab = btn.dataset.ptab;
          window.CRM.openRoute('customers:directory');
        });
      });

      const noteForm = body.querySelector('#cust-add-note-form');
      if (noteForm && selected) {
        noteForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const text = noteForm.querySelector('input').value.trim();
          if (!text) return;
          await api(`/customers/${selected.id}/notes`, { method: 'POST', body: { text } });
          toast('Private note added.');
          window.CRM.openRoute('customers:directory');
        });
      }

      const consentBtn = body.querySelector('#btn-toggle-consent');
      if (consentBtn && selected) {
        consentBtn.addEventListener('click', async () => {
          const nextOpt = !selected.consent?.marketingOptIn;
          await api(`/customers/${selected.id}/consent`, { method: 'PUT', body: { marketingOptIn: nextOpt, reason: nextOpt ? 'Customer re-subscribed' : 'Opted out from CRM 360' } });
          toast(`Marketing consent updated to ${nextOpt ? 'Opted-in' : 'Opted-out'}.`);
          window.CRM.openRoute('customers:directory');
        });
      }
    } else if (tab === 'fanclub') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-crown" style="color:#DAA520;"></i> Fan Club Memberships & Tiers</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Member ID</th><th>Customer</th><th>Tier</th><th>Join Source</th><th>Points Balance</th><th>Lifetime Spend</th><th>Status</th></tr></thead>
              <tbody>
                ${customers.map(c => `
                  <tr>
                    <td><code>${c.memberId}</code></td>
                    <td><strong>${c.name}</strong><div style="font-size:11px;color:#94a3b8;">${c.phone}</div></td>
                    <td><span class="crm-pill gold">${c.fanClubTier}</span></td>
                    <td>${c.joinSource}</td>
                    <td><strong>${c.loyaltyPoints || 0} pts</strong></td>
                    <td>${money(c.lifetimeSpend)}</td>
                    <td><span class="crm-pill green">${c.fanClubStatus || 'active'}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === 'segments') {
      const segNames = ['Dining Customers', 'Delivery Customers', 'Corporate Clients', 'Frequent Visitors', 'High Spenders', 'New Members'];
      body.innerHTML = `
        <div class="crm-grid-3">
          ${segNames.map(seg => {
            const members = customers.filter(c => (c.segments || []).includes(seg));
            return `
              <div class="crm-card">
                <div class="crm-card-header"><h3>${seg}</h3><span class="crm-pill gold">${members.length}</span></div>
                <p style="font-size:12.5px;color:#94a3b8;margin-bottom:10px;">Targetable via approved WhatsApp templates (opt-in verified).</p>
                <div style="font-size:12px;color:#e2e8f0;">${members.map(m => m.name).join(', ') || 'No members yet'}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (tab === 'corporate') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Add Corporate Account</h3></div>
          <form id="add-corp-form" class="crm-form-inline">
            <div class="crm-field"><label>Company Name</label><input name="companyName" required placeholder="e.g. ITC Infotech"></div>
            <div class="crm-field"><label>GSTIN</label><input name="gstin" placeholder="19AAA..."></div>
            <div class="crm-field"><label>Credit Limit (₹)</label><input name="creditLimit" type="number" value="200000"></div>
            <div class="crm-field"><label>Credit Terms</label><select name="creditTerms"><option>Net 15 Days</option><option>Net 30 Days</option><option>Advance Only</option></select></div>
            <div class="crm-field"><label>Authorised Buyer</label><input name="buyerName" placeholder="Name"></div>
            <button type="submit" class="crm-btn-sm primary" style="height:35px;">+ Add Account</button>
          </form>
        </div>
        <div class="crm-card">
          <div class="crm-card-header"><h3>Approved Corporate Accounts</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>ID</th><th>Company</th><th>GSTIN</th><th>Authorised Buyers</th><th>Credit Limit / Terms</th><th>Outstanding</th></tr></thead>
              <tbody>
                ${data.corporateAccounts.map(ca => `
                  <tr>
                    <td><code>${ca.id}</code></td>
                    <td><strong>${ca.companyName}</strong><div style="font-size:11px;color:#94a3b8;">${ca.billingAddress}</div></td>
                    <td><code>${ca.gstin}</code></td>
                    <td>${(ca.authorisedBuyers || []).map(b => `${b.name} (${b.role})`).join('<br>')}</td>
                    <td>${money(ca.creditLimit)} · <span class="crm-pill blue">${ca.creditTerms}</span></td>
                    <td><strong>${money(ca.outstandingBalance)}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelector('#add-corp-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        await api('/corporate', { method: 'POST', body: fd });
        toast('Corporate account created.');
        window.CRM.openRoute('customers:corporate');
      });
    }
  });

  function renderCustomer360Tab(c, tab) {
    if (tab === 'Overview') {
      return `
        <div class="crm-grid-3" style="margin-bottom:14px;">
          <div class="crm-kpi-card"><div class="crm-kpi-label">Lifetime Spend</div><div class="crm-kpi-value" style="font-size:18px;">${money(c.lifetimeSpend)}</div></div>
          <div class="crm-kpi-card"><div class="crm-kpi-label">Loyalty Points</div><div class="crm-kpi-value" style="font-size:18px;color:#DAA520;">${c.loyaltyPoints || 0}</div></div>
          <div class="crm-kpi-card"><div class="crm-kpi-label">Total Visits / Orders</div><div class="crm-kpi-value" style="font-size:18px;">${c.visitCount || 0}</div></div>
        </div>
        <p style="font-size:13px;color:#cbd5e1;"><strong>Birthday:</strong> ${c.birthday || '—'} · <strong>Language:</strong> ${c.language || 'English'} · <strong>Address:</strong> ${(c.addresses || []).join('; ') || '—'}</p>
        <p style="font-size:13px;color:#cbd5e1;margin-top:6px;"><strong>Tags:</strong> ${(c.tags || []).map(t => `<span class="crm-pill blue">${t}</span>`).join(' ')}</p>
        <div style="margin-top:14px;border-top:1px solid rgba(255,255,255,0.08);padding-top:12px;">
          <strong style="font-size:12.5px;color:#fff;">Private Staff Notes</strong>
          <form id="cust-add-note-form" style="display:flex;gap:8px;margin:8px 0;">
            <input placeholder="Add private note (allergies, preferences)..." style="flex:1;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:6px;padding:7px 10px;color:#fff;font-size:12.5px;">
            <button type="submit" class="crm-btn-sm primary">Save</button>
          </form>
          ${(c.privateNotes || []).map(n => `<div style="font-size:12px;color:#cbd5e1;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05);"><strong>${n.author}</strong> (${n.time}): ${n.text}</div>`).join('') || '<div style="font-size:12px;color:#94a3b8;">No notes yet.</div>'}
        </div>
      `;
    }
    if (tab === 'Consent') {
      return `
        <div style="padding:10px 0;">
          <p style="font-size:13px;"><strong>Marketing Opt-in:</strong> <span class="crm-pill ${c.consent?.marketingOptIn ? 'green' : 'red'}">${c.consent?.marketingOptIn ? 'Opted In' : 'Opted Out / Suppressed'}</span></p>
          <p style="font-size:12.5px;color:#94a3b8;margin-top:6px;">Source: ${c.consent?.source || '—'} · Date: ${c.consent?.date || '—'} · Channels: ${(c.consent?.channels || []).join(', ') || 'None'}</p>
          <button id="btn-toggle-consent" class="crm-btn-sm" style="margin-top:10px;">Toggle Opt-in / Opt-out</button>
          <div style="margin-top:12px;font-size:12px;color:#94a3b8;"><strong>Suppression History:</strong> ${(c.consent?.suppressionHistory || []).map(s => `${s.date}: ${s.reason}`).join(' | ') || 'None'}</div>
        </div>
      `;
    }
    if (tab === 'Conversations') {
      const msgs = (c.messages || []).slice(-5);
      return msgs.length ? msgs.map(m => `<div style="font-size:12.5px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05);"><strong>${m.sender}:</strong> ${m.text} <span style="color:#64748b;font-size:11px;">(${m.time})</span></div>`).join('') : '<p style="color:#94a3b8;font-size:13px;">No recent WhatsApp messages.</p>';
    }
    return `<div style="font-size:13px;color:#cbd5e1;padding:8px 0;">Showing <strong>${tab}</strong> history for <strong>${c.name}</strong> (${c.memberId}). Assigned agent: <strong>${c.assignedAgent || 'Unassigned'}</strong>. Use the dedicated module tabs in the left sidebar to manage full ${tab.toLowerCase()} workflows.</div>`;
  }
})();
