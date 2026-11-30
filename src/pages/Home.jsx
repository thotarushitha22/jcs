import { useEffect, useState, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { fetchProducts } from "../api/products";
import ProductCard from "../components/ProductCard";
import { groupProducts } from "../utils/variants";
import BannerRail from "../components/BannerRail";
import HowItWorks from "../components/HowItWorks";
import WhyChooseUs from "../components/WhyChooseUs";
import CtaBanner from "../components/CtaBanner";
import "./Home.css";

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
  gap: "20px",
};

export default function Home() {
  const [searchParams] = useSearchParams();
  // Get the search query from the URL (e.g., "?search=apple")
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

        // Fetch all products from the backend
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

  // Filter the products based on the search query
  const displayProducts = useMemo(() => {
    let result = [...products];

    if (urlSearchQuery.trim()) {
      const q = urlSearchQuery.toLowerCase().trim();
      result = result.filter((product) => {
        const title = String(product.title || product.name || "").toLowerCase();
        const brand = String(product.brand || "").toLowerCase();
        const sku = String(product.sku || "").toLowerCase();
        const model = String(product.model || "").toLowerCase();

        return title.includes(q) || brand.includes(q) || sku.includes(q) || model.includes(q);
      });
    }

    return groupProducts(result);
  }, [products, urlSearchQuery]);

  // If searching, show all results. Otherwise show 10 (2 rows) on the homepage.
  const visibleProducts = urlSearchQuery ? displayProducts : displayProducts.slice(0, 10);

  return (
    // "home-page" removes the generic .page padding so the banner sits right under the header
    <div className="page home-page">
      <BannerRail />

      <section
        style={{
          padding: "32px 20px 0",
          maxWidth: "1400px",
          margin: "0 auto",
          marginBottom: "64px",
        }}
      >
        {/* flexWrap + gap so the heading and link stack nicely on mobile */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "24px",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <h2
            style={{
              fontSize: "26px",
              fontWeight: "800",
              color: "var(--ink)",
              margin: 0,
              lineHeight: 1.2,
            }}
          >
            {urlSearchQuery ? `Search Results for "${urlSearchQuery}"` : "Featured Products"}
          </h2>

          <Link
            to="/products"
            style={{
              textDecoration: "none",
              color: "var(--signal)",
              fontSize: "15px",
              fontWeight: "600",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              whiteSpace: "nowrap",
            }}
          >
            View All →
          </Link>
        </div>

        {loading ? (
          // Grey placeholders instead of a bare "Loading..." line
          <div className="grid" style={gridStyle} aria-busy="true" aria-label="Loading products">
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className="card"
                style={{ height: 360, background: "var(--paper-dim)", border: "none", boxShadow: "none" }}
              />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            style={{
              textAlign: "center",
              padding: "48px 20px",
              background: "#fff",
              borderRadius: "12px",
              border: "1px solid var(--paper-line)",
            }}
          >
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
        ) : visibleProducts.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "60px 20px",
              backgroundColor: "#fff",
              borderRadius: "12px",
              border: "1px solid var(--paper-line)",
            }}
          >
            <p style={{ fontSize: "16px", color: "var(--slate)" }}>
              {urlSearchQuery
                ? `No products found matching "${urlSearchQuery}".`
                : "No products are available right now. Please check back soon."}
            </p>
            {urlSearchQuery && (
              <Link to="/" className="btn btn-primary" style={{ marginTop: "12px" }}>
                Clear search
              </Link>
            )}
          </div>
        ) : (
          <div className="grid" style={gridStyle}>
            {visibleProducts.map((product, index) => (
              <ProductCard key={product.id || product._id || index} product={product} />
            ))}
          </div>
        )}
      </section>

      <HowItWorks />
      <WhyChooseUs />
      <CtaBanner />
    </div>
  );
}