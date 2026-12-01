import { imageOf } from "./variants";

/* Shared catalogue helpers used by the Home page, the category bar and the
   Products page, so every screen agrees on what "Smartphones" or "% off" means. */

export const CATEGORIES = [
  { slug: "smartphones", name: "Smartphones" },
  { slug: "laptops", name: "Laptops" },
  { slug: "tvs", name: "TVs" },
  { slug: "accessories", name: "Accessories" },
];

export const normalize = (value) =>
  value == null
    ? ""
    : String(value).toLowerCase().trim().replace(/[_-]+/g, " ").replace(/\s+/g, " ");

const hasWord = (text, words) =>
  words.some((w) => new RegExp(`(^|[^a-z0-9])${w}s?($|[^a-z0-9])`).test(text));

// 1) trust the product's own category if it is one we know, 2) otherwise read the text
function fromDeclared(product) {
  const declared = normalize(
    typeof product.category === "object" ? product.category?.name : product.category
  );
  if (!declared) return "";
  if (/laptop|notebook|computer/.test(declared)) return "laptops";
  if (/\btv\b|television/.test(declared)) return "tvs";
  if (/accessor|audio|headphone|charger/.test(declared)) return "accessories";
  if (/phone|mobile/.test(declared)) return "smartphones";
  return "";
}

export function categoryOf(product) {
  if (!product) return "";

  const declared = fromDeclared(product);
  if (declared) return declared;

  const text = normalize(
    `${product.title || product.name || ""} ${product.brand || ""} ${product.model || ""} ${product.description || ""}`
  );
  const has = (word) => hasWord(text, [word]);

  if (has("laptop") || has("notebook") || has("macbook")) return "laptops";
  if (has("tv") || has("television") || has("led tv")) return "tvs";
  if (has("accessory") || has("headphones") || has("charger") || has("case") || has("audio")) return "accessories";
  if (
    has("phone") || has("mobile") || has("smartphone") || has("cell") || has("5g") || has("4g") ||
    has("moto") || has("galaxy") || has("iphone") || has("redmi") || has("vivo") || has("oppo") ||
    has("oneplus") || has("realme") || has("nokia") || has("samsung")
  ) {
    return "smartphones";
  }

  return normalize(
    (typeof product.category === "object" ? product.category?.name : product.category) || "uncategorized"
  );
}

export const priceOf = (product) => Number(product?.price || product?.cost || 0);

/* Discount in whole percent: uses the product's own field when it has one,
   otherwise works it out from MRP and selling price. */
export function discountOf(product) {
  if (!product) return 0;
  const explicit = Number(product.discount || product.discountPercentage || product.off || 0);
  if (explicit > 0) return Math.round(explicit);

  const price = priceOf(product);
  const mrp = Number(product.mrp || product.mrpPrice || product.originalPrice || 0);
  return mrp > price && price > 0 ? Math.round((1 - price / mrp) * 100) : 0;
}

export function brandOf(product) {
  const brand = String(product?.brand || product?.manufacturer || "").trim();
  return /^(n\/?a|not specified|none|-+)$/i.test(brand) ? "" : brand;
}

export const imageFor = (product) => imageOf(product) || "";

export const rupees = (amount) => `₹${Number(amount).toLocaleString("en-IN")}`;