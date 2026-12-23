import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { AuthProvider } from '@/lib/AuthContext';
import { Toaster } from '@/components/ui/toaster';
import ScrollToTop from '@/components/ScrollToTop';

// Layout & Auth
import AdminLayout from '@/components/AdminLayout';
import RequirePermission from '@/components/RequirePermission';
import AdminTeamRoles from '@/pages/admin/AdminTeamRoles';
import Login from '@/pages/Login';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';

// Admin pages
import AdminDashboard from '@/pages/admin/AdminDashboard';
import AdminLeads from '@/pages/admin/AdminLeads';
import AdminCustomers from '@/pages/admin/AdminCustomers';
import AdminQuotations from '@/pages/admin/AdminQuotations';
import AdminOrders from '@/pages/admin/AdminOrders';
import AdminCatalogue from '@/pages/admin/AdminCatalogue';
import AdminIndustries from '@/pages/admin/AdminIndustries';
import AdminCategories from '@/pages/admin/AdminCategories';
import AdminProducts from '@/pages/admin/AdminProducts';
import AdminServices from '@/pages/admin/AdminServices';
import AdminBulkImport from '@/pages/admin/AdminBulkImport';
import AdminBulkImages from '@/pages/admin/AdminBulkImages';
import AdminMediaLibrary from '@/pages/admin/AdminMediaLibrary';
import AdminImportHistory from '@/pages/admin/AdminImportHistory';
import AdminInventory from '@/pages/admin/AdminInventory';
import AdminPayments from '@/pages/admin/AdminPayments';
import AdminDelivery from '@/pages/admin/AdminDelivery';
import AdminPortfolio from '@/pages/admin/AdminPortfolio';
import AdminReviews from '@/pages/admin/AdminReviews';
import AdminOffers from '@/pages/admin/AdminOffers';
import AdminBlog from '@/pages/admin/AdminBlog';
import AdminSettings from '@/pages/admin/AdminSettings';
import AdminVendors from '@/pages/admin/AdminVendors';
import AdminVendorRates from '@/pages/admin/AdminVendorRates';
import AdminVendorOrders from '@/pages/admin/AdminVendorOrders';
import AdminVendorWallet from '@/pages/admin/AdminVendorWallet';
import AdminVendorComplaints from '@/pages/admin/AdminVendorComplaints';
import AdminVendorReports from '@/pages/admin/AdminVendorReports';
import AdminVendorContent from '@/pages/admin/AdminVendorContent';

export default function App() {
    return (
        <AuthProvider>
            <QueryClientProvider client={queryClientInstance}>
                <Router>
                    <ScrollToTop />
                    <Routes>
                        {/* Auth */}
                        <Route path="/login" element={<Login />} />
                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route path="/reset-password" element={<ResetPassword />} />

                        {/* Admin routes with /admin prefix */}
                        <Route path="/admin" element={<AdminLayout />}>
                            <Route index element={<RequirePermission module="overview"><AdminDashboard /></RequirePermission>} />
                            <Route path="leads" element={<RequirePermission module="sales"><AdminLeads /></RequirePermission>} />
                            <Route path="customers" element={<RequirePermission module="sales"><AdminCustomers /></RequirePermission>} />
                            <Route path="quotations" element={<RequirePermission module="sales"><AdminQuotations /></RequirePermission>} />
                            <Route path="orders" element={<RequirePermission module="sales"><AdminOrders /></RequirePermission>} />
                            <Route path="catalogue" element={<RequirePermission module="catalogue"><AdminCatalogue /></RequirePermission>} />
                            <Route path="industries" element={<RequirePermission module="catalogue"><AdminIndustries /></RequirePermission>} />
                            <Route path="categories" element={<RequirePermission module="catalogue"><AdminCategories /></RequirePermission>} />
                            <Route path="products" element={<RequirePermission module="catalogue"><AdminProducts /></RequirePermission>} />
                            <Route path="services" element={<RequirePermission module="catalogue"><AdminServices /></RequirePermission>} />
                            <Route path="bulk-import" element={<RequirePermission module="catalogue"><AdminBulkImport /></RequirePermission>} />
                            <Route path="bulk-images" element={<RequirePermission module="catalogue"><AdminBulkImages /></RequirePermission>} />
                            <Route path="media-library" element={<RequirePermission module="catalogue"><AdminMediaLibrary /></RequirePermission>} />
                            <Route path="import-history" element={<RequirePermission module="catalogue"><AdminImportHistory /></RequirePermission>} />
                            <Route path="inventory" element={<RequirePermission module="operations"><AdminInventory /></RequirePermission>} />
                            <Route path="payments" element={<RequirePermission module="operations"><AdminPayments /></RequirePermission>} />
                            <Route path="delivery" element={<RequirePermission module="operations"><AdminDelivery /></RequirePermission>} />
                            <Route path="portfolio" element={<RequirePermission module="content"><AdminPortfolio /></RequirePermission>} />
                            <Route path="reviews" element={<RequirePermission module="content"><AdminReviews /></RequirePermission>} />
                            <Route path="offers" element={<RequirePermission module="content"><AdminOffers /></RequirePermission>} />
                            <Route path="blog" element={<RequirePermission module="content"><AdminBlog /></RequirePermission>} />
                            <Route path="team" element={<RequirePermission module="team"><AdminTeamRoles /></RequirePermission>} />
                            <Route path="settings" element={<RequirePermission module="settings"><AdminSettings /></RequirePermission>} />
                            <Route path="vendors" element={<RequirePermission module="vendors"><AdminVendors /></RequirePermission>} />
                            <Route path="vendor-rates" element={<RequirePermission module="vendors"><AdminVendorRates /></RequirePermission>} />
                            <Route path="vendor-orders" element={<RequirePermission module="vendors"><AdminVendorOrders /></RequirePermission>} />
                            <Route path="vendor-wallet" element={<RequirePermission module="vendors"><AdminVendorWallet /></RequirePermission>} />
                            <Route path="vendor-complaints" element={<RequirePermission module="vendors"><AdminVendorComplaints /></RequirePermission>} />
                            <Route path="vendor-reports" element={<RequirePermission module="vendors"><AdminVendorReports /></RequirePermission>} />
                            <Route path="vendor-content" element={<RequirePermission module="vendors"><AdminVendorContent /></RequirePermission>} />
                        </Route>

                        {/* Direct root redirect to /admin */}
                        <Route path="/" element={<Navigate to="/admin" replace />} />
                        <Route path="*" element={<Navigate to="/admin" replace />} />
                    </Routes>
                    <Toaster />
                </Router>
            </QueryClientProvider>
        </AuthProvider>
    );
}

