export const RBAC_MODULES = [
    { key: 'overview', label: 'Dashboard / Overview', description: 'Analytics, KPIs & summary charts' },
    { key: 'sales', label: 'Sales', description: 'Leads, Customers, Quotations & Orders' },
    { key: 'catalogue', label: 'Catalogue', description: 'Industries, Categories, Products, Services, Imports & Media' },
    { key: 'operations', label: 'Operations', description: 'Inventory, Payments & Delivery' },
    { key: 'content', label: 'Content', description: 'Portfolio, Reviews, Offers & Blog' },
    { key: 'vendors', label: 'Vendor Hub', description: 'Vendors, KYC, Rates, Orders, Wallet, Complaints & Reports' },
    { key: 'settings', label: 'Settings', description: 'System configuration & integrations' },
    { key: 'team', label: 'Team & Roles', description: 'Manage admin accounts & RBAC permissions (Super Admin)' },
];

export const ROLE_PRESETS = [
    {
        id: 'SUPER_ADMIN',
        label: 'Super Admin',
        baseRole: 'SUPER_ADMIN',
        permissions: ['*'],
    },
    {
        id: 'ADMIN',
        label: 'Admin (Manager)',
        baseRole: 'ADMIN',
        permissions: ['overview', 'sales', 'catalogue', 'operations', 'content', 'vendors', 'settings'],
    },
    {
        id: 'SALES_EXECUTIVE',
        label: 'Sales Executive',
        baseRole: 'MEMBER',
        permissions: ['overview', 'sales'],
    },
    {
        id: 'CATALOGUE_EDITOR',
        label: 'Catalogue & Content Editor',
        baseRole: 'MEMBER',
        permissions: ['overview', 'catalogue', 'content'],
    },
    {
        id: 'ACCOUNTANT',
        label: 'Accountant / Billing',
        baseRole: 'MEMBER',
        permissions: ['overview', 'sales', 'operations'],
    },
    {
        id: 'VENDOR_MANAGER',
        label: 'Vendor Manager',
        baseRole: 'MEMBER',
        permissions: ['overview', 'vendors'],
    },
    {
        id: 'CUSTOM',
        label: 'Custom Permissions',
        baseRole: 'MEMBER',
        permissions: ['overview'],
    },
];

export function hasPermission(user, moduleKey) {
    if (!user) return false;
    if (!moduleKey) return true;
    const role = user.role;
    if (role === 'SUPER_ADMIN') return true;
    if (role === 'ADMIN') {
        if (moduleKey === 'team') return false;
        const explicit = user.settings?.permissions;
        if (Array.isArray(explicit) && explicit.length > 0) {
            return explicit.includes('*') || explicit.includes(moduleKey);
        }
        return true;
    }
    const perms = Array.isArray(user.settings?.permissions) ? user.settings.permissions : [];
    return perms.includes('*') || perms.includes(moduleKey);
}

export function getRoleDisplayLabel(user) {
    if (!user) return 'Staff';
    if (user.settings?.role_label) return user.settings.role_label;
    if (user.role === 'SUPER_ADMIN') return 'Super Admin';
    if (user.role === 'ADMIN') return 'Admin';
    return 'Staff Member';
}
