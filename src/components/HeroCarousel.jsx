import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { getActiveCampaign } from "./festivals";
import FestiveArt from "./FestiveArt";
import "./HeroCarousel.css";

const AUTOPLAY_MS = 6000;
const pad = (n) => String(n).padStart(2, "0");

export default function HeroCarousel() {
  // Picks today's festival or sale once, when the page loads.
  const campaign = useMemo(() => getActiveCampaign(), []);
  const slides = campaign.slides;
  const festive = campaign.id !== "default";

  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback(
    (i) => setActive((i + slides.length) % slides.length),
    [slides.length]
  );

  // Autoplay: pauses on hover/focus, restarts after every manual change,
  // and is switched off for people who prefer reduced motion.
  useEffect(() => {
    if (slides.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(
      () => setActive((a) => (a + 1) % slides.length),
      AUTOPLAY_MS
    );
    return () => clearTimeout(t);
  }, [active, paused, slides.length]);

  const slide = slides[active];
  const theme = campaign.theme;
  const vars = theme && {
    "--hc-from": theme.from,
    "--hc-to": theme.to,
    "--hc-accent": theme.accent,
  };

  const badge = slide.badge || slide.tag; // optional small pill above the eyebrow
  const cta = slide.cta;
  const ctaInternal = cta && cta.href.startsWith("/");

  return (
    <section
      className={`hero-carousel ${festive ? "hc-festive" : ""}`}
      style={vars}
      aria-roledescription="carousel"
      aria-label="Featured offers"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((s, i) => (
        <div
          key={s.id}
          className={`hc-slide ${i === active ? "hc-active" : ""}`}
          style={{ backgroundImage: `url(${s.image || campaign.image})` }}
          aria-hidden="true"
        />
      ))}
      {festive && <div className="hc-tint" />}
      <div className="hc-overlay" />
      {festive && <FestiveArt id={campaign.id} />}

      <div className="hc-inner" aria-live={paused ? "polite" : "off"}>
        {badge && <span className="hc-pill">{badge}</span>}
        {slide.eyebrow && <span className="hc-eyebrow">{slide.eyebrow}</span>}
        <h1 className="hc-title">{slide.title}</h1>
        <p className="hc-sub">{slide.sub}</p>

        {cta &&
          (ctaInternal ? (
            <Link to={cta.href} className="hc-cta">
              <ShoppingBag size={18} />
              {cta.label}
              <ChevronRight size={18} />
            </Link>
          ) : (
            <a href={cta.href} className="hc-cta">
              <ShoppingBag size={18} />
              {cta.label}
              <ChevronRight size={18} />
            </a>
          ))}
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            className="hc-arrow hc-prev"
            onClick={() => go(active - 1)}
            aria-label="Previous slide"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            type="button"
            className="hc-arrow hc-next"
            onClick={() => go(active + 1)}
            aria-label="Next slide"
          >
            <ChevronRight size={22} />
          </button>

          <div className="hc-dots" role="tablist" aria-label="Choose slide">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                className={`hc-dot ${i === active ? "hc-dot-active" : ""}`}
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>

          <span className="hc-counter" aria-hidden="true">
            {pad(active + 1)} / {pad(slides.length)}
          </span>
        </>
      )}
    </section>
  );
}