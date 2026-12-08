/**
 * Controlled Deterministic Business Rules Engine
 * Keeps money, tax, stock, offer eligibility, and loyalty points calculations
 * strictly outside AI generation. AI only explains or suggests actions using these results.
 */

const GST_RATE = 0.05; // 5% Restaurant GST

function calculateOrderTotals({ items = [], products = [], orderType = 'delivery', couponDiscount = 0, pointsToRedeem = 0, loyaltyRules = {} }) {
  let subtotal = 0;
  let packagingTotal = 0;
  const lineItems = [];
  const stockErrors = [];

  for (const item of items) {
    const product = products.find(p => p.id === item.productId || p.name === item.name);
    const qty = Math.max(1, Number(item.qty || 1));
    const unitPrice = product ? Number(product.price) : Number(item.price || 0);
    const packaging = orderType === 'dine_in' ? 0 : (product ? Number(product.packagingCharge || 20) : 20);

    if (product && (product.stockStatus === 'out_of_stock' || Number(product.stockCount || 0) < qty)) {
      stockErrors.push(`${product.name} is unavailable or insufficient stock`);
    }

    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;
    packagingTotal += packaging * qty;
    lineItems.push({
      productId: product ? product.id : item.productId || 'custom',
      name: product ? product.name : item.name,
      qty,
      unitPrice,
      lineTotal
    });
  }

  const deliveryFee = orderType === 'delivery' ? (subtotal >= 1200 ? 0 : 60) : 0;
  const conversionValue = Number(loyaltyRules.pointValueInr || 1);
  const maxRedeemPct = Number(loyaltyRules.maxRedemptionPercent || 20) / 100;
  const maxPointsDiscount = Math.floor(subtotal * maxRedeemPct);
  const requestedPointsDiscount = Math.floor(Number(pointsToRedeem || 0) * conversionValue);
  const pointsDiscount = Math.min(requestedPointsDiscount, maxPointsDiscount);

  const safeCouponDiscount = Math.min(Math.max(0, Number(couponDiscount || 0)), subtotal);
  const taxableBase = Math.max(0, subtotal - safeCouponDiscount - pointsDiscount);
  const tax = Math.round(taxableBase * GST_RATE);
  const grandTotal = Math.max(0, taxableBase + tax + packagingTotal + deliveryFee);

  const earnRatePer100 = Number(loyaltyRules.earnRatePer100 || 5);
  const minEligibleSpend = Number(loyaltyRules.minEligibleSpend || 300);
  const pointsEarned = taxableBase >= minEligibleSpend ? Math.floor((taxableBase / 100) * earnRatePer100) : 0;

  return {
    lineItems,
    stockErrors,
    subtotal,
    packagingTotal,
    deliveryFee,
    couponDiscount: safeCouponDiscount,
    pointsDiscount,
    tax,
    grandTotal,
    pointsEarned
  };
}

function validateRedeemCode({ codeRecord, offer, customerId, outletId, billAmount }) {
  if (!codeRecord) return { valid: false, reason: 'Redeem code not found.' };
  if (codeRecord.status === 'redeemed') return { valid: false, reason: 'Code has already been redeemed.' };
  if (codeRecord.status === 'expired') return { valid: false, reason: 'Code has expired.' };
  if (codeRecord.status === 'revoked') return { valid: false, reason: 'Code has been revoked.' };
  if (codeRecord.expiresAt && new Date(codeRecord.expiresAt) < new Date()) {
    return { valid: false, reason: 'Code validity period has ended.' };
  }
  if (customerId && codeRecord.customerId && codeRecord.customerId !== customerId) {
    return { valid: false, reason: 'Code is personal and bound to a different Fan Club member.' };
  }
  if (offer) {
    if (offer.outlets && !offer.outlets.includes('all') && outletId && !offer.outlets.includes(outletId)) {
      return { valid: false, reason: 'Offer is not valid at this outlet.' };
    }
    if (Number(billAmount || 0) < Number(offer.minSpend || 0)) {
      return { valid: false, reason: `Minimum eligible bill of ₹${offer.minSpend} required.` };
    }
  }

  let discountAmount = 0;
  if (offer) {
    if (offer.discountType === 'percentage') {
      discountAmount = Math.round((Number(billAmount || 0) * Number(offer.discountValue || 0)) / 100);
      if (offer.maxDiscount) discountAmount = Math.min(discountAmount, Number(offer.maxDiscount));
    } else if (offer.discountType === 'flat') {
      discountAmount = Math.min(Number(offer.discountValue || 0), Number(billAmount || 0));
    }
  }

  return {
    valid: true,
    discountAmount,
    offerTitle: offer ? offer.title : codeRecord.offerTitle,
    code: codeRecord.code
  };
}

function reconcileChannelAndPayment(channelBreakdown = {}, paymentMethodBreakdown = {}) {
  const sumObj = (obj) => Object.values(obj).reduce((acc, v) => acc + Number(v || 0), 0);
  const channelTotal = sumObj(channelBreakdown);
  const paymentTotal = sumObj(paymentMethodBreakdown);
  const variance = paymentTotal - channelTotal;
  return {
    channelTotal,
    paymentTotal,
    variance,
    isBalanced: variance === 0
  };
}

module.exports = {
  calculateOrderTotals,
  validateRedeemCode,
  reconcileChannelAndPayment
};
