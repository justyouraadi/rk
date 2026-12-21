import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { adminVendorApi } from '@/api/adminVendorApi';
import { Download, Loader2 } from 'lucide-react';

export default function AdminVendorReports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminVendorApi.getReports().then(setData).finally(() => setLoading(false));
  }, []);

  const exportAll = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.vendor_sales || []), 'Vendor Sales');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.monthly_performance || []), 'Monthly');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.city_ranking || []), 'City Ranking');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.state_ranking || []), 'State Ranking');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.invoices || []), 'Invoices');
    XLSX.writeFile(wb, 'rk-vendor-reports.xlsx');
  };

  if (loading) return <div className="p-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-rk-red" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-heading font-extrabold">Vendor Reports & Rankings</h1>
          <p className="text-sm text-ink-soft">Vendor sales, monthly performance, city/state rankings, ledger & invoices.</p>
        </div>
        <button onClick={exportAll} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rk-red text-white text-sm font-semibold">
          <Download className="w-4 h-4" /> Export Excel
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border p-5">
          <h3 className="font-bold mb-3">City-wise Ranking</h3>
          {(data?.city_ranking || []).map((c, i) => (
            <div key={c.city} className="flex justify-between py-2 border-b text-sm"><span>#{i + 1} {c.city}</span><strong>₹{c.total.toLocaleString('en-IN')}</strong></div>
          ))}
        </div>
        <div className="bg-white rounded-xl border p-5">
          <h3 className="font-bold mb-3">State-wise Ranking</h3>
          {(data?.state_ranking || []).map((s, i) => (
            <div key={s.state} className="flex justify-between py-2 border-b text-sm"><span>#{i + 1} {s.state}</span><strong>₹{s.total.toLocaleString('en-IN')}</strong></div>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
            <tr><th className="p-3">Vendor</th><th className="p-3">Tier</th><th className="p-3">Orders</th><th className="p-3">Total Sales</th><th className="p-3">Wallet</th></tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {(data?.vendor_sales || []).map((v) => (
              <tr key={v.id}><td className="p-3 font-semibold">{v.business_name}</td><td className="p-3 text-xs">{v.tier}</td><td className="p-3">{v.total_orders_count}</td><td className="p-3 font-bold">₹{Number(v.total_spent).toLocaleString('en-IN')}</td><td className="p-3">₹{Number(v.wallet_balance).toLocaleString('en-IN')}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
