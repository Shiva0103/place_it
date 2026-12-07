import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Shop, Order, User, UserRole, UserLocation, PlatformSettings } from '../types';

export interface CloudDiagnostics {
  reachable: boolean;
  connected: boolean;
  message: string;
  tables: {
    shops: 'ok' | 'missing' | 'error';
    orders: 'ok' | 'missing' | 'error';
    profiles: 'ok' | 'missing' | 'error';
    service_areas: 'ok' | 'missing' | 'error';
    platform_settings: 'ok' | 'missing' | 'error';
  };
  dnsBlockedHint?: boolean;
}

export const PICKIT_SUPABASE_SCHEMA_SQL = `-- PICKIT SUPABASE SCHEMA (Idempotent / Safe to Re-Run)
create extension if not exists "uuid-ossp";

create table if not exists public.shops (
  id text primary key,
  name text not null,
  category text not null,
  category_label text,
  rating numeric default 5.0,
  review_count integer default 0,
  address text not null,
  area text,
  city text default 'Bengaluru',
  pincode text,
  landmark text,
  lat double precision not null,
  lng double precision not null,
  phone text not null,
  whatsapp_number text not null,
  is_verified boolean default true,
  is_active boolean default true,
  banner_image text,
  open_time text default '08:00',
  close_time text default '22:00',
  is_open boolean default true,
  description text,
  specialities jsonb default '[]'::jsonb,
  sample_catalog jsonb default '[]'::jsonb,
  min_delivery_time_mins integer default 30,
  owner_id text,
  owner_name text,
  owner_email text,
  owner_phone text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.shops add column if not exists pincode text;
alter table public.shops add column if not exists landmark text;
alter table public.shops add column if not exists min_delivery_time_mins integer default 30;

create table if not exists public.orders (
  id text primary key,
  order_number text not null,
  customer_id text,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  customer_address text not null,
  customer_area text default 'Indiranagar',
  customer_lat double precision not null,
  customer_lng double precision not null,
  shop_id text references public.shops(id) on delete set null,
  shop_name text not null,
  shop_phone text not null,
  shop_whatsapp text not null,
  shop_address text not null,
  shop_lat double precision not null,
  shop_lng double precision not null,
  items_text text not null,
  items_list jsonb default '[]'::jsonb,
  parcel_type text default 'small_packet',
  parcel_weight_kg numeric default 1.0,
  estimated_delivery_fee numeric default 50.0,
  delivery_notes text,
  delivery_partner_id text,
  delivery_partner_name text,
  delivery_partner_phone text,
  status text not null default 'pending_vendor_accept',
  timeline jsonb default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.orders add column if not exists customer_area text default 'Indiranagar';

create table if not exists public.profiles (
  id text primary key,
  name text not null,
  email text unique not null,
  phone text not null,
  role text not null check (role in ('customer', 'store_owner', 'delivery_agent')),
  assigned_shop_id text,
  vehicle_type text,
  vehicle_number text,
  address text,
  area text,
  city text,
  pincode text,
  lat double precision,
  lng double precision,
  is_verified boolean default true,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.profiles add column if not exists address text;
alter table public.profiles add column if not exists area text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists pincode text;
alter table public.profiles add column if not exists lat double precision;
alter table public.profiles add column if not exists lng double precision;
alter table public.profiles add column if not exists is_verified boolean default true;
alter table public.profiles add column if not exists is_active boolean default true;

create table if not exists public.service_areas (
  id text primary key,
  name text not null,
  address text not null,
  area text not null,
  city text default 'Bengaluru',
  pincode text,
  lat double precision not null,
  lng double precision not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.platform_settings (
  id text primary key default 'default',
  app_name text default 'PickIt',
  tagline text,
  support_phone text,
  support_whatsapp text,
  support_email text,
  default_city text default 'Bengaluru',
  banner_notice text,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.shops; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.orders; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.profiles; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.service_areas; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.platform_settings; exception when duplicate_object then null; end;
  end if;
end $$;

alter table public.shops enable row level security;
alter table public.orders enable row level security;
alter table public.profiles enable row level security;
alter table public.service_areas enable row level security;
alter table public.platform_settings enable row level security;

drop policy if exists "Public shops are viewable by everyone" on public.shops;
drop policy if exists "Enable all access for shops" on public.shops;
create policy "Enable all access for shops" on public.shops for all using (true) with check (true);
drop policy if exists "Enable all access for orders" on public.orders;
create policy "Enable all access for orders" on public.orders for all using (true) with check (true);
drop policy if exists "Enable all access for profiles" on public.profiles;
create policy "Enable all access for profiles" on public.profiles for all using (true) with check (true);
drop policy if exists "Enable all access for service_areas" on public.service_areas;
create policy "Enable all access for service_areas" on public.service_areas for all using (true) with check (true);
drop policy if exists "Enable all access for platform_settings" on public.platform_settings;
create policy "Enable all access for platform_settings" on public.platform_settings for all using (true) with check (true);`;

