"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatINR } from "@/lib/utils";
import {
  Plus,
  Edit2,
  Archive,
  Check,
  X,
  RefreshCw,
  Search,
  Copy,
  Eye,
  Trash2,
  FolderKanban,
  AlertTriangle,
  Globe,
  EyeOff,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export const ADMIN_PRODUCTS_RETURN_STORAGE_KEY = "pnl_admin_products_return";
const PAGE_SIZE = 20;

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  displayOrder: number;
  _count?: { products: number };
}

export interface AdminProductListItem {
  id: string;
  title: string;
  slug: string;
  pricePaise: number;
  compareAtPricePaise?: number | null;
  isBestseller: boolean;
  isFeatured: boolean;
  isNew: boolean;
  isMadeToOrder: boolean;
  productionDays: number;
  isPublished: boolean;
  isArchived: boolean;
  createdAt: string;
  category: { id: string; name: string; slug: string };
  images: { id: string; url: string; altText: string; isPrimary: boolean }[];
  variants: {
    id: string;
    name: string;
    sku: string;
    stock: number;
    reservedStock: number;
    isAvailable: boolean;
  }[];
  inventory?: { stockQuantity: number; reservedQuantity: number } | null;
  _count?: { orderItems: number };
}

export interface InitialListFilters {
  q?: string;
  vis?: string;
  cat?: string;
  fulfil?: string;
  tag?: string;
  sort?: string;
  page?: number;
}

interface AdminProductsClientProps {
  initialProducts: AdminProductListItem[];
  initialCategories: AdminCategory[];
  initialFilters?: InitialListFilters;
}

function buildListQueryString(state: {
  q: string;
  vis: string;
  cat: string;
  fulfil: string;
  tag: string;
  sort: string;
  page: number;
}) {
  const params = new URLSearchParams();
  if (state.q.trim()) params.set("q", state.q.trim());
  if (state.vis !== "all") params.set("vis", state.vis);
  if (state.cat !== "all") params.set("cat", state.cat);
  if (state.fulfil !== "all") params.set("fulfil", state.fulfil);
  if (state.tag !== "all") params.set("tag", state.tag);
  if (state.sort !== "newest") params.set("sort", state.sort);
  if (state.page > 1) params.set("page", String(state.page));
  const qs = params.toString();
  return qs ? `/admin/products?${qs}` : "/admin/products";
}

