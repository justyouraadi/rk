import React, { useEffect, useState } from 'react';
import { adminVendorApi } from '@/api/adminVendorApi';
import { CheckCircle2, XCircle, Search, Eye, ShieldAlert, Users, Loader2, X, Pencil } from 'lucide-react';

const STATUS_BADGE = {
  ACTIVE: 'bg-emerald-100 text-emerald-700',
  PENDING: 'bg-amber-100 text-amber-700',
  SUSPENDED: 'bg-red-100 text-red-700',
  REJECTED: 'bg-slate-200 text-slate-700',
};

export default function AdminVendors() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [detailLoading, setDetailLoading] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminVendorApi.listVendors({ search, status: statusFilter, tier: tierFilter });
      setVendors(data || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [statusFilter, tierFilter]);

  const openDetail = async (id, startEdit = false) => {
    setDetailLoading(true);
    setEditMode(startEdit);
    try {
      const d = await adminVendorApi.getVendor(id);
      setSelected(d);
      setEditForm({
        business_name: d.business_name || '',
        owner_name: d.owner_name || '',
        phone: d.phone || '',
        gst_number: d.gst_number || '',
        city: d.city || '',
        state: d.state || '',
        pincode: d.pincode || '',
        address: d.address || '',
        low_balance_threshold: d.low_balance_threshold ?? 1000,
      });
    } finally { setDetailLoading(false); }
  };

  const executeUpdate = async (id, patch) => {
    await adminVendorApi.updateVendor(id, patch);
    await load();
    if (selected?.id === id) openDetail(id, false);
  };

  const updateVendor = (id, patch, confirmMessage, danger = false) => {
    if (confirmMessage) {
      setConfirmModal({
        title: 'Confirm Vendor Update',
        message: confirmMessage,
        danger,
        onConfirm: async () => {
          setConfirmModal(null);
          await executeUpdate(id, patch);
        },
      });
      return;
    }
    executeUpdate(id, patch);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    await updateVendor(selected.id, { ...editForm, low_balance_threshold: Number(editForm.low_balance_threshold || 1000) });
    setEditMode(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-extrabold">Vendor Management</h1>
          <p className="text-sm text-ink-soft">Approve applications, manage tiers, edit profiles & inspect staff logins.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
            <input className="rk-input pl-9 py-2 text-sm w-56" placeholder="Search name, code, city..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} />
          </div>
          <select className="rk-input py-2 text-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <select className="rk-input py-2 text-sm" value={tierFilter} onChange={(e) => setTierFilter(e.target.value)}>
            <option value="ALL">All Tiers</option>
            <option value="SILVER">Silver</option>
            <option value="GOLD">Gold</option>
            <option value="PLATINUM">Platinum</option>
            <option value="STANDARD">Standard</option>
          </select>
          <button onClick={load} className="px-4 py-2 rounded-lg bg-rk-red text-white text-sm font-semibold">Search</button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-black/8 overflow-x-auto">
        {loading ? (
          <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-rk-red" /></div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
              <tr>
                <th className="p-3">Vendor</th>
                <th className="p-3">Location</th>
                <th className="p-3">Tier</th>
                <th className="p-3">Wallet</th>
                <th className="p-3">Orders / Staff</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {vendors.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-ink-soft">No vendors found.</td></tr>
              ) : vendors.map((v) => (
                <tr key={v.id} className="hover:bg-muted/20">
                  <td className="p-3">
                    <p className="font-bold text-ink">{v.business_name}</p>
                    <p className="text-xs text-ink-soft">{v.vendor_code} · {v.owner_name} · {v.phone}</p>
                  </td>
                  <td className="p-3 text-xs">{v.city || '—'}, {v.state || '—'}</td>
                  <td className="p-3">
                    <select
                      className="border rounded px-2 py-1 text-xs font-semibold"
                      value={v.tier}
                      onChange={(e) => updateVendor(v.id, { tier: e.target.value }, `Change tier for "${v.business_name}" from ${v.tier} to ${e.target.value}?`)}
                    >
                      <option value="SILVER">SILVER</option>
                      <option value="GOLD">GOLD</option>
                      <option value="PLATINUM">PLATINUM</option>
                      <option value="STANDARD">STANDARD</option>
                    </select>
                  </td>
                  <td className="p-3 font-semibold">₹{Number(v.wallet_balance || 0).toLocaleString('en-IN')}</td>
                  <td className="p-3 text-xs">{v._count?.orders || 0} orders · {v._count?.staff || 0} staff</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${STATUS_BADGE[v.status] || 'bg-slate-100'}`}>
                      {v.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1.5">
                      {v.status === 'PENDING' && (
                        <>
                          <button onClick={() => updateVendor(v.id, { status: 'ACTIVE' }, `Approve vendor "${v.business_name}"?`)} className="p-1.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100" title="Approve">
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => updateVendor(v.id, { status: 'REJECTED' }, `Reject vendor application for "${v.business_name}"?`)} className="p-1.5 rounded bg-red-50 text-red-700 hover:bg-red-100" title="Reject">
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {v.status === 'ACTIVE' && (
                        <button onClick={() => updateVendor(v.id, { status: 'SUSPENDED' }, `Suspend vendor "${v.business_name}"? They will not be able to log in or place orders.`, true)} className="p-1.5 rounded bg-amber-50 text-amber-700 hover:bg-amber-100" title="Suspend">
                          <ShieldAlert className="w-4 h-4" />
                        </button>
                      )}
                      {v.status === 'SUSPENDED' && (
                        <button onClick={() => updateVendor(v.id, { status: 'ACTIVE' }, `Re-activate vendor "${v.business_name}"?`)} className="p-1.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100" title="Activate">
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => openDetail(v.id, true)} className="p-1.5 rounded border hover:bg-muted" title="Edit Profile">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => openDetail(v.id, false)} className="p-1.5 rounded border hover:bg-muted" title="View Details & Staff">
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {(selected || detailLoading) && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg">{selected?.business_name || 'Loading...'}</h2>
              <div className="flex items-center gap-2">
                {selected && !editMode && (
                  <button onClick={() => setEditMode(true)} className="px-3 py-1 rounded-lg border text-xs font-semibold hover:bg-muted inline-flex items-center gap-1">
                    <Pencil className="w-3.5 h-3.5" /> Edit Profile
                  </button>
                )}
                <button onClick={() => { setSelected(null); setEditMode(false); }} className="p-1 rounded hover:bg-muted"><X className="w-5 h-5" /></button>
              </div>
            </div>
            {detailLoading ? <Loader2 className="w-6 h-6 animate-spin mx-auto my-8" /> : selected && (
              editMode ? (
                <form onSubmit={saveEdit} className="space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3 text-sm">
                    <div><label className="text-xs font-semibold text-ink-soft">Business Name</label><input className="rk-input mt-1" value={editForm.business_name} onChange={(e) => setEditForm({ ...editForm, business_name: e.target.value })} /></div>
                    <div><label className="text-xs font-semibold text-ink-soft">Owner Name</label><input className="rk-input mt-1" value={editForm.owner_name} onChange={(e) => setEditForm({ ...editForm, owner_name: e.target.value })} /></div>
                    <div><label className="text-xs font-semibold text-ink-soft">Phone</label><input className="rk-input mt-1" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></div>
                    <div><label className="text-xs font-semibold text-ink-soft">GST Number</label><input className="rk-input mt-1" value={editForm.gst_number} onChange={(e) => setEditForm({ ...editForm, gst_number: e.target.value })} /></div>
                    <div><label className="text-xs font-semibold text-ink-soft">City</label><input className="rk-input mt-1" value={editForm.city} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} /></div>
                    <div><label className="text-xs font-semibold text-ink-soft">State</label><input className="rk-input mt-1" value={editForm.state} onChange={(e) => setEditForm({ ...editForm, state: e.target.value })} /></div>
                    <div><label className="text-xs font-semibold text-ink-soft">Pincode</label><input className="rk-input mt-1" value={editForm.pincode} onChange={(e) => setEditForm({ ...editForm, pincode: e.target.value })} /></div>
                    <div><label className="text-xs font-semibold text-ink-soft">Low-Balance Alert (₹)</label><input type="number" className="rk-input mt-1" value={editForm.low_balance_threshold} onChange={(e) => setEditForm({ ...editForm, low_balance_threshold: e.target.value })} /></div>
                  </div>
                  <div><label className="text-xs font-semibold text-ink-soft">Address</label><textarea className="rk-input mt-1" rows={2} value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} /></div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setEditMode(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
                    <button type="submit" className="px-4 py-2 bg-rk-red text-white rounded-lg text-sm font-semibold">Save Profile</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="grid sm:grid-cols-2 gap-3 text-sm bg-muted/30 p-4 rounded-xl">
                    <div><span className="text-ink-soft">Vendor Code:</span> <strong>{selected.vendor_code}</strong></div>
                    <div><span className="text-ink-soft">Owner:</span> <strong>{selected.owner_name}</strong></div>
                    <div><span className="text-ink-soft">Email:</span> {selected.email}</div>
                    <div><span className="text-ink-soft">Phone:</span> {selected.phone}</div>
                    <div><span className="text-ink-soft">GST:</span> {selected.gst_number || '—'}</div>
                    <div><span className="text-ink-soft">City/State:</span> {selected.city}, {selected.state}</div>
                    <div><span className="text-ink-soft">Wallet:</span> <strong>₹{selected.wallet_balance}</strong></div>
                    <div><span className="text-ink-soft">SMS Credits:</span> {selected.sms_credits}</div>
                  </div>
                  <div>
                    <h3 className="font-bold text-sm flex items-center gap-1.5 mb-2"><Users className="w-4 h-4 text-rk-red" /> Staff Logins ({selected.staff?.length || 0})</h3>
                    {(!selected.staff || selected.staff.length === 0) ? (
                      <p className="text-xs text-ink-soft">No staff logins created.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {selected.staff.map((s) => (
                          <div key={s.id} className="flex justify-between text-xs border rounded-lg p-2.5">
                            <div><strong>{s.name}</strong> ({s.email})</div>
                            <span className="px-2 py-0.5 rounded bg-muted font-semibold">{s.role}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}

      {confirmModal && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-heading font-bold text-lg text-ink">{confirmModal.title}</h3>
            <p className="text-sm text-ink-soft">{confirmModal.message}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setConfirmModal(null)} className="px-4 py-2 border rounded-lg text-sm font-semibold hover:bg-muted">
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className={`px-4 py-2 rounded-lg text-sm font-semibold text-white ${confirmModal.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-rk-red hover:bg-red-700'}`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
