import React, { useEffect, useState } from 'react';
import { adminVendorApi } from '@/api/adminVendorApi';
import { Trash2, CheckCircle2, XCircle, Loader2 } from 'lucide-react';

export default function AdminVendorContent() {
  const [tab, setTab] = useState('announcements');
  const [loading, setLoading] = useState(true);
  const [announcements, setAnnouncements] = useState([]);
  const [videos, setVideos] = useState([]);
  const [directory, setDirectory] = useState([]);
  const [printers, setPrinters] = useState([]);
  const [franchise, setFranchise] = useState([]);

  const [annForm, setAnnForm] = useState({ title: '', message: '', type: 'ANNOUNCEMENT' });
  const [vidForm, setVidForm] = useState({ title: '', category: 'Getting Started', video_url: '', duration: '' });
  const [supForm, setSupForm] = useState({ name: '', department: '', phone: '', email: '' });
  const [prnForm, setPrnForm] = useState({ name: '', city: '', state: '', phone: '', machines: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [a, v, d, p, f] = await Promise.all([
        adminVendorApi.listAnnouncements(),
        adminVendorApi.listVideos(),
        adminVendorApi.listSupportDirectory(),
        adminVendorApi.listNearbyPrinters(),
        adminVendorApi.listFranchiseApps(),
      ]);
      setAnnouncements(a || []);
      setVideos(v || []);
      setDirectory(d || []);
      setPrinters(p || []);
      setFranchise(f || []);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-heading font-extrabold">Vendor Content & Franchise</h1>
          <p className="text-sm text-ink-soft">Manage banners, training videos, support directory, nearby printers & franchise apps.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['announcements', 'videos', 'support', 'printers', 'franchise'].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${tab === t ? 'bg-rk-red text-white' : 'bg-white border'}`}>{t}</button>
          ))}
        </div>
      </div>

      {loading ? <Loader2 className="w-6 h-6 animate-spin text-rk-red mx-auto" /> : (
        <>
          {tab === 'announcements' && (
            <div className="space-y-4">
              <form onSubmit={async (e) => { e.preventDefault(); await adminVendorApi.createAnnouncement(annForm); setAnnForm({ title: '', message: '', type: 'ANNOUNCEMENT' }); load(); }} className="bg-white border rounded-xl p-4 grid sm:grid-cols-3 gap-2">
                <input className="rk-input" placeholder="Title" required value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} />
                <input className="rk-input" placeholder="Message" required value={annForm.message} onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })} />
                <button className="bg-rk-red text-white rounded-lg font-semibold text-sm">Add Announcement</button>
              </form>
              {announcements.map((a) => (
                <div key={a.id} className="bg-white border rounded-xl p-4 flex justify-between items-center">
                  <div><p className="font-bold text-sm">{a.title}</p><p className="text-xs text-ink-soft">{a.message}</p></div>
                  <button onClick={async () => { await adminVendorApi.deleteAnnouncement(a.id); load(); }} className="text-red-600 p-2"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}

          {tab === 'videos' && (
            <div className="space-y-4">
              <form onSubmit={async (e) => { e.preventDefault(); await adminVendorApi.createVideo(vidForm); setVidForm({ title: '', category: 'Getting Started', video_url: '', duration: '' }); load(); }} className="bg-white border rounded-xl p-4 grid sm:grid-cols-4 gap-2">
                <input className="rk-input" placeholder="Video Title" required value={vidForm.title} onChange={(e) => setVidForm({ ...vidForm, title: e.target.value })} />
                <input className="rk-input" placeholder="Category" value={vidForm.category} onChange={(e) => setVidForm({ ...vidForm, category: e.target.value })} />
                <input className="rk-input" placeholder="Video URL" required value={vidForm.video_url} onChange={(e) => setVidForm({ ...vidForm, video_url: e.target.value })} />
                <button className="bg-rk-red text-white rounded-lg font-semibold text-sm">Add Video</button>
              </form>
              {videos.map((v) => (
                <div key={v.id} className="bg-white border rounded-xl p-4 flex justify-between items-center">
                  <div><p className="font-bold text-sm">{v.title}</p><p className="text-xs text-ink-soft">{v.category} · {v.duration}</p></div>
                  <button onClick={async () => { await adminVendorApi.deleteVideo(v.id); load(); }} className="text-red-600 p-2"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}

          {tab === 'support' && (
            <div className="space-y-4">
              <form onSubmit={async (e) => { e.preventDefault(); await adminVendorApi.createSupportDirectory(supForm); setSupForm({ name: '', department: '', phone: '', email: '' }); load(); }} className="bg-white border rounded-xl p-4 grid sm:grid-cols-5 gap-2">
                <input className="rk-input" placeholder="Name" required value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} />
                <input className="rk-input" placeholder="Department" required value={supForm.department} onChange={(e) => setSupForm({ ...supForm, department: e.target.value })} />
                <input className="rk-input" placeholder="Phone" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} />
                <input className="rk-input" placeholder="Email" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} />
                <button className="bg-rk-red text-white rounded-lg font-semibold text-sm">Add Contact</button>
              </form>
              {directory.map((d) => (
                <div key={d.id} className="bg-white border rounded-xl p-4 flex justify-between items-center">
                  <div><p className="font-bold text-sm">{d.name} — {d.department}</p><p className="text-xs text-ink-soft">{d.phone} · {d.email}</p></div>
                  <button onClick={async () => { await adminVendorApi.deleteSupportDirectory(d.id); load(); }} className="text-red-600 p-2"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}

          {tab === 'printers' && (
            <div className="space-y-4">
              <form onSubmit={async (e) => { e.preventDefault(); await adminVendorApi.createNearbyPrinter(prnForm); setPrnForm({ name: '', city: '', state: '', phone: '', machines: '' }); load(); }} className="bg-white border rounded-xl p-4 grid sm:grid-cols-5 gap-2">
                <input className="rk-input" placeholder="Printer Name" required value={prnForm.name} onChange={(e) => setPrnForm({ ...prnForm, name: e.target.value })} />
                <input className="rk-input" placeholder="City" required value={prnForm.city} onChange={(e) => setPrnForm({ ...prnForm, city: e.target.value })} />
                <input className="rk-input" placeholder="State" required value={prnForm.state} onChange={(e) => setPrnForm({ ...prnForm, state: e.target.value })} />
                <input className="rk-input" placeholder="Phone" value={prnForm.phone} onChange={(e) => setPrnForm({ ...prnForm, phone: e.target.value })} />
                <button className="bg-rk-red text-white rounded-lg font-semibold text-sm">Add Printer</button>
              </form>
              {printers.map((p) => (
                <div key={p.id} className="bg-white border rounded-xl p-4 flex justify-between items-center">
                  <div><p className="font-bold text-sm">{p.name}</p><p className="text-xs text-ink-soft">{p.city}, {p.state} · {p.phone}</p></div>
                  <button onClick={async () => { await adminVendorApi.deleteNearbyPrinter(p.id); load(); }} className="text-red-600 p-2"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}

          {tab === 'franchise' && (
            <div className="bg-white border rounded-xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
                  <tr><th className="p-3">App #</th><th className="p-3">Business</th><th className="p-3">City/State</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {franchise.length === 0 ? <tr><td colSpan={5} className="p-6 text-center text-ink-soft">No franchise applications yet.</td></tr> : franchise.map((f) => (
                    <tr key={f.id}>
                      <td className="p-3 font-mono text-xs">{f.application_no}</td>
                      <td className="p-3 text-xs"><strong>{f.business_name}</strong> · {f.contact_name}</td>
                      <td className="p-3 text-xs">{f.city}, {f.state}</td>
                      <td className="p-3 font-bold text-xs">{f.status}</td>
                      <td className="p-3 flex justify-end gap-1.5">
                        <button onClick={async () => { await adminVendorApi.updateFranchiseApp(f.id, { status: 'APPROVED' }); load(); }} className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded"><CheckCircle2 className="w-4 h-4" /></button>
                        <button onClick={async () => { await adminVendorApi.updateFranchiseApp(f.id, { status: 'REJECTED' }); load(); }} className="p-1.5 text-red-700 hover:bg-red-50 rounded"><XCircle className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
