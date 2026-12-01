import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CATEGORIES, categoryOf, discountOf, imageFor } from "../utils/catalog";
import "./ShopByCategory.css";

/* Add your descriptions directly into the component so you don't have to change your catalog.js */
const CATEGORY_DESCRIPTIONS = {
  smartphones: "Latest 5G models & flagship phones",
  laptops: "Powerful machines for work & gaming",
  tvs: "Cinematic 4K displays for your home",
  accessories: "Cases, chargers, audio & more",
};

export default function ShopByCategory({ products }) {
  const tiles = CATEGORIES.map((category) => {
    const items = products.filter((p) => categoryOf(p) === category.slug);
    if (items.length === 0) return null;

    const withImage = items.find((p) => imageFor(p));
    const maxOff = Math.max(0, ...items.map(discountOf));

    return {
      ...category,
      count: items.length,
      image: withImage ? imageFor(withImage) : "",
      maxOff,
      desc: CATEGORY_DESCRIPTIONS[category.slug] || "Explore our collection",
    };
  }).filter(Boolean);

  if (tiles.length === 0) return null;

  return (
    <section className="sbc" aria-labelledby="sbc-title">
      <h2 id="sbc-title" className="sbc-title">Shop by category</h2>

      <div className="sbc-grid">
        {tiles.map((tile) => (
          <Link key={tile.slug} to={`/products?category=${tile.slug}`} className="sbc-tile">
            <div className="sbc-img">
              {tile.image && <img src={tile.image} alt="" loading="lazy" />}
            </div>
            <div className="sbc-body">
              <h3>{tile.name}</h3>
              <p className="sbc-off">
                {tile.maxOff >= 5 ? `Up to ${tile.maxOff}% off` : `${tile.count} ${tile.count === 1 ? "product" : "products"}`}
              </p>
              
              {/* Renders the new description */}
              <p className="sbc-desc">{tile.desc}</p>

              <span className="sbc-cta">
                Shop now <ArrowRight size={15} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}