import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import {
  Upload,
  Trash2,
  Pencil,
  X,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Bell,
  MapPin,
  IndianRupee,
  CheckCircle2,
  FileText,
  Truck,
  CreditCard,
  TrendingUp,
  Users,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import {
  fetchCategories,
  fetchMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../api/products";

import { fetchMerchantOrders } from "../api/orders";
import { uploadImage } from "../api/upload";

import "./MerchantDashboard.css";

const ORDER_STOPS = [
  { status: "PENDING", label: "Order Placed" },
  { status: "PAID", label: "Payment Confirmed" },
  { status: "PROCESSING", label: "Packing in Warehouse" },
  { status: "SHIPPED", label: "Dispatched" },
  { status: "HUB_1", label: "Arrived at hub - Hyderabad" },
  { status: "HUB_2", label: "In transit - Nagpur" },
  { status: "HUB_3", label: "Arrived at hub - Surat" },
  { status: "HUB_4", label: "Arrived at hub - Delhi" },
  { status: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  { status: "DELIVERED", label: "Delivered" },
];

const STATUS_ALIASES = {
  PLACED: "PENDING",
  CONFIRMED: "PROCESSING",
  ACCEPTED: "PROCESSING",
  PACKED: "PROCESSING",
  DISPATCHED: "SHIPPED",
  COMPLETED: "DELIVERED",
};

const normalizeStopStatus = (raw) => {
  const value = String(raw || "PENDING").trim().toUpperCase();
  return STATUS_ALIASES[value] || value;
};

const stopLabel = (raw) => {
  const code = normalizeStopStatus(raw);
  if (code === "CANCELLED") return "Cancelled";
  const stop = ORDER_STOPS.find((s) => s.status === code);
  return stop ? stop.label : code;
};

const customCategories = [
  { id: "smartphones", name: "Smartphones" },
  { id: "laptops", name: "Laptops" },
  { id: "tvs", name: "TVs" },
  { id: "accessories", name: "Accessories" },
];

const emptyForm = {
  title: "", brand: "", price: "", mrp: "", stock: "", moq: "1",
  categoryId: "", sku: "", model: "", gstPercent: "18", overview: "",
  warranty: "", highlights: "", colour: "", storage: "", ram: "",
  networkGen: "", simSlots: "", screenSize: "", rearCamera: "",
  frontCamera: "", securityFeatures: "", weight: "", waterResistant: "",
  fastCharging: "", processor: "", battery: "",
};

function textToArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((i) => String(i).trim()).filter(Boolean);
  return String(value).split(/[,|\n]+/).map((i) => i.trim()).filter(Boolean);
}

function normalizeHighlights(value) {
  if (!value) return [];
  let parsed = value;
  if (typeof parsed === "string") {
    try { parsed = JSON.parse(parsed); } 
    catch {
      return parsed.split(/\n/).map((i) => i.trim()).filter(Boolean).map((text) => ({ icon: "✓", text }));
    }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.map((item) => {
    if (typeof item === "string") return { icon: "✓", text: item.trim() };
    return { icon: item?.icon || "✓", text: item?.text || item?.value || item?.title || "" };
  }).filter((item) => item.text);
}

const stripJcs = (id) => String(id ?? "").trim().replace(/^JCS-/i, "");

function orderIdCandidates(ord) {
  const list = [ord?.orderId, ord?.id, ord?.order_id, ord?._id, ord?.orderNumber, ord?.order_number]
    .map(stripJcs).filter(Boolean);
  return [...new Set(list)];
}

function orderProductNames(ord) {
  let items = ord?.items ?? ord?.orderItems ?? ord?.order_items ?? ord?.products ?? ord?.cartItems ?? ord?.cart ?? ord?.lineItems ?? [];
  if (typeof items === "string") { try { items = JSON.parse(items); } catch { items = []; } }
  if (!Array.isArray(items)) items = items ? [items] : [];
  const names = items.map((item) => {
    if (typeof item === "string") return item;
    const name = item?.title || item?.name || item?.productName || item?.product_name || item?.product?.title || item?.product?.name || item?.Product?.title || item?.Product?.name || "";
    const qty = Number(item?.quantity ?? item?.qty ?? 1);
    return name ? (qty > 1 ? `${name} × ${qty}` : name) : "";
  }).filter(Boolean);
  if (names.length === 0) {
    const single = ord?.productName || ord?.productTitle || ord?.product_name || ord?.product?.title || ord?.product?.name || "";
    if (single) names.push(String(single));
  }
  return names;
}

export default function MerchantDashboard() {
  const { user } = useAuth();
  const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
  const currentUser = user || storedUser;
  const role = String(currentUser?.role || "").trim().toLowerCase();
  const isMerchant = role === "merchant" || role === "seller" || role === "admin";

  const [activeTab, setActiveTab] = useState("dashboard");
  const [categories, setCategories] = useState(customCategories);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  
  // Form states
  const [form, setForm] = useState({ ...emptyForm });
  const [images, setImages] = useState([]);
  const [highlightRows, setHighlightRows] = useState([""]);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const userEmailKey = currentUser?.email ? String(currentUser.email) : "guest";

  const updateHighlights = (rows) => {
    setHighlightRows(rows);
    setForm((current) => ({ ...current, highlights: rows.map((r) => r.trim()).filter(Boolean).join("\n") }));
  };
  const addHighlight = () => updateHighlights([...highlightRows, ""]);

  useEffect(() => {
    if (!currentUser || !currentUser.email) { setLoading(false); return; }
    let mounted = true;

    const loadData = async () => {
      try {
        setError(null);
        let rawOrders = [];
        try {
          const res = await fetchMerchantOrders();
          rawOrders = Array.isArray(res) ? res : res?.data || res?.orders || JSON.parse(localStorage.getItem("orders") || "[]");
        } catch (e) {
          rawOrders = JSON.parse(localStorage.getItem("orders") || "[]");
        }
        if (!Array.isArray(rawOrders)) rawOrders = [rawOrders].filter(Boolean);

        const finalOrders = rawOrders.map((ord, idx) => {
          const amount = Number(ord.totalAmount || ord.total_amount || ord.totalPrice || ord.amount || ord.total || ord.price || 0);
          const status = String(ord.paymentStatus || ord.status || "Success");
          const idCandidates = orderIdCandidates(ord);
          const hasRealId = idCandidates.length > 0;
          const orderId = hasRealId ? `JCS-${idCandidates[0]}` : `JCS-${81670 + idx}`;
          const userName = ord.shippingAddress?.name || ord.shippingName || ord.buyer?.name || ord.user_name || ord.customerName || currentUser.name || "Customer";

          return {
            ...ord, order_id: orderId, _ids: idCandidates, local_only: !hasRealId,
            total_amount: amount, paymentStatus: status, user_name: userName,
            gateway: ord.paymentMethod || "JCS Global Cards",
          };
        });

        if (mounted) {
          setOrders(finalOrders);
          const sum = finalOrders.reduce((acc, curr) => {
            const rawPay = String(curr.paymentStatus || curr.status || "success").trim().toLowerCase();
            const isFailed = rawPay.includes("fail") || rawPay.includes("cancel") || rawPay.includes("declined");
            return !isFailed ? acc + Number(curr.total_amount || 0) : acc;
          }, 0);
          setTotalRevenue(sum);
        }

        const [catResult, prodResult] = await Promise.allSettled([fetchCategories(), fetchMyProducts()]);
        if (!mounted) return;

        if (catResult.status === "fulfilled") {
          const rawCats = catResult.value?.data || catResult.value || [];
          setCategories(Array.isArray(rawCats) && rawCats.length > 0 ? rawCats : customCategories);
        } else { setCategories(customCategories); }

        if (prodResult.status === "fulfilled") {
          const rawProds = prodResult.value?.data || prodResult.value || [];
          setProducts(Array.isArray(rawProds) ? rawProds : []);
        } else { setProducts([]); }
      } catch (err) {
        if (!mounted) return;
        setCategories(customCategories);
        setError(err?.response?.data?.message || "Could not load dashboard information.");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadData();
    return () => { mounted = false; };
  }, [userEmailKey]);

  const update = (key) => (e) => setForm((current) => ({ ...current, [key]: e.target.value }));

  const handleFileSelect = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;
    setUploading(true); setError(null);
    try {
      const uploadedUrls = await Promise.all(selectedFiles.map(async (file) => {
        try {
          const res = await uploadImage(file);
          let rawUrl = typeof res === "string" ? res : res?.url || res?.secure_url || res?.data?.url || res?.filePath || res?.path || "";
          if (rawUrl && rawUrl.startsWith("/")) {
            const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000";
            rawUrl = `${apiBase}${rawUrl}`;
          }
          if (!rawUrl || typeof rawUrl !== "string") rawUrl = URL.createObjectURL(file);
          return rawUrl;
        } catch (apiErr) { return URL.createObjectURL(file); }
      }));
      setImages((previous) => [...previous, ...uploadedUrls.filter(Boolean)]);
    } catch (err) { setError("Image upload failed. Please try again."); } 
    finally { setUploading(false); e.target.value = ""; }
  };

  const removeImage = (url) => setImages((previous) => previous.filter((image) => image !== url));

  const resetForm = () => {
    setForm({ ...emptyForm }); setImages([]); setHighlightRows([""]); setEditingId(null); setError(null);
  };

  const startEdit = (product) => {
    const realId = product._id || product.id;
    if (!realId) { alert("Error: Product identifier missing."); return; }
    setEditingId(realId); setActiveTab("products");

    let catId = product.category?.id || product.category?._id || product.categoryId || "";
    if (!catId && product.category) {
      const match = categories.find((c) => String(c.name).toLowerCase() === String(product.category).toLowerCase());
      if (match) catId = match.id || match._id;
    }

    const existingHighlights = normalizeHighlights(product.highlights);
    const highlightText = existingHighlights.map((item) => item.text).join("\n");
    setHighlightRows(existingHighlights.length > 0 ? existingHighlights.map((item) => item.text) : [""]);

    const variants = product.variants && typeof product.variants === "object" ? product.variants : {};
    const variantStorage = variants.storage || variants.storages || variants.storageCapacity || variants.storageCapacities || variants.gb || "";
    const variantColors = variants.colors || variants.colours || variants.colour || variants.color || variants.colorOptions || variants.colourOptions || "";
    const storageValue = Array.isArray(variantStorage) ? variantStorage.join(", ") : variantStorage || product.storage || "";
    const colourValue = Array.isArray(variantColors) ? variantColors.join(", ") : variantColors || product.colour || product.color || "";

    setForm({
      title: product.title || product.name || "", brand: product.brand || "",
      price: product.price ?? "", mrp: product.mrp ?? "", stock: product.stock ?? "", moq: product.moq ?? "1",
      categoryId: catId, sku: product.sku || "", model: product.model || "", gstPercent: product.gstPercent ?? "18",
      overview: product.overview || product.description || "", warranty: product.warranty || "",
      highlights: highlightText, colour: colourValue, storage: storageValue,
      simSlots: product.simSlots || "", waterResistant: product.waterResistant || "",
      securityFeatures: product.securityFeatures || "", fastCharging: product.fastCharging || "",
      networkGen: product.networkGen || "", screenSize: product.screenSize || "", weight: product.weight || "",
      rearCamera: product.rearCamera || "", frontCamera: product.frontCamera || "",
      ram: product.ram || "", processor: product.processor || "", battery: product.battery || "",
    });

    const existingImages = Array.isArray(product.images) && product.images.length > 0 ? product.images : product.image ? [product.image] : [];
    setImages(existingImages); setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(null);
    if (images.length === 0) return setError("Add at least one product photo before submitting.");
    if (!form.categoryId) return setError("Please select a category.");
    if (!form.title.trim()) return setError("Please enter a product title.");
    if (!form.price || Number(form.price) < 0) return setError("Please enter a valid product price.");

    const storageOptions = textToArray(form.storage);
    const colourOptions = textToArray(form.colour);
    const highlightLines = String(form.highlights || "").split(/\n/).map((item) => item.replace(/^[•●*-]\s*/, "").trim()).filter(Boolean);
    const highlights = highlightLines.map((text) => ({ icon: "✓", text }));
    const variants = { storage: storageOptions, colors: colourOptions };
    const numericCategoryId = Number(form.categoryId);
    const categoryId = Number.isNaN(numericCategoryId) ? form.categoryId : numericCategoryId;

    const payload = {
      ...form, title: form.title.trim(), name: form.title.trim(),
      price: Number(form.price), mrp: Number(form.mrp) || Number(form.price),
      stock: Number(form.stock) || 0, moq: Number(form.moq) || 1, gstPercent: Number(form.gstPercent) || 18,
      categoryId, overview: String(form.overview || "").trim(), description: String(form.overview || "").trim(),
      highlights, variants, images, image: images[0] || null,
    };

    setSaving(true);
    try {
      if (editingId) {
        const updated = await updateProduct(editingId, payload);
        const updatedItem = updated?.data || updated;
        const finalUpdatedItem = { ...updatedItem, ...payload, id: updatedItem?.id || editingId, _id: updatedItem?._id || editingId };
        setProducts((previous) => previous.map((product) => {
          const productId = product._id || product.id;
          return String(productId) === String(editingId) ? finalUpdatedItem : product;
        }));
      } else {
        const created = await createProduct(payload);
        const createdItem = created?.data || created;
        setProducts((previous) => [{ ...createdItem, ...payload }, ...previous]);
      }
      resetForm(); setActiveTab("products");
    } catch (err) {
      setError(err?.response?.data?.message || err?.response?.data?.error || err?.message || "Could not save this listing.");
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remove this listing? This can't be undone.")) return;
    try {
      await deleteProduct(id);
      setProducts((previous) => previous.filter((product) => {
        const productId = product._id || product.id;
        return String(productId) !== String(id);
      }));
      if (String(editingId) === String(id)) resetForm();
    } catch (err) { alert(err?.response?.data?.message || "Could not delete this listing."); }
  };

  const openTab = (tab) => { setActiveTab(tab); window.scrollTo({ top: 0, behavior: "smooth" }); };

  if (!currentUser || !currentUser.email) return <Navigate to="/login" replace />;
  if (!isMerchant) return <Navigate to="/" replace />;

  return (
    <div style={{ background: "#f8fafc", minHeight: "100vh", width: "100%" }}>
      
      {/* TABS FOR NAVIGATION */}
      <div style={{ padding: "16px 32px 0 32px", display: "flex", gap: "32px", borderBottom: "1px solid #e2e8f0", background: "#ffffff" }}>
        <button 
          onClick={() => openTab("dashboard")} 
          style={{ paddingBottom: "16px", border: "none", background: "transparent", fontSize: "15px", fontWeight: activeTab === "dashboard" ? "600" : "400", color: activeTab === "dashboard" ? "#0f172a" : "#64748b", borderBottom: activeTab === "dashboard" ? "3px solid #0f172a" : "3px solid transparent", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
        >
          <LayoutDashboard size={18} /> Dashboard
        </button>
        <button 
          onClick={() => openTab("orders")} 
          style={{ paddingBottom: "16px", border: "none", background: "transparent", fontSize: "15px", fontWeight: activeTab === "orders" ? "600" : "400", color: activeTab === "orders" ? "#0f172a" : "#64748b", borderBottom: activeTab === "orders" ? "3px solid #0f172a" : "3px solid transparent", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
        >
          <ShoppingBag size={18} /> Orders
        </button>
        <button 
          onClick={() => openTab("products")} 
          style={{ paddingBottom: "16px", border: "none", background: "transparent", fontSize: "15px", fontWeight: activeTab === "products" ? "600" : "400", color: activeTab === "products" ? "#0f172a" : "#64748b", borderBottom: activeTab === "products" ? "3px solid #0f172a" : "3px solid transparent", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
        >
          <Package size={18} /> Manage Products
        </button>
      </div>

      <main style={{ width: "100%", paddingBottom: "60px" }}>
        
        {/* DASHBOARD TAB */}
        {activeTab === "dashboard" && (
          <div style={{ padding: "32px", width: "100%", boxSizing: "border-box" }}>
            
            {/* HERO SECTION WITH IMAGE */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px", flexWrap: "wrap", gap: "30px", background: "#ffffff", padding: "40px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <div style={{ flex: 1, minWidth: "300px", maxWidth: "600px" }}>
                <h1 style={{ fontSize: "36px", fontWeight: "700", color: "#0f172a", marginBottom: "16px", lineHeight: 1.2 }}>
                  Sell Online with JCS Global
                </h1>
                <p style={{ fontSize: "16px", color: "#475569", marginBottom: "24px" }}>
                  Join India's fastest-growing B2B marketplace and reach millions of customers across the country.
                </p>
                <div style={{ display: "flex", gap: "16px" }}>
                  <button onClick={() => setActiveTab("products")} style={{ background: "#0f172a", color: "white", border: "none", padding: "12px 24px", borderRadius: "6px", fontSize: "15px", fontWeight: "600", cursor: "pointer" }}>
                    Start Selling
                  </button>
                </div>
              </div>
              
              {/* Hero Image */}
              <div style={{ width: "100%", maxWidth: "450px", height: "280px", borderRadius: "8px", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
                <img 
                  src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=1000&auto=format&fit=crop" 
                  alt="Merchant Business" 
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </div>
            </div>

            {/* 5 FEATURE BOXES */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "20px", background: "#ffffff", padding: "30px", borderRadius: "8px", border: "1px solid #e2e8f0", marginBottom: "32px", textAlign: "center" }}>
              <div>
                <Users size={32} color="#475569" style={{ marginBottom: "12px" }} />
                <h4 style={{ fontSize: "14px", fontWeight: "600", color: "#0f172a" }}>45 crore+ Customers</h4>
                <p style={{ fontSize: "12px", color: "#64748b" }}>Access a massive base of B2B buyers.</p>
              </div>
              <div>
                <CreditCard size={32} color="#475569" style={{ marginBottom: "12px" }} />
                <h4 style={{ fontSize: "14px", fontWeight: "600", color: "#0f172a" }}>Secure Payments</h4>
                <p style={{ fontSize: "12px", color: "#64748b" }}>Get paid directly to your bank account.</p>
              </div>
              <div>
                <TrendingUp size={32} color="#475569" style={{ marginBottom: "12px" }} />
                <h4 style={{ fontSize: "14px", fontWeight: "600", color: "#0f172a" }}>Low Cost of Business</h4>
                <p style={{ fontSize: "12px", color: "#64748b" }}>Start selling with minimal investment.</p>
              </div>
              <div>
                <CheckCircle2 size={32} color="#475569" style={{ marginBottom: "12px" }} />
                <h4 style={{ fontSize: "14px", fontWeight: "600", color: "#0f172a" }}>One Click Support</h4>
                <p style={{ fontSize: "12px", color: "#64748b" }}>Dedicated seller support team.</p>
              </div>
              <div>
                <ShoppingBag size={32} color="#475569" style={{ marginBottom: "12px" }} />
                <h4 style={{ fontSize: "14px", fontWeight: "600", color: "#0f172a" }}>Big Billion Days</h4>
                <p style={{ fontSize: "12px", color: "#64748b" }}>Participate in mega shopping festivals.</p>
              </div>
            </div>

            {/* SELLER SUCCESS STORIES */}
            <h2 style={{ fontSize: "24px", fontWeight: "600", color: "#0f172a", marginBottom: "16px" }}>
              Seller Success Stories
            </h2>
            <div style={{ background: "#ffffff", borderRadius: "8px", padding: "30px", display: "flex", gap: "30px", alignItems: "center", marginBottom: "32px", border: "1px solid #e2e8f0" }}>
              <div style={{ width: "120px", height: "120px", borderRadius: "50%", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                 <Users size={48} color="#94a3b8" />
              </div>
              <div>
                <h3 style={{ fontSize: "18px", fontWeight: "600", color: "#0f172a", marginBottom: "8px" }}>Dinesh Kumar Rajpurohit, Kemei</h3>
                <p style={{ fontSize: "15px", color: "#475569", lineHeight: 1.6 }}>
                  "On JCS Global, your listings are live in less than 2 hours and you can start selling anywhere in India. I started my business with 3 products, and today I own 3 brands and have also created employment opportunities for many."
                </p>
              </div>
            </div>

            {/* STEPS / GUIDES SECTION */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: "24px", marginBottom: "32px" }}>
              <div style={{ padding: "24px", background: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
                  <div style={{ background: "#f1f5f9", padding: "8px", borderRadius: "8px" }}><FileText size={20} color="#475569" /></div>
                  <h3 style={{ fontSize: "16px", fontWeight: "600", margin: 0, color: "#0f172a" }}>Create Account</h3>
                </div>
                <p style={{ fontSize: "14px", color: "#475569", lineHeight: 1.6, marginBottom: "16px" }}>
                  Creating your seller account is a quick process, taking less than 10 minutes, and requires only 3 documents.
                </p>
                <ul style={{ fontSize: "14px", color: "#334155", paddingLeft: "20px", lineHeight: 1.8 }}>
                  <li>GSTIN (for all categories except books)</li>
                  <li>PAN Card</li>
                  <li>Bank Account Details</li>
                </ul>
              </div>

              <div style={{ padding: "24px", background: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
                  <div style={{ background: "#f1f5f9", padding: "8px", borderRadius: "8px" }}><Truck size={20} color="#475569" /></div>
                  <h3 style={{ fontSize: "16px", fontWeight: "600", margin: 0, color: "#0f172a" }}>Storage & Shipping</h3>
                </div>
                <p style={{ fontSize: "14px", color: "#475569", lineHeight: 1.6, marginBottom: "16px" }}>
                  We provide two fulfilment options for you to choose from:
                </p>
                <div style={{ marginBottom: "12px" }}>
                  <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>Fulfilment by JCS (FBJ)</strong>
                  <span style={{ fontSize: "13px", color: "#64748b" }}>We handle storage, packing, and shipping for you.</span>
                </div>
                <div>
                  <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>Non Fulfilment (NFBF)</strong>
                  <span style={{ fontSize: "13px", color: "#64748b" }}>You pack and dispatch; we handle the delivery network.</span>
                </div>
              </div>
            </div>

            {/* YOUR LIVE BUSINESS STATS */}
            <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "32px" }}>
              <h3 style={{ fontSize: "20px", fontWeight: "600", marginBottom: "16px", color: "#0f172a" }}>Your Live Business Stats</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
                <div style={{ background: "#ffffff", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: "16px" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "8px", background: "#f1f5f9", color: "#475569", display: "flex", alignItems: "center", justifyContent: "center" }}><IndianRupee size={18} /></div>
                  <div><span style={{ display: "block", fontSize: "12px", color: "#64748b" }}>Total Revenue</span><h3 style={{ fontSize: "18px", fontWeight: "700", margin: "2px 0 0 0", color: "#0f172a" }}>₹{totalRevenue.toLocaleString("en-IN")}</h3></div>
                </div>
                <div onClick={() => openTab("orders")} style={{ cursor: "pointer", background: "#ffffff", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: "16px" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "8px", background: "#f1f5f9", color: "#475569", display: "flex", alignItems: "center", justifyContent: "center" }}><ShoppingBag size={18} /></div>
                  <div><span style={{ display: "block", fontSize: "12px", color: "#64748b" }}>Orders</span><h3 style={{ fontSize: "18px", fontWeight: "700", margin: "2px 0 0 0", color: "#0f172a" }}>{orders.length}</h3><span style={{ display: "block", marginTop: "2px", fontSize: "11px", color: "#0f172a" }}>View all orders →</span></div>
                </div>
                <div onClick={() => openTab("products")} style={{ cursor: "pointer", background: "#ffffff", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: "16px" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "8px", background: "#f1f5f9", color: "#475569", display: "flex", alignItems: "center", justifyContent: "center" }}><Package size={18} /></div>
                  <div><span style={{ display: "block", fontSize: "12px", color: "#64748b" }}>Manage Products</span><h3 style={{ fontSize: "18px", fontWeight: "700", margin: "2px 0 0 0", color: "#0f172a" }}>{products.length}</h3><span style={{ display: "block", marginTop: "2px", fontSize: "11px", color: "#0f172a" }}>Add or edit listings →</span></div>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === "orders" && (
          <div style={{ padding: "32px", width: "100%", boxSizing: "border-box" }}>
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "20px" }}>
              <h3 style={{ color: "#0f172a", marginTop: 0 }}>All Customer Orders ({orders.length})</h3>
              <p style={{ fontSize: "13px", marginBottom: "16px", color: "#64748b" }}>
                View the status of your incoming customer orders.
              </p>
              <div style={{ width: "100%", overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #e2e8f0" }}><th style={{ textAlign: "left", padding: "10px", color: "#64748b" }}>Order Reference</th><th style={{ textAlign: "left", padding: "10px", color: "#64748b" }}>Customer Name</th><th style={{ textAlign: "left", padding: "10px", color: "#64748b" }}>Product(s)</th><th style={{ textAlign: "left", padding: "10px", color: "#64748b" }}>Total Amount</th><th style={{ textAlign: "left", padding: "10px", color: "#64748b" }}>Payment Status</th><th style={{ textAlign: "left", padding: "10px", color: "#64748b" }}>Order Status</th></tr>
                  </thead>
                  <tbody>
                    {orders.length > 0 ? (
                      orders.map((o, idx) => {
                        const current = normalizeStopStatus(o.status);
                        return (
                          <tr key={idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "12px", color: "#0f172a" }}><strong>{o.order_id}</strong></td>
                            <td style={{ padding: "12px", color: "#475569" }}>{o.user_name}</td>
                            <td style={{ padding: "12px", maxWidth: "260px", color: "#475569" }}>{orderProductNames(o).length > 0 ? orderProductNames(o).map((name, n) => <div key={n} style={{ fontSize: "13px" }}>{name}</div>) : "—"}</td>
                            <td style={{ padding: "12px", color: "#0f172a", fontFamily: "monospace" }}>₹{Number(o.total_amount || 0).toLocaleString("en-IN")}</td>
                            <td style={{ padding: "12px" }}><span style={{ color: "#059669", fontWeight: 500 }}>{o.paymentStatus}</span></td>
                            <td style={{ padding: "12px" }}>
                              <span style={{ padding: "4px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: "700", textTransform: "uppercase", backgroundColor: "#f1f5f9", color: "#334155" }}>
                                {stopLabel(current)}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (<tr><td colSpan="6" style={{ padding: "12px", textAlign: "center", color: "#64748b" }}>No orders found.</td></tr>)}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === "products" && (
          <div style={{ padding: "32px", width: "100%", boxSizing: "border-box" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", alignItems: "start" }}>
              
              {/* FORM - KEPT ALL FIELDS */}
              <form onSubmit={handleSubmit} style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "20px" }}>
                <h3 style={{ color: "#0f172a", marginTop: 0 }}>{editingId ? "Edit listing" : "Add a new product"}</h3>
                {error && <p style={{ color: "#dc2626", fontSize: "12px", background: "#fef2f2", padding: "8px", borderRadius: "6px", marginBottom: "12px" }}>{error}</p>}
                
                <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "14px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Product title</label><input required value={form.title} onChange={update("title")} placeholder="Enter product title..." style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Brand</label><input value={form.brand} onChange={update("brand")} placeholder="Enter brand..." style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Category</label>
                    <select required value={form.categoryId} onChange={update("categoryId")} style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }}>
                      <option value="">Select category</option>
                      {categories.map((category) => {
                        const catId = category.id || category._id || category.slug;
                        return <option key={catId} value={catId}>{category.name || category.title}</option>;
                      })}
                    </select>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Colour Options</label><input value={form.colour} onChange={update("colour")} placeholder="Midnight Black, Ocean Blue, Pearl White" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /><small style={{ color: "#64748b" }}>Enter multiple colours separated by comma.</small></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Storage Capacity</label><input value={form.storage} onChange={update("storage")} placeholder="4/128 GB, 8/128 GB, 8/256 GB" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /><small style={{ color: "#64748b" }}>Enter multiple storage options separated by comma.</small></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>RAM</label><input value={form.ram} onChange={update("ram")} placeholder="8 GB" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Broadband Generation</label><input value={form.networkGen} onChange={update("networkGen")} placeholder="5G / Wi-Fi 6" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>SIM Slots</label><input value={form.simSlots} onChange={update("simSlots")} placeholder="Dual SIM" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Screen Size</label><input value={form.screenSize} onChange={update("screenSize")} placeholder='10.9 inch' style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Rear Camera Resolution</label><input value={form.rearCamera} onChange={update("rearCamera")} placeholder="50MP Rear Camera" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Front Camera Resolution</label><input value={form.frontCamera} onChange={update("frontCamera")} placeholder="13MP Front Camera" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Security Features</label><input value={form.securityFeatures} onChange={update("securityFeatures")} placeholder="Face Unlock / Fingerprint" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Weight</label><input value={form.weight} onChange={update("weight")} placeholder="523 g" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Water Resistant</label><input value={form.waterResistant} onChange={update("waterResistant")} placeholder="IP68" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>With Fast Charging</label><input value={form.fastCharging} onChange={update("fastCharging")} placeholder="45W Fast Charging" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Processor</label><input value={form.processor} onChange={update("processor")} placeholder="Exynos / Snapdragon / Intel..." style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Battery</label><input value={form.battery} onChange={update("battery")} placeholder="8000 mAh" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Price (₹)</label><input required type="number" min="0" value={form.price} onChange={update("price")} placeholder="27999" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>MRP (₹)</label><input type="number" min="0" value={form.mrp} onChange={update("mrp")} placeholder="32999" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Stock</label><input type="number" min="0" value={form.stock} onChange={update("stock")} placeholder="88" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>MOQ</label><input type="number" min="1" value={form.moq} onChange={update("moq")} placeholder="1" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>SKU</label><input value={form.sku} onChange={update("sku")} placeholder="JCS-P6-TABS9FE" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Model</label><input value={form.model} onChange={update("model")} placeholder="SM-X510" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>GST (%)</label><input type="number" min="0" value={form.gstPercent} onChange={update("gstPercent")} style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}><label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Warranty</label><input value={form.warranty} onChange={update("warranty")} placeholder="1 Year Manufacturer Warranty" style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} /></div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "14px" }}>
                  <label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Product Highlights</label>
                  {highlightRows.map((row, index) => (
                    <div key={index} style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
                      <input style={{ flex: 1, padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} value={row} placeholder={index === 0 ? "e.g. 10.9 inch display" : "Add another highlight"} onChange={(e) => updateHighlights(highlightRows.map((r, i) => i === index ? e.target.value : r))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addHighlight(); } }} />
                      {highlightRows.length > 1 && <button type="button" onClick={() => updateHighlights(highlightRows.filter((_, i) => i !== index))} style={{ background: "#f8fafc", border: "1px solid #cbd5e1", padding: "8px", borderRadius: "6px", cursor: "pointer" }}><X size={14} /></button>}
                    </div>
                  ))}
                  <button type="button" onClick={addHighlight} style={{ background: "#ffffff", border: "1px solid #cbd5e1", padding: "8px 12px", borderRadius: "6px", cursor: "pointer", fontSize: "12px", width: "fit-content", color: "#334155" }}>+ Add highlight</button>
                  <small style={{ color: "#64748b" }}>Click “+ Add highlight” for each point. These will appear in Product Details.</small>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "14px" }}>
                  <label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Overview / Description</label>
                  <textarea rows="6" value={form.overview} onChange={update("overview")} placeholder="Write a detailed overview of the product..." style={{ padding: "8px 12px", border: "1px solid #cbd5e1", borderRadius: "6px", fontSize: "13px" }} />
                  <small style={{ color: "#64748b" }}>This text will appear under Overview / Description on Product Details.</small>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "14px" }}>
                  <label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>Product photos</label>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer", padding: "8px 12px", border: "1px dashed #cbd5e1", borderRadius: "6px", background: "#f8fafc", fontSize: "12px", width: "fit-content", color: "#334155" }}>
                    <Upload size={15} /> {uploading ? "Uploading…" : "Choose photo(s)"}
                    <input type="file" accept="image/*" multiple onChange={handleFileSelect} hidden disabled={uploading} />
                  </label>
                  {images.length > 0 && (
                    <div style={{ display: "flex", gap: "8px", marginTop: "8px", flexWrap: "wrap" }}>
                      {images.map((url, index) => (
                        <div style={{ position: "relative", width: "50px", height: "50px", borderRadius: "6px", overflow: "hidden", border: "1px solid #cbd5e1" }} key={`${url}-${index}`}>
                          <img src={url} alt={`Preview ${index + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          <button type="button" onClick={() => removeImage(url)} aria-label="Remove image" style={{ position: "absolute", top: "2px", right: "2px", background: "rgba(0,0,0,0.6)", color: "white", border: "none", borderRadius: "50%", width: "16px", height: "16px", fontSize: "10px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><X size={12} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
                  <button type="submit" disabled={saving || uploading} style={{ background: "#0f172a", color: "#ffffff", border: "none", padding: "8px 16px", borderRadius: "6px", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>
                    {saving ? "Saving…" : editingId ? "Save changes" : "Add product"}
                  </button>
                  {editingId && <button type="button" onClick={resetForm} disabled={saving} style={{ background: "transparent", border: "1px solid #cbd5e1", color: "#334155", padding: "8px 16px", borderRadius: "6px", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>Cancel edit</button>}
                </div>
              </form>

              {/* LIST */}
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxHeight: "80vh", overflowY: "auto" }}>
                <h3 style={{ color: "#0f172a", marginTop: 0 }}>Your inventory listings ({products.length})</h3>
                {loading && <p style={{ color: "#64748b", fontStyle: "italic" }}>Loading…</p>}
                {!loading && products.length === 0 && <p style={{ color: "#64748b", fontStyle: "italic" }}>No listings yet — add your first product.</p>}
                {products.map((product) => {
                  const pId = product._id || product.id;
                  const displayImg = product.images && product.images.length > 0 ? product.images[0] : product.image;
                  return (
                    <div key={pId} style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "12px", display: "flex", alignItems: "center", gap: "16px" }}>
                      {displayImg ? <img src={displayImg} alt={product.title || "Product"} style={{ width: "80px", height: "80px", objectFit: "cover", borderRadius: "8px" }} /> : <div style={{ width: "80px", height: "80px", background: "#f1f5f9", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", color: "#64748b" }}>No image</div>}
                      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
                        <span style={{ color: "#0f172a", fontWeight: "600", fontSize: "14px" }}>{product.title || product.name}</span>
                        <span style={{ color: "#64748b", fontSize: "12px" }}>₹{Number(product.price || 0).toLocaleString("en-IN")} · Stock {product.stock ?? 0}</span>
                      </div>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button type="button" onClick={() => startEdit(product)} aria-label="Edit" style={{ background: "#f8fafc", border: "1px solid #cbd5e1", padding: "6px", borderRadius: "6px", cursor: "pointer", color: "#475569" }}><Pencil size={15} /></button>
                        <button type="button" onClick={() => handleDelete(pId)} aria-label="Delete" style={{ background: "#f8fafc", border: "1px solid #cbd5e1", padding: "6px", borderRadius: "6px", cursor: "pointer", color: "#475569" }}><Trash2 size={15} /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}