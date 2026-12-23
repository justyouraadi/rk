import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { adminVendorApi } from '@/api/adminVendorApi';
import { api } from '@/api/apiClient';
import { Plus, Trash2, Download, Loader2, Pencil, X } from 'lucide-react';

const EMPTY_FORM = {
  product_id: '',
  category_name: 'Business Stationery',
  sub_category_name: '',
  product_name: '',
  variant: '',
  size: '',
  gsm: '300 GSM Art Card',
  lamination: 'Matte',
  sides: 'SINGLE',
  moq: 100,
  turnaround_days: 2,
  tier: '',
  base_price: '',
  gst_percent: 18,
  quantity_slabs: [{ minQty: 100, maxQty: 499, rate: '' }],
};

export default function AdminVendorRates() {
  const [rates, setRates] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [rateList, prods] = await Promise.all([
        adminVendorApi.listRates(),
        api.entities.Product.list('-updated_date', 2000).catch(() => []),
      ]);
      setRates(rateList || []);
      setCatalogProducts(Array.isArray(prods) ? prods : []);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (r) => {
    setEditingId(r.id);
    setForm({
      product_id: r.product_id || '',
      category_name: r.category_name || '',
      sub_category_name: r.sub_category_name || '',
      product_name: r.product_name || '',
      variant: r.variant || '',
      size: r.size || '',
      gsm: r.gsm || '',
      lamination: r.lamination || 'None',
      sides: r.sides || 'SINGLE',
      moq: r.moq ?? 100,
      turnaround_days: r.turnaround_days ?? 2,
      tier: r.tier || '',
      base_price: r.base_price ?? '',
      gst_percent: r.gst_percent ?? 18,
      quantity_slabs: Array.isArray(r.quantity_slabs) && r.quantity_slabs.length > 0
        ? r.quantity_slabs.map((s) => ({ minQty: s.minQty ?? '', maxQty: s.maxQty ?? '', rate: s.rate ?? '' }))
        : [{ minQty: r.moq || 100, maxQty: 999, rate: r.base_price || '' }],
    });
    setShowForm(true);
  };

  const updateSlab = (idx, field, value) => {
    setForm((f) => {
      const next = [...f.quantity_slabs];
      next[idx] = { ...next[idx], [field]: value };
      return { ...f, quantity_slabs: next };
    });
  };

  const addSlab = () => {
    setForm((f) => ({
      ...f,
      quantity_slabs: [...f.quantity_slabs, { minQty: '', maxQty: '', rate: '' }],
    }));
  };

  const removeSlab = (idx) => {
    setForm((f) => ({
      ...f,
      quantity_slabs: f.quantity_slabs.filter((_, i) => i !== idx),
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanSlabs = form.quantity_slabs
        .filter((s) => s.minQty !== '' && s.rate !== '')
        .map((s) => ({
          minQty: Number(s.minQty),
          maxQty: s.maxQty === '' ? null : Number(s.maxQty),
          rate: Number(s.rate),
        }));

      const payload = {
        ...form,
        tier: form.tier || null,
        moq: Number(form.moq || 100),
        turnaround_days: Number(form.turnaround_days || 2),
        base_price: Number(form.base_price || 0),
        gst_percent: Number(form.gst_percent ?? 18),
        quantity_slabs: cleanSlabs.length > 0 ? cleanSlabs : null,
      };

      if (editingId) {
        await adminVendorApi.updateRate(editingId, payload);
      } else {
        await adminVendorApi.createRate(payload);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf);
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws).map((r) => ({
      category_name: r.Category || r.category_name || 'Printing',
      sub_category_name: r.SubCategory || r.sub_category_name || null,
      product_name: r.Product || r.product_name,
      variant: r.Variant || r.variant || null,
      size: r.Size || r.size || null,
      gsm: r.GSM || r.gsm || null,
      lamination: r.Lamination || r.lamination || 'None',
      sides: r.Sides || r.sides || 'SINGLE',
      moq: Number(r.MOQ || r.moq || 100),
      turnaround_days: Number(r.TurnaroundDays || r.turnaround_days || 2),
      tier: r.Tier && !String(r.Tier).startsWith('ALL') ? r.Tier : null,
      base_price: Number(r.BasePrice || r.base_price || 0),
      gst_percent: Number(r.GST || r.gst_percent || 18),
    })).filter((r) => r.product_name);
    if (rows.length > 0) {
      await adminVendorApi.bulkImportRates(rows);
      load();
    }
    e.target.value = '';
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
      Tier: r.tier || 'ALL (Auto tier discount)',
      BasePrice: r.base_price,
      GST: r.gst_percent,
      Slabs: Array.isArray(r.quantity_slabs)
        ? r.quantity_slabs.map((s) => `${s.minQty}-${s.maxQty ?? '∞'}: ₹${s.rate}`).join(' | ')
        : '',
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
          <p className="text-sm text-ink-soft">
            Shared base rates automatically apply tier discounts (SILVER -5%, GOLD -12%, PLATINUM -18%). Edit anytime with GST & quantity slabs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-semibold hover:bg-muted cursor-pointer">
            Import Excel/CSV
            <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleImport} />
          </label>
          <button onClick={exportExcel} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-semibold hover:bg-muted">
            <Download className="w-4 h-4" /> Export Excel
          </button>
          <button onClick={openAdd} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rk-red text-white text-sm font-semibold">
            <Plus className="w-4 h-4" /> Add Rate
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={submit} className="bg-white rounded-xl border border-black/8 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm">{editingId ? 'Edit Vendor Rate' : 'Add New Vendor Rate'}</h2>
            <button type="button" onClick={() => setShowForm(false)} className="p-1 rounded hover:bg-muted"><X className="w-4 h-4" /></button>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div><label className="text-xs font-semibold text-ink-soft">Category *</label><input className="rk-input mt-1" required value={form.category_name} onChange={(e) => setForm({ ...form, category_name: e.target.value })} /></div>
            <div><label className="text-xs font-semibold text-ink-soft">Sub-category</label><input className="rk-input mt-1" value={form.sub_category_name} onChange={(e) => setForm({ ...form, sub_category_name: e.target.value })} /></div>
            <div>
              <label className="text-xs font-semibold text-ink-soft">Select Product from Catalogue *</label>
              <select
                className="rk-input mt-1"
                value={form.product_id || ''}
                onChange={(e) => {
                  const pid = e.target.value;
                  const match = catalogProducts.find((p) => p.id === pid);
                  if (match) {
                    setForm((f) => ({
                      ...f,
                      product_id: match.id,
                      product_name: match.name,
                      category_name: match.category ? match.category.replace(/_/g, ' ') : f.category_name,
                      moq: match.moq || f.moq,
                    }));
                  } else {
                    setForm((f) => ({ ...f, product_id: '', product_name: '' }));
                  }
                }}
              >
                <option value="">-- Choose an existing product ({catalogProducts.length}) --</option>
                {catalogProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}{p.sku ? ` (${p.sku})` : ''} — {(p.category || '').replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
              <input
                className="rk-input mt-1.5 text-xs"
                required
                placeholder="Or type custom product name"
                value={form.product_name}
                onChange={(e) => setForm({ ...form, product_name: e.target.value })}
              />
            </div>
            <div><label className="text-xs font-semibold text-ink-soft">Variant</label><input className="rk-input mt-1" value={form.variant} onChange={(e) => setForm({ ...form, variant: e.target.value })} /></div>
            <div><label className="text-xs font-semibold text-ink-soft">Size</label><input className="rk-input mt-1" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} /></div>
            <div><label className="text-xs font-semibold text-ink-soft">Paper / GSM</label><input className="rk-input mt-1" placeholder="e.g. 300 GSM Art Card" value={form.gsm} onChange={(e) => setForm({ ...form, gsm: e.target.value })} /></div>
            <div><label className="text-xs font-semibold text-ink-soft">Lamination / Finishing</label><input className="rk-input mt-1" value={form.lamination} onChange={(e) => setForm({ ...form, lamination: e.target.value })} /></div>
            <div>
              <label className="text-xs font-semibold text-ink-soft">Printing Sides</label>
              <select className="rk-input mt-1" value={form.sides} onChange={(e) => setForm({ ...form, sides: e.target.value })}>
                <option value="SINGLE">Single Side</option>
                <option value="DOUBLE">Double Side</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-soft">Tier</label>
              <select className="rk-input mt-1" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
                <option value="">ALL (Auto Tier Discount)</option>
                <option value="STANDARD">STANDARD only</option>
                <option value="SILVER">SILVER only</option>
                <option value="GOLD">GOLD only</option>
                <option value="PLATINUM">PLATINUM only</option>
              </select>
            </div>
            <div><label className="text-xs font-semibold text-ink-soft">Base Price (₹) *</label><input type="number" step="0.01" className="rk-input mt-1" required value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} /></div>
            <div>
              <label className="text-xs font-semibold text-ink-soft">GST % *</label>
              <select className="rk-input mt-1" value={form.gst_percent} onChange={(e) => setForm({ ...form, gst_percent: Number(e.target.value) })}>
                {[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}% GST</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-xs font-semibold text-ink-soft">MOQ</label><input type="number" className="rk-input mt-1" value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} /></div>
              <div><label className="text-xs font-semibold text-ink-soft">Days</label><input type="number" className="rk-input mt-1" value={form.turnaround_days} onChange={(e) => setForm({ ...form, turnaround_days: e.target.value })} /></div>
            </div>
          </div>

          <div className="border-t pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold">Quantity Slabs (Optional tiered pricing by qty)</label>
              <button type="button" onClick={addSlab} className="text-xs font-semibold text-rk-red hover:underline">+ Add Slab</button>
            </div>
            {form.quantity_slabs.map((slab, idx) => (
              <div key={idx} className="grid grid-cols-4 gap-2 items-center">
                <input type="number" className="rk-input text-xs" placeholder="Min Qty" value={slab.minQty} onChange={(e) => updateSlab(idx, 'minQty', e.target.value)} />
                <input type="number" className="rk-input text-xs" placeholder="Max Qty (blank=∞)" value={slab.maxQty} onChange={(e) => updateSlab(idx, 'maxQty', e.target.value)} />
                <input type="number" step="0.01" className="rk-input text-xs" placeholder="Rate (₹/pc)" value={slab.rate} onChange={(e) => updateSlab(idx, 'rate', e.target.value)} />
                <button type="button" onClick={() => removeSlab(idx)} className="text-red-600 text-xs px-2 py-1 rounded hover:bg-red-50 w-fit">Remove</button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-rk-red text-white rounded-lg text-sm font-semibold">
              {saving ? 'Saving...' : (editingId ? 'Update Rate' : 'Save Rate')}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-black/8 overflow-x-auto">
        {loading ? <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-rk-red" /></div> : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Specs (Size / GSM / Lam / Side)</th>
                <th className="p-3">Tier</th>
                <th className="p-3">MOQ / Days</th>
                <th className="p-3">Base Price & Slabs</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {rates.map((r) => (
                <tr key={r.id}>
                  <td className="p-3"><p className="font-bold">{r.product_name}</p><p className="text-xs text-ink-soft">{r.category_name}{r.sub_category_name ? ` / ${r.sub_category_name}` : ''}</p></td>
                  <td className="p-3 text-xs">{r.size} · {r.gsm} · {r.lamination} · {r.sides}</td>
                  <td className="p-3 text-xs">
                    <span className="px-2 py-0.5 rounded-full font-semibold bg-blue-50 text-blue-700">
                      {r.tier || 'ALL (Auto %)'}
                    </span>
                  </td>
                  <td className="p-3 text-xs">{r.moq} pcs · {r.turnaround_days}d</td>
                  <td className="p-3">
                    <div className="font-bold">₹{r.base_price} <span className="text-[11px] font-normal text-ink-soft">(+{r.gst_percent}% GST)</span></div>
                    {Array.isArray(r.quantity_slabs) && r.quantity_slabs.length > 0 && (
                      <div className="text-[10px] text-ink-soft mt-0.5">
                        {r.quantity_slabs.map((s, i) => `${s.minQty}+: ₹${s.rate}`).join(' · ')}
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openEdit(r)} className="p-1.5 text-ink hover:bg-muted rounded" title="Edit Rate">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={async () => { await adminVendorApi.deleteRate(r.id); load(); }} className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Delete Rate">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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
