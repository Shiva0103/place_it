import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { UserLocation } from '../types';
import { GoogleAddressPickerModal } from './GoogleAddressPickerModal';
import {
  PlaceSuggestion,
  ResolvedAddress,
  searchRegisteredPlaces,
  resolvePlaceSuggestion,
  buildGoogleMapsSearchQueryUrl
} from '../services/geocoding';
import { X, MapPin, Navigation, Search, Check, Sparkles, Loader2, ExternalLink } from 'lucide-react';

export const LocationModal: React.FC = () => {
  const {
    isLocationModalOpen,
    setIsLocationModalOpen,
    userLocation,
    setUserLocation,
    popularLocations,
    detectCurrentGPSLocation,
    isDetectingGPS,
    updateOwnProfile
  } = useApp();

  const [searchFilter, setSearchFilter] = useState('');
  const [livePlaces, setLivePlaces] = useState<PlaceSuggestion[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [isGooglePickerOpen, setIsGooglePickerOpen] = useState(false);

  useEffect(() => {
    if (!isLocationModalOpen) return;
    const q = searchFilter.trim();
    if (q.length < 2) {
      setLivePlaces([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingPlaces(true);
      try {
        const res = await searchRegisteredPlaces(q, userLocation.lat, userLocation.lng);
        setLivePlaces(res);
      } finally {
        setIsSearchingPlaces(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchFilter, isLocationModalOpen]);

  if (!isLocationModalOpen) return null;

  const applyLocation = (loc: UserLocation) => {
    setUserLocation(loc);
    updateOwnProfile({
      address: loc.address,
      area: loc.area,
      city: loc.city,
      pincode: loc.pincode,
      coordinates: [loc.lat, loc.lng]
    });
    setIsLocationModalOpen(false);
  };

  const handleSelectLivePlace = async (place: PlaceSuggestion) => {
    setIsSearchingPlaces(true);
    try {
      const resolved = await resolvePlaceSuggestion(place);
      applyLocation({
        name: resolved.name,
        address: resolved.formattedAddress,
        area: resolved.area,
        city: resolved.city,
        pincode: resolved.pincode,
        lat: resolved.lat,
        lng: resolved.lng
      });
    } finally {
      setIsSearchingPlaces(false);
    }
  };

  const handleGooglePickerConfirm = (resolved: ResolvedAddress) => {
    applyLocation({
      name: resolved.name || 'Pinned Delivery Address',
      address: resolved.formattedAddress,
      area: resolved.area,
      city: resolved.city,
      pincode: resolved.pincode,
      lat: resolved.lat,
      lng: resolved.lng
    });
  };

  const filteredPopular = popularLocations.filter(
    (loc) =>
      loc.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      loc.area.toLowerCase().includes(searchFilter.toLowerCase()) ||
      loc.address.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
        <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
          {/* Header */}
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 leading-tight">Exact Delivery Location</h3>
                <p className="text-[11px] text-slate-500">Search registered Google Maps addresses or drop pin</p>
              </div>
            </div>
            <button
              onClick={() => setIsLocationModalOpen(false)}
              aria-label="Close location selector"
              className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-4 space-y-3.5 overflow-y-auto">
            {/* Exact Google Maps Pin Picker CTA */}
            <button
              type="button"
              onClick={() => setIsGooglePickerOpen(true)}
              className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-lg active:scale-[0.98] transition"
            >
              <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="text-left flex-1">
                <p className="font-bold text-sm leading-tight flex items-center gap-1.5">
                  <span>Pin Exact Address on Google Maps</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">Search building, street, shop or drag map pin to door</p>
              </div>
            </button>

            {/* GPS Auto Detect CTA */}
            <button
              onClick={async () => {
                await detectCurrentGPSLocation();
                setIsLocationModalOpen(false);
              }}
              disabled={isDetectingGPS}
              className="w-full flex items-center gap-3 p-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 text-white font-semibold text-xs shadow-md shadow-emerald-500/20 active:scale-[0.98] transition"
            >
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Navigation className={`w-4 h-4 text-white ${isDetectingGPS ? 'animate-spin' : ''}`} />
              </div>
              <div className="text-left flex-1">
                <p className="font-bold text-xs leading-tight">Use Live Phone GPS Location</p>
                <p className="text-[10px] text-emerald-100 mt-0.5">Auto-detect coordinates & resolve street address</p>
              </div>
            </button>

            {/* Registered Places Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search building, shop, Plus Code (XJFR+9H) or Google link..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full text-xs pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50"
              />
              {isSearchingPlaces && (
                <Loader2 className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-blue-600 animate-spin" />
              )}
            </div>

            {/* Live Registered Places Results */}
            {livePlaces.length > 0 ? (
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-2 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>Registered Places Matches</span>
                </h4>
                <div className="space-y-1.5">
                  {livePlaces.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => handleSelectLivePlace(place)}
                      className="w-full flex items-start gap-2.5 p-2.5 rounded-xl text-left border border-blue-100 bg-blue-50/40 hover:bg-blue-50 transition"
                    >
                      <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="text-xs font-bold text-slate-900 truncate">{place.mainText}</p>
                          {place.distanceKm !== undefined && (
                            <span className="text-[9px] font-mono text-slate-500 shrink-0">
                              {place.distanceKm < 1
                                ? `${Math.round(place.distanceKm * 1000)}m`
                                : `${place.distanceKm.toFixed(1)}km`}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 line-clamp-2 leading-snug">{place.secondaryText}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              searchFilter.trim().length >= 3 &&
              !isSearchingPlaces && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-[10px] text-slate-600">
                  <span>New building not listed? Open in Google Maps &amp; paste its link or Plus Code:</span>
                  <a
                    href={buildGoogleMapsSearchQueryUrl(searchFilter.trim())}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 font-bold shrink-0 hover:underline flex items-center gap-0.5"
                  >
                    <span>Google Maps</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              )
            )}

            {/* Admin-Managed Service Areas list */}
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Service Areas & Landmarks
              </h4>
              <div className="space-y-2">
                {filteredPopular.map((loc, idx) => {
                  const isSelected = userLocation.area === loc.area && userLocation.name === loc.name;
                  return (
                    <button
                      key={loc.id || idx}
                      onClick={() => applyLocation(loc)}
                      className={`w-full flex items-start gap-3 p-2.5 rounded-xl text-left border transition active:scale-[0.99] ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500'
                          : 'border-slate-200/80 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <MapPin className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 truncate">{loc.name}</span>
                          {isSelected && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate leading-tight mt-0.5">
                          {loc.address} {loc.pincode ? `• ${loc.pincode}` : ''}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <GoogleAddressPickerModal
        isOpen={isGooglePickerOpen}
        onClose={() => setIsGooglePickerOpen(false)}
        onConfirm={handleGooglePickerConfirm}
        initialLat={userLocation.lat}
        initialLng={userLocation.lng}
        initialAddress={userLocation.address}
        title="Pin Exact Delivery Address"
        subtitle="Drop pin at your exact building, house, or gate entrance"
      />
    </>
  );
};
