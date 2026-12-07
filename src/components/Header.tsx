import React from 'react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import {
  MapPin,
  Navigation,
  ChevronDown,
  Store,
  Bike,
  User,
  Shield,
  PlusCircle,
  LogIn,
  LogOut
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    userLocation,
    setIsLocationModalOpen,
    setIsAddStoreModalOpen,
    currentUser,
    logout,
    platformSettings,
    setIsAuthModalOpen,
    setAuthModalRole,
    setAuthModalTab,
    isCloudActive,
    setIsCloudModalOpen,
    detectCurrentGPSLocation,
    isDetectingGPS
  } = useApp();

  const roleStyles: Record<UserRole, { badge: string; color: string; icon: React.ReactNode }> = {
    customer: {
      badge: 'Customer',
      color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <User className="w-3 h-3 text-emerald-600" />
    },
    store_owner: {
      badge: 'Shop Owner',
      color: 'bg-purple-50 text-purple-800 border-purple-200',
      icon: <Store className="w-3 h-3 text-purple-600" />
    },
    delivery_agent: {
      badge: 'Driver',
      color: 'bg-blue-50 text-blue-800 border-blue-200',
      icon: <Bike className="w-3 h-3 text-blue-600" />
    },
    super_admin: {
      badge: 'Super Admin',
      color: 'bg-slate-900 text-white border-slate-700',
      icon: <Shield className="w-3 h-3 text-amber-400" />
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3.5 py-2.5 shadow-sm">
      {/* Top row: Brand & Profile/Auth Pill */}
      <div className="flex items-center justify-between mb-2">
        {/* Brand */}
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-green-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
            <span className="text-xl font-extrabold tracking-tighter">P</span>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-lg font-black tracking-tight text-slate-900 leading-none">
                {platformSettings.appName || 'PickIt'}
              </h1>
              <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase">Hyperlocal</span>
            </div>
            <p className="text-[10px] text-slate-500 font-medium leading-none mt-0.5 truncate max-w-[160px]">
              {platformSettings.tagline}
            </p>
          </div>
        </div>

        {/* Right Action Icons: Cloud Sync + Add Shop + Account Pill + Logout */}
        <div className="flex items-center gap-1.5">
          {/* Cloud Database Connection Indicator */}
          <button
            onClick={() => setIsCloudModalOpen(true)}
            className={`flex items-center gap-1 px-2 py-1.5 rounded-full text-xs font-bold transition active:scale-95 ${
              isCloudActive
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
            title="Realtime Multi-Phone Cloud Database Status"
          >
            <span className={`w-2 h-2 rounded-full ${isCloudActive ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            <span className="text-[10px] hidden xs:inline">{isCloudActive ? 'Live' : 'Local'}</span>
          </button>

          {/* Add Shop button (strictly super admin or store owner) */}
          {(currentUser?.role === 'super_admin' || currentUser?.role === 'store_owner') && (
            <button
              onClick={() => setIsAddStoreModalOpen(true)}
              className="flex items-center gap-1 px-2 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold active:scale-95 transition"
              title="List a new shop"
            >
              <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden xs:inline">Shop</span>
            </button>
          )}

          {/* Account Profile / Switcher Pill */}
          {currentUser ? (
            <>
              <button
                onClick={() => {
                  setAuthModalRole(currentUser.role);
                  setIsAuthModalOpen(true);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-bold transition active:scale-95 shadow-sm ${roleStyles[currentUser.role].color}`}
                title="Click to view profile or security"
              >
                {roleStyles[currentUser.role].icon}
                <span className="truncate max-w-[70px]">{currentUser.name.split(' ')[0]}</span>
                <span className="text-[9px] uppercase opacity-75 font-semibold hidden xs:inline">
                  ({roleStyles[currentUser.role].badge})
                </span>
              </button>
              <button
                onClick={logout}
                title="Sign Out"
                aria-label="Sign Out"
                className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center active:scale-95 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setAuthModalTab('login');
                setIsAuthModalOpen(true);
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold shadow-sm active:scale-95 transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom row: Location Selector Bar */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setIsLocationModalOpen(true)}
          className="flex-1 flex items-center gap-2 bg-slate-100 hover:bg-slate-200/80 active:scale-[0.99] transition px-3 py-1.5 rounded-xl text-left border border-slate-200/60"
        >
          <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <MapPin className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-900 truncate">{userLocation.name}</span>
              <span className="text-[10px] text-slate-400">({userLocation.area})</span>
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0 ml-auto" />
            </div>
            <p className="text-[10px] text-slate-500 truncate leading-tight">{userLocation.address}</p>
          </div>
        </button>

        {/* GPS Quick Detect Button */}
        <button
          onClick={detectCurrentGPSLocation}
          disabled={isDetectingGPS}
          title="Detect Current GPS Location"
          className="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0 active:scale-95 transition"
        >
          <Navigation className={`w-4 h-4 ${isDetectingGPS ? 'animate-spin text-emerald-700' : ''}`} />
        </button>
      </div>
    </header>
  );
};
