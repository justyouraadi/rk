import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LayerProvider } from '@astryxdesign/core';
import { VendorAuthProvider } from '@/context/VendorAuthContext';
import VendorLayout from '@/components/VendorLayout';
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';
import AddOrderPage from '@/pages/AddOrderPage';
import OrdersPage from '@/pages/OrdersPage';
import WalletPage from '@/pages/WalletPage';
import RateListPage from '@/pages/RateListPage';
import ReportsPage from '@/pages/ReportsPage';
import SupportPage from '@/pages/SupportPage';
import FranchisePage from '@/pages/FranchisePage';
import ShopSoftwarePage from '@/pages/ShopSoftwarePage';
import AccountPage from '@/pages/AccountPage';

export default function App() {
  return (
    <LayerProvider>
      <VendorAuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<VendorLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="add-order" element={<AddOrderPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="wallet" element={<WalletPage />} />
              <Route path="rates" element={<RateListPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="support" element={<SupportPage />} />
              <Route path="franchise" element={<FranchisePage />} />
              <Route path="shop" element={<ShopSoftwarePage />} />
              <Route path="account" element={<AccountPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </VendorAuthProvider>
    </LayerProvider>
  );
}
