import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ParcelType } from '../types';
import { openWhatsAppChat, generateWhatsAppMessage } from '../utils/whatsapp';
import { formatDistance } from '../utils/distance';
import { GoogleAddressPickerModal } from './GoogleAddressPickerModal';
import { ResolvedAddress, buildGoogleMapsPlaceUrl } from '../services/geocoding';
import {
  X,
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  Plus,
  Check,
  Send,
  Eye,
  Info,
  ExternalLink
} from 'lucide-react';

export const ShopDetailModal: React.FC = () => {
  const {
    selectedShop,
    setSelectedShop,
    userLocation,
    setUserLocation,
    currentUser,
    createOrderFromWhatsApp,
    setActiveTab,
    setTrackingOrderId
  } = useApp();

  const [customerName, setCustomerName] = useState<string>(currentUser?.name || '');
  const [customerPhone, setCustomerPhone] = useState<string>(currentUser?.phone || '');
  const [customerAddress, setCustomerAddress] = useState<string>(userLocation.address);
  const [deliveryArea, setDeliveryArea] = useState<string>(userLocation.area);
  const [deliveryCoords, setDeliveryCoords] = useState<[number, number]>([userLocation.lat, userLocation.lng]);
  const [isAddressPickerOpen, setIsAddressPickerOpen] = useState<boolean>(false);
  const [itemsText, setItemsText] = useState<string>('');
  const [parcelType, setParcelType] = useState<ParcelType>('small_packet');
  const [specialNotes, setSpecialNotes] = useState<string>('');
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (selectedShop) {
      setCustomerName(currentUser?.name || '');
      setCustomerPhone(currentUser?.phone || '');
      setCustomerAddress(userLocation.address);
      setDeliveryArea(userLocation.area);
      setDeliveryCoords([userLocation.lat, userLocation.lng]);
    }
  }, [selectedShop, currentUser, userLocation]);

  if (!selectedShop) return null;

  // Add an item from catalog to the text area
  const handleAddItem = (itemName: string) => {
    setItemsText((prev) => {
      if (!prev) return `1x ${itemName}`;
      return `${prev}\n1x ${itemName}`;
    });
  };

  const handleSendWhatsAppOrder = () => {
    const finalItems = itemsText.trim() || 'Inquiring about available items and delivery to my location.';
    const mapsPinLink = buildGoogleMapsPlaceUrl(deliveryCoords[0], deliveryCoords[1], customerAddress);
    const fullAddressWithPin = `${customerAddress} (Google Maps Pin: ${mapsPinLink})`;

    // 1. Log / Create order in PickIt database
    const createdOrder = createOrderFromWhatsApp({
      shop: selectedShop,
      itemsText: finalItems,
      parcelType,
      customerName,
      customerPhone,
      customerAddress: customerAddress,
      customerArea: deliveryArea,
      customerCoordinates: deliveryCoords,
      notes: specialNotes
    });

    // 2. Open WhatsApp Web or App directly with prefilled message
    openWhatsAppChat({
      shopName: selectedShop.name,
      whatsappNumber: selectedShop.whatsappNumber,
      orderNumber: createdOrder.orderNumber,
      customerName,
      customerPhone,
      customerAddress: fullAddressWithPin,
      itemsText: finalItems,
      parcelType,
      specialInstructions: specialNotes
    });

    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      setSelectedShop(null);
      setTrackingOrderId(createdOrder.id);
      setActiveTab('orders');
    }, 1200);
  };

  const previewMessage = generateWhatsAppMessage({
    shopName: selectedShop.name,
    whatsappNumber: selectedShop.whatsappNumber,
    orderNumber: 'PK-PREVIEW',
    customerName,
    customerPhone,
    customerAddress: `${customerAddress} (Pin: ${buildGoogleMapsPlaceUrl(deliveryCoords[0], deliveryCoords[1])})`,
    itemsText: itemsText.trim() || '[Your list of items will appear here]',
    parcelType,
    specialInstructions: specialNotes
  });

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
        <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
          {/* Modal Header with Shop Image */}
          <div className="relative h-44 bg-slate-900 shrink-0">
            <img
              src={selectedShop.bannerImage}
              alt={selectedShop.name}
              className="w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent"></div>

            {/* Close button */}
            <button
              onClick={() => setSelectedShop(null)}
              aria-label="Close shop details"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Shop Header Details */}
            <div className="absolute bottom-3 left-4 right-4 text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                  {selectedShop.categoryLabel}
                </span>
                <a
                  href={buildGoogleMapsPlaceUrl(selectedShop.coordinates[0], selectedShop.coordinates[1], selectedShop.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white/20 backdrop-blur-md hover:bg-white/30 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
                >
                  <span>Store Google Map</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
              <h2 className="text-xl font-bold text-white mt-1 leading-tight">{selectedShop.name}</h2>
              <div className="flex items-center gap-2 text-xs text-slate-300 mt-0.5">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  {selectedShop.distanceKm !== undefined ? formatDistance(selectedShop.distanceKm) : 'Nearby'} away
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  Open {selectedShop.openTime} - {selectedShop.closeTime}
                </span>
              </div>
            </div>
          </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* WhatsApp Direct Chat info banner */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
              <MessageCircle className="w-4 h-4 fill-white" />
            </div>
            <div className="flex-1 text-xs">
              <h4 className="font-bold text-emerald-950">Direct WhatsApp Vendor Connect</h4>
              <p className="text-emerald-800 text-[11px] mt-0.5">
                Chat directly with shopkeeper on WhatsApp (+{selectedShop.whatsappNumber}). Once confirmed, our delivery partner will pick up and deliver to your address!
              </p>
            </div>
          </div>

          {/* Sample Catalog / Quick Add Items */}
          {selectedShop.sampleCatalog && selectedShop.sampleCatalog.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Popular / Quick Select Items
                </h3>
                <span className="text-[11px] text-slate-500">Tap + to add</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedShop.sampleCatalog.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleAddItem(item.name)}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/90 hover:border-emerald-500 bg-slate-50/70 hover:bg-emerald-50/50 text-left transition group active:scale-[0.98]"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-semibold text-slate-800 truncate">{item.name}</p>
                      {item.price && (
                        <p className="text-[11px] text-emerald-700 font-bold">
                          ₹{item.price} <span className="text-[10px] text-slate-400 font-normal">/{item.unit}</span>
                        </p>
                      )}
                    </div>
                    <div className="w-6 h-6 rounded-lg bg-white border border-slate-200 group-hover:border-emerald-500 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center shrink-0 transition text-slate-500">
                      <Plus className="w-3.5 h-3.5" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Custom Requirements / Shopping List input */}
          <div>
            <label className="block text-xs font-bold text-slate-900 mb-1">
              What do you need from this shop? <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={itemsText}
              onChange={(e) => setItemsText(e.target.value)}
              placeholder="e.g. 2x Dettol 250ml, 1 strip Paracetamol 650mg, OR 100 banquet chairs, 1 shamiyana tent, 2 sound speakers..."
              className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>

          {/* Parcel Type / Category Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-900 mb-1">
              Parcel Category (Helps assign right delivery vehicle):
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'medicine', label: '💊 Medicine / Urgent', hint: 'Bike express' },
                { id: 'small_packet', label: '📦 Small Box / Packet', hint: 'Regular delivery' },
                { id: 'grocery_bag', label: '🛒 Grocery / Provision', hint: 'Heavy bag' },
                { id: 'event_equipment', label: '🎪 Event / Function Load', hint: 'Chairs, Tents, Sound' }
              ].map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setParcelType(type.id as ParcelType)}
                  className={`p-2 rounded-xl text-left border transition text-xs ${
                    parcelType === type.id
                      ? 'border-emerald-600 bg-emerald-50 font-bold text-emerald-950 ring-1 ring-emerald-600'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="font-semibold text-xs">{type.label}</p>
                  <p className="text-[10px] text-slate-500 font-normal">{type.hint}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Delivery Address Section */}
          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                Exact Delivery Address
              </span>
              <button
                type="button"
                onClick={() => setIsAddressPickerOpen(true)}
                className="px-2 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold hover:bg-slate-800 flex items-center gap-1 transition"
              >
                <MapPin className="w-3 h-3 text-rose-400" />
                <span>Pin on Google Maps</span>
              </button>
            </div>
            <input
              type="text"
              value={customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              placeholder="House/Flat number, Street, Landmark..."
            />
            <div className="flex items-center justify-between text-[10px] text-slate-500 px-0.5">
              <span className="font-mono">Pin: {deliveryCoords[0].toFixed(5)}, {deliveryCoords[1].toFixed(5)}</span>
              <a
                href={buildGoogleMapsPlaceUrl(deliveryCoords[0], deliveryCoords[1], customerAddress)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 font-semibold hover:underline flex items-center gap-0.5"
              >
                <span>Verify on Maps</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Your Name</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full text-xs p-1.5 rounded-lg border border-slate-200 bg-white"
                  placeholder="Your Name"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Your Phone</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full text-xs p-1.5 rounded-lg border border-slate-200 bg-white"
                  placeholder="Contact number"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Delivery Notes (Optional)</label>
              <input
                type="text"
                value={specialNotes}
                onChange={(e) => setSpecialNotes(e.target.value)}
                className="w-full text-xs p-1.5 rounded-lg border border-slate-200 bg-white"
                placeholder="e.g. Call at main gate, urgent need"
              />
            </div>
          </div>

          {/* Toggle Preview WhatsApp Message */}
          <div>
            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              className="text-xs font-semibold text-slate-600 hover:text-emerald-700 flex items-center gap-1.5 transition"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showPreview ? 'Hide Message Preview' : 'Preview WhatsApp Message'}</span>
            </button>

            {showPreview && (
              <pre className="mt-2 p-3 bg-slate-900 text-emerald-400 text-[11px] rounded-xl whitespace-pre-wrap font-mono border border-slate-800 leading-relaxed">
                {previewMessage}
              </pre>
            )}
          </div>
        </div>

        {/* Fixed Bottom CTA Bar */}
        <div className="p-3.5 bg-white border-t border-slate-200 flex items-center gap-2">
          {/* Call direct fallback */}
          <a
            href={`tel:${selectedShop.phone}`}
            className="w-11 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 transition active:scale-95"
            title="Call Shopkeeper directly"
          >
            <Phone className="w-5 h-5" />
          </a>

          {/* Primary WhatsApp Order Button */}
          <button
            onClick={handleSendWhatsAppOrder}
            disabled={isSuccess}
            className={`flex-1 py-3 px-4 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98] ${
              isSuccess
                ? 'bg-emerald-700'
                : 'bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 shadow-emerald-600/30'
            }`}
          >
            {isSuccess ? (
              <>
                <Check className="w-5 h-5 animate-bounce" />
                <span>Redirecting to WhatsApp...</span>
              </>
            ) : (
              <>
                <MessageCircle className="w-5 h-5 fill-white" />
                <span>Chat on WhatsApp & Order</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>

    <GoogleAddressPickerModal
      isOpen={isAddressPickerOpen}
      onClose={() => setIsAddressPickerOpen(false)}
      onConfirm={(resolved: ResolvedAddress) => {
        setCustomerAddress(resolved.formattedAddress);
        if (resolved.area) setDeliveryArea(resolved.area);
        setDeliveryCoords([resolved.lat, resolved.lng]);
        setUserLocation({
          name: resolved.name || userLocation.name,
          address: resolved.formattedAddress,
          area: resolved.area || userLocation.area,
          city: resolved.city || userLocation.city,
          pincode: resolved.pincode,
          lat: resolved.lat,
          lng: resolved.lng
        });
      }}
      initialLat={deliveryCoords[0]}
      initialLng={deliveryCoords[1]}
      initialAddress={customerAddress}
      title="Pin Exact Delivery Address"
      subtitle="Search your building/street or drag pin to exact delivery gate"
    />
  </>
  );
};

