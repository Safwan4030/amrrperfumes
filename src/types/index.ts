export type FragranceCategory = 'Extrait de Parfum' | 'Eau de Parfum' | 'Perfume Oil' | 'Attar' | 'Cologne' | string;
export type ProductCategory = FragranceCategory;
export type FragranceFamily = 'Woody Oud' | 'Fresh Aquatic' | 'Oriental Floral' | 'Spicy Amber' | 'Gourmand Citrus' | 'Solar Amber Floral' | 'Regal Musk' | 'Fresh Citrus Oud' | 'Warm Spicy Amber' | string;
export type BottleSize = '50 ml' | '100 ml' | '10 ml' | string;

export interface FragranceNotes {
  top: string[];
  heart: string[];
  base: string[];
}

export interface ProductReview {
  id: string;
  userName: string;
  rating: number;
  date: string;
  comment: string;
  verified: boolean;
  userPhoto?: string;
}

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: FragranceCategory;
  family: FragranceFamily;
  shortDescription: string;
  story: string;
  price50ml: number;
  originalPrice50ml?: number;
  availableSizes?: BottleSize[];
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockQuantity: number;
  isBestSeller?: boolean;
  isSignatureScent?: boolean;
  isNewArrival?: boolean;
  isLimitedEdition?: boolean;
  isPublished?: boolean;
  sku?: string;
  costPrice?: number;
  cogs?: number;
  discount?: number;
  tags?: string[];
  badges?: string[];
  variants?: any[];
  image: string;
  gallery: string[];
  notes: FragranceNotes;
  longevity: number; // 1-5
  projection: number; // 1-5
  sillage: 'Intense' | 'Enveloping' | 'Subtle' | 'Moderate';
  gender: 'Unisex' | 'Masculine' | 'Feminine';
  season: string[];
  occasion: string[];
  concentration: string;
  ingredients: string;
  reviews: ProductReview[];
  displayOrder?: number;
  updatedAt?: string;
  createdAt?: string;
  [key: string]: any;
}

export interface CartItem {
  product: Product;
  selectedSize: BottleSize;
  quantity: number;
  unitPrice: number;
}

export interface ShippingDetails {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  saveInformation?: boolean;
}

export interface Order {
  id: string;
  createdAt: string;
  createdAtIso?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  totalAmount: number;
  currency: string;
  paymentMethod: string;
  paymentId: string;
  shippingDetails: ShippingDetails;
  status: 'Confirmed' | 'Processing' | 'Manifested' | 'Shipped' | 'In Transit' | 'Out for Delivery' | 'Delivered' | 'Cancelled';
  estimatedDelivery: string;
  giftWrapped?: boolean;
  giftMessage?: string;
  // Delhivery Logistics Integration Fields
  awbNumber?: string;
  delhiveryStatus?: string;
  delhiveryStatusDetails?: string;
  delhiveryPickupLocation?: string;
  delhiveryShipmentCreatedAt?: string;
  delhiveryTrackingUrl?: string;
  delhiveryError?: string;
  delhiveryServiceable?: boolean;
  emailConfirmationSent?: boolean;
  emailSentTo?: string;
  emailSentAt?: string;
  couponCode?: string;
}

export interface CouponCode {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  description?: string;
  isActive: boolean;
  usageCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface DelhiveryPincodeResponse {
  success: boolean;
  serviceable: boolean;
  pincode: string;
  district?: string;
  city?: string;
  state?: string;
  prepaidAvailable?: boolean;
  codAvailable?: boolean;
  isOda?: boolean;
  message?: string;
  raw?: any;
}

export interface DelhiveryRateResponse {
  success: boolean;
  chargeableWeightGrams?: number;
  shippingCharge: number;
  grossAmount?: number;
  taxAmount?: number;
  isComplimentary?: boolean;
  message?: string;
}

export interface DelhiveryShipmentResponse {
  success: boolean;
  awbNumber?: string;
  orderId: string;
  pickupLocation: string;
  status: string;
  message: string;
  packagesCount?: number;
  raw?: any;
  error?: string;
  warehouseMissing?: boolean;
  warehouseVerified?: boolean;
  insufficientBalance?: boolean;
  attemptedLocations?: string[];
}

export interface DelhiveryScanEvent {
  scanDateTime: string;
  scanType: string;
  scan: string;
  location: string;
  instructions?: string;
}

export interface DelhiveryTrackingResponse {
  success: boolean;
  awbNumber?: string;
  orderId?: string;
  currentStatus: string;
  statusType?: string;
  statusLocation?: string;
  statusDateTime?: string;
  statusInstructions?: string;
  expectedDelivery?: string;
  pickupDate?: string;
  origin?: string;
  destination?: string;
  scans: DelhiveryScanEvent[];
  raw?: any;
  error?: string;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  isLoggedIn: boolean;
  savedAddresses: ShippingDetails[];
  wishlistIds: string[];
  orders: Order[];
}

export interface CustomerInboxMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  source: 'contact_support' | 'feedback';
  createdAt: string;
  read: boolean;
  replied?: boolean;
}