const DEFAULT_SUPABASE_URL = 'https://hlprzqdnhlkifqcxkrfh.supabase.co';
const DEFAULT_SUPABASE_KEY = 'sb_publishable_x0xzrzhv3_VGFPQAqZjaaw_ep2Yr3-m';

// Read from localStorage override, env, or default configured project credentials
const getCredentials = () => {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL;
  const envKey =
    import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const storedUrl = typeof window !== 'undefined' ? localStorage.getItem('pickit_supabase_url') : null;
  const storedKey =
    typeof window !== 'undefined' ? localStorage.getItem('pickit_supabase_anon_key') : null;

  const url = (storedUrl || envUrl || DEFAULT_SUPABASE_URL).trim();
  const key = (storedKey || envKey || DEFAULT_SUPABASE_KEY).trim();

  return {
    url,
    key,
    isValid: Boolean(url && key && url.startsWith('http') && !url.includes('your-project'))
  };
};

let currentClient: SupabaseClient | null = null;
let currentClientSignature = '';

export const getSupabaseClient = (): SupabaseClient | null => {
  const { url, key, isValid } = getCredentials();
  if (!isValid) return null;

  const sig = `${url}::${key}`;
  if (!currentClient || currentClientSignature !== sig) {
    currentClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    });
    currentClientSignature = sig;
  }
  return currentClient;
};

export const isCloudConnected = (): boolean => {
  return getCredentials().isValid;
};

export const setCustomSupabaseCredentials = (url: string, key: string) => {
  if (typeof window === 'undefined') return;
  if (url && key) {
    const cleanUrl = url.trim();
    const cleanKey = key.trim();
    localStorage.setItem('pickit_supabase_url', cleanUrl);
    localStorage.setItem('pickit_supabase_anon_key', cleanKey);
    currentClient = createClient(cleanUrl, cleanKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    });
    currentClientSignature = `${cleanUrl}::${cleanKey}`;
  } else {
    localStorage.removeItem('pickit_supabase_url');
    localStorage.removeItem('pickit_supabase_anon_key');
    currentClient = null;
    currentClientSignature = '';
  }
};

export const getStoredCredentials = () => {
  if (typeof window === 'undefined') {
    return {
      url: import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL,
      key: import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY
    };
  }
  return {
    url:
      localStorage.getItem('pickit_supabase_url') ||
      import.meta.env.VITE_SUPABASE_URL ||
      import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
      DEFAULT_SUPABASE_URL,
    key:
      localStorage.getItem('pickit_supabase_anon_key') ||
      import.meta.env.VITE_SUPABASE_ANON_KEY ||
      import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      DEFAULT_SUPABASE_KEY
  };
};

export const mapDbOrderToOrder = (row: any): Order => {
  return {
    id: row.id,
    orderNumber: row.order_number,
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerEmail: row.customer_email,
    customerAddress: row.customer_address,
    customerArea: row.customer_area || 'Indiranagar',
    customerCoordinates: [row.customer_lat, row.customer_lng],
    shopId: row.shop_id,
    shopName: row.shop_name,
    shopPhone: row.shop_phone,
    shopWhatsapp: row.shop_whatsapp,
    shopAddress: row.shop_address,
    shopCoordinates: [row.shop_lat, row.shop_lng],
    itemsText: row.items_text,
    itemsList: Array.isArray(row.items_list) ? row.items_list : [],
    parcelType: row.parcel_type || 'small_packet',
    parcelWeightEstimateKg: Number(row.parcel_weight_kg) || 1.0,
    deliveryNotes: row.delivery_notes,
    estimatedDeliveryFee: Number(row.estimated_delivery_fee) || 45,
    deliveryPartnerId: row.delivery_partner_id,
    deliveryPartnerName: row.delivery_partner_name,
    deliveryPartnerPhone: row.delivery_partner_phone,
    status: row.status,
    timeline: Array.isArray(row.timeline) ? row.timeline : []
  };
};

