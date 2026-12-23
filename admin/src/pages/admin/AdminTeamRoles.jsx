import React, { useEffect, useState } from 'react';
import { API_BASE_URL, handleAdminUnauthorized } from '@/api/apiClient';
import { useAuth } from '@/lib/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { RBAC_MODULES, ROLE_PRESETS, getRoleDisplayLabel } from '@/lib/rbac';
import { ShieldCheck, Plus, Pencil, Trash2, KeyRound, Loader2, X, CheckCircle2, Ban } from 'lucide-react';

function authHeaders() {
    const token = localStorage.getItem('rk_admin_token') || localStorage.getItem('token') || localStorage.getItem('rk_token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
}

async function adminReq(path, options = {}) {
    const url = `${API_BASE_URL}/admins${path}`;
    const res = await fetch(url, { ...options, headers: { ...authHeaders(), ...(options.headers || {}) } });
    const json = await res.json().catch(() => ({}));
    if (res.status === 401) {
        handleAdminUnauthorized(url);
        throw new Error('Session expired');
    }
    if (!res.ok || json.success === false) {
        throw new Error(json.message || 'Request failed');
    }
    return json.data;
}

const EMPTY_FORM = {
    name: '',
    email: '',
    phone: '',
    password: '',
    preset: 'SALES_EXECUTIVE',
    role: 'MEMBER',
    role_label: 'Sales Executive',
    permissions: ['overview', 'sales'],
    status: true,
};

export default function AdminTeamRoles() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [resetTarget, setResetTarget] = useState(null);
    const [newPassword, setNewPassword] = useState('');

    const load = async () => {
        setLoading(true);
        try {
            const res = await adminReq('?limit=100');
            const list = Array.isArray(res) ? res : (res?.admins || res?.items || []);
            setAdmins(list);
        } catch (err) {
            toast({ title: 'Failed to load team', description: err.message, variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const applyPreset = (presetId) => {
        const p = ROLE_PRESETS.find((r) => r.id === presetId);
        if (!p) return;
        setForm((f) => ({
            ...f,
            preset: presetId,
            role: p.baseRole,
            role_label: p.label,
            permissions: p.baseRole === 'SUPER_ADMIN' ? ['*'] : [...p.permissions],
        }));
    };

    const togglePerm = (key) => {
        setForm((f) => {
            if (f.role === 'SUPER_ADMIN') return f;
            const has = f.permissions.includes(key);
            const next = has ? f.permissions.filter((k) => k !== key) : [...f.permissions, key];
            return { ...f, preset: 'CUSTOM', permissions: next };
        });
    };

    const openAdd = () => {
        setEditing(null);
        setForm(EMPTY_FORM);
        setShowModal(true);
    };

    const openEdit = (a) => {
        setEditing(a);
        const perms = a.role === 'SUPER_ADMIN'
            ? ['*']
            : Array.isArray(a.settings?.permissions)
                ? a.settings.permissions
                : (a.role === 'ADMIN' ? ['overview', 'sales', 'catalogue', 'operations', 'content', 'vendors', 'settings'] : ['overview']);
        setForm({
            name: a.name || '',
            email: a.email || '',
            phone: a.phone || '',
            password: '',
            preset: 'CUSTOM',
            role: a.role || 'MEMBER',
            role_label: getRoleDisplayLabel(a),
            permissions: perms,
            status: a.status !== false,
        });
        setShowModal(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                name: form.name.trim(),
                phone: form.phone.trim() || null,
                role: form.role,
                role_label: form.role_label.trim() || form.role,
                permissions: form.role === 'SUPER_ADMIN' ? ['*'] : form.permissions,
                status: form.status,
            };
            if (editing) {
                await adminReq(`/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
                toast({ title: 'Team member updated' });
            } else {
                await adminReq('', {
                    method: 'POST',
                    body: JSON.stringify({ ...payload, email: form.email.trim(), password: form.password }),
                });
                toast({ title: 'Team member created' });
            }
            setShowModal(false);
            await load();
        } catch (err) {
            toast({ title: 'Save failed', description: err.message, variant: 'destructive' });
        } finally {
            setSaving(false);
        }
    };

    const toggleActive = async (a) => {
        if (a.id === user?.id) return;
        try {
            await adminReq(`/${a.id}`, { method: 'PUT', body: JSON.stringify({ status: !a.status }) });
            toast({ title: !a.status ? 'Account activated' : 'Account deactivated' });
            load();
        } catch (err) {
            toast({ title: 'Failed', description: err.message, variant: 'destructive' });
        }
    };

    const handleDelete = async (a) => {
        if (a.id === user?.id) return;
        if (!window.confirm(`Delete admin account "${a.name || a.email}"?`)) return;
        try {
            await adminReq(`/${a.id}`, { method: 'DELETE' });
            toast({ title: 'Account deleted' });
            load();
        } catch (err) {
            toast({ title: 'Delete failed', description: err.message, variant: 'destructive' });
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (!resetTarget || !newPassword) return;
        try {
            await adminReq(`/${resetTarget.id}/reset-password`, {
                method: 'POST',
                body: JSON.stringify({ newPassword }),
            });
            toast({ title: 'Password reset successfully' });
            setResetTarget(null);
            setNewPassword('');
        } catch (err) {
            toast({ title: 'Reset failed', description: err.message, variant: 'destructive' });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="font-heading font-extrabold text-2xl text-ink">Team & Role Access (RBAC)</h1>
                    <p className="text-sm text-ink-soft">Control which admin modules each team member can access.</p>
                </div>
                <button onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-lg bg-rk-red text-white px-4 py-2 text-sm font-semibold">
                    <Plus className="w-4 h-4" /> Add Team Member
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-black/8 overflow-x-auto">
                {loading ? (
                    <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-rk-red" /></div>
                ) : (
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-left text-xs uppercase text-ink-soft">
                            <tr>
                                <th className="p-3">Member</th>
                                <th className="p-3">Role</th>
                                <th className="p-3">Module Permissions</th>
                                <th className="p-3">Status</th>
                                <th className="p-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-black/5">
                            {admins.map((a) => {
                                const isSelf = a.id === user?.id;
                                const perms = a.role === 'SUPER_ADMIN'
                                    ? ['ALL MODULES']
                                    : Array.isArray(a.settings?.permissions)
                                        ? a.settings.permissions
                                        : (a.role === 'ADMIN' ? ['overview', 'sales', 'catalogue', 'operations', 'content', 'vendors', 'settings'] : []);
                                return (
                                    <tr key={a.id} className="hover:bg-muted/20">
                                        <td className="p-3">
                                            <p className="font-bold text-ink">{a.name || '—'} {isSelf && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rk-red/10 text-rk-red ml-1">You</span>}</p>
                                            <p className="text-xs text-ink-soft">{a.email}{a.phone ? ` · ${a.phone}` : ''}</p>
                                        </td>
                                        <td className="p-3">
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-ink">
                                                <ShieldCheck className="w-3.5 h-3.5 text-rk-red" /> {getRoleDisplayLabel(a)}
                                            </span>
                                            <div className="text-[10px] text-ink-soft mt-0.5">{a.role}</div>
                                        </td>
                                        <td className="p-3">
                                            <div className="flex flex-wrap gap-1 max-w-md">
                                                {perms.map((p) => (
                                                    <span key={p} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold uppercase">
                                                        {p}
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="p-3">
                                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${a.status ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                                {a.status ? 'ACTIVE' : 'INACTIVE'}
                                            </span>
                                        </td>
                                        <td className="p-3">
                                            <div className="flex justify-end gap-1">
                                                <button onClick={() => openEdit(a)} className="p-1.5 rounded hover:bg-muted" title="Edit Role & Permissions">
                                                    <Pencil className="w-4 h-4 text-ink-soft" />
                                                </button>
                                                <button onClick={() => { setResetTarget(a); setNewPassword(''); }} className="p-1.5 rounded hover:bg-muted" title="Reset Password">
                                                    <KeyRound className="w-4 h-4 text-ink-soft" />
                                                </button>
                                                {!isSelf && (
                                                    <>
                                                        <button onClick={() => toggleActive(a)} className="p-1.5 rounded hover:bg-muted" title={a.status ? 'Deactivate' : 'Activate'}>
                                                            {a.status ? <Ban className="w-4 h-4 text-amber-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                                                        </button>
                                                        <button onClick={() => handleDelete(a)} className="p-1.5 rounded hover:bg-red-50" title="Delete">
                                                            <Trash2 className="w-4 h-4 text-red-500" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
                    <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between border-b pb-3">
                            <h2 className="font-heading font-bold text-lg">{editing ? 'Edit Role & Permissions' : 'Add Team Member'}</h2>
                            <button type="button" onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3 text-sm">
                            <div><label className="text-xs font-semibold text-ink-soft">Full Name *</label><input className="rk-input mt-1" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                            <div><label className="text-xs font-semibold text-ink-soft">Phone</label><input className="rk-input mt-1" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                            {!editing && (
                                <>
                                    <div><label className="text-xs font-semibold text-ink-soft">Email *</label><input type="email" className="rk-input mt-1" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                                    <div><label className="text-xs font-semibold text-ink-soft">Password *</label><input type="text" className="rk-input mt-1" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
                                </>
                            )}
                            <div>
                                <label className="text-xs font-semibold text-ink-soft">Role Preset</label>
                                <select className="rk-input mt-1" value={form.preset} onChange={(e) => applyPreset(e.target.value)}>
                                    {ROLE_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                                </select>
                            </div>
                            <div><label className="text-xs font-semibold text-ink-soft">Display Role Title</label><input className="rk-input mt-1" value={form.role_label} onChange={(e) => setForm({ ...form, role_label: e.target.value })} /></div>
                        </div>

                        <div className="border-t pt-3 space-y-2">
                            <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">Module Access Permissions</p>
                            {form.role === 'SUPER_ADMIN' ? (
                                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-medium">
                                    Super Admin automatically has unrestricted access to all modules including Team & Roles.
                                </div>
                            ) : (
                                <div className="grid sm:grid-cols-2 gap-2">
                                    {RBAC_MODULES.filter((m) => m.key !== 'team').map((m) => {
                                        const checked = form.permissions.includes(m.key);
                                        return (
                                            <label key={m.key} className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${checked ? 'border-rk-red bg-rk-red/5' : 'border-black/10 hover:bg-muted/30'}`}>
                                                <input type="checkbox" className="mt-0.5 accent-rk-red" checked={checked} onChange={() => togglePerm(m.key)} />
                                                <div>
                                                    <div className="text-xs font-bold text-ink">{m.label}</div>
                                                    <div className="text-[10px] text-ink-soft">{m.description}</div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-2 pt-2 border-t">
                            <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg text-sm font-semibold">Cancel</button>
                            <button type="submit" disabled={saving} className="px-5 py-2 bg-rk-red text-white rounded-lg text-sm font-semibold disabled:opacity-50">
                                {saving ? 'Saving...' : (editing ? 'Save Permissions' : 'Create Member')}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {resetTarget && (
                <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
                    <form onSubmit={handleResetPassword} className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
                        <h3 className="font-heading font-bold text-lg">Reset Password</h3>
                        <p className="text-xs text-ink-soft">Set a new password for <strong>{resetTarget.name || resetTarget.email}</strong>.</p>
                        <input type="text" required minLength={6} placeholder="New password" className="rk-input w-full" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setResetTarget(null)} className="px-4 py-2 border rounded-lg text-sm font-semibold">Cancel</button>
                            <button type="submit" className="px-4 py-2 bg-rk-red text-white rounded-lg text-sm font-semibold">Reset</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
