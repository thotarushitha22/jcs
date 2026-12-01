import { Children, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import "./ProductRail.css";

/* Horizontal product carousel (Amazon / Flipkart / Apple style).
   <ProductRail title="Top deals" to="/products?discount=20" tone="sand">
     {products.map((p) => <ProductCard key={p.id} product={p} />)}
   </ProductRail>
   tone: "plain" | "sky" | "mint" | "sand" | "lilac"  (panel background) */

export default function ProductRail({ title, subtitle, to, tone = "plain", children }) {
  const trackRef = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const count = Children.count(children);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    update();
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update, count]);

  const scrollByPage = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: "smooth" });
  };

  if (count === 0) return null;

  return (
    <section className={`rail rail-${tone}`} aria-label={title}>
      <div className="rail-head">
        <div>
          <h2 className="rail-title">{title}</h2>
          {subtitle && <p className="rail-sub">{subtitle}</p>}
        </div>
        {to && (
          <Link className="rail-all" to={to}>
            View all <ArrowRight size={16} />
          </Link>
        )}
      </div>

      <div className="rail-body">
        <button
          type="button"
          className="rail-arrow rail-prev"
          aria-label={`Scroll ${title} left`}
          disabled={edges.start}
          onClick={() => scrollByPage(-1)}
        >
          <ChevronLeft size={22} />
        </button>

        <div className="rail-track" ref={trackRef} onScroll={update}>
          {Children.map(children, (child) => (
            <div className="rail-item">{child}</div>
          ))}
        </div>

        <button
          type="button"
          className="rail-arrow rail-next"
          aria-label={`Scroll ${title} right`}
          disabled={edges.end}
          onClick={() => scrollByPage(1)}
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </section>
  );
}