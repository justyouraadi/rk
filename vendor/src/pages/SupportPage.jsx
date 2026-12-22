import React, { useEffect, useState } from 'react';
import { vendorApi, uploadFile } from '@/api/vendorApi';
import { LifeBuoy, Video, Phone, Mail, UploadCloud, Star, Loader2 } from 'lucide-react';

export default function SupportPage() {
  const [tab, setTab] = useState('complaints');
  const [complaints, setComplaints] = useState([]);
  const [resources, setResources] = useState({ directory: [], videos: [] });
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ type: 'REPRINT', jobsheet_no: '', subject: '', description: '', attachment_url: '' });
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [c, r] = await Promise.all([vendorApi.listComplaints(), vendorApi.getSupportResources()]);
      setComplaints(c || []);
      setResources(r || { directory: [], videos: [] });
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    try {
      const url = await uploadFile(f);
      setForm((prev) => ({ ...prev, attachment_url: url }));
    } finally { setUploading(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    await vendorApi.createComplaint(form);
    setForm({ type: 'REPRINT', jobsheet_no: '', subject: '', description: '', attachment_url: '' });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Support & Training</h1>
          <p className="text-sm ax-muted">Reprint/other complaints, feedback ratings, support directory & training videos.</p>
        </div>
        <div className="flex gap-2">
          {[['complaints', 'Complaints'], ['directory', 'Support Directory'], ['videos', 'Training Videos']].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`ax-btn text-xs py-1.5 ${tab === k ? 'ax-btn-primary' : 'ax-btn-secondary'}`}>{l}</button>
          ))}
        </div>
      </div>

      {loading ? <div className="py-16 flex justify-center"><Loader2 className="w-6 h-6 animate-spin ax-muted" /></div> : (
        <>
          {tab === 'complaints' && (
            <div className="grid lg:grid-cols-3 gap-5 items-start">
              <form onSubmit={submit} className="ax-card space-y-3">
                <h2 className="font-bold text-sm flex items-center gap-2"><LifeBuoy className="w-4 h-4" /> Raise Complaint</h2>
                <select className="ax-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="REPRINT">Reprint Complaint</option>
                  <option value="QUALITY">Quality Issue</option>
                  <option value="DELAY">Delay</option>
                  <option value="BILLING">Billing</option>
                  <option value="OTHER">Other</option>
                </select>
                <input className="ax-input" placeholder="Jobsheet / Order No (optional)" value={form.jobsheet_no} onChange={(e) => setForm({ ...form, jobsheet_no: e.target.value })} />
                <input className="ax-input" required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                <textarea className="ax-textarea" rows={3} required placeholder="Describe the issue..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                <label className="ax-btn ax-btn-secondary w-full text-xs cursor-pointer">
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
                  {form.attachment_url ? 'Photo Attached' : 'Upload Photo / File'}
                  <input type="file" className="hidden" onChange={handleFile} />
                </label>
                <button className="ax-btn ax-btn-primary w-full">Submit Complaint</button>
              </form>

              <div className="lg:col-span-2 space-y-3">
                {complaints.length === 0 ? <div className="ax-card text-center py-10 text-sm ax-muted">No complaints raised.</div> : complaints.map((c) => (
                  <div key={c.id} className="ax-card space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <div className="font-bold text-sm">{c.subject}</div>
                        <div className="text-[11px] ax-muted font-mono">{c.ticket_no} · {c.type} {c.jobsheet_no ? `· ${c.jobsheet_no}` : ''}</div>
                      </div>
                      <span className={`ax-badge ${c.status === 'RESOLVED' ? 'ax-badge-green' : 'ax-badge-yellow'}`}>{c.status}</span>
                    </div>
                    <p className="text-xs ax-muted">{c.description}</p>
                    {c.admin_reply && <div className="text-xs p-2.5 rounded-lg" style={{ background: 'var(--color-background-muted)' }}><strong>Support Reply:</strong> {c.admin_reply}</div>}
                    <div className="flex items-center gap-1 pt-1">
                      {['RESOLVED', 'CLOSED'].includes(c.status) ? (
                        <>
                          <span className="text-[11px] ax-muted mr-1">Rate resolution:</span>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button key={star} onClick={async () => { await vendorApi.submitComplaintFeedback(c.id, { rating: star, feedback: 'Rated via portal' }); load(); }}>
                              <Star className={`w-4 h-4 ${(c.rating || 0) >= star ? 'fill-amber-400 text-amber-400' : 'ax-muted'}`} />
                            </button>
                          ))}
                        </>
                      ) : (
                        <span className="text-[11px] ax-muted italic">Rating available after complaint is resolved</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'directory' && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(resources.directory || []).map((d) => (
                <div key={d.id} className="ax-card space-y-2">
                  <div className="font-bold">{d.name}</div>
                  <div className="text-xs ax-badge ax-badge-blue">{d.department}</div>
                  <div className="text-xs ax-muted space-y-1 pt-2">
                    {d.phone && <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {d.phone}</div>}
                    {d.email && <div className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> {d.email}</div>}
                    {d.working_hours && <div>Hours: {d.working_hours}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'videos' && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(resources.videos || []).map((v) => (
                <div key={v.id} className="ax-card space-y-2">
                  <div className="relative aspect-video rounded-lg overflow-hidden flex items-center justify-center" style={{ background: 'var(--color-background-muted)' }}>
                    {v.thumbnail_url ? (
                      <>
                        <img src={v.thumbnail_url} alt={v.title} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                          <div className="w-11 h-11 rounded-full bg-white/90 flex items-center justify-center shadow-md">
                            <Video className="w-5 h-5" style={{ color: 'var(--color-accent)' }} />
                          </div>
                        </div>
                      </>
                    ) : (
                      <Video className="w-10 h-10 ax-muted" />
                    )}
                  </div>
                  <div className="text-xs ax-badge">{v.category} · {v.duration}</div>
                  <div className="font-bold text-sm">{v.title}</div>
                  <p className="text-xs ax-muted">{v.description}</p>
                  <a href={v.video_url} target="_blank" rel="noreferrer" className="ax-btn ax-btn-secondary w-full text-xs">Open Tutorial</a>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
