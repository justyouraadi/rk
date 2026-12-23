import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banner, Button, Card, TextInput } from '@astryxdesign/core';
import { PasswordInput } from '@/components/PasswordInput';
import { useVendorAuth } from '@/context/VendorAuthContext';
import { vendorApi } from '@/api/vendorApi';
import { ArrowRight, Sun, Moon } from 'lucide-react';

export default function LoginPage() {
  const { login, theme, toggleTheme } = useVendorAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try { await login(email, password); nav('/'); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setError(''); setMsg(''); setLoading(true);
    try {
      const res = await vendorApi.forgotPassword(email);
      setMsg(`OTP sent to ${res.email}${res.otp ? ` (OTP: ${res.otp})` : ''}`);
      setMode('reset');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError(''); setMsg(''); setLoading(true);
    try {
      await vendorApi.resetPassword({ email, otp, newPassword });
      setMsg('Password reset successfully. Please log in.');
      setMode('login');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative" style={{ background: 'var(--color-background-body)' }}>
      <div className="absolute top-5 right-5">
        <Button
          label="Toggle theme"
          isIconOnly
          variant="secondary"
          icon={theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          onClick={toggleTheme}
        />
      </div>

      <div className="w-full max-w-md">
        <Card padding={6}>
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm text-white" style={{ background: 'var(--color-accent)' }}>
                RK
              </div>
              <div>
                <h1 className="text-lg font-bold leading-tight">RK Printers Vendor Panel</h1>
                <p className="text-xs ax-muted">Trade Partner Sign In</p>
              </div>
            </div>

            {error && <Banner status="error" title={error} />}
            {msg && <Banner status="success" title={msg} />}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <TextInput label="Email Address" type="email" isRequired value={email} onChange={setEmail} placeholder="vendor@rkprinter.in" />
                <div className="space-y-1">
                  <PasswordInput label="Password" isRequired value={password} onChange={setPassword} placeholder="••••••••" />
                  <div className="text-right">
                    <button type="button" onClick={() => setMode('forgot')} className="text-[11px] font-semibold ax-muted hover:underline">
                      Forgot password?
                    </button>
                  </div>
                </div>
                <Button type="submit" label="Sign In" variant="primary" width="100%" isLoading={loading} endContent={<ArrowRight className="w-4 h-4" />} />
                <p className="text-[11px] ax-muted text-center">
                  Supports both Vendor Owner & Staff logins. Vendor accounts are created by RK Printers Admin after KYC verification.
                </p>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <TextInput label="Registered Email" type="email" isRequired value={email} onChange={setEmail} />
                <Button type="submit" label="Send Reset OTP" variant="primary" width="100%" isLoading={loading} />
                <Button label="Back to Sign In" variant="ghost" width="100%" onClick={() => setMode('login')} />
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleReset} className="space-y-4">
                <TextInput label="OTP Code" isRequired value={otp} onChange={setOtp} />
                <PasswordInput label="New Password" isRequired value={newPassword} onChange={setNewPassword} />
                <Button type="submit" label="Reset Password" variant="primary" width="100%" isLoading={loading} />
              </form>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