export const mapDbShopToShop = (row: any): Shop => {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    categoryLabel: row.category_label || row.category,
    rating: Number(row.rating) || 5.0,
    reviewCount: Number(row.review_count) || 0,
    address: row.address,
    area: row.area || 'Central',
    city: row.city || 'Bengaluru',
    pincode: row.pincode || undefined,
    landmark: row.landmark || undefined,
    coordinates: [row.lat, row.lng],
    phone: row.phone,
    whatsappNumber: row.whatsapp_number,
    isVerified: row.is_verified ?? true,
    isActive: row.is_active ?? true,
    bannerImage:
      row.banner_image ||
      'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=700&q=80',
    openTime: row.open_time || '08:00',
    closeTime: row.close_time || '22:00',
    isOpen: row.is_open ?? true,
    description: row.description || '',
    specialities: Array.isArray(row.specialities) ? row.specialities : [],
    sampleCatalog: Array.isArray(row.sample_catalog) ? row.sample_catalog : [],
    minDeliveryTimeMins: Number(row.min_delivery_time_mins) || 30,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    ownerPhone: row.owner_phone
  };
};

export const mapDbProfileToUser = (row: any): User => {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role as UserRole,
    assignedShopId: row.assigned_shop_id || undefined,
    vehicleType: row.vehicle_type || undefined,
    vehicleNumber: row.vehicle_number || undefined,
    address: row.address || undefined,
    area: row.area || undefined,
    city: row.city || undefined,
    pincode: row.pincode || undefined,
    coordinates:
      row.lat !== null && row.lat !== undefined && row.lng !== null && row.lng !== undefined
        ? [Number(row.lat), Number(row.lng)]
        : undefined,
    isVerified: row.is_verified ?? true,
    isActive: row.is_active ?? true,
    createdAt: row.created_at || new Date().toISOString()
  };
};

function shopToDbRow(shop: Shop) {
  return {
    id: shop.id,
    name: shop.name,
    category: shop.category,
    category_label: shop.categoryLabel,
    rating: shop.rating,
    review_count: shop.reviewCount,
    address: shop.address,
    area: shop.area,
    city: shop.city,
    pincode: shop.pincode || null,
    landmark: shop.landmark || null,
    lat: shop.coordinates[0],
    lng: shop.coordinates[1],
    phone: shop.phone,
    whatsapp_number: shop.whatsappNumber,
    is_verified: shop.isVerified,
    is_active: shop.isActive,
    banner_image: shop.bannerImage,
    open_time: shop.openTime,
    close_time: shop.closeTime,
    is_open: shop.isOpen,
    description: shop.description,
    specialities: shop.specialities,
    sample_catalog: shop.sampleCatalog,
    min_delivery_time_mins: shop.minDeliveryTimeMins || 30,
    owner_id: shop.ownerId || null,
    owner_name: shop.ownerName || null,
    owner_email: shop.ownerEmail || null,
    owner_phone: shop.ownerPhone || null
  };
}

function orderToDbRow(order: Order) {
  return {
    id: order.id,
    order_number: order.orderNumber,
    customer_id: order.customerId || null,
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    customer_email: order.customerEmail || null,
    customer_address: order.customerAddress,
    customer_area: order.customerArea || 'Indiranagar',
    customer_lat: order.customerCoordinates[0],
    customer_lng: order.customerCoordinates[1],
    shop_id: order.shopId || null,
    shop_name: order.shopName,
    shop_phone: order.shopPhone,
    shop_whatsapp: order.shopWhatsapp,
    shop_address: order.shopAddress,
    shop_lat: order.shopCoordinates[0],
    shop_lng: order.shopCoordinates[1],
    items_text: order.itemsText,
    items_list: order.itemsList,
    parcel_type: order.parcelType,
    parcel_weight_kg: order.parcelWeightEstimateKg,
    estimated_delivery_fee: order.estimatedDeliveryFee,
    delivery_notes: order.deliveryNotes || null,
    delivery_partner_id: order.deliveryPartnerId || null,
    delivery_partner_name: order.deliveryPartnerName || null,
    delivery_partner_phone: order.deliveryPartnerPhone || null,
    status: order.status,
    timeline: order.timeline,
    updated_at: new Date().toISOString()
  };
}

