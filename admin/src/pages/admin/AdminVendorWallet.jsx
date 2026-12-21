import React, { useEffect, useMemo, useState } from 'react';
import { adminVendorApi } from '@/api/adminVendorApi';
import { Loader2, Plus, Search } from 'lucide-react';

const STATUS_BADGE = {
  SUCCESS: 'bg-emerald-100 text-emerald-700',
  PENDING: 'bg-amber-100 text-amber-700',
  FAILED: 'bg-red-100 text-red-700',
};

export default function AdminVendorWallet() {
  const [txs, setTxs] = useState([]);
  const [notes, setNotes] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('transactions');
  const [search, setSearch] = useState('');
  const [refFilter, setRefFilter] = useState('ALL');
  const [noteForm, setNoteForm] = useState({ vendor_id: '', type: 'CREDIT_NOTE', amount: '', gst_amount: 0, reason: '' });
  const [adjForm, setAdjForm] = useState({ vendor_id: '', type: 'CREDIT', amount: '', description: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [t, n, v] = await Promise.all([
        adminVendorApi.listTransactions(),
        adminVendorApi.listNotes(),
        adminVendorApi.listVendors(),
      ]);
      setTxs(t || []);
      setNotes(n || []);
      setVendors(v || []);
      if (v?.[0] && !noteForm.vendor_id) {
        setNoteForm((f) => ({ ...f, vendor_id: v[0].id }));
        setAdjForm((f) => ({ ...f, vendor_id: v[0].id }));
      }
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const filteredTxs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return txs.filter((t) => {
      if (refFilter !== 'ALL' && t.reference_type !== refFilter) return false;
      if (!q) return true;
      return (
        String(t.tx_code || '').toLowerCase().includes(q) ||
        String(t.razorpay_payment_id || '').toLowerCase().includes(q) ||
        String(t.razorpay_order_id || '').toLowerCase().includes(q) ||
        String(t.vendor?.business_name || '').toLowerCase().includes(q) ||
        String(t.description || '').toLowerCase().includes(q)
      );
    });
  }, [txs, search, refFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-heading font-extrabold">Vendor Wallet & Payment Reconciliation</h1>
          <p className="text-sm text-ink-soft">Razorpay payment IDs, timestamps, statuses, ledger reconciliation, refunds & credit/debit notes.</p>
        </div>
        <div className="flex gap-2">
          {['transactions', 'notes', 'adjust'].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-lg text-sm font-semibold capitalize ${tab === t ? 'bg-rk-red text-white' : 'bg-white border'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? <Loader2 className="w-6 h-6 animate-spin text-rk-red mx-auto" /> : (
        <>
          {tab === 'transactions' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
                  <input className="rk-input pl-9 py-2 text-sm" placeholder="Search TX code, Razorpay ID, vendor..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <select className="rk-input py-2 text-sm w-48" value={refFilter} onChange={(e) => setRefFilter(e.target.value)}>
                  <option value="ALL">All Types</option>
                  <option value="RAZORPAY_TOPUP">Razorpay Top-Up</option>
                  <option value="ORDER_DEBIT">Order Debit</option>
                  <option value="REFUND">Refund</option>
                  <option value="CREDIT_NOTE">Credit Note</option>
                  <option value="DEBIT_NOTE">Debit Note</option>
                  <option value="ADMIN_ADJUST">Admin Adjust</option>
                </select>
              </div>

              <div className="bg-white rounded-xl border border-black/8 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
                    <tr>
                      <th className="p-3">Date & TX Code</th>
                      <th className="p-3">Vendor</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Balance After</th>
                      <th className="p-3">Razorpay IDs</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {filteredTxs.length === 0 ? (
                      <tr><td colSpan={8} className="p-8 text-center text-ink-soft">No matching transactions.</td></tr>
                    ) : filteredTxs.map((t) => (
                      <tr key={t.id}>
                        <td className="p-3 text-xs">
                          <div className="font-mono font-semibold">{t.tx_code}</div>
                          <div className="text-[11px] text-ink-soft">{t.createdAt ? new Date(t.createdAt).toLocaleString('en-IN') : '—'}</div>
                        </td>
                        <td className="p-3 text-xs font-medium">{t.vendor?.business_name || '—'}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${t.type === 'DEBIT' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                            {t.type}
                          </span>
                        </td>
                        <td className="p-3 font-bold">₹{Number(t.amount).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-xs">₹{Number(t.balance_after).toLocaleString('en-IN')}</td>
                        <td className="p-3 font-mono text-[11px] text-ink-soft">
                          {t.razorpay_payment_id ? (
                            <>
                              <div>Pay: {t.razorpay_payment_id}</div>
                              {t.razorpay_order_id && <div>Ord: {t.razorpay_order_id}</div>}
                            </>
                          ) : (
                            <span className="text-ink-soft/60">—</span>
                          )}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${STATUS_BADGE[t.status] || 'bg-slate-100'}`}>
                            {t.status || 'SUCCESS'}
                          </span>
                        </td>
                        <td className="p-3 text-xs text-ink-soft">{t.description || t.reference_type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'notes' && (
            <div className="grid lg:grid-cols-3 gap-5">
              <form onSubmit={async (e) => { e.preventDefault(); await adminVendorApi.issueNote(noteForm); setNoteForm({ ...noteForm, amount: '', reason: '' }); load(); }} className="bg-white rounded-xl border border-black/8 p-5 space-y-3">
                <h3 className="font-bold flex items-center gap-1.5"><Plus className="w-4 h-4 text-rk-red" /> Issue Credit / Debit Note</h3>
                <select className="rk-input w-full" value={noteForm.vendor_id} onChange={(e) => setNoteForm({ ...noteForm, vendor_id: e.target.value })}>
                  {vendors.map((v) => <option key={v.id} value={v.id}>{v.business_name} ({v.vendor_code})</option>)}
                </select>
                <select className="rk-input w-full" value={noteForm.type} onChange={(e) => setNoteForm({ ...noteForm, type: e.target.value })}>
                  <option value="CREDIT_NOTE">Credit Note (Adds to Wallet)</option>
                  <option value="DEBIT_NOTE">Debit Note (Deducts)</option>
                </select>
                <input type="number" className="rk-input w-full" placeholder="Amount (₹)" required value={noteForm.amount} onChange={(e) => setNoteForm({ ...noteForm, amount: e.target.value })} />
                <input type="number" className="rk-input w-full" placeholder="GST Amount (₹)" value={noteForm.gst_amount} onChange={(e) => setNoteForm({ ...noteForm, gst_amount: e.target.value })} />
                <textarea className="rk-input w-full" rows={2} placeholder="Reason" required value={noteForm.reason} onChange={(e) => setNoteForm({ ...noteForm, reason: e.target.value })} />
                <button type="submit" className="w-full py-2 rounded-lg bg-rk-red text-white font-semibold text-sm">Issue Note</button>
              </form>
              <div className="lg:col-span-2 bg-white rounded-xl border border-black/8 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
                    <tr><th className="p-3">Note #</th><th className="p-3">Date</th><th className="p-3">Vendor</th><th className="p-3">Type</th><th className="p-3">Amount</th><th className="p-3">Reason</th></tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {notes.length === 0 ? <tr><td colSpan={6} className="p-6 text-center text-ink-soft">No notes issued.</td></tr> : notes.map((n) => (
                      <tr key={n.id}>
                        <td className="p-3 font-mono text-xs">{n.note_number}</td>
                        <td className="p-3 text-xs text-ink-soft">{new Date(n.createdAt).toLocaleDateString('en-IN')}</td>
                        <td className="p-3 text-xs">{n.vendor?.business_name}</td>
                        <td className="p-3 text-xs font-bold">{n.type}</td>
                        <td className="p-3 font-bold">₹{Number(n.amount) + Number(n.gst_amount)}</td>
                        <td className="p-3 text-xs">{n.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'adjust' && (
            <form onSubmit={async (e) => { e.preventDefault(); await adminVendorApi.adjustWallet(adjForm.vendor_id, adjForm); setAdjForm({ ...adjForm, amount: '', description: '' }); load(); }} className="bg-white rounded-xl border border-black/8 p-6 max-w-md space-y-3">
              <h3 className="font-bold">Refund / Manual Wallet Adjustment</h3>
              <select className="rk-input w-full" value={adjForm.vendor_id} onChange={(e) => setAdjForm({ ...adjForm, vendor_id: e.target.value })}>
                {vendors.map((v) => <option key={v.id} value={v.id}>{v.business_name} (₹{v.wallet_balance})</option>)}
              </select>
              <select className="rk-input w-full" value={adjForm.type} onChange={(e) => setAdjForm({ ...adjForm, type: e.target.value })}>
                <option value="REFUND">Refund to Wallet (+)</option>
                <option value="CREDIT">Credit (+)</option>
                <option value="DEBIT">Debit (-)</option>
              </select>
              <input type="number" className="rk-input w-full" placeholder="Amount (₹)" required value={adjForm.amount} onChange={(e) => setAdjForm({ ...adjForm, amount: e.target.value })} />
              <input className="rk-input w-full" placeholder="Description / Reason" required value={adjForm.description} onChange={(e) => setAdjForm({ ...adjForm, description: e.target.value })} />
              <button type="submit" className="w-full py-2 rounded-lg bg-rk-red text-white font-semibold text-sm">Apply Adjustment</button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
