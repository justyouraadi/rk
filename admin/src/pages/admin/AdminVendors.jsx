import React, { useEffect, useState } from 'react';
import { adminVendorApi } from '@/api/adminVendorApi';
import { CheckCircle2, XCircle, Search, Eye, ShieldAlert, Users, Loader2, X } from 'lucide-react';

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
  const [detailLoading, setDetailLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminVendorApi.listVendors({ search, status: statusFilter, tier: tierFilter });
      setVendors(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [statusFilter, tierFilter]);

  const openDetail = async (id) => {
    setDetailLoading(true);
    try {
      const d = await adminVendorApi.getVendor(id);
      setSelected(d);
    } finally {
      setDetailLoading(false);
    }
  };

  const updateVendor = async (id, patch) => {
    await adminVendorApi.updateVendor(id, patch);
    await load();
    if (selected?.id === id) openDetail(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-extrabold">Vendor Management</h1>
          <p className="text-sm text-ink-soft">Approve applications, manage tiers, edit profiles & inspect staff logins.</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
            <input
              className="rk-input pl-9 py-2 text-sm w-56"
              placeholder="Search name, code, city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
            />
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
                      onChange={(e) => updateVendor(v.id, { tier: e.target.value })}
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
                          <button onClick={() => updateVendor(v.id, { status: 'ACTIVE' })} className="p-1.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100" title="Approve">
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => updateVendor(v.id, { status: 'REJECTED' })} className="p-1.5 rounded bg-red-50 text-red-700 hover:bg-red-100" title="Reject">
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {v.status === 'ACTIVE' && (
                        <button onClick={() => updateVendor(v.id, { status: 'SUSPENDED' })} className="p-1.5 rounded bg-amber-50 text-amber-700 hover:bg-amber-100" title="Suspend">
                          <ShieldAlert className="w-4 h-4" />
                        </button>
                      )}
                      {v.status === 'SUSPENDED' && (
                        <button onClick={() => updateVendor(v.id, { status: 'ACTIVE' })} className="p-1.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100" title="Activate">
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => openDetail(v.id)} className="p-1.5 rounded border hover:bg-muted" title="View Details & Staff">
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
              <button onClick={() => setSelected(null)} className="p-1 rounded hover:bg-muted"><X className="w-5 h-5" /></button>
            </div>
            {detailLoading ? <Loader2 className="w-6 h-6 animate-spin mx-auto my-8" /> : selected && (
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
            )}
          </div>
        </div>
      )}
    </div>
  );
}
