import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Order, ParcelType } from '../types';
import {
  Store,
  CheckCircle2,
  Clock,
  Phone,
  MessageCircle,
  PackageCheck,
  Bike,
  Sparkles,
  MapPin,
  Edit,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';

export const VendorPortal: React.FC = () => {
  const {
    orders,
    vendorAcceptOrder,
    setActiveTab,
    setTrackingOrderId,
    currentUser,
    currentStore,
    shops,
    setIsEditStoreModalOpen,
    setShopToEdit,
    setIsAuthModalOpen,
    setAuthModalRole
  } = useApp();

  const [selectedOrderToAccept, setSelectedOrderToAccept] = useState<Order | null>(null);
  const [parcelType, setParcelType] = useState<ParcelType>('small_packet');
  const [weightKg, setWeightKg] = useState<number>(2.0);
  const [vendorNotes, setVendorNotes] = useState<string>('');

  // If user is not logged in as store owner or super admin
  if (!currentUser || (currentUser.role !== 'store_owner' && currentUser.role !== 'super_admin')) {
    return (
      <div className="pb-24 pt-6 px-3.5 max-w-lg mx-auto text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-purple-50 text-purple-700 flex items-center justify-center mx-auto shadow-md">
          <Store className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-black text-slate-900">Store Owner Access Required</h2>
        <p className="text-xs text-slate-500 max-w-xs mx-auto">
          Every shop has its own dedicated access login. Please sign in with your store credentials or register your store to manage orders and update location.
        </p>
        <button
          onClick={() => {
            setAuthModalRole('store_owner');
            setIsAuthModalOpen(true);
          }}
          className="px-6 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-lg shadow-purple-600/20 active:scale-95 transition"
        >
          Sign In to Your Store Portal
        </button>
      </div>
    );
  }

  // Active store being managed by this store owner
  const activeManagedStore = currentStore || (currentUser.role === 'super_admin' ? shops[0] : null);

  // Filter orders for this specific shop
  const shopOrders = activeManagedStore
    ? orders.filter((o) => o.shopId === activeManagedStore.id)
    : orders;

  const pendingOrders = shopOrders.filter((o) => o.status === 'pending_vendor_accept');
  const activeOrders = shopOrders.filter(
    (o) => o.status !== 'pending_vendor_accept' && o.status !== 'delivered'
  );
  const completedOrders = shopOrders.filter((o) => o.status === 'delivered');

  const handleOpenAcceptModal = (order: Order) => {
    setSelectedOrderToAccept(order);
    setParcelType(order.parcelType || 'small_packet');
    setWeightKg(order.parcelWeightEstimateKg || 2.0);
    setVendorNotes('Packed and ready at store counter. Pickup immediately.');
  };

  const handleConfirmAccept = () => {
    if (!selectedOrderToAccept) return;
    vendorAcceptOrder(selectedOrderToAccept.id, {
      parcelType,
      weightKg: Number(weightKg),
      notes: vendorNotes
    });
    setSelectedOrderToAccept(null);
  };

  const handleOpenEditStore = () => {
    if (activeManagedStore) {
      setShopToEdit(activeManagedStore);
      setIsEditStoreModalOpen(true);
    }
  };

  return (
    <div className="pb-24 pt-2 px-3.5 space-y-4 max-w-lg mx-auto">
      {/* Merchant Header Banner */}
      <div className="bg-gradient-to-r from-purple-700 to-indigo-800 text-white rounded-3xl p-4 shadow-lg shadow-purple-900/20">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Store className="w-5 h-5 text-purple-200" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-purple-200">
                {currentUser.name}
              </span>
              <h2 className="text-base font-bold leading-tight">
                {activeManagedStore ? activeManagedStore.name : 'Store Vendor Portal'}
              </h2>
            </div>
          </div>

          {/* Edit Store & Location Button */}
          {activeManagedStore && (
            <button
              onClick={handleOpenEditStore}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold backdrop-blur-md active:scale-95 transition"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit Store</span>
            </button>
          )}
        </div>

        {/* Store Active Contact & Location Info Card */}
        {activeManagedStore && (
          <div className="bg-white/10 rounded-2xl p-2.5 text-xs space-y-1 mb-3">
            <div className="flex items-center justify-between text-[11px] text-purple-200">
              <span className="flex items-center gap-1">
                <MessageCircle className="w-3 h-3 text-emerald-400" />
                WhatsApp: +{activeManagedStore.whatsappNumber}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Phone className="w-3 h-3 text-purple-300" />
                {activeManagedStore.phone}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-purple-100 truncate">
              <MapPin className="w-3 h-3 text-rose-300 shrink-0" />
              <span className="truncate">{activeManagedStore.address}</span>
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/20 text-center">
          <div className="bg-white/10 rounded-xl p-2">
            <span className="text-lg font-black">{pendingOrders.length}</span>
            <p className="text-[10px] text-purple-200 uppercase font-semibold">New Orders</p>
          </div>
          <div className="bg-white/10 rounded-xl p-2">
            <span className="text-lg font-black">{activeOrders.length}</span>
            <p className="text-[10px] text-purple-200 uppercase font-semibold">In Transit</p>
          </div>
          <div className="bg-white/10 rounded-xl p-2">
            <span className="text-lg font-black">{completedOrders.length}</span>
            <p className="text-[10px] text-purple-200 uppercase font-semibold">Delivered</p>
          </div>
        </div>
      </div>

      {/* Orders flow banner */}
      <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-3 flex items-start gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="text-xs text-amber-950">
          <p className="font-bold">Store Owner Workflow:</p>
          <p className="text-amber-800 text-[11px] mt-0.5">
            When customer inquires via WhatsApp or app, click <span className="font-semibold underline">"Accept & Call Driver"</span>. You can edit your store's phone numbers and exact GPS location anytime using the "Edit Store" button above!
          </p>
        </div>
      </div>

      {/* Pending Orders awaiting confirmation */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>Orders Awaiting Your Acceptance ({pendingOrders.length})</span>
          </h3>
        </div>

        {pendingOrders.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center border border-slate-200">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-70" />
            <p className="text-xs font-bold text-slate-700">All caught up!</p>
            <p className="text-[11px] text-slate-400 mt-0.5">New customer orders for your store will show up here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingOrders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white rounded-2xl p-3.5 border-2 border-amber-300 shadow-sm space-y-2.5"
              >
                {/* Header info */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
                      Order #{ord.orderNumber}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mt-1">{ord.customerName}</h4>
                  </div>
                  <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> Awaiting Accept
                  </span>
                </div>

                {/* Items requested */}
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs">
                  <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Items Requested:</p>
                  <p className="text-slate-800 font-medium whitespace-pre-wrap">{ord.itemsText}</p>
                </div>

                {/* Customer Location */}
                <div className="flex items-start gap-2 text-xs text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-tight line-clamp-1">{ord.customerAddress}</p>
                </div>

                {/* Actions: Chat or Accept */}
                <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                  <a
                    href={`https://wa.me/${ord.customerPhone?.replace(/\D/g, '') || ''}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-xs flex items-center gap-1.5 transition active:scale-95"
                    title="Chat with customer on WhatsApp"
                  >
                    <MessageCircle className="w-4 h-4 fill-emerald-600 text-emerald-600" />
                    <span>Chat Customer</span>
                  </a>

                  <button
                    onClick={() => handleOpenAcceptModal(ord)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/20 active:scale-95 transition"
                  >
                    <PackageCheck className="w-4 h-4" />
                    <span>Accept & Call Driver</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dispatched Deliveries */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2 flex items-center gap-1.5">
          <Bike className="w-3.5 h-3.5 text-blue-600" />
          <span>Active In-Transit Deliveries ({activeOrders.length})</span>
        </h3>

        {activeOrders.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No orders currently on the road.</p>
        ) : (
          <div className="space-y-2.5">
            {activeOrders.map((ord) => (
              <div
                key={ord.id}
                onClick={() => {
                  setTrackingOrderId(ord.id);
                  setActiveTab('delivery');
                }}
                className="bg-white rounded-2xl p-3 border border-slate-200/90 shadow-sm flex items-center justify-between cursor-pointer hover:border-purple-400 transition"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">#{ord.orderNumber}</span>
                    <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-1.5 py-0.2 rounded">
                      {ord.status === 'accepted_by_vendor'
                        ? 'Waiting for Driver'
                        : ord.status === 'delivery_assigned'
                        ? 'Driver Assigned'
                        : 'On The Road'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[220px]">
                    To: {ord.customerName} ({ord.customerAddress})
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-purple-700">Track &gt;</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Modal to Accept Order */}
      {selectedOrderToAccept && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-4 space-y-3.5 shadow-2xl animate-in slide-in-from-bottom-5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                  <PackageCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900">
                    Confirm Order #{selectedOrderToAccept.orderNumber}
                  </h4>
                  <p className="text-[11px] text-slate-500">Provide parcel type & dispatch to delivery partner</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedOrderToAccept(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Select Parcel Type / Vehicle Required:
              </label>
              <select
                value={parcelType}
                onChange={(e) => setParcelType(e.target.value as ParcelType)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="medicine">💊 Medicine Packet (Small pouch / Bike)</option>
                <option value="small_packet">📦 Small Packet / Box (&lt; 3 kg)</option>
                <option value="grocery_bag">🛒 Grocery Sack / Bags (5 - 25 kg)</option>
                <option value="event_equipment">🎪 Big Function Needs (Chairs, Tents, Speakers / Load Auto)</option>
                <option value="catering_vessels">🍲 Catering Vessels & Utensils (Heavy)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Approximate Load / Weight (in kg):
              </label>
              <input
                type="number"
                step="0.5"
                min="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(parseFloat(e.target.value) || 1)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Store Pickup Instructions:
              </label>
              <input
                type="text"
                value={vendorNotes}
                onChange={(e) => setVendorNotes(e.target.value)}
                placeholder="e.g. Items packed in brown box at cash counter"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="pt-2 flex gap-2">
              <button
                onClick={() => setSelectedOrderToAccept(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAccept}
                className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30"
              >
                Dispatch to Delivery
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
