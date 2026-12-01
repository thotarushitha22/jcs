import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, ChevronUp, SlidersHorizontal, X } from "lucide-react";
import { fetchProducts } from "../api/products";
import ProductCard from "../components/ProductCard";
import BackButton from "../components/BackButton";
import { groupProducts } from "../utils/variants";
import { CATEGORIES, categoryOf, discountOf, brandOf, normalize, priceOf } from "../utils/catalog";
import "./Home.css";
import "./Products.css";

// Used only if the catalogue has no brand data at all
const fallbackBrands = ["Samsung", "Apple", "OnePlus", "Nokia", "Motorola", "Redmi", "realme", "vivo"];

const priceRanges = [
  { label: "Any Price", val: "all" },
  { label: "Under ₹1,000", val: "under-1000" },
  { label: "₹1,000 - ₹5,000", val: "1000-5000" },
  { label: "₹5,000 - ₹10,000", val: "5000-10000" },
  { label: "₹10,000 - ₹20,000", val: "10000-20000" },
  { label: "Over ₹20,000", val: "over-20000" },
];

const discountOptions = [
  { label: "Any discount", val: "all" },
  { label: "10% or more", val: "10" },
  { label: "20% or more", val: "20" },
  { label: "30% or more", val: "30" },
  { label: "40% or more", val: "40" },
];

/* ---------- small pieces (defined OUTSIDE Products so they are not
   re-created on every render) ---------- */

