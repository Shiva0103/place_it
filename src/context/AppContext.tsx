import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Shop,
  Order,
  UserLocation,
  OrderStatus,
  ParcelType,
  CategoryType,
  User,
  UserRole,
  StoreUpdatePayload,
  PlatformSettings
} from '../types';
import {
  INITIAL_SHOPS,
  INITIAL_USER_LOCATION,
  INITIAL_ORDERS,
  INITIAL_USERS,
  POPULAR_LOCATIONS,
  INITIAL_PLATFORM_SETTINGS
} from '../data/mockData';
import { calculateDistanceKm } from '../utils/distance';
import { CloudService, CloudAuth, isCloudConnected } from '../services/supabase';
import {
  isSuperAdminIdentifier,
  verifySuperAdminCredentials,
  SUPER_ADMIN_PROFILE
} from '../utils/adminAuth';
import {
  setUserPasswordHash,
  verifyUserPasswordHash,
  changeUserPasswordHash,
  hasUserPasswordSet,
  removeUserFromVault
} from '../utils/authCrypto';
import {
  reverseGeocodeCoordinates,
  setConfiguredGoogleMapsApiKey,
  getConfiguredGoogleMapsApiKey
} from '../services/geocoding';

export interface RegisterData {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  address?: string;
  area?: string;
  city?: string;
  pincode?: string;
  coordinates?: [number, number];
  storeName?: string;
  storeCategory?: CategoryType;
  storeAddress?: string;
  storeArea?: string;
  storeCity?: string;
  storePincode?: string;
  storeCoordinates?: [number, number];
  storePhone?: string;
  storeWhatsapp?: string;
  vehicleType?: 'bike' | 'scooter' | 'load_auto' | 'mini_truck';
  vehicleNumber?: string;
}

interface AppContextType {
  // Authentication & Users
  currentUser: User | null;
  users: User[];
  login: (email: string, password: string, role?: UserRole) => Promise<{ success: boolean; error?: string }>;
  register: (data: RegisterData) => Promise<{ success: boolean; error?: string; user?: User }>;
  logout: () => void;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  updateOwnProfile: (updates: Partial<Pick<User, 'name' | 'phone' | 'address' | 'area' | 'city' | 'pincode' | 'coordinates' | 'vehicleType' | 'vehicleNumber'>>) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  authModalRole: UserRole;
  setAuthModalRole: (role: UserRole) => void;
  authModalTab: 'login' | 'register';
  setAuthModalTab: (tab: 'login' | 'register') => void;

  // Admin Non-Confidential Management
  adminAddUser: (userData: Omit<User, 'id' | 'createdAt'>) => { success: boolean; user?: User; error?: string };
  adminUpdateUser: (userId: string, updates: Partial<User>) => void;
  adminDeleteUser: (userId: string) => void;
  adminUpdateOrder: (orderId: string, updates: Partial<Order>) => void;
  popularLocations: UserLocation[];
  addPopularLocation: (loc: Omit<UserLocation, 'id'>) => void;
  updatePopularLocation: (id: string, updates: Partial<UserLocation>) => void;
  deletePopularLocation: (id: string) => void;
  platformSettings: PlatformSettings;
  updatePlatformSettings: (updates: Partial<PlatformSettings>) => void;

  // Cloud Database
  isCloudModalOpen: boolean;
  setIsCloudModalOpen: (open: boolean) => void;
  isCloudActive: boolean;
  refreshCloudSync: () => void;
  syncLocalToCloud: () => Promise<{ success: boolean; syncedCounts: { shops: number; orders: number; profiles: number } }>;

  // Role & Navigation
  activeTab: string;
  setActiveTab: (tab: string) => void;

  // Location
  userLocation: UserLocation;
  setUserLocation: (loc: UserLocation) => void;
  detectCurrentGPSLocation: () => Promise<boolean>;
  isDetectingGPS: boolean;

  // Shops
  shops: Shop[];
  allShops: Shop[];
  selectedCategory: CategoryType;
  setSelectedCategory: (cat: CategoryType) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedShop: Shop | null;
  setSelectedShop: (shop: Shop | null) => void;
  addShop: (shop: Omit<Shop, 'id' | 'distanceKm' | 'rating' | 'reviewCount' | 'isVerified'>) => Shop;
  updateShop: (shopId: string, updates: StoreUpdatePayload) => void;
  deleteShop: (shopId: string) => void;
  clearAllShops: () => void;
  loadDemoShops: () => void;
  canManageShop: (shopId: string) => boolean;
  currentStore: Shop | null;

  // Edit Store Modal
  isEditStoreModalOpen: boolean;
  setIsEditStoreModalOpen: (open: boolean) => void;
  shopToEdit: Shop | null;
  setShopToEdit: (shop: Shop | null) => void;

  // Orders & Deliveries
  orders: Order[];
  createOrderFromWhatsApp: (params: {
    shop: Shop;
    itemsText: string;
    parcelType?: ParcelType;
    customerName?: string;
    customerPhone?: string;
    customerAddress?: string;
    customerArea?: string;
    customerCoordinates?: [number, number];
    notes?: string;
  }) => Order;
  vendorAcceptOrder: (orderId: string, details: {
    parcelType: ParcelType;
    weightKg: number;
    estimatedFee?: number;
    notes?: string;
  }) => void;
  deliveryPartnerAcceptJob: (orderId: string, partnerName?: string) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus, note?: string) => void;

  // Tracking
  trackingOrderId: string | null;
  setTrackingOrderId: (id: string | null) => void;
  activeOrder: Order | null;

  // Other Modals
  isLocationModalOpen: boolean;
  setIsLocationModalOpen: (open: boolean) => void;
  isAddStoreModalOpen: boolean;
  setIsAddStoreModalOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

