import React, { useEffect, useState } from 'react';
import { adminVendorApi } from '@/api/adminVendorApi';
import { Loader2, Star, X } from 'lucide-react';

export default function AdminVendorComplaints() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [form, setForm] = useState({});

  const load = async () => {
    setLoading(true);
    try { setItems(await adminVendorApi.listComplaints()); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-extrabold">Vendor Complaints</h1>
        <p className="text-sm text-ink-soft">Assign department/officer, reply, resolve reprints & view feedback ratings.</p>
      </div>
      <div className="bg-white rounded-xl border border-black/8 overflow-x-auto">
        {loading ? <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-rk-red" /></div> : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
              <tr><th className="p-3">Ticket</th><th className="p-3">Vendor</th><th className="p-3">Type / Subject</th><th className="p-3">Status</th><th className="p-3">Rating</th><th className="p-3 text-right">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {items.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-ink-soft">No complaints submitted.</td></tr> : items.map((c) => (
                <tr key={c.id}>
                  <td className="p-3 font-mono text-xs">{c.ticket_no}</td>
                  <td className="p-3 text-xs">{c.vendor?.business_name}</td>
                  <td className="p-3"><p className="font-bold text-xs">{c.subject}</p><p className="text-[11px] text-ink-soft">{c.type} {c.jobsheet_no ? `· ${c.jobsheet_no}` : ''}</p></td>
                  <td className="p-3"><span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">{c.status}</span></td>
                  <td className="p-3 text-xs">{c.rating ? <span className="inline-flex items-center gap-1"><Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {c.rating}/5</span> : '—'}</td>
                  <td className="p-3 text-right">
                    <button onClick={() => { setActive(c); setForm({ status: c.status, assigned_department: c.assigned_department || '', assigned_officer: c.assigned_officer || '', admin_reply: c.admin_reply || '', resolution_note: c.resolution_note || '' }); }} className="px-3 py-1 rounded bg-ink text-white text-xs font-semibold">Manage</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {active && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <form onSubmit={async (e) => { e.preventDefault(); await adminVendorApi.updateComplaint(active.id, form); setActive(null); load(); }} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3">
            <div className="flex justify-between items-center"><h2 className="font-bold text-lg">{active.ticket_no}: {active.subject}</h2><button type="button" onClick={() => setActive(null)}><X className="w-5 h-5" /></button></div>
            <p className="text-xs bg-muted/40 p-3 rounded-lg">{active.description}</p>
            <select className="rk-input w-full" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {['OPEN', 'IN_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input className="rk-input" placeholder="Department" value={form.assigned_department} onChange={(e) => setForm({ ...form, assigned_department: e.target.value })} />
              <input className="rk-input" placeholder="Officer Name" value={form.assigned_officer} onChange={(e) => setForm({ ...form, assigned_officer: e.target.value })} />
            </div>
            <textarea className="rk-input w-full" rows={2} placeholder="Reply to vendor" value={form.admin_reply} onChange={(e) => setForm({ ...form, admin_reply: e.target.value })} />
            <textarea className="rk-input w-full" rows={2} placeholder="Resolution note" value={form.resolution_note} onChange={(e) => setForm({ ...form, resolution_note: e.target.value })} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setActive(null)} className="px-4 py-2 border rounded-lg text-sm">Close</button>
              <button type="submit" className="px-4 py-2 bg-rk-red text-white rounded-lg text-sm font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
