"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Check,
  Copy,
  Eye,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  AlertTriangle,
  Archive,
  Clock,
  PackageCheck,
} from "lucide-react";

export interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

export interface EditableImage {
  url: string;
  altText: string;
  isPrimary: boolean;
}

export interface EditableVariant {
  id?: string;
  name: string;
  type: string;
  value: string;
  variantPriceRupees: string;
  sku: string;
  stock: string;
  reservedStock: number;
  isAvailable: boolean;
}

const PRESET_SWATCHES = [
  { label: "Crimson Red", hex: "#B51F2A" },
  { label: "Blush Pink", hex: "#E8A598" },
  { label: "Cream Ivory", hex: "#F5EFE6" },
  { label: "Botanical Green", hex: "#5D7353" },
  { label: "Warm Mocha", hex: "#C29668" },
  { label: "Buttercup Gold", hex: "#E6B655" },
  { label: "Lavender Mist", hex: "#9E8FB2" },
  { label: "Classic Noir", hex: "#2A2424" },
];

const BUILTIN_SVGS = [
  { label: "Forever Rose", url: "/products/forever-rose-bouquet.svg" },
  { label: "Pastel Mixed Bouquet", url: "/products/pastel-mixed-bouquet.svg" },
  { label: "Single Flower Stem", url: "/products/individually-wrapped-flower.svg" },
  { label: "Amigurumi Plushie", url: "/products/mini-animal-plushie.svg" },
  { label: "Gift Box", url: "/products/secret-santa-gift-box.svg" },
];

interface ProductEditorProps {
  mode: "create" | "edit";
  productId?: string;
  initialProduct?: any;
  initialCategories?: CategoryOption[];
  initialStorageConfigured?: boolean;
}

const BACK_URL_STORAGE_KEY = "pnl_admin_products_return";

function mapInitialImages(p: any): EditableImage[] {
  if (Array.isArray(p?.images) && p.images.length > 0) {
    return p.images.map((img: any, idx: number) => ({
      url: img.url,
      altText: img.altText || "",
      isPrimary: Boolean(img.isPrimary || idx === 0),
    }));
  }
  return [
    {
      url: "/products/forever-rose-bouquet.svg",
      altText: "Handcrafted crochet piece",
      isPrimary: true,
    },
  ];
}

function mapInitialVariants(p: any): EditableVariant[] {
  if (Array.isArray(p?.variants) && p.variants.length > 0) {
    return p.variants.map((v: any) => ({
      id: v.id,
      name: v.name || "Standard",
      type: v.type || "Colour",
      value: v.value || "#B51F2A",
      variantPriceRupees: String(
        Math.max(100, p.pricePaise + (v.priceAdjustmentPaise || 0)) / 100
      ),
      sku: v.sku || "",
      stock: String(v.stock ?? 0),
      reservedStock: v.reservedStock || 0,
      isAvailable: v.isAvailable !== false,
    }));
  }
  return [
    {
      name: "Crimson Red",
      type: "Colour",
      value: "#B51F2A",
      variantPriceRupees: "799",
      sku: "",
      stock: "15",
      reservedStock: 0,
      isAvailable: true,
    },
  ];
}

