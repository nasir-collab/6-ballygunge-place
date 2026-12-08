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
        <div id="promo-pages-studio"></div>
      `}
    `;

    if (tab === 'promopages') {
      const studio = root.querySelector('#promo-pages-studio');
      const promoRes = await api('/promo-pages');
      const promoPages = promoRes.pages || [];

      const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

      const renderListAndEditor = (editingPage = null, isNew = false) => {
        studio.innerHTML = `
          <div class="crm-card">
            <div class="crm-card-header">
              <div>
                <h3><i class="fa-solid fa-wand-magic-sparkles" style="color:var(--bp-crimson);"></i> Active Promotional Landing Pages (${promoPages.length})</h3>
                <p style="font-size:12.5px;color:var(--bp-ink-muted);margin-top:4px;">Create new Bengali heritage landing pages, clone existing campaigns, and edit every image, headline, dish card, offer &amp; CTA live.</p>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="crm-btn-sm primary" id="btn-create-promo-page"><i class="fa-solid fa-plus"></i> Create New Promo Page</button>
                <a href="landing.html" target="_blank" class="crm-btn-sm" style="text-decoration:none;"><i class="fa-solid fa-arrow-up-right-from-square"></i> Open Flagship Page</a>
              </div>
            </div>
            <div class="crm-table-wrap">
              <table class="crm-table">
                <thead><tr><th>Live URL</th><th>Offer / Campaign</th><th>Discount</th><th>Valid Until</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  ${promoPages.map(p => {
                    const liveUrl = p.isDefault ? 'landing.html' : `landing.html?page=${encodeURIComponent(p.slug)}`;
                    return `
                      <tr>
                        <td><code>/${liveUrl}</code></td>
                        <td>
                          <strong>${esc(p.campaignName)}</strong>
                          <div style="font-size:11px;color:var(--bp-ink-muted);">${esc(p.bengaliEyebrow)} · ${esc(p.heroTitle)} ${esc(p.heroAccent)}</div>
                        </td>
                        <td><span class="crm-pill gold">${esc(p.discountValue)} ${esc(p.discountLabel)}</span></td>
                        <td>${esc(p.validUntil)}</td>
                        <td><span class="crm-pill ${p.status === 'published' ? 'green' : 'amber'}">${esc(p.status)}</span></td>
                        <td>
                          <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            <button type="button" class="crm-btn-sm primary" data-edit-promo="${p.id}"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
                            <button type="button" class="crm-btn-sm" data-clone-promo="${p.id}"><i class="fa-regular fa-copy"></i> Clone</button>
                            <a href="${liveUrl}" target="_blank" class="crm-btn-sm" style="text-decoration:none;"><i class="fa-solid fa-eye"></i> View ↗</a>
                            ${!p.isDefault ? `<button type="button" class="crm-btn-sm danger" data-del-promo="${p.id}"><i class="fa-solid fa-trash"></i></button>` : ''}
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          ${editingPage ? `
            <div class="crm-card" id="promo-editor-card" style="border:2px solid var(--bp-crimson);">
              <div class="crm-card-header">
                <h3><i class="fa-solid fa-palette" style="color:var(--bp-crimson);"></i> ${isNew ? 'Create New Heritage Promo Page' : `Editing: ${esc(editingPage.campaignName)}`}</h3>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  ${!isNew ? `<a href="${editingPage.isDefault ? 'landing.html' : 'landing.html?page=' + encodeURIComponent(editingPage.slug)}" target="_blank" class="crm-btn-sm" style="text-decoration:none;">Preview Live ↗</a>` : ''}
                  <button type="button" class="crm-btn-sm" id="btn-close-promo-editor">Close Editor</button>
                </div>
              </div>

              <form id="promo-editor-form">
                <div class="crm-grid-4" style="margin-bottom:14px;">
                  <div class="crm-field"><label>Campaign Name</label><input name="campaignName" required value="${esc(editingPage.campaignName)}"></div>
                  <div class="crm-field"><label>URL Slug (e.g. poila-boishakh)</label><input name="slug" required value="${esc(editingPage.slug)}" ${editingPage.isDefault ? 'readonly title="Flagship slug"' : ''}></div>
                  <div class="crm-field"><label>Valid Until</label><input name="validUntil" type="date" value="${esc(editingPage.validUntil)}"></div>
                  <div class="crm-field"><label>Status</label>
                    <select name="status">
                      <option value="published" ${editingPage.status === 'published' ? 'selected' : ''}>Published</option>
                      <option value="draft" ${editingPage.status === 'draft' ? 'selected' : ''}>Draft</option>
                    </select>
                  </div>
                </div>

                <div class="crm-grid-3" style="margin-bottom:14px;">
                  <div class="crm-field"><label>Top Heritage Ribbon</label><input name="ribbonText" value="${esc(editingPage.ribbonText)}"></div>
                  <div class="crm-field"><label>Bengali Eyebrow (বাংলা)</label><input name="bengaliEyebrow" value="${esc(editingPage.bengaliEyebrow)}"></div>
                  <div class="crm-field"><label>English Eyebrow Badge</label><input name="englishEyebrow" value="${esc(editingPage.englishEyebrow)}"></div>
                </div>

                <div class="crm-grid-3" style="margin-bottom:14px;">
                  <div class="crm-field"><label>Hero Headline (Part 1)</label><input name="heroTitle" value="${esc(editingPage.heroTitle)}"></div>
                  <div class="crm-field"><label>Hero Crimson Accent (Part 2)</label><input name="heroAccent" value="${esc(editingPage.heroAccent)}"></div>
                  <div class="crm-field"><label>Script Tagline</label><input name="scriptTagline" value="${esc(editingPage.scriptTagline)}"></div>
                </div>

                <div class="crm-field" style="margin-bottom:18px;">
                  <label>Story / Subtitle Copy</label>
                  <textarea name="subtitle" rows="2">${esc(editingPage.subtitle)}</textarea>
                </div>

                <h4 style="font-family:var(--font-family-title);color:var(--bp-crimson);margin-bottom:10px;font-size:16px;">
                  <i class="fa-solid fa-images"></i> Featured Dish Cards (Editable Content &amp; Images)
                </h4>
                <div class="crm-grid-3" style="margin-bottom:18px;">
                  ${(editingPage.dishes || []).slice(0, 3).map((d, i) => `
                    <div class="crm-kpi-card" style="padding:12px;">
                      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                        <img id="dish-preview-${i}" src="${esc(d.image)}" alt="Dish ${i + 1}" style="width:56px;height:56px;border-radius:10px;object-fit:cover;border:1px solid var(--border-color);">
                        <div style="flex:1;">
                          <strong style="font-size:13px;">Dish Card ${i + 1}</strong>
                          <label style="display:inline-block;margin-top:4px;font-size:11px;color:var(--bp-crimson);cursor:pointer;font-weight:700;">
                            <i class="fa-solid fa-upload"></i> Upload Image
                            <input type="file" accept="image/*" data-upload-dish="${i}" style="display:none;">
                          </label>
                        </div>
                      </div>
                      <div class="crm-field" style="margin-bottom:8px;"><label>Image URL / Path</label><input name="dish_image_${i}" id="dish-url-${i}" value="${esc(d.image)}"></div>
                      <div class="crm-field" style="margin-bottom:8px;"><label>Badge</label><input name="dish_badge_${i}" value="${esc(d.badge)}"></div>
                      <div class="crm-field" style="margin-bottom:8px;"><label>Bengali Name</label><input name="dish_bn_${i}" value="${esc(d.bnName)}"></div>
                      <div class="crm-field" style="margin-bottom:8px;"><label>Dish Name</label><input name="dish_name_${i}" value="${esc(d.name)}"></div>
                      <div class="crm-field"><label>Tasting Note</label><input name="dish_note_${i}" value="${esc(d.note)}"></div>
                    </div>
                  `).join('')}
                </div>

                <h4 style="font-family:var(--font-family-title);color:var(--bp-crimson);margin-bottom:10px;font-size:16px;">
                  <i class="fa-solid fa-gift"></i> Offer Strip, Countdown &amp; WhatsApp CTA
                </h4>
                <div class="crm-grid-4" style="margin-bottom:14px;">
                  <div class="crm-field"><label>Discount Value</label><input name="discountValue" value="${esc(editingPage.discountValue)}"></div>
                  <div class="crm-field"><label>Seal Label</label><input name="discountLabel" value="${esc(editingPage.discountLabel)}"></div>
                  <div class="crm-field"><label>Offer Title</label><input name="offerTitle" value="${esc(editingPage.offerTitle)}"></div>
                  <div class="crm-field"><label>Countdown Hours</label><input name="countdownHours" type="number" min="1" max="48" value="${esc(editingPage.countdownHours || 2)}"></div>
                </div>

                <div class="crm-grid-3" style="margin-bottom:14px;">
                  <div class="crm-field"><label>Bonus Perk Copy</label><input name="offerPerk" value="${esc(editingPage.offerPerk)}"></div>
                  <div class="crm-field"><label>CTA Button Text</label><input name="ctaText" value="${esc(editingPage.ctaText)}"></div>
                  <div class="crm-field"><label>CTA Target Link</label><input name="ctaHref" value="${esc(editingPage.ctaHref)}"></div>
                </div>

                <div class="crm-field" style="margin-bottom:16px;">
                  <label>Heritage Footer Note</label>
                  <input name="footerNote" value="${esc(editingPage.footerNote)}">
                </div>

                <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
                  <button type="button" class="crm-btn-sm" id="btn-cancel-promo">Cancel</button>
                  <button type="submit" class="crm-btn-sm primary" style="padding:9px 20px;font-size:13px;">
                    <i class="fa-solid fa-floppy-disk"></i> ${isNew ? 'Publish New Promo Page' : 'Save & Update Live Page'}
                  </button>
                </div>
              </form>
            </div>
          ` : ''}
        `;

        // Wire Create New button
        studio.querySelector('#btn-create-promo-page').addEventListener('click', () => {
          const templateBase = promoPages[0] || {};
          const blank = {
            ...JSON.parse(JSON.stringify(templateBase)),
            id: null,
            isDefault: false,
            campaignName: 'Poila Boishakh Heritage Feast',
            slug: 'poila-boishakh-feast',
            status: 'published',
            bengaliEyebrow: 'শুভ নববর্ষের মহাভোজ',
            englishEyebrow: 'Festive Dining Special',
            heroTitle: 'Poila Boishakh',
            heroAccent: 'Grand Feast',
            scriptTagline: 'Celebrate Bengal’s New Year with Timeless Flavours',
            discountValue: '15%',
            offerTitle: 'Festive Heritage Privilege',
            ctaText: 'Reserve Festive Feast on WhatsApp'
          };
          renderListAndEditor(blank, true);
          studio.querySelector('#promo-editor-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });

        // Wire Edit buttons
        studio.querySelectorAll('[data-edit-promo]').forEach(btn => {
          btn.addEventListener('click', () => {
            const p = promoPages.find(x => x.id === btn.dataset.editPromo);
            if (p) {
              renderListAndEditor(p, false);
              studio.querySelector('#promo-editor-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          });
        });

        // Wire Clone buttons
        studio.querySelectorAll('[data-clone-promo]').forEach(btn => {
          btn.addEventListener('click', async () => {
            btn.disabled = true;
            const cloned = await api(`/promo-pages/${encodeURIComponent(btn.dataset.clonePromo)}/clone`, { method: 'POST', body: {} });
            toast(`Cloned promo page as "/landing.html?page=${cloned.slug}"!`);
            window.CRM.openRoute('marketing:promopages');
          });
        });

        // Wire Delete buttons
        studio.querySelectorAll('[data-del-promo]').forEach(btn => {
          btn.addEventListener('click', async () => {
            if (!confirm('Delete this promotional landing page?')) return;
            await api(`/promo-pages/${encodeURIComponent(btn.dataset.delPromo)}`, { method: 'DELETE' });
            toast('Promotional page deleted.');
            window.CRM.openRoute('marketing:promopages');
          });
        });

        // Wire Editor close/cancel, local image upload, live URL preview & Save
        if (editingPage) {
          const closeEd = () => renderListAndEditor(null, false);
          studio.querySelector('#btn-close-promo-editor')?.addEventListener('click', closeEd);
          studio.querySelector('#btn-cancel-promo')?.addEventListener('click', closeEd);

          // Live URL input preview
          [0, 1, 2].forEach(i => {
            const urlInput = studio.querySelector(`#dish-url-${i}`);
            const previewImg = studio.querySelector(`#dish-preview-${i}`);
            if (urlInput && previewImg) {
              urlInput.addEventListener('input', () => { if (urlInput.value.trim()) previewImg.src = urlInput.value.trim(); });
            }
          });

          // Local image file upload -> compressed JPEG data URL
          studio.querySelectorAll('[data-upload-dish]').forEach(fileInput => {
            fileInput.addEventListener('change', () => {
              const idx = fileInput.dataset.uploadDish;
              const file = fileInput.files && fileInput.files[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = (ev) => {
                const img = new Image();
                img.onload = () => {
                  const maxDim = 640;
                  let w = img.width, h = img.height;
                  if (w > maxDim || h > maxDim) {
                    if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
                    else { w = Math.round((w * maxDim) / h); h = maxDim; }
                  }
                  const canvas = document.createElement('canvas');
                  canvas.width = w; canvas.height = h;
                  canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                  const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
                  studio.querySelector(`#dish-url-${idx}`).value = dataUrl;
                  studio.querySelector(`#dish-preview-${idx}`).src = dataUrl;
                  toast(`Image uploaded for Dish Card ${Number(idx) + 1}!`);
                };
                img.src = ev.target.result;
              };
              reader.readAsDataURL(file);
            });
          });

          // Save form
          studio.querySelector('#promo-editor-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = Object.fromEntries(new FormData(e.target).entries());
            const payload = {
              campaignName: fd.campaignName,
              slug: fd.slug,
              validUntil: fd.validUntil,
              status: fd.status,
              ribbonText: fd.ribbonText,
              bengaliEyebrow: fd.bengaliEyebrow,
              englishEyebrow: fd.englishEyebrow,
              heroTitle: fd.heroTitle,
              heroAccent: fd.heroAccent,
              scriptTagline: fd.scriptTagline,
              subtitle: fd.subtitle,
              discountValue: fd.discountValue,
              discountLabel: fd.discountLabel,
              offerTitle: fd.offerTitle,
              offerPerk: fd.offerPerk,
              countdownHours: Number(fd.countdownHours || 2),
              ctaText: fd.ctaText,
              ctaHref: fd.ctaHref,
              footerNote: fd.footerNote,
              dishes: [0, 1, 2].map(i => ({
                image: fd[`dish_image_${i}`] || 'images/daab-chingri.jpg',
                badge: fd[`dish_badge_${i}`] || 'Signature',
                bnName: fd[`dish_bn_${i}`] || '',
                name: fd[`dish_name_${i}`] || `Dish ${i + 1}`,
                note: fd[`dish_note_${i}`] || ''
              }))
            };
            if (isNew) {
              const created = await api('/promo-pages', { method: 'POST', body: payload });
              toast(`Created & published "/landing.html?page=${created.slug}"!`);
            } else {
              await api(`/promo-pages/${encodeURIComponent(editingPage.id)}`, { method: 'PUT', body: payload });
              toast(`Saved changes to "${payload.campaignName}"!`);
            }
            window.CRM.openRoute('marketing:promopages');
          });
        }
      };

      renderListAndEditor(null, false);
    }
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
