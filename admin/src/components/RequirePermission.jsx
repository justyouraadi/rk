import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { hasPermission } from '@/lib/rbac';

export default function RequirePermission({ module, children }) {
    const { user } = useAuth();

    if (hasPermission(user, module)) {
        return children;
    }

    return (
        <div className="min-h-[60vh] flex items-center justify-center p-6">
            <div className="bg-white border border-black/8 rounded-2xl max-w-md w-full p-8 text-center space-y-4 shadow-sm">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-red-50 text-rk-red grid place-items-center">
                    <ShieldAlert className="w-6 h-6" />
                </div>
                <h1 className="font-heading font-bold text-xl text-ink">Access Restricted</h1>
                <p className="text-sm text-ink-soft">
                    Your account does not have permission to view the <strong className="capitalize">{module}</strong> module. Contact your Super Admin to request access.
                </p>
                <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rk-red text-white text-sm font-semibold hover:opacity-90 transition"
                >
                    <ArrowLeft className="w-4 h-4" /> Back to Dashboard
                </Link>
            </div>
        </div>
    );
}
