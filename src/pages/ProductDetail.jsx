import { useEffect, useState } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import {
  Star,
  MapPin,
  HelpCircle,
  ShieldCheck,
  RotateCcw,
  Zap,
  Lock,
  BadgeCheck,
  Cpu,
  MemoryStick,
  Camera,
  Monitor,
  BatteryFull,
  Tv,
  Volume2,
  Plug,
  Globe,
  Headphones,
  Bluetooth,
  Weight,
  Layers,
  Smartphone,
} from "lucide-react";
import { fetchProduct, fetchRelatedProducts, fetchProducts } from "../api/products";
import { buildOptions, groupKey, imageOf } from "../utils/variants";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import ProductCard from "../components/ProductCard";
import CustomerReviews from "../components/CustomerReviews";
import WishlistButton from "../components/WishlistButton";
import BackButton from "../components/BackButton";
import "./ProductDetail.css";

const SUPPORT_EMAIL = "tech.support@jcsglobal.in";

/* ---------- helpers ---------- */

// Values such as "N/A" or "Not specified" are treated as "no data" and hidden
const EMPTY_VALUE = /^(n\/?a|not specified|not available|none|null|undefined|-+|—)$/i;
const clean = (value) => {
  if (value === undefined || value === null) return "";
  const text = String(value).trim();
  return EMPTY_VALUE.test(text) ? "" : text;
};

