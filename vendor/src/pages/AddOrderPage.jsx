import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { vendorApi, uploadFile } from '@/api/vendorApi';
import { useVendorAuth } from '@/context/VendorAuthContext';
import { UploadCloud, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';

export default function AddOrderPage() {
  const { refreshProfile, vendor } = useVendorAuth();
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pricing, setPricing] = useState(null);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);

  const [form, setForm] = useState({
    category_name: '',
    sub_category_name: '',
    rate_id: '',
    product_name: '',
    variant: '',
    size: '',
    paper_gsm: '300 GSM Art Card',
    lamination: 'Matte',
    sides: 'SINGLE',
    quantity: 500,
    party_name: '',
    privacy_packing: false,
    design_file_url: '',
    design_file_name: '',
    notes: '',
  });

  useEffect(() => {
    vendorApi.listRates()
      .then((list) => {
        setRates(list || []);
        if (list?.[0]) {
          const r = list[0];
          setForm((f) => ({
            ...f,
            category_name: r.category_name,
            sub_category_name: r.sub_category_name || '',
            rate_id: r.id,
            product_name: r.product_name,
            variant: r.variant || '',
            size: r.size || '',
            paper_gsm: r.gsm || '300 GSM Art Card',
            lamination: r.lamination || 'None',
            sides: r.sides || 'SINGLE',
            quantity: r.moq || 500,
          }));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => [...new Set(rates.map((r) => r.category_name))], [rates]);
  const filteredRates = useMemo(
    () => rates.filter((r) => !form.category_name || r.category_name === form.category_name),
    [rates, form.category_name]
  );

  useEffect(() => {
    if (!form.product_name || !form.quantity) return;
    const t = setTimeout(() => {
      vendorApi.calculatePrice({
        rate_id: form.rate_id,
        product_name: form.product_name,
        quantity: Number(form.quantity),
        sides: form.sides,
        lamination: form.lamination,
        paper_gsm: form.paper_gsm,
      }).then(setPricing).catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [form.rate_id, form.product_name, form.quantity, form.sides, form.lamination, form.paper_gsm]);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true); setError('');
    try {
      const url = await uploadFile(file);
      setForm((f) => ({ ...f, design_file_url: url, design_file_name: file.name }));
    } catch (err) {
      setError(err.message);
    } finally { setUploading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSubmitting(true);
    try {
      const res = await vendorApi.createOrder(form);
      setCreatedOrder(res.order);
      await refreshProfile();
    } catch (err) {
      setError(err.message);
    } finally { setSubmitting(false); }
  };

  if (loading) return <div className="py-20 flex justify-center"><Loader2 className="w-7 h-7 animate-spin ax-muted" /></div>;

  if (createdOrder) {
    return (
      <div className="ax-card max-w-xl mx-auto text-center space-y-4 py-10">
        <CheckCircle2 className="w-12 h-12 mx-auto" style={{ color: 'var(--color-text-success)' }} />
        <h2 className="text-xl font-bold">Order Placed & Jobsheet Generated!</h2>
        <div className="p-4 rounded-xl text-sm space-y-1" style={{ background: 'var(--color-background-muted)' }}>
          <div>Jobsheet No: <strong className="font-mono">{createdOrder.jobsheet_no}</strong></div>
          <div>Invoice No: <strong className="font-mono">{createdOrder.invoice_number}</strong></div>
          <div>Total Debited: <strong>₹{Number(createdOrder.total_amount).toLocaleString('en-IN')}</strong></div>
        </div>
        <div className="flex justify-center gap-3 pt-2">
          <Link to="/orders" className="ax-btn ax-btn-primary">Track Order Status</Link>
          <button onClick={() => setCreatedOrder(null)} className="ax-btn ax-btn-secondary">Place Another Order</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Add Trade Order</h1>
        <p className="text-sm ax-muted">Configure specifications, upload design file, and generate instant jobsheet.</p>
      </div>

      {error && <div className="p-3 rounded-xl text-xs font-medium ax-badge-red">{error}</div>}

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 ax-card space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="ax-label">Product Category</label>
              <select
                className="ax-select"
                value={form.category_name}
                onChange={(e) => {
                  const cat = e.target.value;
                  const first = rates.find((r) => r.category_name === cat);
                  setForm((f) => ({
                    ...f,
                    category_name: cat,
                    sub_category_name: first?.sub_category_name || '',
                    rate_id: first?.id || '',
                    product_name: first?.product_name || '',
                    variant: first?.variant || '',
                    size: first?.size || '',
                    paper_gsm: first?.gsm || f.paper_gsm,
                    lamination: first?.lamination || f.lamination,
                    sides: first?.sides || 'SINGLE',
                    quantity: first?.moq || 500,
                  }));
                }}
              >
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="ax-label">Product & Variant</label>
              <select
                className="ax-select"
                value={form.rate_id}
                onChange={(e) => {
                  const r = rates.find((x) => x.id === e.target.value);
                  if (!r) return;
                  setForm((f) => ({
                    ...f,
                    rate_id: r.id,
                    sub_category_name: r.sub_category_name || '',
                    product_name: r.product_name,
                    variant: r.variant || '',
                    size: r.size || '',
                    paper_gsm: r.gsm || f.paper_gsm,
                    lamination: r.lamination || f.lamination,
                    sides: r.sides || 'SINGLE',
                    quantity: r.moq || f.quantity,
                  }));
                }}
              >
                {filteredRates.map((r) => <option key={r.id} value={r.id}>{r.product_name} {r.variant ? `— ${r.variant}` : ''}</option>)}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="ax-label">Quantity</label>
              <input className="ax-input" type="number" min="1" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </div>
            <div>
              <label className="ax-label">Printing Sides</label>
              <select className="ax-select" value={form.sides} onChange={(e) => setForm({ ...form, sides: e.target.value })}>
                <option value="SINGLE">Single Side</option>
                <option value="DOUBLE">Double Side</option>
              </select>
            </div>
            <div>
              <label className="ax-label">Paper / GSM</label>
              <select className="ax-select" value={form.paper_gsm} onChange={(e) => setForm({ ...form, paper_gsm: e.target.value })}>
                {['100 GSM Bond', '130 GSM Art Paper', '170 GSM Art Paper', '300 GSM Art Card', '350 GSM Art Card', '400 GSM Art Card', 'PVC 800 Micron', 'Vinyl Gloss'].map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="ax-label">Lamination / Finishing</label>
              <select className="ax-select" value={form.lamination} onChange={(e) => setForm({ ...form, lamination: e.target.value })}>
                {['None', 'Matte', 'Gloss', 'Velvet / Soft Touch', 'Spot UV', 'Gold Foil'].map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="ax-label">Order / Party Name *</label>
              <input className="ax-input" required placeholder="Customer / job reference name" value={form.party_name} onChange={(e) => setForm({ ...form, party_name: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="ax-label">Design File Upload (PDF / CDR / AI / PNG / JPG)</label>
            <label className="flex items-center justify-center gap-2 p-4 rounded-xl cursor-pointer border-dashed border-2 text-xs font-medium" style={{ borderColor: 'var(--color-border-control)', background: 'var(--color-background-muted)' }}>
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
              {form.design_file_name ? `Uploaded: ${form.design_file_name}` : 'Click to upload print-ready artwork'}
              <input type="file" className="hidden" onChange={handleFile} />
            </label>
          </div>

          <div className="flex items-center gap-2.5 p-3 rounded-xl" style={{ background: 'var(--color-background-muted)' }}>
            <input id="privacy" type="checkbox" checked={form.privacy_packing} onChange={(e) => setForm({ ...form, privacy_packing: e.target.checked })} />
            <label htmlFor="privacy" className="text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
              <ShieldCheck className="w-4 h-4" /> Enable Privacy Packing (Unbranded white-label dispatch)
            </label>
          </div>

          <div>
            <label className="ax-label">Special Notes</label>
            <textarea className="ax-textarea" rows={2} placeholder="Cutting, creasing, color instructions..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
        </div>

        {/* Live Price & GST Breakup Card */}
        <div className="ax-card space-y-4 lg:sticky lg:top-20">
          <h2 className="font-bold text-sm">Live Price Summary</h2>
          <div className="space-y-2 text-xs">
            {pricing?.tier_discount_percent > 0 && (
              <div className="flex justify-between items-center p-2 rounded-lg ax-badge-green font-semibold">
                <span>{pricing.vendor_tier} Tier Discount</span>
                <span>-{pricing.tier_discount_percent}% Applied</span>
              </div>
            )}
            <div className="flex justify-between"><span className="ax-muted">Unit Rate</span><strong>₹{pricing?.unit_rate ?? '—'}</strong></div>
            <div className="flex justify-between"><span className="ax-muted">Quantity</span><strong>{pricing?.quantity ?? form.quantity} pcs</strong></div>
            <div className="flex justify-between"><span className="ax-muted">Subtotal</span><strong>₹{pricing?.subtotal?.toLocaleString('en-IN') ?? '—'}</strong></div>
            <div className="flex justify-between"><span className="ax-muted">CGST ({(pricing?.gst_percent ?? 18) / 2}%)</span><span>₹{pricing?.cgst_amount?.toLocaleString('en-IN') ?? '—'}</span></div>
            <div className="flex justify-between"><span className="ax-muted">SGST ({(pricing?.gst_percent ?? 18) / 2}%)</span><span>₹{pricing?.sgst_amount?.toLocaleString('en-IN') ?? '—'}</span></div>
            <hr style={{ borderColor: 'var(--color-border)' }} />
            <div className="flex justify-between text-base font-bold">
              <span>Total Payable</span>
              <span>₹{pricing?.total_amount?.toLocaleString('en-IN') ?? '—'}</span>
            </div>
          </div>

          <div className="text-[11px] ax-muted p-2.5 rounded-lg" style={{ background: 'var(--color-background-muted)' }}>
            Wallet Balance: <strong>₹{Number(vendor?.wallet_balance || 0).toLocaleString('en-IN')}</strong>
          </div>

          <button type="submit" disabled={submitting} className="ax-btn ax-btn-primary w-full py-2.5">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Place Order & Generate Jobsheet'}
          </button>
        </div>
      </form>
    </div>
  );
}
