(function () {
  const { api, money, outletName, activeOutlet, toast } = window.CRM;

  // ==========================================
  // MODULE 9: PAYMENTS, COLLECTIONS & FINANCE
  // ==========================================
  window.CRM.register('finance', async function (root, subtab) {
    const data = await api('/finance?outletId=' + encodeURIComponent(activeOutlet()));
    const tab = subtab || 'transactions';

    root.innerHTML = `
      <div class="crm-subtabs">
        <button class="crm-subtab-btn ${tab === 'transactions' ? 'active' : ''}" onclick="window.CRM.openRoute('finance:transactions')">Transactions (${data.transactions.length})</button>
        <button class="crm-subtab-btn ${tab === 'refunds' ? 'active' : ''}" onclick="window.CRM.openRoute('finance:refunds')">Refund Approvals (${data.refunds.length})</button>
        <button class="crm-subtab-btn" onclick="window.CRM.openRoute('native:outlets')">Collections Register</button>
        <button class="crm-subtab-btn ${tab === 'eod' ? 'active' : ''}" onclick="window.CRM.openRoute('finance:eod')">EOD & Shift Register</button>
        <button class="crm-subtab-btn ${tab === 'reconciliation' ? 'active' : ''}" onclick="window.CRM.openRoute('finance:reconciliation')">Channel vs. Payment Reconciliation</button>
      </div>
      <div id="finance-body"></div>
    `;

    const body = root.querySelector('#finance-body');

    if (tab === 'transactions') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Payment Transactions Ledger (Sales Channel ≠ Payment Method)</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Txn ID</th><th>Ref / Type</th><th>Customer & Outlet</th><th>Sales Channel</th><th>Payment Method</th><th>Amount / Fee</th><th>Status</th><th>Reconciled</th></tr></thead>
              <tbody>
                ${data.transactions.map(t => `
                  <tr>
                    <td><code>${t.id}</code></td>
                    <td><strong>${t.refId}</strong> <span class="crm-pill gray">${t.type}</span></td>
                    <td>${t.customerName}<div style="font-size:11px;color:#94a3b8;">${outletName(t.outletId)}</div></td>
                    <td><span class="crm-pill blue">${t.channel}</span></td>
                    <td><span class="crm-pill gold">${t.paymentMethod}</span></td>
                    <td><strong>${money(t.amount)}</strong> <span style="font-size:11px;color:#94a3b8;">(Fee ₹${t.gatewayFee})</span></td>
                    <td><span class="crm-pill ${t.status === 'verified' ? 'green' : 'amber'}">${t.status}</span></td>
                    <td>${t.reconciled ? '<span class="crm-pill green">Matched</span>' : '<span class="crm-pill amber">Pending Callback</span>'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === 'refunds') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Refund Approvals</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Refund ID</th><th>Order / Txn</th><th>Customer & Outlet</th><th>Amount</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${data.refunds.map(r => `
                  <tr>
                    <td><code>${r.id}</code></td>
                    <td>${r.orderId} · <code>${r.txnId}</code></td>
                    <td><strong>${r.customerName}</strong><div style="font-size:11px;color:#94a3b8;">${outletName(r.outletId)}</div></td>
                    <td><strong>${money(r.amount)}</strong></td>
                    <td style="font-size:12.5px;">${r.reason}</td>
                    <td><span class="crm-pill ${r.status === 'approved' ? 'green' : r.status === 'rejected' ? 'red' : 'amber'}">${r.status.replace('_', ' ')}</span></td>
                    <td>
                      ${r.status === 'pending_approval' ? `
                        <button class="crm-btn-sm primary" data-ref="${r.id}" data-st="approved">Approve</button>
                        <button class="crm-btn-sm danger" data-ref="${r.id}" data-st="rejected">Reject</button>
                      ` : `By ${r.approvedBy || 'Manager'}`}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-ref]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/refunds/${btn.dataset.ref}`, { method: 'PATCH', body: { status: btn.dataset.st } });
          toast(`Refund ${btn.dataset.ref} ${btn.dataset.st}.`);
          window.CRM.openRoute('finance:refunds');
        });
      });
    } else if (tab === 'eod') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Outlet Shift Register & EOD Closing (Lock / Audited Reopen)</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Branch</th><th>Opening Cash</th><th>Gross Sales</th><th>Expenses</th><th>Counted Cash</th><th>Variance</th><th>Lock Status</th><th>Action</th></tr></thead>
              <tbody>
                ${data.collections.map(c => `
                  <tr>
                    <td><strong>${c.outletName}</strong><div style="font-size:11px;color:#94a3b8;">${c.settledBy} · ${c.settledAt}</div></td>
                    <td>${money(c.openingCash)}</td>
                    <td><strong>${money(c.grossTotal)}</strong></td>
                    <td>${money(c.expenses)}</td>
                    <td>${money(c.countedCash)}</td>
                    <td style="font-weight:700;color:${c.variance === 0 ? '#34d399' : '#f87171'};">${c.variance === 0 ? '₹0' : money(c.variance)}</td>
                    <td><span class="crm-pill ${c.locked ? 'green' : 'amber'}">${c.locked ? 'Locked EOD' : 'Open / Audit'}</span></td>
                    <td>
                      ${c.locked
                        ? `<button class="crm-btn-sm danger" data-eod="${c.id}" data-act="reopen">Audited Reopen</button>`
                        : `<button class="crm-btn-sm primary" data-eod="${c.id}" data-act="lock">Approve & Lock EOD</button>`}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-eod]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const act = btn.dataset.act;
          await api(`/collections/${btn.dataset.eod}/${act}`, { method: 'POST', body: { reason: act === 'reopen' ? 'Manager audited adjustment' : 'Approved' } });
          toast(`EOD record ${act === 'lock' ? 'locked' : 'reopened with audit trail'}.`);
          window.CRM.openRoute('finance:eod');
        });
      });
    } else {
      const chTotals = { dineIn: 0, whatsapp: 0, website: 0, swiggy: 0, takeaway: 0, catering: 0 };
      const pmTotals = { cash: 0, upi: 0, card: 0, bankTransfer: 0, aggregatorPrepaid: 0 };
      data.collections.forEach(c => {
        Object.keys(chTotals).forEach(k => chTotals[k] += Number(c.channelBreakdown?.[k] || 0));
        Object.keys(pmTotals).forEach(k => pmTotals[k] += Number(c.paymentMethodBreakdown?.[k] || 0));
      });
      const sumCh = Object.values(chTotals).reduce((a, b) => a + b, 0);
      const sumPm = Object.values(pmTotals).reduce((a, b) => a + b, 0);

      body.innerHTML = `
        <div class="crm-card" style="border-left:4px solid #10B981;">
          <h3 style="margin:0 0 6px 0;color:#34d399;"><i class="fa-solid fa-check-double"></i> Zero Double-Counting Guarantee</h3>
          <p style="margin:0;font-size:13px;color:#cbd5e1;">Sales Channels (Dine-in, WhatsApp, Website, Swiggy, Takeaway, Catering) and Payment Methods (Cash, UPI, Card, Bank Transfer, Aggregator Prepaid) are stored as independent dimensions. Both reconcile to <strong>${money(sumCh)}</strong> (Variance: <strong>${money(sumPm - sumCh)}</strong>).</p>
        </div>
        <div class="crm-grid-2">
          <div class="crm-card">
            <div class="crm-card-header"><h3>By Sales Channel</h3><strong>${money(sumCh)}</strong></div>
            <table class="crm-table">
              <tbody>
                <tr><td>Dine-in</td><td><strong>${money(chTotals.dineIn)}</strong></td></tr>
                <tr><td>WhatsApp Direct (Routed to Branches)</td><td><strong>${money(chTotals.whatsapp)}</strong></td></tr>
                <tr><td>Website</td><td><strong>${money(chTotals.website)}</strong></td></tr>
                <tr><td>Swiggy</td><td><strong>${money(chTotals.swiggy)}</strong></td></tr>
                <tr><td>Takeaway Counter</td><td><strong>${money(chTotals.takeaway)}</strong></td></tr>
                <tr><td>Catering & Bulk</td><td><strong>${money(chTotals.catering)}</strong></td></tr>
              </tbody>
            </table>
          </div>
          <div class="crm-card">
            <div class="crm-card-header"><h3>By Payment Method</h3><strong>${money(sumPm)}</strong></div>
            <table class="crm-table">
              <tbody>
                <tr><td>Cash</td><td><strong>${money(pmTotals.cash)}</strong></td></tr>
                <tr><td>UPI & QR</td><td><strong>${money(pmTotals.upi)}</strong></td></tr>
                <tr><td>Card (EDC / Online)</td><td><strong>${money(pmTotals.card)}</strong></td></tr>
                <tr><td>Bank Transfer (Corporate / Catering)</td><td><strong>${money(pmTotals.bankTransfer)}</strong></td></tr>
                <tr><td>Aggregator Prepaid (Swiggy)</td><td><strong>${money(pmTotals.aggregatorPrepaid)}</strong></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
  });

  // ==========================================
  // MODULE 11: MANAGEMENT REPORTS SUITE
  // ==========================================
  window.CRM.register('reports', async function (root) {
    const ov = await api('/overview?outletId=' + encodeURIComponent(activeOutlet()));
    root.innerHTML = `
      <div class="crm-card">
        <div class="crm-card-header">
          <h3><i class="fa-solid fa-file-export" style="color:#DAA520;"></i> Management Reports & CSV Exports</h3>
          <button class="crm-btn-sm primary" id="btn-export-report-csv"><i class="fa-solid fa-download"></i> Export Outlet Sales CSV</button>
        </div>
        <div class="crm-grid-3">
          <div class="crm-kpi-card"><div class="crm-kpi-label">Sales Report</div><div class="crm-kpi-value">${money(ov.kpis.todaySales)}</div><div class="crm-kpi-sub">${ov.kpis.achievementPct}% of daily target</div></div>
          <div class="crm-kpi-card"><div class="crm-kpi-label">Customer Retention</div><div class="crm-kpi-value">${ov.kpis.repeatCustomers} Repeat</div><div class="crm-kpi-sub">Out of ${ov.kpis.newMembers} Fan Club members</div></div>
          <div class="crm-kpi-card"><div class="crm-kpi-label">Reconciliation Health</div><div class="crm-kpi-value">${ov.reconciliation.isBalanced ? '100% Matched' : 'Check Variance'}</div><div class="crm-kpi-sub">Channels = Payment Methods</div></div>
        </div>
      </div>
      <div class="crm-card">
        <div class="crm-card-header"><h3>Branch-Wise Performance Summary</h3></div>
        <div class="crm-table-wrap">
          <table class="crm-table">
            <thead><tr><th>Branch</th><th>Actual</th><th>Target</th><th>Achievement</th><th>Variance</th><th>Status</th></tr></thead>
            <tbody>
              ${ov.outletPerformance.map(o => `
                <tr><td><strong>${o.outletName}</strong></td><td>${money(o.actual)}</td><td>${money(o.target)}</td><td>${o.pct}%</td><td>${money(o.variance)}</td><td>${o.status}</td></tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    root.querySelector('#btn-export-report-csv').addEventListener('click', () => {
      const rows = [['Branch', 'Actual', 'Target', 'AchievementPct', 'Variance', 'Status'], ...ov.outletPerformance.map(o => [o.outletName, o.actual, o.target, o.pct, o.variance, o.status])];
      const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '6bp-crm-outlet-report.csv';
      a.click();
      toast('CSV report downloaded.');
    });
  });

  // ==========================================
  // MODULE 10: ADMINISTRATION & INTEGRATIONS
  // ==========================================
  window.CRM.register('admin', async function (root, subtab) {
    const data = await api('/admin');
    const tab = subtab || 'outlets';

    root.innerHTML = `
      <div class="crm-subtabs">
        <button class="crm-subtab-btn ${tab === 'outlets' ? 'active' : ''}" onclick="window.CRM.openRoute('admin:outlets')">Outlets (${data.outlets.length} Branches)</button>
        <button class="crm-subtab-btn ${tab === 'users' ? 'active' : ''}" onclick="window.CRM.openRoute('admin:users')">Users & 9 Roles</button>
        <button class="crm-subtab-btn ${tab === 'integrations' ? 'active' : ''}" onclick="window.CRM.openRoute('admin:integrations')">Integrations & Sandbox</button>
        <button class="crm-subtab-btn ${tab === 'audit' ? 'active' : ''}" onclick="window.CRM.openRoute('admin:audit')">Audit Trail (${data.auditTrail.length})</button>
        <button class="crm-subtab-btn" onclick="window.CRM.openRoute('native:settings')">System Settings</button>
      </div>
      <div id="admin-body"></div>
    `;

    const body = root.querySelector('#admin-body');

    if (tab === 'outlets') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Physical Outlets Setup (WhatsApp Reclassified as Sales Channel)</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Code & Branch</th><th>Manager</th><th>Hours</th><th>Delivery Coverage</th><th>GSTIN</th><th>Daily Target</th></tr></thead>
              <tbody>
                ${data.outlets.map(o => `
                  <tr>
                    <td><code>${o.code}</code> <strong>${o.name}</strong><div style="font-size:11px;color:#94a3b8;">${o.location}</div></td>
                    <td>${o.manager}<div style="font-size:11px;color:#94a3b8;">${o.phone}</div></td>
                    <td>${o.hours}</td>
                    <td style="font-size:12px;">${(o.deliveryZones || []).join(', ')}</td>
                    <td><code>${o.gstin}</code></td>
                    <td><strong>${money(o.targetDaily)}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === 'users') {
      body.innerHTML = `
        <div class="crm-grid-2">
          <div class="crm-card">
            <div class="crm-card-header"><h3>Staff Users (${data.users.length})</h3></div>
            <table class="crm-table">
              <thead><tr><th>Name</th><th>Role</th><th>Outlets</th><th>Approval Limit</th></tr></thead>
              <tbody>
                ${data.users.map(u => `
                  <tr>
                    <td><strong>${u.name}</strong><div style="font-size:11px;color:#94a3b8;">${u.email}</div></td>
                    <td><span class="crm-pill gold">${u.role}</span></td>
                    <td>${(u.outlets || []).map(outletName).join(', ')}</td>
                    <td>${money(u.approvalLimit)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="crm-card">
            <div class="crm-card-header"><h3>9-Role Permission Matrix</h3></div>
            <table class="crm-table">
              <thead><tr><th>Role</th><th>Modules</th><th>Max Disc</th><th>Export</th><th>Approval Cap</th></tr></thead>
              <tbody>
                ${data.roles.map(r => `
                  <tr>
                    <td><strong>${r.name}</strong></td>
                    <td style="font-size:11.5px;color:#cbd5e1;">${r.modules.join(', ')}</td>
                    <td>${r.maxDiscountPct}%</td>
                    <td>${r.canExport ? 'Yes' : 'No'}</td>
                    <td>${money(r.approvalLimit)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === 'integrations') {
      body.innerHTML = `
        <div class="crm-card" style="border-left:4px solid #fbbf24;">
          <h3 style="margin:0 0 6px 0;color:#fbbf24;"><i class="fa-solid fa-flask"></i> Sandbox & Production Separation</h3>
          <p style="margin:0;font-size:13px;color:#cbd5e1;">Source of Truth: <strong>${data.systemSettings.sourceOfTruth || 'CRM-owned (All-in-one)'}</strong>. Integrations below explicitly display whether they are running in <strong>Sandbox / Simulated</strong> mode vs. verified Live APIs.</p>
        </div>
        <div class="crm-card">
          <div class="crm-card-header"><h3>Integration Sync & Retry Monitoring</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Integration</th><th>Mode</th><th>Status</th><th>Last Sync</th><th>Failures / Retry</th><th>Notes</th><th>Action</th></tr></thead>
              <tbody>
                ${data.integrations.map(i => `
                  <tr>
                    <td><strong>${i.name}</strong></td>
                    <td><span class="crm-pill ${i.mode === 'live' ? 'green' : 'amber'}">${i.mode}</span></td>
                    <td><span class="crm-pill ${i.status === 'connected' ? 'green' : 'blue'}">${i.status}</span></td>
                    <td>${i.lastSync}</td>
                    <td>${i.failures} fail · ${i.retryQueue} queued</td>
                    <td style="font-size:12px;color:#94a3b8;">${i.note}</td>
                    <td><button class="crm-btn-sm" data-int="${i.id}">Retry Sync</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-int]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/admin/integrations/${btn.dataset.int}/retry`, { method: 'POST' });
          toast('Integration retry executed.');
          window.CRM.openRoute('admin:integrations');
        });
      });
    } else {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Immutable Audit Trail (Who Changed What · Before/After · Reason)</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Timestamp</th><th>Actor / Role</th><th>Action</th><th>Entity</th><th>Outlet</th><th>Reason / Change</th></tr></thead>
              <tbody>
                ${data.auditTrail.map(a => `
                  <tr>
                    <td style="font-size:11.5px;color:#94a3b8;">${new Date(a.timestamp).toLocaleString()}</td>
                    <td><strong>${a.actor}</strong> <span class="crm-pill gray">${a.role}</span></td>
                    <td><code>${a.action}</code></td>
                    <td>${a.entity} <code>${a.entityId}</code></td>
                    <td>${outletName(a.outletId)}</td>
                    <td style="font-size:12px;color:#cbd5e1;">${a.reason || JSON.stringify(a.after || {})}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
  });
})();
