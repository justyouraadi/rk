import React, { useEffect, useState } from 'react';
import { vendorApi } from '@/api/vendorApi';
import { useVendorAuth } from '@/context/VendorAuthContext';
import { Factory, CheckCircle2, Loader2 } from 'lucide-react';

export default function FranchisePage() {
  const { vendor } = useVendorAuth();
  const [info, setInfo] = useState(null);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    business_name: vendor?.business_name || '',
    contact_name: vendor?.owner_name || '',
    phone: vendor?.phone || '',
    email: vendor?.email || '',
    city: vendor?.city || '',
    state: vendor?.state || '',
    space_sqft: '',
    investment_budget: '',
    existing_machines: '',
    experience_years: '',
    notes: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [res, a] = await Promise.all([vendorApi.getSupportResources(), vendorApi.listFranchiseApps()]);
      setInfo(res?.franchise_info);
      setApps(a || []);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    await vendorApi.applyFranchise(form);
    setMsg('Franchise application submitted successfully!');
    load();
  };

  if (loading) return <div className="py-20 flex justify-center"><Loader2 className="w-7 h-7 animate-spin ax-muted" /></div>;

  return (
    <div className="space-y-6">
      <div className="ax-card space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase ax-muted"><Factory className="w-4 h-4" /> Production Franchise</div>
        <h1 className="text-2xl font-bold">{info?.headline || 'Partner with RK Printers'}</h1>
        <div className="grid sm:grid-cols-3 gap-3 pt-2">
          <div className="p-3 rounded-xl" style={{ background: 'var(--color-background-muted)' }}><div className="text-[11px] ax-muted">Investment</div><div className="font-bold">{info?.investment || '₹15L – ₹35L'}</div></div>
          <div className="p-3 rounded-xl" style={{ background: 'var(--color-background-muted)' }}><div className="text-[11px] ax-muted">Space Required</div><div className="font-bold">{info?.space_required || '1,000 – 2,500 sq.ft.'}</div></div>
          <div className="p-3 rounded-xl" style={{ background: 'var(--color-background-muted)' }}><div className="text-[11px] ax-muted">Royalty</div><div className="font-bold">{info?.royalty || '5% monthly'}</div></div>
        </div>
        <div className="grid sm:grid-cols-2 gap-2 pt-2">
          {(info?.highlights || []).map((h, i) => (
            <div key={i} className="text-xs flex items-center gap-2"><CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--color-text-success)' }} /> {h}</div>
          ))}
        </div>
      </div>

      {msg && <div className="p-3 rounded-lg text-xs ax-badge-green">{msg}</div>}

      <div className="grid lg:grid-cols-2 gap-5 items-start">
        {apps.some((a) => ['PENDING', 'UNDER_REVIEW'].includes(a.status)) ? (
          <div className="ax-card space-y-2">
            <h2 className="font-bold text-sm">Application Under Review</h2>
            <p className="text-xs ax-muted">
              You already have an active production franchise application being reviewed by our team. You cannot submit a new application until the current one is approved or rejected.
            </p>
          </div>
        ) : (
        <form onSubmit={submit} className="ax-card space-y-3">
          <h2 className="font-bold text-sm">Apply for Production Franchise</h2>
          <div className="grid grid-cols-2 gap-3">
            <input className="ax-input" placeholder="Business Name *" required value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} />
            <input className="ax-input" placeholder="Contact Name *" required value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
            <input className="ax-input" placeholder="Phone *" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input className="ax-input" placeholder="Email *" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className="ax-input" placeholder="City *" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <input className="ax-input" placeholder="State *" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            <input className="ax-input" placeholder="Space (sq.ft.)" value={form.space_sqft} onChange={(e) => setForm({ ...form, space_sqft: e.target.value })} />
            <input className="ax-input" placeholder="Investment Budget" value={form.investment_budget} onChange={(e) => setForm({ ...form, investment_budget: e.target.value })} />
          </div>
          <input className="ax-input" placeholder="Existing Machines" value={form.existing_machines} onChange={(e) => setForm({ ...form, existing_machines: e.target.value })} />
          <textarea className="ax-textarea" rows={2} placeholder="Additional Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <button className="ax-btn ax-btn-primary w-full">Submit Application</button>
        </form>
        )}

        <div className="ax-card space-y-3">
          <h2 className="font-bold text-sm">My Applications</h2>
          {apps.length === 0 ? <p className="text-xs ax-muted">No applications submitted yet.</p> : apps.map((a) => (
            <div key={a.id} className="p-3 rounded-xl flex justify-between items-center" style={{ background: 'var(--color-background-muted)' }}>
              <div>
                <div className="font-mono font-bold text-xs">{a.application_no}</div>
                <div className="text-xs ax-muted">{a.city}, {a.state} · {new Date(a.createdAt).toLocaleDateString()}</div>
              </div>
              <span className={`ax-badge ${a.status === 'APPROVED' ? 'ax-badge-green' : a.status === 'REJECTED' ? 'ax-badge-red' : 'ax-badge-yellow'}`}>{a.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
