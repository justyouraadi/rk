import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { adminVendorApi } from '@/api/adminVendorApi';
import { Plus, Trash2, Download, Loader2 } from 'lucide-react';

export default function AdminVendorRates() {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    category_name: 'Business Stationery',
    sub_category_name: '',
    product_name: '',
    variant: '',
    size: '',
    gsm: '',
    lamination: 'Matte',
    sides: 'SINGLE',
    moq: 100,
    turnaround_days: 2,
    tier: '',
    base_price: '',
    gst_percent: 18,
  });

  const load = async () => {
    setLoading(true);
    try { setRates(await adminVendorApi.listRates()); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    await adminVendorApi.createRate({ ...form, tier: form.tier || null });
    setShowForm(false);
    setForm({ ...form, product_name: '', base_price: '' });
    load();
  };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(rates.map((r) => ({
      Category: r.category_name,
      SubCategory: r.sub_category_name || '',
      Product: r.product_name,
      Variant: r.variant || '',
      Size: r.size || '',
      GSM: r.gsm || '',
      Lamination: r.lamination || '',
      Sides: r.sides,
      MOQ: r.moq,
      TurnaroundDays: r.turnaround_days,
      Tier: r.tier || 'ALL',
      BasePrice: r.base_price,
      GST: r.gst_percent,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Vendor Rates');
    XLSX.writeFile(wb, 'rk-vendor-rate-list.xlsx');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-heading font-extrabold">Vendor Catalogue & Rates</h1>
          <p className="text-sm text-ink-soft">Tier-wise rates, quantity slabs, GSM, lamination, MOQ & turnaround.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportExcel} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-semibold hover:bg-muted">
            <Download className="w-4 h-4" /> Export Excel
          </button>
          <button onClick={() => setShowForm(!showForm)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rk-red text-white text-sm font-semibold">
            <Plus className="w-4 h-4" /> Add Rate
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={submit} className="bg-white rounded-xl border border-black/8 p-5 grid sm:grid-cols-3 gap-3">
          <input className="rk-input" placeholder="Category *" required value={form.category_name} onChange={(e) => setForm({ ...form, category_name: e.target.value })} />
          <input className="rk-input" placeholder="Sub-category" value={form.sub_category_name} onChange={(e) => setForm({ ...form, sub_category_name: e.target.value })} />
          <input className="rk-input" placeholder="Product Name *" required value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} />
          <input className="rk-input" placeholder="Variant" value={form.variant} onChange={(e) => setForm({ ...form, variant: e.target.value })} />
          <input className="rk-input" placeholder="Size" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} />
          <input className="rk-input" placeholder="GSM" value={form.gsm} onChange={(e) => setForm({ ...form, gsm: e.target.value })} />
          <input className="rk-input" placeholder="Lamination" value={form.lamination} onChange={(e) => setForm({ ...form, lamination: e.target.value })} />
          <select className="rk-input" value={form.sides} onChange={(e) => setForm({ ...form, sides: e.target.value })}>
            <option value="SINGLE">Single Side</option>
            <option value="DOUBLE">Double Side</option>
          </select>
          <select className="rk-input" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
            <option value="">All Tiers</option>
            <option value="SILVER">SILVER</option>
            <option value="GOLD">GOLD</option>
            <option value="PLATINUM">PLATINUM</option>
          </select>
          <input type="number" step="0.01" className="rk-input" placeholder="Base Price (₹) *" required value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} />
          <input type="number" className="rk-input" placeholder="MOQ" value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} />
          <input type="number" className="rk-input" placeholder="Turnaround (days)" value={form.turnaround_days} onChange={(e) => setForm({ ...form, turnaround_days: e.target.value })} />
          <div className="sm:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-rk-red text-white rounded-lg text-sm font-semibold">Save Rate</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-black/8 overflow-x-auto">
        {loading ? <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-rk-red" /></div> : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Specs</th>
                <th className="p-3">Tier</th>
                <th className="p-3">MOQ / Days</th>
                <th className="p-3">Base Price</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {rates.map((r) => (
                <tr key={r.id}>
                  <td className="p-3"><p className="font-bold">{r.product_name}</p><p className="text-xs text-ink-soft">{r.category_name}</p></td>
                  <td className="p-3 text-xs">{r.size} · {r.gsm} · {r.lamination} · {r.sides}</td>
                  <td className="p-3 text-xs font-semibold">{r.tier || 'ALL'}</td>
                  <td className="p-3 text-xs">{r.moq} pcs · {r.turnaround_days}d</td>
                  <td className="p-3 font-bold">₹{r.base_price} (+{r.gst_percent}% GST)</td>
                  <td className="p-3 text-right">
                    <button onClick={async () => { await adminVendorApi.deleteRate(r.id); load(); }} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
