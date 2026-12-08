(function () {
  const { api, money, outletName, activeOutlet, toast } = window.CRM;

  // ==========================================
  // MODULE 5: DINE-IN & RESERVATIONS
  // ==========================================
  window.CRM.register('dinein', async function (root, subtab) {
    const data = await api('/dinein?outletId=' + encodeURIComponent(activeOutlet()));
    const tab = subtab || 'reservations';

    root.innerHTML = `
      <div class="crm-subtabs">
        <button class="crm-subtab-btn ${tab === 'reservations' ? 'active' : ''}" onclick="window.CRM.openRoute('dinein:reservations')">Reservations (${data.reservations.length})</button>
        <button class="crm-subtab-btn ${tab === 'waitlist' ? 'active' : ''}" onclick="window.CRM.openRoute('dinein:waitlist')">Waitlist (${data.waitlist.length})</button>
        <button class="crm-subtab-btn ${tab === 'tables' ? 'active' : ''}" onclick="window.CRM.openRoute('dinein:tables')">Tables & QR Sessions (${data.tables.length})</button>
        <button class="crm-subtab-btn ${tab === 'bills' ? 'active' : ''}" onclick="window.CRM.openRoute('dinein:bills')">Dining Bills (${data.diningBills.length})</button>
      </div>
      <div id="dinein-body"></div>
    `;

    const body = root.querySelector('#dinein-body');

    if (tab === 'reservations') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-calendar-plus" style="color:#DAA520;"></i> New Table Reservation Request</h3></div>
          <form id="add-res-form" class="crm-form-inline">
            <div class="crm-field"><label>Guest Name</label><input name="guestName" required placeholder="e.g. Debashree Roy"></div>
            <div class="crm-field"><label>Phone</label><input name="phone" required placeholder="+91 98300 XXXXX"></div>
            <div class="crm-field"><label>Outlet</label>
              <select name="outletId">
                <option value="outlet_ballygunge">Ballygunge Flagship</option>
                <option value="outlet_saltlake">Salt Lake Sector V</option>
                <option value="outlet_parkstreet">Park Street</option>
                <option value="outlet_southcity">South City Mall</option>
                <option value="outlet_newtown">New Town</option>
              </select>
            </div>
            <div class="crm-field"><label>Date</label><input name="date" type="date" value="2026-12-08"></div>
            <div class="crm-field"><label>Slot</label><select name="slot"><option>1:00 PM</option><option>2:00 PM</option><option>7:30 PM</option><option>8:00 PM</option><option>8:30 PM</option></select></div>
            <div class="crm-field" style="max-width:80px;"><label>Guests</label><input name="guests" type="number" min="1" value="4"></div>
            <div class="crm-field"><label>Occasion</label><input name="occasion" placeholder="Birthday / Family"></div>
            <button type="submit" class="crm-btn-sm primary" style="height:35px;">+ Book</button>
          </form>
        </div>

        <div class="crm-card">
          <div class="crm-card-header"><h3>Reservation Queue & Host Approval Flow</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>ID</th><th>Guest & Occasion</th><th>Branch</th><th>Date & Slot</th><th>Guests</th><th>Status</th><th>Host Actions</th></tr></thead>
              <tbody>
                ${data.reservations.map(r => `
                  <tr>
                    <td><code>${r.id}</code></td>
                    <td><strong>${r.guestName}</strong><div style="font-size:11px;color:#94a3b8;">${r.occasion} · ${r.seatingPref}</div></td>
                    <td>${outletName(r.outletId)}</td>
                    <td>${r.date} · <strong>${r.slot}</strong></td>
                    <td>${r.guests}</td>
                    <td><span class="crm-pill ${r.status === 'confirmed' || r.status === 'seated' || r.status === 'completed' ? 'green' : r.status === 'declined' || r.status === 'cancelled' || r.status === 'no_show' ? 'red' : 'amber'}">${r.status.replace('_', ' ')}</span></td>
                    <td style="display:flex;gap:5px;flex-wrap:wrap;">
                      ${r.status === 'requested' || r.status === 'under_review' ? `
                        <button class="crm-btn-sm primary" data-res="${r.id}" data-st="confirmed">Confirm</button>
                        <button class="crm-btn-sm" data-res="${r.id}" data-st="alternative_offered">Offer Alt</button>
                        <button class="crm-btn-sm danger" data-res="${r.id}" data-st="declined">Decline</button>
                      ` : ''}
                      ${r.status === 'confirmed' ? `
                        <button class="crm-btn-sm primary" data-res="${r.id}" data-st="seated">Check-in / Seat</button>
                        <button class="crm-btn-sm danger" data-res="${r.id}" data-st="no_show">No-show</button>
                      ` : ''}
                      ${r.status === 'seated' ? `<button class="crm-btn-sm" data-res="${r.id}" data-st="completed">Complete Visit</button>` : ''}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      body.querySelector('#add-res-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        await api('/reservations', { method: 'POST', body: fd });
        toast('Reservation request created.');
        window.CRM.openRoute('dinein:reservations');
      });

      body.querySelectorAll('[data-res]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/reservations/${btn.dataset.res}`, { method: 'PATCH', body: { status: btn.dataset.st } });
          toast(`Reservation updated to ${btn.dataset.st}.`);
          window.CRM.openRoute('dinein:reservations');
        });
      });
    } else if (tab === 'waitlist') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Live Walk-in & Waitlist Queue</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>ID</th><th>Guest</th><th>Branch</th><th>Party Size</th><th>Quoted Wait</th><th>Arrived</th><th>Status</th></tr></thead>
              <tbody>
                ${data.waitlist.map(w => `
                  <tr>
                    <td><code>${w.id}</code></td>
                    <td><strong>${w.guestName}</strong><div style="font-size:11px;color:#94a3b8;">${w.phone}</div></td>
                    <td>${outletName(w.outletId)}</td>
                    <td>${w.guests} guests</td>
                    <td>${w.quotedWait}</td>
                    <td>${w.arrivedAt}</td>
                    <td><span class="crm-pill amber">${w.status}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (tab === 'tables') {
      body.innerHTML = `
        <div class="crm-grid-3">
          ${data.tables.map(t => `
            <div class="crm-card">
              <div class="crm-card-header">
                <h3>${t.tableNo} · ${t.capacity} Seats</h3>
                <span class="crm-pill ${t.status === 'available' ? 'green' : t.status === 'occupied' ? 'blue' : 'amber'}">${t.status}</span>
              </div>
              <div style="font-size:12px;color:#94a3b8;margin-bottom:8px;">${outletName(t.outletId)} · ${t.floor} · Waiter: <strong>${t.waiter}</strong></div>
              ${t.qrSession ? `
                <div style="background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);border-radius:8px;padding:8px 10px;font-size:12px;margin-bottom:10px;">
                  <strong style="color:#34d399;"><i class="fa-solid fa-qrcode"></i> Active QR Session: ${t.qrSession.sessionId}</strong><br>
                  Guest: ${t.qrSession.guestName} · Started ${t.qrSession.startedAt}
                </div>
                <button class="crm-btn-sm danger" data-tbl="${t.id}" data-act="close_qr">Close QR Session</button>
              ` : `
                <button class="crm-btn-sm primary" data-tbl="${t.id}" data-act="open_qr"><i class="fa-solid fa-qrcode"></i> Start Verified QR Session</button>
              `}
            </div>
          `).join('')}
        </div>
      `;
      body.querySelectorAll('[data-tbl]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/tables/${btn.dataset.tbl}`, { method: 'PATCH', body: { action: btn.dataset.act, guestName: 'Dine-in Guest' } });
          toast('Table QR session updated.');
          window.CRM.openRoute('dinein:tables');
        });
      });
    } else if (tab === 'bills') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3>Dining Bills & Settlement (CRM-Owned POS Bills)</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Bill Ref</th><th>Outlet / Table</th><th>Guest</th><th>Subtotal / Disc / Tax</th><th>Grand Total</th><th>Redeem Code</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${data.diningBills.map(b => `
                  <tr>
                    <td><code>${b.id}</code></td>
                    <td>${outletName(b.outletId)} · <strong>${b.tableNo}</strong></td>
                    <td>${b.guestName}</td>
                    <td style="font-size:12px;">${money(b.subtotal)} - ${money(b.discount)} + ${money(b.tax)}</td>
                    <td><strong>${money(b.grandTotal)}</strong></td>
                    <td>${b.redeemCode ? `<code>${b.redeemCode}</code>` : '—'}</td>
                    <td><span class="crm-pill ${b.status === 'settled' ? 'green' : 'amber'}">${b.status}${b.paymentMethod ? ' (' + b.paymentMethod + ')' : ''}</span></td>
                    <td>${b.status !== 'settled' ? `<button class="crm-btn-sm primary" data-settle="${b.id}">Settle via UPI</button>` : 'Digital Receipt Sent'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-settle]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/dining-bills/${btn.dataset.settle}/settle`, { method: 'POST', body: { paymentMethod: 'upi' } });
          toast('Dining bill settled & reserved redeem code confirmed!');
          window.CRM.openRoute('dinein:bills');
        });
      });
    }
  });

  // ==========================================
  // MODULE 6: BULK ORDERS & CATERING
  // ==========================================
  window.CRM.register('catering', async function (root, subtab) {
    const data = await api('/catering?outletId=' + encodeURIComponent(activeOutlet()));
    const enquiries = data.enquiries || [];
    const tab = subtab || 'enquiries';

    root.innerHTML = `
      <div class="crm-subtabs">
        <button class="crm-subtab-btn ${tab === 'enquiries' ? 'active' : ''}" onclick="window.CRM.openRoute('catering:enquiries')">Enquiries (${enquiries.length})</button>
        <button class="crm-subtab-btn ${tab === 'pipeline' ? 'active' : ''}" onclick="window.CRM.openRoute('catering:pipeline')">Pipeline & Versioned Quotes</button>
        <button class="crm-subtab-btn ${tab === 'production' ? 'active' : ''}" onclick="window.CRM.openRoute('catering:production')">Production & Payments</button>
      </div>
      <div id="catering-body"></div>
    `;

    const body = root.querySelector('#catering-body');

    if (tab === 'enquiries') {
      body.innerHTML = `
        <div class="crm-card">
          <div class="crm-card-header"><h3><i class="fa-solid fa-champagne-glasses" style="color:#DAA520;"></i> New Catering / Bulk Order Enquiry</h3></div>
          <form id="add-cat-form" class="crm-form-inline">
            <div class="crm-field"><label>Client / Event Name</label><input name="clientName" required placeholder="e.g. Mukherjee Family Reception"></div>
            <div class="crm-field"><label>Phone</label><input name="phone" required placeholder="+91 98300 XXXXX"></div>
            <div class="crm-field"><label>Fulfilling Kitchen</label>
              <select name="outletId">
                <option value="outlet_ballygunge">Ballygunge Flagship</option>
                <option value="outlet_saltlake">Salt Lake Sector V</option>
                <option value="outlet_parkstreet">Park Street</option>
              </select>
            </div>
            <div class="crm-field"><label>Event Date</label><input name="eventDate" type="date" value="2027-01-15"></div>
            <div class="crm-field" style="max-width:90px;"><label>Guests</label><input name="guestCount" type="number" min="20" value="100"></div>
            <div class="crm-field" style="max-width:110px;"><label>Per Person (₹)</label><input name="perPerson" type="number" value="1400"></div>
            <div class="crm-field"><label>Venue</label><input name="venue" placeholder="Venue address"></div>
            <button type="submit" class="crm-btn-sm primary" style="height:35px;">+ Create Enquiry</button>
          </form>
        </div>
        <div class="crm-card">
          <div class="crm-card-header"><h3>Active Catering Enquiries</h3></div>
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>ID</th><th>Client & Occasion</th><th>Event Date & Venue</th><th>Guests</th><th>Stage</th><th>Latest Quote</th></tr></thead>
              <tbody>
                ${enquiries.map(c => {
                  const latest = c.quotes?.[c.quotes.length - 1];
                  return `
                    <tr>
                      <td><code>${c.id}</code></td>
                      <td><strong>${c.clientName}</strong><div style="font-size:11px;color:#94a3b8;">${c.occasion} · ${c.dietaryNotes || 'Standard menu'}</div></td>
                      <td>${c.eventDate} ${c.eventTime}<div style="font-size:11px;color:#94a3b8;">${c.venue}</div></td>
                      <td><strong>${c.guestCount} pax</strong></td>
                      <td><span class="crm-pill gold">${c.stage.replace(/_/g, ' ')}</span></td>
                      <td><strong>${money(latest ? latest.total : c.budget)}</strong> (${latest ? latest.version : '—'})</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      body.querySelector('#add-cat-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        await api('/catering', { method: 'POST', body: fd });
        toast('Catering enquiry & v1 draft quote created.');
        window.CRM.openRoute('catering:enquiries');
      });
    } else if (tab === 'pipeline') {
      const stages = ['new_enquiry', 'quote_sent', 'accepted', 'advance_verified', 'production', 'handover', 'balance_settled'];
      body.innerHTML = enquiries.map(c => `
        <div class="crm-card">
          <div class="crm-card-header">
            <h3>${c.id} — ${c.clientName} (${c.guestCount} pax)</h3>
            <span class="crm-pill gold">${c.stage.replace(/_/g, ' ')}</span>
          </div>
          <p style="font-size:12.5px;color:#94a3b8;margin-bottom:10px;">${c.serviceType} · Kitchen: ${outletName(c.outletId)} · Venue: ${c.venue}</p>
          <div class="crm-table-wrap" style="margin-bottom:12px;">
            <table class="crm-table">
              <thead><tr><th>Version</th><th>Per Person</th><th>Setup Charges</th><th>GST (5%)</th><th>Itemised Total</th><th>Status</th></tr></thead>
              <tbody>
                ${(c.quotes || []).map(q => `
                  <tr>
                    <td><code>${q.version}</code></td>
                    <td>${money(q.perPerson)}</td>
                    <td>${money(q.setupCharges)}</td>
                    <td>${money(q.tax)}</td>
                    <td><strong>${money(q.total)}</strong></td>
                    <td><span class="crm-pill ${q.status === 'accepted' ? 'green' : q.status === 'superseded' ? 'gray' : 'amber'}">${q.status}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span style="font-size:12px;color:#94a3b8;">Advance Stage:</span>
            ${stages.map(st => `<button class="crm-btn-sm ${c.stage === st ? 'primary' : ''}" data-cat="${c.id}" data-st="${st}">${st.replace(/_/g, ' ')}</button>`).join('')}
          </div>
        </div>
      `).join('');
      body.querySelectorAll('[data-cat]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/catering/${btn.dataset.cat}/stage`, { method: 'PATCH', body: { stage: btn.dataset.st } });
          toast(`Catering ${btn.dataset.cat} moved to ${btn.dataset.st}.`);
          window.CRM.openRoute('catering:pipeline');
        });
      });
    } else {
      body.innerHTML = enquiries.map(c => `
        <div class="crm-card">
          <div class="crm-card-header">
            <h3>${c.id} — ${c.clientName}</h3>
            <div>Advance Paid: <strong style="color:#34d399;">${money(c.advancePaid)}</strong> · Balance Due: <strong style="color:#fbbf24;">${money(c.balanceDue)}</strong></div>
          </div>
          <ul style="margin:0 0 12px 18px;font-size:13px;color:#cbd5e1;line-height:1.8;">
            ${(c.productionChecklist || []).map(item => `<li>${item}</li>`).join('')}
          </ul>
          ${c.advancePaid < c.advanceRequired ? `<button class="crm-btn-sm primary" data-adv="${c.id}" data-amt="${c.advanceRequired}">Verify Advance (${money(c.advanceRequired)})</button>` : '<span class="crm-pill green">Advance Verified</span>'}
        </div>
      `).join('');
      body.querySelectorAll('[data-adv]').forEach(btn => {
        btn.addEventListener('click', async () => {
          await api(`/catering/${btn.dataset.adv}/stage`, { method: 'PATCH', body: { stage: 'advance_verified', advancePaid: Number(btn.dataset.amt) } });
          toast('Catering advance payment verified!');
          window.CRM.openRoute('catering:production');
        });
      });
    }
  });
})();
