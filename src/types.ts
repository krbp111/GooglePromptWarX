export type UserRole = 'business_owner' | 'customer' | 'mall_admin' | 'staff' | 'platform_admin';

export type BusinessCategory =
  | 'barber_shop'
  | 'restaurant'
  | 'clothing_store'
  | 'automobile'
  | 'grocery'
  | 'electronics';

export type LanguageCode = 'en' | 'hi' | 'kn' | 'mr' | 'ta' | 'te' | 'bn' | 'gu' | 'ml';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  language: LanguageCode;
  phone: string;
  city: string;
  status: string;
}

export interface Business {
  id: number;
  owner_id: number | null;
  mall_id: number | null;
  mall_name: string | null;
  floor_number: number;
  shop_number: string;
  name: string;
  category: BusinessCategory;
  description: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  phone: string;
  opening_hours: string;
  logo_url: string;
  verified: number;
  subscription_plan: 'free' | 'growth' | 'enterprise';
  views_count: number;
  enquiry_count: number;
  avg_rating: number;
  review_count: number;
  distance_km?: number | null;
}

export interface Product {
  id: number;
  business_id: number;
  business_name?: string;
  business_category?: BusinessCategory;
  name: string;
  type: 'product' | 'service';
  description: string;
  price: number;
  discount_percent: number;
  stock: number;
  unit_or_duration: string;
  specs_json: string;
  views_count: number;
  active: number;
}

export interface Offer {
  id: number;
  business_id: number;
  business_name?: string;
  code: string;
  title: string;
  description: string;
  discount_percent: number;
  min_order: number;
  valid_until: string;
}

export interface MallFloor {
  floor: number;
  label: string;
  categories: string[];
}

export interface MallPromotion {
  id: number;
  mall_id: number;
  title: string;
  description: string;
  discount_text: string;
  valid_until: string;
}

export interface Mall {
  id: number;
  name: string;
  location: string;
  city: string;
  address: string;
  building_info: string;
  floors: MallFloor[];
  lat: number;
  lng: number;
  total_discovery_views: number;
  shops: Business[];
  promotions: MallPromotion[];
}

export interface Campaign {
  id: number;
  business_id: number;
  business_name?: string;
  title: string;
  product_name: string;
  target_audience: string;
  objective: string;
  discount_percent: number;
  duration: string;
  language: string;
  strategy: string;
  headline: string;
  caption: string;
  whatsapp_text: string;
  hashtags: string;
  poster_config_json: string;
  impressions: number;
  clicks: number;
  conversions: number;
  status: string;
}

export interface Review {
  id: number;
  business_id: number;
  business_name?: string;
  customer_name: string;
  rating: number;
  comment: string;
  owner_reply: string;
  status: string;
  created_at: string;
}

export interface OrderItem {
  productId: number;
  name: string;
  unitPrice: number;
  qty: number;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  business_id: number;
  business_name?: string;
  items: OrderItem[];
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  promo_code: string;
  delivery_info: string;
  payment_method: string;
  payment_status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUND_REQUESTED' | 'REFUNDED';
  order_status: string;
  transaction_ref: string;
  created_at: string;
  payment?: {
    merchant_transaction_id: string;
    provider_reference: string;
    mode_label: string;
    checksum_preview: string;
    verified_on_server: number;
    status: string;
  };
}

export interface CartItem {
  product: Product;
  business: Business;
  qty: number;
}

export type PortalId =
  | 'landing'
  | 'customer'
  | 'owner'
  | 'mall'
  | 'routex'
  | 'marketing'
  | 'staff'
  | 'admin'
  | 'analytics'
  | 'docs';
