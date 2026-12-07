import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { CategoryType, StoreUpdatePayload } from '../types';
import { GoogleAddressPickerModal } from './GoogleAddressPickerModal';
import { ResolvedAddress, buildGoogleMapsPlaceUrl } from '../services/geocoding';
import {
  X,
  Store,
  MapPin,
  Phone,
  MessageCircle,
  Navigation,
  Save,
  Check,
  User,
  Clock,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';

export const EditStoreModal: React.FC = () => {
  const {
    isEditStoreModalOpen,
    setIsEditStoreModalOpen,
    shopToEdit,
    updateShop,
    currentUser,
    userLocation
  } = useApp();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryType>('medicine');
  const [phone, setPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [lat, setLat] = useState<number>(12.9716);
  const [lng, setLng] = useState<number>(77.6412);
  const [isGooglePickerOpen, setIsGooglePickerOpen] = useState(false);
  const [openTime, setOpenTime] = useState('08:00');
  const [closeTime, setCloseTime] = useState('22:00');
  const [description, setDescription] = useState('');
  const [specialitiesText, setSpecialitiesText] = useState('');
  const [bannerImage, setBannerImage] = useState('');
  const [isVerified, setIsVerified] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');

  const isSuperAdmin = currentUser?.role === 'super_admin';

  // Load shop values into form when opened
  useEffect(() => {
    if (shopToEdit) {
      setName(shopToEdit.name || '');
      setCategory(shopToEdit.category || 'medicine');
      setPhone(shopToEdit.phone || '');
      setWhatsappNumber(shopToEdit.whatsappNumber || '');
      setAddress(shopToEdit.address || '');
      setArea(shopToEdit.area || '');
      setCity(shopToEdit.city || 'Bengaluru');
      setPincode(shopToEdit.pincode || '');
      setLat(shopToEdit.coordinates ? shopToEdit.coordinates[0] : 12.9716);
      setLng(shopToEdit.coordinates ? shopToEdit.coordinates[1] : 77.6412);
      setOpenTime(shopToEdit.openTime || '08:00');
      setCloseTime(shopToEdit.closeTime || '22:00');
      setDescription(shopToEdit.description || '');
      setSpecialitiesText(shopToEdit.specialities ? shopToEdit.specialities.join(', ') : '');
      setBannerImage(shopToEdit.bannerImage || '');
      setIsVerified(shopToEdit.isVerified ?? true);
      setIsActive(shopToEdit.isActive ?? true);
      setOwnerName(shopToEdit.ownerName || '');
      setOwnerEmail(shopToEdit.ownerEmail || '');
      setOwnerPhone(shopToEdit.ownerPhone || '');
    }
  }, [shopToEdit]);

  if (!isEditStoreModalOpen || !shopToEdit) return null;

  const handleUseCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setAddress(`Lat: ${pos.coords.latitude.toFixed(4)}, Lng: ${pos.coords.longitude.toFixed(4)}, ${area || 'Bengaluru'}`);
      }, (err) => {
        // fallback to active user location in context
        setLat(userLocation.lat);
        setLng(userLocation.lng);
        setAddress(userLocation.address);
        setArea(userLocation.area);
      });
    } else {
      setLat(userLocation.lat);
      setLng(userLocation.lng);
      setAddress(userLocation.address);
      setArea(userLocation.area);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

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

    const updates: StoreUpdatePayload = {
      name: name.trim(),
      category,
      categoryLabel: categoryLabels[category] || 'General Store',
      phone: phone.trim(),
      whatsappNumber: whatsappNumber.trim().replace(/\D/g, ''),
      address: address.trim(),
      area: area.trim(),
      city: city.trim(),
      pincode: pincode.trim() || undefined,
      coordinates: [lat, lng],
      openTime,
      closeTime,
      description: description.trim(),
      specialities: specialitiesText.split(',').map((s) => s.trim()).filter(Boolean),
      bannerImage: bannerImage.trim() || shopToEdit.bannerImage,
      isVerified,
      isActive
    };

    // If super admin, allow updating owner assignment
    if (isSuperAdmin) {
      updates.ownerName = ownerName.trim();
      updates.ownerEmail = ownerEmail.trim();
      updates.ownerPhone = ownerPhone.trim();
    }

    updateShop(shopToEdit.id, updates);
    setIsEditStoreModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <Store className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">
                {isSuperAdmin ? 'Admin: Edit Store & Location' : 'Edit My Store Details'}
              </h3>
              <p className="text-[11px] text-slate-400">
                Update phone numbers, WhatsApp, and exact map location
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsEditStoreModalOpen(false)}
            aria-label="Close edit store modal"
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center hover:bg-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Basic Store Info */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Store Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Store Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryType)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-white"
              >
                <option value="medicine">💊 Medicine & Healthcare (Pharmacy)</option>
                <option value="functions">🎪 Big Function & Event Needs (Tents, Sound, Catering)</option>
                <option value="groceries">🛒 Daily Groceries & Supermarket</option>
                <option value="electronics">📱 Electronics & Appliances</option>
                <option value="hardware">🔧 Hardware & Electrical Supplies</option>
                <option value="food">🍲 Sweets, Snacks & Bulk Catering Food</option>
              </select>
            </div>
          </div>

          {/* CONTACT & WHATSAPP NUMBERS */}
          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>Contact & WhatsApp Numbers</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-emerald-900 mb-1">
                  WhatsApp Number (Orders redirect here) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="e.g. 9845011223"
                  className="w-full text-xs p-2 rounded-xl border border-emerald-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-emerald-900 mb-1">
                  Phone Number (Voice calls)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +91 98450 11223"
                  className="w-full text-xs p-2 rounded-xl border border-emerald-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* STORE LOCATION & GPS COORDINATES */}
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-blue-950">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>Registered Store Location</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsGooglePickerOpen(true)}
                  className="flex items-center gap-1 text-[10px] font-bold text-white bg-slate-900 hover:bg-slate-800 px-2.5 py-1 rounded-lg shadow-xs transition"
                >
                  <MapPin className="w-3 h-3 text-rose-400" />
                  <span>Pin on Google Maps</span>
                </button>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  className="flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-100 hover:bg-blue-200 px-2 py-1 rounded-lg transition"
                >
                  <Navigation className="w-3 h-3" />
                  <span>GPS</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-blue-950 mb-0.5">
                Full Registered Address
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full text-xs p-2 rounded-xl border border-blue-300 bg-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-blue-950 mb-0.5">Area</label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full text-xs p-2 rounded-xl border border-blue-300 bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-blue-950 mb-0.5">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full text-xs p-2 rounded-xl border border-blue-300 bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-blue-950 mb-0.5">Pincode</label>
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="560038"
                  className="w-full text-xs p-2 rounded-xl border border-blue-300 bg-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-blue-950 mb-0.5">Latitude (GPS)</label>
                <input
                  type="number"
                  step="0.000001"
                  value={lat}
                  onChange={(e) => setLat(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs p-2 rounded-xl border border-blue-300 bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-blue-950 mb-0.5">Longitude (GPS)</label>
                <input
                  type="number"
                  step="0.000001"
                  value={lng}
                  onChange={(e) => setLng(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs p-2 rounded-xl border border-blue-300 bg-white font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <p className="text-[10px] text-blue-800">
                * Exact pin ensures riders arrive right at your store gate.
              </p>
              <a
                href={buildGoogleMapsPlaceUrl(lat, lng, address)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-bold text-blue-700 hover:underline flex items-center gap-0.5 shrink-0"
              >
                <span>Open Maps</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          </div>

          {/* Operating Hours */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Opens At</label>
              <input
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Closes At</label>
              <input
                type="time"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          {/* Specialties / Tags */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Specialties / Search Tags (comma separated)
            </label>
            <input
              type="text"
              value={specialitiesText}
              onChange={(e) => setSpecialitiesText(e.target.value)}
              placeholder="e.g. Shamiyana Tents, Banquet Chairs, Sound System"
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
            />
          </div>

          {/* Store Description */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">Store Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
            />
          </div>

          {/* SUPER ADMIN ONLY FIELDS: Owner assignment & verification */}
          {isSuperAdmin && (
            <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-2xl space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-purple-950">
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                <span>Super Admin: Owner Details & Verification</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-purple-950 mb-0.5">Owner Name</label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full text-xs p-2 rounded-xl border border-purple-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-purple-950 mb-0.5">Owner Gmail</label>
                  <input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    className="w-full text-xs p-2 rounded-xl border border-purple-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-purple-950 mb-0.5">Owner Mobile</label>
                  <input
                    type="tel"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    className="w-full text-xs p-2 rounded-xl border border-purple-300 bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isVerified}
                    onChange={(e) => setIsVerified(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
                  />
                  <span>Verified Store Badge</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
                  />
                  <span>Active & Listed</span>
                </label>
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 active:scale-95 transition"
            >
              <Save className="w-4 h-4" />
              <span>Save & Update Store Details</span>
            </button>
          </div>
        </form>
      </div>

      <GoogleAddressPickerModal
        isOpen={isGooglePickerOpen}
        onClose={() => setIsGooglePickerOpen(false)}
        onConfirm={(resolved: ResolvedAddress) => {
          setAddress(resolved.formattedAddress);
          if (resolved.area) setArea(resolved.area);
          if (resolved.city) setCity(resolved.city);
          if (resolved.pincode) setPincode(resolved.pincode);
          setLat(resolved.lat);
          setLng(resolved.lng);
        }}
        initialLat={lat}
        initialLng={lng}
        initialAddress={address}
        title="Pin Registered Store Address"
        subtitle="Search registered building/shop name or drag Google Maps pin to the exact door"
      />
    </div>
  );
};

