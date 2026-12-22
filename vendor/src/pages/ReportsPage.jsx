import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { vendorApi } from '@/api/vendorApi';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Download, Loader2 } from 'lucide-react';

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('sales');

  useEffect(() => {
    vendorApi.getReports().then(setData).finally(() => setLoading(false));
  }, []);

  const formatIST = (d) => d ? new Date(d).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—';

  const printSingleInvoice = (inv) => {
    const win = window.open('', '_blank', 'width=800,height=700');
    if (!win) return;
    const cgst = (Number(inv.gst_amount || 0) / 2).toFixed(2);
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Invoice ${inv.invoice_number}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #111; }
            h1 { margin: 0 0 4px; color: #2563eb; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 13px; }
            th { background: #f3f4f6; }
            .right { text-align: right; }
            .total { font-weight: bold; font-size: 15px; }
          </style>
        </head>
        <body>
          <h1>RK Printers — Tax Invoice</h1>
          <p><strong>Invoice #:</strong> ${inv.invoice_number} &nbsp;|&nbsp; <strong>Date:</strong> ${formatIST(inv.date)}</p>
          <p><strong>Jobsheet #:</strong> ${inv.jobsheet_no} &nbsp;|&nbsp; <strong>Party:</strong> ${inv.party_name || '—'}</p>
          <table>
            <thead><tr><th>Description</th><th class="right">Amount (₹)</th></tr></thead>
            <tbody>
              <tr><td>Printing Jobsheet ${inv.jobsheet_no} (Taxable Value)</td><td class="right">${Number(inv.subtotal || 0).toLocaleString('en-IN')}</td></tr>
              <tr><td>CGST</td><td class="right">${Number(cgst).toLocaleString('en-IN')}</td></tr>
              <tr><td>SGST</td><td class="right">${Number(cgst).toLocaleString('en-IN')}</td></tr>
              <tr class="total"><td>Total Invoice Value</td><td class="right">₹${Number(inv.total_amount || 0).toLocaleString('en-IN')}</td></tr>
            </tbody>
          </table>
          <p style="margin-top:24px;font-size:12px;color:#666;">This is a computer-generated GST tax invoice.</p>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const exportExcel = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.monthly_sales || []), 'Monthly Sales');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.ledger || []), 'Ledger');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.notes || []), 'Notes');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.invoices || []), 'Invoices');
    XLSX.writeFile(wb, 'rk-vendor-reports.xlsx');
  };

  if (loading) return <div className="py-20 flex justify-center"><Loader2 className="w-7 h-7 animate-spin ax-muted" /></div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Reports & Ledger</h1>
          <p className="text-sm ax-muted">Monthly sales performance, account ledger, credit/debit notes & invoices.</p>
        </div>
        <button onClick={exportExcel} className="ax-btn ax-btn-primary"><Download className="w-4 h-4" /> Export Excel</button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[['sales', 'Monthly Sales'], ['ledger', 'Account Ledger'], ['notes', 'Credit / Debit Notes'], ['invoices', 'Invoices']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`ax-btn text-xs py-1.5 ${tab === k ? 'ax-btn-primary' : 'ax-btn-secondary'}`}>{l}</button>
        ))}
      </div>

      {tab === 'sales' && (
        <div className="ax-card space-y-4">
          <h2 className="font-bold text-sm">Monthly Sales Performance</h2>
          <div className="h-72">
            {(data?.monthly_sales?.length || 0) === 0 ? (
              <div className="h-full flex items-center justify-center text-sm ax-muted">No sales data yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthly_sales}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="sales" fill="var(--color-accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}

      {tab === 'ledger' && (
        <div className="ax-surface overflow-x-auto">
          <table className="ax-table">
            <thead><tr><th>TX Code</th><th>Date</th><th>Type</th><th>Amount</th><th>Balance After</th><th>Description</th></tr></thead>
            <tbody>
              {(data?.ledger || []).map((t) => (
                <tr key={t.id}><td className="font-mono text-xs">{t.tx_code}</td><td className="text-xs">{new Date(t.createdAt).toLocaleDateString()}</td><td><span className={`ax-badge ${t.type === 'DEBIT' ? 'ax-badge-red' : 'ax-badge-green'}`}>{t.type}</span></td><td className="font-semibold">₹{t.amount}</td><td>₹{t.balance_after}</td><td className="text-xs ax-muted">{t.description}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'notes' && (
        <div className="ax-surface overflow-x-auto">
          <table className="ax-table">
            <thead><tr><th>Note #</th><th>Type</th><th>Amount</th><th>GST</th><th>Reason</th></tr></thead>
            <tbody>
              {(!data?.notes || data.notes.length === 0) ? <tr><td colSpan={5} className="text-center py-8 ax-muted">No credit/debit notes issued.</td></tr> : data.notes.map((n) => (
                <tr key={n.id}><td className="font-mono text-xs">{n.note_number}</td><td><span className="ax-badge">{n.type}</span></td><td>₹{n.amount}</td><td>₹{n.gst_amount}</td><td className="text-xs">{n.reason}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'invoices' && (
        <div className="ax-surface overflow-x-auto">
          <div className="px-5 py-3 flex justify-between items-center no-print" style={{ borderBottom: '1px solid var(--color-border)' }}>
            <span className="text-xs font-semibold ax-muted">GST Tax Invoices (Cancelled orders excluded)</span>
            <div className="flex gap-2">
              <button onClick={() => window.print()} className="ax-btn ax-btn-secondary py-1 text-xs">Print Invoices</button>
              <button onClick={exportExcel} className="ax-btn ax-btn-primary py-1 text-xs">Download Excel</button>
            </div>
          </div>
          <table className="ax-table">
            <thead><tr><th>Invoice #</th><th>Date</th><th>Jobsheet</th><th>Party</th><th>Subtotal</th><th>GST</th><th>Total</th><th className="text-right no-print">Download</th></tr></thead>
            <tbody>
              {(!data?.invoices || data.invoices.length === 0) ? <tr><td colSpan={8} className="text-center py-8 ax-muted">No invoices yet.</td></tr> : data.invoices.map((inv, i) => (
                <tr key={i}>
                  <td className="font-mono text-xs font-semibold">{inv.invoice_number}</td>
                  <td className="text-xs ax-muted">{formatIST(inv.date)}</td>
                  <td className="font-mono text-xs">{inv.jobsheet_no}</td>
                  <td className="text-xs">{inv.party_name}</td>
                  <td>₹{Number(inv.subtotal).toLocaleString('en-IN')}</td>
                  <td>₹{Number(inv.gst_amount).toLocaleString('en-IN')}</td>
                  <td className="font-bold">₹{Number(inv.total_amount).toLocaleString('en-IN')}</td>
                  <td className="text-right no-print">
                    <button onClick={() => printSingleInvoice(inv)} className="ax-btn ax-btn-secondary py-1 px-2.5 text-xs">
                      <Download className="w-3.5 h-3.5" /> PDF / Print
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
