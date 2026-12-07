import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Shop,
  User,
  UserRole,
  Order,
  OrderStatus,
  UserLocation,
  PlatformSettings
} from '../types';
import { GoogleAddressPickerModal } from './GoogleAddressPickerModal';
import { ResolvedAddress, buildGoogleMapsPlaceUrl } from '../services/geocoding';
import {
  Shield,
  Store,
  Users,
  MapPin,
  Phone,
  MessageCircle,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  Bike,
  ExternalLink,
  Lock,
  Settings,
  X,
  Save,
  UserCheck,
  UserX,
  Search
} from 'lucide-react';

type AdminTab = 'stores' | 'customers' | 'owners' | 'riders' | 'orders' | 'platform';

interface UserEditorState {
  mode: 'add' | 'edit';
  userId?: string;
  role: Exclude<UserRole, 'super_admin'>;
  name: string;
  email: string;
  phone: string;
  address: string;
  area: string;
  city: string;
  pincode: string;
  coordinates?: [number, number];
  assignedShopId: string;
  vehicleType: 'bike' | 'scooter' | 'load_auto' | 'mini_truck';
  vehicleNumber: string;
  isVerified: boolean;
  isActive: boolean;
}

interface LocationEditorState {
  mode: 'add' | 'edit';
  id?: string;
  name: string;
  address: string;
  area: string;
  city: string;
  pincode: string;
  lat: number;
  lng: number;
}