// Cut long text at a word boundary instead of in the middle of a word
const truncate = (text, max) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trim()}…`;
};

/* Some descriptions contain a run-together "**Specifications:** - Processor: …
   - RAM: …" block. Split it into a clean intro paragraph plus label/value pairs. */
function parseOverview(raw) {
  const text = String(raw || "").trim();
  if (!text) return { intro: "", extras: [] };

  const marker = text.match(/\*\*\s*specifications?\s*:?\s*\*\*/i);
  const intro = (marker ? text.slice(0, marker.index) : text).replace(/\*\*/g, "").trim();
  const rest = marker ? text.slice(marker.index + marker[0].length) : "";

  const extras = rest
    .split(/(?:^|\s)-\s+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const colon = item.indexOf(":");
      if (colon < 1) return null;
      const label = item.slice(0, colon).trim();
      const value = clean(item.slice(colon + 1).replace(/\*\*/g, ""));
      return label.length <= 30 && value ? { label, value } : null;
    })
    .filter(Boolean);

  return { intro, extras };
}

const LABEL_ALIASES = {
  storage: "storage capacity",
  display: "screen size",
  color: "colour",
  memory: "ram",
};

export default function ProductDetail() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [siblings, setSiblings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  const [pincode, setPincode] = useState("");
  const [deliveryStatus, setDeliveryStatus] = useState(null);

  const [selected, setSelected] = useState({
    storage: "",
    colors: "",
  });

  useEffect(() => {
    let cancelled = false;

    // Variant links change the id but not the scroll position
    window.scrollTo({ top: 0 });

    setLoading(true);
    setError(null);
    setSiblings([]);

    fetchProduct(id)
      .then((data) => {
        if (cancelled) return;

        // NOTE: the old code invented variants (128/256/512 GB, "Midnight Black"
        // ...) for products without any. Only real data is used now.
        const productData = data;

        setProduct(productData);
        setQty(1);
        setActiveImage(0);

        const storageOptions =
          productData.variants?.storage ||
          productData.variants?.gb ||
          (Array.isArray(productData.storage)
            ? productData.storage
            : productData.storage
              ? [productData.storage]
              : []);

        const colorOptions =
          productData.variants?.colors ||
          productData.variants?.colour ||
          productData.variants?.colorOptions ||
          (Array.isArray(productData.colour)
            ? productData.colour
            : productData.colour
              ? [productData.colour]
              : []);

        setSelected({
          storage: storageOptions[0] || "",
          colors: colorOptions[0] || "",
        });

        const key = groupKey(productData);
        if (key) {
          fetchProducts()
            .then((res) => {
              if (cancelled) return;
              const list = Array.isArray(res) ? res : res?.products || [];
              setSiblings(list.filter((p) => groupKey(p) === key));
            })
            .catch(() => {
              if (!cancelled) setSiblings([]);
            });
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    fetchRelatedProducts(id)
      .then((data) => {
        if (!cancelled) setRelated(data);
      })
      .catch(() => {
        if (!cancelled) setRelated([]);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (product?.title) document.title = `${product.title} | JCS Global`;
  }, [product]);

  if (loading) {
    return (
      <div className="page container pd-loading">
        Loading product...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="page container pd-loading">
        <p>
          That listing is not available anymore.{" "}
          <Link to="/products">Back to browse</Link>
        </p>
      </div>
    );
  }

  const price = Number(product.price || 0);
  const mrp = Number(
    product.mrp ||
      product.mrpPrice ||
      product.originalPrice ||
      0
  );
  const discountPct = mrp > price && price > 0 ? Math.round((1 - price / mrp) * 100) : 0;

  const rawGallery = (() => {
    if (Array.isArray(product.images) && product.images.length > 0) {
      return product.images;
    }
    const singleImage = product.image || product.imageUrl || product.img;
    return singleImage ? [singleImage] : [];
  })();

  const gallery = rawGallery.map((img) => (typeof img === "object" && img !== null ? img.url : img));
  const outOfStock = Number(product.stock || 0) <= 0;

  const options = siblings.length > 1 ? buildOptions(siblings, product) : null;
  const pid = (p) => p.id || p._id;

  // Zoom follows the cursor, so every corner of the photo can be inspected
  const handleZoomMove = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    event.currentTarget.style.setProperty("--zx", `${x}%`);
    event.currentTarget.style.setProperty("--zy", `${y}%`);
  };

  const handleAdd = () => {
    if (outOfStock) return;
    addToCart({ ...product, selectedVariants: selected }, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const isSignedIn = () => {
    let stored = {};
    try {
      stored = JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      stored = {};
    }
    return Boolean(localStorage.getItem("token") && (user?.email || stored?.email));
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    if (!isSignedIn()) {
      toast.error("Please sign in to buy this product.");
      navigate("/login", {
        state: {
          from: location.pathname,
          message: "Please sign in to continue with your purchase.",
        },
      });
      return;
    }
    addToCart({ ...product, selectedVariants: selected }, qty);
    navigate("/checkout");
  };

  const increaseQuantity = () => setQty((currentQty) => currentQty + 1);
  const decreaseQuantity = () => setQty((currentQty) => Math.max(1, currentQty - 1));

  const checkDelivery = (event) => {
    event?.preventDefault?.();
    if (/^[1-6][0-9]{5}$/.test(pincode)) {
      setDeliveryStatus("ok");
    } else {
      setDeliveryStatus("unavailable");
    }
  };

  const selectVariant = (group, value) => {
    setSelected((previous) => ({ ...previous, [group]: value }));
    if (group === "colors") {
      const matchingIndex = rawGallery.findIndex(
        (img) => typeof img === "object" && img !== null && img.color?.toLowerCase() === value.toLowerCase()
      );
      if (matchingIndex !== -1) setActiveImage(matchingIndex);
    }
  };

  /* ---------- product data (only real values; "N/A" is dropped) ---------- */

  const categoryName = clean(
    typeof product.category === "object" ? product.category?.name : product.category
  );
  const rawOverview = product.overview || product.description || product.details || product.about;
  const { intro: overviewIntro, extras: overviewExtras } = parseOverview(rawOverview);

  const extra = (label) =>
    overviewExtras.find((item) => item.label.toLowerCase() === label)?.value || "";

  const prodColour = clean(product.colour || product.color);
  const prodStorage = clean(product.storage || product.storageCapacity || product.gb);
  const prodRam = clean(product.ram || product.memory);

  const variantStorage =
    product.variants?.storage ||
    product.variants?.gb ||
    (Array.isArray(product.storage) ? product.storage : product.storage ? [product.storage] : []);

  const variantColors =
    product.variants?.colors ||
    product.variants?.colour ||
    product.variants?.colorOptions ||
    (Array.isArray(product.colour) ? product.colour : product.colour ? [product.colour] : []);

  // ----- specifications grid: real fields first, then pairs found in the description
  const baseSpecs = [
    ["Brand", product.brand],
    ["Model", product.model],
    ["Category", categoryName],
    ["Colour", prodColour],
    ["Storage Capacity", prodStorage],
    ["RAM", prodRam],
    ["Screen Size", product.screenSize],
    ["Processor", product.processor],
    ["Battery", product.battery],
    ["Weight", product.weight],
    ["Min. order quantity", product.moq],
  ]
    .map(([label, value]) => [label, clean(value)])
    .filter(([, value]) => value);

  const haveLabels = new Set(baseSpecs.map(([label]) => label.toLowerCase()));
  const extraSpecs = overviewExtras
    .filter((item) => {
      const key = item.label.toLowerCase();
      return !haveLabels.has(key) && !haveLabels.has(LABEL_ALIASES[key]);
    })
    .map((item) => [item.label, item.value]);

  const specs = [...baseSpecs, ...extraSpecs];

  // ----- highlights
  const typeText = `${categoryName} ${product.title || ""}`.toLowerCase();
  const isLaptop = /laptop|notebook|macbook/.test(typeText);
  const isTv = /\btv\b|television/.test(typeText);
  const isAccessory = /accessor|audio|headphone|earphone|charger/.test(typeText);

  const getHighlights = () => {
    const list = [];
    const add = (Icon, text) => {
      const value = clean(text);
      if (value) list.push({ Icon, text: value });
    };
    const ramStorage = [prodRam, prodStorage].filter(Boolean).join(" | ");

    if (isLaptop) {
      add(MemoryStick, ramStorage);
      add(Cpu, product.processor);
      add(Monitor, product.screenSize || extra("display"));
      add(Zap, extra("graphics"));
      add(Globe, extra("operating system"));
      add(Weight, product.weight);
      add(BatteryFull, product.battery);
    } else if (isTv) {
      add(Tv, product.screenSize);
      add(Volume2, product.audio);
      add(Plug, product.ports);
      add(Globe, product.os);
    } else if (isAccessory) {
      add(Bluetooth, product.connectivity);
      add(BatteryFull, product.battery);
      add(Headphones, product.build);
    } else {
      add(MemoryStick, ramStorage);
      add(Cpu, product.processor);
      add(Camera, product.rearCamera);
      add(Camera, product.frontCamera);
      add(Smartphone, product.screenSize);
      add(BatteryFull, product.battery);
    }
    return list;
  };

  const highlights = getHighlights();

  // ----- variants: only shown when there is a real choice (2+ options)
  const siblingStorageChoice = options && options.storage.length > 1;
  const siblingColourChoice = options && options.colour.length > 1;

  const warrantyText =
    clean(product.warranty) ||
    (extra("warranty") ? `Warranty: ${extra("warranty")}.` : "") ||
    "Covered by the manufacturer's warranty. Contact our support team for terms specific to this product.";

  const quickSpecs = [
    ["Brand", product.brand],
    ["Model", product.model],
    ["Category", categoryName],
    ["Storage", prodStorage],
    ["RAM", prodRam],
    ["Colour", prodColour],
    ["Min. order", product.moq],
  ].filter(([, value]) => clean(value));

  const summary = overviewIntro ? truncate(overviewIntro, 260) : "";

  return (
    <main className="page pd">

      {/* Back button + breadcrumb */}
      <div className="pd-topbar">
        <BackButton fallback="/products" label="Back" />
        <div className="pd-crumbs" role="navigation" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/products">Products</Link>
          <span aria-hidden="true">/</span>
          <span className="pd-crumb-current">{product.title}</span>
        </div>
      </div>

      <div className="pd-grid">

        {/* =====================================
            PRODUCT IMAGE GALLERY (Left Side)
        ===================================== */}
        <section className="pd-gallery">
          <div className="pd-image" onMouseMove={handleZoomMove}>
            {gallery[activeImage] ? (
              <img src={gallery[activeImage]} alt={product.title} />
            ) : (
              <div className="pd-no-image">Product image unavailable</div>
            )}

            <div className="pd-wishlist-overlay">
              <WishlistButton product={product} productId={id} />
            </div>
          </div>

          {gallery.length > 1 && (
            <div className="pd-thumbs">
              {gallery.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  className={`pd-thumb ${index === activeImage ? "pd-thumb-active" : ""}`}
                  onClick={() => setActiveImage(index)}
                  aria-label={`View product image ${index + 1}`}
                >
                  <img src={image} alt={`${product.title} view ${index + 1}`} />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* =====================================
            PRODUCT DETAILS (Right Side)
        ===================================== */}
        <section className="pd-info">

          <div className="pd-title-row">
            {product.verified && (
              <span className="badge badge-verified">VERIFIED SUPPLIER</span>
            )}
            {outOfStock && (
              <span className="badge badge-rejected">OUT OF STOCK</span>
            )}
          </div>

          {product.brand && <span className="pd-brand">{product.brand}</span>}

          <h1 className="pd-title">{product.title}</h1>

          {product.rating && (
            <div className="pd-rating">
              <Star size={17} fill="currentColor" />
              <span>{product.rating}</span>
              {product.reviewCount && (
                <span className="pd-rating-count">({product.reviewCount} reviews)</span>
              )}
            </div>
          )}

          <div className="pd-price-row">
            <span className="pd-price">₹{price.toLocaleString("en-IN")}</span>
            {mrp > price && (
              <>
                <span className="pd-mrp">₹{mrp.toLocaleString("en-IN")}</span>
                <span className="pd-discount">{discountPct}% off</span>
              </>
            )}
            <span className="pd-per">per unit, excl. GST</span>
          </div>

          <div className="pd-ids mono">
            {product.sku && <>SKU: {product.sku}</>}
            {product.model && <>{" · "}Model: {product.model}</>}
            {product.gstPercent !== undefined && <>{" · "}GST: {product.gstPercent}%</>}
          </div>

          <div className="pd-buy-row">

            <div className="pd-buy-left">
              {outOfStock ? (
                <div className="pd-oos-banner">
                  <strong>Currently out of stock.</strong> This product is temporarily unavailable. Please check again later.
                </div>
              ) : (
                <>
                  <div className="pd-top-row">
                    <div className="pd-specs">
                      <div>
                        <span>In stock</span>
                        <b>{Number(product.stock || 0).toLocaleString("en-IN")} units</b>
                      </div>
                      <div>
                        <span>Dispatch</span>
                        <b>within 24 hrs</b>
                      </div>
                    </div>

                    <div className="pd-qty">
                      <label>Quantity</label>
                      <div className="pd-qty-controls">
                        <button type="button" onClick={decreaseQuantity} aria-label="Decrease quantity">−</button>
                        <span className="mono">{qty}</span>
                        <button type="button" onClick={increaseQuantity} aria-label="Increase quantity">+</button>
                      </div>
                    </div>
                  </div>

                  <div className="pd-cta-row">
                    <button type="button" className="btn btn-outline pd-cta" onClick={handleAdd}>
                      {added ? "Added ✓" : "Add to cart"}
                    </button>
                    <button type="button" className="btn btn-primary pd-cta" onClick={handleBuyNow}>
                      Buy Now
                    </button>
                  </div>
                </>
              )}

              <div className="pd-delivery" style={{ gap: 12 }}>
                <MapPin size={17} />
                <input
                  className="pd-pin-input"
                  aria-label="Delivery pincode"
                  onKeyDown={(event) => { if (event.key === "Enter") checkDelivery(event); }}
                  inputMode="numeric"
                  placeholder="Delivery pincode"
                  value={pincode}
                  maxLength={6}
                  onChange={(event) => {
                    const value = event.target.value.replace(/\D/g, "");
                    setPincode(value);
                    setDeliveryStatus(null);
                  }}
                />
                <button type="button" className="btn btn-outline" style={{ marginLeft: 8 }} onClick={checkDelivery}>
                  Check
                </button>
              </div>

              {deliveryStatus === "ok" && (
                <p className="pd-delivery-ok" role="status">Deliverable to {pincode}. Dispatch within 24 hours.</p>
              )}
              {deliveryStatus === "unavailable" && (
                <p className="pd-delivery-bad" role="status">Enter a valid 6-digit Indian pincode.</p>
              )}

              {/* VARIANTS: shown only when the buyer really has a choice */}
              {options ? (
                (siblingStorageChoice || siblingColourChoice) && (
                  <div className="pd-variants">
                    {siblingStorageChoice && (
                      <div className="pd-variant-group">
                        <span className="pd-variant-label">Storage Capacity</span>
                        <div className="pd-variant-options">
                          {options.storage.map((o) => (
                            <Link key={o.key} to={`/product/${pid(o.product)}`} className={`pd-variant-chip ${o.active ? "pd-variant-chip-active" : ""}`}>
                              {o.label}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {siblingColourChoice && (
                      <div className="pd-variant-group">
                        <span className="pd-variant-label">Colour Options</span>
                        <div className="pd-variant-options">
                          {options.colour.map((o) => (
                            <Link key={o.key} to={`/product/${pid(o.product)}`} className={`pd-color-card ${o.active ? "pd-color-card-active" : ""}`} title={o.label}>
                              {imageOf(o.product) && <img src={imageOf(o.product)} alt={o.label} />}
                              <span>{o.label}</span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              ) : (
                (variantStorage.length > 1 || variantColors.length > 1) && (
                  <div className="pd-variants">
                    {variantStorage.length > 1 && (
                      <VariantGroup label="Storage Capacity" options={variantStorage} group="storage" selected={selected} onSelect={selectVariant} />
                    )}
                    {variantColors.length > 1 && (
                      <VariantGroup label="Colour Options" options={variantColors} group="colors" selected={selected} onSelect={selectVariant} />
                    )}
                  </div>
                )
              )}
            </div>

            <div className="pd-buy-right">
              {(summary || quickSpecs.length > 0) && (
                <div className="pd-quick">
                  {summary && (
                    <>
                      <h3>About this product</h3>
                      <p className="pd-quick-text">{summary}</p>
                    </>
                  )}
                  {quickSpecs.length > 0 && (
                    <>
                      <h3>Quick specs</h3>
                      <div className="pd-quick-grid">
                        {quickSpecs.map(([label, value]) => (
                          <div className="pd-quick-item" key={label}>
                            <span>{label}</span>
                            <b>{String(value)}</b>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

          </div>


          {/* TRUST BOXES */}
            <div className="pd-trust">
              <div className="pd-trust-item">
                <span className="pd-trust-icon"><ShieldCheck size={20} /></span>
                <div>
                  <strong>1 Year Warranty</strong>
                  <p>Manufacturer assured</p>
                </div>
              </div>
              <div className="pd-trust-item">
                <span className="pd-trust-icon"><RotateCcw size={20} /></span>
                <div>
                  <strong>Easy Returns</strong>
                  <p>7-day policy</p>
                </div>
              </div>
              <div className="pd-trust-item">
                <span className="pd-trust-icon"><Zap size={20} /></span>
                <div>
                  <strong>Fast Dispatch</strong>
                  <p>Ships within 24 hrs</p>
                </div>
              </div>
              <div className="pd-trust-item">
                <span className="pd-trust-icon"><Lock size={20} /></span>
                <div>
                  <strong>Secure Payment</strong>
                  <p>Protected at checkout</p>
                </div>
              </div>
              <div className="pd-trust-item pd-trust-wide">
                <span className="pd-trust-icon pd-trust-icon-green"><BadgeCheck size={20} /></span>
                <div>
                  <strong>GST-verified orders</strong>
                  <p>Orders are verified against your GST profile before dispatch</p>
                </div>
              </div>
            </div>

        </section>
      </div>

      {/* PRODUCT HIGHLIGHTS (only real data, no "N/A" rows) */}
      {highlights.length > 0 && (
        <section className="pd-section">
          <h2>Product highlights</h2>
          <div className="pd-highlights-list">
            {highlights.map(({ Icon, text }, index) => (
              <div key={index} className="pd-highlights-row">
                <span className="pd-highlight-icon"><Icon size={18} /></span>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* OVERVIEW / DESCRIPTION */}
      {overviewIntro && (
        <section className="pd-section">
          <h2>Overview / Description</h2>
          <p className="pd-overview">{overviewIntro}</p>
        </section>
      )}

      {/* SPECIFICATIONS */}
      {specs.length > 0 && (
        <section className="pd-section">
          <h2>Specifications</h2>
          <div className="pd-spec-grid">
            {specs.map(([label, value]) => (
              <div className="pd-spec-item" key={label}>
                <strong>{label}:</strong> {value}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* WARRANTY AND SUPPORT */}
      <section className="pd-section">
        <h2>Warranty and support</h2>
        <p className="pd-overview">{warrantyText}</p>
        <p className="pd-overview">
          For technical assistance or authorised service centre routing, contact support at{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="pd-link">{SUPPORT_EMAIL}</a>.
        </p>
      </section>

      {/* RELATED PRODUCTS */}
      {related.length > 0 && (
        <section className="pd-section">
          <h2>Related products</h2>
          <div className="grid">
            {related.map((relatedProduct) => (
              <ProductCard key={relatedProduct.id || relatedProduct._id} product={relatedProduct} />
            ))}
          </div>
        </section>
      )}

      {/* CUSTOMER REVIEWS / COMMENTS */}
      <section className="pd-section">
        <CustomerReviews productId={id} />
      </section>

      {/* QUESTIONS */}
      <section className="pd-section pd-qa">
        <div className="pd-qa-head">
          <h2>Questions &amp; answers</h2>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent("open_chatbot", {
                  detail: { question: `I have a question about product: ${product.title}` }
                })
              );
            }}
          >
            <HelpCircle size={16} /> Ask a question
          </button>
        </div>
        <p className="pd-no-reviews">
          No answered questions yet. Questions with answers will appear here.
        </p>
      </section>

    </main>
  );
}

function VariantGroup({ label, options, group, selected, onSelect }) {
  return (
    <div className="pd-variant-group">
      <span className="pd-variant-label">{label}</span>
      <div className="pd-variant-options">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className={`pd-variant-chip ${selected[group] === option ? "pd-variant-chip-active" : ""}`}
            onClick={() => onSelect(group, option)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}