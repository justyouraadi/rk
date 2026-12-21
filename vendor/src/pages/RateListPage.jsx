import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { vendorApi } from '@/api/vendorApi';
import { Download, Printer, Search, Loader2 } from 'lucide-react';

export default function RateListPage() {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    vendorApi.listRates().then(setRates).finally(() => setLoading(false));
  }, []);

  const filtered = rates.filter((r) =>
    !search ||
    r.product_name.toLowerCase().includes(search.toLowerCase()) ||
    r.category_name.toLowerCase().includes(search.toLowerCase())
  );

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filtered.map((r) => ({
      Category: r.category_name,
      Product: r.product_name,
      Variant: r.variant || '',
      Size: r.size || '',
      GSM: r.gsm || '',
      Lamination: r.lamination || '',
      Sides: r.sides,
      MOQ: r.moq,
      TurnaroundDays: r.turnaround_days,
      BaseRate: r.base_price,
      Tier: r.applied_tier || 'STANDARD',
      TierDiscountPercent: r.tier_discount_percent || 0,
      YourRate: r.effective_price ?? r.base_price,
      GST: r.gst_percent,
      Slabs: Array.isArray(r.quantity_slabs) ? r.quantity_slabs.map((s) => `${s.minQty}-${s.maxQty}: ₹${s.rate}`).join(' | ') : '',
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Vendor Rate List');
    XLSX.writeFile(wb, 'rk-vendor-rate-list.xlsx');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Vendor Rate List</h1>
          <p className="text-sm ax-muted">Exclusive trade rates with quantity-wise slabs.</p>
        </div>
        <div className="flex flex-wrap gap-2 no-print w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none min-w-[160px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ax-muted" />
            <input className="ax-input pl-9 w-full sm:w-52" placeholder="Search product..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button onClick={() => window.print()} className="ax-btn ax-btn-secondary"><Printer className="w-4 h-4" /> Print</button>
          <button onClick={exportExcel} className="ax-btn ax-btn-primary"><Download className="w-4 h-4" /> Export Excel</button>
        </div>
      </div>

      <div className="ax-surface overflow-x-auto">
        {loading ? <div className="p-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin ax-muted" /></div> : (
          <table className="ax-table">
            <thead>
              <tr><th>Product</th><th>Specifications</th><th>MOQ / Time</th><th>Base Rate</th><th>Quantity Slabs</th></tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td><div className="font-bold text-xs">{r.product_name}</div><div className="text-[11px] ax-muted">{r.category_name}</div></td>
                  <td className="text-xs ax-muted">{r.size} · {r.gsm} · {r.lamination} · {r.sides}</td>
                  <td className="text-xs">{r.moq} pcs · {r.turnaround_days}d</td>
                  <td className="font-bold">
                    {r.tier_discount_percent > 0 ? (
                      <div>
                        <span>₹{r.effective_price}</span>
                        <span className="ml-1.5 text-[11px] font-normal line-through ax-muted">₹{r.base_price}</span>
                        <span className="ml-1.5 ax-badge ax-badge-green text-[10px]">-{r.tier_discount_percent}% {r.applied_tier}</span>
                      </div>
                    ) : (
                      <span>₹{r.base_price}</span>
                    )}
                    <div className="text-[10px] font-normal ax-muted">+{r.gst_percent}% GST</div>
                  </td>
                  <td className="text-[11px] space-x-1.5">
                    {Array.isArray(r.quantity_slabs) && r.quantity_slabs.map((s, i) => (
                      <span key={i} className="ax-badge">{s.minQty}+: ₹{s.rate}</span>
                    ))}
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