function profileToDbRow(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    assigned_shop_id: user.assignedShopId || null,
    vehicle_type: user.vehicleType || null,
    vehicle_number: user.vehicleNumber || null,
    address: user.address || null,
    area: user.area || null,
    city: user.city || null,
    pincode: user.pincode || null,
    lat: user.coordinates ? user.coordinates[0] : null,
    lng: user.coordinates ? user.coordinates[1] : null,
    is_verified: user.isVerified ?? true,
    is_active: user.isActive ?? true
  };
}

/**
 * Supabase Authenticated Login & Registration
 */
export const CloudAuth = {
  async registerUser(params: {
    email: string;
    phone: string;
    name: string;
    password: string;
    role: UserRole;
    assignedShopId?: string;
    vehicleType?: string;
    vehicleNumber?: string;
    address?: string;
    area?: string;
    city?: string;
    pincode?: string;
    coordinates?: [number, number];
  }): Promise<{ success: boolean; user?: User; error?: string }> {
    const client = getSupabaseClient();
    if (!client) {
      return { success: false, error: 'Cloud database not connected.' };
    }
    if (params.role === 'super_admin') {
      return { success: false, error: 'Super Admin cannot be registered via public database.' };
    }

    try {
      const { data: authData, error: authError } = await client.auth.signUp({
        email: params.email,
        password: params.password,
        options: {
          data: {
            name: params.name,
            phone: params.phone,
            role: params.role,
            assigned_shop_id: params.assignedShopId,
            vehicle_type: params.vehicleType,
            vehicle_number: params.vehicleNumber
          }
        }
      });

      if (authError) {
        return { success: false, error: authError.message };
      }

      const userId = authData.user?.id || `usr-${Date.now()}`;
      const user: User = {
        id: userId,
        name: params.name,
        email: params.email,
        phone: params.phone,
        role: params.role,
        assignedShopId: params.assignedShopId,
        vehicleType: params.vehicleType as any,
        vehicleNumber: params.vehicleNumber,
        address: params.address,
        area: params.area,
        city: params.city,
        pincode: params.pincode,
        coordinates: params.coordinates,
        isVerified: true,
        isActive: true,
        createdAt: new Date().toISOString()
      };

      try {
        await client.from('profiles').upsert(profileToDbRow(user));
      } catch {
        // Table may still be pending creation
      }

      return { success: true, user };
    } catch (err: any) {
      return { success: false, error: err.message || 'Registration failed' };
    }
  },

  async loginUser(email: string, password: string): Promise<{ success: boolean; user?: User; error?: string }> {
    const client = getSupabaseClient();
    if (!client) {
      return { success: false, error: 'Cloud database not connected.' };
    }

    try {
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (!data.user) {
        return { success: false, error: 'User not found in Supabase Auth.' };
      }

      const meta = data.user.user_metadata || {};
      if (meta.role === 'super_admin') {
        return { success: false, error: 'Super Admin authentication does not use cloud DB auth.' };
      }

      // Hydrate latest non-confidential profile info (including Admin edits)
      let profileRow: User | null = null;
      try {
        const { data: prof } = await client
          .from('profiles')
          .select('*')
          .or(`id.eq.${data.user.id},email.eq.${data.user.email || email}`)
          .limit(1)
          .maybeSingle();
        if (prof && prof.role !== 'super_admin') {
          profileRow = mapDbProfileToUser(prof);
        }
      } catch {
        // fallback to auth metadata
      }

      if (profileRow && profileRow.isActive === false) {
        await client.auth.signOut();
        return {
          success: false,
          error: 'Your account has been suspended by the Super Admin.'
        };
      }

      const user: User = {
        id: profileRow?.id || data.user.id,
        name: profileRow?.name || meta.name || data.user.email?.split('@')[0] || 'User',
        email: profileRow?.email || data.user.email || email,
        phone: profileRow?.phone || meta.phone || '',
        role: profileRow?.role || (meta.role as UserRole) || 'customer',
        assignedShopId: profileRow?.assignedShopId || meta.assigned_shop_id,
        vehicleType: profileRow?.vehicleType || meta.vehicle_type,
        vehicleNumber: profileRow?.vehicleNumber || meta.vehicle_number,
        address: profileRow?.address,
        area: profileRow?.area,
        city: profileRow?.city,
        pincode: profileRow?.pincode,
        coordinates: profileRow?.coordinates,
        isVerified: profileRow?.isVerified ?? true,
        isActive: profileRow?.isActive ?? true,
        createdAt: profileRow?.createdAt || data.user.created_at
      };

      return { success: true, user };
    } catch (err: any) {
      return { success: false, error: err.message || 'Login failed' };
    }
  },

  async logout(): Promise<void> {
    const client = getSupabaseClient();
    if (client) {
      try {
        await client.auth.signOut();
      } catch {
        // ignore logout cleanup errors
      }
    }
  }
};

