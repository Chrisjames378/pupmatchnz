import React, { useMemo, useState } from 'react';
import { Minus, Plus, Search, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import type { Product, ProductCategory } from '../types';

interface StorefrontViewProps {
  products: Product[];
  onGoToAdopt: () => void;
}

const CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  'Starter Bundles',
  'Harnesses & Leads',
  'Beds & Crates',
  'Grooming & Care',
  'Treats & Toys',
];

function ProductImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="w-full h-full bg-stone-100 flex flex-col items-center justify-center p-6 text-stone-500">
        <span className="font-display text-lg text-stone-700">PupMatch Essentials</span>
        <span className="text-xs mt-1 text-stone-500">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
    />
  );
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  products,
  onGoToAdopt,
}) => {
  const { addToBag, getItemQtyInBag } = useCart();
  const [bannerOpen, setBannerOpen] = useState(true);
  const [activeCategory, setActiveCategory] = useState<'All' | ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [modalQty, setModalQty] = useState(1);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCategory !== 'All' && p.category !== activeCategory) return false;
      if (q && !`${p.name} ${p.subtitle} ${p.category}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.variants[0].priceNzd - b.variants[0].priceNzd);
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => b.variants[0].priceNzd - a.variants[0].priceNzd);
    }
    return [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [products, activeCategory, searchQuery, sortBy]);

  const openProductModal = (product: Product) => {
    setSelectedProduct(product);
    setSelectedVariantId(product.variants[0]?.id ?? '');
    setModalQty(1);
  };

  const activeVariant =
    selectedProduct?.variants.find((v) => v.id === selectedVariantId) ??
    selectedProduct?.variants[0];

  const scrollToCatalog = () => {
    document.getElementById('store-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Slim dismissible shipping banner */}
      {bannerOpen && (
        <div className="bg-stone-900 text-stone-100 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
            <p className="truncate">
              Free NZ courier over $120 NZD · Same-day Pukekohe pickup · Use code{' '}
              <span className="font-mono font-semibold text-amber-300">PUPMATCH10</span> for 10% off
            </p>
            <button
              type="button"
              onClick={() => setBannerOpen(false)}
              aria-label="Dismiss announcement"
              className="text-stone-400 hover:text-white p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Storefront Split Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="lg:col-span-5 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="text-xs font-medium text-stone-500">
                Pukekohe · Auckland · Hamilton
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.12] tracking-tight text-stone-950">
                Thoughtful essentials for your family’s first dog.
              </h1>
              <p className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-md">
                Calm decompression bedding, no-pull harnesses, and low-shed grooming sets curated for
                small-to-medium rescue dogs settling into New Zealand homes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="px-6 py-3 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-sm font-medium transition-colors duration-150 cursor-pointer"
              >
                Shop Starter Bundles
              </button>
              <button
                type="button"
                onClick={onGoToAdopt}
                className="px-5 py-3 rounded-lg border border-stone-300 hover:border-stone-400 text-stone-800 text-sm font-medium transition-colors duration-150 cursor-pointer"
              >
                Find Adoptable Dogs
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[280px] sm:min-h-[380px] lg:min-h-[440px] bg-stone-100">
            <img
              src="/src/assets/images/hero_pupmatch_family_1797488485241.jpg"
              alt="Gentle Cavoodle resting beside minimalist linen dog bed in a sunlit New Zealand living room"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Featured Catalog */}
      <section id="store-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-950">
              Curated Adoption Essentials
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Sized for small (&lt;10kg) and medium (10–20kg) family companions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search gear, treats..."
                className="pl-9 pr-3 py-2 rounded-lg border border-stone-200 bg-white text-sm text-stone-900 focus:outline-none focus:border-teal-800 w-52"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')}
              aria-label="Sort products"
              className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm text-stone-800 focus:outline-none focus:border-teal-800"
            >
              <option value="featured">Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* 3-Column Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center space-y-2">
            <p className="text-sm text-stone-600">No items match your current filter.</p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setSearchQuery('');
              }}
              className="text-sm font-medium text-teal-900 underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => {
              const primaryVariant = product.variants[0];
              const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
              const outOfStock = totalStock <= 0;
              const inBagPrimary = primaryVariant
                ? getItemQtyInBag(product.id, primaryVariant.id)
                : 0;
              const primaryAtMax =
                Boolean(primaryVariant) && inBagPrimary >= (primaryVariant?.stock ?? 0);

              return (
                <article
                  key={product.id}
                  className="group bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => openProductModal(product)}
                    className="aspect-[4/3] w-full bg-stone-100 overflow-hidden cursor-pointer block text-left"
                  >
                    <ProductImage src={product.imageUrl} alt={product.name} />
                  </button>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-stone-500">
                        <span>{product.category}</span>
                        <span className="tabular-nums">
                          {outOfStock ? 'Sold Out' : `${totalStock} in stock`}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => openProductModal(product)}
                        className="text-left cursor-pointer block"
                      >
                        <h3 className="text-base font-semibold text-stone-950 group-hover:text-teal-900 transition-colors">
                          {product.name}
                        </h3>
                      </button>

                      <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                        {product.subtitle}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-mono text-[15px] font-semibold text-stone-950 tabular-nums">
                          ${primaryVariant.priceNzd} NZD
                        </span>
                        {product.variants.length > 1 && (
                          <span className="block text-[11px] text-stone-500">
                            {product.variants.length} size options
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openProductModal(product)}
                          className="px-3 py-2 rounded-lg border border-stone-200 hover:border-stone-300 text-xs font-medium text-stone-700 transition-colors cursor-pointer"
                        >
                          Options
                        </button>
                        <button
                          type="button"
                          disabled={!primaryVariant || primaryVariant.stock <= 0 || primaryAtMax}
                          onClick={() => primaryVariant && addToBag(product, primaryVariant, 1)}
                          className="px-3.5 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 disabled:bg-stone-300 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {primaryVariant.stock <= 0
                            ? 'Sold Out'
                            : primaryAtMax
                              ? 'Max in Bag'
                              : inBagPrimary > 0
                                ? `Add (${inBagPrimary})`
                                : 'Add to Bag'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Craftsmanship & Adoption Alignment Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-stone-100/80 border border-stone-200 rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-medium text-stone-500">Built for Auckland &amp; Waikato Rescues</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-950">
              Prepared homes mean calmer first weeks.
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed max-w-2xl">
              Every order supports our Pukekohe pickup hub and pairs directly with the PupMatch NZ
              3-3-3 rescue roadmap—helping families welcome gentle small-to-medium companions with
              properly fitted harnesses, quiet resting spaces, and vet-approved New Zealand treats.
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-3 gap-4 border-t lg:border-t-0 lg:border-l border-stone-200 pt-6 lg:pt-0 lg:pl-8">
            <div>
              <p className="font-mono text-2xl font-semibold text-stone-950 tabular-nums">1–2d</p>
              <p className="text-xs text-stone-600 mt-1">AKL &amp; HAM courier</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-stone-950 tabular-nums">$120+</p>
              <p className="text-xs text-stone-600 mt-1">Free NZ shipping</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-stone-950 tabular-nums">30d</p>
              <p className="text-xs text-stone-600 mt-1">Fit exchange guarantee</p>
            </div>
          </div>
        </div>
      </section>

      {/* Product Detail Modal (Contiguous Purchase Module) */}
      {selectedProduct && activeVariant && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProduct(null);
          }}
        >
          <div className="bg-white border border-stone-200 rounded-2xl max-w-3xl w-full overflow-hidden shadow-xl grid grid-cols-1 md:grid-cols-12 max-h-[90vh] overflow-y-auto">
            <div className="md:col-span-6 bg-stone-100 aspect-[4/3] md:aspect-auto">
              <ProductImage src={selectedProduct.imageUrl} alt={selectedProduct.name} />
            </div>

            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-stone-500">
                      {selectedProduct.category} · SKU {selectedProduct.sku}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-stone-950 mt-1">
                      {selectedProduct.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    aria-label="Close product details"
                    className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-baseline justify-between border-b border-stone-100 pb-3">
                  <span className="font-mono text-xl font-semibold text-stone-950 tabular-nums">
                    ${activeVariant.priceNzd} NZD
                  </span>
                  <span className="text-xs font-medium text-teal-800 tabular-nums">
                    {activeVariant.stock > 0 ? `${activeVariant.stock} available` : 'Out of stock'}
                  </span>
                </div>

                <p className="text-sm text-stone-600 leading-relaxed">
                  {selectedProduct.description}
                </p>

                <div className="space-y-1 text-xs text-stone-600">
                  <p>
                    <strong className="text-stone-800">Materials:</strong> {selectedProduct.materials}
                  </p>
                  <p>
                    <strong className="text-stone-800">Fit Guide:</strong> {selectedProduct.sizingNote}
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-stone-800">
                    Select Size / Option
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {selectedProduct.variants.map((v) => {
                      const active = v.id === activeVariant.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariantId(v.id);
                            setModalQty(1);
                          }}
                          className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-teal-900 bg-teal-900 text-white'
                              : 'border-stone-200 bg-white text-stone-800 hover:border-stone-300'
                          }`}
                        >
                          {v.label} · ${v.priceNzd}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {(() => {
                const alreadyInBag = getItemQtyInBag(selectedProduct.id, activeVariant.id);
                const remainingStock = Math.max(0, activeVariant.stock - alreadyInBag);
                return (
                  <div className="flex items-center gap-3 pt-2">
                    <div className="inline-flex items-center border border-stone-200 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                        className="p-2.5 text-stone-600 hover:text-stone-950 cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-sm font-mono tabular-nums">{modalQty}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setModalQty((q) => Math.min(Math.max(1, remainingStock), q + 1))
                        }
                        className="p-2.5 text-stone-600 hover:text-stone-950 cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={remainingStock <= 0}
                      onClick={() => {
                        addToBag(selectedProduct, activeVariant, modalQty);
                        setSelectedProduct(null);
                      }}
                      className="flex-1 py-3 px-5 rounded-lg bg-teal-900 hover:bg-teal-950 disabled:bg-stone-300 text-white text-sm font-medium transition-colors cursor-pointer"
                    >
                      {activeVariant.stock <= 0
                        ? 'Out of Stock'
                        : remainingStock <= 0
                          ? `Max in Bag (${alreadyInBag})`
                          : `Add to Bag · $${activeVariant.priceNzd * modalQty} NZD`}
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
