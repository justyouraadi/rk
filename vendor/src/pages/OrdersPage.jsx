import React, { useEffect, useState } from 'react';
import { vendorApi } from '@/api/vendorApi';
import { Search, Eye, Truck, Printer, X, Loader2 } from 'lucide-react';

const STAGES = ['ALL', 'PLACED', 'FILE_CHECK', 'DESIGN_APPROVAL', 'PRINTING', 'LAMINATION', 'CUTTING', 'PACKING', 'READY', 'DISPATCHED', 'DELIVERED', 'CANCELLED', 'REPRINT'];

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      setOrders(await vendorApi.listOrders({ search, stage, from, to }));
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [stage]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Order Status & History</h1>
        <p className="text-sm ax-muted">Search by order number, stage, or date. Track production timeline & courier delivery.</p>
      </div>

      <div className="ax-card flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="ax-label">Search Order / Party</label>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ax-muted" />
            <input className="ax-input pl-9" placeholder="JS-..., party name, product" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} />
          </div>
        </div>
        <div>
          <label className="ax-label">Stage</label>
          <select className="ax-select" value={stage} onChange={(e) => setStage(e.target.value)}>
            {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div><label className="ax-label">From</label><input className="ax-input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="ax-label">To</label><input className="ax-input" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <button onClick={load} className="ax-btn ax-btn-primary">Filter</button>
      </div>

      <div className="ax-surface overflow-x-auto">
        {loading ? <div className="p-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin ax-muted" /></div> : (
          <table className="ax-table">
            <thead>
              <tr>
                <th>Jobsheet</th>
                <th>Product & Party</th>
                <th>Specs</th>
                <th>Amount</th>
                <th>Stage / Dispatch</th>
                <th className="text-right">Details</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-10 ax-muted">No matching orders found.</td></tr>
              ) : orders.map((o) => (
                <tr key={o.id}>
                  <td className="font-mono font-semibold text-xs">{o.jobsheet_no}<div className="text-[10px] ax-muted">{new Date(o.createdAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</div></td>
                  <td><div className="font-semibold text-xs">{o.product_name} × {o.quantity}</div><div className="text-[11px] ax-muted">{o.party_name}</div></td>
                  <td className="text-xs ax-muted">{o.paper_gsm} · {o.lamination} · {o.sides}</td>
                  <td className="font-semibold">₹{Number(o.total_amount).toLocaleString('en-IN')}</td>
                  <td>
                    <span className={`ax-badge ${o.stage === 'DELIVERED' ? 'ax-badge-green' : o.stage === 'CANCELLED' ? 'ax-badge-red' : 'ax-badge-blue'}`}>{o.stage}</span>
                    {o.tracking_number && <div className="text-[11px] ax-muted mt-1 flex items-center gap-1"><Truck className="w-3 h-3" /> {o.courier_name}: {o.tracking_number}</div>}
                  </td>
                  <td className="text-right">
                    <button onClick={() => setSelected(o)} className="ax-btn ax-btn-secondary py-1.5 px-3 text-xs"><Eye className="w-3.5 h-3.5" /> View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <div className="ax-surface max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold">Jobsheet {selected.jobsheet_no}</h2>
                <p className="text-xs ax-muted">Invoice: {selected.invoice_number} · Party: {selected.party_name}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => window.print()} className="ax-btn ax-btn-secondary py-1.5 text-xs no-print"><Printer className="w-3.5 h-3.5" /> Print</button>
                <button onClick={() => setSelected(null)} className="ax-btn ax-btn-ghost p-1.5 no-print"><X className="w-5 h-5" /></button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs p-4 rounded-xl" style={{ background: 'var(--color-background-muted)' }}>
              <div>Product: <strong>{selected.product_name}</strong></div>
              <div>Quantity: <strong>{selected.quantity} pcs</strong></div>
              <div>Paper/GSM: <strong>{selected.paper_gsm || '—'}</strong></div>
              <div>Lamination: <strong>{selected.lamination || 'None'}</strong></div>
              <div>Sides: <strong>{selected.sides}</strong></div>
              <div>Privacy Packing: <strong>{selected.privacy_packing ? 'Yes' : 'No'}</strong></div>
              <div>Courier: <strong>{selected.courier_name || 'Pending'}</strong></div>
              <div>Tracking: <strong>{selected.tracking_url ? <a href={selected.tracking_url} target="_blank" rel="noreferrer" className="underline">{selected.tracking_number}</a> : (selected.tracking_number || 'Pending')}</strong></div>
              <div className="sm:col-span-2">Delivery Address: <strong>{selected.delivery_address || 'Not provided'}</strong></div>
              <div className="sm:col-span-2">Notes: <strong>{selected.notes || 'No special notes'}</strong></div>
              {selected.cancel_reason && <div className="sm:col-span-2" style={{ color: 'var(--color-text-error)' }}>Cancel Reason: <strong>{selected.cancel_reason}</strong></div>}
              <div className="sm:col-span-2 pt-1">
                <div className="mb-1 text-[11px] ax-muted">Design File / Artwork</div>
                {selected.design_file_url ? (
                  <div className="flex flex-wrap gap-2">
                    <a href={selected.design_file_url} target="_blank" rel="noreferrer" className="ax-btn ax-btn-secondary py-1.5 text-xs">
                      View / Download Design File ({selected.design_file_name || 'artwork'})
                    </a>
                  </div>
                ) : (
                  <span className="text-xs ax-muted italic">No design file attached to this order.</span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl text-xs space-y-1.5" style={{ background: 'var(--color-background-muted)' }}>
              <div className="font-bold text-sm mb-1">GST Price Breakup</div>
              <div className="flex justify-between"><span>Unit Rate</span><strong>₹{selected.unit_rate}</strong></div>
              <div className="flex justify-between"><span>Subtotal</span><strong>₹{Number(selected.subtotal || 0).toLocaleString('en-IN')}</strong></div>
              <div className="flex justify-between"><span>CGST ({(selected.gst_percent || 18) / 2}%)</span><span>₹{(Number(selected.gst_amount || 0) / 2).toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span>SGST ({(selected.gst_percent || 18) / 2}%)</span><span>₹{(Number(selected.gst_amount || 0) / 2).toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between text-sm font-bold pt-1 border-t" style={{ borderColor: 'var(--color-border)' }}><span>Total</span><span>₹{Number(selected.total_amount || 0).toLocaleString('en-IN')}</span></div>
            </div>

            <div>
              <h3 className="text-sm font-bold mb-3">Production Timeline</h3>
              <div className="space-y-3 border-l-2 pl-4 ml-1" style={{ borderColor: 'var(--color-border-emphasized)' }}>
                {(Array.isArray(selected.timeline) ? selected.timeline : []).map((t, i) => (
                  <div key={i} className="text-xs">
                    <div className="font-bold">{t.stage} <span className="font-normal ax-muted">· {new Date(t.timestamp).toLocaleString()}</span></div>
                    <div className="ax-muted">{t.note}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
