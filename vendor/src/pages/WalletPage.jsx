import React, { useEffect, useState } from 'react';
import { vendorApi } from '@/api/vendorApi';
import { useVendorAuth } from '@/context/VendorAuthContext';
import { Wallet, AlertTriangle, Plus, Loader2 } from 'lucide-react';

export default function WalletPage() {
  const { vendor, refreshProfile } = useVendorAuth();
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState(2000);
  const [processing, setProcessing] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try { setTxs(await vendorApi.listTransactions()); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleTopup = async (e) => {
    e.preventDefault();
    setError(''); setMsg(''); setProcessing(true);
    try {
      const order = await vendorApi.createWalletOrder(Number(amount));
      if (!window.Razorpay) {
        throw new Error('Razorpay checkout script not loaded. Please check your internet connection.');
      }
      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount_paise,
        currency: order.currency,
        name: 'RK Printers Vendor Wallet',
        description: `Wallet top-up ₹${order.amount}`,
        order_id: order.razorpay_order_id,
        prefill: { name: vendor?.owner_name, email: vendor?.email, contact: vendor?.phone },
        handler: async (resp) => {
          try {
            await vendorApi.verifyWalletPayment({
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
              amount: order.amount,
            });
            setMsg(`₹${order.amount} added to your wallet!`);
            await refreshProfile();
            await load();
          } catch (err) {
            setError(err.message);
          }
        },
        modal: {
          ondismiss: async () => {
            await vendorApi.markWalletPaymentFailed({
              razorpay_order_id: order.razorpay_order_id,
              reason: 'Checkout dismissed by vendor',
            }).catch(() => {});
            load();
          },
        },
        theme: { color: '#2563eb' },
      });
      rzp.on('payment.failed', async (resp) => {
        const errObj = resp?.error || {};
        await vendorApi.markWalletPaymentFailed({
          razorpay_order_id: order.razorpay_order_id,
          razorpay_payment_id: errObj?.metadata?.payment_id,
          reason: errObj.description || 'Payment failed',
        }).catch(() => {});
        setError(errObj.description || 'Payment failed.');
        load();
      });
      rzp.open();
    } catch (err) {
      setError(err.message);
    } finally { setProcessing(false); }
  };

  const isLow = Number(vendor?.wallet_balance || 0) < Number(vendor?.low_balance_threshold || 1000);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Vendor Wallet</h1>
        <p className="text-sm ax-muted">Instant wallet top-up exclusively via Razorpay. View your complete debit/credit ledger.</p>
      </div>

      {isLow && (
        <div className="ax-card flex items-center gap-2 text-sm font-semibold" style={{ background: 'var(--color-background-red)', color: 'var(--color-text-red)' }}>
          <AlertTriangle className="w-5 h-5" /> Low Balance Alert: Your wallet is below ₹{vendor?.low_balance_threshold}. Please recharge to place orders seamlessly.
        </div>
      )}

      {msg && <div className="p-3 rounded-lg text-xs ax-badge-green">{msg}</div>}
      {error && <div className="p-3 rounded-lg text-xs ax-badge-red">{error}</div>}

      <div className="grid md:grid-cols-2 gap-5">
        <div className="ax-card flex flex-col justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold ax-muted"><Wallet className="w-4 h-4" /> Available Balance</div>
          <div className="text-4xl font-bold my-4">₹{Number(vendor?.wallet_balance || 0).toLocaleString('en-IN')}</div>
          <div className="text-xs ax-muted">Low-balance threshold: ₹{Number(vendor?.low_balance_threshold || 1000).toLocaleString('en-IN')}</div>
        </div>

        <form onSubmit={handleTopup} className="ax-card space-y-4">
          <h2 className="font-bold text-sm">Add Money (Razorpay Only)</h2>
          <div className="flex flex-wrap gap-2">
            {[1000, 2000, 5000, 10000].map((v) => (
              <button type="button" key={v} onClick={() => setAmount(v)} className={`ax-btn text-xs py-1.5 px-3 ${Number(amount) === v ? 'ax-btn-primary' : 'ax-btn-secondary'}`}>
                ₹{v}
              </button>
            ))}
          </div>
          <div>
            <label className="ax-label">Custom Amount (Min ₹100)</label>
            <input className="ax-input" type="number" min="100" required value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <button className="ax-btn ax-btn-primary w-full py-2.5" disabled={processing}>
            {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Add ₹{amount} via Razorpay</>}
          </button>
        </form>
      </div>

      <div className="ax-surface overflow-x-auto">
        <div className="px-5 py-3.5 font-bold text-sm" style={{ borderBottom: '1px solid var(--color-border)' }}>Transaction Ledger</div>
        {loading ? <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin ax-muted" /></div> : (
          <table className="ax-table">
            <thead>
              <tr><th>TX Code</th><th>Date</th><th>Type</th><th>Amount</th><th>Balance After</th><th>Razorpay ID</th><th>Status</th><th>Description</th></tr>
            </thead>
            <tbody>
              {txs.length === 0 ? <tr><td colSpan={8} className="text-center py-8 ax-muted">No wallet transactions yet.</td></tr> : txs.map((t) => (
                <tr key={t.id}>
                  <td className="font-mono text-xs">{t.tx_code}</td>
                  <td className="text-xs ax-muted">{new Date(t.createdAt).toLocaleString()}</td>
                  <td><span className={`ax-badge ${t.type === 'DEBIT' ? 'ax-badge-red' : 'ax-badge-green'}`}>{t.type}</span></td>
                  <td className="font-semibold">₹{Number(t.amount).toLocaleString('en-IN')}</td>
                  <td className="text-xs">₹{Number(t.balance_after).toLocaleString('en-IN')}</td>
                  <td className="font-mono text-[11px] ax-muted">
                    {t.razorpay_payment_id || t.razorpay_order_id ? (
                      <>
                        {t.razorpay_order_id && <div>Ord: {t.razorpay_order_id}</div>}
                        {t.razorpay_payment_id && <div>Pay: {t.razorpay_payment_id}</div>}
                      </>
                    ) : '—'}
                  </td>
                  <td>
                    <span className={`ax-badge ${t.status === 'FAILED' ? 'ax-badge-red' : t.status === 'PENDING' ? 'ax-badge-yellow' : 'ax-badge-green'}`}>
                      {t.status || 'SUCCESS'}
                    </span>
                  </td>
                  <td className="text-xs ax-muted">{t.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
