import React, { useEffect, useState } from 'react';
import { vendorApi } from '@/api/vendorApi';
import { useVendorAuth } from '@/context/VendorAuthContext';
import { Trash2, Plus } from 'lucide-react';
import { PasswordInput, CompactPasswordField } from '@/components/PasswordInput';

export default function AccountPage() {
  const { vendor, refreshProfile } = useVendorAuth();
  const [tab, setTab] = useState('profile');
  const [staff, setStaff] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [profileForm, setProfileForm] = useState({
    business_name: vendor?.business_name || '',
    owner_name: vendor?.owner_name || '',
    phone: vendor?.phone || '',
    gst_number: vendor?.gst_number || '',
    address: vendor?.address || '',
    city: vendor?.city || '',
    state: vendor?.state || '',
    pincode: vendor?.pincode || '',
    low_balance_threshold: vendor?.low_balance_threshold || 1000,
  });
  const [pwdForm, setPwdForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [staffForm, setStaffForm] = useState({ name: '', email: '', phone: '', password: '', role: 'OPERATOR' });

  const loadStaff = async () => { setStaff(await vendorApi.listStaff()); };
  useEffect(() => { loadStaff(); }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Account & Staff</h1>
          <p className="text-sm ax-muted">Vendor ID: <strong className="font-mono">{vendor?.vendor_code}</strong> · Tier: {vendor?.tier}</p>
        </div>
        <div className="flex gap-2">
          {[['profile', 'Edit Profile'], ['password', 'Change Password'], ['staff', 'Staff Logins']].map(([k, l]) => (
            <button key={k} onClick={() => { setTab(k); setMsg(''); setError(''); }} className={`ax-btn text-xs py-1.5 ${tab === k ? 'ax-btn-primary' : 'ax-btn-secondary'}`}>{l}</button>
          ))}
        </div>
      </div>

      {msg && <div className="p-3 rounded-lg text-xs ax-badge-green">{msg}</div>}
      {error && <div className="p-3 rounded-lg text-xs ax-badge-red">{error}</div>}

      {tab === 'profile' && (
        <form onSubmit={async (e) => { e.preventDefault(); try { await vendorApi.updateProfile(profileForm); await refreshProfile(); setMsg('Profile updated!'); } catch (err) { setError(err.message); } }} className="ax-card max-w-2xl space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="ax-label">Business Name</label><input className="ax-input" value={profileForm.business_name} onChange={(e) => setProfileForm({ ...profileForm, business_name: e.target.value })} /></div>
            <div><label className="ax-label">Owner Name</label><input className="ax-input" value={profileForm.owner_name} onChange={(e) => setProfileForm({ ...profileForm, owner_name: e.target.value })} /></div>
            <div><label className="ax-label">Phone</label><input className="ax-input" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} /></div>
            <div><label className="ax-label">GST Number</label><input className="ax-input" value={profileForm.gst_number} onChange={(e) => setProfileForm({ ...profileForm, gst_number: e.target.value })} /></div>
            <div><label className="ax-label">City</label><input className="ax-input" value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} /></div>
            <div><label className="ax-label">State</label><input className="ax-input" value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} /></div>
            <div><label className="ax-label">Pincode</label><input className="ax-input" value={profileForm.pincode} onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })} /></div>
            <div><label className="ax-label">Low-Balance Alert (₹)</label><input className="ax-input" type="number" value={profileForm.low_balance_threshold} onChange={(e) => setProfileForm({ ...profileForm, low_balance_threshold: Number(e.target.value) })} /></div>
          </div>
          <div><label className="ax-label">Address</label><textarea className="ax-textarea" rows={2} value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} /></div>
          <button className="ax-btn ax-btn-primary">Save Profile</button>
        </form>
      )}

      {tab === 'password' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError(''); setMsg('');
            if (pwdForm.newPassword !== pwdForm.confirmPassword) {
              setError('New password and confirmation do not match.');
              return;
            }
            if (pwdForm.newPassword.length < 8 || !/[A-Za-z]/.test(pwdForm.newPassword) || !/\d/.test(pwdForm.newPassword)) {
              setError('Password must be at least 8 characters and include both letters and numbers.');
              return;
            }
            try {
              await vendorApi.changePassword({ oldPassword: pwdForm.oldPassword, newPassword: pwdForm.newPassword });
              setPwdForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
              setMsg('Password updated successfully!');
            } catch (err) { setError(err.message); }
          }}
          className="ax-card max-w-md space-y-4"
        >
          <PasswordInput label="Current Password" isRequired value={pwdForm.oldPassword} onChange={(v) => setPwdForm({ ...pwdForm, oldPassword: v })} />
          <PasswordInput label="New Password" isRequired value={pwdForm.newPassword} onChange={(v) => setPwdForm({ ...pwdForm, newPassword: v })} />
          <PasswordInput label="Confirm New Password" isRequired value={pwdForm.confirmPassword} onChange={(v) => setPwdForm({ ...pwdForm, confirmPassword: v })} />
          <p className="text-[11px] ax-muted">Policy: Minimum 8 characters with at least one letter and one number.</p>
          <button className="ax-btn ax-btn-primary">Update Password</button>
        </form>
      )}

      {tab === 'staff' && (
        <div className="space-y-4">
          <form onSubmit={async (e) => { e.preventDefault(); try { await vendorApi.createStaff(staffForm); setStaffForm({ name: '', email: '', phone: '', password: '', role: 'OPERATOR' }); setMsg('Staff login created!'); loadStaff(); } catch (err) { setError(err.message); } }} className="ax-card grid sm:grid-cols-6 gap-2">
            <input className="ax-input" placeholder="Name *" required value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} />
            <input className="ax-input" type="email" placeholder="Email *" required value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} />
            <input className="ax-input" placeholder="Phone" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} />
            <CompactPasswordField placeholder="Password *" required value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} />
            <select className="ax-select" value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}>
              <option value="OPERATOR">Operator</option>
              <option value="MANAGER">Manager</option>
              <option value="ACCOUNTANT">Accountant</option>
            </select>
            <button className="ax-btn ax-btn-primary"><Plus className="w-4 h-4" /> Create</button>
          </form>

          <div className="ax-surface overflow-x-auto">
            <table className="ax-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {staff.length === 0 ? <tr><td colSpan={5} className="text-center py-8 ax-muted">No staff logins created yet.</td></tr> : staff.map((s) => (
                  <tr key={s.id}>
                    <td className="font-semibold text-xs">{s.name}</td>
                    <td className="text-xs ax-muted">{s.email}</td>
                    <td><span className="ax-badge ax-badge-blue">{s.role}</span></td>
                    <td><span className={`ax-badge ${s.is_active ? 'ax-badge-green' : 'ax-badge-red'}`}>{s.is_active ? 'Active' : 'Disabled'}</span></td>
                    <td className="text-right"><button onClick={async () => { await vendorApi.deleteStaff(s.id); loadStaff(); }} className="ax-btn ax-btn-ghost p-1"><Trash2 className="w-4 h-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
