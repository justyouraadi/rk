import React, { useEffect, useState } from 'react';
import { vendorApi } from '@/api/vendorApi';
import { useVendorAuth } from '@/context/VendorAuthContext';
import { Trash2, Plus, Loader2 } from 'lucide-react';

export default function ShopSoftwarePage() {
  const { vendor, refreshProfile } = useVendorAuth();
  const [tab, setTab] = useState('orders');
  const [cats, setCats] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const [catName, setCatName] = useState('');
  const [prodForm, setProdForm] = useState({ name: '', category_id: '', unit: 'pcs', rate: '', gst_percent: 18 });
  const [ordForm, setOrdForm] = useState({ customer_name: '', customer_phone: '', item_name: '', qty: 1, rate: '', gst_percent: 18 });
  const [invForm, setInvForm] = useState({
    invoice_business_name: vendor?.invoice_business_name || vendor?.business_name || '',
    invoice_prefix: vendor?.invoice_prefix || 'INV',
    invoice_gst: vendor?.invoice_gst || vendor?.gst_number || '',
    invoice_address: vendor?.invoice_address || vendor?.address || '',
    invoice_footer: vendor?.invoice_footer || 'Thank you for your business!',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [c, p, o] = await Promise.all([
        vendorApi.listShopCategories(),
        vendorApi.listShopProducts(),
        vendorApi.listShopOrders(),
      ]);
      setCats(c || []);
      setProducts(p || []);
      setOrders(o || []);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const totalSales = orders.reduce((s, o) => s + Number(o.total_amount || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Vendor Shop Software</h1>
          <p className="text-sm ax-muted">Your own mini-ERP: categories, products, customer orders, invoices, SMS & licence.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[['orders', 'Orders & Sales'], ['products', 'Products & Rates'], ['categories', 'Categories'], ['settings', 'Invoice / SMS / Licence']].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`ax-btn text-xs py-1.5 ${tab === k ? 'ax-btn-primary' : 'ax-btn-secondary'}`}>{l}</button>
          ))}
        </div>
      </div>

      {msg && <div className="p-3 rounded-lg text-xs ax-badge-green">{msg}</div>}

      {loading ? <div className="py-16 flex justify-center"><Loader2 className="w-6 h-6 animate-spin ax-muted" /></div> : (
        <>
          {tab === 'categories' && (
            <div className="space-y-4">
              <form onSubmit={async (e) => { e.preventDefault(); await vendorApi.createShopCategory({ name: catName }); setCatName(''); load(); }} className="ax-card flex gap-2">
                <input className="ax-input" placeholder="New Category Name" required value={catName} onChange={(e) => setCatName(e.target.value)} />
                <button className="ax-btn ax-btn-primary"><Plus className="w-4 h-4" /> Add</button>
              </form>
              <div className="grid sm:grid-cols-3 gap-3">
                {cats.length === 0 ? (
                  <div className="sm:col-span-3 ax-card text-center py-8 text-xs ax-muted">No shop categories yet. Add your first category above (e.g. Visiting Cards, Banners, Binding).</div>
                ) : cats.map((c) => (
                  <div key={c.id} className="ax-card flex justify-between items-center">
                    <span className="font-semibold text-sm">{c.name}</span>
                    <button onClick={async () => { await vendorApi.deleteShopCategory(c.id); load(); }} className="ax-btn ax-btn-ghost p-1"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div className="space-y-4">
              <form onSubmit={async (e) => { e.preventDefault(); await vendorApi.createShopProduct(prodForm); setProdForm({ name: '', category_id: '', unit: 'pcs', rate: '', gst_percent: 18 }); load(); }} className="ax-card grid sm:grid-cols-6 gap-2">
                <input className="ax-input" placeholder="Product Name *" required value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} />
                <select className="ax-select" value={prodForm.category_id} onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}>
                  <option value="">No Category</option>
                  {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input className="ax-input" placeholder="Unit (pcs/sqft)" value={prodForm.unit} onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })} />
                <input className="ax-input" type="number" placeholder="Rate (₹) *" required value={prodForm.rate} onChange={(e) => setProdForm({ ...prodForm, rate: e.target.value })} />
                <select className="ax-select" value={prodForm.gst_percent} onChange={(e) => setProdForm({ ...prodForm, gst_percent: Number(e.target.value) })}>
                  {[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}% GST</option>)}
                </select>
                <button className="ax-btn ax-btn-primary"><Plus className="w-4 h-4" /> Add</button>
              </form>
              <div className="ax-surface overflow-x-auto">
                <table className="ax-table">
                  <thead><tr><th>Product</th><th>Category</th><th>Rate</th><th>GST</th><th className="text-right">Action</th></tr></thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id}><td className="font-semibold text-xs">{p.name}</td><td className="text-xs ax-muted">{p.category?.name || '—'}</td><td className="font-bold">₹{p.rate}/{p.unit}</td><td>{p.gst_percent}%</td><td className="text-right"><button onClick={async () => { await vendorApi.deleteShopProduct(p.id); load(); }} className="ax-btn ax-btn-ghost p-1"><Trash2 className="w-4 h-4" /></button></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="ax-card"><div className="text-xs ax-muted">Total Shop Sales</div><div className="text-2xl font-bold">₹{totalSales.toLocaleString('en-IN')}</div></div>
                <div className="ax-card"><div className="text-xs ax-muted">Pending Orders</div><div className="text-2xl font-bold">{orders.filter((o) => o.status === 'PENDING').length}</div></div>
                <div className="ax-card"><div className="text-xs ax-muted">Total Jobsheets</div><div className="text-2xl font-bold">{orders.length}</div></div>
              </div>
              <form onSubmit={async (e) => { e.preventDefault(); await vendorApi.createShopOrder({ customer_name: ordForm.customer_name, customer_phone: ordForm.customer_phone, items: [{ name: ordForm.item_name, qty: Number(ordForm.qty), rate: Number(ordForm.rate), gst_percent: Number(ordForm.gst_percent) }] }); setOrdForm({ customer_name: '', customer_phone: '', item_name: '', qty: 1, rate: '', gst_percent: 18 }); load(); }} className="ax-card grid sm:grid-cols-7 gap-2">
                <input className="ax-input" placeholder="Customer Name *" required value={ordForm.customer_name} onChange={(e) => setOrdForm({ ...ordForm, customer_name: e.target.value })} />
                <input className="ax-input" placeholder="Phone" value={ordForm.customer_phone} onChange={(e) => setOrdForm({ ...ordForm, customer_phone: e.target.value })} />
                <input className="ax-input" placeholder="Item *" required value={ordForm.item_name} onChange={(e) => setOrdForm({ ...ordForm, item_name: e.target.value })} />
                <input className="ax-input" type="number" placeholder="Qty" value={ordForm.qty} onChange={(e) => setOrdForm({ ...ordForm, qty: e.target.value })} />
                <input className="ax-input" type="number" placeholder="Rate ₹ *" required value={ordForm.rate} onChange={(e) => setOrdForm({ ...ordForm, rate: e.target.value })} />
                <select className="ax-select" value={ordForm.gst_percent} onChange={(e) => setOrdForm({ ...ordForm, gst_percent: Number(e.target.value) })}>
                  {[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}% GST</option>)}
                </select>
                <button className="ax-btn ax-btn-primary">Add Order</button>
              </form>
              <div className="ax-surface overflow-x-auto">
                <table className="ax-table">
                  <thead><tr><th>Jobsheet</th><th>Customer</th><th>Subtotal</th><th>GST</th><th>Total</th><th>Status</th></tr></thead>
                  <tbody>
                    {orders.length === 0 ? (
                      <tr><td colSpan={6} className="text-center py-8 ax-muted text-xs">No shop orders yet. Add your first customer order above.</td></tr>
                    ) : orders.map((o) => (
                      <tr key={o.id}>
                        <td className="font-mono text-xs">{o.jobsheet_no}</td>
                        <td className="text-xs"><strong>{o.customer_name}</strong> · {o.customer_phone || '—'}</td>
                        <td className="text-xs">₹{Number(o.subtotal || 0).toLocaleString('en-IN')}</td>
                        <td className="text-xs ax-muted">₹{Number(o.gst_amount || 0).toLocaleString('en-IN')}</td>
                        <td className="font-bold">₹{Number(o.total_amount || 0).toLocaleString('en-IN')}</td>
                        <td>
                          <select className="ax-select py-1 text-xs w-36" value={o.status} onChange={async (e) => { await vendorApi.updateShopOrderStatus(o.id, e.target.value); load(); }}>
                            {['PENDING', 'IN_PROGRESS', 'READY', 'COMPLETED', 'CANCELLED'].map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="grid lg:grid-cols-2 gap-5">
              <form onSubmit={async (e) => { e.preventDefault(); await vendorApi.updateProfile(invForm); await refreshProfile(); setMsg('Invoice settings saved!'); }} className="ax-card space-y-3">
                <h2 className="font-bold text-sm">Invoice Settings</h2>
                <input className="ax-input" placeholder="Business Name" value={invForm.invoice_business_name} onChange={(e) => setInvForm({ ...invForm, invoice_business_name: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <input className="ax-input" placeholder="Invoice Prefix" value={invForm.invoice_prefix} onChange={(e) => setInvForm({ ...invForm, invoice_prefix: e.target.value })} />
                  <input className="ax-input" placeholder="GSTIN (e.g. 08ABCDE1234F1Z5)" value={invForm.invoice_gst} onChange={(e) => setInvForm({ ...invForm, invoice_gst: e.target.value })} />
                </div>
                <textarea className="ax-textarea" rows={2} placeholder="Invoice Address" value={invForm.invoice_address} onChange={(e) => setInvForm({ ...invForm, invoice_address: e.target.value })} />
                <input className="ax-input" placeholder="Footer Note" value={invForm.invoice_footer} onChange={(e) => setInvForm({ ...invForm, invoice_footer: e.target.value })} />
                <button className="ax-btn ax-btn-primary">Save Invoice Settings</button>
              </form>

              <div className="space-y-4">
                <div className="ax-card space-y-3">
                  <h2 className="font-bold text-sm">SMS Credits</h2>
                  <div className="text-3xl font-bold">{vendor?.sms_credits || 0} <span className="text-sm font-normal ax-muted">credits left</span></div>
                  <button onClick={async () => { await vendorApi.buySmsCredits(500); await refreshProfile(); setMsg('Added 500 SMS credits!'); }} className="ax-btn ax-btn-primary text-xs">Buy 500 SMS Credits (₹125 from Wallet)</button>
                </div>
                <div className="ax-card space-y-3">
                  <h2 className="font-bold text-sm">Software Licence Renewal</h2>
                  <div className="text-sm ax-muted">Valid till: <strong>{vendor?.shop_licence_expires_at ? new Date(vendor.shop_licence_expires_at).toLocaleDateString() : 'Not set'}</strong></div>
                  <button onClick={async () => { await vendorApi.renewLicence(12); await refreshProfile(); setMsg('Licence renewed for 12 months!'); }} className="ax-btn ax-btn-primary text-xs">Renew for 12 Months (₹999 from Wallet)</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
