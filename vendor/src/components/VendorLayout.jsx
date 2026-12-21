import React, { useMemo, useState } from 'react';
import { Link, Outlet, Navigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, PlusCircle, PackageSearch, Wallet, FileSpreadsheet,
  BarChart3, LifeBuoy, Factory, Store, UserCog, LogOut, Search, Menu, X,
  Sun, Moon, AlertTriangle
} from 'lucide-react';
import { Avatar, Badge, Button, Divider, Spinner, TextInput } from '@astryxdesign/core';
import { useVendorAuth } from '@/context/VendorAuthContext';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { title: 'Dashboard', to: '/', icon: LayoutDashboard },
      { title: 'Add Order', to: '/add-order', icon: PlusCircle },
      { title: 'Order Status', to: '/orders', icon: PackageSearch },
    ],
  },
  {
    label: 'Finance & Rates',
    items: [
      { title: 'Wallet', to: '/wallet', icon: Wallet },
      { title: 'Rate List', to: '/rates', icon: FileSpreadsheet },
      { title: 'Reports', to: '/reports', icon: BarChart3 },
    ],
  },
  {
    label: 'Business Suite',
    items: [
      { title: 'Shop Software', to: '/shop', icon: Store },
      { title: 'Production Franchise', to: '/franchise', icon: Factory },
      { title: 'Support & Training', to: '/support', icon: LifeBuoy },
    ],
  },
  {
    label: 'Account',
    items: [
      { title: 'Profile & Staff', to: '/account', icon: UserCog },
    ],
  },
];

export default function VendorLayout() {
  const { vendor, actor, loading, logout, theme, toggleTheme } = useVendorAuth();
  const loc = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');

  const filteredGroups = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((i) => i.title.toLowerCase().includes(q)),
    })).filter((g) => g.items.length > 0);
  }, [menuSearch]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-background-body)' }}>
        <Spinner size="lg" />
      </div>
    );
  }

  if (!vendor) {
    return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  }

  const isLowBalance = Number(vendor.wallet_balance || 0) < Number(vendor.low_balance_threshold || 1000);

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--color-background-body)' }}>
      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 flex flex-col transition-transform lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          background: 'var(--color-background-surface)',
          borderRight: '1px solid var(--color-border)',
        }}
      >
        <div
          className="h-16 px-4 flex items-center gap-3 shrink-0"
          style={{ borderBottom: '1px solid var(--color-border)' }}
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 text-white"
            style={{ background: 'var(--color-accent)' }}
          >
            RK
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm truncate">Vendor Panel</div>
            <div className="text-[11px] ax-muted truncate">{vendor.vendor_code} · {vendor.tier}</div>
          </div>
          <div className="ml-auto lg:hidden">
            <Button label="Close menu" isIconOnly variant="ghost" icon={<X className="w-4 h-4" />} onClick={() => setMenuOpen(false)} />
          </div>
        </div>

        <div className="px-3 pt-3">
          <TextInput
            label="Search menu"
            isLabelHidden
            type="search"
            size="md"
            placeholder="Search menu..."
            startIcon={<Search className="w-4 h-4" />}
            value={menuSearch}
            onChange={(val) => setMenuSearch(val)}
          />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {filteredGroups.map((g) => (
            <div key={g.label}>
              <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider ax-muted">
                {g.label}
              </div>
              <div className="space-y-0.5">
                {g.items.map((item) => {
                  const active = item.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(item.to);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors"
                      style={{
                        background: active ? 'var(--color-accent)' : 'transparent',
                        color: active ? '#ffffff' : 'var(--color-text-secondary)',
                      }}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <Divider />
        <div className="p-3 shrink-0 space-y-2">
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg" style={{ background: 'var(--color-background-muted)' }}>
            <Avatar name={actor?.name || vendor.owner_name} size="sm" />
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">{actor?.name || vendor.owner_name}</div>
              <div className="text-[11px] ax-muted truncate">{vendor.business_name}</div>
            </div>
          </div>
          <Button label="Logout" variant="ghost" width="100%" icon={<LogOut className="w-4 h-4" />} onClick={logout} />
        </div>
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setMenuOpen(false)} />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <header
          className="no-print h-16 px-4 sm:px-6 flex items-center gap-3 sticky top-0 z-20"
          style={{
            background: 'var(--color-background-surface)',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          <div className="lg:hidden">
            <Button label="Open menu" isIconOnly variant="ghost" icon={<Menu className="w-5 h-5" />} onClick={() => setMenuOpen(true)} />
          </div>
          <div className="text-sm font-semibold hidden sm:block truncate">{vendor.business_name}</div>
          {vendor.status === 'PENDING' && (
            <Badge variant="warning" label="Approval Pending" />
          )}
          <div className="ml-auto flex items-center gap-2.5">
            <Link to="/wallet">
              <Badge
                variant={isLowBalance ? 'error' : 'success'}
                icon={isLowBalance ? <AlertTriangle className="w-3.5 h-3.5" /> : <Wallet className="w-3.5 h-3.5" />}
                label={`₹${Number(vendor.wallet_balance || 0).toLocaleString('en-IN')}`}
              />
            </Link>
            <Button
              label="Toggle theme"
              isIconOnly
              variant="secondary"
              tooltip={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              icon={theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              onClick={toggleTheme}
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