export const SuperAdminPortal: React.FC = () => {
  const {
    allShops,
    users,
    orders,
    popularLocations,
    platformSettings,
    setIsAddStoreModalOpen,
    setIsEditStoreModalOpen,
    setShopToEdit,
    updateShop,
    deleteShop,
    clearAllShops,
    loadDemoShops,
    adminAddUser,
    adminUpdateUser,
    adminDeleteUser,
    adminUpdateOrder,
    addPopularLocation,
    updatePopularLocation,
    deletePopularLocation,
    updatePlatformSettings,
    currentUser,
    setIsAuthModalOpen,
    setAuthModalRole
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('stores');
  const [searchFilter, setSearchFilter] = useState('');

  // Modal states for managing non-confidential info
  const [userEditor, setUserEditor] = useState<UserEditorState | null>(null);
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [isUserMapOpen, setIsUserMapOpen] = useState(false);

  const [orderToEdit, setOrderToEdit] = useState<Order | null>(null);
  const [orderStatusDraft, setOrderStatusDraft] = useState<OrderStatus>('pending_vendor_accept');
  const [orderPartnerIdDraft, setOrderPartnerIdDraft] = useState<string>('');
  const [orderAddressDraft, setOrderAddressDraft] = useState<string>('');
  const [orderAreaDraft, setOrderAreaDraft] = useState<string>('');
  const [orderCoordsDraft, setOrderCoordsDraft] = useState<[number, number]>([12.9716, 77.6412]);
  const [orderNotesDraft, setOrderNotesDraft] = useState<string>('');
  const [orderFeeDraft, setOrderFeeDraft] = useState<number>(50);
  const [isOrderMapOpen, setIsOrderMapOpen] = useState(false);

  const [locEditor, setLocEditor] = useState<LocationEditorState | null>(null);
  const [isLocMapOpen, setIsLocMapOpen] = useState(false);

  const [settingsDraft, setSettingsDraft] = useState<PlatformSettings>(platformSettings);
  const [settingsSaved, setSettingsSaved] = useState(false);

  if (!currentUser || currentUser.role !== 'super_admin') {
    return (
      <div className="pb-24 pt-6 px-3.5 max-w-lg mx-auto text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-slate-900 text-white flex items-center justify-center mx-auto shadow-xl">
          <Shield className="w-8 h-8 text-amber-400" />
        </div>
        <h2 className="text-lg font-black text-slate-900">Super Admin Access Required</h2>
        <p className="text-xs text-slate-500 max-w-xs mx-auto">
          Sign in as Super Admin (`shivakumarkodityala@gmail` or `9440987964`) to manage all non-confidential platform data, stores, users, orders, and Google Maps locations.
        </p>
        <button
          onClick={() => {
            setAuthModalRole('super_admin');
            setIsAuthModalOpen(true);
          }}
          className="px-6 py-2.5 rounded-2xl bg-slate-900 text-white font-bold text-xs shadow-lg active:scale-95 transition"
        >
          Sign In as Super Admin
        </button>
      </div>
    );
  }

  const customers = users.filter((u) => u.role === 'customer');
  const shopOwners = users.filter((u) => u.role === 'store_owner');
  const deliveryAgents = users.filter((u) => u.role === 'delivery_agent');

  const query = searchFilter.toLowerCase().trim();

  const matchesUserSearch = (u: User) => {
    if (!query) return true;
    return (
      u.name.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query) ||
      u.phone.toLowerCase().includes(query) ||
      (u.address || '').toLowerCase().includes(query) ||
      (u.area || '').toLowerCase().includes(query) ||
      (u.vehicleNumber || '').toLowerCase().includes(query)
    );
  };

  const filteredShops = allShops.filter(
    (s) =>
      !query ||
      s.name.toLowerCase().includes(query) ||
      s.address.toLowerCase().includes(query) ||
      (s.ownerName || '').toLowerCase().includes(query) ||
      s.phone.includes(query)
  );

  const filteredCustomers = customers.filter(matchesUserSearch);
  const filteredOwners = shopOwners.filter(matchesUserSearch);
  const filteredDrivers = deliveryAgents.filter(matchesUserSearch);
  const filteredOrders = orders.filter(
    (o) =>
      !query ||
      o.orderNumber.toLowerCase().includes(query) ||
      o.shopName.toLowerCase().includes(query) ||
      o.customerName.toLowerCase().includes(query) ||
      o.itemsText.toLowerCase().includes(query)
  );

  const handleEditShop = (shop: Shop) => {
    setShopToEdit(shop);
    setIsEditStoreModalOpen(true);
  };

  const openAddUserModal = (role: Exclude<UserRole, 'super_admin'>) => {
    setUserFormError(null);
    setUserEditor({
      mode: 'add',
      role,
      name: '',
      email: '',
      phone: '',
      address: '',
      area: 'Indiranagar',
      city: platformSettings.defaultCity || 'Bengaluru',
      pincode: '',
      coordinates: [12.9716, 77.6412],
      assignedShopId: '',
      vehicleType: 'bike',
      vehicleNumber: '',
      isVerified: true,
      isActive: true
    });
  };

  const openEditUserModal = (user: User) => {
    if (user.role === 'super_admin') return;
    setUserFormError(null);
    setUserEditor({
      mode: 'edit',
      userId: user.id,
      role: user.role,
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      address: user.address || '',
      area: user.area || '',
      city: user.city || 'Bengaluru',
      pincode: user.pincode || '',
      coordinates: user.coordinates || [12.9716, 77.6412],
      assignedShopId: user.assignedShopId || '',
      vehicleType: user.vehicleType || 'bike',
      vehicleNumber: user.vehicleNumber || '',
      isVerified: user.isVerified ?? true,
      isActive: user.isActive ?? true
    });
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userEditor) return;
    setUserFormError(null);

    const payload: Partial<User> = {
      name: userEditor.name.trim(),
      email: userEditor.email.trim().toLowerCase(),
      phone: userEditor.phone.trim(),
      role: userEditor.role,
      address: userEditor.address.trim() || undefined,
      area: userEditor.area.trim() || undefined,
      city: userEditor.city.trim() || undefined,
      pincode: userEditor.pincode.trim() || undefined,
      coordinates: userEditor.coordinates,
      assignedShopId:
        userEditor.role === 'store_owner' ? userEditor.assignedShopId || undefined : undefined,
      vehicleType: userEditor.role === 'delivery_agent' ? userEditor.vehicleType : undefined,
      vehicleNumber:
        userEditor.role === 'delivery_agent'
          ? userEditor.vehicleNumber.trim() || undefined
          : undefined,
      isVerified: userEditor.isVerified,
      isActive: userEditor.isActive
    };

    if (userEditor.mode === 'add') {
      const res = adminAddUser(payload as Omit<User, 'id' | 'createdAt'>);
      if (!res.success || !res.user) {
        setUserFormError(res.error || 'Could not add profile.');
        return;
      }
      if (userEditor.role === 'store_owner' && userEditor.assignedShopId) {
        updateShop(userEditor.assignedShopId, {
          ownerId: res.user.id,
          ownerName: res.user.name,
          ownerEmail: res.user.email,
          ownerPhone: res.user.phone
        });
      }
    } else if (userEditor.userId) {
      adminUpdateUser(userEditor.userId, payload);
      if (userEditor.role === 'store_owner' && userEditor.assignedShopId) {
        updateShop(userEditor.assignedShopId, {
          ownerId: userEditor.userId,
          ownerName: payload.name,
          ownerEmail: payload.email,
          ownerPhone: payload.phone
        });
      }
    }

    setUserEditor(null);
  };

  const openOrderEditor = (ord: Order) => {
    setOrderToEdit(ord);
    setOrderStatusDraft(ord.status);
    setOrderPartnerIdDraft(ord.deliveryPartnerId || '');
    setOrderAddressDraft(ord.customerAddress);
    setOrderAreaDraft(ord.customerArea || '');
    setOrderCoordsDraft(ord.customerCoordinates || [12.9716, 77.6412]);
    setOrderNotesDraft(ord.deliveryNotes || '');
    setOrderFeeDraft(ord.estimatedDeliveryFee || 50);
  };

  const handleSaveOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderToEdit) return;
    const assignedRider = deliveryAgents.find((r) => r.id === orderPartnerIdDraft);
    adminUpdateOrder(orderToEdit.id, {
      status: orderStatusDraft,
      deliveryPartnerId: assignedRider ? assignedRider.id : undefined,
      deliveryPartnerName: assignedRider ? assignedRider.name : undefined,
      deliveryPartnerPhone: assignedRider ? assignedRider.phone : undefined,
      customerAddress: orderAddressDraft.trim(),
      customerArea: orderAreaDraft.trim(),
      customerCoordinates: orderCoordsDraft,
      deliveryNotes: orderNotesDraft.trim(),
      estimatedDeliveryFee: Number(orderFeeDraft) || 0
    });
    setOrderToEdit(null);
  };

  const openLocModal = (mode: 'add' | 'edit', loc?: UserLocation, idx?: number) => {
    if (mode === 'edit' && loc) {
      setLocEditor({
        mode: 'edit',
        id: loc.id || `loc-${(idx ?? 0) + 1}`,
        name: loc.name,
        address: loc.address,
        area: loc.area,
        city: loc.city,
        pincode: loc.pincode || '',
        lat: loc.lat,
        lng: loc.lng
      });
    } else {
      setLocEditor({
        mode: 'add',
        name: '',
        address: '',
        area: '',
        city: platformSettings.defaultCity || 'Bengaluru',
        pincode: '',
        lat: 12.9716,
        lng: 77.6412
      });
    }
  };

  const handleSaveLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!locEditor || !locEditor.name.trim()) return;
    const data: Omit<UserLocation, 'id'> = {
      name: locEditor.name.trim(),
      address: locEditor.address.trim() || `${locEditor.area}, ${locEditor.city}`,
      area: locEditor.area.trim() || locEditor.name.trim(),
      city: locEditor.city.trim() || 'Bengaluru',
      pincode: locEditor.pincode.trim() || undefined,
      lat: locEditor.lat,
      lng: locEditor.lng
    };
    if (locEditor.mode === 'add') {
      addPopularLocation(data);
    } else if (locEditor.id) {
      updatePopularLocation(locEditor.id, data);
    }
    setLocEditor(null);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlatformSettings(settingsDraft);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2000);
  };

  const renderUserCard = (u: User, roleColor: string, roleBadge: string, extraLine?: React.ReactNode) => (
    <div
      key={u.id}
      className={`bg-white rounded-2xl p-3 border shadow-sm space-y-2 text-xs ${
        u.isActive === false ? 'border-rose-200 bg-rose-50/40' : 'border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="font-bold text-slate-900 truncate">{u.name}</h4>
            {u.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
            <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${roleColor}`}>
              {roleBadge}
            </span>
            {u.isActive === false && (
              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-700">
                Suspended
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-600 truncate mt-0.5">{u.email} • {u.phone}</p>
          {u.address && (
            <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-1">
              <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
              <span className="truncate">{u.address}</span>
              {u.coordinates && (
                <a
                  href={buildGoogleMapsPlaceUrl(u.coordinates[0], u.coordinates[1], u.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 font-bold hover:underline shrink-0 inline-flex items-center gap-0.5 ml-1"
                >
                  <span>Map</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
            </div>
          )}
          {extraLine}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => openEditUserModal(u)}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1 text-[11px]"
            title="Edit non-confidential profile info"
          >
            <Edit className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => adminUpdateUser(u.id, { isActive: !(u.isActive !== false) })}
            className={`p-1.5 rounded-lg text-[11px] font-bold ${
              u.isActive === false
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
            }`}
            title={u.isActive === false ? 'Activate account' : 'Suspend account'}
          >
            {u.isActive === false ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirm(`Delete non-confidential profile for ${u.name}?`)) {
                adminDeleteUser(u.id);
              }
            }}
            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
            title="Delete user profile"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="pb-24 pt-2 px-3.5 space-y-3.5 max-w-lg mx-auto">
      {/* Super Admin Top Control Banner */}
      <div className="bg-slate-950 text-white rounded-3xl p-4 shadow-xl border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Master Control</span>
                <span className="bg-emerald-500/20 text-emerald-400 text-[9px] px-1.5 py-0.2 rounded font-bold">
                  SUPER ADMIN
                </span>
              </div>
              <h2 className="text-base font-bold text-white leading-tight">Non-Confidential Directory</h2>
            </div>
          </div>

          <button
            onClick={() => setIsAddStoreModalOpen(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shadow-md transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Store</span>
          </button>
        </div>

        {/* Security & Privacy Isolation Guarantee */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl px-3 py-2 flex items-center gap-2 text-[10px] text-slate-300">
          <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>
            Admin manages all basic non-confidential info (names, phones, addresses, shops, orders, areas). Confidential passwords remain cryptographically isolated and hidden.
          </span>
        </div>

        {/* Global KPIs */}
        <div className="grid grid-cols-5 gap-1.5 pt-1 text-center">
          <div className="bg-slate-900/90 rounded-xl p-1.5">
            <span className="text-sm font-black text-white">{allShops.length}</span>
            <p className="text-[9px] text-slate-400 uppercase font-semibold">Stores</p>
          </div>
          <div className="bg-slate-900/90 rounded-xl p-1.5">
            <span className="text-sm font-black text-emerald-400">{customers.length}</span>
            <p className="text-[9px] text-slate-400 uppercase font-semibold">Users</p>
          </div>
          <div className="bg-slate-900/90 rounded-xl p-1.5">
            <span className="text-sm font-black text-purple-400">{shopOwners.length}</span>
            <p className="text-[9px] text-slate-400 uppercase font-semibold">Owners</p>
          </div>
          <div className="bg-slate-900/90 rounded-xl p-1.5">
            <span className="text-sm font-black text-blue-400">{deliveryAgents.length}</span>
            <p className="text-[9px] text-slate-400 uppercase font-semibold">Drivers</p>
          </div>
          <div className="bg-slate-900/90 rounded-xl p-1.5">
            <span className="text-sm font-black text-amber-400">{orders.length}</span>
            <p className="text-[9px] text-slate-400 uppercase font-semibold">Orders</p>
          </div>
        </div>
      </div>

      {/* Scrollable Navigation Sub-Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-2xl text-[11px] font-bold overflow-x-auto no-scrollbar">
        {[
          { id: 'stores', label: `Stores (${allShops.length})` },
          { id: 'customers', label: `Customers (${customers.length})` },
          { id: 'owners', label: `Owners (${shopOwners.length})` },
          { id: 'riders', label: `Drivers (${deliveryAgents.length})` },
          { id: 'orders', label: `Orders (${orders.length})` },
          { id: 'platform', label: 'Areas & App' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as AdminTab)}
            className={`px-3 py-2 rounded-xl whitespace-nowrap transition shrink-0 ${
              activeTab === tab.id ? 'bg-white text-slate-950 shadow-sm font-extrabold' : 'text-slate-500'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Global Filter Input (for directory & orders tabs) */}
      {activeTab !== 'platform' && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={`Search ${activeTab} by name, phone, email, address...`}
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
      )}

      {/* TAB 1: STORES MANAGEMENT */}
      {activeTab === 'stores' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-200 text-xs">
            <span className="text-[11px] text-slate-500 font-medium">Store Directory:</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (confirm('Clear all stores? This leaves the store directory empty for fresh setup.')) {
                    clearAllShops();
                  }
                }}
                className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-[10px] font-bold transition"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => loadDemoShops()}
                className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 hover:bg-slate-300 text-[10px] font-bold transition"
              >
                Samples
              </button>
              <button
                type="button"
                onClick={() => setIsAddStoreModalOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-[10px] font-bold transition flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Add Store</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {filteredShops.map((shop) => (
              <div
                key={shop.id}
                className={`bg-white rounded-2xl p-3.5 border shadow-sm space-y-2.5 ${
                  shop.isActive === false ? 'border-rose-200 bg-rose-50/30' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={shop.bannerImage}
                      alt={shop.name}
                      className="w-10 h-10 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-bold text-xs text-slate-900 truncate">{shop.name}</h4>
                        {shop.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                        {shop.isActive === false && (
                          <span className="text-[9px] bg-rose-100 text-rose-700 px-1.5 rounded font-bold">
                            Inactive
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-semibold uppercase">
                        {shop.category}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => updateShop(shop.id, { isActive: !(shop.isActive !== false) })}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                        shop.isActive === false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {shop.isActive === false ? 'Activate' : 'Hide'}
                    </button>
                    <button
                      onClick={() => handleEditShop(shop)}
                      className="p-1.5 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 text-xs font-bold flex items-center gap-1 transition"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2 rounded-xl">
                  <div className="flex items-center gap-1.5 text-slate-700 truncate">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <span className="text-[11px] font-mono">{shop.phone}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-700 truncate font-semibold">
                    <MessageCircle className="w-3 h-3 text-emerald-500" />
                    <span className="text-[11px] font-mono">+{shop.whatsappNumber}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-600 space-y-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span className="text-[11px] leading-tight line-clamp-1">{shop.address}</span>
                    </div>
                    <a
                      href={buildGoogleMapsPlaceUrl(shop.coordinates[0], shop.coordinates[1], shop.address)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-blue-600 font-bold hover:underline shrink-0 flex items-center gap-0.5"
                    >
                      <span>Maps</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                  <div className="text-[10px] text-slate-400 pl-5 font-mono">
                    Pin: {shop.coordinates[0].toFixed(5)}, {shop.coordinates[1].toFixed(5)}{shop.pincode ? ` • ${shop.pincode}` : ''}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100">
                  <span className="text-[11px] text-slate-500">
                    Owner: <strong className="text-slate-800">{shop.ownerName || 'Unassigned'}</strong>
                  </span>

                  <button
                    onClick={() => {
                      if (confirm(`Delete ${shop.name}?`)) {
                        deleteShop(shop.id);
                      }
                    }}
                    className="text-[11px] text-rose-500 hover:text-rose-700 font-semibold flex items-center gap-0.5"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOMERS MANAGEMENT */}
      {activeTab === 'customers' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800">Registered Customers</h3>
            <button
              type="button"
              onClick={() => openAddUserModal('customer')}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Customer</span>
            </button>
          </div>

          {filteredCustomers.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6 bg-white rounded-2xl border border-slate-200">
              No matching customers found.
            </p>
          ) : (
            filteredCustomers.map((cust) =>
              renderUserCard(
                cust,
                'bg-emerald-100 text-emerald-800',
                'Customer',
                cust.area ? (
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Zone: {cust.area}, {cust.city || 'Bengaluru'}{cust.pincode ? ` - ${cust.pincode}` : ''}
                  </p>
                ) : undefined
              )
            )
          )}
        </div>
      )}

      {/* TAB 3: SHOP OWNERS MANAGEMENT */}
      {activeTab === 'owners' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800">Shop Owners Directory</h3>
            <button
              type="button"
              onClick={() => openAddUserModal('store_owner')}
              className="px-2.5 py-1.5 rounded-xl bg-purple-600 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Owner</span>
            </button>
          </div>

          {filteredOwners.map((owner) => {
            const assignedShop = allShops.find(
              (s) => s.id === owner.assignedShopId || s.ownerId === owner.id
            );
            return renderUserCard(
              owner,
              'bg-purple-100 text-purple-800',
              'Shop Owner',
              <div className="mt-1 flex items-center gap-2">
                {assignedShop ? (
                  <button
                    type="button"
                    onClick={() => handleEditShop(assignedShop)}
                    className="text-[10px] text-purple-700 font-bold hover:underline"
                  >
                    🏬 Linked Store: {assignedShop.name} (Edit Store)
                  </button>
                ) : (
                  <span className="text-[10px] text-amber-600 font-semibold">No store linked yet</span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: DELIVERY DRIVERS MANAGEMENT */}
      {activeTab === 'riders' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800">Delivery Fleet Directory</h3>
            <button
              type="button"
              onClick={() => openAddUserModal('delivery_agent')}
              className="px-2.5 py-1.5 rounded-xl bg-blue-600 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Driver</span>
            </button>
          </div>

          {filteredDrivers.map((rider) =>
            renderUserCard(
              rider,
              'bg-blue-100 text-blue-800',
              'Driver',
              <p className="text-[10px] text-blue-700 font-bold mt-0.5 flex items-center gap-1">
                <Bike className="w-3 h-3" />
                <span>
                  {rider.vehicleType?.toUpperCase() || 'BIKE'} ({rider.vehicleNumber || 'KA-XX'})
                </span>
              </p>
            )
          )}
        </div>
      )}

      {/* TAB 5: ORDERS MANAGEMENT */}
      {activeTab === 'orders' && (
        <div className="space-y-2.5">
          {filteredOrders.map((ord) => (
            <div
              key={ord.id}
              className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-sm text-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">#{ord.orderNumber}</span>
                  <span className="text-[10px] uppercase font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                    {ord.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openOrderEditor(ord)}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold flex items-center gap-1"
                >
                  <Edit className="w-3 h-3" />
                  <span>Manage</span>
                </button>
              </div>
              <p className="text-slate-700 text-[11px]">
                <strong>From:</strong> {ord.shopName} ➔ <strong>To:</strong> {ord.customerName} ({ord.customerPhone})
              </p>
              <p className="text-slate-500 text-[10px] truncate">Drop: {ord.customerAddress}</p>
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                <span>Rider: <strong className="text-slate-800">{ord.deliveryPartnerName || 'Unassigned'}</strong></span>
                <span>Fee: <strong className="text-emerald-700">₹{ord.estimatedDeliveryFee}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 6: SERVICE AREAS & PLATFORM SETTINGS */}
      {activeTab === 'platform' && (
        <div className="space-y-4">
          {/* Popular Service Areas */}
          <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  Google Maps Service Areas
                </h3>
                <p className="text-[10px] text-slate-500">Quick-select neighborhood hubs shown to customers</p>
              </div>
              <button
                type="button"
                onClick={() => openLocModal('add')}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Area</span>
              </button>
            </div>

            <div className="space-y-2">
              {popularLocations.map((loc, idx) => {
                const locId = loc.id || `loc-${idx + 1}`;
                return (
                  <div
                    key={locId}
                    className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">{loc.name}</p>
                      <p className="text-[10px] text-slate-500 line-clamp-1">{loc.address}</p>
                      <p className="text-[10px] font-mono text-slate-400">
                        {loc.area}, {loc.city}{loc.pincode ? ` (${loc.pincode})` : ''} • {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openLocModal('edit', loc, idx)}
                        className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700"
                      >
                        <Edit className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePopularLocation(locId)}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Non-Confidential Platform Settings */}
          <form
            onSubmit={handleSaveSettings}
            className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3"
          >
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-slate-700" />
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  Platform Basic Info & Config
                </h3>
                <p className="text-[10px] text-slate-500">Branding, support helpline, announcement banner & Google API key</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">App Name</label>
                <input
                  type="text"
                  value={settingsDraft.appName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, appName: e.target.value })}
                  className="w-full p-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Default City</label>
                <input
                  type="text"
                  value={settingsDraft.defaultCity}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, defaultCity: e.target.value })}
                  className="w-full p-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Tagline</label>
              <input
                type="text"
                value={settingsDraft.tagline}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })}
                className="w-full p-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Home Banner Notice (Shown to users)</label>
              <input
                type="text"
                value={settingsDraft.bannerNotice}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, bannerNotice: e.target.value })}
                placeholder="Announcement or service update..."
                className="w-full p-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Support Phone</label>
                <input
                  type="text"
                  value={settingsDraft.supportPhone}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, supportPhone: e.target.value })}
                  className="w-full p-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Support WhatsApp</label>
                <input
                  type="text"
                  value={settingsDraft.supportWhatsapp}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, supportWhatsapp: e.target.value })}
                  className="w-full p-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Support Email</label>
              <input
                type="email"
                value={settingsDraft.supportEmail}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })}
                className="w-full p-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                Google Maps Places API Key (Optional)
              </label>
              <input
                type="text"
                value={settingsDraft.googleMapsApiKey || ''}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, googleMapsApiKey: e.target.value })}
                placeholder="AIza... (Leave blank for built-in zero-key map & geocoder)"
                className="w-full p-2 rounded-xl border border-slate-200 text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              <span>{settingsSaved ? 'Platform Settings Saved!' : 'Save Non-Confidential Platform Info'}</span>
            </button>
          </form>
        </div>
      )}

      {/* USER ADD / EDIT MODAL (Basic Non-Confidential Info Only) */}
      {userEditor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" />
                <div>
                  <h3 className="font-bold text-sm">
                    {userEditor.mode === 'add' ? 'Add' : 'Edit'} {userEditor.role.replace('_', ' ').toUpperCase()} Info
                  </h3>
                  <p className="text-[10px] text-slate-400">Basic non-confidential profile fields only</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUserEditor(null)}
                className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              {userFormError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-[11px]">
                  {userFormError}
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-[10px] text-slate-600">
                <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  Confidential passwords cannot be viewed or modified by Admin. Pre-created users activate their own encrypted password via Register.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={userEditor.name}
                  onChange={(e) => setUserEditor({ ...userEditor, name: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Authenticated Gmail *</label>
                  <input
                    type="email"
                    required
                    value={userEditor.email}
                    onChange={(e) => setUserEditor({ ...userEditor, email: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={userEditor.phone}
                    onChange={(e) => setUserEditor({ ...userEditor, phone: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              {userEditor.role === 'store_owner' && (
                <div>
                  <label className="block font-bold text-purple-900 mb-1">Linked Store</label>
                  <select
                    value={userEditor.assignedShopId}
                    onChange={(e) => setUserEditor({ ...userEditor, assignedShopId: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-purple-200 bg-purple-50/40"
                  >
                    <option value="">-- No Store Linked --</option>
                    {allShops.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.area})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {userEditor.role === 'delivery_agent' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-blue-900 mb-1">Vehicle Type</label>
                    <select
                      value={userEditor.vehicleType}
                      onChange={(e) =>
                        setUserEditor({ ...userEditor, vehicleType: e.target.value as any })
                      }
                      className="w-full p-2.5 rounded-xl border border-blue-200 bg-white"
                    >
                      <option value="bike">Bike</option>
                      <option value="scooter">Scooter</option>
                      <option value="load_auto">Load Auto</option>
                      <option value="mini_truck">Mini Truck</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-blue-900 mb-1">Vehicle Number</label>
                    <input
                      type="text"
                      value={userEditor.vehicleNumber}
                      onChange={(e) => setUserEditor({ ...userEditor, vehicleNumber: e.target.value })}
                      placeholder="KA-01-XX-0000"
                      className="w-full p-2.5 rounded-xl border border-blue-200"
                    />
                  </div>
                </div>
              )}

              {/* Google Maps Registered Address Block */}
              <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-950">Registered Address & GPS Pin</span>
                  <button
                    type="button"
                    onClick={() => setIsUserMapOpen(true)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold flex items-center gap-1"
                  >
                    <MapPin className="w-3 h-3 text-rose-400" />
                    <span>Pin on Google Maps</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={userEditor.address}
                  onChange={(e) => setUserEditor({ ...userEditor, address: e.target.value })}
                  placeholder="Full registered address"
                  className="w-full p-2 rounded-xl border border-blue-200 bg-white"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    value={userEditor.area}
                    onChange={(e) => setUserEditor({ ...userEditor, area: e.target.value })}
                    placeholder="Area"
                    className="p-2 rounded-xl border border-blue-200 bg-white"
                  />
                  <input
                    type="text"
                    value={userEditor.city}
                    onChange={(e) => setUserEditor({ ...userEditor, city: e.target.value })}
                    placeholder="City"
                    className="p-2 rounded-xl border border-blue-200 bg-white"
                  />
                  <input
                    type="text"
                    value={userEditor.pincode}
                    onChange={(e) => setUserEditor({ ...userEditor, pincode: e.target.value })}
                    placeholder="Pincode"
                    className="p-2 rounded-xl border border-blue-200 bg-white font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={userEditor.isVerified}
                    onChange={(e) => setUserEditor({ ...userEditor, isVerified: e.target.checked })}
                    className="w-4 h-4 rounded"
                  />
                  <span>Verified Profile</span>
                </label>
                <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={userEditor.isActive}
                    onChange={(e) => setUserEditor({ ...userEditor, isActive: e.target.checked })}
                    className="w-4 h-4 rounded"
                  />
                  <span>Account Active</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4 text-emerald-400" />
                <span>Save Non-Confidential Profile</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ORDER MANAGE MODAL */}
      {orderToEdit && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">Manage Order #{orderToEdit.orderNumber}</h3>
                <p className="text-[10px] text-slate-400">{orderToEdit.shopName} ➔ {orderToEdit.customerName}</p>
              </div>
              <button
                type="button"
                onClick={() => setOrderToEdit(null)}
                className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOrder} className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Order Status</label>
                <select
                  value={orderStatusDraft}
                  onChange={(e) => setOrderStatusDraft(e.target.value as OrderStatus)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="pending_vendor_accept">Pending Vendor Accept</option>
                  <option value="accepted_by_vendor">Accepted by Vendor</option>
                  <option value="delivery_assigned">Delivery Assigned</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Assign Delivery Partner</label>
                <select
                  value={orderPartnerIdDraft}
                  onChange={(e) => setOrderPartnerIdDraft(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="">-- Unassigned --</option>
                  {deliveryAgents.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.vehicleType} • {r.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-950">Delivery Address</span>
                  <button
                    type="button"
                    onClick={() => setIsOrderMapOpen(true)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold flex items-center gap-1"
                  >
                    <MapPin className="w-3 h-3 text-rose-400" />
                    <span>Pin on Maps</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={orderAddressDraft}
                  onChange={(e) => setOrderAddressDraft(e.target.value)}
                  className="w-full p-2 rounded-xl border border-blue-200 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Delivery Fee (₹)</label>
                  <input
                    type="number"
                    value={orderFeeDraft}
                    onChange={(e) => setOrderFeeDraft(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Area</label>
                  <input
                    type="text"
                    value={orderAreaDraft}
                    onChange={(e) => setOrderAreaDraft(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Delivery Notes</label>
                <input
                  type="text"
                  value={orderNotesDraft}
                  onChange={(e) => setOrderNotesDraft(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4 text-emerald-400" />
                <span>Update Order Details</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SERVICE AREA ADD / EDIT MODAL */}
      {locEditor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {locEditor.mode === 'add' ? 'Add Service Area' : 'Edit Service Area'}
              </h3>
              <button
                type="button"
                onClick={() => setLocEditor(null)}
                className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveLocation} className="p-4 space-y-3 text-xs">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsLocMapOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-bold flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-rose-400" />
                  <span>Select Registered Place on Google Maps</span>
                </button>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Display Name *</label>
                <input
                  type="text"
                  required
                  value={locEditor.name}
                  onChange={(e) => setLocEditor({ ...locEditor, name: e.target.value })}
                  placeholder="e.g. Indiranagar 100ft Rd"
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Registered Address</label>
                <input
                  type="text"
                  required
                  value={locEditor.address}
                  onChange={(e) => setLocEditor({ ...locEditor, address: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={locEditor.area}
                  onChange={(e) => setLocEditor({ ...locEditor, area: e.target.value })}
                  placeholder="Area"
                  className="p-2 rounded-xl border border-slate-200"
                />
                <input
                  type="text"
                  value={locEditor.city}
                  onChange={(e) => setLocEditor({ ...locEditor, city: e.target.value })}
                  placeholder="City"
                  className="p-2 rounded-xl border border-slate-200"
                />
                <input
                  type="text"
                  value={locEditor.pincode}
                  onChange={(e) => setLocEditor({ ...locEditor, pincode: e.target.value })}
                  placeholder="Pincode"
                  className="p-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-emerald-600 text-white font-bold text-xs"
              >
                Save Service Area
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Google Maps Picker Modals for Admin Editors */}
      <GoogleAddressPickerModal
        isOpen={isUserMapOpen}
        onClose={() => setIsUserMapOpen(false)}
        onConfirm={(resolved: ResolvedAddress) => {
          if (!userEditor) return;
          setUserEditor({
            ...userEditor,
            address: resolved.formattedAddress,
            area: resolved.area || userEditor.area,
            city: resolved.city || userEditor.city,
            pincode: resolved.pincode || userEditor.pincode,
            coordinates: [resolved.lat, resolved.lng]
          });
        }}
        initialLat={userEditor?.coordinates?.[0] || 12.9716}
        initialLng={userEditor?.coordinates?.[1] || 77.6412}
        initialAddress={userEditor?.address || ''}
        title="Admin: Pin Registered User Address"
        subtitle="Select exact Google Maps address for this non-confidential profile"
      />

      <GoogleAddressPickerModal
        isOpen={isOrderMapOpen}
        onClose={() => setIsOrderMapOpen(false)}
        onConfirm={(resolved: ResolvedAddress) => {
          setOrderAddressDraft(resolved.formattedAddress);
          if (resolved.area) setOrderAreaDraft(resolved.area);
          setOrderCoordsDraft([resolved.lat, resolved.lng]);
        }}
        initialLat={orderCoordsDraft[0]}
        initialLng={orderCoordsDraft[1]}
        initialAddress={orderAddressDraft}
        title="Admin: Update Order Delivery Pin"
        subtitle="Pin the exact drop-off location on Google Maps"
      />

      <GoogleAddressPickerModal
        isOpen={isLocMapOpen}
        onClose={() => setIsLocMapOpen(false)}
        onConfirm={(resolved: ResolvedAddress) => {
          if (!locEditor) return;
          setLocEditor({
            ...locEditor,
            name: locEditor.name || resolved.name || resolved.area,
            address: resolved.formattedAddress,
            area: resolved.area || locEditor.area,
            city: resolved.city || locEditor.city,
            pincode: resolved.pincode || locEditor.pincode,
            lat: resolved.lat,
            lng: resolved.lng
          });
        }}
        initialLat={locEditor?.lat || 12.9716}
        initialLng={locEditor?.lng || 77.6412}
        initialAddress={locEditor?.address || ''}
        title="Admin: Pin Service Area Hub"
        subtitle="Search neighborhood landmark on Google Maps"
      />
    </div>
  );
};