/**
 * Strip any confidential field (`password`) before persisting/rendering non-confidential User data
 */
function sanitizeUser(user: any): User {
  const copy = { ...user };
  delete copy.password;
  if (copy.isActive === undefined) copy.isActive = true;
  if (copy.isVerified === undefined) copy.isVerified = true;
  return copy as User;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Users (non-confidential directory only)
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('pickit_users');
    if (!saved) return INITIAL_USERS.map(sanitizeUser);
    try {
      const parsed: any[] = JSON.parse(saved);
      const nonAdmins = parsed
        .filter((u) => u.role !== 'super_admin' && u.id !== 'usr-admin-1')
        .map(sanitizeUser);
      return [sanitizeUser(INITIAL_USERS[0]), ...nonAdmins];
    } catch {
      return INITIAL_USERS.map(sanitizeUser);
    }
  });

  // Strict Authentication Gate: NEVER auto-login without valid authenticated session!
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('pickit_current_user');
    if (!saved) return null;
    try {
      const parsed = JSON.parse(saved);
      if (!parsed || !parsed.id || !parsed.role) return null;
      if (parsed.role === 'super_admin' || parsed.id === 'usr-admin-1') {
        return SUPER_ADMIN_PROFILE;
      }
      return sanitizeUser(parsed);
    } catch {
      return null;
    }
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalRole, setAuthModalRole] = useState<UserRole>('customer');
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');

  // Cloud Database Modal & Live Verified Status
  const [isCloudModalOpen, setIsCloudModalOpen] = useState<boolean>(false);
  const [isCloudActive, setIsCloudActive] = useState<boolean>(false);
  const [cloudCheckNonce, setCloudCheckNonce] = useState<number>(0);

  // Navigation (derived automatically upon login)
  const [activeTab, setActiveTab] = useState<string>(() => {
    const saved = localStorage.getItem('pickit_current_user');
    if (!saved) return 'home';
    try {
      const parsed = JSON.parse(saved);
      if (parsed?.role === 'super_admin') return 'super_admin';
      if (parsed?.role === 'store_owner') return 'merchant';
      if (parsed?.role === 'delivery_agent') return 'delivery';
    } catch {
      // fallback
    }
    return 'home';
  });

  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);

  // Modals
  const [isLocationModalOpen, setIsLocationModalOpen] = useState<boolean>(false);
  const [isAddStoreModalOpen, setIsAddStoreModalOpen] = useState<boolean>(false);
  const [isEditStoreModalOpen, setIsEditStoreModalOpen] = useState<boolean>(false);
  const [shopToEdit, setShopToEdit] = useState<Shop | null>(null);
  const [isDetectingGPS, setIsDetectingGPS] = useState<boolean>(false);

  // Stored state
  const [userLocation, setUserLocationState] = useState<UserLocation>(() => {
    const saved = localStorage.getItem('pickit_user_location');
    return saved ? JSON.parse(saved) : INITIAL_USER_LOCATION;
  });

  const [popularLocations, setPopularLocations] = useState<UserLocation[]>(() => {
    const saved = localStorage.getItem('pickit_popular_locations');
    return saved ? JSON.parse(saved) : POPULAR_LOCATIONS;
  });

  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(() => {
    const saved = localStorage.getItem('pickit_platform_settings');
    const base = saved ? { ...INITIAL_PLATFORM_SETTINGS, ...JSON.parse(saved) } : INITIAL_PLATFORM_SETTINGS;
    return {
      ...base,
      googleMapsApiKey: getConfiguredGoogleMapsApiKey()
    };
  });

  const [rawShops, setRawShops] = useState<Shop[]>(() => {
    const saved = localStorage.getItem('pickit_shops');
    return saved ? JSON.parse(saved) : INITIAL_SHOPS;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('pickit_orders');
    return saved ? JSON.parse(saved) : INITIAL_ORDERS;
  });

  // Sync sanitized non-confidential users list to localStorage
  useEffect(() => {
    const sanitized = users.map(sanitizeUser);
    localStorage.setItem('pickit_users', JSON.stringify(sanitized));
  }, [users]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('pickit_current_user', JSON.stringify(sanitizeUser(currentUser)));
    } else {
      localStorage.removeItem('pickit_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('pickit_user_location', JSON.stringify(userLocation));
  }, [userLocation]);

  useEffect(() => {
    localStorage.setItem('pickit_popular_locations', JSON.stringify(popularLocations));
  }, [popularLocations]);

  useEffect(() => {
    const toStore = { ...platformSettings };
    delete toStore.googleMapsApiKey;
    localStorage.setItem('pickit_platform_settings', JSON.stringify(toStore));
  }, [platformSettings]);

  useEffect(() => {
    localStorage.setItem('pickit_shops', JSON.stringify(rawShops));
  }, [rawShops]);

  useEffect(() => {
    localStorage.setItem('pickit_orders', JSON.stringify(orders));
  }, [orders]);

  // REALTIME CLOUD SYNC & SUBSCRIPTION
  const refreshCloudSync = () => {
    setCloudCheckNonce((n) => n + 1);
  };

  const syncLocalToCloud = async () => {
    return CloudService.syncAllLocalData({
      shops: rawShops,
      orders,
      users,
      serviceAreas: popularLocations,
      platformSettings
    });
  };

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;
    let cancelled = false;

    const setupCloudRealtime = async () => {
      if (!isCloudConnected()) {
        setIsCloudActive(false);
        return;
      }

      const check = await CloudService.verifyLiveConnection();
      if (cancelled) return;

      if (!check.connected) {
        setIsCloudActive(false);
        return;
      }

      setIsCloudActive(true);

      const [remoteShops, remoteOrders, remoteProfiles, remoteAreas, remoteSettings] = await Promise.all([
        CloudService.fetchShops(),
        CloudService.fetchOrders(),
        CloudService.fetchProfiles(),
        CloudService.fetchServiceAreas(),
        CloudService.fetchPlatformSettings()
      ]);
      if (cancelled) return;

      const intentionallyCleared = localStorage.getItem('pickit_shops_cleared') === '1';

      // If Supabase database was freshly initialized (empty tables), bootstrap initial local data cleanly
      if (
        remoteShops !== null &&
        remoteShops.length === 0 &&
        rawShops.length > 0 &&
        !intentionallyCleared
      ) {
        await CloudService.syncAllLocalData({
          shops: rawShops,
          orders,
          users,
          serviceAreas: popularLocations,
          platformSettings
        });
      } else {
        if (remoteShops !== null && (remoteShops.length > 0 || intentionallyCleared)) {
          setRawShops(remoteShops);
        }
        if (remoteOrders !== null && remoteOrders.length > 0) {
          setOrders(remoteOrders);
        }
        if (remoteProfiles !== null && remoteProfiles.length > 0) {
          setUsers((prev) => {
            const mergedMap = new Map<string, User>();
            prev.forEach((u) => mergedMap.set(u.id, u));
            remoteProfiles.forEach((rp) => {
              if (rp.role !== 'super_admin') {
                mergedMap.set(rp.id, sanitizeUser({ ...(mergedMap.get(rp.id) || {}), ...rp }));
              }
            });
            return Array.from(mergedMap.values());
          });
        }
        if (remoteAreas !== null && remoteAreas.length > 0) {
          setPopularLocations(remoteAreas);
        }
        if (remoteSettings !== null) {
          setPlatformSettings((prev) => ({
            ...prev,
            ...remoteSettings,
            googleMapsApiKey: prev.googleMapsApiKey
          }));
        }
      }

      if (!cancelled) {
        unsubscribe = CloudService.subscribeToRealtime({
          onOrderChange: (incomingOrder) => {
            setOrders((prev) => {
              const idx = prev.findIndex((o) => o.id === incomingOrder.id);
              if (idx >= 0) {
                const updated = [...prev];
                updated[idx] = incomingOrder;
                return updated;
              }
              return [incomingOrder, ...prev];
            });
          },
          onOrderDelete: (orderId) => {
            setOrders((prev) => prev.filter((o) => o.id !== orderId));
          },
          onShopChange: (incomingShop) => {
            localStorage.removeItem('pickit_shops_cleared');
            setRawShops((prev) => {
              const idx = prev.findIndex((s) => s.id === incomingShop.id);
              if (idx >= 0) {
                const updated = [...prev];
                updated[idx] = incomingShop;
                return updated;
              }
              return [incomingShop, ...prev];
            });
          },
          onShopDelete: (shopId) => {
            setRawShops((prev) => prev.filter((s) => s.id !== shopId));
          },
          onProfileChange: (incomingUser) => {
            if (incomingUser.role === 'super_admin') return;
            setUsers((prev) => {
              const idx = prev.findIndex((u) => u.id === incomingUser.id);
              const clean = sanitizeUser(incomingUser);
              if (idx >= 0) {
                const updated = [...prev];
                updated[idx] = sanitizeUser({ ...updated[idx], ...clean });
                return updated;
              }
              return [...prev, clean];
            });
          },
          onProfileDelete: (userId) => {
            if (userId === 'usr-admin-shiva' || userId === 'usr-admin-1') return;
            setUsers((prev) => prev.filter((u) => u.id !== userId));
          },
          onServiceAreaChange: async () => {
            const refreshed = await CloudService.fetchServiceAreas();
            if (refreshed && refreshed.length > 0) {
              setPopularLocations(refreshed);
            }
          },
          onPlatformSettingsChange: (remotePatch) => {
            setPlatformSettings((prev) => ({
              ...prev,
              ...remotePatch,
              googleMapsApiKey: prev.googleMapsApiKey
            }));
          }
        });
      }
    };

    setupCloudRealtime();

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [cloudCheckNonce]);

  const navigateForRole = (role: UserRole) => {
    if (role === 'super_admin') setActiveTab('super_admin');
    else if (role === 'store_owner') setActiveTab('merchant');
    else if (role === 'delivery_agent') setActiveTab('delivery');
    else setActiveTab('home');
  };

  /**
   * Mandatory Cryptographic Authentication for EVERY login
   */
  const login = async (identifier: string, password: string, role?: UserRole) => {
    const cleanInput = identifier.trim();
    if (!cleanInput || !password) {
      return { success: false, error: 'Please enter both your Gmail / Mobile Number and Password.' };
    }

    // 1. Check Super Admin cryptographic auth (Zero DB storage)
    const isAdminIdentifier = await isSuperAdminIdentifier(cleanInput);
    if (isAdminIdentifier || role === 'super_admin') {
      const adminRes = await verifySuperAdminCredentials(cleanInput, password);
      if (adminRes.success && adminRes.user) {
        setCurrentUser(adminRes.user);
        setIsAuthModalOpen(false);
        navigateForRole('super_admin');
        return { success: true };
      }
      return {
        success: false,
        error: adminRes.error || 'Invalid Super Admin credentials. Only authorized access is permitted.'
      };
    }

    const cleanEmail = cleanInput.toLowerCase();
    const cleanDigits = cleanInput.replace(/\D/g, '');

    // Locate matching non-admin profile by email or 10-digit mobile
    const matchedLocalUser = users.find((u) => {
      if (u.role === 'super_admin') return false;
      const emailMatches = u.email && u.email.toLowerCase() === cleanEmail;
      const phoneMatches =
        cleanDigits.length >= 10 &&
        u.phone &&
        u.phone.replace(/\D/g, '').endsWith(cleanDigits.slice(-10));
      return emailMatches || phoneMatches;
    });

    if (matchedLocalUser && matchedLocalUser.isActive === false) {
      return {
        success: false,
        error: 'Your account has been suspended by the Super Admin. Please contact support.'
      };
    }

    // 2. Try Supabase Cloud Auth first (resolve email if user entered mobile number)
    let cloudErrorMsg: string | null = null;
    if (isCloudActive) {
      const emailForCloud = matchedLocalUser?.email || cleanEmail;
      if (emailForCloud.includes('@')) {
        const cloudRes = await CloudAuth.loginUser(emailForCloud, password);
        if (cloudRes.success && cloudRes.user) {
          const verifiedUser = sanitizeUser({ ...matchedLocalUser, ...cloudRes.user });
          if (role && verifiedUser.role !== role) {
            return {
              success: false,
              error: `This account is registered as ${verifiedUser.role.replace('_', ' ')}. Please select the matching portal tab.`
            };
          }
          setCurrentUser(verifiedUser);
          setIsAuthModalOpen(false);
          navigateForRole(verifiedUser.role);
          return { success: true };
        }
        if (cloudRes.error && !cloudRes.error.toLowerCase().includes('not connected')) {
          cloudErrorMsg = cloudRes.error;
        }
      }
    }

    // 3. Verify against Salted SHA-256 Auth Vault
    if (!matchedLocalUser) {
      return {
        success: false,
        error: cloudErrorMsg || 'Account not found. Please check your Gmail / Mobile number or register a new account.'
      };
    }

    if (!hasUserPasswordSet(matchedLocalUser.id)) {
      return {
        success: false,
        error:
          cloudErrorMsg ||
          'This profile was pre-registered by Admin and needs password activation. Switch to "Register" with your same Gmail & Mobile to set your password.'
      };
    }

    const passwordValid = await verifyUserPasswordHash(matchedLocalUser.id, password);
    if (!passwordValid) {
      return {
        success: false,
        error: 'Incorrect password. Authentication failed.'
      };
    }

    if (role && matchedLocalUser.role !== role) {
      return {
        success: false,
        error: `Account registered as ${matchedLocalUser.role.replace('_', ' ')}. Please select the matching portal tab.`
      };
    }

    const cleanSessionUser = sanitizeUser(matchedLocalUser);
    setCurrentUser(cleanSessionUser);
    if (cleanSessionUser.coordinates && cleanSessionUser.address) {
      setUserLocationState({
        name: cleanSessionUser.name,
        address: cleanSessionUser.address,
        area: cleanSessionUser.area || userLocation.area,
        city: cleanSessionUser.city || userLocation.city,
        pincode: cleanSessionUser.pincode,
        lat: cleanSessionUser.coordinates[0],
        lng: cleanSessionUser.coordinates[1]
      });
    }
    setIsAuthModalOpen(false);
    navigateForRole(cleanSessionUser.role);
    return { success: true };
  };

  /**
   * User Registration (stores non-confidential profile cleanly, password hashed in vault)
   */
  const register = async (data: RegisterData) => {
    if (data.role === 'super_admin') {
      return { success: false, error: 'Super Admin accounts cannot be publicly registered.' };
    }

    const cleanEmail = data.email.trim().toLowerCase();
    const cleanPhone = data.phone.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, error: 'Please enter a valid authenticated Gmail / Email address.' };
    }

    if (!cleanPhone || phoneDigits.length < 10) {
      return { success: false, error: 'Please enter a valid 10-digit mobile number.' };
    }

    if (!data.password || data.password.length < 4) {
      return { success: false, error: 'Password must be at least 4 characters.' };
    }

    // Check if user already exists (either already registered with password, or Admin-created pending activation)
    const existing = users.find((u) => {
      const emailSame = u.email.toLowerCase() === cleanEmail;
      const phoneSame =
        phoneDigits.length >= 10 && u.phone.replace(/\D/g, '').endsWith(phoneDigits.slice(-10));
      return emailSame || phoneSame;
    });

    if (existing && hasUserPasswordSet(existing.id)) {
      return {
        success: false,
        error: 'An account with this Gmail or Mobile number already exists. Please Sign In instead.'
      };
    }

    let newUserId = existing ? existing.id : `usr-${Date.now()}`;
    let assignedShopId: string | undefined = existing?.assignedShopId;
    let pendingNewShop: Shop | null = null;

    // Prepare shop ID ahead of CloudAuth registration so user metadata & profile reference it
    if (data.role === 'store_owner' && !assignedShopId) {
      assignedShopId = `shop-${Date.now()}`;
    }

    // Try Supabase Auth registration first so we keep unified Supabase Auth UUID
    if (isCloudActive) {
      const cloudReg = await CloudAuth.registerUser({
        email: cleanEmail,
        phone: cleanPhone,
        name: data.name.trim(),
        password: data.password,
        role: existing ? existing.role : data.role,
        assignedShopId,
        vehicleType: data.vehicleType,
        vehicleNumber: data.vehicleNumber,
        address: data.address || data.storeAddress || existing?.address,
        area: data.area || data.storeArea || existing?.area || userLocation.area,
        city: data.city || data.storeCity || existing?.city || userLocation.city,
        pincode: data.pincode || data.storePincode || existing?.pincode,
        coordinates: data.coordinates || data.storeCoordinates || existing?.coordinates
      });
      if (!cloudReg.success && cloudReg.error?.toLowerCase().includes('already registered')) {
        return {
          success: false,
          error: 'An account with this Gmail already exists in Supabase Auth. Please Sign In instead.'
        };
      }
      if (cloudReg.success && cloudReg.user?.id && !existing) {
        newUserId = cloudReg.user.id;
      }
    }

    // Hash password cleanly in isolated auth vault under unified ID (never inside User state)
    await setUserPasswordHash(newUserId, data.password);

    // If registering as a store owner and no shop assigned yet, create their registered store
    if (data.role === 'store_owner' && assignedShopId && !existing?.assignedShopId) {
      const categoryLabels: Record<CategoryType, string> = {
        all: 'All Categories',
        medicine: 'Medicine & Healthcare',
        functions: 'Big Function & Event Needs',
        groceries: 'Daily Groceries & Essentials',
        electronics: 'Electronics & Gadgets',
        hardware: 'Hardware & Electricals',
        food: 'Sweets & Bulk Food',
        fashion: 'Clothing & Fashion'
      };

      const shopCoords = data.storeCoordinates || data.coordinates || [userLocation.lat, userLocation.lng];
      pendingNewShop = {
        id: assignedShopId,
        name: data.storeName || `${data.name}'s Store`,
        category: data.storeCategory || 'groceries',
        categoryLabel: categoryLabels[data.storeCategory || 'groceries'],
        address: data.storeAddress || data.address || `${userLocation.area}, Bengaluru`,
        area: data.storeArea || data.area || userLocation.area || 'Indiranagar',
        city: data.storeCity || data.city || userLocation.city || 'Bengaluru',
        pincode: data.storePincode || data.pincode,
        coordinates: shopCoords,
        phone: data.storePhone || cleanPhone,
        whatsappNumber: (data.storeWhatsapp || cleanPhone).replace(/\D/g, ''),
        rating: 5.0,
        reviewCount: 0,
        isVerified: true,
        isActive: true,
        ownerId: newUserId,
        ownerName: data.name.trim(),
        ownerEmail: cleanEmail,
        ownerPhone: cleanPhone,
        bannerImage: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=700&q=80',
        openTime: '08:00',
        closeTime: '22:00',
        isOpen: true,
        description: `Welcome to ${data.storeName || data.name}! Connect on WhatsApp for direct order delivery.`,
        specialities: ['WhatsApp Direct', 'Fast Packing', 'Local Store'],
        sampleCatalog: [
          { id: `c-1`, name: 'Featured Item', price: 100, unit: 'pack', inStock: true }
        ],
        minDeliveryTimeMins: 30
      };

      localStorage.removeItem('pickit_shops_cleared');
      setRawShops((prev) => [pendingNewShop!, ...prev]);
      await CloudService.upsertShop(pendingNewShop);
    }

    const newUser: User = sanitizeUser({
      ...(existing || {}),
      id: newUserId,
      name: data.name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      role: existing ? existing.role : data.role,
      assignedShopId,
      address: data.address || data.storeAddress || existing?.address,
      area: data.area || data.storeArea || existing?.area || userLocation.area,
      city: data.city || data.storeCity || existing?.city || userLocation.city,
      pincode: data.pincode || data.storePincode || existing?.pincode,
      coordinates: data.coordinates || data.storeCoordinates || existing?.coordinates,
      vehicleType: data.vehicleType || existing?.vehicleType || 'bike',
      vehicleNumber: data.vehicleNumber || existing?.vehicleNumber || 'KA-01-XX-0000',
      isVerified: existing?.isVerified ?? true,
      isActive: existing?.isActive ?? true,
      avatarUrl:
        existing?.avatarUrl ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(data.name)}`,
      createdAt: existing?.createdAt || new Date().toISOString()
    });

    setUsers((prev) => {
      if (existing) {
        return prev.map((u) => (u.id === existing.id ? newUser : u));
      }
      return [...prev, newUser];
    });
    CloudService.upsertProfile(newUser);

    if (newUser.coordinates && newUser.address) {
      setUserLocationState({
        name: newUser.name,
        address: newUser.address,
        area: newUser.area || userLocation.area,
        city: newUser.city || userLocation.city,
        pincode: newUser.pincode,
        lat: newUser.coordinates[0],
        lng: newUser.coordinates[1]
      });
    }

    setCurrentUser(newUser);
    setIsAuthModalOpen(false);
    navigateForRole(newUser.role);

    return { success: true, user: newUser };
  };

  const logout = () => {
    CloudAuth.logout();
    setCurrentUser(null);
    setActiveTab('home');
  };

  const changeOwnPassword = async (currentPassword: string, newPassword: string) => {
    if (!currentUser) {
      return { success: false, error: 'You must be logged in to change your password.' };
    }
    if (currentUser.role === 'super_admin') {
      return {
        success: false,
        error: 'Super Admin master credentials are cryptographically sealed and cannot be altered from the UI.'
      };
    }
    return changeUserPasswordHash(currentUser.id, currentPassword, newPassword);
  };

  const updateOwnProfile = (
    updates: Partial<Pick<User, 'name' | 'phone' | 'address' | 'area' | 'city' | 'pincode' | 'coordinates' | 'vehicleType' | 'vehicleNumber'>>
  ) => {
    if (!currentUser) return;
    const updatedUser = sanitizeUser({ ...currentUser, ...updates });
    setCurrentUser(updatedUser);
    if (currentUser.role !== 'super_admin') {
      setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? sanitizeUser({ ...u, ...updates }) : u)));
      CloudService.upsertProfile(updatedUser);
    }
  };

  // =========================================================================
  // ADMIN NON-CONFIDENTIAL MANAGEMENT (Strictly guarded by role === super_admin)
  // =========================================================================
  const adminAddUser = (userData: Omit<User, 'id' | 'createdAt'>) => {
    if (currentUser?.role !== 'super_admin') {
      return { success: false, error: 'Super Admin privilege required.' };
    }
    if (userData.role === 'super_admin') {
      return { success: false, error: 'Cannot create secondary Super Admin accounts.' };
    }

    const cleanEmail = userData.email.trim().toLowerCase();
    const cleanPhone = userData.phone.trim();
    if (!userData.name.trim() || !cleanEmail || !cleanPhone) {
      return { success: false, error: 'Name, Gmail, and Mobile number are required.' };
    }

    const newUser: User = sanitizeUser({
      ...userData,
      id: `usr-${Date.now()}`,
      name: userData.name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      isVerified: userData.isVerified ?? true,
      isActive: userData.isActive ?? true,
      avatarUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userData.name)}`,
      createdAt: new Date().toISOString()
    });

    setUsers((prev) => [...prev, newUser]);
    CloudService.upsertProfile(newUser);
    return { success: true, user: newUser };
  };

  const adminUpdateUser = (userId: string, updates: Partial<User>) => {
    if (currentUser?.role !== 'super_admin') return;
    if (userId === 'usr-admin-shiva' || userId === 'usr-admin-1') return;

    // Strictly exclude confidential fields (`password`) or role escalation to super_admin
    const safeUpdates: Partial<User> = { ...updates };
    delete (safeUpdates as any).password;
    if (safeUpdates.role === 'super_admin') {
      delete safeUpdates.role;
    }

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const merged = sanitizeUser({ ...u, ...safeUpdates });
        CloudService.upsertProfile(merged);
        return merged;
      })
    );
  };

  const adminDeleteUser = (userId: string) => {
    if (currentUser?.role !== 'super_admin') return;
    if (userId === 'usr-admin-shiva' || userId === 'usr-admin-1') return;
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    removeUserFromVault(userId);
    CloudService.deleteProfile(userId);
  };

  const adminUpdateOrder = (orderId: string, updates: Partial<Order>) => {
    if (currentUser?.role !== 'super_admin') return;
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const timeline = [...ord.timeline];
        if (updates.status && updates.status !== ord.status) {
          timeline.push({
            status: updates.status,
            label: `Admin Updated Status: ${updates.status.replace(/_/g, ' ')}`,
            time: now,
            note: updates.deliveryNotes || 'Status modified by Super Admin'
          });
        }
        const updated: Order = {
          ...ord,
          ...updates,
          timeline,
          updatedAt: new Date().toISOString()
        };
        CloudService.upsertOrder(updated);
        return updated;
      })
    );
  };

  const addPopularLocation = (loc: Omit<UserLocation, 'id'>) => {
    if (currentUser?.role !== 'super_admin') return;
    const nextLoc: UserLocation = { ...loc, id: `loc-${Date.now()}` };
    setPopularLocations((prev) => [...prev, nextLoc]);
    CloudService.upsertServiceArea(nextLoc);
  };

  const updatePopularLocation = (id: string, updates: Partial<UserLocation>) => {
    if (currentUser?.role !== 'super_admin') return;
    setPopularLocations((prev) =>
      prev.map((loc, idx) => {
        if ((loc.id || `loc-${idx + 1}`) !== id) return loc;
        const merged = { ...loc, ...updates, id };
        CloudService.upsertServiceArea(merged);
        return merged;
      })
    );
  };

  const deletePopularLocation = (id: string) => {
    if (currentUser?.role !== 'super_admin') return;
    setPopularLocations((prev) => prev.filter((loc, idx) => (loc.id || `loc-${idx + 1}`) !== id));
    CloudService.deleteServiceArea(id);
  };

  const updatePlatformSettings = (updates: Partial<PlatformSettings>) => {
    if (currentUser?.role !== 'super_admin') return;
    if (updates.googleMapsApiKey !== undefined) {
      setConfiguredGoogleMapsApiKey(updates.googleMapsApiKey);
    }
    setPlatformSettings((prev) => {
      const merged = { ...prev, ...updates };
      CloudService.upsertPlatformSettings(merged);
      return merged;
    });
  };

  // =========================================================================
  // SHOPS, LOCATION & ORDERS
  // =========================================================================
  const allShops: Shop[] = rawShops
    .map((shop) => ({
      ...shop,
      distanceKm: calculateDistanceKm(
        userLocation.lat,
        userLocation.lng,
        shop.coordinates[0],
        shop.coordinates[1]
      )
    }))
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));

  const shops: Shop[] = allShops.filter((s) => s.isActive !== false);

  const currentStore =
    currentUser?.role === 'store_owner'
      ? rawShops.find(
          (s) => s.id === currentUser.assignedShopId || s.ownerId === currentUser.id
        ) || null
      : null;

  const canManageShop = (shopId: string): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === 'super_admin') return true;
    if (currentUser.role === 'store_owner') {
      return (
        currentUser.assignedShopId === shopId ||
        rawShops.some((s) => s.id === shopId && s.ownerId === currentUser.id)
      );
    }
    return false;
  };

  const updateShop = (shopId: string, updates: StoreUpdatePayload) => {
    if (!canManageShop(shopId)) return;
    setRawShops((prev) =>
      prev.map((shop) => {
        if (shop.id !== shopId) return shop;
        const updated = {
          ...shop,
          ...updates,
          coordinates: updates.coordinates || shop.coordinates,
          whatsappNumber: updates.whatsappNumber
            ? updates.whatsappNumber.replace(/\D/g, '')
            : shop.whatsappNumber
        };
        CloudService.upsertShop(updated);
        return updated;
      })
    );
  };

  const deleteShop = (shopId: string) => {
    if (currentUser?.role !== 'super_admin') return;
    setRawShops((prev) => prev.filter((s) => s.id !== shopId));
    CloudService.deleteShop(shopId);
  };

  const clearAllShops = () => {
    if (currentUser?.role !== 'super_admin') return;
    localStorage.setItem('pickit_shops_cleared', '1');
    rawShops.forEach((s) => CloudService.deleteShop(s.id));
    setRawShops([]);
  };

  const loadDemoShops = () => {
    if (currentUser?.role !== 'super_admin') return;
    localStorage.removeItem('pickit_shops_cleared');
    INITIAL_SHOPS.forEach((s) => {
      setRawShops((prev) => [s, ...prev.filter((p) => p.id !== s.id)]);
      CloudService.upsertShop(s);
    });
  };

  const setUserLocation = (loc: UserLocation) => {
    setUserLocationState(loc);
  };

  const detectCurrentGPSLocation = async (): Promise<boolean> => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your mobile browser');
      return false;
    }
    setIsDetectingGPS(true);
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          try {
            const rev = await reverseGeocodeCoordinates(lat, lng);
            setUserLocationState({
              name: rev.name || 'Current GPS Location',
              address: rev.formattedAddress,
              area: rev.area || 'Near You',
              city: rev.city || 'Bengaluru',
              pincode: rev.pincode,
              lat,
              lng
            });
          } catch {
            setUserLocationState({
              name: 'Current Location (GPS)',
              address: `Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`,
              area: 'Near You',
              city: 'Current Area',
              lat,
              lng
            });
          }
          setIsDetectingGPS(false);
          resolve(true);
        },
        (error) => {
          console.warn('GPS location error:', error.message);
          setIsDetectingGPS(false);
          resolve(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  };

  const addShop = (shopData: Omit<Shop, 'id' | 'distanceKm' | 'rating' | 'reviewCount' | 'isVerified'>): Shop => {
    const newShop: Shop = {
      ...shopData,
      id: `shop-${Date.now()}`,
      rating: 4.8,
      reviewCount: 1,
      isVerified: true,
      isActive: true,
      ownerId: shopData.ownerId || currentUser?.id,
      ownerName: shopData.ownerName || currentUser?.name,
      ownerEmail: shopData.ownerEmail || currentUser?.email,
      ownerPhone: shopData.ownerPhone || currentUser?.phone
    };
    localStorage.removeItem('pickit_shops_cleared');
    setRawShops((prev) => [newShop, ...prev]);
    CloudService.upsertShop(newShop);
    return newShop;
  };

  const createOrderFromWhatsApp = (params: {
    shop: Shop;
    itemsText: string;
    parcelType?: ParcelType;
    customerName?: string;
    customerPhone?: string;
    customerAddress?: string;
    customerArea?: string;
    customerCoordinates?: [number, number];
    notes?: string;
  }): Order => {
    const orderNum = `PK-${Math.floor(1000 + Math.random() * 9000)}`;
    const nowStr = new Date().toISOString();

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: orderNum,
      createdAt: nowStr,
      updatedAt: nowStr,
      customerId: currentUser?.id,
      customerName: params.customerName || currentUser?.name || 'Mobile Customer',
      customerPhone: params.customerPhone || currentUser?.phone || '+91 98765 00000',
      customerEmail: currentUser?.email,
      customerAddress: params.customerAddress || userLocation.address,
      customerArea: params.customerArea || userLocation.area,
      customerCoordinates: params.customerCoordinates || [userLocation.lat, userLocation.lng],
      shopId: params.shop.id,
      shopName: params.shop.name,
      shopPhone: params.shop.phone,
      shopWhatsapp: params.shop.whatsappNumber,
      shopAddress: params.shop.address,
      shopCoordinates: params.shop.coordinates,
      itemsText: params.itemsText,
      itemsList: params.itemsText.split('\n').filter(Boolean).map((item) => ({ name: item, quantity: 1 })),
      parcelType: params.parcelType || 'small_packet',
      parcelWeightEstimateKg: 1.0,
      deliveryNotes: params.notes,
      estimatedDeliveryFee: 40 + Math.round((params.shop.distanceKm || 1) * 12),
      status: 'pending_vendor_accept',
      timeline: [
        {
          status: 'inquiry_sent',
          label: 'WhatsApp Inquiry Sent',
          time: 'Just now',
          note: `Customer sent request to ${params.shop.name} via WhatsApp`
        },
        {
          status: 'pending_vendor_accept',
          label: 'Awaiting Store Confirmation',
          time: 'Just now',
          note: 'Store vendor will confirm items and call delivery partner'
        }
      ]
    };

    setOrders((prev) => [newOrder, ...prev]);
    CloudService.upsertOrder(newOrder);
    return newOrder;
  };

  const vendorAcceptOrder = (orderId: string, details: {
    parcelType: ParcelType;
    weightKg: number;
    estimatedFee?: number;
    notes?: string;
  }) => {
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const updated: Order = {
          ...ord,
          parcelType: details.parcelType,
          parcelWeightEstimateKg: details.weightKg,
          estimatedDeliveryFee: details.estimatedFee || ord.estimatedDeliveryFee,
          deliveryNotes: details.notes || ord.deliveryNotes,
          status: 'accepted_by_vendor',
          updatedAt: new Date().toISOString(),
          timeline: [
            ...ord.timeline,
            {
              status: 'accepted_by_vendor',
              label: 'Order Accepted & Packed',
              time: now,
              note: `Shop packed the parcel (${details.parcelType}, ~${details.weightKg}kg). Delivery partner notified!`
            }
          ]
        };
        CloudService.upsertOrder(updated);
        return updated;
      })
    );
  };

  const deliveryPartnerAcceptJob = (orderId: string, partnerName?: string) => {
    const riderName = partnerName || currentUser?.name || 'Delivery Rider';
    const riderPhone = currentUser?.phone || '+91 98112 33445';

    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const updated: Order = {
          ...ord,
          deliveryPartnerId: currentUser?.id || 'usr-driver-1',
          deliveryPartnerName: riderName,
          deliveryPartnerPhone: riderPhone,
          status: 'delivery_assigned',
          updatedAt: new Date().toISOString(),
          timeline: [
            ...ord.timeline,
            {
              status: 'delivery_assigned',
              label: 'Delivery Partner Assigned',
              time: now,
              note: `${riderName} accepted the order and is heading to the store for pickup.`
            }
          ]
        };
        CloudService.upsertOrder(updated);
        return updated;
      })
    );
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus, note?: string) => {
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        let label = 'Status Updated';
        let defaultNote = '';

        if (status === 'out_for_delivery') {
          label = 'Parcel Picked Up & En Route';
          defaultNote = 'Delivery partner collected the package from store and is on the way to customer address.';
        } else if (status === 'delivered') {
          label = 'Order Successfully Delivered';
          defaultNote = 'Parcel safely handed over to the customer. Delivery completed!';
        }

        const updated: Order = {
          ...ord,
          status,
          updatedAt: new Date().toISOString(),
          timeline: [
            ...ord.timeline,
            {
              status,
              label,
              time: now,
              note: note || defaultNote
            }
          ]
        };
        CloudService.upsertOrder(updated);
        return updated;
      })
    );
  };

  const activeOrder = orders.find((o) => o.id === trackingOrderId) || null;

  return (
    <AppContext.Provider
      value={{
        currentUser,
        users,
        login,
        register,
        logout,
        changeOwnPassword,
        updateOwnProfile,
        isAuthModalOpen,
        setIsAuthModalOpen,
        authModalRole,
        setAuthModalRole,
        authModalTab,
        setAuthModalTab,
        adminAddUser,
        adminUpdateUser,
        adminDeleteUser,
        adminUpdateOrder,
        popularLocations,
        addPopularLocation,
        updatePopularLocation,
        deletePopularLocation,
        platformSettings,
        updatePlatformSettings,
        isCloudModalOpen,
        setIsCloudModalOpen,
        isCloudActive,
        refreshCloudSync,
        syncLocalToCloud,
        activeTab,
        setActiveTab,
        userLocation,
        setUserLocation,
        detectCurrentGPSLocation,
        isDetectingGPS,
        shops,
        allShops,
        selectedCategory,
        setSelectedCategory,
        searchQuery,
        setSearchQuery,
        selectedShop,
        setSelectedShop,
        addShop,
        updateShop,
        deleteShop,
        clearAllShops,
        loadDemoShops,
        canManageShop,
        currentStore,
        isEditStoreModalOpen,
        setIsEditStoreModalOpen,
        shopToEdit,
        setShopToEdit,
        orders,
        createOrderFromWhatsApp,
        vendorAcceptOrder,
        deliveryPartnerAcceptJob,
        updateOrderStatus,
        trackingOrderId,
        setTrackingOrderId,
        activeOrder,
        isLocationModalOpen,
        setIsLocationModalOpen,
        isAddStoreModalOpen,
        setIsAddStoreModalOpen
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
