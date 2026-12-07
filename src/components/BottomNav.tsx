import React from 'react';
import { useApp } from '../context/AppContext';
import { Compass, ShoppingBag, Bike, Store, Shield } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, orders, currentUser, currentStore } = useApp();

  const isSuperAdmin = currentUser?.role === 'super_admin';
  const isStoreOwner = currentUser?.role === 'store_owner';
  const isDriver = currentUser?.role === 'delivery_agent';
  const isCustomer = currentUser?.role === 'customer';

  const activeDeliveriesCount = orders.filter(
    (o) => o.status === 'accepted_by_vendor' || o.status === 'delivery_assigned' || o.status === 'out_for_delivery'
  ).length;

  const pendingStoreOrdersCount = orders.filter((o) => {
    if (o.status !== 'pending_vendor_accept') return false;
    if (isStoreOwner && currentStore) return o.shopId === currentStore.id;
    return true;
  }).length;

  const myOrdersCount = orders.filter((o) => {
    if (isSuperAdmin) return true;
    return (
      o.customerId === currentUser?.id ||
      (currentUser?.email && o.customerEmail?.toLowerCase() === currentUser.email.toLowerCase())
    );
  }).length;

  const tabs = [
    ...(isSuperAdmin
      ? [
          {
            id: 'super_admin',
            label: 'Admin Control',
            icon: Shield,
            badge: 0
          }
        ]
      : []),
    {
      id: 'home',
      label: 'Explore',
      icon: Compass,
      badge: 0
    },
    ...(isCustomer || isSuperAdmin
      ? [
          {
            id: 'orders',
            label: isSuperAdmin ? 'All Orders' : 'My Orders',
            icon: ShoppingBag,
            badge: myOrdersCount
          }
        ]
      : []),
    ...(isDriver || isSuperAdmin
      ? [
          {
            id: 'delivery',
            label: 'Delivery Hub',
            icon: Bike,
            badge: activeDeliveriesCount
          }
        ]
      : []),
    ...(isStoreOwner || isSuperAdmin
      ? [
          {
            id: 'merchant',
            label: isStoreOwner ? 'My Store' : 'Store Portal',
            icon: Store,
            badge: pendingStoreOrdersCount
          }
        ]
      : [])
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-1 px-2 shadow-lg">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex flex-col items-center py-1 relative transition-colors duration-150 ${
                isActive ? 'text-emerald-600 font-bold' : 'text-slate-500 font-medium'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform duration-150 ${isActive ? 'scale-110 text-emerald-600' : ''}`} />
                {tab.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-rose-500 text-white text-[10px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center border-2 border-white">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight">{tab.label}</span>
              {isActive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-0.5"></span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