export function AdminProductsClient({
  initialProducts,
  initialCategories,
  initialFilters,
}: AdminProductsClientProps) {
  const router = useRouter();
  const [products, setProducts] = useState<AdminProductListItem[]>(() => {
    if (typeof window === "undefined") return initialProducts;
    try {
      const rawPatch = sessionStorage.getItem("pnl_admin_product_patch");
      if (rawPatch) {
        const patched = JSON.parse(rawPatch) as AdminProductListItem;
        sessionStorage.removeItem("pnl_admin_product_patch");
        if (patched?.id) {
          return initialProducts.map((item) => (item.id === patched.id ? { ...item, ...patched } : item));
        }
      }
    } catch {}
    return initialProducts;
  });

  useEffect(() => {
    setProducts((prev) => {
      let next = initialProducts;
      try {
        const rawPatch = sessionStorage.getItem("pnl_admin_product_patch");
        if (rawPatch) {
          const patched = JSON.parse(rawPatch) as AdminProductListItem;
          sessionStorage.removeItem("pnl_admin_product_patch");
          if (patched?.id) {
            next = initialProducts.map((item) => (item.id === patched.id ? { ...item, ...patched } : item));
          }
        }
      } catch {}
      return next.length > 0 ? next : prev;
    });
  }, [initialProducts]);
  const [categories, setCategories] = useState<AdminCategory[]>(initialCategories);
  const [loading, setLoading] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);

  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Search, Filters, Sort & Pagination (URL-synced)
  const [searchQuery, setSearchQuery] = useState(initialFilters?.q || "");
  const [visibilityFilter, setVisibilityFilter] = useState<string>(initialFilters?.vis || "all");
  const [categoryFilter, setCategoryFilter] = useState<string>(initialFilters?.cat || "all");
  const [fulfilmentFilter, setFulfilmentFilter] = useState<string>(initialFilters?.fulfil || "all");
  const [tagFilter, setTagFilter] = useState<string>(initialFilters?.tag || "all");
  const [sortBy, setSortBy] = useState<string>(initialFilters?.sort || "newest");
  const [currentPage, setCurrentPage] = useState<number>(Math.max(1, initialFilters?.page || 1));

  // Selection & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkModal, setBulkModal] = useState<null | "price" | "stock" | "archive">(null);
  const [bulkPriceMode, setBulkPriceMode] = useState<"adjust_price_percent" | "set_price">(
    "adjust_price_percent"
  );
  const [bulkPriceValue, setBulkPriceValue] = useState("-10");
  const [bulkStockMode, setBulkStockMode] = useState<"adjust_stock" | "set_stock">("adjust_stock");
  const [bulkStockValue, setBulkStockValue] = useState("5");

  // Single Confirm Dialog
  const [confirmAction, setConfirmAction] = useState<{
    type: "delete" | "archive";
    product: AdminProductListItem;
  } | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Category Manager Modal
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [catBusy, setCatBusy] = useState(false);
  const [editingCat, setEditingCat] = useState<{ id: string; name: string } | null>(null);

  const currentListUrl = useMemo(
    () =>
      buildListQueryString({
        q: searchQuery,
        vis: visibilityFilter,
        cat: categoryFilter,
        fulfil: fulfilmentFilter,
        tag: tagFilter,
        sort: sortBy,
        page: currentPage,
      }),
    [searchQuery, visibilityFilter, categoryFilter, fulfilmentFilter, tagFilter, sortBy, currentPage]
  );

  // Sync URL query params without triggering Next.js RSC reloads
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.pathname + window.location.search !== currentListUrl) {
      window.history.replaceState(null, "", currentListUrl);
    }
    try {
      sessionStorage.setItem(ADMIN_PRODUCTS_RETURN_STORAGE_KEY, currentListUrl);
    } catch {}
  }, [currentListUrl]);

  const notify = (msg: string, isError = false) => {
    if (isError) {
      setErrorMessage(msg);
      setStatusMessage("");
    } else {
      setStatusMessage(msg);
      setErrorMessage("");
      setTimeout(() => setStatusMessage(""), 4000);
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products");
      const data = await res.json();
      if (data.success) {
        setProducts(data.products || []);
        setCategories(data.categories || []);
      } else {
        notify(data.error || "Could not load products.", true);
      }
    } catch {
      notify("Network error loading products.", true);
    } finally {
      setLoading(false);
    }
  };

  const getProductTotalStock = (p: AdminProductListItem) => {
    if (p.variants && p.variants.length > 0) {
      return p.variants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
    }
    return p.inventory?.stockQuantity ?? 0;
  };

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const inTitle = p.title.toLowerCase().includes(q);
          const inSlug = p.slug.toLowerCase().includes(q);
          const inCat = p.category?.name?.toLowerCase().includes(q);
          const inSku = p.variants?.some(
            (v) => v.sku.toLowerCase().includes(q) || v.name.toLowerCase().includes(q)
          );
          if (!inTitle && !inSlug && !inCat && !inSku) return false;
        }
        if (visibilityFilter === "published" && (p.isArchived || !p.isPublished)) return false;
        if (visibilityFilter === "draft" && (p.isArchived || p.isPublished)) return false;
        if (visibilityFilter === "archived" && !p.isArchived) return false;

        if (categoryFilter !== "all" && p.category?.id !== categoryFilter) return false;

        if (fulfilmentFilter === "ready" && p.isMadeToOrder) return false;
        if (fulfilmentFilter === "mto" && !p.isMadeToOrder) return false;

        if (tagFilter === "bestseller" && !p.isBestseller) return false;
        if (tagFilter === "featured" && !p.isFeatured) return false;
        if (tagFilter === "new" && !p.isNew) return false;
        if (tagFilter === "low-stock" && (p.isMadeToOrder || getProductTotalStock(p) > 5)) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.pricePaise - b.pricePaise;
        if (sortBy === "price-desc") return b.pricePaise - a.pricePaise;
        if (sortBy === "stock-asc") return getProductTotalStock(a) - getProductTotalStock(b);
        if (sortBy === "stock-desc") return getProductTotalStock(b) - getProductTotalStock(a);
        if (sortBy === "title") return a.title.localeCompare(b.title);
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [
    products,
    searchQuery,
    visibilityFilter,
    categoryFilter,
    fulfilmentFilter,
    tagFilter,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const stats = useMemo(() => {
    return {
      total: products.length,
      published: products.filter((p) => !p.isArchived && p.isPublished).length,
      drafts: products.filter((p) => !p.isArchived && !p.isPublished).length,
      archived: products.filter((p) => p.isArchived).length,
      lowStock: products.filter(
        (p) => !p.isArchived && !p.isMadeToOrder && getProductTotalStock(p) <= 5
      ).length,
    };
  }, [products]);

  const allPageSelected =
    paginatedProducts.length > 0 && paginatedProducts.every((p) => selectedIds.has(p.id));

  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginatedProducts.map((p) => p.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleOpenEditAck = (productId: string) => {
    setOpeningId(productId);
    try {
      sessionStorage.setItem(ADMIN_PRODUCTS_RETURN_STORAGE_KEY, currentListUrl);
    } catch {}
  };

  const handleTogglePublish = async (p: AdminProductListItem) => {
    setActionBusyId(p.id);
    try {
      const nextPub = !p.isPublished;
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: p.id,
          isPublished: nextPub,
          ...(nextPub && p.isArchived ? { isArchived: false } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Update failed.");

      setProducts((prev) =>
        prev.map((item) =>
          item.id === p.id
            ? {
                ...item,
                isPublished: nextPub,
                isArchived: nextPub && item.isArchived ? false : item.isArchived,
              }
            : item
        )
      );
      notify(`"${p.title}" is now ${nextPub ? "Published Live" : "Unpublished (Draft)"}.`);
    } catch (e: any) {
      notify(e.message, true);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDuplicate = async (p: AdminProductListItem) => {
    setActionBusyId(p.id);
    try {
      const res = await fetch(`/api/admin/products/${p.id}/duplicate`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Could not duplicate.");
      try {
        sessionStorage.setItem(ADMIN_PRODUCTS_RETURN_STORAGE_KEY, currentListUrl);
      } catch {}
      notify(`Created draft copy "${data.product.title}". Opening editor...`);
      router.push(`/admin/products/${data.product.id}`);
    } catch (e: any) {
      notify(e.message, true);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmSingleAction = async () => {
    if (!confirmAction) return;
    const { type, product } = confirmAction;
    setActionBusyId(product.id);
    setConfirmAction(null);

    try {
      if (type === "archive") {
        const nextArch = !product.isArchived;
        const res = await fetch("/api/admin/products", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: product.id, isArchived: nextArch }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || "Failed.");
        setProducts((prev) =>
          prev.map((item) =>
            item.id === product.id
              ? {
                  ...item,
                  isArchived: nextArch,
                  isPublished: nextArch ? false : item.isPublished,
                }
              : item
          )
        );
        notify(
          nextArch
            ? `"${product.title}" archived.`
            : `"${product.title}" unarchived (Draft).`
        );
      } else {
        const res = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || "Could not delete.");
        setProducts((prev) => prev.filter((item) => item.id !== product.id));
        notify(data.message || `"${product.title}" deleted.`);
      }
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(product.id);
        return next;
      });
    } catch (e: any) {
      notify(e.message, true);
    } finally {
      setActionBusyId(null);
    }
  };

  const runBulkAction = async (
    action:
      | "publish"
      | "unpublish"
      | "archive"
      | "unarchive"
      | "set_price"
      | "adjust_price_percent"
      | "set_stock"
      | "adjust_stock",
    value?: number
  ) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, action, value }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Bulk update failed.");

      if (action === "publish" || action === "unpublish" || action === "archive" || action === "unarchive") {
        const idSet = new Set(ids);
        setProducts((prev) =>
          prev.map((item) => {
            if (!idSet.has(item.id)) return item;
            if (action === "publish") return { ...item, isPublished: true, isArchived: false };
            if (action === "unpublish") return { ...item, isPublished: false };
            if (action === "archive") return { ...item, isArchived: true, isPublished: false };
            return { ...item, isArchived: false };
          })
        );
      } else {
        await fetchProducts();
      }

      notify(data.message || `Updated ${ids.length} item(s).`);
      setBulkModal(null);
      setSelectedIds(new Set());
    } catch (e: any) {
      notify(e.message, true);
    } finally {
      setBulkBusy(false);
    }
  };

  // Category CRUD handlers
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setCatBusy(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName.trim(), description: newCatDesc.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Could not create category.");
      setNewCatName("");
      setNewCatDesc("");
      setCategories((prev) => [...prev, { ...data.category, _count: { products: 0 } }]);
      notify(`Category "${data.category.name}" created.`);
    } catch (e: any) {
      notify(e.message, true);
    } finally {
      setCatBusy(false);
    }
  };

  const handleRenameCategory = async () => {
    if (!editingCat || !editingCat.name.trim()) return;
    setCatBusy(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingCat.id, name: editingCat.name.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to rename.");
      setCategories((prev) =>
        prev.map((c) => (c.id === editingCat.id ? { ...c, name: data.category.name, slug: data.category.slug } : c))
      );
      setProducts((prev) =>
        prev.map((p) =>
          p.category?.id === editingCat.id
            ? { ...p, category: { ...p.category, name: data.category.name, slug: data.category.slug } }
            : p
        )
      );
      setEditingCat(null);
      notify(`Category updated to "${data.category.name}".`);
    } catch (e: any) {
      notify(e.message, true);
    } finally {
      setCatBusy(false);
    }
  };

  const handleDeleteCategory = async (cat: AdminCategory) => {
    setCatBusy(true);
    try {
      const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(cat.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Could not delete category.");
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      notify(`Category "${cat.name}" deleted.`);
    } catch (e: any) {
      notify(e.message, true);
    } finally {
      setCatBusy(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-brand-border gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
              Catalogue CMS
            </span>
            <h1 className="font-serif text-3xl text-charcoal mt-1">Products &amp; Collections</h1>
            <p className="text-xs text-charcoal-muted mt-0.5">
              Edit photos, prices, variants, lead times, and publish straight to your database.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowCatModal(true)}
              className="px-3.5 py-2 border border-brand-border bg-white hover:border-charcoal text-charcoal text-xs font-medium rounded-lg transition-colors flex items-center space-x-1.5"
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>Categories ({categories.length})</span>
            </button>
            <Link
              href="/admin/products/new"
              prefetch={false}
              className="px-4 py-2 bg-brand-red hover:bg-brand-red-hover text-cream text-xs uppercase tracking-wider font-sans font-medium rounded-lg transition-colors flex items-center space-x-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </Link>
            <button
              type="button"
              onClick={fetchProducts}
              className="p-2 border border-brand-border bg-white rounded-lg hover:bg-brand-neutral text-charcoal"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Summary Quick Filter Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
          {[
            { label: "All Products", count: stats.total, key: "all", target: "vis" },
            { label: "Published Live", count: stats.published, key: "published", target: "vis" },
            { label: "Drafts", count: stats.drafts, key: "draft", target: "vis" },
            { label: "Archived", count: stats.archived, key: "archived", target: "vis" },
            { label: "Low Stock (≤5)", count: stats.lowStock, key: "low-stock", target: "tag" },
          ].map((tile) => {
            const active =
              tile.target === "vis"
                ? visibilityFilter === tile.key && tagFilter !== "low-stock"
                : tagFilter === "low-stock";
            return (
              <button
                key={tile.key}
                type="button"
                onClick={() => {
                  setCurrentPage(1);
                  if (tile.target === "vis") {
                    setVisibilityFilter(tile.key);
                    if (tagFilter === "low-stock") setTagFilter("all");
                  } else {
                    setVisibilityFilter("all");
                    setTagFilter(tagFilter === "low-stock" ? "all" : "low-stock");
                  }
                }}
                className={`p-3 rounded-xl border text-left transition-all ${
                  active
                    ? "bg-charcoal text-cream border-charcoal shadow-xs"
                    : "bg-white text-charcoal border-brand-border hover:border-charcoal/40"
                }`}
              >
                <span className="text-[10px] uppercase tracking-wider opacity-75 block">
                  {tile.label}
                </span>
                <span className="font-serif text-xl mt-0.5 block">{tile.count}</span>
              </button>
            );
          })}
        </div>

        {/* Alerts */}
        {statusMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs flex items-center space-x-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Search, Filters & Sort Toolbar */}
        <div className="bg-white rounded-xl border border-brand-border p-3.5 sm:p-4 space-y-3 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs">
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-charcoal-light absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search title, SKU, colour, or slug..."
                className="w-full pl-9 pr-3 py-2 border border-brand-border rounded-lg focus:outline-none focus:border-charcoal bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by category"
                className="w-full px-3 py-2 border border-brand-border rounded-lg bg-white"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={fulfilmentFilter}
                onChange={(e) => {
                  setFulfilmentFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by fulfilment"
                className="w-full px-3 py-2 border border-brand-border rounded-lg bg-white"
              >
                <option value="all">All Fulfilment</option>
                <option value="ready">Ready to Ship</option>
                <option value="mto">Made to Order</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={tagFilter}
                onChange={(e) => {
                  setTagFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by highlights"
                className="w-full px-3 py-2 border border-brand-border rounded-lg bg-white"
              >
                <option value="all">All Highlights</option>
                <option value="bestseller">Bestsellers</option>
                <option value="featured">Featured</option>
                <option value="new">New Arrivals</option>
                <option value="low-stock">Low Stock (≤5)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Sort products"
                className="w-full px-3 py-2 border border-brand-border rounded-lg bg-white"
              >
                <option value="newest">Sort: Newest</option>
                <option value="title">Sort: Title (A–Z)</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="stock-asc">Stock: Low to High</option>
                <option value="stock-desc">Stock: High to Low</option>
              </select>
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.size > 0 && (
            <div className="pt-2.5 border-t border-brand-border-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-charcoal">{selectedIds.size} selected</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="text-charcoal-muted hover:text-charcoal underline"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => runBulkAction("publish")}
                  className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md font-medium"
                >
                  Publish
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => runBulkAction("unpublish")}
                  className="px-2.5 py-1.5 border border-brand-border bg-white hover:bg-brand-neutral text-charcoal rounded-md font-medium"
                >
                  Unpublish
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => setBulkModal("price")}
                  className="px-2.5 py-1.5 border border-brand-border bg-white hover:bg-brand-neutral text-charcoal rounded-md font-medium"
                >
                  Bulk Price
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => setBulkModal("stock")}
                  className="px-2.5 py-1.5 border border-brand-border bg-white hover:bg-brand-neutral text-charcoal rounded-md font-medium"
                >
                  Bulk Stock
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => setBulkModal("archive")}
                  className="px-2.5 py-1.5 border border-rose-200 text-rose-700 bg-rose-50/50 hover:bg-rose-50 rounded-md font-medium"
                >
                  Archive Selected
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block bg-white rounded-xl border border-brand-border overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] uppercase tracking-wider text-charcoal-muted bg-brand-neutral/40 border-b border-brand-border">
                <tr>
                  <th className="py-3 pl-4 pr-2 w-8">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleSelectAllPage}
                      className="rounded text-brand-red focus:ring-brand-red"
                      aria-label="Select all visible products"
                    />
                  </th>
                  <th className="py-3 px-3">Creation</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Price (INR)</th>
                  <th className="py-3 px-3">Inventory &amp; Fulfilment</th>
                  <th className="py-3 px-3">Visibility &amp; Tags</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border-subtle">
                {paginatedProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-charcoal-muted">
                      No products match the selected filters.
                    </td>
                  </tr>
                ) : (
                  paginatedProducts.map((p) => {
                    const primaryImg = p.images?.[0]?.url || "/products/forever-rose-bouquet.svg";
                    const totalStock = getProductTotalStock(p);
                    const busy = actionBusyId === p.id;
                    const isOpening = openingId === p.id;

                    return (
                      <tr
                        key={p.id}
                        className={`hover:bg-brand-neutral/20 transition-colors ${
                          p.isArchived ? "opacity-60 bg-gray-50/70" : ""
                        }`}
                      >
                        <td className="py-3.5 pl-4 pr-2">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(p.id)}
                            onChange={() => toggleSelectOne(p.id)}
                            className="rounded text-brand-red focus:ring-brand-red"
                            aria-label={`Select ${p.title}`}
                          />
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center space-x-3">
                            <div className="w-12 h-12 rounded-lg bg-brand-neutral overflow-hidden shrink-0 border border-brand-border">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={primaryImg}
                                alt={p.title}
                                width={48}
                                height={48}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <Link
                                href={`/admin/products/${p.id}`}
                                prefetch={false}
                                onClick={() => handleOpenEditAck(p.id)}
                                className="font-serif text-sm text-charcoal hover:text-brand-red font-medium block truncate max-w-[230px]"
                              >
                                {p.title}
                              </Link>
                              <span className="text-[10px] text-charcoal-light font-mono block">
                                {p.variants?.length || 0} option(s)
                                {p._count?.orderItems ? ` • ${p._count.orderItems} order line(s)` : ""}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-charcoal">{p.category?.name}</td>
                        <td className="py-3.5 px-3 font-medium text-charcoal">
                          <div>{formatINR(p.pricePaise)}</div>
                          {p.compareAtPricePaise && p.compareAtPricePaise > p.pricePaise && (
                            <span className="text-[10px] text-charcoal-light line-through">
                              {formatINR(p.compareAtPricePaise)}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="space-y-1">
                            <span
                              className={`font-semibold block ${
                                !p.isMadeToOrder && totalStock <= 5 ? "text-rose-700" : "text-charcoal"
                              }`}
                            >
                              {totalStock} units
                            </span>
                            <span className="text-[10px] text-charcoal-muted block">
                              {p.isMadeToOrder
                                ? `Made to Order (${p.productionDays || 3}d)`
                                : `Ready to Ship${p.productionDays ? ` (${p.productionDays}d)` : ""}`}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex flex-wrap gap-1">
                            {p.isArchived ? (
                              <span className="px-2 py-0.5 text-[9px] uppercase tracking-wider bg-gray-200 text-gray-700 rounded-full">
                                Archived
                              </span>
                            ) : p.isPublished ? (
                              <span className="px-2 py-0.5 text-[9px] uppercase tracking-wider bg-emerald-100 text-emerald-800 rounded-full font-medium">
                                Published
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 text-[9px] uppercase tracking-wider bg-amber-100 text-amber-900 rounded-full font-medium">
                                Draft
                              </span>
                            )}
                            {p.isBestseller && (
                              <span className="px-2 py-0.5 text-[9px] uppercase tracking-wider bg-brand-red text-cream rounded-full">
                                Bestseller
                              </span>
                            )}
                            {p.isFeatured && (
                              <span className="px-2 py-0.5 text-[9px] uppercase tracking-wider bg-indigo-100 text-indigo-800 rounded-full">
                                Featured
                              </span>
                            )}
                            {p.isNew && (
                              <span className="px-2 py-0.5 text-[9px] uppercase tracking-wider bg-charcoal text-cream rounded-full">
                                New
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end space-x-1">
                            <Link
                              href={`/admin/products/${p.id}`}
                              prefetch={false}
                              onClick={() => handleOpenEditAck(p.id)}
                              data-navigating={isOpening ? "true" : undefined}
                              className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border flex items-center space-x-1 transition-colors ${
                                isOpening
                                  ? "border-charcoal bg-charcoal text-cream"
                                  : "border-brand-border hover:border-charcoal text-charcoal"
                              }`}
                              title="Edit product"
                            >
                              {isOpening ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Edit2 className="w-3 h-3" />
                              )}
                              <span>{isOpening ? "Opening..." : "Edit"}</span>
                            </Link>
                            <Link
                              href={`/product/${p.slug}?preview=1`}
                              prefetch={false}
                              target="_blank"
                              className="p-1.5 rounded-md border border-brand-border hover:border-charcoal text-charcoal-muted hover:text-charcoal"
                              title="Preview storefront page"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Link>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleTogglePublish(p)}
                              className="p-1.5 rounded-md border border-brand-border hover:border-charcoal text-charcoal-muted hover:text-charcoal disabled:opacity-40"
                              title={p.isPublished ? "Unpublish to Draft" : "Publish Live"}
                            >
                              {p.isPublished ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Globe className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDuplicate(p)}
                              className="p-1.5 rounded-md border border-brand-border hover:border-charcoal text-charcoal-muted hover:text-charcoal disabled:opacity-40"
                              title="Duplicate as draft"
                            >
                              {busy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmAction({ type: "archive", product: p })}
                              className="p-1.5 rounded-md border border-brand-border hover:border-charcoal text-charcoal-muted hover:text-charcoal disabled:opacity-40"
                              title={p.isArchived ? "Unarchive" : "Archive"}
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmAction({ type: "delete", product: p })}
                              className="p-1.5 rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                              title="Delete permanently"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {paginatedProducts.length === 0 ? (
            <div className="bg-white rounded-xl border border-brand-border p-8 text-center text-xs text-charcoal-muted">
              No products match your filters.
            </div>
          ) : (
            paginatedProducts.map((p) => {
              const primaryImg = p.images?.[0]?.url || "/products/forever-rose-bouquet.svg";
              const totalStock = getProductTotalStock(p);
              const isOpening = openingId === p.id;
              return (
                <div
                  key={p.id}
                  className="bg-white rounded-xl border border-brand-border p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(p.id)}
                      onChange={() => toggleSelectOne(p.id)}
                      className="mt-1 rounded text-brand-red focus:ring-brand-red"
                    />
                    <div className="w-16 h-16 rounded-lg bg-brand-neutral overflow-hidden shrink-0 border border-brand-border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={primaryImg}
                        alt={p.title}
                        width={64}
                        height={64}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/admin/products/${p.id}`}
                        prefetch={false}
                        onClick={() => handleOpenEditAck(p.id)}
                        className="font-serif text-base text-charcoal font-medium block truncate"
                      >
                        {p.title}
                      </Link>
                      <div className="text-[11px] text-charcoal-muted">
                        {p.category?.name} &bull; {formatINR(p.pricePaise)}
                        {p.compareAtPricePaise && p.compareAtPricePaise > p.pricePaise && (
                          <span className="ml-1.5 line-through text-charcoal-light">
                            {formatINR(p.compareAtPricePaise)}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-charcoal-muted mt-0.5">
                        {totalStock} units &bull;{" "}
                        {p.isMadeToOrder ? `Made (${p.productionDays}d)` : "Ready to Ship"}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-full font-medium ${
                        p.isArchived
                          ? "bg-gray-200 text-gray-700"
                          : p.isPublished
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {p.isArchived ? "Archived" : p.isPublished ? "Published" : "Draft"}
                    </span>
                    {p.isBestseller && (
                      <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider bg-brand-red text-cream rounded-full">
                        Bestseller
                      </span>
                    )}
                    {p.isFeatured && (
                      <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider bg-indigo-100 text-indigo-800 rounded-full">
                        Featured
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-brand-border-subtle text-[11px]">
                    <Link
                      href={`/admin/products/${p.id}`}
                      prefetch={false}
                      onClick={() => handleOpenEditAck(p.id)}
                      data-navigating={isOpening ? "true" : undefined}
                      className="py-1.5 text-center rounded-lg bg-charcoal text-cream font-medium"
                    >
                      {isOpening ? "Opening..." : "Edit"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(p)}
                      className="py-1.5 rounded-lg border border-brand-border text-charcoal"
                    >
                      {p.isPublished ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(p)}
                      className="py-1.5 rounded-lg border border-brand-border text-charcoal"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ type: "delete", product: p })}
                      className="py-1.5 rounded-lg border border-rose-200 text-rose-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Controls */}
        {filteredProducts.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-charcoal-muted pt-1">
            <span>
              Showing{" "}
              <strong className="text-charcoal">
                {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredProducts.length)}
              </strong>{" "}
              of <strong className="text-charcoal">{filteredProducts.length}</strong> creations
            </span>
            {totalPages > 1 && (
              <div className="flex items-center space-x-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1.5 border border-brand-border bg-white rounded-lg hover:border-charcoal text-charcoal disabled:opacity-40 flex items-center space-x-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <span className="px-2 font-mono text-[11px] text-charcoal">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1.5 border border-brand-border bg-white rounded-lg hover:border-charcoal text-charcoal disabled:opacity-40 flex items-center space-x-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Category Manager Modal */}
        {showCatModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-charcoal/45 backdrop-blur-xs"
              onClick={() => setShowCatModal(false)}
            />
            <div className="relative w-full max-w-lg bg-white rounded-2xl border border-brand-border shadow-2xl z-10 p-6 space-y-5 max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-brand-border pb-3">
                <h2 className="font-serif text-2xl text-charcoal">Manage Categories</h2>
                <button
                  type="button"
                  onClick={() => setShowCatModal(false)}
                  className="p-1 text-charcoal-light hover:text-brand-red"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateCategory} className="space-y-2.5 text-xs">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="New category name (e.g. Keychains)"
                    className="flex-1 px-3 py-2 border border-brand-border rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={catBusy}
                    className="px-4 py-2 bg-brand-red hover:bg-brand-red-hover text-cream rounded-lg font-medium shrink-0 disabled:opacity-50"
                  >
                    + Add Category
                  </button>
                </div>
              </form>

              <div className="divide-y divide-brand-border-subtle text-xs">
                {categories.map((cat) => (
                  <div key={cat.id} className="py-2.5 flex items-center justify-between gap-2">
                    {editingCat?.id === cat.id ? (
                      <div className="flex-1 flex items-center space-x-2">
                        <input
                          type="text"
                          value={editingCat.name}
                          onChange={(e) => setEditingCat({ ...editingCat, name: e.target.value })}
                          className="flex-1 px-2.5 py-1.5 border border-brand-border rounded"
                        />
                        <button
                          type="button"
                          onClick={handleRenameCategory}
                          disabled={catBusy}
                          className="px-2.5 py-1.5 bg-charcoal text-cream rounded"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCat(null)}
                          className="px-2 py-1.5 border border-brand-border rounded"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <div>
                          <span className="font-medium text-charcoal">{cat.name}</span>
                          <span className="text-[11px] text-charcoal-light ml-2">
                            ({cat._count?.products ?? 0} product(s))
                          </span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingCat({ id: cat.id, name: cat.name })}
                            className="px-2 py-1 border border-brand-border rounded hover:border-charcoal"
                          >
                            Rename
                          </button>
                          <button
                            type="button"
                            disabled={catBusy || (cat._count?.products ?? 0) > 0}
                            onClick={() => handleDeleteCategory(cat)}
                            className="px-2 py-1 border border-rose-200 text-rose-700 rounded hover:bg-rose-50 disabled:opacity-30"
                            title={
                              (cat._count?.products ?? 0) > 0
                                ? "Move products before deleting category"
                                : "Delete empty category"
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Bulk Price / Stock / Archive Modal */}
        {bulkModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-charcoal/45 backdrop-blur-xs"
              onClick={() => setBulkModal(null)}
            />
            <div className="relative w-full max-w-md bg-white rounded-2xl border border-brand-border shadow-2xl p-6 space-y-4 z-10 text-xs">
              <h3 className="font-serif text-xl text-charcoal">
                {bulkModal === "price"
                  ? `Bulk Price Update (${selectedIds.size} items)`
                  : bulkModal === "stock"
                  ? `Bulk Stock Update (${selectedIds.size} items)`
                  : `Archive ${selectedIds.size} selected products?`}
              </h3>

              {bulkModal === "price" && (
                <div className="space-y-3">
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setBulkPriceMode("adjust_price_percent")}
                      className={`flex-1 py-2 rounded-lg border font-medium ${
                        bulkPriceMode === "adjust_price_percent"
                          ? "bg-charcoal text-cream border-charcoal"
                          : "border-brand-border"
                      }`}
                    >
                      Adjust by %
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkPriceMode("set_price")}
                      className={`flex-1 py-2 rounded-lg border font-medium ${
                        bulkPriceMode === "set_price"
                          ? "bg-charcoal text-cream border-charcoal"
                          : "border-brand-border"
                      }`}
                    >
                      Set Fixed ₹
                    </button>
                  </div>
                  <input
                    type="number"
                    value={bulkPriceValue}
                    onChange={(e) => setBulkPriceValue(e.target.value)}
                    placeholder={
                      bulkPriceMode === "adjust_price_percent" ? "e.g. -10 or +15" : "e.g. 699"
                    }
                    className="w-full px-3 py-2 border border-brand-border rounded-lg"
                  />
                  <p className="text-[11px] text-charcoal-muted">
                    {bulkPriceMode === "adjust_price_percent"
                      ? "Use negative for discount (e.g. -10 reduces prices by 10%) or positive to increase."
                      : "Sets the base selling price in ₹ for all selected products."}
                  </p>
                </div>
              )}

              {bulkModal === "stock" && (
                <div className="space-y-3">
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setBulkStockMode("adjust_stock")}
                      className={`flex-1 py-2 rounded-lg border font-medium ${
                        bulkStockMode === "adjust_stock"
                          ? "bg-charcoal text-cream border-charcoal"
                          : "border-brand-border"
                      }`}
                    >
                      Add / Subtract (+/-)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkStockMode("set_stock")}
                      className={`flex-1 py-2 rounded-lg border font-medium ${
                        bulkStockMode === "set_stock"
                          ? "bg-charcoal text-cream border-charcoal"
                          : "border-brand-border"
                      }`}
                    >
                      Set Exact Units
                    </button>
                  </div>
                  <input
                    type="number"
                    value={bulkStockValue}
                    onChange={(e) => setBulkStockValue(e.target.value)}
                    className="w-full px-3 py-2 border border-brand-border rounded-lg"
                  />
                  <p className="text-[11px] text-charcoal-muted">
                    Updates stock on every variant of the selected products cleanly.
                  </p>
                </div>
              )}

              {bulkModal === "archive" && (
                <p className="text-charcoal-muted">
                  Selected products will be hidden from customers while preserving all order history.
                </p>
              )}

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBulkModal(null)}
                  className="px-4 py-2 border border-brand-border rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => {
                    if (bulkModal === "price") runBulkAction(bulkPriceMode, Number(bulkPriceValue));
                    else if (bulkModal === "stock") runBulkAction(bulkStockMode, Number(bulkStockValue));
                    else runBulkAction("archive");
                  }}
                  className="px-4 py-2 bg-brand-red hover:bg-brand-red-hover text-cream rounded-lg font-medium disabled:opacity-50"
                >
                  {bulkBusy ? "Applying..." : "Confirm"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Single Destructive Action Confirmation Dialog */}
        {confirmAction && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-charcoal/45 backdrop-blur-xs"
              onClick={() => setConfirmAction(null)}
            />
            <div className="relative w-full max-w-md bg-white rounded-2xl border border-brand-border shadow-2xl p-6 space-y-4 z-10 text-xs">
              <div className="flex items-start space-x-3">
                <div className="p-2 rounded-full bg-rose-50 text-rose-700 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-xl text-charcoal">
                    {confirmAction.type === "delete"
                      ? `Delete "${confirmAction.product.title}"?`
                      : confirmAction.product.isArchived
                      ? `Unarchive "${confirmAction.product.title}"?`
                      : `Archive "${confirmAction.product.title}"?`}
                  </h3>
                  <p className="text-charcoal-muted mt-1 leading-relaxed">
                    {confirmAction.type === "delete"
                      ? confirmAction.product._count?.orderItems
                        ? `Removes this product permanently from the catalogue while keeping all ${confirmAction.product._count.orderItems} historical customer order record(s) safe.`
                        : "Removes this product and its variants permanently from the catalogue."
                      : confirmAction.product.isArchived
                      ? "Restores this product as an Unpublished Draft so you can review and publish it."
                      : "Hides this product from shoppers immediately while keeping all analytics and inventory records."}
                  </p>
                </div>
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="px-4 py-2 border border-brand-border rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSingleAction}
                  className={`px-4 py-2 rounded-lg font-medium text-white ${
                    confirmAction.type === "delete"
                      ? "bg-rose-700 hover:bg-rose-800"
                      : "bg-charcoal hover:bg-brand-red"
                  }`}
                >
                  {confirmAction.type === "delete" ? "Delete Permanently" : "Confirm"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
