import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserRole, CategoryType } from '../types';
import { GoogleAddressPickerModal } from './GoogleAddressPickerModal';
import { ResolvedAddress } from '../services/geocoding';
import {
  X,
  User,
  Store,
  Bike,
  Shield,
  Mail,
  Phone,
  Lock,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  MapPin,
  LogOut,
  CheckCircle2,
  KeyRound
} from 'lucide-react';

interface AuthFormContentProps {
  onSuccess?: () => void;
}

export const AuthFormContent: React.FC<AuthFormContentProps> = ({ onSuccess }) => {
  const {
    authModalRole,
    setAuthModalRole,
    authModalTab,
    setAuthModalTab,
    login,
    register
  } = useApp();

  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Customer & Store Location states (populated via Google Maps Picker)
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [pincode, setPincode] = useState('');
  const [coordinates, setCoordinates] = useState<[number, number] | undefined>(undefined);
  const [isMapPickerOpen, setIsMapPickerOpen] = useState(false);

  // Store owner extra registration fields
  const [storeName, setStoreName] = useState('');
  const [storeCategory, setStoreCategory] = useState<CategoryType>('groceries');
  const [storeWhatsapp, setStoreWhatsapp] = useState('');

  // Delivery agent extra registration fields
  const [vehicleType, setVehicleType] = useState<'bike' | 'scooter' | 'load_auto' | 'mini_truck'>('bike');
  const [vehicleNumber, setVehicleNumber] = useState('');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const roleMeta: Record<UserRole, { title: string; subtitle: string; icon: React.ReactNode; color: string; badge: string }> = {
    customer: {
      title: 'Customer Portal',
      subtitle: 'Authenticate to order from nearby stores & track deliveries',
      icon: <User className="w-4 h-4" />,
      color: 'bg-emerald-600',
      badge: 'Customer'
    },
    store_owner: {
      title: 'Store Access Login',
      subtitle: 'Manage your shop, pin registered Google address & accept orders',
      icon: <Store className="w-4 h-4" />,
      color: 'bg-purple-600',
      badge: 'Shop Owner'
    },
    delivery_agent: {
      title: 'Delivery Partner Portal',
      subtitle: 'Sign in to accept pickup jobs & live route navigation',
      icon: <Bike className="w-4 h-4" />,
      color: 'bg-blue-600',
      badge: 'Rider / Driver'
    },
    super_admin: {
      title: 'Super Admin Portal',
      subtitle: 'Encrypted master access to manage stores, users & non-confidential info',
      icon: <Shield className="w-4 h-4" />,
      color: 'bg-slate-900',
      badge: 'Super Admin'
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const res = await login(email, password, authModalRole);
      if (!res.success) {
        setErrorMessage(res.error || 'Authentication failed. Please verify your credentials.');
      } else if (onSuccess) {
        onSuccess();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter carefully.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await register({
        name,
        email,
        phone: mobile,
        password,
        role: authModalRole,
        address: address || undefined,
        area: area || undefined,
        city: city || undefined,
        pincode: pincode || undefined,
        coordinates,
        storeName,
        storeCategory,
        storeAddress: address || undefined,
        storeArea: area || undefined,
        storeCity: city || undefined,
        storePincode: pincode || undefined,
        storeCoordinates: coordinates,
        storeWhatsapp: storeWhatsapp || mobile,
        vehicleType,
        vehicleNumber
      });

      if (!res.success) {
        setErrorMessage(res.error || 'Registration failed.');
      } else if (onSuccess) {
        onSuccess();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMapConfirm = (resolved: ResolvedAddress) => {
    setAddress(resolved.formattedAddress);
    setArea(resolved.area);
    setCity(resolved.city);
    setPincode(resolved.pincode);
    setCoordinates([resolved.lat, resolved.lng]);
  };

  return (
    <div className="space-y-3.5">
      {/* Role Selector Tabs */}
      <div className="p-1.5 bg-slate-100 rounded-2xl grid grid-cols-4 gap-1 text-[11px] font-bold">
        {(['customer', 'store_owner', 'delivery_agent', 'super_admin'] as UserRole[]).map((role) => (
          <button
            key={role}
            type="button"
            onClick={() => {
              setAuthModalRole(role);
              setErrorMessage(null);
              if (role === 'super_admin') setAuthModalTab('login');
            }}
            className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition ${
              authModalRole === role
                ? 'bg-white text-slate-900 shadow-sm font-extrabold ring-1 ring-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {role === 'customer' && <User className="w-3.5 h-3.5 text-emerald-600" />}
            {role === 'store_owner' && <Store className="w-3.5 h-3.5 text-purple-600" />}
            {role === 'delivery_agent' && <Bike className="w-3.5 h-3.5 text-blue-600" />}
            {role === 'super_admin' && <Shield className="w-3.5 h-3.5 text-slate-900" />}
            <span className="truncate max-w-full text-[10px]">
              {role === 'customer'
                ? 'Customer'
                : role === 'store_owner'
                ? 'Shop Owner'
                : role === 'delivery_agent'
                ? 'Driver'
                : 'Admin'}
            </span>
          </button>
        ))}
      </div>

      {/* Portal Title Banner */}
      <div className={`p-3 rounded-2xl text-white ${roleMeta[authModalRole].color} flex items-center gap-2.5`}>
        <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
          {roleMeta[authModalRole].icon}
        </div>
        <div>
          <h4 className="font-bold text-xs leading-tight">{roleMeta[authModalRole].title}</h4>
          <p className="text-[10px] text-white/85 leading-tight mt-0.5">{roleMeta[authModalRole].subtitle}</p>
        </div>
      </div>

      {/* Tab Toggle: Sign In vs Register (Super Admin is strictly private Sign In only) */}
      {authModalRole !== 'super_admin' && (
        <div className="flex border-b border-slate-200 text-xs font-bold text-slate-600">
          <button
            type="button"
            onClick={() => {
              setAuthModalTab('login');
              setErrorMessage(null);
            }}
            className={`flex-1 py-2 text-center transition border-b-2 ${
              authModalTab === 'login'
                ? 'border-slate-900 text-slate-900 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Sign In (Authenticated)
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthModalTab('register');
              setErrorMessage(null);
            }}
            className={`flex-1 py-2 text-center transition border-b-2 ${
              authModalTab === 'register'
                ? 'border-slate-900 text-slate-900 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Register Account
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Login vs Register Forms */}
      {authModalTab === 'login' || authModalRole === 'super_admin' ? (
        <form onSubmit={handleLoginSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              {authModalRole === 'super_admin' ? 'Admin Gmail or Registered Mobile' : 'Authenticated Gmail or Mobile Number'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter registered Gmail or 10-digit mobile"
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your confidential password"
                className="w-full text-xs pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {authModalRole === 'super_admin' && (
            <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-900 space-y-0.5">
              <div className="flex items-center gap-1.5 font-bold text-amber-950">
                <Shield className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Encrypted Cryptographic Auth (Zero DB Storage)</span>
              </div>
              <p className="text-[10px] text-amber-800 leading-tight">
                Admin credentials are verified strictly via salted SHA-256 hashes and are never stored in any database.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3 rounded-2xl text-white font-bold text-xs shadow-md transition active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-60 ${roleMeta[authModalRole].color}`}
          >
            <span>{isSubmitting ? 'Authenticating...' : `Authenticate & Sign In as ${roleMeta[authModalRole].badge}`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      ) : (
        <form onSubmit={handleRegisterSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ramesh Gupta"
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Gmail / Email <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@gmail.com"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit phone"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Password <span className="text-rose-500">*</span>
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 4 chars"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Confirm Password <span className="text-rose-500">*</span>
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={4}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {/* Exact Google Maps Address Upload for Customer & Store Owner */}
          {(authModalRole === 'customer' || authModalRole === 'store_owner') && (
            <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-blue-950 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  {authModalRole === 'store_owner' ? 'Exact Store Address' : 'Exact Delivery Address'}
                </span>
                <button
                  type="button"
                  onClick={() => setIsMapPickerOpen(true)}
                  className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-bold hover:bg-blue-700 transition"
                >
                  📍 Pick on Google Maps
                </button>
              </div>
              <input
                type="text"
                required={authModalRole === 'store_owner'}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Tap 'Pick on Google Maps' or type full address"
                className="w-full text-xs p-2 rounded-xl border border-blue-200 bg-white"
              />
              {coordinates && (
                <p className="text-[10px] text-emerald-700 font-mono font-semibold">
                  ✓ Pinned ({coordinates[0].toFixed(5)}, {coordinates[1].toFixed(5)}) {pincode ? `• PIN: ${pincode}` : ''}
                </p>
              )}
            </div>
          )}

          {/* Extra Store Owner Fields */}
          {authModalRole === 'store_owner' && (
            <div className="p-3 bg-purple-50 border border-purple-200 rounded-2xl space-y-2">
              <h4 className="font-bold text-xs text-purple-950">🏪 Your Store Details</h4>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="Store / Shop Name *"
                className="w-full text-xs p-2 rounded-xl border border-purple-200 bg-white"
              />
              <select
                value={storeCategory}
                onChange={(e) => setStoreCategory(e.target.value as CategoryType)}
                className="w-full text-xs p-2 rounded-xl border border-purple-200 bg-white"
              >
                <option value="medicine">💊 Medicine & Pharmacy</option>
                <option value="functions">🎪 Big Function Needs (Tents, Chairs, Catering)</option>
                <option value="groceries">🛒 Daily Groceries</option>
                <option value="hardware">🔧 Hardware & Electricals</option>
                <option value="food">🍲 Bulk Catering & Sweets</option>
              </select>
              <input
                type="tel"
                value={storeWhatsapp}
                onChange={(e) => setStoreWhatsapp(e.target.value)}
                placeholder="WhatsApp Number for Orders (defaults to Mobile)"
                className="w-full text-xs p-2 rounded-xl border border-purple-200 bg-white"
              />
            </div>
          )}

          {/* Extra Delivery Partner Fields */}
          {authModalRole === 'delivery_agent' && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl space-y-2">
              <h4 className="font-bold text-xs text-blue-950">🛵 Delivery Vehicle Details</h4>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value as any)}
                  className="w-full text-xs p-2 rounded-xl border border-blue-200 bg-white"
                >
                  <option value="bike">🏍️ Motorbike</option>
                  <option value="scooter">🛵 Scooter</option>
                  <option value="load_auto">🛺 Load Auto (Big Items)</option>
                  <option value="mini_truck">🚚 Mini Truck (Functions)</option>
                </select>
                <input
                  type="text"
                  required
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  placeholder="Plate e.g. KA-03-XX-1234 *"
                  className="w-full text-xs p-2 rounded-xl border border-blue-200 bg-white"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3 rounded-2xl text-white font-bold text-xs shadow-md transition active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-60 ${roleMeta[authModalRole].color}`}
          >
            <span>{isSubmitting ? 'Creating Account...' : `Register & Authenticate as ${roleMeta[authModalRole].badge}`}</span>
            <CheckCircle2 className="w-4 h-4" />
          </button>
        </form>
      )}

      <GoogleAddressPickerModal
        isOpen={isMapPickerOpen}
        onClose={() => setIsMapPickerOpen(false)}
        onConfirm={handleMapConfirm}
        initialLat={coordinates?.[0]}
        initialLng={coordinates?.[1]}
        initialAddress={address}
        title={authModalRole === 'store_owner' ? 'Pin Exact Shop Location' : 'Pin Exact Delivery Address'}
      />
    </div>
  );
};

export const AuthModal: React.FC = () => {
  const {
    currentUser,
    isAuthModalOpen,
    setIsAuthModalOpen,
    logout,
    changeOwnPassword,
    updateOwnProfile
  } = useApp();

  const [mode, setMode] = useState<'profile' | 'switch' | 'password'>('profile');
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [isAddressPickerOpen, setIsAddressPickerOpen] = useState(false);

  if (!isAuthModalOpen) return null;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    const res = await changeOwnPassword(currPass, newPass);
    if (res.success) {
      setPassMsg({ ok: true, text: 'Password updated and encrypted successfully.' });
      setCurrPass('');
      setNewPass('');
    } else {
      setPassMsg({ ok: false, text: res.error || 'Could not update password.' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm leading-tight">
              {currentUser && mode !== 'switch' ? 'Account & Authentication' : 'PickIt Authenticated Login'}
            </h3>
            <p className="text-[11px] text-slate-300">
              {currentUser && mode !== 'switch'
                ? 'Signed in • Non-confidential profile info & security'
                : 'Every portal switch requires valid credential verification'}
            </p>
          </div>
          <button
            onClick={() => {
              setMode('profile');
              setIsAuthModalOpen(false);
            }}
            aria-label="Close authentication modal"
            className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center hover:bg-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-nav when signed in */}
        {currentUser && (
          <div className="p-1.5 bg-slate-100 border-b border-slate-200 grid grid-cols-3 gap-1 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setMode('profile')}
              className={`py-2 rounded-xl transition ${mode === 'profile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
            >
              My Profile
            </button>
            <button
              type="button"
              onClick={() => setMode('password')}
              className={`py-2 rounded-xl transition ${mode === 'password' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
            >
              Security
            </button>
            <button
              type="button"
              onClick={() => setMode('switch')}
              className={`py-2 rounded-xl transition ${mode === 'switch' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
            >
              Switch Account
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {!currentUser || mode === 'switch' ? (
            <AuthFormContent
              onSuccess={() => {
                setMode('profile');
                setIsAuthModalOpen(false);
              }}
            />
          ) : mode === 'profile' ? (
            <div className="space-y-3.5">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-extrabold text-base">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">{currentUser.name}</h4>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {currentUser.role.replace('_', ' ')}
                    </span>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200 space-y-1 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" /> {currentUser.email}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" /> {currentUser.phone}
                  </p>
                  {currentUser.address && (
                    <p className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span className="leading-snug">{currentUser.address}</span>
                    </p>
                  )}
                </div>
              </div>

              {currentUser.role !== 'super_admin' && (
                <button
                  type="button"
                  onClick={() => setIsAddressPickerOpen(true)}
                  className="w-full py-2.5 px-3 rounded-2xl bg-blue-50 border border-blue-200 text-blue-800 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-blue-100 transition"
                >
                  <MapPin className="w-4 h-4 text-rose-500" />
                  <span>Update My Exact Registered Google Maps Address</span>
                </button>
              )}

              <p className="text-[10px] text-slate-400 text-center">
                Basic non-confidential details are synchronized with Super Admin directory. Confidential passwords remain private and encrypted.
              </p>

              <button
                type="button"
                onClick={() => {
                  logout();
                  setIsAuthModalOpen(false);
                }}
                className="w-full py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out Completely</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-700 flex items-start gap-2">
                <KeyRound className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <span>
                  Change your private login password. Admin never sees or accesses your confidential password.
                </span>
              </div>

              {passMsg && (
                <div
                  className={`p-2.5 rounded-xl text-xs border ${
                    passMsg.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {passMsg.text}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={currPass}
                  onChange={(e) => setCurrPass(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">New Password (min 4 chars)</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <button
                type="submit"
                disabled={currentUser.role === 'super_admin'}
                className="w-full py-3 rounded-2xl bg-slate-900 text-white font-bold text-xs disabled:opacity-50"
              >
                Update Encrypted Password
              </button>
            </form>
          )}
        </div>
      </div>

      <GoogleAddressPickerModal
        isOpen={isAddressPickerOpen}
        onClose={() => setIsAddressPickerOpen(false)}
        onConfirm={(resolved) => {
          updateOwnProfile({
            address: resolved.formattedAddress,
            area: resolved.area,
            city: resolved.city,
            pincode: resolved.pincode,
            coordinates: [resolved.lat, resolved.lng]
          });
        }}
        initialLat={currentUser?.coordinates?.[0]}
        initialLng={currentUser?.coordinates?.[1]}
        initialAddress={currentUser?.address}
      />
    </div>
  );
};
