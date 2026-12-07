import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Order } from '../types';
import { RouteMap } from './RouteMap';
import {
  ShoppingBag,
  MessageCircle,
  MapPin,
  Store,
  Bike,
  Clock,
  CheckCircle2,
  Phone,
  ChevronRight,
  X,
  Package
} from 'lucide-react';

export const OrdersView: React.FC = () => {
  const { orders, currentUser, setActiveTab, setTrackingOrderId } = useApp();

  const [inspectOrder, setInspectOrder] = useState<Order | null>(null);

  const visibleOrders = orders.filter((ord) => {
    if (!currentUser) return false;
    if (currentUser.role === 'super_admin') return true;
    return (
      ord.customerId === currentUser.id ||
      (currentUser.email && ord.customerEmail?.toLowerCase() === currentUser.email.toLowerCase()) ||
      (currentUser.phone &&
        ord.customerPhone?.replace(/\D/g, '').endsWith(currentUser.phone.replace(/\D/g, '').slice(-10)))
    );
  });

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'inquiry_sent':
        return <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">WhatsApp Sent</span>;
      case 'pending_vendor_accept':
        return <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Awaiting Store Accept</span>;
      case 'accepted_by_vendor':
        return <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Store Accepted</span>;
      case 'delivery_assigned':
        return <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Driver Assigned</span>;
      case 'out_for_delivery':
        return <span className="bg-indigo-100 text-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">On The Way</span>;
      case 'delivered':
        return <span className="bg-green-100 text-green-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Delivered</span>;
      default:
        return null;
    }
  };

  return (
    <div className="pb-24 pt-2 px-3.5 space-y-4 max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">My Orders & Inquiries</h2>
          <p className="text-[11px] text-slate-500">Track delivery path from shop to your doorstep</p>
        </div>
        <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
          {visibleOrders.length} Total
        </span>
      </div>

      {/* Orders List */}
      {visibleOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center border border-slate-200">
          <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="font-bold text-sm text-slate-700">No orders placed yet</h3>
          <p className="text-xs text-slate-400 mt-1">
            Browse any pharmacy, tent house, or store and click "Order on WhatsApp"!
          </p>
          <button
            onClick={() => setActiveTab('home')}
            className="mt-3 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-600/20 active:scale-95 transition"
          >
            Explore Stores
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleOrders.map((ord) => (
            <div
              key={ord.id}
              onClick={() => setInspectOrder(ord)}
              className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-sm hover:shadow-md transition cursor-pointer active:scale-[0.99] space-y-2.5"
            >
              {/* Order Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
                    <Store className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-slate-900 leading-tight">{ord.shopName}</h4>
                    <span className="text-[10px] text-slate-400">Order #{ord.orderNumber}</span>
                  </div>
                </div>
                {getStatusBadge(ord.status)}
              </div>

              {/* Items summary */}
              <p className="text-xs text-slate-700 line-clamp-2 bg-slate-50 p-2 rounded-xl font-medium">
                {ord.itemsText}
              </p>

              {/* Route Summary Bar */}
              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                  <MapPin className="w-3 h-3 text-rose-500" />
                  <span className="truncate max-w-[170px]">{ord.customerAddress}</span>
                </div>

                <div className="flex items-center gap-1 text-emerald-700 font-bold text-xs">
                  <span>Track Route</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail / Tracking Sheet */}
      {inspectOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom-5">
            {/* Header */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                  Order Details
                </span>
                <h3 className="font-extrabold text-base text-white">#{inspectOrder.orderNumber}</h3>
              </div>
              <button
                onClick={() => setInspectOrder(null)}
                aria-label="Close order details"
                className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center hover:bg-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* ROUTE MAP */}
              <div>
                <h4 className="text-xs font-bold text-slate-900 mb-1.5 flex items-center gap-1.5">
                  <Bike className="w-4 h-4 text-blue-600" />
                  <span>Shop to Delivery Route Map</span>
                </h4>
                <RouteMap
                  shopName={inspectOrder.shopName}
                  shopAddress={inspectOrder.shopAddress}
                  shopCoords={inspectOrder.shopCoordinates}
                  customerName={inspectOrder.customerName}
                  customerAddress={inspectOrder.customerAddress}
                  customerCoords={inspectOrder.customerCoordinates}
                  deliveryStatus={inspectOrder.status}
                  height="260px"
                />
              </div>

              {/* Status Timeline */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2.5">
                  Order Progress
                </h4>
                <div className="space-y-3">
                  {inspectOrder.timeline.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1 shrink-0 ring-4 ring-emerald-100" />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-900">{step.label}</p>
                          <span className="text-[10px] text-slate-400">{step.time}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{step.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Items & Parcel Details */}
              <div className="p-3 bg-white rounded-2xl border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-1">
                    <Package className="w-3.5 h-3.5 text-purple-600" />
                    Parcel: {inspectOrder.parcelType}
                  </span>
                  <span className="font-semibold text-slate-500">~{inspectOrder.parcelWeightEstimateKg} kg</span>
                </div>
                <p className="text-slate-600 whitespace-pre-wrap">{inspectOrder.itemsText}</p>
              </div>

              {/* Contacts */}
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`tel:${inspectOrder.shopPhone}`}
                  className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Call Store</span>
                </a>

                <a
                  href={`https://wa.me/${inspectOrder.shopWhatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5 fill-white" />
                  <span>Chat Store</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

