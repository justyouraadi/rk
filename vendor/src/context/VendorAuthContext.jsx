import React, { createContext, useContext, useEffect, useState } from 'react';
import { vendorApi, getVendorToken } from '@/api/vendorApi';

const VendorAuthContext = createContext(null);

export function VendorAuthProvider({ children }) {
  const [vendor, setVendor] = useState(null);
  const [actor, setActor] = useState(() => {
    try { return JSON.parse(localStorage.getItem('rk_vendor_actor') || 'null'); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem('rk_vendor_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-astryx-theme', 'neutral');
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('rk_vendor_theme', theme);
  }, [theme]);

  const refreshProfile = async () => {
    const token = getVendorToken();
    if (!token) {
      setVendor(null);
      setLoading(false);
      return null;
    }
    try {
      const p = await vendorApi.getProfile();
      setVendor(p);
      return p;
    } catch {
      localStorage.removeItem('rk_vendor_token');
      localStorage.removeItem('rk_vendor_actor');
      setVendor(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refreshProfile(); }, []);

  const login = async (email, password) => {
    const res = await vendorApi.login(email, password);
    localStorage.setItem('rk_vendor_token', res.jwt);
    localStorage.setItem('rk_vendor_actor', JSON.stringify(res.actor));
    setVendor(res.vendor);
    setActor(res.actor);
    return res;
  };

  const register = async (data) => {
    const res = await vendorApi.register(data);
    localStorage.setItem('rk_vendor_token', res.jwt);
    localStorage.setItem('rk_vendor_actor', JSON.stringify(res.actor));
    setVendor(res.vendor);
    setActor(res.actor);
    return res;
  };

  const logout = () => {
    localStorage.removeItem('rk_vendor_token');
    localStorage.removeItem('rk_vendor_actor');
    setVendor(null);
    setActor(null);
  };

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  return (
    <VendorAuthContext.Provider value={{ vendor, setVendor, actor, loading, theme, toggleTheme, login, register, logout, refreshProfile }}>
      {children}
    </VendorAuthContext.Provider>
  );
}

export function useVendorAuth() {
  return useContext(VendorAuthContext);
}
