import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { adminVendorApi } from '@/api/adminVendorApi';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Download, Loader2 } from 'lucide-react';

export default function AdminVendorReports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('rankings');
  const [month, setMonth] = useState('ALL');

  const load = (m = month) => {
    setLoading(true);
    adminVendorApi.getReports({ month: m }).then(setData).finally(() => setLoading(false));
  };

  useEffect(() => { load(month); }, [month]);

  const exportAll = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.vendor_sales || []), 'Vendor Sales');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.monthly_performance || []), 'Monthly');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.city_ranking || []), 'City Ranking');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.state_ranking || []), 'State Ranking');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.ledger || []), 'Ledger');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.invoices || []), 'Invoices');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.notes || []), 'Notes');
    XLSX.writeFile(wb, 'rk-vendor-reports.xlsx');
  };

  if (loading) return <div className="p-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-rk-red" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-heading font-extrabold">Vendor Reports & Rankings</h1>
          <p className="text-sm text-ink-soft">Vendor sales, monthly performance, city/state rankings, ledger, GST invoices & notes.</p>
        </div>
        <div className="flex items-center gap-2">
          <select className="rk-input py-2 text-sm w-40" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="ALL">All Months</option>
            {(data?.available_months || []).map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <button onClick={exportAll} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rk-red text-white text-sm font-semibold">
            <Download className="w-4 h-4" /> Export Excel
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ['rankings', 'Sales & Rankings'],
          ['monthly', 'Monthly Performance'],
          ['ledger', 'Account Ledger'],
          ['invoices', 'GST Invoices'],
          ['notes', 'Credit / Debit Notes'],
        ].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold ${tab === k ? 'bg-rk-red text-white' : 'bg-white border'}`}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'rankings' && (
        <div className="space-y-5">
          <div className="grid md:grid-cols-2 gap-5">
            <div className="bg-white rounded-xl border p-5">
              <h3 className="font-bold mb-3">City-wise Ranking</h3>
              {(data?.city_ranking || []).map((c, i) => (
                <div key={c.city} className="flex justify-between py-2 border-b text-sm"><span>#{i + 1} {c.city}</span><strong>₹{Number(c.total).toLocaleString('en-IN')}</strong></div>
              ))}
            </div>
            <div className="bg-white rounded-xl border p-5">
              <h3 className="font-bold mb-3">State-wise Ranking</h3>
              {(data?.state_ranking || []).map((s, i) => (
                <div key={s.state} className="flex justify-between py-2 border-b text-sm"><span>#{i + 1} {s.state}</span><strong>₹{Number(s.total).toLocaleString('en-IN')}</strong></div>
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
      )}

      {tab === 'monthly' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border p-5 h-72">
            {(data?.monthly_performance || []).length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-ink-soft">No monthly sales recorded yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthly_performance}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="sales" fill="hsl(357,85%,52%)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="bg-white rounded-xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
                <tr><th className="p-3">Month</th><th className="p-3">Orders</th><th className="p-3">GST</th><th className="p-3">Total Sales</th></tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {(data?.monthly_performance || []).map((m) => (
                  <tr key={m.month}><td className="p-3 font-semibold">{m.month}</td><td className="p-3">{m.orders}</td><td className="p-3">₹{Number(m.gst).toLocaleString('en-IN')}</td><td className="p-3 font-bold">₹{Number(m.sales).toLocaleString('en-IN')}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'ledger' && (
        <div className="bg-white rounded-xl border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
              <tr><th className="p-3">TX Code</th><th className="p-3">Date</th><th className="p-3">Type</th><th className="p-3">Amount</th><th className="p-3">Balance After</th><th className="p-3">Description</th></tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {(data?.ledger || []).map((t) => (
                <tr key={t.id}>
                  <td className="p-3 font-mono text-xs">{t.tx_code}</td>
                  <td className="p-3 text-xs text-ink-soft">{new Date(t.createdAt).toLocaleString('en-IN')}</td>
                  <td className="p-3 text-xs font-bold">{t.type}</td>
                  <td className="p-3 font-bold">₹{Number(t.amount).toLocaleString('en-IN')}</td>
                  <td className="p-3 text-xs">₹{Number(t.balance_after).toLocaleString('en-IN')}</td>
                  <td className="p-3 text-xs text-ink-soft">{t.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'invoices' && (
        <div className="bg-white rounded-xl border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
              <tr><th className="p-3">Invoice #</th><th className="p-3">Jobsheet</th><th className="p-3">Date</th><th className="p-3">Party</th><th className="p-3">Subtotal</th><th className="p-3">GST</th><th className="p-3">Total</th></tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {(data?.invoices || []).length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-ink-soft">No invoices generated yet.</td></tr>
              ) : data.invoices.map((inv, i) => (
                <tr key={i}>
                  <td className="p-3 font-mono text-xs font-semibold">{inv.invoice_number}</td>
                  <td className="p-3 font-mono text-xs">{inv.jobsheet_no}</td>
                  <td className="p-3 text-xs text-ink-soft">{inv.date ? new Date(inv.date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—'}</td>
                  <td className="p-3 text-xs">{inv.party_name}</td>
                  <td className="p-3">₹{Number(inv.subtotal).toLocaleString('en-IN')}</td>
                  <td className="p-3">₹{Number(inv.gst_amount).toLocaleString('en-IN')}</td>
                  <td className="p-3 font-bold">₹{Number(inv.total_amount).toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'notes' && (
        <div className="bg-white rounded-xl border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
              <tr><th className="p-3">Note #</th><th className="p-3">Date</th><th className="p-3">Type</th><th className="p-3">Amount</th><th className="p-3">GST</th><th className="p-3">Reason</th></tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {(data?.notes || []).length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-ink-soft">No credit/debit notes issued yet.</td></tr>
              ) : data.notes.map((n) => (
                <tr key={n.id}>
                  <td className="p-3 font-mono text-xs">{n.note_number}</td>
                  <td className="p-3 text-xs text-ink-soft">{n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—'}</td>
                  <td className="p-3 text-xs font-bold">{n.type}</td>
                  <td className="p-3 font-bold">₹{Number(n.amount).toLocaleString('en-IN')}</td>
                  <td className="p-3">₹{Number(n.gst_amount).toLocaleString('en-IN')}</td>
                  <td className="p-3 text-xs">{n.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
