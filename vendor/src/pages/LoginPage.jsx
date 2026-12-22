import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banner, Button, Card, TextInput } from '@astryxdesign/core';
import { PasswordInput } from '@/components/PasswordInput';
import { useVendorAuth } from '@/context/VendorAuthContext';
import { vendorApi } from '@/api/vendorApi';
import { ArrowRight, Sun, Moon } from 'lucide-react';

export default function LoginPage() {
  const { login, register, theme, toggleTheme } = useVendorAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [reg, setReg] = useState({
    business_name: '', owner_name: '', email: '', phone: '', password: '', confirm_password: '',
    gst_number: '', city: '', state: '', pincode: '', address: '', accepted_terms: false,
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try { await login(email, password); nav('/'); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (reg.password !== reg.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    if (reg.password.length < 8 || !/[A-Za-z]/.test(reg.password) || !/\d/.test(reg.password)) {
      setError('Password must be at least 8 characters with letters and numbers.');
      return;
    }
    if (!reg.accepted_terms) {
      setError('Please accept the Terms & Conditions to register.');
      return;
    }
    setLoading(true);
    try { await register(reg); nav('/'); }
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
                <p className="text-xs ax-muted">Powered by Meta Astryx Components</p>
              </div>
            </div>

            <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--color-background-muted)' }}>
              {['login', 'register'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setMode(t); setError(''); setMsg(''); }}
                  className="flex-1 py-2 text-xs font-semibold rounded-lg transition-colors"
                  style={{
                    background: mode === t ? 'var(--color-background-surface)' : 'transparent',
                    color: mode === t ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                  }}
                >
                  {t === 'login' ? 'Sign In' : 'Vendor Registration'}
                </button>
              ))}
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
                <p className="text-[11px] ax-muted text-center">Supports both Vendor Owner & Staff logins.</p>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <TextInput label="Business Name" isRequired value={reg.business_name} onChange={(v) => setReg({ ...reg, business_name: v })} />
                  <TextInput label="Owner Name" isRequired value={reg.owner_name} onChange={(v) => setReg({ ...reg, owner_name: v })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <TextInput label="Email" type="email" isRequired value={reg.email} onChange={(v) => setReg({ ...reg, email: v })} />
                  <TextInput label="Phone" type="tel" isRequired value={reg.phone} onChange={(v) => setReg({ ...reg, phone: v })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <PasswordInput label="Password" isRequired value={reg.password} onChange={(v) => setReg({ ...reg, password: v })} />
                  <PasswordInput label="Confirm Password" isRequired value={reg.confirm_password} onChange={(v) => setReg({ ...reg, confirm_password: v })} />
                </div>
                <TextInput label="GST Number (Optional)" value={reg.gst_number} onChange={(v) => setReg({ ...reg, gst_number: v })} placeholder="e.g. 08ABCDE1234F1Z5" />
                <div className="grid grid-cols-3 gap-2">
                  <TextInput label="City" value={reg.city} onChange={(v) => setReg({ ...reg, city: v })} />
                  <TextInput label="State" value={reg.state} onChange={(v) => setReg({ ...reg, state: v })} />
                  <TextInput label="Pincode" value={reg.pincode} onChange={(v) => setReg({ ...reg, pincode: v })} />
                </div>
                <label className="flex items-start gap-2 text-xs ax-muted cursor-pointer pt-1">
                  <input type="checkbox" className="mt-0.5" checked={reg.accepted_terms} onChange={(e) => setReg({ ...reg, accepted_terms: e.target.checked })} />
                  <span>I agree to the RK Printers Vendor Terms & Conditions and trade policies.</span>
                </label>
                <p className="text-[11px] ax-muted p-2.5 rounded-lg" style={{ background: 'var(--color-background-muted)' }}>
                  Note: New vendor accounts require Admin approval before placing trade orders.
                </p>
                <Button type="submit" label="Create Vendor Account" variant="primary" width="100%" isLoading={loading} />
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