function FilterSection({ title, open, onToggle, children }) {
  return (
    <div className="filter-section">
      <button type="button" className="filter-section-btn" onClick={onToggle} aria-expanded={open}>
        {title}
        {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>
      {open && <div className="filter-section-body">{children}</div>}
    </div>
  );
}

function RadioOption({ name, checked, onChange, children }) {
  return (
    <label className="filter-option">
      <input type="radio" name={name} checked={checked} onChange={onChange} />
      {children}
    </label>
  );
}

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
  gap: "20px",
  paddingBottom: "40px",
};

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();

  /* All filters live in the URL, so links such as /products?category=laptops,
     /products?brand=Apple or /products?discount=20 (category bar, home tiles,
     brand spotlight) just work, and filtered pages can be shared. */
  const urlSearchQuery = searchParams.get("search") || "";
  const activeCategory = searchParams.get("category") || "all";
  const activeBrand = searchParams.get("brand") || "all";
  const activePriceRange = searchParams.get("price") || "all";
  const activeDiscount = searchParams.get("discount") || "all";
  const sort = searchParams.get("sort") || "relevance";

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "all" || value === "relevance") next.delete(key);
    else next.set(key, value);
    // replace: true keeps the Back button useful (no history entry per click)
    setSearchParams(next, { replace: true });
  };

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarSearch, setSidebarSearch] = useState(urlSearchQuery);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Accordion state
  const [openSections, setOpenSections] = useState({
    categories: true,
    brands: true,
    price: true,
    discount: true,
  });

  const toggleSection = (section) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  useEffect(() => {
    setSidebarSearch(urlSearchQuery);
  }, [urlSearchQuery]);

  useEffect(() => {
    let cancelled = false;
    const loadProducts = async () => {
      try {
        setLoading(true);
        const data = await fetchProducts();
        if (cancelled) return;
        const productList = Array.isArray(data) ? data : data?.products || data?.data || [];
        setProducts(Array.isArray(productList) ? productList : []);
      } catch (err) {
        if (cancelled) return;
        setProducts([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadProducts();
    return () => { cancelled = true; };
  }, []);

  // Brands come from the real catalogue (most products first)
  const brandOptions = useMemo(() => {
    const counts = new Map();
    products.forEach((product) => {
      const name = brandOf(product);
      if (!name) return;
      const key = name.toLowerCase();
      const entry = counts.get(key) || { name, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    });

    const list = [...counts.values()].sort((a, b) => b.count - a.count).map((e) => e.name);
    const result = list.length ? list : fallbackBrands;

    // keep a brand that came from the URL visible even if it is spelled differently
    if (activeBrand !== "all" && !result.some((b) => normalize(b) === normalize(activeBrand))) {
      return [activeBrand, ...result];
    }
    return result;
  }, [products, activeBrand]);

  const activeQuery = urlSearchQuery.trim() || sidebarSearch.trim();

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (activeCategory !== "all") {
      list = list.filter((product) => categoryOf(product) === activeCategory);
    }

    if (activeBrand !== "all") {
      const wanted = normalize(activeBrand);
      list = list.filter((product) =>
        normalize(product.brand || product.manufacturer || product.title || product.name || "").includes(wanted)
      );
    }

    if (activePriceRange !== "all") {
      list = list.filter((product) => {
        const price = priceOf(product);
        if (activePriceRange === "under-1000") return price < 1000;
        if (activePriceRange === "1000-5000") return price >= 1000 && price <= 5000;
        if (activePriceRange === "5000-10000") return price > 5000 && price <= 10000;
        if (activePriceRange === "10000-20000") return price > 10000 && price <= 20000;
        if (activePriceRange === "over-20000") return price > 20000;
        return true;
      });
    }

    if (activeDiscount !== "all") {
      list = list.filter((product) => discountOf(product) >= Number(activeDiscount));
    }

    if (activeQuery) {
      const q = normalize(activeQuery);
      list = list.filter((product) => {
        const title = normalize(product.title || product.name || "");
        const brand = normalize(product.brand || "");
        const sku = normalize(product.sku || "");
        const model = normalize(product.model || "");
        return title.includes(q) || brand.includes(q) || sku.includes(q) || model.includes(q);
      });
    }

    if (sort === "price-asc") list.sort((a, b) => priceOf(a) - priceOf(b));
    if (sort === "price-desc") list.sort((a, b) => priceOf(b) - priceOf(a));
    if (sort === "discount-desc") list.sort((a, b) => discountOf(b) - discountOf(a));

    return list;
  }, [products, activeCategory, activeBrand, activePriceRange, activeDiscount, activeQuery, sort]);

  const displayProducts = useMemo(() => groupProducts(filteredProducts), [filteredProducts]);

  const handleSidebarSearch = (event) => {
    const value = event.target.value;
    setSidebarSearch(value);
    setParam("search", value.trim() ? value : "");
  };

  /* ---- "filters applied" chips ---- */
  const categoryName = CATEGORIES.find((c) => c.slug === activeCategory)?.name;
  const chips = [];
  if (activeCategory !== "all") chips.push({ key: "category", label: categoryName || activeCategory });
  if (activeBrand !== "all") chips.push({ key: "brand", label: activeBrand });
  if (activePriceRange !== "all") {
    chips.push({ key: "price", label: priceRanges.find((r) => r.val === activePriceRange)?.label || activePriceRange });
  }
  if (activeDiscount !== "all") chips.push({ key: "discount", label: `${activeDiscount}% or more off` });
  if (activeQuery) chips.push({ key: "search", label: `"${activeQuery}"` });

  const removeChip = (key) => {
    if (key === "search") setSidebarSearch("");
    setParam(key, "");
  };

  const clearAllFilters = () => {
    setSidebarSearch("");
    setSearchParams({}, { replace: true });
  };

  const pageTitle = urlSearchQuery
    ? `Search for "${urlSearchQuery}"`
    : [activeBrand !== "all" ? activeBrand : "", categoryName].filter(Boolean).join(" ") ||
      (activeDiscount !== "all" ? "Top deals" : "Products");

  const resultCount = displayProducts.length;

  return (
    <div className="products-page">

      {/* Top Bar */}
      <div className="products-topbar">
        <div className="products-topbar-row">
          <div className="products-title-wrap">
            <BackButton fallback="/" />
            <h1 className="products-title">{pageTitle}</h1>
          </div>

          {/* Mobile Filter Button (shown by the mobile styles) */}
          <button
            type="button"
            className="mobile-filter-btn"
            onClick={() => setIsMobileFilterOpen(true)}
            style={{
              display: "none", alignItems: "center", gap: "6px", backgroundColor: "#fff",
              padding: "8px 14px", borderRadius: "6px", border: "1px solid #e2e8f0",
              fontWeight: "600", fontSize: "14px", cursor: "pointer"
            }}
          >
            <SlidersHorizontal size={16} /> Filters
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="products-layout">

        {/* SIDEBAR (sticky on desktop, a drawer on mobile) */}
        <aside
          className={`products-sidebar ${isMobileFilterOpen ? "mobile-open" : ""}`}
          style={{
            width: "280px", flexShrink: 0, backgroundColor: "#fff", borderRadius: "12px",
            border: "1px solid #e5e7eb", padding: "24px", overflowY: "auto"
          }}
        >
          {/* Mobile Close Button */}
          <div className="mobile-close-filter" style={{ display: "none", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "700" }}>Filters</h3>
            <button
              type="button"
              aria-label="Close filters"
              onClick={() => setIsMobileFilterOpen(false)}
              style={{ background: "none", border: "none", cursor: "pointer" }}
            >
              <X size={24} />
            </button>
          </div>

          <select
            className="filter-control"
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setParam("sort", e.target.value)}
          >
            <option value="relevance">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount-desc">Discount: High to Low</option>
          </select>

          <input
            className="filter-control"
            type="search"
            aria-label="Filter these products"
            placeholder="Filter these products..."
            value={sidebarSearch}
            onChange={handleSidebarSearch}
          />

          <FilterSection title="Category" open={openSections.categories} onToggle={() => toggleSection("categories")}>
            <RadioOption name="category" checked={activeCategory === "all"} onChange={() => setParam("category", "")}>
              All categories
            </RadioOption>
            {CATEGORIES.map((category) => (
              <RadioOption
                key={category.slug}
                name="category"
                checked={activeCategory === category.slug}
                onChange={() => setParam("category", category.slug)}
              >
                {category.name}
              </RadioOption>
            ))}
          </FilterSection>

          <FilterSection title="Brands" open={openSections.brands} onToggle={() => toggleSection("brands")}>
            <RadioOption name="brand" checked={activeBrand === "all"} onChange={() => setParam("brand", "")}>
              All Brands
            </RadioOption>
            {brandOptions.map((brand) => (
              <RadioOption
                key={brand}
                name="brand"
                checked={normalize(activeBrand) === normalize(brand)}
                onChange={() => setParam("brand", brand)}
              >
                {brand}
              </RadioOption>
            ))}
          </FilterSection>

          <FilterSection title="Price" open={openSections.price} onToggle={() => toggleSection("price")}>
            {priceRanges.map((item) => (
              <RadioOption
                key={item.val}
                name="price"
                checked={activePriceRange === item.val}
                onChange={() => setParam("price", item.val)}
              >
                {item.label}
              </RadioOption>
            ))}
          </FilterSection>

          <FilterSection title="Discount" open={openSections.discount} onToggle={() => toggleSection("discount")}>
            {discountOptions.map((item) => (
              <RadioOption
                key={item.val}
                name="discount"
                checked={activeDiscount === item.val}
                onChange={() => setParam("discount", item.val)}
              >
                {item.label}
              </RadioOption>
            ))}
          </FilterSection>
        </aside>

        {/* Overlay for mobile (darkens background) */}
        {isMobileFilterOpen && (
          <div
            onClick={() => setIsMobileFilterOpen(false)}
            style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 999 }}
          />
        )}

        {/* PRODUCTS GRID */}
        <div style={{ flex: 1, minWidth: 0 }}>

          {chips.length > 0 && (
            <div className="pf-active" aria-label="Filters applied">
              {chips.map((chip) => (
                <span key={chip.key} className="pf-chip">
                  {chip.label}
                  <button type="button" aria-label={`Remove filter ${chip.label}`} onClick={() => removeChip(chip.key)}>
                    <X size={13} />
                  </button>
                </span>
              ))}
              <button type="button" className="pf-clear" onClick={clearAllFilters}>
                Clear all
              </button>
            </div>
          )}

          <div style={{ marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ color: "#6b7280", fontSize: "14px", fontWeight: "500" }} aria-live="polite">
              {loading ? "Loading…" : `${resultCount} ${resultCount === 1 ? "result" : "results"}`}
            </span>
          </div>

          {loading ? (
            <div style={gridStyle} aria-busy="true" aria-label="Loading products">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="card"
                  style={{ height: 360, background: "var(--paper-dim)", border: "none", boxShadow: "none" }}
                />
              ))}
            </div>
          ) : resultCount === 0 ? (
            <div style={{ textAlign: "center", padding: "60px 20px", color: "#6b7280", backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #e5e7eb" }}>
              <p>
                {activeQuery
                  ? `No products found matching "${activeQuery}".`
                  : "No products match the selected filters."}
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={clearAllFilters}
                style={{ marginTop: "12px" }}
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div style={gridStyle}>
              {displayProducts.map((product, index) => (
                <ProductCard key={product.id || product._id || index} product={product} />
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}