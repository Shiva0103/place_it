import React from 'react';
import { useApp } from '../context/AppContext';
import { CategoryFilter } from './CategoryFilter';
import { ShopCard } from './ShopCard';
import { Search, MapPin, Sparkles, Plus, AlertCircle } from 'lucide-react';

export const CustomerHome: React.FC = () => {
  const {
    shops,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    userLocation,
    platformSettings,
    currentUser,
    setIsAddStoreModalOpen,
    setIsLocationModalOpen
  } = useApp();

  // Filter shops by category and search term
  const filteredShops = shops.filter((shop) => {
    const matchesCategory =
      selectedCategory === 'all' || shop.category === selectedCategory;

    const query = searchQuery.toLowerCase().trim();
    if (!query) return matchesCategory;

    const matchesName = shop.name.toLowerCase().includes(query);
    const matchesSpeciality = shop.specialities.some((s) =>
      s.toLowerCase().includes(query)
    );
    const matchesCategoryLabel = shop.categoryLabel.toLowerCase().includes(query);
    const matchesItem = shop.sampleCatalog?.some((item) =>
      item.name.toLowerCase().includes(query)
    );

    return matchesCategory && (matchesName || matchesSpeciality || matchesCategoryLabel || matchesItem);
  });

  return (
    <div className="pb-24 space-y-3">
      {/* Search Bar */}
      <div className="px-3.5 pt-2">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search stores, medicines, event needs, groceries..."
            className="w-full text-xs pl-10 pr-4 py-3 rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 bg-slate-100 rounded-full w-5 h-5 flex items-center justify-center"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Admin-Managed Platform Banner Notice */}
      {platformSettings.bannerNotice && (
        <div className="px-3.5">
          <div className="bg-slate-900 text-white rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-[11px] shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-medium truncate">{platformSettings.bannerNotice}</span>
          </div>
        </div>
      )}

      {/* Quick Need Banners (Big Functions & Medicine Highlight) */}
      <div className="px-3.5">
        <div className="grid grid-cols-2 gap-2">
          {/* Function needs banner */}
          <button
            onClick={() => setSelectedCategory('functions')}
            className="p-3 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white text-left shadow-md shadow-amber-500/15 active:scale-[0.98] transition overflow-hidden relative"
          >
            <span className="text-xl">🎪</span>
            <h4 className="font-extrabold text-xs mt-1 leading-tight">Big Function Needs</h4>
            <p className="text-[10px] text-amber-100 leading-tight mt-0.5">Tents, Chairs, Sound, Catering</p>
          </button>

          {/* Medicine banner */}
          <button
            onClick={() => setSelectedCategory('medicine')}
            className="p-3 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white text-left shadow-md shadow-rose-500/15 active:scale-[0.98] transition overflow-hidden relative"
          >
            <span className="text-xl">💊</span>
            <h4 className="font-extrabold text-xs mt-1 leading-tight">Emergency Medicine</h4>
            <p className="text-[10px] text-rose-100 leading-tight mt-0.5">24/7 Pharmacies Nearby</p>
          </button>
        </div>
      </div>

      {/* Categories Horizontal Carousel */}
      <div>
        <div className="px-3.5 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Explore Categories
          </span>
          <span className="text-[11px] text-slate-500">
            {shops.length} verified stores
          </span>
        </div>
        <CategoryFilter />
      </div>

      {/* Local Store Results Count & Location Notice */}
      <div className="px-3.5 flex items-center justify-between text-xs text-slate-600">
        <div className="flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-emerald-600" />
          <span className="font-semibold text-slate-900">Stores near {userLocation.area}</span>
        </div>
        <button
          onClick={() => setIsLocationModalOpen(true)}
          className="text-emerald-700 font-bold hover:underline text-[11px]"
        >
          Change
        </button>
      </div>

      {/* Shop Cards Grid / Feed */}
      <div className="px-3.5 space-y-3">
        {filteredShops.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-slate-200">
            <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="font-bold text-sm text-slate-800">No stores found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              No shops match your search in {userLocation.area}. You can add any store easily!
            </p>
            {(currentUser?.role === 'super_admin' || currentUser?.role === 'store_owner') ? (
              <button
                onClick={() => setIsAddStoreModalOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-600/20 active:scale-95 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add This Store Now</span>
              </button>
            ) : (
              <button
                onClick={() => setIsLocationModalOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-md active:scale-95 transition"
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>Change Google Maps Location</span>
              </button>
            )}
          </div>
        ) : (
          filteredShops.map((shop) => (
            <ShopCard key={shop.id} shop={shop} />
          ))
        )}
      </div>
    </div>
  );
};

