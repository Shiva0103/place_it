import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Order } from '../types';
import { RouteMap } from './RouteMap';
import { formatDistance, calculateDistanceKm } from '../utils/distance';
import {
  Bike,
  Store,
  MapPin,
  Phone,
  CheckCircle2,
  Navigation,
  Clock,
  Package,
  ArrowRight,
  ShieldAlert,
  Coins,
  Sparkles
} from 'lucide-react';

export const DeliveryPartnerView: React.FC = () => {
  const {
    orders,
    deliveryPartnerAcceptJob,
    updateOrderStatus,
    trackingOrderId,
    setTrackingOrderId,
    currentUser,
    setAuthModalRole,
    setIsAuthModalOpen
  } = useApp();

  const [deliveryPartnerName, setDeliveryPartnerName] = useState(
    currentUser?.name || 'Verified Rider'
  );

  if (!currentUser || (currentUser.role !== 'delivery_agent' && currentUser.role !== 'super_admin')) {
    return (
      <div className="pb-24 pt-6 px-3.5 max-w-lg mx-auto text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto shadow-md">
          <Bike className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-black text-slate-900">Delivery Partner Auth Required</h2>
        <p className="text-xs text-slate-500 max-w-xs mx-auto">
          Please authenticate with your registered Delivery Rider credentials to view pickup jobs and live navigation routes.
        </p>
        <button
          onClick={() => {
            setAuthModalRole('delivery_agent');
            setIsAuthModalOpen(true);
          }}
          className="px-6 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg active:scale-95 transition"
        >
          Sign In as Delivery Partner
        </button>
      </div>
    );
  }

  // Orders that are accepted by vendor and waiting for a delivery partner
  const availableDeliveries = orders.filter((o) => o.status === 'accepted_by_vendor');

  // Orders currently assigned to delivery partner or en route
  const activeDeliveries = orders.filter(
    (o) => o.status === 'delivery_assigned' || o.status === 'out_for_delivery'
  );

  // Selected order to view on map (default to trackingOrderId or first active or first available)
  const currentViewOrder: Order | undefined =
    orders.find((o) => o.id === trackingOrderId) ||
    activeDeliveries[0] ||
    availableDeliveries[0];

  const parcelTypeLabels: Record<string, { label: string; icon: string }> = {
    medicine: { label: 'Urgent Medicine Pouch', icon: '💊' },
    small_packet: { label: 'Small Box / Packet', icon: '📦' },
    grocery_bag: { label: 'Groceries / Provision Sack', icon: '🛒' },
    event_equipment: { label: 'Big Event & Function Equipment', icon: '🎪' },
    catering_vessels: { label: 'Catering Cooking Vessels', icon: '🍲' },
    documents: { label: 'Documents / Envelope', icon: '📄' },
    big_box: { label: 'Large Heavy Box', icon: '🗳️' },
    custom_load: { label: 'Custom Load Parcel', icon: '🏷️' }
  };

  return (
    <div className="pb-24 pt-2 px-3.5 space-y-4 max-w-lg mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-900 text-white rounded-3xl p-4 shadow-lg shadow-blue-900/20">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Bike className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-blue-200">Rider Hub</span>
              <h2 className="text-base font-bold leading-tight">Delivery Partner Mode</h2>
            </div>
          </div>
          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            Ready for Deliveries
          </span>
        </div>

        <p className="text-xs text-blue-100/90 leading-tight">
          Accept shopkeeper orders, get pickup & drop points, and navigate route seamlessly.
        </p>
      </div>

      {/* Main Active / Selected Order Card with Interactive Route Map */}
      {currentViewOrder ? (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden space-y-3.5">
          {/* Order Header bar */}
          <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-blue-400">Order #{currentViewOrder.orderNumber}</span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">
                  {currentViewOrder.parcelType}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Status: <strong className="text-white uppercase">{currentViewOrder.status.replace(/_/g, ' ')}</strong>
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs font-semibold text-slate-400 block">Est. Fare</span>
              <span className="text-base font-black text-emerald-400">₹{currentViewOrder.estimatedDeliveryFee}</span>
            </div>
          </div>

          {/* INTERACTIVE ROUTE MAP */}
          <div className="px-3.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-blue-600" />
                Live Pickup & Drop Route
              </span>
              <span className="text-[10px] text-slate-500">Shop → Customer Path</span>
            </div>

            <RouteMap
              shopName={currentViewOrder.shopName}
              shopAddress={currentViewOrder.shopAddress}
              shopCoords={currentViewOrder.shopCoordinates}
              customerName={currentViewOrder.customerName}
              customerAddress={currentViewOrder.customerAddress}
              customerCoords={currentViewOrder.customerCoordinates}
              deliveryStatus={currentViewOrder.status}
              height="280px"
            />
          </div>

          {/* Shop & Customer Detailed Info */}
          <div className="px-3.5 space-y-2.5">
            {/* 1. Shop Pickup */}
            <div className="p-3 bg-emerald-50/70 rounded-2xl border border-emerald-200/80">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
                  <Store className="w-3 h-3" /> Step 1: Pickup from Store
                </span>
                <a
                  href={`tel:${currentViewOrder.shopPhone}`}
                  className="text-xs font-bold text-emerald-700 flex items-center gap-1 hover:underline"
                >
                  <Phone className="w-3 h-3" /> Call Shop
                </a>
              </div>
              <h4 className="font-bold text-xs text-slate-900">{currentViewOrder.shopName}</h4>
              <p className="text-[11px] text-slate-600 leading-tight mt-0.5">{currentViewOrder.shopAddress}</p>
            </div>

            {/* 2. Customer Drop */}
            <div className="p-3 bg-rose-50/70 rounded-2xl border border-rose-200/80">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Step 2: Drop to Customer
                </span>
                <a
                  href={`tel:${currentViewOrder.customerPhone}`}
                  className="text-xs font-bold text-rose-700 flex items-center gap-1 hover:underline"
                >
                  <Phone className="w-3 h-3" /> Call Customer
                </a>
              </div>
              <h4 className="font-bold text-xs text-slate-900">{currentViewOrder.customerName}</h4>
              <p className="text-[11px] text-slate-600 leading-tight mt-0.5">{currentViewOrder.customerAddress}</p>
            </div>

            {/* Parcel Load & Notes */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 text-xs">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                  <Package className="w-3 h-3" /> Parcel & Load Info
                </span>
                <span className="font-bold text-slate-900">
                  ~{currentViewOrder.parcelWeightEstimateKg} kg
                </span>
              </div>
              <p className="font-semibold text-slate-800">
                {parcelTypeLabels[currentViewOrder.parcelType]?.icon || '📦'}{' '}
                {parcelTypeLabels[currentViewOrder.parcelType]?.label || currentViewOrder.parcelType}
              </p>
              {currentViewOrder.deliveryNotes && (
                <p className="text-[11px] text-slate-500 mt-1 italic">
                  Note: "{currentViewOrder.deliveryNotes}"
                </p>
              )}
            </div>

            {/* Delivery Fees Customization Notice (per user request) */}
            <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 text-xs flex items-start gap-2">
              <Coins className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-[11px] text-amber-900">
                <span className="font-bold">Delivery Fee Engine:</span> Current preview: ₹{currentViewOrder.estimatedDeliveryFee}. Ready for custom parcel type & weight load formula.
              </div>
            </div>
          </div>

          {/* Action Trigger Buttons for Rider */}
          <div className="p-3.5 bg-slate-50 border-t border-slate-100">
            {currentViewOrder.status === 'accepted_by_vendor' && (
              <button
                onClick={() => deliveryPartnerAcceptJob(currentViewOrder.id, deliveryPartnerName)}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-blue-600/30 active:scale-95 transition flex items-center justify-center gap-2"
              >
                <Bike className="w-4 h-4" />
                <span>Accept Delivery Job</span>
              </button>
            )}

            {currentViewOrder.status === 'delivery_assigned' && (
              <button
                onClick={() => updateOrderStatus(currentViewOrder.id, 'out_for_delivery')}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold text-xs shadow-md shadow-orange-600/30 active:scale-95 transition flex items-center justify-center gap-2"
              >
                <Store className="w-4 h-4" />
                <span>Confirm Picked Up from Store</span>
              </button>
            )}

            {currentViewOrder.status === 'out_for_delivery' && (
              <button
                onClick={() => updateOrderStatus(currentViewOrder.id, 'delivered')}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-bold text-xs shadow-md shadow-emerald-600/30 active:scale-95 transition flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm Handed Over to Customer</span>
              </button>
            )}

            {currentViewOrder.status === 'delivered' && (
              <div className="p-3 bg-emerald-100 text-emerald-900 rounded-2xl text-center text-xs font-bold flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Delivery Completed Successfully!</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-6 text-center border border-slate-200">
          <Bike className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="font-bold text-sm text-slate-700">No active delivery selected</h3>
          <p className="text-xs text-slate-500 mt-1">Select an order below to view the route and begin delivery.</p>
        </div>
      )}

      {/* Available Deliveries Queue */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-blue-600" />
          <span>Deliveries Ready For Pickup ({availableDeliveries.length})</span>
        </h3>

        {availableDeliveries.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No pending store orders waiting for pickup right now.</p>
        ) : (
          <div className="space-y-2.5">
            {availableDeliveries.map((ord) => (
              <div
                key={ord.id}
                onClick={() => setTrackingOrderId(ord.id)}
                className={`p-3 rounded-2xl border transition-all cursor-pointer ${
                  currentViewOrder?.id === ord.id
                    ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-500/30'
                    : 'bg-white border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">#{ord.orderNumber}</span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded">
                      Ready at {ord.shopName}
                    </span>
                  </div>
                  <span className="text-xs font-black text-emerald-600">₹{ord.estimatedDeliveryFee}</span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="truncate max-w-[200px]">Drop: {ord.customerAddress}</span>
                  <span className="text-[11px] text-blue-600 font-bold flex items-center gap-0.5">
                    View Route <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

