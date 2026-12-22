import React, { useEffect, useState } from 'react';
import { adminVendorApi } from '@/api/adminVendorApi';
import { Loader2, RefreshCw, ExternalLink, X } from 'lucide-react';

const STAGES = ['PLACED', 'FILE_CHECK', 'DESIGN_APPROVAL', 'PRINTING', 'LAMINATION', 'CUTTING', 'PACKING', 'READY', 'DISPATCHED', 'DELIVERED', 'CANCELLED', 'REPRINT'];

const ALLOWED_TRANSITIONS = {
  PLACED: ['FILE_CHECK', 'CANCELLED'],
  FILE_CHECK: ['DESIGN_APPROVAL', 'CANCELLED'],
  DESIGN_APPROVAL: ['PRINTING', 'CANCELLED'],
  PRINTING: ['LAMINATION', 'CUTTING', 'CANCELLED', 'REPRINT'],
  LAMINATION: ['CUTTING', 'CANCELLED', 'REPRINT'],
  CUTTING: ['PACKING', 'CANCELLED', 'REPRINT'],
  PACKING: ['READY', 'CANCELLED', 'REPRINT'],
  READY: ['DISPATCHED', 'CANCELLED', 'REPRINT'],
  DISPATCHED: ['DELIVERED', 'REPRINT'],
  DELIVERED: ['REPRINT'],
  REPRINT: ['FILE_CHECK', 'CANCELLED'],
  CANCELLED: [],
};

export default function AdminVendorOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stageFilter, setStageFilter] = useState('ALL');
  const [active, setActive] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try { setOrders(await adminVendorApi.listOrders({ stage: stageFilter })); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [stageFilter]);

  const openOrder = (o) => {
    setError('');
    setActive(o);
    setForm({
      stage: o.stage,
      press_branch: o.press_branch || '',
      courier_name: o.courier_name || '',
      tracking_number: o.tracking_number || '',
      tracking_url: o.tracking_url || '',
      timeline_note: '',
      cancel_reason: '',
      refund_to_wallet: false,
    });
  };

  const saveOrder = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await adminVendorApi.updateOrder(active.id, form);
      setActive(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const nextStageOptions = active
    ? [active.stage, ...(ALLOWED_TRANSITIONS[active.stage] || [])]
    : STAGES;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-heading font-extrabold">Vendor Orders & Jobsheets</h1>
          <p className="text-sm text-ink-soft">Stage sequence enforced, press/branch assignment, courier tracking, cancel with reason/refund or reprint.</p>
        </div>
        <select className="rk-input py-2 text-sm" value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
          <option value="ALL">All Stages</option>
          {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-black/8 overflow-x-auto">
        {loading ? <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-rk-red" /></div> : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
              <tr>
                <th className="p-3">Jobsheet</th>
                <th className="p-3">Vendor / Party</th>
                <th className="p-3">Product & Specs</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Stage</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {orders.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-ink-soft">No vendor orders yet.</td></tr>
              ) : orders.map((o) => (
                <tr key={o.id}>
                  <td className="p-3 font-bold">{o.jobsheet_no}{o.is_reprint && <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700">REPRINT</span>}</td>
                  <td className="p-3 text-xs"><p className="font-semibold">{o.vendor?.business_name}</p><p className="text-ink-soft">Party: {o.party_name}</p></td>
                  <td className="p-3 text-xs"><p className="font-semibold">{o.product_name} × {o.quantity}</p><p className="text-ink-soft">{o.paper_gsm} · {o.lamination} · {o.sides}</p></td>
                  <td className="p-3 font-bold">₹{Number(o.total_amount).toLocaleString('en-IN')}</td>
                  <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${o.stage === 'CANCELLED' ? 'bg-red-100 text-red-700' : 'bg-blue-50 text-blue-700'}`}>{o.stage}</span></td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1.5">
                      {o.design_file_url && (
                        <a href={o.design_file_url} target="_blank" rel="noreferrer" className="p-1.5 rounded border hover:bg-muted" title="Design File"><ExternalLink className="w-4 h-4" /></a>
                      )}
                      <button onClick={() => openOrder(o)} className="px-2.5 py-1 rounded bg-ink text-white text-xs font-semibold">Manage</button>
                      <button onClick={async () => { await adminVendorApi.createReprint(o.id); load(); }} className="p-1.5 rounded border hover:bg-muted" title="Create Reprint"><RefreshCw className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {active && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form onSubmit={saveOrder} className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="font-heading font-bold text-lg">Manage {active.jobsheet_no}</h2>
              <button type="button" onClick={() => setActive(null)}><X className="w-5 h-5" /></button>
            </div>

            {error && <div className="p-2.5 rounded-lg bg-red-50 text-red-700 text-xs">{error}</div>}

            <div className="bg-muted/30 rounded-xl p-3 text-xs space-y-1.5">
              <div><strong>{active.product_name}</strong> × {active.quantity} ({active.paper_gsm} · {active.lamination} · {active.sides})</div>
              <div>Delivery: <strong>{active.delivery_address || 'Not provided'}</strong></div>
              <div>Notes: <strong>{active.notes || 'No special notes'}</strong></div>
              <div>GST Breakup: Subtotal ₹{Number(active.subtotal || 0).toLocaleString('en-IN')} + GST ({active.gst_percent}%) ₹{Number(active.gst_amount || 0).toLocaleString('en-IN')} = <strong>₹{Number(active.total_amount || 0).toLocaleString('en-IN')}</strong></div>
              <div className="pt-1 border-t border-black/10">
                <span className="text-ink-soft mr-1">Design File:</span>
                {active.design_file_url ? (
                  <a href={active.design_file_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-rk-red font-semibold hover:underline">
                    <ExternalLink className="w-3.5 h-3.5" /> View / Download ({active.design_file_name || 'artwork'})
                  </a>
                ) : (
                  <span className="text-ink-soft italic">No design file attached</span>
                )}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-ink-soft">Update Stage (valid next stages only)</label>
              <select className="rk-input w-full mt-1" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>
                {nextStageOptions.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <input className="rk-input w-full" placeholder="Press / Branch assignment" value={form.press_branch} onChange={(e) => setForm({ ...form, press_branch: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <input className="rk-input" placeholder="Courier Name" value={form.courier_name} onChange={(e) => setForm({ ...form, courier_name: e.target.value })} />
              <input className="rk-input" placeholder="Tracking Number" value={form.tracking_number} onChange={(e) => setForm({ ...form, tracking_number: e.target.value })} />
            </div>
            <input className="rk-input w-full" placeholder="Tracking URL" value={form.tracking_url} onChange={(e) => setForm({ ...form, tracking_url: e.target.value })} />
            <textarea className="rk-input w-full" rows={2} placeholder="Production timeline note" value={form.timeline_note} onChange={(e) => setForm({ ...form, timeline_note: e.target.value })} />
            {form.stage === 'CANCELLED' && active.stage !== 'CANCELLED' && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 space-y-2">
                <input className="rk-input w-full" required placeholder="Cancel reason (required) *" value={form.cancel_reason} onChange={(e) => setForm({ ...form, cancel_reason: e.target.value })} />
                <label className="flex items-center gap-2 text-xs text-red-700 font-medium">
                  <input type="checkbox" checked={form.refund_to_wallet} onChange={(e) => setForm({ ...form, refund_to_wallet: e.target.checked })} />
                  Refund ₹{active.total_amount} to vendor wallet
                </label>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setActive(null)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-rk-red text-white rounded-lg text-sm font-semibold">Save Update</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
