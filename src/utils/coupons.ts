import { CouponCode } from '../types';

export const LEGACY_FALLBACK_COUPONS: Record<string, CouponCode> = {
  AMRR10: {
    id: 'AMRR10',
    code: 'AMRR10',
    discountType: 'percentage',
    discountValue: 10,
    description: 'Welcome Offer - 10% Off',
    isActive: true,
    usageCount: 0,
    createdAt: '2025-01-01T00:00:00.000Z'
  },
  ZEUFI10: {
    id: 'ZEUFI10',
    code: 'ZEUFI10',
    discountType: 'percentage',
    discountValue: 10,
    description: 'Store Promo - 10% Off',
    isActive: true,
    usageCount: 0,
    createdAt: '2025-01-01T00:00:00.000Z'
  },
  FADE10: {
    id: 'FADE10',
    code: 'FADE10',
    discountType: 'percentage',
    discountValue: 10,
    description: 'Store Promo - 10% Off',
    isActive: true,
    usageCount: 0,
    createdAt: '2025-01-01T00:00:00.000Z'
  }
};

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
}

export function findCouponInList(
  rawCode: string,
  coupons: CouponCode[] = []
): CouponCode | null {
  const cleanCode = normalizeCouponCode(rawCode);
  if (!cleanCode) return null;

  const matchedFirestore = coupons.find(
    (c) => normalizeCouponCode(c.code || c.id) === cleanCode
  );
  if (matchedFirestore) {
    return matchedFirestore;
  }

  return LEGACY_FALLBACK_COUPONS[cleanCode] || null;
}

export function calculateCouponDiscount(
  coupon: CouponCode | null,
  subtotal: number
): { valid: boolean; discountAmount: number; error?: string; label?: string } {
  if (!coupon) {
    return { valid: false, discountAmount: 0, error: 'Invalid coupon code.' };
  }

  if (coupon.isActive === false) {
    return {
      valid: false,
      discountAmount: 0,
      error: `Coupon "${coupon.code}" is currently inactive or expired.`
    };
  }

  const minOrder = Number(coupon.minOrderAmount || 0);
  if (minOrder > 0 && subtotal < minOrder) {
    return {
      valid: false,
      discountAmount: 0,
      error: `Minimum order of ₹${minOrder.toLocaleString('en-IN')} required for ${coupon.code}.`
    };
  }

  if (subtotal <= 0) {
    return { valid: false, discountAmount: 0, error: 'Cart is empty.' };
  }

  let discountAmount = 0;
  let label = '';

  if (coupon.discountType === 'fixed') {
    discountAmount = Math.min(subtotal, Math.max(0, Math.round(coupon.discountValue)));
    label = `₹${Math.round(coupon.discountValue).toLocaleString('en-IN')} Off`;
  } else {
    discountAmount = Math.round(subtotal * (coupon.discountValue / 100));
    if (coupon.maxDiscountAmount && coupon.maxDiscountAmount > 0) {
      discountAmount = Math.min(discountAmount, Math.round(coupon.maxDiscountAmount));
    }
    discountAmount = Math.min(subtotal, Math.max(0, discountAmount));
    label = `${coupon.discountValue}% Off`;
  }

  return {
    valid: true,
    discountAmount,
    label
  };
}
