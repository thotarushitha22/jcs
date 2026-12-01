import { Link } from "react-router-dom";
import { brandOf, imageFor, priceOf, rupees } from "../utils/catalog";
import "./BrandSpotlight.css";

/* Flipkart-style "Brands in Spotlight": the brands that have the most products
   in your catalogue, each linking to /products?brand=Name. */

export default function BrandSpotlight({ products }) {
  const byBrand = new Map();

  products.forEach((product) => {
    const name = brandOf(product);
    if (!name) return;
    const key = name.toLowerCase();
    const entry = byBrand.get(key) || { name, items: [] };
    entry.items.push(product);
    byBrand.set(key, entry);
  });

  const brands = [...byBrand.values()]
    .sort((a, b) => b.items.length - a.items.length)
    .slice(0, 6)
    .map((entry) => {
      const withImage = entry.items.find((p) => imageFor(p));
      const prices = entry.items.map(priceOf).filter((n) => n > 0);
      return {
        name: entry.name,
        count: entry.items.length,
        image: withImage ? imageFor(withImage) : "",
        from: prices.length ? Math.min(...prices) : 0,
      };
    });

  if (brands.length < 2) return null;

  return (
    <section className="bs" aria-labelledby="bs-title">
      <h2 id="bs-title" className="bs-title">Brands in spotlight</h2>

      <div className="bs-grid">
        {brands.map((brand) => (
          <Link
            key={brand.name}
            to={`/products?brand=${encodeURIComponent(brand.name)}`}
            className="bs-tile"
          >
            <div className="bs-img">
              {brand.image && <img src={brand.image} alt="" loading="lazy" />}
            </div>
            <h3>{brand.name}</h3>
            {brand.from > 0 && <p className="bs-from">From {rupees(brand.from)}</p>}
            <p className="bs-count">
              {brand.count} {brand.count === 1 ? "product" : "products"}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}