export function ProductEditor({
  mode,
  productId,
  initialProduct,
  initialCategories,
  initialStorageConfigured,
}: ProductEditorProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const savingRef = useRef(false);

  const hasInitialData =
    (mode === "edit" && Boolean(initialProduct)) ||
    (mode === "create" && Array.isArray(initialCategories));

  const [loading, setLoading] = useState(!hasInitialData && mode === "edit");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [backHref, setBackHref] = useState("/admin/products");

  const [categories, setCategories] = useState<CategoryOption[]>(initialCategories || []);
  const [storageConfigured, setStorageConfigured] = useState(
    initialStorageConfigured ?? true
  );
  const [orderItemCount, setOrderItemCount] = useState(
    initialProduct?._count?.orderItems || 0
  );

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [confirmModal, setConfirmModal] = useState<null | "delete" | "archive">(null);

  // Core product fields
  const [title, setTitle] = useState(initialProduct?.title || "");
  const [slug, setSlug] = useState(initialProduct?.slug || "");
  const [categoryId, setCategoryId] = useState(
    initialProduct?.categoryId || initialCategories?.[0]?.id || ""
  );
  const [priceRupees, setPriceRupees] = useState(
    initialProduct?.pricePaise ? (initialProduct.pricePaise / 100).toString() : "799"
  );
  const [compareAtPriceRupees, setCompareAtPriceRupees] = useState(
    initialProduct?.compareAtPricePaise
      ? (initialProduct.compareAtPricePaise / 100).toString()
      : ""
  );
  const [shortDescription, setShortDescription] = useState(
    initialProduct?.shortDescription || ""
  );
  const [description, setDescription] = useState(initialProduct?.description || "");
  const [materials, setMaterials] = useState(
    initialProduct?.materials ??
      "100% Mercerized Combed Cotton Yarn, Hypoallergenic Polyfill"
  );
  const [careInstructions, setCareInstructions] = useState(
    initialProduct?.careInstructions ??
      "Spot clean with cool water and mild wool wash. Lay flat in shade to dry. Do not machine wash or tumble dry."
  );

  // Visibility & Merchandising
  const [isPublished, setIsPublished] = useState(
    initialProduct ? Boolean(initialProduct.isPublished) : true
  );
  const [isArchived, setIsArchived] = useState(
    initialProduct ? Boolean(initialProduct.isArchived) : false
  );
  const [isBestseller, setIsBestseller] = useState(
    initialProduct ? Boolean(initialProduct.isBestseller) : false
  );
  const [isFeatured, setIsFeatured] = useState(
    initialProduct ? Boolean(initialProduct.isFeatured) : false
  );
  const [isNew, setIsNew] = useState(
    initialProduct ? Boolean(initialProduct.isNew) : true
  );

  // Fulfilment
  const [isMadeToOrder, setIsMadeToOrder] = useState(
    initialProduct ? Boolean(initialProduct.isMadeToOrder) : false
  );
  const [productionDays, setProductionDays] = useState(
    initialProduct
      ? String(initialProduct.productionDays ?? (initialProduct.isMadeToOrder ? 3 : 0))
      : "0"
  );

  // Media & Variants
  const [images, setImages] = useState<EditableImage[]>(() =>
    mapInitialImages(initialProduct)
  );
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [variants, setVariants] = useState<EditableVariant[]>(() =>
    mapInitialVariants(initialProduct)
  );

  // Quick category add inline
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [addingCat, setAddingCat] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(BACK_URL_STORAGE_KEY);
      if (saved && saved.startsWith("/admin/products")) {
        setBackHref(saved);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (hasInitialData) return;

    let active = true;
    async function init() {
      try {
        if (mode === "edit" && productId) {
          const res = await fetch(`/api/admin/products/${productId}`);
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || "Could not load product.");
          }
          if (!active) return;

          const p = data.product;
          setCategories(data.categories || []);
          setStorageConfigured(Boolean(data.storageConfigured));
          setOrderItemCount(p._count?.orderItems || 0);

          const baseRupees = (p.pricePaise / 100).toString();
          setTitle(p.title || "");
          setSlug(p.slug || "");
          setCategoryId(p.categoryId || data.categories?.[0]?.id || "");
          setPriceRupees(baseRupees);
          setCompareAtPriceRupees(
            p.compareAtPricePaise ? (p.compareAtPricePaise / 100).toString() : ""
          );
          setShortDescription(p.shortDescription || "");
          setDescription(p.description || "");
          setMaterials(p.materials || "");
          setCareInstructions(p.careInstructions || "");
          setIsPublished(Boolean(p.isPublished));
          setIsArchived(Boolean(p.isArchived));
          setIsBestseller(Boolean(p.isBestseller));
          setIsFeatured(Boolean(p.isFeatured));
          setIsNew(Boolean(p.isNew));
          setIsMadeToOrder(Boolean(p.isMadeToOrder));
          setProductionDays(String(p.productionDays ?? (p.isMadeToOrder ? 3 : 0)));
          setImages(mapInitialImages(p));
          setVariants(mapInitialVariants(p));
        } else {
          const catRes = await fetch("/api/admin/categories");
          const catData = await catRes.json();
          if (!active) return;

          const cats = catData.categories || [];
          setCategories(cats);
          if (cats.length > 0) {
            setCategoryId(cats[0].id);
          }
        }
      } catch (e: any) {
        if (active) setErrorMsg(e.message || "Failed to load product details.");
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [hasInitialData, mode, productId]);

  const basePriceNumber = useMemo(() => {
    const n = Number(priceRupees);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [priceRupees]);

  const discountBadgeText = useMemo(() => {
    const compareNum = Number(compareAtPriceRupees);
    if (!compareNum || !basePriceNumber || compareNum <= basePriceNumber) return null;
    const pct = Math.round(((compareNum - basePriceNumber) / compareNum) * 100);
    return pct > 0 ? `${pct}% off shown to customers` : null;
  }, [compareAtPriceRupees, basePriceNumber]);

  const handleBasePriceChange = (nextVal: string) => {
    const oldBase = basePriceNumber;
    setPriceRupees(nextVal);
    const nextNum = Number(nextVal);
    if (!Number.isFinite(nextNum) || nextNum <= 0) return;

    // Keep variants synced when they matched the previous base price
    setVariants((prev) =>
      prev.map((v) => {
        const currentVPrice = Number(v.variantPriceRupees);
        if (!v.variantPriceRupees || Math.abs(currentVPrice - oldBase) < 0.01) {
          return { ...v, variantPriceRupees: nextVal };
        }
        return v;
      })
    );
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg("");
    setSuccessMsg("");

    const files = Array.from(fileList);
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setErrorMsg(`"${file.name}" is not a supported image file (JPG, PNG, WebP, GIF, AVIF).`);
        return;
      }
      if (file.size > 4 * 1024 * 1024) {
        setErrorMsg(`"${file.name}" exceeds 4 MB. Please use a smaller image.`);
        return;
      }
    }

    setUploading(true);
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append("files", f));

      const res = await fetch("/api/admin/uploads", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Upload failed.");
      }

      setImages((prev) => {
        const hasRealImage = prev.some(
          (i) => i.url !== "/products/forever-rose-bouquet.svg" || prev.length > 1
        );
        const baseList = hasRealImage ? prev : [];
        const added: EditableImage[] = (data.files || []).map((f: any, idx: number) => ({
          url: f.url,
          altText: title ? `${title}` : f.originalName.replace(/\.[^.]+$/, ""),
          isPrimary: baseList.length === 0 && idx === 0,
        }));
        return [...baseList, ...added];
      });
      setSuccessMsg(`Uploaded ${data.files.length} image(s) to persistent cloud storage.`);
    } catch (err: any) {
      setErrorMsg(err.message || "Could not upload image.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSetPrimaryImage = (idx: number) => {
    setImages((prev) => {
      const picked = prev[idx];
      if (!picked) return prev;
      const reordered = [picked, ...prev.filter((_, i) => i !== idx)];
      return reordered.map((img, i) => ({ ...img, isPrimary: i === 0 }));
    });
  };

  const handleMoveImage = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return copy.map((img, i) => ({ ...img, isPrimary: i === 0 }));
    });
  };

  const handleRemoveImage = (idx: number) => {
    setImages((prev) => {
      if (prev.length <= 1) {
        setErrorMsg("At least 1 product image is required. Upload or add another before removing the last image.");
        return prev;
      }
      const next = prev.filter((_, i) => i !== idx);
      return next.map((img, i) => ({ ...img, isPrimary: i === 0 }));
    });
  };

  const handleAddExternalOrAssetImage = (url: string, label?: string) => {
    const clean = url.trim();
    if (!clean) return;
    if (!clean.startsWith("/") && !clean.startsWith("https://")) {
      setErrorMsg("Image URL must start with https:// or /");
      return;
    }
    setImages((prev) => [
      ...prev,
      {
        url: clean,
        altText: label || title || "Handmade crochet image",
        isPrimary: prev.length === 0,
      },
    ]);
    setImageUrlInput("");
  };

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        name: `Option ${prev.length + 1}`,
        type: prev[0]?.type || "Colour",
        value: "#E8A598",
        variantPriceRupees: priceRupees || "799",
        sku: "",
        stock: "10",
        reservedStock: 0,
        isAvailable: true,
      },
    ]);
  };

  const handleRemoveVariant = (idx: number) => {
    if (variants.length <= 1) {
      setErrorMsg("Every creation needs at least 1 option/variant.");
      return;
    }
    const v = variants[idx];
    if (v.reservedStock > 0) {
      setErrorMsg(`Cannot remove "${v.name}" while ${v.reservedStock} unit(s) are held in active checkouts.`);
      return;
    }
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleQuickAddCategory = async () => {
    if (!newCatName.trim()) return;
    setAddingCat(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Could not create category.");
      }
      setCategories((prev) => [...prev, data.category]);
      setCategoryId(data.category.id);
      setNewCatName("");
      setShowNewCat(false);
      setSuccessMsg(`Created category "${data.category.name}".`);
    } catch (e: any) {
      setErrorMsg(e.message || "Could not add category.");
    } finally {
      setAddingCat(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (savingRef.current) return;

    setErrorMsg("");
    setSuccessMsg("");

    const baseRupeesNum = Number(priceRupees);
    if (!title.trim() || title.trim().length < 2) {
      setErrorMsg("Please enter a creation title (at least 2 characters).");
      return;
    }
    if (!categoryId) {
      setErrorMsg("Please select a category.");
      return;
    }
    if (!Number.isFinite(baseRupeesNum) || baseRupeesNum < 1) {
      setErrorMsg("Selling price must be at least ₹1.");
      return;
    }

    const compareNum = compareAtPriceRupees.trim() ? Number(compareAtPriceRupees) : null;
    if (compareNum !== null && (!Number.isFinite(compareNum) || compareNum <= baseRupeesNum)) {
      setErrorMsg("Original / Compare-at price must be greater than your selling price (or leave blank).");
      return;
    }

    const leadDays = Number(productionDays);
    if (!Number.isInteger(leadDays) || leadDays < 0 || leadDays > 60) {
      setErrorMsg("Production lead time must be a whole number between 0 and 60 days.");
      return;
    }

    const mappedVariants = [];
    for (const v of variants) {
      if (!v.name.trim()) {
        setErrorMsg("Every variant must have an option name.");
        return;
      }
      const vPriceNum = Number(v.variantPriceRupees || priceRupees);
      if (!Number.isFinite(vPriceNum) || vPriceNum < 1) {
        setErrorMsg(`Variant "${v.name}" must have a price of at least ₹1.`);
        return;
      }
      const stockNum = Number(v.stock);
      if (!Number.isInteger(stockNum) || stockNum < 0) {
        setErrorMsg(`Stock for "${v.name}" must be 0 or higher.`);
        return;
      }
      const basePaise = Math.round(baseRupeesNum * 100);
      const varPaise = Math.round(vPriceNum * 100);
      mappedVariants.push({
        id: v.id,
        name: v.name.trim(),
        type: v.type.trim() || "Colour",
        value: v.value.trim() || "#B51F2A",
        priceAdjustmentPaise: varPaise - basePaise,
        sku: v.sku.trim(),
        stock: stockNum,
        isAvailable: v.isAvailable,
      });
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || undefined,
        categoryId,
        priceRupees: baseRupeesNum,
        compareAtPriceRupees: compareNum ?? "",
        shortDescription: shortDescription.trim(),
        description: description.trim() || shortDescription.trim() || "Handcrafted crochet piece.",
        materials: materials.trim(),
        careInstructions: careInstructions.trim(),
        isBestseller,
        isFeatured,
        isNew,
        isMadeToOrder,
        productionDays: isMadeToOrder ? Math.max(1, leadDays || 3) : leadDays,
        isPublished: isArchived ? false : isPublished,
        isArchived,
        images: images.map((img, i) => ({
          url: img.url,
          altText: img.altText || title.trim(),
          isPrimary: i === 0,
          displayOrder: i,
        })),
        variants: mappedVariants,
      };

      const url = mode === "create" ? "/api/admin/products" : `/api/admin/products/${productId}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save product.");
      }

      if (mode === "create") {
        router.push(`/admin/products/${data.product.id}`);
      } else {
        // Sync only server-normalized values (slug/variant SKUs) and store patch for list view on Back
        setSlug(data.product.slug);
        if (Array.isArray(data.product.variants) && data.product.variants.length > 0) {
          setVariants(mapInitialVariants(data.product));
        }
        try {
          sessionStorage.setItem("pnl_admin_product_patch", JSON.stringify(data.product));
        } catch {}
        setSuccessMsg("Changes saved and published live to your store.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Could not save product.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    if (!productId) return;
    setDuplicating(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/products/${productId}/duplicate`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Could not duplicate.");
      router.push(`/admin/products/${data.product.id}`);
    } catch (e: any) {
      setErrorMsg(e.message || "Failed to duplicate product.");
    } finally {
      setDuplicating(false);
    }
  };

  const handleConfirmArchiveToggle = async () => {
    if (!productId) return;
    setConfirmModal(null);
    const nextArchived = !isArchived;
    setIsArchived(nextArchived);
    if (nextArchived) setIsPublished(false);

    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: productId,
          isArchived: nextArchived,
          ...(nextArchived ? { isPublished: false } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed.");
      setSuccessMsg(nextArchived ? "Product archived and hidden from store." : "Product restored from archive.");
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!productId) return;
    setDeleting(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/products/${productId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Could not delete product.");
      router.push("/admin/products");
      router.refresh();
    } catch (e: any) {
      setConfirmModal(null);
      setErrorMsg(e.message || "Could not delete product.");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-xs text-charcoal-muted flex items-center justify-center space-x-2">
        <Loader2 className="w-4 h-4 animate-spin text-brand-red" />
        <span>Loading creation editor...</span>
      </div>
    );
  }

  const visibilityStatusLabel = isArchived
    ? "Archived"
    : isPublished
    ? "Published Live"
    : "Draft (Hidden)";

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-16">
      {/* Sticky Top Action Bar */}
      <div className="sticky top-0 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3.5 bg-cream/95 backdrop-blur-xs border-b border-brand-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3 min-w-0">
          <Link
            href={backHref}
            prefetch={false}
            className="p-2 rounded-lg border border-brand-border bg-white hover:bg-brand-neutral text-charcoal shrink-0"
            title="Back to Products"
            aria-label="Back to Products"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center space-x-2">
              <h1 className="font-serif text-xl sm:text-2xl text-charcoal truncate">
                {mode === "create" ? "Add New Creation" : title || "Edit Creation"}
              </h1>
              <span
                className={`px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-medium rounded-full shrink-0 ${
                  isArchived
                    ? "bg-gray-200 text-gray-700"
                    : isPublished
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {visibilityStatusLabel}
              </span>
            </div>
            {slug && (
              <p className="text-[11px] font-mono text-charcoal-light truncate">
                /product/{slug}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {mode === "edit" && slug && (
            <Link
              href={`/product/${slug}?preview=1`}
              prefetch={false}
              target="_blank"
              className="px-3 py-2 text-xs font-medium rounded-lg border border-brand-border bg-white hover:border-charcoal text-charcoal flex items-center space-x-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </Link>
          )}
          {mode === "edit" && (
            <button
              type="button"
              onClick={handleDuplicate}
              disabled={duplicating || saving}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-brand-border bg-white hover:border-charcoal text-charcoal flex items-center space-x-1.5 disabled:opacity-50"
            >
              {duplicating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Copy className="w-3.5 h-3.5" />}
              <span>Duplicate</span>
            </button>
          )}
          <button
            type="submit"
            disabled={saving || uploading}
            aria-busy={saving}
            className="px-5 py-2 bg-brand-red hover:bg-brand-red-hover text-cream text-xs uppercase tracking-wider font-medium rounded-lg flex items-center space-x-1.5 shadow-xs disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>
              {saving ? "Saving..." : mode === "create" ? "Create Product" : "Save Changes"}
            </span>
          </button>
        </div>
      </div>

      {/* Status Alerts */}
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs flex items-start space-x-2">
          <Check className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main 2-column Shopify Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Title & Description */}
          <div className="bg-white rounded-xl border border-brand-border p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="font-serif text-lg text-charcoal">Title &amp; Story</h2>

            <div>
              <label className="block text-xs font-medium text-charcoal mb-1.5">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Forever Rose Crochet Bouquet"
                className="w-full px-3.5 py-2.5 text-sm border border-brand-border rounded-lg focus:outline-none focus:border-charcoal bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-charcoal mb-1.5">
                URL Handle (Slug)
              </label>
              <div className="flex items-center border border-brand-border rounded-lg overflow-hidden bg-brand-neutral/20">
                <span className="px-3 py-2 text-xs text-charcoal-light font-mono border-r border-brand-border">
                  /product/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="auto-generated-from-title"
                  className="flex-1 px-3 py-2 text-xs font-mono bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-charcoal mb-1.5">
                Short Editorial Subtitle
              </label>
              <input
                type="text"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Hand-hooked long-stem roses crafted to bloom effortlessly all year."
                className="w-full px-3.5 py-2 text-xs border border-brand-border rounded-lg focus:outline-none focus:border-charcoal bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-charcoal mb-1.5">
                Full Description *
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe yarn quality, dimensions, gifting story, and artisan craftsmanship..."
                className="w-full px-3.5 py-2.5 text-xs border border-brand-border rounded-lg focus:outline-none focus:border-charcoal bg-white leading-relaxed"
              />
            </div>
          </div>

          {/* 2. Media Gallery & Upload */}
          <div className="bg-white rounded-xl border border-brand-border p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-lg text-charcoal">Product Photos</h2>
                <p className="text-[11px] text-charcoal-muted">
                  Upload photos directly from your phone or computer. Image #1 is the primary store card thumbnail.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="px-3.5 py-2 bg-charcoal hover:bg-brand-red text-cream text-xs font-medium rounded-lg flex items-center space-x-1.5 shrink-0 transition-colors disabled:opacity-50"
              >
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{uploading ? "Uploading..." : "Upload Photos"}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                onChange={(e) => handleUploadFiles(e.target.files)}
                className="hidden"
              />
            </div>

            {/* Drag & drop area */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleUploadFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-brand-border hover:border-brand-red rounded-xl p-5 text-center cursor-pointer bg-brand-neutral/20 hover:bg-brand-neutral/40 transition-colors"
            >
              <ImagePlus className="w-6 h-6 text-charcoal-muted mx-auto mb-1.5" />
              <p className="text-xs font-medium text-charcoal">
                Tap to choose or drag &amp; drop product photos
              </p>
              <p className="text-[11px] text-charcoal-light mt-0.5">
                JPG, PNG, WebP, GIF, AVIF &bull; Up to 4 MB per photo &bull; Up to 10 photos at once
              </p>
              {!storageConfigured && (
                <p className="text-[11px] text-amber-800 mt-1">
                  Local mode note: cloud upload activates on Vercel/Neon storage; built-in motifs &amp; HTTPS URLs also work.
                </p>
              )}
            </div>

            {/* Uploaded / Attached Image Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {images.map((img, idx) => (
                <div
                  key={`${img.url}-${idx}`}
                  className={`flex items-start space-x-3 p-3 rounded-xl border ${
                    idx === 0
                      ? "border-brand-red bg-rose-50/30"
                      : "border-brand-border bg-white"
                  }`}
                >
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-brand-neutral border border-brand-border shrink-0">
                    {/* Use standard img inside CMS editor so any valid preview URL renders instantaneously */}
                    <img
                      src={img.url}
                      alt={img.altText || `Photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 text-[9px] uppercase tracking-wider font-medium bg-brand-red text-cream rounded">
                        Primary
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <input
                      type="text"
                      value={img.altText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setImages((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, altText: val } : item))
                        );
                      }}
                      placeholder="Photo description (alt text)"
                      className="w-full px-2.5 py-1.5 text-[11px] border border-brand-border rounded bg-white focus:outline-none focus:border-charcoal"
                    />

                    <div className="flex flex-wrap items-center gap-1.5">
                      {idx !== 0 && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimaryImage(idx)}
                          className="px-2 py-1 text-[10px] font-medium rounded border border-brand-border hover:border-brand-red hover:text-brand-red flex items-center space-x-1"
                        >
                          <Star className="w-3 h-3" />
                          <span>Set Primary</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleMoveImage(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 rounded border border-brand-border hover:bg-brand-neutral disabled:opacity-30"
                        title="Move earlier"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveImage(idx, 1)}
                        disabled={idx === images.length - 1}
                        className="p-1 rounded border border-brand-border hover:bg-brand-neutral disabled:opacity-30"
                        title="Move later"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="p-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 ml-auto"
                        title="Remove photo"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Optional HTTPS URL / Built-in SVG adder */}
            <div className="pt-2 border-t border-brand-border-subtle flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste https:// image URL..."
                className="flex-1 px-3 py-1.5 text-xs border border-brand-border rounded-lg focus:outline-none focus:border-charcoal"
              />
              <button
                type="button"
                onClick={() => handleAddExternalOrAssetImage(imageUrlInput)}
                className="px-3 py-1.5 text-xs border border-brand-border rounded-lg hover:bg-brand-neutral text-charcoal shrink-0"
              >
                Add URL
              </button>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    const found = BUILTIN_SVGS.find((s) => s.url === e.target.value);
                    handleAddExternalOrAssetImage(e.target.value, found?.label);
                  }
                }}
                className="px-3 py-1.5 text-xs border border-brand-border rounded-lg bg-white text-charcoal shrink-0"
              >
                <option value="">+ Atelier Motif...</option>
                {BUILTIN_SVGS.map((s) => (
                  <option key={s.url} value={s.url}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3. Pricing & Discount */}
          <div className="bg-white rounded-xl border border-brand-border p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="font-serif text-lg text-charcoal">Pricing (INR)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-charcoal mb-1.5">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  min={1}
                  step="1"
                  required
                  value={priceRupees}
                  onChange={(e) => handleBasePriceChange(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-medium border border-brand-border rounded-lg focus:outline-none focus:border-charcoal"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal mb-1.5">
                  Original / Compare-at Price (₹) <span className="text-charcoal-light font-normal">(optional)</span>
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={compareAtPriceRupees}
                  onChange={(e) => setCompareAtPriceRupees(e.target.value)}
                  placeholder="Higher price to show strikethrough discount"
                  className="w-full px-3.5 py-2 text-sm border border-brand-border rounded-lg focus:outline-none focus:border-charcoal"
                />
                {discountBadgeText && (
                  <span className="inline-block mt-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    {discountBadgeText}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 4. Fulfilment Type & Production Lead Time */}
          <div className="bg-white rounded-xl border border-brand-border p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="font-serif text-lg text-charcoal">Fulfilment &amp; Lead Time</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsMadeToOrder(false);
                  if (Number(productionDays) > 2) setProductionDays("0");
                }}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  !isMadeToOrder
                    ? "border-charcoal bg-brand-neutral/40 ring-1 ring-charcoal"
                    : "border-brand-border hover:border-charcoal/40"
                }`}
              >
                <div className="flex items-center space-x-2 text-xs font-semibold text-charcoal">
                  <PackageCheck className="w-4 h-4 text-emerald-700" />
                  <span>Ready to Ship</span>
                </div>
                <p className="text-[11px] text-charcoal-muted mt-1">
                  Tracked from shelf stock. Prevents overselling and reserves stock at checkout.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMadeToOrder(true);
                  if (Number(productionDays) < 1) setProductionDays("3");
                }}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  isMadeToOrder
                    ? "border-charcoal bg-brand-neutral/40 ring-1 ring-charcoal"
                    : "border-brand-border hover:border-charcoal/40"
                }`}
              >
                <div className="flex items-center space-x-2 text-xs font-semibold text-charcoal">
                  <Clock className="w-4 h-4 text-brand-red" />
                  <span>Made to Order</span>
                </div>
                <p className="text-[11px] text-charcoal-muted mt-1">
                  Handcrafted after confirmed payment. Displays craft time separately from courier transit.
                </p>
              </button>
            </div>

            <div className="max-w-xs">
              <label className="block text-xs font-medium text-charcoal mb-1.5">
                Handcrafting / Dispatch Lead Time (business days)
              </label>
              <input
                type="number"
                min={isMadeToOrder ? 1 : 0}
                max={60}
                value={productionDays}
                onChange={(e) => setProductionDays(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-brand-border rounded-lg focus:outline-none focus:border-charcoal"
              />
            </div>
          </div>

          {/* 5. Colours, Sizes & Variants */}
          <div className="bg-white rounded-xl border border-brand-border p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-lg text-charcoal">Variants (Colours, Sizes &amp; Stock)</h2>
                <p className="text-[11px] text-charcoal-muted">
                  Add colour, size, or bundle choices with custom pricing and individual inventory counts.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddVariant}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-brand-border hover:border-charcoal text-charcoal flex items-center space-x-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Option</span>
              </button>
            </div>

            <div className="space-y-3">
              {variants.map((v, idx) => {
                const isHex = v.value.startsWith("#") && /^#[0-9A-Fa-f]{6}$/.test(v.value);
                return (
                  <div
                    key={v.id || `new-${idx}`}
                    className="p-4 rounded-xl border border-brand-border bg-brand-neutral/20 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-charcoal">
                        Option #{idx + 1}: {v.name || "Untitled"}
                      </span>
                      <div className="flex items-center space-x-3">
                        <label className="flex items-center space-x-1.5 text-[11px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={v.isAvailable}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, isAvailable: e.target.checked } : item
                                )
                              )
                            }
                            className="rounded text-brand-red focus:ring-brand-red"
                          />
                          <span>Available</span>
                        </label>
                        {variants.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveVariant(idx)}
                            className="p-1 text-rose-700 hover:bg-rose-50 rounded"
                            title="Remove variant"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="block text-[11px] text-charcoal-muted mb-1">
                          Option Type
                        </label>
                        <select
                          value={v.type}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, type: e.target.value } : item))
                            )
                          }
                          className="w-full px-2.5 py-2 border border-brand-border rounded-lg bg-white"
                        >
                          <option value="Colour">Colour</option>
                          <option value="Size">Size</option>
                          <option value="Edition">Edition</option>
                          <option value="Bundle">Bundle</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-charcoal-muted mb-1">
                          Option Label *
                        </label>
                        <input
                          type="text"
                          required
                          value={v.name}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                            )
                          }
                          placeholder="e.g. Blush Pink or Medium"
                          className="w-full px-2.5 py-2 border border-brand-border rounded-lg bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-charcoal-muted mb-1">
                          Price (₹)
                        </label>
                        <input
                          type="number"
                          min={1}
                          step="1"
                          value={v.variantPriceRupees}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, variantPriceRupees: e.target.value } : item
                              )
                            )
                          }
                          className="w-full px-2.5 py-2 border border-brand-border rounded-lg bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-charcoal-muted mb-1">
                          Stock {v.reservedStock > 0 ? `(${v.reservedStock} held)` : "(units)"}
                        </label>
                        <input
                          type="number"
                          min={v.reservedStock}
                          step="1"
                          value={v.stock}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, stock: e.target.value } : item))
                            )
                          }
                          className="w-full px-2.5 py-2 border border-brand-border rounded-lg bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs items-center">
                      <div>
                        <label className="block text-[11px] text-charcoal-muted mb-1">
                          Swatch Colour / Value
                        </label>
                        <div className="flex items-center space-x-2">
                          <input
                            type="color"
                            value={isHex ? v.value : "#B51F2A"}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                              )
                            }
                            className="w-9 h-8 p-0.5 rounded border border-brand-border bg-white cursor-pointer"
                          />
                          <input
                            type="text"
                            value={v.value}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                              )
                            }
                            placeholder="#B51F2A or Medium"
                            className="flex-1 px-2.5 py-1.5 border border-brand-border rounded-lg bg-white font-mono text-[11px]"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {PRESET_SWATCHES.map((sw) => (
                            <button
                              key={sw.hex}
                              type="button"
                              onClick={() =>
                                setVariants((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, value: sw.hex } : item
                                  )
                                )
                              }
                              className="w-4 h-4 rounded-full border border-charcoal/20 hover:scale-110 transition-transform"
                              style={{ backgroundColor: sw.hex }}
                              title={sw.label}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] text-charcoal-muted mb-1">
                          SKU <span className="text-charcoal-light">(auto-filled if empty)</span>
                        </label>
                        <input
                          type="text"
                          value={v.sku}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, sku: e.target.value } : item))
                            )
                          }
                          placeholder="e.g. ROSE-RED-01"
                          className="w-full px-2.5 py-2 border border-brand-border rounded-lg bg-white font-mono text-[11px]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 6. Materials & Care */}
          <div className="bg-white rounded-xl border border-brand-border p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="font-serif text-lg text-charcoal">Materials &amp; Care</h2>
            <div>
              <label className="block text-xs font-medium text-charcoal mb-1.5">Materials</label>
              <textarea
                rows={2}
                value={materials}
                onChange={(e) => setMaterials(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-brand-border rounded-lg focus:outline-none focus:border-charcoal"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal mb-1.5">
                Care Instructions
              </label>
              <textarea
                rows={2}
                value={careInstructions}
                onChange={(e) => setCareInstructions(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-brand-border rounded-lg focus:outline-none focus:border-charcoal"
              />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-4 space-y-6">
          {/* Visibility Card */}
          <div className="bg-white rounded-xl border border-brand-border p-5 space-y-3 shadow-xs">
            <h2 className="font-serif text-lg text-charcoal">Store Visibility</h2>
            <div className="space-y-2 text-xs">
              <label className="flex items-start space-x-2.5 p-2.5 rounded-lg border border-brand-border cursor-pointer hover:bg-brand-neutral/30">
                <input
                  type="radio"
                  name="visibility"
                  checked={isPublished && !isArchived}
                  onChange={() => {
                    setIsPublished(true);
                    setIsArchived(false);
                  }}
                  className="mt-0.5 text-brand-red focus:ring-brand-red"
                />
                <div>
                  <span className="font-medium text-charcoal block">Published (Live)</span>
                  <span className="text-[11px] text-charcoal-muted">
                    Visible to shoppers across Shop, Search, and Collections immediately.
                  </span>
                </div>
              </label>

              <label className="flex items-start space-x-2.5 p-2.5 rounded-lg border border-brand-border cursor-pointer hover:bg-brand-neutral/30">
                <input
                  type="radio"
                  name="visibility"
                  checked={!isPublished && !isArchived}
                  onChange={() => {
                    setIsPublished(false);
                    setIsArchived(false);
                  }}
                  className="mt-0.5 text-brand-red focus:ring-brand-red"
                />
                <div>
                  <span className="font-medium text-charcoal block">Unpublished Draft</span>
                  <span className="text-[11px] text-charcoal-muted">
                    Hidden from customers; only visible to you via Preview.
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Category Organization */}
          <div className="bg-white rounded-xl border border-brand-border p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg text-charcoal">Category</h2>
              <button
                type="button"
                onClick={() => setShowNewCat(!showNewCat)}
                className="text-[11px] text-brand-red hover:underline font-medium"
              >
                {showNewCat ? "Cancel" : "+ New Category"}
              </button>
            </div>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-brand-border rounded-lg bg-white focus:outline-none focus:border-charcoal"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {showNewCat && (
              <div className="pt-2 flex items-center space-x-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="New category name"
                  className="flex-1 px-2.5 py-1.5 text-xs border border-brand-border rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleQuickAddCategory}
                  disabled={addingCat}
                  className="px-3 py-1.5 bg-charcoal text-cream text-xs rounded-lg disabled:opacity-50"
                >
                  {addingCat ? "..." : "Add"}
                </button>
              </div>
            )}
          </div>

          {/* Merchandising Flags */}
          <div className="bg-white rounded-xl border border-brand-border p-5 space-y-3 shadow-xs">
            <h2 className="font-serif text-lg text-charcoal">Highlights &amp; Badges</h2>
            <div className="space-y-2.5 text-xs">
              <label className="flex items-center justify-between p-2 rounded-lg hover:bg-brand-neutral/30 cursor-pointer">
                <div>
                  <span className="font-medium text-charcoal block">Bestseller</span>
                  <span className="text-[11px] text-charcoal-muted">Shows in Bestselling Creations carousel</span>
                </div>
                <input
                  type="checkbox"
                  checked={isBestseller}
                  onChange={(e) => setIsBestseller(e.target.checked)}
                  className="rounded text-brand-red focus:ring-brand-red"
                />
              </label>

              <label className="flex items-center justify-between p-2 rounded-lg hover:bg-brand-neutral/30 cursor-pointer">
                <div>
                  <span className="font-medium text-charcoal block">Featured Creation</span>
                  <span className="text-[11px] text-charcoal-muted">Prioritized first in storefront sorting</span>
                </div>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded text-brand-red focus:ring-brand-red"
                />
              </label>

              <label className="flex items-center justify-between p-2 rounded-lg hover:bg-brand-neutral/30 cursor-pointer">
                <div>
                  <span className="font-medium text-charcoal block">New Arrival</span>
                  <span className="text-[11px] text-charcoal-muted">Displays &quot;New&quot; badge on product cards</span>
                </div>
                <input
                  type="checkbox"
                  checked={isNew}
                  onChange={(e) => setIsNew(e.target.checked)}
                  className="rounded text-brand-red focus:ring-brand-red"
                />
              </label>
            </div>
          </div>

          {/* Archive & Delete Zone */}
          {mode === "edit" && (
            <div className="bg-white rounded-xl border border-brand-border p-5 space-y-3 shadow-xs">
              <h2 className="font-serif text-lg text-charcoal">Manage Lifecycle</h2>
              <p className="text-[11px] text-charcoal-muted">
                {orderItemCount > 0
                  ? `Referenced in ${orderItemCount} customer order line item(s). Past order records remain preserved if archived or deleted.`
                  : "Not linked to any past orders yet."}
              </p>
              <div className="flex flex-col space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmModal("archive")}
                  className="w-full py-2 px-3 text-xs font-medium rounded-lg border border-brand-border hover:border-charcoal text-charcoal flex items-center justify-center space-x-1.5"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>{isArchived ? "Unarchive Creation" : "Archive Creation"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmModal("delete")}
                  className="w-full py-2 px-3 text-xs font-medium rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 flex items-center justify-center space-x-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Product Permanently</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-charcoal/45 backdrop-blur-xs" onClick={() => setConfirmModal(null)} />
          <div className="relative w-full max-w-md bg-white rounded-2xl border border-brand-border shadow-2xl p-6 space-y-4 z-10">
            <div className="flex items-start space-x-3">
              <div className="p-2 rounded-full bg-rose-50 text-rose-700 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-xl text-charcoal">
                  {confirmModal === "delete"
                    ? "Delete this creation permanently?"
                    : isArchived
                    ? "Restore from Archive?"
                    : "Archive this creation?"}
                </h3>
                <p className="text-xs text-charcoal-muted mt-1 leading-relaxed">
                  {confirmModal === "delete"
                    ? orderItemCount > 0
                      ? `This permanently deletes "${title}" from the catalogue, while keeping all ${orderItemCount} historical customer order line item(s), invoices, and tracking records intact.`
                      : `This permanently removes "${title}" and its variants from your catalogue. This action cannot be undone.`
                    : isArchived
                    ? `Restores "${title}" from archive (stays as Draft until you mark it Published).`
                    : `Hides "${title}" from shoppers immediately while keeping all analytics and inventory history.`}
                </p>
              </div>
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 text-xs border border-brand-border rounded-lg text-charcoal hover:bg-brand-neutral"
              >
                Cancel
              </button>
              {confirmModal === "delete" ? (
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                  className="px-4 py-2 text-xs bg-rose-700 hover:bg-rose-800 text-white rounded-lg font-medium disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Yes, Delete Permanently"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmArchiveToggle}
                  className="px-4 py-2 text-xs bg-charcoal hover:bg-brand-red text-cream rounded-lg font-medium"
                >
                  {isArchived ? "Unarchive" : "Confirm Archive"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
