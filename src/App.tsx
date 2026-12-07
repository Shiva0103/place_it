import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { CustomerHome } from './components/CustomerHome';
import { OrdersView } from './components/OrdersView';
import { VendorPortal } from './components/VendorPortal';
import { DeliveryPartnerView } from './components/DeliveryPartnerView';
import { SuperAdminPortal } from './components/SuperAdminPortal';
import { ShopDetailModal } from './components/ShopDetailModal';
import { LocationModal } from './components/LocationModal';
import { AddStoreModal } from './components/AddStoreModal';
import { EditStoreModal } from './components/EditStoreModal';
import { AuthModal } from './components/AuthModal';
import { AuthGate } from './components/AuthGate';
import { CloudDatabaseModal } from './components/CloudDatabaseModal';

const MainLayout: React.FC = () => {
  const { currentUser, activeTab, isCloudModalOpen, setIsCloudModalOpen, refreshCloudSync } = useApp();

  if (!currentUser) {
    return (
      <>
        <AuthGate />
        <CloudDatabaseModal
          isOpen={isCloudModalOpen}
          onClose={() => setIsCloudModalOpen(false)}
          onConnectionChange={refreshCloudSync}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center selection:bg-emerald-500 selection:text-white">
      {/* Mobile container - optimized for phone viewport */}
      <div className="w-full max-w-md bg-white min-h-screen shadow-2xl flex flex-col relative">
        {/* Sticky Mobile Header */}
        <Header />

        {/* Dynamic Screen Content */}
        <main className="flex-1">
          {activeTab === 'home' && <CustomerHome />}
          {activeTab === 'orders' && <OrdersView />}
          {activeTab === 'delivery' && <DeliveryPartnerView />}
          {activeTab === 'merchant' && <VendorPortal />}
          {activeTab === 'super_admin' && <SuperAdminPortal />}
        </main>

        {/* Bottom Navigation */}
        <BottomNav />

        {/* Floating Modals */}
        <ShopDetailModal />
        <LocationModal />
        <AddStoreModal />
        <EditStoreModal />
        <AuthModal />
        <CloudDatabaseModal
          isOpen={isCloudModalOpen}
          onClose={() => setIsCloudModalOpen(false)}
          onConnectionChange={refreshCloudSync}
        />
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
};

export default App;
