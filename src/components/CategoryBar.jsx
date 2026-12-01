import { Link, useLocation } from "react-router-dom";
import { LayoutGrid, Smartphone, Laptop, Tv, Headphones, BadgePercent } from "lucide-react";
import "./CategoryBar.css";

/* Flipkart / Amazon style category strip that sits under the header.
   Every item is a normal link, e.g. /products?category=laptops, so the
   Products page filters itself from the URL. */

const ITEMS = [
  { key: "foryou", label: "For You", to: "/", icon: LayoutGrid },
  { key: "smartphones", label: "Smartphones", to: "/products?category=smartphones", icon: Smartphone },
  { key: "laptops", label: "Laptops", to: "/products?category=laptops", icon: Laptop },
  { key: "tvs", label: "TVs", to: "/products?category=tvs", icon: Tv },
  { key: "accessories", label: "Accessories", to: "/products?category=accessories", icon: Headphones },
  { key: "deals", label: "Top Deals", to: "/products?discount=20", icon: BadgePercent },
];

export default function CategoryBar() {
  const { pathname, search } = useLocation();

  // Only on the home page and the product listing (like Flipkart)
  if (pathname !== "/" && pathname !== "/products") return null;

  const params = new URLSearchParams(search);

  const isActive = (item) => {
    if (item.key === "foryou") return pathname === "/" && !params.get("search");
    if (pathname !== "/products") return false;
    if (item.key === "deals") return Number(params.get("discount")) >= 20 && !params.get("category");
    return params.get("category") === item.key;
  };

  return (
    <div className="cb" role="navigation" aria-label="Shop by category">
      <div className="cb-inner">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.key}
              to={item.to}
              className={`cb-item ${active ? "cb-item-active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span className="cb-icon"><Icon size={22} /></span>
              <span className="cb-label">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}