/**
 * Cloud Realtime Data Service
 */
export const CloudService = {
  async getDiagnostics(customUrl?: string, customKey?: string): Promise<CloudDiagnostics> {
    const creds =
      customUrl && customKey
        ? { url: customUrl.trim(), key: customKey.trim(), isValid: true }
        : getCredentials();

    const emptyTables: CloudDiagnostics['tables'] = {
      shops: 'error',
      orders: 'error',
      profiles: 'error',
      service_areas: 'error',
      platform_settings: 'error'
    };

    if (!creds.isValid) {
      return {
        reachable: false,
        connected: false,
        message: 'Supabase URL or publishable key not configured.',
        tables: emptyTables
      };
    }

    try {
      const testClient = createClient(creds.url, creds.key);
      const tableNames: (keyof CloudDiagnostics['tables'])[] = [
        'shops',
        'orders',
        'profiles',
        'service_areas',
        'platform_settings'
      ];

      const results = await Promise.all(
        tableNames.map(async (tbl) => {
          const { error } = await testClient.from(tbl).select('id', { count: 'exact', head: true });
          if (!error || error.code === 'PGRST116') return 'ok' as const;
          if (
            error.code === '42P01' ||
            error.code === 'PGRST205' ||
            error.message?.toLowerCase().includes('could not find the table') ||
            error.message?.toLowerCase().includes('does not exist')
          ) {
            return 'missing' as const;
          }
          return 'error' as const;
        })
      );

      const tables: CloudDiagnostics['tables'] = {
        shops: results[0],
        orders: results[1],
        profiles: results[2],
        service_areas: results[3],
        platform_settings: results[4]
      };

      const coreOk = tables.shops === 'ok' && tables.orders === 'ok' && tables.profiles === 'ok';
      if (coreOk) {
        return {
          reachable: true,
          connected: true,
          message: 'Connected! Supabase Realtime tables are live and verified.',
          tables
        };
      }

      const missingList = tableNames.filter((t, i) => results[i] === 'missing');
      if (missingList.length > 0) {
        return {
          reachable: true,
          connected: false,
          message: `Supabase project reachable, but tables missing (${missingList.join(', ')}). Run the SQL Schema in Supabase SQL Editor.`,
          tables
        };
      }

      return {
        reachable: true,
        connected: false,
        message: 'Supabase project responded with an API/RLS error. Check your anon/publishable key and SQL policies.',
        tables
      };
    } catch (err: any) {
      const msg = err?.message || 'Network request failed';
      return {
        reachable: false,
        connected: false,
        message: msg,
        tables: emptyTables,
        dnsBlockedHint: msg.toLowerCase().includes('fetch') || msg.toLowerCase().includes('network')
      };
    }
  },

  async testConnection(url: string, key: string): Promise<{ success: boolean; message: string; diagnostics?: CloudDiagnostics }> {
    const diag = await this.getDiagnostics(url, key);
    return {
      success: diag.connected,
      message: diag.message,
      diagnostics: diag
    };
  },

  async verifyLiveConnection(): Promise<{ connected: boolean; reason?: string }> {
    const diag = await this.getDiagnostics();
    return {
      connected: diag.connected,
      reason: diag.connected ? undefined : diag.message
    };
  },

  async fetchShops(): Promise<Shop[] | null> {
    const client = getSupabaseClient();
    if (!client) return null;
    try {
      const { data, error } = await client
        .from('shops')
        .select('*')
        .order('created_at', { ascending: false });
      if (error || !data) return null;
      return data.map(mapDbShopToShop);
    } catch {
      return null;
    }
  },

  async upsertShop(shop: Shop): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client) return false;
    try {
      const { error } = await client.from('shops').upsert(shopToDbRow(shop));
      return !error;
    } catch {
      return false;
    }
  },

  async deleteShop(shopId: string): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client) return false;
    try {
      const { error } = await client.from('shops').delete().eq('id', shopId);
      return !error;
    } catch {
      return false;
    }
  },

  async fetchOrders(): Promise<Order[] | null> {
    const client = getSupabaseClient();
    if (!client) return null;
    try {
      const { data, error } = await client
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      if (error || !data) return null;
      return data.map(mapDbOrderToOrder);
    } catch {
      return null;
    }
  },

  async upsertOrder(order: Order): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client) return false;
    try {
      const { error } = await client.from('orders').upsert(orderToDbRow(order));
      return !error;
    } catch {
      return false;
    }
  },

  async fetchProfiles(): Promise<User[] | null> {
    const client = getSupabaseClient();
    if (!client) return null;
    try {
      const { data, error } = await client
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error || !data) return null;
      return data.filter((row: any) => row.role !== 'super_admin').map(mapDbProfileToUser);
    } catch {
      return null;
    }
  },

  async upsertProfile(user: User): Promise<boolean> {
    // Super Admin credentials/profile are never synced to public DB tables
    if (user.role === 'super_admin') return false;
    const client = getSupabaseClient();
    if (!client) return false;
    try {
      const { error } = await client.from('profiles').upsert(profileToDbRow(user));
      return !error;
    } catch {
      return false;
    }
  },

  async deleteProfile(userId: string): Promise<boolean> {
    if (userId === 'usr-admin-shiva' || userId === 'usr-admin-1') return false;
    const client = getSupabaseClient();
    if (!client) return false;
    try {
      const { error } = await client.from('profiles').delete().eq('id', userId);
      return !error;
    } catch {
      return false;
    }
  },

  async fetchServiceAreas(): Promise<UserLocation[] | null> {
    const client = getSupabaseClient();
    if (!client) return null;
    try {
      const { data, error } = await client
        .from('service_areas')
        .select('*')
        .order('created_at', { ascending: true });
      if (error || !data) return null;
      return data.map((r: any) => ({
        id: r.id,
        name: r.name,
        address: r.address,
        area: r.area,
        city: r.city || 'Bengaluru',
        pincode: r.pincode || undefined,
        lat: Number(r.lat),
        lng: Number(r.lng)
      }));
    } catch {
      return null;
    }
  },

  async upsertServiceArea(loc: UserLocation): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client) return false;
    try {
      const { error } = await client.from('service_areas').upsert({
        id: loc.id || `loc-${Date.now()}`,
        name: loc.name,
        address: loc.address,
        area: loc.area,
        city: loc.city || 'Bengaluru',
        pincode: loc.pincode || null,
        lat: loc.lat,
        lng: loc.lng
      });
      return !error;
    } catch {
      return false;
    }
  },

  async deleteServiceArea(locId: string): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client) return false;
    try {
      const { error } = await client.from('service_areas').delete().eq('id', locId);
      return !error;
    } catch {
      return false;
    }
  },

  async fetchPlatformSettings(): Promise<Partial<PlatformSettings> | null> {
    const client = getSupabaseClient();
    if (!client) return null;
    try {
      const { data, error } = await client
        .from('platform_settings')
        .select('*')
        .eq('id', 'default')
        .maybeSingle();
      if (error || !data) return null;
      return {
        appName: data.app_name || 'PickIt',
        tagline: data.tagline || undefined,
        supportPhone: data.support_phone || undefined,
        supportWhatsapp: data.support_whatsapp || undefined,
        supportEmail: data.support_email || undefined,
        defaultCity: data.default_city || undefined,
        bannerNotice: data.banner_notice ?? undefined
      };
    } catch {
      return null;
    }
  },

  async upsertPlatformSettings(settings: PlatformSettings): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client) return false;
    try {
      // Never sync optional Google Maps API key to public settings table
      const { error } = await client.from('platform_settings').upsert({
        id: 'default',
        app_name: settings.appName,
        tagline: settings.tagline,
        support_phone: settings.supportPhone,
        support_whatsapp: settings.supportWhatsapp,
        support_email: settings.supportEmail,
        default_city: settings.defaultCity,
        banner_notice: settings.bannerNotice,
        updated_at: new Date().toISOString()
      });
      return !error;
    } catch {
      return false;
    }
  },

  async syncAllLocalData(payload: {
    shops: Shop[];
    orders: Order[];
    users: User[];
    serviceAreas?: UserLocation[];
    platformSettings?: PlatformSettings;
  }): Promise<{ success: boolean; syncedCounts: { shops: number; orders: number; profiles: number } }> {
    const client = getSupabaseClient();
    if (!client) {
      return { success: false, syncedCounts: { shops: 0, orders: 0, profiles: 0 } };
    }

    try {
      let shopCount = 0;
      let orderCount = 0;
      let profileCount = 0;

      if (payload.shops.length > 0) {
        const { error } = await client.from('shops').upsert(payload.shops.map(shopToDbRow));
        if (!error) shopCount = payload.shops.length;
      }

      if (payload.orders.length > 0) {
        const { error } = await client.from('orders').upsert(payload.orders.map(orderToDbRow));
        if (!error) orderCount = payload.orders.length;
      }

      const nonAdmins = payload.users.filter((u) => u.role !== 'super_admin');
      if (nonAdmins.length > 0) {
        const { error } = await client.from('profiles').upsert(nonAdmins.map(profileToDbRow));
        if (!error) profileCount = nonAdmins.length;
      }

      if (payload.serviceAreas && payload.serviceAreas.length > 0) {
        await client.from('service_areas').upsert(
          payload.serviceAreas.map((loc, idx) => ({
            id: loc.id || `loc-${idx + 1}`,
            name: loc.name,
            address: loc.address,
            area: loc.area,
            city: loc.city || 'Bengaluru',
            pincode: loc.pincode || null,
            lat: loc.lat,
            lng: loc.lng
          }))
        );
      }

      if (payload.platformSettings) {
        await this.upsertPlatformSettings(payload.platformSettings);
      }

      return {
        success: true,
        syncedCounts: { shops: shopCount, orders: orderCount, profiles: profileCount }
      };
    } catch {
      return { success: false, syncedCounts: { shops: 0, orders: 0, profiles: 0 } };
    }
  },

  subscribeToRealtime(callbacks: {
    onOrderChange: (order: Order) => void;
    onOrderDelete?: (orderId: string) => void;
    onShopChange: (shop: Shop) => void;
    onShopDelete?: (shopId: string) => void;
    onProfileChange?: (user: User) => void;
    onProfileDelete?: (userId: string) => void;
    onServiceAreaChange?: () => void;
    onPlatformSettingsChange?: (settings: Partial<PlatformSettings>) => void;
  }) {
    const client = getSupabaseClient();
    if (!client) return () => {};

    const ordersChannel = client
      .channel('public:orders:realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          if (payload.eventType === 'DELETE' && (payload.old as any)?.id) {
            callbacks.onOrderDelete?.((payload.old as any).id);
          } else if (payload.new && (payload.new as any).id) {
            callbacks.onOrderChange(mapDbOrderToOrder(payload.new));
          }
        }
      )
      .subscribe();

    const shopsChannel = client
      .channel('public:shops:realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shops' },
        (payload) => {
          if (payload.eventType === 'DELETE' && (payload.old as any)?.id) {
            callbacks.onShopDelete?.((payload.old as any).id);
          } else if (payload.new && (payload.new as any).id) {
            callbacks.onShopChange(mapDbShopToShop(payload.new));
          }
        }
      )
      .subscribe();

    const profilesChannel = client
      .channel('public:profiles:realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        (payload) => {
          if (payload.eventType === 'DELETE' && (payload.old as any)?.id) {
            callbacks.onProfileDelete?.((payload.old as any).id);
          } else if (payload.new && (payload.new as any).id && (payload.new as any).role !== 'super_admin') {
            callbacks.onProfileChange?.(mapDbProfileToUser(payload.new));
          }
        }
      )
      .subscribe();

    const metaChannel = client
      .channel('public:meta:realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_areas' }, () => {
        callbacks.onServiceAreaChange?.();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings' }, (payload) => {
        const row = payload.new as any;
        if (row && row.id === 'default') {
          callbacks.onPlatformSettingsChange?.({
            appName: row.app_name || 'PickIt',
            tagline: row.tagline || undefined,
            supportPhone: row.support_phone || undefined,
            supportWhatsapp: row.support_whatsapp || undefined,
            supportEmail: row.support_email || undefined,
            defaultCity: row.default_city || undefined,
            bannerNotice: row.banner_notice ?? undefined
          });
        }
      })
      .subscribe();

    return () => {
      client.removeChannel(ordersChannel);
      client.removeChannel(shopsChannel);
      client.removeChannel(profilesChannel);
      client.removeChannel(metaChannel);
    };
  }
};
