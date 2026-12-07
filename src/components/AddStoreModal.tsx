import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CategoryType, Shop } from '../types';
import { GoogleAddressPickerModal } from './GoogleAddressPickerModal';
import { ResolvedAddress } from '../services/geocoding';
import { X, Store, Plus, MapPin, ShieldAlert } from 'lucide-react';

export const AddStoreModal: React.FC = () => {
  const { isAddStoreModalOpen, setIsAddStoreModalOpen, addShop, userLocation, currentUser } = useApp();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryType>('medicine');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState(userLocation.address);
  const [area, setArea] = useState(userLocation.area);
  const [city, setCity] = useState(userLocation.city || 'Bengaluru');
  const [pincode, setPincode] = useState(userLocation.pincode || '');
  const [lat, setLat] = useState<number>(userLocation.lat);
  const [lng, setLng] = useState<number>(userLocation.lng);
  const [isGooglePickerOpen, setIsGooglePickerOpen] = useState(false);

  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');

  const [description, setDescription] = useState('');
  const [specialitiesText, setSpecialitiesText] = useState('');
  const [openTime, setOpenTime] = useState('08:00');
  const [closeTime, setCloseTime] = useState('22:00');
  const [bannerImage] = useState(
    'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=700&q=80'
  );

  if (!isAddStoreModalOpen) return null;

  const isAuthorized = currentUser?.role === 'super_admin' || currentUser?.role === 'store_owner';

  if (!isAuthorized) {
    return (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-5 max-w-sm w-full text-center space-y-3 shadow-2xl">
          <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
          <h3 className="font-bold text-sm text-slate-900">Store / Admin Access Required</h3>
          <p className="text-xs text-slate-500">
            Only authenticated Shop Owners or Super Admin can list a store.
          </p>
          <button
            onClick={() => setIsAddStoreModalOpen(false)}
            className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !whatsappNumber.trim()) {
      alert('Please provide Store Name and WhatsApp Number');
      return;
    }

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

    const newShopData: Omit<Shop, 'id' | 'distanceKm' | 'rating' | 'reviewCount' | 'isVerified'> = {
      name: name.trim(),
      category,
      categoryLabel: categoryLabels[category] || 'General Store',
      address: address.trim() || `${area}, ${city}`,
      area: area.trim() || 'Central',
      city: city.trim() || 'Bengaluru',
      pincode: pincode.trim() || undefined,
      coordinates: [lat, lng],
      phone: phone.trim() || `+91 ${whatsappNumber.trim()}`,
      whatsappNumber: whatsappNumber.replace(/\D/g, ''),
      bannerImage,
      openTime,
      closeTime,
      isOpen: true,
      isActive: true,
      ownerName: ownerName.trim() || currentUser?.name,
      ownerEmail: ownerEmail.trim() || currentUser?.email,
      ownerPhone: ownerPhone.trim() || currentUser?.phone,
      description:
        description.trim() ||
        `Local store in ${area} offering quality products with direct WhatsApp ordering and fast delivery.`,
      specialities:
        specialitiesText.split(',').map((s) => s.trim()).filter(Boolean).length > 0
          ? specialitiesText.split(',').map((s) => s.trim()).filter(Boolean)
          : ['Fast Packing', 'WhatsApp Direct', 'Verified Quality'],
      sampleCatalog: [
        { id: `c-${Date.now()}-1`, name: 'Featured Product 1', price: 150, unit: 'pack', inStock: true },
        { id: `c-${Date.now()}-2`, name: 'Popular Service / Item', price: 500, unit: 'item', inStock: true }
      ],
      minDeliveryTimeMins: 30
    };

    addShop(newShopData);
    setIsAddStoreModalOpen(false);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
        <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
          {/* Header */}
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Store className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 leading-tight">Add New Store</h3>
                <p className="text-[11px] text-slate-500">Pin exact Google Maps address & WhatsApp contact</p>
              </div>
            </div>
            <button
              onClick={() => setIsAddStoreModalOpen(false)}
              aria-label="Close add store modal"
              className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {/* Shop Name */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Store / Vendor Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Apollo Pharmacy, Royal Grand Tent House, etc."
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Store Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryType)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              >
                <option value="medicine">💊 Medicine & Healthcare (Pharmacy)</option>
                <option value="functions">🎪 Big Function & Event Needs (Tents, Sound, Chairs, Utensils)</option>
                <option value="groceries">🛒 Daily Groceries & Supermarket</option>
                <option value="electronics">📱 Electronics & Appliances</option>
                <option value="hardware">🔧 Hardware & Electrical Supplies</option>
                <option value="food">🍲 Sweets, Snacks & Bulk Catering Food</option>
              </select>
            </div>

            {/* WhatsApp Number & Calling Phone */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  WhatsApp Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="e.g. 9845011223"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="text-[10px] text-slate-400">Where orders redirect</span>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +91 98450 11223"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="text-[10px] text-slate-400">For phone calls</span>
              </div>
            </div>

            {/* Exact Google Maps Location Box */}
            <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-rose-500" />
                  <span>Exact Registered Location</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsGooglePickerOpen(true)}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold flex items-center gap-1 shadow-xs"
                >
                  <MapPin className="w-3 h-3 text-rose-400" />
                  <span>Pin on Google Maps</span>
                </button>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-blue-950 mb-0.5">Full Address</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Shop number, Road, Landmark"
                  className="w-full text-xs p-2 rounded-xl border border-blue-200 bg-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-blue-950 mb-0.5">Area</label>
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full text-xs p-2 rounded-xl border border-blue-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-blue-950 mb-0.5">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full text-xs p-2 rounded-xl border border-blue-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-blue-950 mb-0.5">Pincode</label>
                  <input
                    type="text"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="560038"
                    className="w-full text-xs p-2 rounded-xl border border-blue-200 bg-white font-mono"
                  />
                </div>
              </div>

              <p className="text-[10px] font-mono text-emerald-700 font-semibold">
                Coordinates: {lat.toFixed(6)}, {lng.toFixed(6)}
              </p>
            </div>

            {/* Super Admin Owner Metadata */}
            {currentUser?.role === 'super_admin' && (
              <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-2xl space-y-2">
                <span className="text-[11px] font-bold text-purple-950 block">Owner Non-Confidential Info (Optional)</span>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Owner Full Name"
                  className="w-full text-xs p-2 rounded-xl border border-purple-200 bg-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="Owner Gmail"
                    className="w-full text-xs p-2 rounded-xl border border-purple-200 bg-white"
                  />
                  <input
                    type="tel"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="Owner Phone"
                    className="w-full text-xs p-2 rounded-xl border border-purple-200 bg-white"
                  />
                </div>
              </div>
            )}

            {/* Specialties / Tags */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Specialties / Items (comma separated)
              </label>
              <input
                type="text"
                value={specialitiesText}
                onChange={(e) => setSpecialitiesText(e.target.value)}
                placeholder="e.g. Shamiyana Tents, Banquet Chairs, Mist Fans, Sound Systems"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Store Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell customers what products you supply, minimum quantities, delivery areas..."
                className="w-full text-xs p-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Timings */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Opening Time</label>
                <input
                  type="time"
                  value={openTime}
                  onChange={(e) => setOpenTime(e.target.value)}
                  className="w-full text-xs p-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Closing Time</label>
                <input
                  type="time"
                  value={closeTime}
                  onChange={(e) => setCloseTime(e.target.value)}
                  className="w-full text-xs p-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 active:scale-[0.98] transition flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>List Store on PickIt</span>
              </button>
            </div>
          </form>
        </div>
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
        subtitle="Search registered shop/building or drag Google Maps pin to the exact store door"
      />
    </>
  );
};
