import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { vendorApi } from '@/api/vendorApi';
import { Badge, Banner, Button, Card, Divider, Spinner } from '@astryxdesign/core';
import {
  Wallet, ShoppingBag, Trophy, Activity, Bell,
  PlusCircle, FileSpreadsheet, ArrowRight
} from 'lucide-react';

export default function DashboardPage() {
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    vendorApi.getDashboard().then(setData).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-20 flex justify-center"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm ax-muted">
            Welcome back, {data?.vendor?.owner_name} · {data?.vendor?.vendor_code}
          </p>
        </div>
        <div className="flex gap-2">
          <Button label="Rate List" variant="secondary" icon={<FileSpreadsheet className="w-4 h-4" />} onClick={() => nav('/rates')} />
          <Button label="New Order" variant="primary" icon={<PlusCircle className="w-4 h-4" />} onClick={() => nav('/add-order')} />
        </div>
      </div>

      {data?.low_balance && (
        <Banner
          status="error"
          title="Low Wallet Balance"
          description={`Balance is ₹${Number(data.wallet_balance).toLocaleString('en-IN')}, below your threshold of ₹${Number(data.low_balance_threshold).toLocaleString('en-IN')}.`}
          endContent={<Button label="Add Money" variant="primary" onClick={() => nav('/wallet')} />}
        />
      )}

      {/* KPI Grid using Astryx <Card> */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding={5}>
          <div className="space-y-2">
            <div className="flex items-center justify-between ax-muted text-xs font-semibold">
              <span>Wallet Balance</span><Wallet className="w-4 h-4" />
            </div>
            <div className="text-2xl font-bold">₹{Number(data?.wallet_balance || 0).toLocaleString('en-IN')}</div>
            <Link to="/wallet" className="text-xs font-semibold inline-flex items-center gap-1 hover:underline" style={{ color: 'var(--color-accent)' }}>
              Top up via Razorpay <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </Card>

        <Card padding={5}>
          <div className="space-y-2">
            <div className="flex items-center justify-between ax-muted text-xs font-semibold">
              <span>Monthly Orders</span><ShoppingBag className="w-4 h-4" />
            </div>
            <div className="text-2xl font-bold">{data?.monthly_summary?.orders_count || 0}</div>
            <div className="text-xs ax-muted">₹{Number(data?.monthly_summary?.total_amount || 0).toLocaleString('en-IN')} this month · {data?.monthly_summary?.active_orders || 0} active</div>
          </div>
        </Card>

        <Card padding={5}>
          <div className="space-y-2">
            <div className="flex items-center justify-between ax-muted text-xs font-semibold">
              <span>City / State Rank</span><Trophy className="w-4 h-4" />
            </div>
            <div className="text-2xl font-bold">#{data?.ranking?.city_rank || 1} <span className="text-sm font-normal ax-muted">/ #{data?.ranking?.state_rank || 1}</span></div>
            <div className="text-xs ax-muted">{data?.ranking?.city} · {data?.ranking?.state}</div>
          </div>
        </Card>

        <Card padding={5}>
          <div className="space-y-2">
            <div className="flex items-center justify-between ax-muted text-xs font-semibold">
              <span>Activity Level</span><Activity className="w-4 h-4" />
            </div>
            <div className="text-2xl font-bold">{data?.activity_level || 'New'}</div>
            <div className="flex items-center gap-2 text-xs ax-muted">
              Tier: <Badge variant="info" label={data?.vendor?.tier || 'SILVER'} />
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Orders + Announcements */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <Card padding={0}>
            <div className="px-5 py-4 flex items-center justify-between">
              <h2 className="font-bold text-sm">Recent Orders</h2>
              <Link to="/orders" className="text-xs font-semibold ax-muted hover:underline">View all</Link>
            </div>
            <Divider />
            <div className="overflow-x-auto">
              <table className="ax-table">
                <thead>
                  <tr>
                    <th>Jobsheet</th>
                    <th>Product / Party</th>
                    <th>Amount</th>
                    <th>Stage</th>
                  </tr>
                </thead>
                <tbody>
                  {(!data?.recent_orders || data.recent_orders.length === 0) ? (
                    <tr><td colSpan={4} className="text-center py-8 ax-muted">No orders yet. Place your first trade order!</td></tr>
                  ) : data.recent_orders.map((o) => (
                    <tr key={o.id}>
                      <td className="font-mono font-semibold text-xs">{o.jobsheet_no}</td>
                      <td>
                        <div className="font-semibold text-xs">{o.product_name} × {o.quantity}</div>
                        <div className="text-[11px] ax-muted">{o.party_name}</div>
                      </td>
                      <td className="font-semibold">₹{Number(o.total_amount).toLocaleString('en-IN')}</td>
                      <td><Badge variant={o.stage === 'DELIVERED' ? 'success' : 'info'} label={o.stage} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <Card padding={0}>
          <div className="px-5 py-4 flex items-center gap-2">
            <Bell className="w-4 h-4" />
            <h2 className="font-bold text-sm">Announcements</h2>
          </div>
          <Divider />
          <div className="p-4 space-y-3">
            {(!data?.announcements || data.announcements.length === 0) ? (
              <p className="text-xs ax-muted">No new announcements.</p>
            ) : data.announcements.map((a) => (
              <Card key={a.id} variant="muted" padding={3}>
                <div className="text-xs font-bold mb-1">{a.title}</div>
                <p className="text-xs ax-muted leading-relaxed">{a.message}</p>
              </Card>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