export type CustomerLeadSource = 'order_checkout' | 'account_login' | 'newsletter_vip' | 'contact_inquiry' | 'manual_admin';

export interface CustomerLead {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: CustomerLeadSource;
  optedInOffers: boolean;
  totalOrders: number;
  totalSpent: number;
  city?: string;
  state?: string;
  pincode?: string;
  notes?: string;
  tags?: string[];
  createdAt: string;
  lastActiveAt: string;
}

export interface SiteVisitorStats {
  totalVisits: number;
  uniqueVisitors: number;
  todayVisits: number;
  lastVisitAt: string;
  lastVisitDate?: string;
  deviceCounts?: {
    mobile: number;
    desktop: number;
    tablet: number;
  };
  recentVisits?: {
    id: string;
    timestamp: string;
    device: 'Mobile' | 'Desktop' | 'Tablet';
    page: string;
    referrer?: string;
  }[];
}

export type AccountingDateFilterOption = 'today' | 'yesterday' | 'this_week' | 'last_week' | 'this_month' | 'last_month' | 'this_quarter' | 'this_year' | 'custom';

export type ExpenseCategory = 
  | 'Packaging' 
  | 'Fragrance Oils' 
  | 'Bottles & Caps' 
  | 'Shipping & Logistics' 
  | 'Marketing & Ads' 
  | 'Rent & Utilities' 
  | 'Salaries & Labor' 
  | 'Software & Tech' 
  | 'Taxes & Compliance' 
  | 'Office & Misc' 
  | string;

export type IncomeCategory = 
  | 'Product Sales' 
  | 'Custom Fragrance' 
  | 'Wholesale' 
  | 'Consultation' 
  | 'Shipping Fees' 
  | 'Other Income' 
  | string;

export type PaymentMethodType = 
  | 'Razorpay' 
  | 'Bank Transfer' 
  | 'Cash' 
  | 'UPI' 
  | 'Card' 
  | 'Other' 
  | string;

export interface FinancialAccount {
  id: string;
  name: string;
  type: 'bank' | 'cash' | 'razorpay' | 'upi' | 'other';
  bankName?: string;
  accountNumber?: string;
  openingBalance: number;
  currentBalance: number;
  totalMoneyIn?: number;
  totalMoneyOut?: number;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AccountingTransaction {
  id: string;
  date: string;
  type: 'sale' | 'expense' | 'refund' | 'transfer';
  amount: number;
  description: string;
  category?: string;
  accountId?: string;
  accountName?: string;
  orderId?: string;
  customerName?: string;
  supplier?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  cogs?: number;
  referenceNumber?: string;
  notes?: string;
  createdAt?: string;
}

export interface ExpenseItem {
  id: string;
  date: string;
  description: string;
  category: ExpenseCategory;
  supplier: string;
  amount: number;
  paymentMethod: PaymentMethodType;
  accountId: string;
  accountName: string;
  referenceNumber?: string;
  notes?: string;
  createdAt?: string;
}

export interface AccountTransfer {
  id: string;
  date: string;
  fromAccountId: string;
  fromAccountName: string;
  toAccountId: string;
  toAccountName: string;
  amount: number;
  referenceNumber?: string;
  notes?: string;
  createdAt?: string;
}
