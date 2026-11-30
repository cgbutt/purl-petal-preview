"use client";

import { useState, useMemo, useEffect } from "react";
import { SlidersHorizontal, Grid2X2, Grid3X3, LayoutGrid, X, RotateCcw } from "lucide-react";
import { ProductCard, ProductData } from "./ProductCard";
import { BestsellersRail } from "./BestsellersRail";

interface ProductCatalogueProps {
  initialProducts: ProductData[];
  initialCategory?: string;
  initialCategories?: { id: string; name: string; slug: string }[];
}

export function ProductCatalogue({
  initialProducts,
  initialCategory = "all",
  initialCategories,
}: ProductCatalogueProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug);
    if (typeof window !== "undefined" && window.location.pathname === "/shop") {
      const nextUrl = new URL(window.location.href);
      if (slug === "all") {
        nextUrl.searchParams.delete("category");
      } else {
        nextUrl.searchParams.set("category", slug);
      }
      window.history.replaceState({}, "", nextUrl.toString());
    }
  };
  const [sortBy, setSortBy] = useState<string>("featured");
  const [gridColumns, setGridColumns] = useState<number>(3); // 2, 3, or 4
  const [filterDrawerOpen, setFilterDrawerOpen] = useState<boolean>(false);

  // Filters
  const [priceRange, setPriceRange] = useState<string>("all");
  const [availability, setAvailability] = useState<string>("all");
  const [selectedColor, setSelectedColor] = useState<string>("all");
  const [searchFilter, setSearchFilter] = useState<string>("");

  const categories = useMemo(() => {
    if (initialCategories && initialCategories.length > 0) {
      return [
        { label: "All Creations", slug: "all" },
        ...initialCategories.map((c) => ({ label: c.name, slug: c.slug })),
      ];
    }
    return [
      { label: "All Creations", slug: "all" },
      { label: "Bouquets", slug: "bouquets" },
      { label: "Flowers", slug: "flowers" },
      { label: "Plushies", slug: "plushies" },
      { label: "Accessories", slug: "accessories" },
      { label: "Seasonal", slug: "seasonal" },
    ];
  }, [initialCategories]);

  const colorOptions = [
    { label: "All Colors", value: "all", hex: "#FCFBF9" },
    { label: "Crimson Red", value: "Red", hex: "#B51F2A" },
    { label: "Blush Pink", value: "Pink", hex: "#E8A598" },
    { label: "Cream & Ivory", value: "Cream", hex: "#F5EFE6" },
    { label: "Botanical Green", value: "Green", hex: "#5D7353" },
    { label: "Warm Mocha", value: "Brown", hex: "#C29668" },
  ];

  // Filter & sort logic
  const filteredProducts = useMemo(() => {
    return initialProducts.filter((product) => {
      // Category filter
      if (selectedCategory !== "all" && product.category?.slug !== selectedCategory) {
        return false;
      }

      // Search filter
      if (searchFilter.trim()) {
        const q = searchFilter.toLowerCase();
        const matchesTitle = product.title.toLowerCase().includes(q);
        const matchesDesc = product.shortDescription?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc) return false;
      }

      // Price filter
      const priceRupees = product.pricePaise / 100;
      if (priceRange === "under300" && priceRupees >= 300) return false;
      if (priceRange === "300to600" && (priceRupees < 300 || priceRupees > 600)) return false;
      if (priceRange === "600to1000" && (priceRupees < 600 || priceRupees > 1000)) return false;
      if (priceRange === "above1000" && priceRupees <= 1000) return false;

      // Availability
      if (availability === "in-stock" && product.isMadeToOrder) return false;
      if (availability === "made-to-order" && !product.isMadeToOrder) return false;

      // Color
      if (selectedColor !== "all") {
        const hasColor = product.variants?.some((v) =>
          v.name.toLowerCase().includes(selectedColor.toLowerCase())
        );
        if (!hasColor) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === "bestselling") {
        return (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0);
      }
      if (sortBy === "newest") {
        return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
      }
      if (sortBy === "price-asc") {
        return a.pricePaise - b.pricePaise;
      }
      if (sortBy === "price-desc") {
        return b.pricePaise - a.pricePaise;
      }
      // Featured: bestsellers & new first
      const aScore = (a.isBestseller ? 2 : 0) + (a.isNew ? 1 : 0);
      const bScore = (b.isBestseller ? 2 : 0) + (b.isNew ? 1 : 0);
      return bScore - aScore;
    });
  }, [initialProducts, selectedCategory, searchFilter, priceRange, availability, selectedColor, sortBy]);

  const hasActiveFilters =
    selectedCategory !== "all" ||
    priceRange !== "all" ||
    availability !== "all" ||
    selectedColor !== "all" ||
    searchFilter.trim() !== "";

  const resetFilters = () => {
    setSelectedCategory("all");
    setPriceRange("all");
    setAvailability("all");
    setSelectedColor("all");
    setSearchFilter("");
    setSortBy("featured");
  };

  return (
    <section id="catalogue-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-14">
      {/* Dedicated Horizontal Scrolling Bestsellers Showcase */}
      {selectedCategory === "all" && (
        <>
          <BestsellersRail products={initialProducts} />
          <div className="hairline mb-12" />
        </>
      )}

      {/* Category Pills Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-8 border-b border-brand-border gap-4">
        {/* Horizontal Category Nav */}
        <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar py-1">
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => handleSelectCategory(cat.slug)}
              className={`px-4 py-2 text-xs uppercase tracking-[0.12em] font-sans rounded-full whitespace-nowrap transition-all duration-200 ${
                selectedCategory === cat.slug
                  ? "bg-charcoal text-cream font-medium"
                  : "bg-brand-neutral/70 hover:bg-brand-neutral text-charcoal border border-transparent"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Live Product Counter */}
        <div className="text-xs text-charcoal-muted font-sans shrink-0">
          Showing <span className="font-medium text-charcoal">{filteredProducts.length}</span> creations
        </div>
      </div>

      {/* Control Bar: Filters, Sorting, and Desktop Grid Selectors */}
      <div className="py-6 flex flex-wrap items-center justify-between gap-4 text-xs font-sans border-b border-brand-border-subtle">
        {/* Left: Filter Toggle & Active tags */}
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setFilterDrawerOpen(!filterDrawerOpen)}
            className={`flex items-center space-x-2 px-3 py-1.5 border rounded-md transition-colors ${
              filterDrawerOpen || hasActiveFilters
                ? "border-charcoal bg-brand-neutral text-charcoal"
                : "border-brand-border text-charcoal-muted hover:border-charcoal"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="uppercase tracking-wider">Filters</span>
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-brand-red inline-block" />
            )}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="flex items-center space-x-1 text-charcoal-muted hover:text-brand-red transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Right: Sorting and Grid Switcher */}
        <div className="flex items-center space-x-4 sm:space-x-6">
          {/* Sort By Dropdown */}
          <div className="flex items-center space-x-2">
            <span className="text-charcoal-muted uppercase tracking-wider text-[11px] hidden sm:inline">
              Sort:
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent border border-brand-border px-2.5 py-1.5 rounded-md text-xs text-charcoal focus:outline-none focus:border-charcoal"
            >
              <option value="featured">Featured</option>
              <option value="bestselling">Bestselling</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>

          {/* Desktop Grid Layout Buttons (2, 3, 4 cols) */}
          <div className="hidden md:flex items-center space-x-1 border border-brand-border rounded-md p-0.5">
            <button
              type="button"
              onClick={() => setGridColumns(2)}
              className={`p-1 rounded ${
                gridColumns === 2 ? "bg-charcoal text-cream" : "text-charcoal-muted hover:text-charcoal"
              }`}
              title="2 Columns"
              aria-label="2 Columns grid"
            >
              <Grid2X2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setGridColumns(3)}
              className={`p-1 rounded ${
                gridColumns === 3 ? "bg-charcoal text-cream" : "text-charcoal-muted hover:text-charcoal"
              }`}
              title="3 Columns"
              aria-label="3 Columns grid"
            >
              <Grid3X3 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setGridColumns(4)}
              className={`p-1 rounded ${
                gridColumns === 4 ? "bg-charcoal text-cream" : "text-charcoal-muted hover:text-charcoal"
              }`}
              title="4 Columns"
              aria-label="4 Columns grid"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Filter Tray */}
      {filterDrawerOpen && (
        <div className="py-6 px-4 sm:px-6 bg-brand-neutral/40 rounded-xl my-4 border border-brand-border animate-in fade-in duration-200">
          <div className="flex items-center justify-between pb-4 border-b border-brand-border">
            <span className="font-serif text-base text-charcoal">Refine Catalogue</span>
            <button
              type="button"
              onClick={() => setFilterDrawerOpen(false)}
              className="text-charcoal-muted hover:text-brand-red"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 pt-4 text-xs">
            {/* Price Filter */}
            <div className="space-y-2">
              <label className="uppercase tracking-wider text-[11px] font-semibold text-charcoal block">
                Price Range
              </label>
              <div className="space-y-1 text-charcoal-muted">
                {[
                  { label: "All Prices", value: "all" },
                  { label: "Under ₹300", value: "under300" },
                  { label: "₹300 – ₹600", value: "300to600" },
                  { label: "₹600 – ₹1,000", value: "600to1000" },
                  { label: "Above ₹1,000", value: "above1000" },
                ].map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setPriceRange(p.value)}
                    className={`block w-full text-left py-1 hover:text-brand-red ${
                      priceRange === p.value ? "text-brand-red font-medium" : ""
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Availability */}
            <div className="space-y-2">
              <label className="uppercase tracking-wider text-[11px] font-semibold text-charcoal block">
                Availability
              </label>
              <div className="space-y-1 text-charcoal-muted">
                {[
                  { label: "All Items", value: "all" },
                  { label: "Ready to Ship", value: "in-stock" },
                  { label: "Made to Order", value: "made-to-order" },
                ].map((a) => (
                  <button
                    key={a.value}
                    type="button"
                    onClick={() => setAvailability(a.value)}
                    className={`block w-full text-left py-1 hover:text-brand-red ${
                      availability === a.value ? "text-brand-red font-medium" : ""
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Swatch Selector */}
            <div className="space-y-2">
              <label className="uppercase tracking-wider text-[11px] font-semibold text-charcoal block">
                Primary Hue
              </label>
              <div className="flex flex-wrap gap-2 pt-1">
                {colorOptions.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setSelectedColor(c.value)}
                    className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full border text-[11px] transition-all ${
                      selectedColor === c.value
                        ? "border-charcoal bg-white font-medium"
                        : "border-brand-border bg-brand-neutral/80 hover:border-charcoal"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/10"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* In-Catalogue Search */}
            <div className="space-y-2">
              <label className="uppercase tracking-wider text-[11px] font-semibold text-charcoal block">
                Filter by Keyword
              </label>
              <input
                type="text"
                placeholder="e.g. rose, bear, tree..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-brand-border rounded-md focus:outline-none focus:border-charcoal"
              />
              {searchFilter && (
                <button
                  type="button"
                  onClick={() => setSearchFilter("")}
                  className="text-[11px] text-charcoal-muted hover:text-brand-red"
                >
                  Clear search term
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Grid of Product Cards */}
      <div
        className={`mt-10 grid gap-6 sm:gap-8 grid-cols-2 ${
          gridColumns === 2
            ? "md:grid-cols-2"
            : gridColumns === 4
            ? "md:grid-cols-3 lg:grid-cols-4"
            : "md:grid-cols-3"
        }`}
      >
        {filteredProducts.length === 0 ? (
          <div className="col-span-full py-20 text-center space-y-4">
            <p className="font-serif text-2xl text-charcoal">No pieces match your filters</p>
            <p className="text-xs text-charcoal-muted max-w-sm mx-auto">
              We couldn&apos;t find any crochet creations matching your criteria. Try widening your price range or clearing color selections.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-6 py-2.5 bg-charcoal text-cream text-xs uppercase tracking-wider font-sans hover:bg-brand-red transition-colors rounded-sm"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          filteredProducts.map((product, idx) => (
            <ProductCard key={product.id} product={product} index={idx} />
          ))
        )}
      </div>
    </section>
  );
}

