import React from "react";
import { BRAND } from "@/lib/brand";

export default function AuthLayout({ title, subtitle, footer, children }) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4 py-10">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-rk-red text-white font-heading font-extrabold text-xl shadow-lg shadow-rk-red/25 mb-4">
                        RK
                    </div>
                    <p className="text-[11px] font-bold tracking-[0.2em] text-rk-red uppercase mb-1">
                        {BRAND.name} • Admin Panel
                    </p>
                    <h1 className="font-heading text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
                    {subtitle && <p className="text-sm text-ink-soft mt-1.5">{subtitle}</p>}
                </div>
                <div className="bg-white rounded-2xl shadow-sm border border-black/8 p-8">
                    {children}
                </div>
                {footer && (
                    <p className="text-center text-xs text-ink-soft mt-6">{footer}</p>
                )}
            </div>
        </div>
    );
}
