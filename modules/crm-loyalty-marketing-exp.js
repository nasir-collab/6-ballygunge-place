(function () {
  const { api, money, outletName, activeOutlet, toast } = window.CRM;

  // ==========================================
  // MODULE 7: LOYALTY, OFFERS & PERSONAL REDEEM CODES
  // ==========================================
  window.CRM.register('loyalty', async function (root, subtab) {
    const [data, custRes] = await Promise.all([api('/loyalty'), api('/customers')]);
    const customers = custRes.customers || [];
    const tab = subtab || 'rules';

    root.innerHTML = `
      <div class="crm-subtabs">
        <button class="crm-subtab-btn ${tab === 'rules' ? 'active' : ''}" onclick="window.CRM.openRoute('loyalty:rules')">Loyalty Rules</button>
        <button class="crm-subtab-btn ${tab === 'ledger' ? 'active' : ''}" onclick="window.CRM.openRoute('loyalty:ledger')">Points Ledger (${data.ledger.length})</button>
        <button class="crm-subtab-btn ${tab === 'offers' ? 'active' : ''}" onclick="window.CRM.openRoute('loyalty:offers')">Offers & Personal Codes (${data.redeemCodes.length})</button>
        <button class="crm-subtab-btn ${tab === 'cashier' ? 'active' : ''}" onclick="window.CRM.openRoute('loyalty:cashier')">Cashier Code Validation</button>
      </div>
      <div id="loyalty-body"></div>
    `;

    const body = root.querySelector('#loyalty-body');

    if (tab === 'rules') {
      const r = data.rules || {};
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-scale-balanced" style="color:#DAA520;"></i> Controlled Loyalty Rules Engine (Deterministic — Never AI-Calculated)</h3></div>
          <form id="loyalty-rules-form" class="crm-form-inline">
            <div class="crm-field"><label>Earn Rate (Pts per ₹100)</label><input name="earnRatePer100" type="number" value="${r.earnRatePer100 || 5}"></div>
            <div class="crm-field"><label>1 Point Value (₹)</label><input name="pointValueInr" type="number" step="0.5" value="${r.pointValueInr || 1}"></div>
            <div class="crm-field"><label>Min Eligible Spend (₹)</label><input name="minEligibleSpend" type="number" value="${r.minEligibleSpend || 300}"></div>
            <div class="crm-field"><label>Max Redemption Cap (%)</label><input name="maxRedemptionPercent" type="number" value="${r.maxRedemptionPercent || 20}"></div>
            <div class="crm-field"><label>Points Expiry (Days)</label><input name="expiryDays" type="number" value="${r.expiryDays || 365}"></div>
            <button type="submit" class="crm-btn-sm primary" style="height:35px;">Save Rules</button>
          </form>
          <div style="margin-top:14px;font-size:12.5px;color:#94a3b8;">Exclusions: <strong style="color:#fff;">${(r.exclusions || []).join(', ')}</strong></div>
        </div>
        <div class="crm-grid-3">
          ${(r.tiers || []).map(t => `
            <div class="crm-card">
              <h3 style="margin:0 0 6px 0;color:#DAA520;">${t.name}</h3>
              <div style="font-size:13px;color:#cbd5e1;">Min Annual Spend: <strong>${money(t.minSpend)}</strong></div>
              <div style="font-size:13px;color:#10B981;margin-top:4px;">Points Multiplier: <strong>${t.multiplier}x</strong></div>
            </div>
          `).join('')}
        </div>
      `;
      body.querySelector('#loyalty-rules-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        await api('/loyalty/rules', {
          method: 'PUT',
          body: {
            earnRatePer100: Number(fd.earnRatePer100),
            pointValueInr: Number(fd.pointValueInr),
            minEligibleSpend: Number(fd.minEligibleSpend),
            maxRedemptionPercent: Number(fd.maxRedemptionPercent),
            expiryDays: Number(fd.expiryDays)
          }
        });
        toast('Loyalty rules saved.');
      });
    } else if (tab === 'ledger') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Points Ledger (Earned · Reserved · Redeemed · Expired · Reversed · Adjusted)</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>ID</th><th>Customer</th><th>Type</th><th>Points</th><th>Reference</th><th>Outlet</th><th>Date</th><th>Note</th></tr></thead>
              <tbody>
                ${data.ledger.map(l => `
                  <tr>
                    <td><code>${l.id}</code></td>
                    <td><strong>${l.customerName}</strong></td>
                    <td><span class="crm-pill ${l.type === 'earned' || l.type === 'adjusted' ? 'green' : l.type === 'reserved' ? 'amber' : 'blue'}">${l.type}</span></td>
                    <td style="font-weight:700;color:${l.points >= 0 ? '#34d399' : '#fbbf24'};">${l.points >= 0 ? '+' : ''}${l.points}</td>
                    <td><code>${l.ref}</code></td>
                    <td>${outletName(l.outletId)}</td>
                    <td>${l.date}</td>
                    <td style="font-size:12px;color:#94a3b8;">${l.note}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === 'offers') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Issue Personal Customer-Bound Redeem Code</h3></div>
          <form id="issue-code-form" class="crm-form-inline">
            <div class="crm-field"><label>Offer</label><select name="offerId">${data.offers.map(o => `<option value="${o.id}">${o.title}</option>`).join('')}</select></div>
            <div class="crm-field"><label>Fan Club Customer</label><select name="customerId">${customers.map(c => `<option value="${c.id}">${c.name} (${c.memberId})</option>`).join('')}</select></div>
            <button type="submit" class="crm-btn-sm primary" style="height:35px;">Generate Personal Code</button>
          </form>
        </div>
        <div class="crm-card">
          <div class="crm-card-header"><h3>Active Offers & Issued Codes (Lifecycle: Issued → Reserved → Redeemed)</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Code</th><th>Bound Customer</th><th>Offer</th><th>Expires</th><th>Bill Ref</th><th>Status</th><th>Lifecycle Action</th></tr></thead>
              <tbody>
                ${data.redeemCodes.map(c => `
                  <tr>
                    <td><code style="color:#DAA520;font-weight:700;">${c.code}</code></td>
                    <td><strong>${c.customerName}</strong></td>
                    <td>${c.offerTitle}</td>
                    <td>${c.expiresAt}</td>
                    <td>${c.billRef ? `<code>${c.billRef}</code>` : '—'}</td>
                    <td><span class="crm-pill ${c.status === 'redeemed' ? 'green' : c.status === 'reserved' ? 'amber' : c.status === 'issued' ? 'blue' : 'red'}">${c.status}</span></td>
                    <td>
                      ${c.status === 'issued' ? `<button class="crm-btn-sm" data-code="${c.code}" data-st="reserved">Reserve</button>` : ''}
                      ${c.status === 'reserved' ? `<button class="crm-btn-sm primary" data-code="${c.code}" data-st="redeemed">Confirm Redeem</button> <button class="crm-btn-sm" data-code="${c.code}" data-st="released">Release</button>` : ''}
                      ${c.status === 'issued' ? `<button class="crm-btn-sm danger" data-code="${c.code}" data-st="revoked">Revoke</button>` : ''}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelector('#issue-code-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        const res = await api('/redeem-codes/issue', { method: 'POST', body: fd });
        toast(`Issued personal code ${res.code}!`);
        window.CRM.openRoute('loyalty:offers');
      });
      body.querySelectorAll('[data-code]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/redeem-codes/${btn.dataset.code}/transition`, { method: 'POST', body: { status: btn.dataset.st, billRef: btn.dataset.st === 'reserved' ? 'BILL-MANUAL' : undefined } });
          toast(`Code ${btn.dataset.code} → ${btn.dataset.st}`);
          window.CRM.openRoute('loyalty:offers');
        });
      });
    } else if (tab === 'cashier') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-cash-register" style="color:#10B981;"></i> Cashier Code Validation Lookup</h3></div>
          <form id="cashier-validate-form" class="crm-form-inline">
            <div class="crm-field"><label>Redeem Code</label><input name="code" required placeholder="e.g. 6BP-ANIR-BDAY" value="6BP-ANIR-BDAY"></div>
            <div class="crm-field"><label>Member</label><select name="customerId"><option value="">Any / Lookup</option>${customers.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select></div>
            <div class="crm-field"><label>Outlet</label><select name="outletId"><option value="outlet_ballygunge">Ballygunge Flagship</option><option value="outlet_saltlake">Salt Lake</option><option value="outlet_parkstreet">Park Street</option></select></div>
            <div class="crm-field"><label>Eligible Bill Amount (₹)</label><input name="billAmount" type="number" value="1500"></div>
            <button type="submit" class="crm-btn-sm primary" style="height:35px;">Validate Code</button>
          </form>
          <div id="cashier-validate-result" style="margin-top:16px;"></div>
        </div>
      `;
      body.querySelector('#cashier-validate-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        const res = await api('/redeem-codes/validate', { method: 'POST', body: fd });
        const box = body.querySelector('#cashier-validate-result');
        if (res.valid) {
          box.innerHTML = `<div style="padding:14px;border-radius:8px;background:rgba(16,185,129,0.14);border:1px solid #10B981;color:#34d399;"><strong>✓ VALID CODE (${res.code})</strong> — ${res.offerTitle}. Eligible Discount: <strong>${money(res.discountAmount)}</strong>. Ready to reserve against POS bill.</div>`;
        } else {
          box.innerHTML = `<div style="padding:14px;border-radius:8px;background:rgba(239,68,68,0.14);border:1px solid #ef4444;color:#f87171;"><strong>✕ REJECTED:</strong> ${res.reason}</div>`;
        }
      });
    }
  });

  // ==========================================
  // MODULE 8A: MARKETING (Automations, Promo Pages, Attribution)
  // ==========================================
  window.CRM.register('marketing', async function (root, subtab) {
    const data = await api('/experiences?outletId=' + encodeURIComponent(activeOutlet()));
    const tab = subtab || 'automations';
    const attr = data.attributionSettings || {};

    root.innerHTML = `
      <div class="crm-subtabs">
        <button class="crm-subtab-btn" onclick="window.CRM.openRoute('native:campaigns')">← WhatsApp Campaigns</button>
        <button class="crm-subtab-btn ${tab === 'automations' ? 'active' : ''}" onclick="window.CRM.openRoute('marketing:automations')">Engagement & Attribution</button>
        <button class="crm-subtab-btn ${tab === 'promopages' ? 'active' : ''}" onclick="window.CRM.openRoute('marketing:promopages')">Promotional Pages</button>
      </div>
      ${tab === 'automations' ? `
        <div class="crm-grid-2">
          <div class="crm-card">
            <div class="crm-card-header"><h3>Automated Engagement Rules</h3></div>
            <ul style="margin:0;padding-left:18px;font-size:13px;color:#cbd5e1;line-height:2;">
              <li><strong>Birthday Privilege:</strong> Auto-issue personal code 7 days before birthday (opt-in verified).</li>
              <li><strong>Post-Visit Feedback:</strong> Trigger 2 hours after settled dining bill or delivered order.</li>
              <li><strong>Win-back Inactivity:</strong> Trigger after 45 days of no orders/visits (max 1/month frequency cap).</li>
              <li><strong>Expiring Points Alert:</strong> Remind Fan Club members 14 days prior to expiry.</li>
            </ul>
          </div>
          <div class="crm-card">
            <div class="crm-card-header"><h3>Attribution Settings</h3></div>
            <div style="font-size:13px;color:#cbd5e1;line-height:1.9;">
              <div><strong>Attribution Window:</strong> ${attr.windowDays || 7} days</div>
              <div><strong>Attribution Method:</strong> <code>${attr.method || 'last_non_direct_whatsapp_click'}</code></div>
              <div><strong>Repeat-Order Deduplication:</strong> <span class="crm-pill green">${attr.deduplicateRepeatOrders ? 'Enabled' : 'Disabled'}</span></div>
              <div><strong>Campaign Tracking Prefix:</strong> <code>${attr.utmPrefix || '6bp_wa_'}</code></div>
            </div>
          </div>
        </div>
      ` : `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Active Promotional Landing Pages</h3><a href="landing.html" target="_blank" class="crm-btn-sm primary" style="text-decoration:none;">Open Live Promo Page ↗</a></div>
          <p style="font-size:13px;color:#94a3b8;">Track offer terms, valid dates, WhatsApp CTAs, and campaign attribution links.</p>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Page</th><th>Offer / Campaign</th><th>Valid Until</th><th>WhatsApp CTA</th><th>Status</th></tr></thead>
              <tbody>
                <tr><td><code>/landing.html</code></td><td>Winter Heritage Feast & Fan Club Exclusive</td><td>2026-12-31</td><td>+91 9007378887</td><td><span class="crm-pill green">Published</span></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;
  });

  // ==========================================
  // MODULE 8B: EXPERIENCES (Events, Customer Videos & Consent, Feedback/Complaints)
  // ==========================================
  window.CRM.register('experiences', async function (root, subtab) {
    const data = await api('/experiences?outletId=' + encodeURIComponent(activeOutlet()));
    const tab = subtab || 'events';

    root.innerHTML = `
      <div class="crm-subtabs">
        <button class="crm-subtab-btn ${tab === 'events' ? 'active' : ''}" onclick="window.CRM.openRoute('experiences:events')">Events (${data.events.length})</button>
        <button class="crm-subtab-btn ${tab === 'videos' ? 'active' : ''}" onclick="window.CRM.openRoute('experiences:videos')">Customer Videos & Consent (${data.customerVideos.length})</button>
        <button class="crm-subtab-btn ${tab === 'feedback' ? 'active' : ''}" onclick="window.CRM.openRoute('experiences:feedback')">Feedback & Complaints (${data.feedbackComplaints.length})</button>
      </div>
      <div id="exp-body"></div>
    `;

    const body = root.querySelector('#exp-body');
    if (tab === 'events') {
      body.innerHTML = `<div class="crm-grid-2">${data.events.map(ev => `
        <div class="crm-card">
          <div class="crm-card-header"><h3>${ev.title}</h3><span class="crm-pill gold">${ev.booked}/${ev.capacity} Booked</span></div>
          <div style="font-size:12.5px;color:#94a3b8;margin-bottom:10px;">${outletName(ev.outletId)} · ${ev.date} at ${ev.time} · Ticket: <strong>${money(ev.ticketPrice)}</strong></div>
          <div style="font-size:12px;color:#cbd5e1;"><strong>Guest List:</strong> ${(ev.guests || []).map(g => `${g.name} (${g.seats} seats, ${g.dietary})`).join(' · ')}</div>
        </div>
      `).join('')}</div>`;
    } else if (tab === 'videos') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Customer Video Intake, Moderation & Publishing Consent</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>ID</th><th>Customer & Source</th><th>Caption</th><th>Moderation</th><th>Publishing Consent</th><th>Action</th></tr></thead>
              <tbody>
                ${data.customerVideos.map(v => `
                  <tr>
                    <td><code>${v.id}</code></td>
                    <td><strong>${v.customerName}</strong><div style="font-size:11px;color:#94a3b8;">${v.source} · ${v.submittedAt}</div></td>
                    <td style="font-size:12.5px;">${v.caption}<div style="font-size:11px;color:#94a3b8;">${v.consentText}</div></td>
                    <td><span class="crm-pill ${v.moderationStatus === 'approved' ? 'green' : 'amber'}">${v.moderationStatus.replace('_', ' ')}</span></td>
                    <td><span class="crm-pill ${v.consentStatus === 'granted' ? 'green' : 'amber'}">${v.consentStatus}</span></td>
                    <td>
                      ${v.moderationStatus !== 'approved' ? `<button class="crm-btn-sm primary" data-vid="${v.id}" data-mod="approved" data-con="granted">Approve & Record Consent</button>` : '<span style="font-size:11.5px;color:#34d399;">Cleared</span>'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-vid]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/videos/${btn.dataset.vid}`, { method: 'PATCH', body: { moderationStatus: btn.dataset.mod, consentStatus: btn.dataset.con } });
          toast('Video moderated & publishing consent recorded.');
          window.CRM.openRoute('experiences:videos');
        });
      });
    } else {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Customer Feedback & Complaints Resolution</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>ID</th><th>Customer & Outlet</th><th>Rating</th><th>Category & Comment</th><th>Priority / Owner</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${data.feedbackComplaints.map(f => `
                  <tr>
                    <td><code>${f.id}</code></td>
                    <td><strong>${f.customerName}</strong><div style="font-size:11px;color:#94a3b8;">${outletName(f.outletId)}</div></td>
                    <td><strong style="color:#DAA520;">${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}</strong></td>
                    <td style="font-size:12.5px;"><strong>${f.category}:</strong> ${f.comment}</td>
                    <td><span class="crm-pill ${f.priority === 'high' ? 'red' : 'gray'}">${f.priority}</span> · ${f.owner}</td>
                    <td><span class="crm-pill ${f.status === 'resolved' ? 'green' : 'amber'}">${f.status.replace('_', ' ')}</span></td>
                    <td>${f.status !== 'resolved' ? `<button class="crm-btn-sm primary" data-fb="${f.id}">Mark Resolved</button>` : 'Closed'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-fb]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/feedback/${btn.dataset.fb}`, { method: 'PATCH', body: { status: 'resolved' } });
          toast('Feedback/complaint marked resolved.');
          window.CRM.openRoute('experiences:feedback');
        });
      });
    }
  });
})();
