"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, X, ArrowRight } from "lucide-react";
import { useSearchStore } from "@/lib/search-store";
import { formatINR } from "@/lib/utils";

interface SearchProduct {
  id: string;
  name: string;
  slug: string;
  category: string;
  pricePaise: number;
  image: string;
}

export function SearchModal() {
  const { isOpen, closeSearch, query, setQuery } = useSearchStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const requestSeqRef = useRef(0);
  const [products, setProducts] = useState<SearchProduct[]>([]);
  const [settledQuery, setSettledQuery] = useState("");
  const [isPending, setIsPending] = useState(false);

  const trimmedQuery = query.trim();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !trimmedQuery) {
      requestSeqRef.current += 1;
      setProducts([]);
      setSettledQuery("");
      setIsPending(false);
      return;
    }

    const seq = ++requestSeqRef.current;
    const controller = new AbortController();
    setIsPending(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmedQuery)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        // Ignore stale or aborted responses from superseded queries
        if (seq !== requestSeqRef.current || controller.signal.aborted) return;
        setProducts(data.products || []);
        setSettledQuery(trimmedQuery);
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          console.error("Search error", err);
        }
      } finally {
        if (seq === requestSeqRef.current && !controller.signal.aborted) {
          setIsPending(false);
        }
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedQuery, isOpen]);

  const showPendingState = Boolean(trimmedQuery) && (isPending || settledQuery !== trimmedQuery);

  if (!isOpen) return null;

  const quickCategories = [
    { label: "Forever Rose", q: "rose" },
    { label: "Bouquets", q: "bouquet" },
    { label: "Plushies", q: "plushie" },
    { label: "Christmas & Holiday", q: "christmas" },
    { label: "Gifts under ₹500", q: "under500" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-charcoal/50 backdrop-blur-xs transition-opacity duration-300"
        onClick={closeSearch}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl bg-cream border border-brand-border rounded-xl shadow-2xl z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Search Input Bar */}
        <div className="p-4 sm:p-6 border-b border-brand-border flex items-center space-x-3 bg-white">
          <Search className="w-5 h-5 text-charcoal-light shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search crochet bouquets, plushies, charms..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-base sm:text-lg text-charcoal placeholder:text-charcoal-light/70 focus:outline-none font-serif"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs uppercase tracking-wider text-charcoal-light hover:text-charcoal px-2 py-1"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={closeSearch}
            className="p-1.5 text-charcoal-light hover:text-brand-red rounded-full"
            aria-label="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Suggestions */}
        {!trimmedQuery && (
          <div className="p-6">
            <p className="text-[11px] uppercase tracking-[0.15em] font-sans text-charcoal-light mb-3">
              Popular Searches
            </p>
            <div className="flex flex-wrap gap-2">
              {quickCategories.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setQuery(item.q)}
                  className="px-3 py-1.5 text-xs bg-brand-neutral hover:bg-brand-border text-charcoal rounded-full transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Search Results */}
        {trimmedQuery && (
          <div id="search-modal-results" className="max-h-96 overflow-y-auto p-4 sm:p-6">
            {showPendingState ? (
              <p className="text-xs text-charcoal-muted text-center py-8">Searching botanical archives...</p>
            ) : products.length === 0 ? (
              <div className="text-center py-8">
                <p className="font-serif text-lg text-charcoal">No creations found</p>
                <p className="text-xs text-charcoal-muted mt-1">
                  Try searching for &quot;bouquet&quot;, &quot;rose&quot;, &quot;plushie&quot;, or browse our{" "}
                  <Link href="/shop" onClick={closeSearch} className="text-brand-red underline">
                    complete catalogue
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] uppercase tracking-[0.15em] font-sans text-charcoal-light">
                  {products.length} {products.length === 1 ? "Result" : "Results"}
                </p>
                <div className="divide-y divide-brand-border-subtle">
                  {products.map((p) => (
                    <Link
                      key={p.id}
                      href={`/product/${p.slug}`}
                      onClick={closeSearch}
                      className="flex items-center justify-between py-3 hover:bg-brand-neutral/50 px-2 rounded-md transition-colors group"
                    >
                      <div className="flex items-center space-x-3.5">
                        <div className="relative w-12 h-12 rounded-md bg-brand-neutral overflow-hidden shrink-0 border border-brand-border">
                          <Image src={p.image} alt={p.name} fill sizes="48px" className="object-cover" />
                        </div>
                        <div>
                          <h4 className="font-serif text-sm text-charcoal group-hover:text-brand-red transition-colors">
                            {p.name}
                          </h4>
                          <span className="text-[11px] text-charcoal-muted uppercase tracking-wider font-sans">
                            {p.category}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className="font-sans text-sm font-semibold text-charcoal">
                          {formatINR(p.pricePaise)}
                        </span>
                        <ArrowRight className="w-4 h-4 text-charcoal-light group-hover:text-brand-red transition-colors" />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

