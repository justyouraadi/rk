import React from "react";
import AdminCrud from "@/components/AdminCrud";

const CATS = ["PAPER", "INK", "FLEX", "VINYL", "PACKAGING", "TSHIRT", "CAP", "BAG", "STICKER", "OTHER"];

export default function AdminInventory() {
    return <AdminCrud config={{
        entity: "InventoryItem", title: "Inventory", subtitle: "Stock & material management",
        columns: [
            { key: "name", label: "Item", render: i => <span className="font-semibold text-ink">{i.name}</span> },
            { key: "category", label: "Category", render: i => <span className="text-xs rounded-full bg-muted px-2 py-0.5">{i.category}</span> },
            {
                key: "current_stock", label: "Stock", render: i => {
                    const out = Number(i.current_stock) <= 0;
                    const low = !out && Number(i.current_stock) <= Number(i.minimum_stock || 0);
                    return (
                        <span className="inline-flex items-center gap-2">
                            <span className={out ? "text-red-600 font-bold" : low ? "text-amber-600 font-bold" : "text-ink"}>
                                {i.current_stock} {i.unit || ""}
                            </span>
                            {out && <span className="text-[10px] font-bold rounded-full bg-red-100 text-red-700 px-2 py-0.5">OUT OF STOCK</span>}
                            {low && <span className="text-[10px] font-bold rounded-full bg-amber-100 text-amber-700 px-2 py-0.5">LOW STOCK</span>}
                        </span>
                    );
                }
            },
            { key: "minimum_stock", label: "Min" },
            { key: "supplier", label: "Supplier" },
            { key: "purchase_cost", label: "Cost" },
        ],
        filters: [
            {
                key: "stock_status",
                label: "All Stock Status",
                options: [
                    { value: "low_or_out", label: "Getting Out of Stock / Out", predicate: i => Number(i.current_stock) <= Number(i.minimum_stock || 0) },
                    { value: "low", label: "Low Stock (Above 0)", predicate: i => Number(i.current_stock) > 0 && Number(i.current_stock) <= Number(i.minimum_stock || 0) },
                    { value: "out", label: "Out of Stock (0)", predicate: i => Number(i.current_stock) <= 0 },
                    { value: "in_stock", label: "In Stock", predicate: i => Number(i.current_stock) > Number(i.minimum_stock || 0) },
                ],
            },
        ],
        formFields: [
            { key: "name", label: "Item Name", required: true },
            { key: "category", label: "Category", type: "select", options: CATS, required: true },
            { key: "current_stock", label: "Current Stock", type: "number", required: true },
            { key: "minimum_stock", label: "Minimum Stock", type: "number" },
            { key: "unit", label: "Unit (pcs, kg, sheet)" },
            { key: "supplier", label: "Supplier" },
            { key: "purchase_cost", label: "Purchase Cost (₹)", type: "number" },
        ],
        defaults: { category: "PAPER", current_stock: 0, minimum_stock: 0, unit: "pcs", purchase_cost: 0 },
    }} />;
}