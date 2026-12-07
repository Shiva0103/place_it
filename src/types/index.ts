export type CategoryType = 
  | 'all'
  | 'medicine'
  | 'functions'
  | 'groceries'
  | 'electronics'
  | 'hardware'
  | 'food'
  | 'fashion';

export type UserRole = 'customer' | 'store_owner' | 'delivery_agent' | 'super_admin';

export interface User {
  id: string;
  name: string;
  email: string; // Authenticated Gmail / Email
  phone: string; // Mobile number
  role: UserRole;
  // NOTE: Confidential passwords are NEVER stored on User objects or in public DB tables.
  assignedShopId?: string; // For store_owner: links to their specific shop
  vehicleType?: 'bike' | 'scooter' | 'load_auto' | 'mini_truck'; // For delivery_agent
  vehicleNumber?: string;
  address?: string; // Basic non-confidential address
  area?: string;
  city?: string;
  pincode?: string;
  coordinates?: [number, number]; // [lat, lng]
  isVerified?: boolean;
  isActive?: boolean;
  avatarUrl?: string;
  createdAt: string;
}

export interface PlatformSettings {
  appName: string;
  tagline: string;
  supportPhone: string;
  supportWhatsapp: string;
  supportEmail: string;
  defaultCity: string;
  bannerNotice: string;
  googleMapsApiKey?: string;
}

export interface ShopItem {
  id: string;
  name: string;
  price?: number;
  unit?: string;
  description?: string;
  inStock?: boolean;
}

export interface Shop {
  id: string;
  name: string;
  category: CategoryType;
  categoryLabel: string;
  rating: number;
  reviewCount: number;
  address: string;
  area: string;
  city: string;
  pincode?: string;
  landmark?: string;
  distanceKm?: number;
  coordinates: [number, number]; // [lat, lng]
  phone: string;
  whatsappNumber: string; // e.g. "919876543210" without symbols
  isVerified: boolean;
  bannerImage: string;
  openTime: string;
  closeTime: string;
  isOpen: boolean;
  description: string;
  specialities: string[];
  sampleCatalog: ShopItem[];
  minDeliveryTimeMins: number;
  
  // Ownership & Admin metadata
  ownerId?: string; // Links to store owner user ID
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  isActive: boolean;
}

export interface StoreUpdatePayload {
  name?: string;
  category?: CategoryType;
  categoryLabel?: string;
  address?: string;
  area?: string;
  city?: string;
  pincode?: string;
  landmark?: string;
  coordinates?: [number, number];
  phone?: string;
  whatsappNumber?: string;
  openTime?: string;
  closeTime?: string;
  isOpen?: boolean;
  description?: string;
  specialities?: string[];
  bannerImage?: string;
  ownerId?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  isVerified?: boolean;
  isActive?: boolean;
}

export type OrderStatus =
  | 'inquiry_sent'         // WhatsApp inquiry clicked / initiated
  | 'pending_vendor_accept'// Order placed in app / sent to shopkeeper
  | 'accepted_by_vendor'   // Shopkeeper confirmed order items & packed
  | 'delivery_assigned'    // Delivery partner accepted job
  | 'out_for_delivery'     // Delivery partner picked up parcel from shop, en route to customer
  | 'delivered'            // Successfully delivered to customer
  | 'cancelled';

export type ParcelType =
  | 'medicine'
  | 'documents'
  | 'small_packet'
  | 'grocery_bag'
  | 'big_box'
  | 'event_equipment'
  | 'catering_vessels'
  | 'custom_load';

export interface OrderTimelineItem {
  status: OrderStatus;
  label: string;
  time: string;
  note: string;
}

export interface OrderItem {
  name: string;
  quantity: number | string;
  price?: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  updatedAt: string;
  
  // Customer info
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress: string;
  customerArea: string;
  customerCoordinates: [number, number];
  
  // Shop info
  shopId: string;
  shopName: string;
  shopPhone: string;
  shopWhatsapp: string;
  shopAddress: string;
  shopCoordinates: [number, number];
  
  // Items & Parcel
  itemsText: string;
  itemsList: OrderItem[];
  parcelType: ParcelType;
  parcelWeightEstimateKg: number;
  deliveryNotes?: string;
  
  // Pricing placeholder (ready for custom formula)
  estimatedDeliveryFee: number;
  itemSubtotal?: number;
  
  // Delivery Partner Info
  deliveryPartnerId?: string;
  deliveryPartnerName?: string;
  deliveryPartnerPhone?: string;
  
  // Status & Timeline
  status: OrderStatus;
  timeline: OrderTimelineItem[];
}

export interface UserLocation {
  id?: string;
  name: string;
  address: string;
  area: string;
  city: string;
  pincode?: string;
  landmark?: string;
  lat: number;
  lng: number;
}
