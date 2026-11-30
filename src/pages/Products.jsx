import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, ChevronUp, SlidersHorizontal, X } from "lucide-react";
import { fetchProducts } from "../api/products";
import ProductCard from "../components/ProductCard";
import BackButton from "../components/BackButton";
import { groupProducts } from "../utils/variants";
import "./Home.css";
import "./Products.css";

const myCategories = [
  { id: "smartphones", name: "Smartphones", slug: "smartphones" },
  { id: "laptops", name: "Laptops", slug: "laptops" },
  { id: "tvs", name: "TVs", slug: "tvs" },
  { id: "accessories", name: "Accessories", slug: "accessories" },
];

const availableBrands = ["Samsung", "Apple", "OnePlus", "Nokia", "Motorola", "Redmi", "realme", "vivo"];

// The filter logic already supported all five ranges, but two of them
// (₹5,000 to ₹20,000, where most phones sit) were missing from the menu.
const priceRanges = [
  { label: "Any Price", val: "all" },
  { label: "Under ₹1,000", val: "under-1000" },
  { label: "₹1,000 - ₹5,000", val: "1000-5000" },
  { label: "₹5,000 - ₹10,000", val: "5000-10000" },
  { label: "₹10,000 - ₹20,000", val: "10000-20000" },
  { label: "Over ₹20,000", val: "over-20000" },
];

/* ---------- small pieces (defined OUTSIDE Products so they are not
   re-created on every render) ---------- */

