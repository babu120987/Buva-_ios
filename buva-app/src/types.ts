// Shapes returned by the BUVA API (backend/server.js, backend/commerce.js)

export type Product = {
  id: string;
  slug: string;
  sku: string;
  name: string;
  shortDescription: string | null;
  description: string | null;
  scentFamily: string;
  concentration: string | null;
  sizeMl: number | null;
  pricePaise: number;
  compareAtPricePaise: number | null;
  featured: boolean;
  categorySlug: string;
  categoryName: string;
  availableQuantity: number;
  imageUrl: string | null;
  imageAlt: string | null;
  averageRating: number;
  reviewCount: number;
  variantGroup: string | null;
  dealEndsAt: string | null;
  dealTitle: string | null;
};

export type Review = {
  id: string;
  rating: number;
  reviewText: string | null;
  createdAt: string;
  reviewerName: string;
};

export type ProductExtras = {
  images: { id: string; url: string; alt: string | null }[];
  variants: {
    id: string;
    slug: string;
    sizeMl: number | null;
    concentration: string | null;
    pricePaise: number;
    compareAtPricePaise: number | null;
    availableQuantity: number;
  }[];
  boughtTogether: Product[];
  similar: Product[];
  reviewSummary: { average: number; total: number; counts: Record<string, number> };
  deal: { title: string; endsAt: string; dealPricePaise: number; originalPricePaise: number } | null;
};

export type Category = { slug: string; name: string; description: string | null; productCount: number };

export type Banner = { id: string; title: string; subtitle: string | null; imageUrl: string | null; linkUrl: string | null };

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  scentFamily: string;
  concentration: string | null;
  sizeMl: number | null;
  pricePaise: number;
  quantity: number;
  availableQuantity: number;
  imageUrl: string | null;
  imageAlt: string | null;
  lineTotalPaise: number;
};

export type Cart = {
  sessionToken: string;
  expiresAt: string;
  items: CartItem[];
  itemCount: number;
  subtotalPaise: number;
  deliveryThresholdPaise: number;
  qualifiesForFreeDelivery: boolean;
};

export type Quote = {
  subtotalPaise: number;
  couponCode: string | null;
  couponDiscountPaise: number;
  couponError: string | null;
  comboTitle: string | null;
  comboDiscountPaise: number;
  comboNudge: { title: string; needed: number } | null;
  pointsBalance: number;
  maxRedeemablePoints: number;
  pointsRedeemed: number;
  pointsDiscountPaise: number;
  pointsToEarn: number;
  discountPaise: number;
  shippingPaise: number;
  freeShippingFromPaise: number;
  giftWrap: boolean;
  giftWrapPaise: number;
  giftWrapFeePaise: number;
  totalPaise: number;
  notes: string[];
};

export type StoreCoupon = {
  code: string;
  description: string | null;
  label: string;
  eligible: boolean;
  shortfallPaise: number;
  discountPaise: number;
};

export type Customer = { id: string; email: string; phone: string | null; fullName: string };

export type Address = {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  isDefault: boolean;
};

export type AccountOrder = {
  id: string;
  orderNumber: string;
  totalPaise: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  createdAt: string;
};

export type Account = {
  customer: Customer;
  addresses: Address[];
  orders: AccountOrder[];
};

export type CheckoutResult = {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    paymentMethod: "cod" | "razorpay";
    paymentStatus: string;
    email: string;
    phone: string;
    customerName: string;
    totalPaise: number;
  };
  payment: {
    provider: "razorpay";
    keyId: string;
    providerOrderId: string;
    amountPaise: number;
    currency: string;
  } | null;
};
