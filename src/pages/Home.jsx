import { useEffect, useState, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { fetchProducts } from "../api/products";
import ProductCard from "../components/ProductCard";
import ProductRail from "../components/ProductRail";
import ShopByCategory from "../components/ShopByCategory";
import BrandSpotlight from "../components/BrandSpotlight";
import BannerRail from "../components/BannerRail";
import HowItWorks from "../components/HowItWorks";
import WhyChooseUs from "../components/WhyChooseUs";
import CtaBanner from "../components/CtaBanner";
import { groupProducts } from "../utils/variants";
import { CATEGORIES, categoryOf, discountOf } from "../utils/catalog";
import "./Home.css";
import "./Marketplace.css";

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
  gap: "20px",
};

// Panel colours for the category rails, repeated if there are more rails
const RAIL_TONES = ["sky", "mint", "lilac", "sand"];

export default function Home() {
  const [searchParams] = useSearchParams();
  // Search from the header: /?search=apple
  const urlSearchQuery = searchParams.get("search") || "";

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0); // bump to retry after an error

  useEffect(() => {
    let cancelled = false;
    const loadProducts = async () => {
      try {
        setLoading(true);
        setError(null);

        const data = await fetchProducts();

        if (cancelled) return;
        const productList = Array.isArray(data) ? data : data?.products || data?.data || [];
        setProducts(Array.isArray(productList) ? productList : []);
      } catch (err) {
        if (cancelled) return;
        setError(err?.message || "Unable to load products");
        setProducts([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadProducts();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Variants of the same phone/laptop are merged into one card
  const grouped = useMemo(() => groupProducts(products), [products]);

  // ---- search mode: just the matching products
  const searchResults = useMemo(() => {
    const q = urlSearchQuery.toLowerCase().trim();
    if (!q) return [];
    return groupProducts(
      products.filter((product) => {
        const title = String(product.title || product.name || "").toLowerCase();
        const brand = String(product.brand || "").toLowerCase();
        const sku = String(product.sku || "").toLowerCase();
        const model = String(product.model || "").toLowerCase();
        return title.includes(q) || brand.includes(q) || sku.includes(q) || model.includes(q);
      })
    );
  }, [products, urlSearchQuery]);

  // ---- marketplace sections (all built from the real catalogue)
  const deals = useMemo(
    () =>
      grouped
        .filter((p) => discountOf(p) >= 10)
        .sort((a, b) => discountOf(b) - discountOf(a))
        .slice(0, 12),
    [grouped]
  );

  const categoryRails = useMemo(
    () =>
      CATEGORIES.map((category) => ({
        ...category,
        items: grouped.filter((p) => categoryOf(p) === category.slug).slice(0, 12),
      })).filter((rail) => rail.items.length > 0),
    [grouped]
  );

  /* ---------------- search results page ---------------- */
  if (urlSearchQuery.trim()) {
    return (
      <div className="page home-page">
        <section className="mp-results">
          <div className="mp-results-head">
            <h2 className="mp-results-title">Search results for "{urlSearchQuery}"</h2>
            <Link to="/products" className="mp-results-all">View all products →</Link>
          </div>

          {loading ? (
            <p>Loading products...</p>
          ) : error ? (
            <p role="alert" style={{ color: "var(--danger)" }}>Couldn't load products: {error}</p>
          ) : searchResults.length === 0 ? (
            <div className="mp-empty">
              <p>No products found matching "{urlSearchQuery}".</p>
              <Link to="/" className="btn btn-primary" style={{ marginTop: "12px" }}>
                Clear search
              </Link>
            </div>
          ) : (
            <div className="grid" style={gridStyle}>
              {searchResults.map((product, index) => (
                <ProductCard key={product.id || product._id || index} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  /* ---------------- home page ---------------- */
  return (
    <div className="page home-page">
      <BannerRail />

      <div className="mp-stack">
        {loading ? (
          <div aria-busy="true" aria-label="Loading products">
            <div className="mp-skeleton mp-skeleton-title" />
            <div className="mp-skeleton-row">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="mp-skeleton" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div role="alert" className="mp-empty">
            <p style={{ color: "var(--danger)", fontWeight: 600 }}>
              Couldn't load products: {error}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: "12px" }}
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Try again
            </button>
          </div>
        ) : grouped.length === 0 ? (
          <div className="mp-empty">
            <p>No products are available right now. Please check back soon.</p>
          </div>
        ) : (
          <>
            <ShopByCategory products={grouped} />

            {deals.length >= 3 && (
              <ProductRail
                tone="sand"
                title="Top deals"
                subtitle="Biggest savings on electronics right now"
                to="/products?discount=20"
              >
                {deals.map((product, index) => (
                  <ProductCard key={product.id || product._id || index} product={product} />
                ))}
              </ProductRail>
            )}

            {categoryRails.map((rail, index) => (
              <ProductRail
                key={rail.slug}
                tone={RAIL_TONES[index % RAIL_TONES.length]}
                title={`Best of ${rail.name}`}
                to={`/products?category=${rail.slug}`}
              >
                {rail.items.map((product, i) => (
                  <ProductCard key={product.id || product._id || i} product={product} />
                ))}
              </ProductRail>
            ))}

            <BrandSpotlight products={grouped} />
          </>
        )}
      </div>

      <HowItWorks />
      <WhyChooseUs />
      <CtaBanner />
    </div>
  );
}