function FilterSection({ title, open, onToggle, children }) {
  return (
    <div className="filter-section">
      <button
        type="button"
        className="filter-section-btn"
        onClick={onToggle}
        aria-expanded={open}
      >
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

  const urlSearchQuery = searchParams.get("search") || "";

  const [categories] = useState(myCategories);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeBrand, setActiveBrand] = useState("all");
  const [activePriceRange, setActivePriceRange] = useState("all");
  const [activeDiscount, setActiveDiscount] = useState("all");
  const [sort, setSort] = useState("relevance");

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

  const normalizeCategory = (value) => {
    if (value == null) return "";
    return String(value).toLowerCase().trim().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  };

  const hasWord = (text, words) =>
    words.some((w) => new RegExp(`(^|[^a-z0-9])${w}s?($|[^a-z0-9])`).test(text));

  const getProductCategory = (product) => {
    if (!product) return "";
    const textToCheck = normalizeCategory(`${product.title || product.name || ""} ${product.brand || ""} ${product.model || ""} ${product.description || ""}`);
    const has = (word) => hasWord(textToCheck, [word]);

    if (has("laptop") || has("notebook") || has("macbook")) return "laptops";
    if (has("tv") || has("television") || has("led tv")) return "tvs";
    if (has("accessory") || has("headphones") || has("charger") || has("case") || has("audio")) return "accessories";
    if (has("phone") || has("mobile") || has("smartphone") || has("cell") || has("5g") || has("4g") || has("moto") || has("galaxy") || has("iphone") || has("redmi") || has("vivo") || has("oppo") || has("oneplus") || has("realme") || has("nokia") || has("samsung")) return "smartphones";

    return normalizeCategory(product.category || "uncategorized");
  };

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

  const activeQuery = urlSearchQuery.trim() || sidebarSearch.trim();

  const filteredProducts = useMemo(() => {
    let resultList = [...products];

    if (activeCategory !== "all") {
      const selectedCategory = normalizeCategory(activeCategory);
      const categoryAliases = {
        smartphones: ["smartphone", "mobile", "cell", "phone", "moto", "galaxy", "iphone", "redmi", "vivo", "oppo", "oneplus", "realme", "nokia", "5g", "4g"],
        laptops: ["laptop", "notebook", "computer", "macbook"],
        tvs: ["tv", "television", "led tv"],
        accessories: ["accessory", "audio", "headphones", "charger", "case"],
      };
      const activeAliases = categoryAliases[activeCategory] || [selectedCategory];

      resultList = resultList.filter((product) => {
        const productCategory = getProductCategory(product);
        const productTitle = normalizeCategory(product.title || product.name || "");
        return activeAliases.some((alias) => productCategory.includes(alias) || hasWord(productTitle, [alias])) || productCategory.includes(selectedCategory);
      });
    }

    if (activeBrand !== "all") {
      resultList = resultList.filter((product) => {
        const productBrand = normalizeCategory(product.brand || product.manufacturer || product.title || product.name || "");
        return productBrand.includes(normalizeCategory(activeBrand));
      });
    }

    if (activePriceRange !== "all") {
      resultList = resultList.filter((product) => {
        const price = Number(product.price || product.cost || 0);
        if (activePriceRange === "under-1000") return price < 1000;
        if (activePriceRange === "1000-5000") return price >= 1000 && price <= 5000;
        if (activePriceRange === "5000-10000") return price > 5000 && price <= 10000;
        if (activePriceRange === "10000-20000") return price > 10000 && price <= 20000;
        if (activePriceRange === "over-20000") return price > 20000;
        return true;
      });
    }

    if (activeDiscount !== "all") {
      resultList = resultList.filter((product) => {
        const discount = Number(product.discount || product.discountPercentage || product.off || 0);
        return discount >= Number(activeDiscount);
      });
    }

    if (activeQuery) {
      const q = normalizeCategory(activeQuery);
      resultList = resultList.filter((product) => {
        const title = normalizeCategory(product.title || product.name || "");
        const brand = normalizeCategory(product.brand || "");
        const sku = normalizeCategory(product.sku || "");
        const model = normalizeCategory(product.model || "");
        return title.includes(q) || brand.includes(q) || sku.includes(q) || model.includes(q);
      });
    }

    if (sort === "price-asc") resultList.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    if (sort === "price-desc") resultList.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));

    return resultList;
  }, [products, activeCategory, activeBrand, activePriceRange, activeDiscount, activeQuery, sort]);

  const displayProducts = useMemo(() => groupProducts(filteredProducts), [filteredProducts]);

  // replace: true, so typing in the box does not add a history entry per
  // keystroke (that made the Back button need dozens of clicks)
  const handleSidebarSearch = (e) => {
    const val = e.target.value;
    setSidebarSearch(val);
    if (val.trim()) {
      setSearchParams({ search: val }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const clearAllFilters = () => {
    setActiveCategory("all");
    setActiveBrand("all");
    setActivePriceRange("all");
    setActiveDiscount("all");
    setSidebarSearch("");
    setSearchParams({}, { replace: true });
  };

  const resultCount = displayProducts.length;

  return (
    <div className="products-page">

      {/* Top Bar */}
      <div className="products-topbar">
        <div className="products-topbar-row">
          <div className="products-title-wrap">
            <BackButton fallback="/" />
            <h1 className="products-title">
              {urlSearchQuery ? `Search for "${urlSearchQuery}"` : "Products"}
            </h1>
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
            onChange={(e) => setSort(e.target.value)}
          >
            {/* "Newest First" was the old label, but no newest-first sorting
                is applied, so it now says what it really does */}
            <option value="relevance">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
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
            <RadioOption name="category" checked={activeCategory === "all"} onChange={() => setActiveCategory("all")}>
              All categories
            </RadioOption>
            {categories.map((category) => (
              <RadioOption
                key={category.id}
                name="category"
                checked={activeCategory === category.slug}
                onChange={() => setActiveCategory(category.slug)}
              >
                {category.name}
              </RadioOption>
            ))}
          </FilterSection>

          <FilterSection title="Brands" open={openSections.brands} onToggle={() => toggleSection("brands")}>
            <RadioOption name="brand" checked={activeBrand === "all"} onChange={() => setActiveBrand("all")}>
              All Brands
            </RadioOption>
            {availableBrands.map((brand) => (
              <RadioOption
                key={brand}
                name="brand"
                checked={activeBrand === brand}
                onChange={() => setActiveBrand(brand)}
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
                onChange={() => setActivePriceRange(item.val)}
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