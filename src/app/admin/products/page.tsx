"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatINR } from "@/lib/utils";
import { Plus, Edit2, Archive, Check, X, RefreshCw, AlertCircle } from "lucide-react";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  // New product form
  const [newProduct, setNewProduct] = useState({
    title: "",
    categoryId: "",
    priceRupees: "",
    shortDescription: "",
    description: "",
    initialStock: "15",
    isBestseller: false,
    isNew: true,
    isMadeToOrder: false,
    imageUrl: "/products/forever-rose-bouquet.svg",
  });

  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products");
      const data = await res.json();
      if (data.success) {
        setProducts(data.products);
        // Extract unique categories
        const cats = Array.from(
          new Map(data.products.map((p: any) => [p.category.id, p.category])).values()
        ) as any[];
        setCategories(cats);
        if (cats.length > 0 && !newProduct.categoryId) {
          setNewProduct((prev) => ({ ...prev, categoryId: cats[0].id }));
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProduct),
      });
      const data = await res.json();
      if (data.success) {
        setShowAddModal(false);
        setStatusMessage(`"${newProduct.title}" added to boutique atelier.`);
        setTimeout(() => setStatusMessage(""), 3000);
        await fetchProducts();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleArchive = async (productId: string, currentArchived: boolean) => {
    try {
      await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: productId, isArchived: !currentArchived }),
      });
      await fetchProducts();
    } catch (e) {
      console.error(e);
    }
  };

  const handleQuickPriceChange = async (productId: string, newRupees: string) => {
    const val = Number(newRupees);
    if (isNaN(val) || val <= 0) return;
    try {
      await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: productId, pricePaise: Math.round(val * 100) }),
      });
      await fetchProducts();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-brand-border gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
              Catalogue Management
            </span>
            <h1 className="font-serif text-3xl text-charcoal mt-1">Creations &amp; Pieces</h1>
            <p className="text-xs text-charcoal-muted mt-0.5">
              Add new designs, adjust prices in INR, modify variants, and monitor live inventory.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-brand-red hover:bg-brand-red-hover text-cream text-xs uppercase tracking-wider font-sans font-medium rounded-md transition-colors flex items-center space-x-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Creation</span>
            </button>
            <button
              type="button"
              onClick={fetchProducts}
              className="p-2 border border-brand-border rounded-md hover:bg-brand-neutral text-charcoal"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {statusMessage && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-xs flex items-center space-x-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Table of Products */}
        <div className="bg-white rounded-xl border border-brand-border overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] uppercase tracking-wider text-charcoal-muted bg-brand-neutral/40 border-b border-brand-border">
                <tr>
                  <th className="py-3 px-4">Piece</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Price (INR)</th>
                  <th className="py-3 px-4">Total Stock</th>
                  <th className="py-3 px-4">Variants</th>
                  <th className="py-3 px-4">Status Badges</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border-subtle">
                {products.map((p) => {
                  const primaryImg = p.images?.[0]?.url || "/products/forever-rose-bouquet.svg";
                  const totalStock = p.inventory?.stockQuantity ?? p.variants?.reduce((sum: number, v: any) => sum + v.stock, 0) ?? 0;

                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-brand-neutral/20 transition-colors ${
                        p.isArchived ? "opacity-50 bg-gray-50" : ""
                      }`}
                    >
                      <td className="py-3.5 px-4 flex items-center space-x-3">
                        <div className="relative w-12 h-12 rounded bg-brand-neutral overflow-hidden shrink-0 border border-brand-border">
                          <Image src={primaryImg} alt={p.title} fill sizes="48px" className="object-cover" />
                        </div>
                        <div>
                          <Link href={`/product/${p.slug}`} target="_blank" className="font-serif text-sm text-charcoal hover:text-brand-red font-medium">
                            {p.title}
                          </Link>
                          <span className="block text-[10px] text-charcoal-light font-mono">
                            /{p.slug}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-charcoal font-medium">
                        {p.category?.name}
                      </td>
                      <td className="py-3.5 px-4 font-sans font-semibold text-charcoal">
                        <input
                          type="number"
                          defaultValue={p.pricePaise / 100}
                          onBlur={(e) => handleQuickPriceChange(p.id, e.target.value)}
                          className="w-20 px-2 py-1 border border-brand-border rounded text-xs focus:outline-none focus:border-charcoal bg-transparent font-medium"
                          title="Click to change price directly"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`font-semibold ${
                            totalStock <= 5 ? "text-rose-700" : "text-charcoal"
                          }`}
                        >
                          {totalStock} units
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-charcoal-muted">
                        {p.variants?.length || 0} options
                      </td>
                      <td className="py-3.5 px-4 space-x-1">
                        {p.isBestseller && (
                          <span className="px-2 py-0.5 text-[9px] uppercase tracking-wider bg-brand-red text-cream rounded-full">
                            Bestseller
                          </span>
                        )}
                        {p.isNew && (
                          <span className="px-2 py-0.5 text-[9px] uppercase tracking-wider bg-charcoal text-cream rounded-full">
                            New
                          </span>
                        )}
                        {p.isMadeToOrder && (
                          <span className="px-2 py-0.5 text-[9px] uppercase tracking-wider bg-brand-neutral border text-charcoal rounded-full">
                            Custom
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleToggleArchive(p.id, p.isArchived)}
                          className={`px-2.5 py-1 text-[11px] rounded border transition-colors ${
                            p.isArchived
                              ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                              : "text-charcoal-muted hover:text-brand-red border-brand-border"
                          }`}
                        >
                          {p.isArchived ? "Activate" : "Archive"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Product Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-charcoal/40 backdrop-blur-xs" onClick={() => setShowAddModal(false)} />
            <div className="relative w-full max-w-lg bg-white rounded-2xl border border-brand-border shadow-2xl z-10 p-6 sm:p-8 space-y-6 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-brand-border pb-4">
                <h2 className="font-serif text-2xl text-charcoal">Add New Creation</h2>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="p-1 text-charcoal-light hover:text-brand-red"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateProduct} className="space-y-4 text-xs font-sans">
                <div>
                  <label className="block text-charcoal font-medium mb-1">Creation Title *</label>
                  <input
                    type="text"
                    required
                    value={newProduct.title}
                    onChange={(e) => setNewProduct({ ...newProduct, title: e.target.value })}
                    placeholder="e.g. Lavender Blossom Posy"
                    className="w-full px-3 py-2 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-charcoal font-medium mb-1">Category *</label>
                    <select
                      value={newProduct.categoryId}
                      onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })}
                      className="w-full px-3 py-2 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-charcoal font-medium mb-1">Price (₹ INR) *</label>
                    <input
                      type="number"
                      required
                      value={newProduct.priceRupees}
                      onChange={(e) => setNewProduct({ ...newProduct, priceRupees: e.target.value })}
                      placeholder="e.g. 749"
                      className="w-full px-3 py-2 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-charcoal font-medium mb-1">Short Editorial Description</label>
                  <input
                    type="text"
                    value={newProduct.shortDescription}
                    onChange={(e) => setNewProduct({ ...newProduct, shortDescription: e.target.value })}
                    placeholder="A delicate arrangement of crochet wildflowers..."
                    className="w-full px-3 py-2 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                  />
                </div>

                <div>
                  <label className="block text-charcoal font-medium mb-1">Full Artisan Description</label>
                  <textarea
                    rows={3}
                    value={newProduct.description}
                    onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                    placeholder="Handcrafted details, stitch technique, inspiration..."
                    className="w-full px-3 py-2 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal resize-none font-serif text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-charcoal font-medium mb-1">Initial Stock Count</label>
                    <input
                      type="number"
                      value={newProduct.initialStock}
                      onChange={(e) => setNewProduct({ ...newProduct, initialStock: e.target.value })}
                      className="w-full px-3 py-2 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    />
                  </div>

                  <div>
                    <label className="block text-charcoal font-medium mb-1">Image Asset</label>
                    <select
                      value={newProduct.imageUrl}
                      onChange={(e) => setNewProduct({ ...newProduct, imageUrl: e.target.value })}
                      className="w-full px-3 py-2 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal"
                    >
                      <option value="/products/forever-rose-bouquet.svg">Forever Rose Motif</option>
                      <option value="/products/pastel-mixed-bouquet.svg">Pastel Bouquet Motif</option>
                      <option value="/products/individually-wrapped-flower.svg">Single Flower Stem</option>
                      <option value="/products/mini-animal-plushie.svg">Amigurumi Bear Motif</option>
                      <option value="/products/secret-santa-gift-box.svg">Gift Box Motif</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center space-x-6 pt-2">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newProduct.isBestseller}
                      onChange={(e) => setNewProduct({ ...newProduct, isBestseller: e.target.checked })}
                      className="rounded text-brand-red focus:ring-brand-red"
                    />
                    <span>Bestseller</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newProduct.isMadeToOrder}
                      onChange={(e) => setNewProduct({ ...newProduct, isMadeToOrder: e.target.checked })}
                      className="rounded text-brand-red focus:ring-brand-red"
                    />
                    <span>Made to Order</span>
                  </label>
                </div>

                <div className="pt-4 border-t border-brand-border flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 border border-brand-border rounded-md text-charcoal hover:bg-brand-neutral"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-brand-red hover:bg-brand-red-hover text-cream uppercase tracking-wider rounded-md font-medium"
                  >
                    Save Creation
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

