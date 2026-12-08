/**
 * 6 Ballygunge Place — Modular 10-Module CRM Shell & Router
 * Coordinates the 12-section sidebar, global outlet filter, Sandbox indicator,
 * and seamlessly integrates native tabs with the new CRM modules.
 */
(function () {
  window.CRM = window.CRM || {
    modules: {},
    currentRoute: null,
    outlets: [],
    bootstrapData: null
  };

  const OUTLET_NAMES = {
    outlet_ballygunge: 'Ballygunge Flagship',
    outlet_saltlake: 'Salt Lake (Sector V)',
    outlet_parkstreet: 'Park Street Heritage',
    outlet_southcity: 'South City Mall',
    outlet_newtown: 'New Town (AA1)'
  };

  window.CRM.outletName = function (id) {
    return OUTLET_NAMES[id] || id || 'All Branches';
  };

  window.CRM.activeOutlet = function () {
    const sel = document.getElementById('global-outlet-select');
    return sel ? sel.value : 'all';
  };

  window.CRM.money = function (val) {
    return '₹' + Number(val || 0).toLocaleString('en-IN');
  };

  window.CRM.toast = function (msg, isError) {
    const el = document.createElement('div');
    el.className = 'crm-toast';
    if (isError) {
      el.style.background = '#ef4444';
      el.style.color = '#fff';
    }
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  };

  window.CRM.api = async function (path, options = {}) {
    const res = await fetch('/api/crm' + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
      body: options.body && typeof options.body !== 'string' ? JSON.stringify(options.body) : options.body
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  };

  window.CRM.register = function (section, renderer) {
    window.CRM.modules[section] = renderer;
  };

  const ROUTE_TITLES = {
    'overview:alerts': ['Alerts & Approvals Feed', 'Unanswered chats, payment verification, reservations, and collection discrepancies.'],
    'overview:approvals': ['Central Approval Centre', 'Manager review for refunds, quotes, loyalty adjustments, and cash variances.'],
    'customers:directory': ['Customer Directory & 360 Profile', 'Search, filter, tag, inspect 12-tab Customer 360 profiles, and register new members.'],
    'customers:fanclub': ['Fan Club Membership', 'Member IDs, tiers, welcome journeys, and loyalty balances.'],
    'customers:segments': ['Customer Segmentation', 'Dining, delivery, corporate, frequent visitors, high spenders, and inactive segments.'],
    'customers:corporate': ['Corporate Accounts', 'Company billing, GSTIN, authorised buyers, and approved credit terms.'],
    'conversations:templates': ['WhatsApp Message Templates', 'Approved templates, variables, language variants, and submissions.'],
    'conversations:automation': ['Customer Menu & Automation Journeys', 'Configure the 4 opening WhatsApp options (Loyalty Points, Menu, Order, Offers) & automated flows.'],
    'conversations:followups': ['Follow-up Tasks & Delivery Monitoring', 'Agent follow-ups, message delivery logs, retries, and opt-out tracking.'],
    'commerce:orders': ['Order Management & Staff Entry', 'Decoupled Order, Payment, and Delivery statuses across all channels.'],
    'commerce:menu': ['Menu Master & Outlet Availability', 'Categories, allergens, meal schedules, variants, and outlet pricing.'],
    'commerce:kitchen': ['Kitchen Display System (KDS)', 'Accept paid orders, track preparation progress, and kitchen notes.'],
    'commerce:delivery': ['Delivery Dispatch & Handover', 'Assign riders/providers, track pickup, and confirm proof of handover.'],
    'dinein:reservations': ['Table Reservations', 'Requested → Under review → Confirmed / Alternative / Declined → Seated → Completed.'],
    'dinein:waitlist': ['Walk-ins & Waitlist', 'Live host queue, quoted wait times, and seating check-in.'],
    'dinein:tables': ['Table Floor Plan & QR Sessions', 'Section capacity, waiter assignments, and verified active Table QR sessions.'],
    'dinein:bills': ['Dining Bills & Settlement', 'POS/CRM dining bills, applied Fan Club codes, and digital settlement.'],
    'catering:enquiries': ['Bulk Orders & Catering Enquiries', 'Capture event requirements, dietary preferences, and venue details.'],
    'catering:pipeline': ['Catering Sales Pipeline & Quotes', 'Versioned quotations, capacity approval, customer acceptance, and advances.'],
    'catering:production': ['Catering Production & Handover', 'Preparation schedules, packing checklists, and balance settlement.'],
    'loyalty:rules': ['Loyalty Rules Engine', 'Deterministic earning rate, conversion value, redemption caps, and exclusions.'],
    'loyalty:ledger': ['Points Ledger', 'Earned, reserved, redeemed, expired, reversed, and approved manual adjustments.'],
    'loyalty:offers': ['Offer Builder & Personal Codes', 'Create offers, issue customer-bound codes, and track code lifecycles.'],
    'loyalty:cashier': ['Cashier Code Validation & Redemptions', 'Validate personal redeem codes against outlet, bill spend, and prior use.'],
    'marketing:automations': ['Automated Engagement & Attribution', 'Birthday, win-back, post-visit triggers, and campaign attribution window.'],
    'marketing:promopages': ['Promotional Landing Pages', 'Manage offer pages, valid dates, WhatsApp CTAs, and campaign tracking.'],
    'experiences:events': ['Events & Ticketing', 'Food festivals, outlet capacity, guest list, dietary notes, and check-in.'],
    'experiences:videos': ['Customer Videos & Publishing Consent', 'Moderation queue, permission wording, and approved publishing channels.'],
    'experiences:feedback': ['Feedback & Complaints Desk', 'Ratings, complaint categories, owners, priority, and resolution tracking.'],
    'finance:transactions': ['Payment Transactions & Links', 'Pending, verified, failed, and refunded transactions separated by channel and method.'],
    'finance:refunds': ['Refund Approvals', 'Manager approval workflow for eligible refunds and gateway status.'],
    'finance:eod': ['EOD Closing & Shift Register', 'Cashier submission, variance checks, manager lock, and audited reopening.'],
    'finance:reconciliation': ['Channel vs. Payment Reconciliation', 'Zero-double-counting matrix reconciling Sales Channels against Payment Methods.'],
    'reports:suite': ['Management Reports Suite', 'Sales, Customers, Outlets, Loyalty, Marketing, and Finance exports.'],
    'admin:outlets': ['Outlet Setup (5 Physical Branches)', 'Branch addresses, opening hours, delivery zones, GSTIN, and daily targets.'],
    'admin:users': ['Users, 9 Roles & Permissions', 'RBAC matrix, outlet access, discount caps, and approval limits.'],
    'admin:integrations': ['Integrations & Sandbox Monitoring', 'Last sync, failures, retry queue, and clear Sandbox vs. Production status.'],
    'admin:audit': ['Immutable Audit Trail', 'Who changed what, before/after values, reason, outlet, and timestamp.']
  };

  window.CRM.openRoute = async function (routeKey) {
    // Handle native existing tabs seamlessly
    if (routeKey.startsWith('native:')) {
      const nativeTab = routeKey.replace('native:', '');
      window.CRM.currentRoute = null;
      const crmPanel = document.getElementById('tab-crm-module');
      if (crmPanel) crmPanel.classList.remove('active');
      if (typeof window.switchTab === 'function') {
        window.switchTab(nativeTab);
      }
      markActiveNav(routeKey);
      return;
    }

    window.CRM.currentRoute = routeKey;
    document.body.classList.remove('inbox-active');
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    const crmPanel = document.getElementById('tab-crm-module');
    if (crmPanel) crmPanel.classList.add('active');

    const [section, subtab] = routeKey.split(':');
    const meta = ROUTE_TITLES[routeKey] || [section.toUpperCase(), '6 Ballygunge Place CRM Workspace'];
    const titleEl = document.getElementById('current-tab-title');
    const descEl = document.getElementById('current-tab-desc');
    if (titleEl) titleEl.textContent = meta[0];
    if (descEl) descEl.textContent = meta[1];

    markActiveNav(routeKey);

    const root = document.getElementById('crm-module-root');
    if (!root) return;
    root.innerHTML = '<div class="crm-card" style="text-align:center; padding:40px; color:#94a3b8;"><i class="fa-solid fa-spinner fa-spin"></i> Loading module...</div>';

    const renderer = window.CRM.modules[section];
    if (renderer) {
      try {
        await renderer(root, subtab);
      } catch (err) {
        root.innerHTML = `<div class="crm-card" style="color:#f87171;">Error loading module: ${err.message}</div>`;
      }
    } else {
      root.innerHTML = `<div class="crm-card">Module "${section}" is not registered yet.</div>`;
    }
  };

  function markActiveNav(routeKey) {
    document.querySelectorAll('.nav-subitem').forEach(el => {
      const isMatch = el.getAttribute('data-route') === routeKey;
      el.classList.toggle('active', isMatch);
      if (isMatch) {
        const grp = el.closest('.nav-group');
        if (grp) grp.classList.add('open');
      }
    });
  }

  async function initShell() {
    // Accordion toggle for 12-section sidebar
    document.querySelectorAll('.nav-group-header').forEach(hdr => {
      hdr.addEventListener('click', () => {
        const grp = hdr.closest('.nav-group');
        const wasOpen = grp.classList.contains('open');
        document.querySelectorAll('.nav-group').forEach(g => g.classList.remove('open'));
        if (!wasOpen) grp.classList.add('open');
      });
    });

    // Submenu clicks
    document.querySelectorAll('.nav-subitem[data-route]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        window.CRM.openRoute(link.getAttribute('data-route'));
      });
    });

    // Refresh active CRM module when global outlet filter changes
    const outletSel = document.getElementById('global-outlet-select');
    if (outletSel) {
      outletSel.addEventListener('change', () => {
        if (window.CRM.currentRoute) {
          window.CRM.openRoute(window.CRM.currentRoute);
        }
      });
    }

    // Load bootstrap metadata for Sandbox badge & counts
    try {
      const boot = await window.CRM.api('/bootstrap');
      window.CRM.bootstrapData = boot;
      window.CRM.outlets = boot.outlets || [];
      const envBadge = document.getElementById('crm-env-badge');
      if (envBadge) {
        if (boot.isLiveWhatsApp) {
          envBadge.className = 'sandbox-pill live';
          envBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> Live WABA Connected · CRM Source of Truth';
        } else {
          envBadge.className = 'sandbox-pill';
          envBadge.innerHTML = '<i class="fa-solid fa-flask"></i> Sandbox / Simulator Mode · CRM Source of Truth';
        }
      }
      const aprBadge = document.getElementById('sidebar-approvals-badge');
      if (aprBadge && boot.badges) {
        aprBadge.textContent = boot.badges.approvals;
      }
    } catch (e) {
      console.warn('CRM bootstrap warning:', e.message);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShell);
  } else {
    initShell();
  }
})();
