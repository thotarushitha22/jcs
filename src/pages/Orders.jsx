import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/api";
import { getOrderItems } from "../utils/orderItems";
import BackButton from "../components/BackButton";
import "./Orders.css";

export default function CustomerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  const [activeTab, setActiveTab] = useState("orders"); 
  const [productImages, setProductImages] = useState({});

  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    const fetchOrders = async () => {
      try {
        const response = await api.get("/orders");
        const backendOrders = Array.isArray(response.data)
          ? response.data
          : response.data?.orders || [];

        if (isMounted) {
          setOrders(backendOrders);
          setError("");
          
          // Fetch missing product images
          const missingImages = [];
          backendOrders.forEach(order => {
            const items = getOrderItems(order);
            items.forEach(item => {
              const pId = item.id || item.productId || item._id;
              if (pId && !item.image && !item.imageUrl && !productImages[pId]) {
                missingImages.push(pId);
              }
            });
          });

          const uniqueMissing = [...new Set(missingImages)];
          uniqueMissing.forEach(async (pId) => {
            try {
              const prodRes = await api.get(`/products/${pId}`); 
              const img = prodRes.data?.image || prodRes.data?.imageUrl || prodRes.data?.images?.[0] || prodRes.data?.product?.image;
              if (img && isMounted) {
                setProductImages(prev => ({ ...prev, [pId]: img }));
              }
            } catch (e) {}
          });
        }
      } catch (err) {
        if (isMounted) setError(err.response?.data?.message || "Unable to load your orders.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchOrders();
    const interval = setInterval(fetchOrders, 3000);
    const handleFocus = () => fetchOrders();
    window.addEventListener("focus", handleFocus);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [productImages]);

  const filteredOrders = orders.filter((order) => {
    const orderStatus = String(order.status || order.paymentStatus || "PENDING").toUpperCase();
    if (activeTab === "not-shipped") return ["PENDING", "PROCESSING", "CONFIRMED", "ACCEPTED", "PAID"].includes(orderStatus);
    if (activeTab === "buy-again") return ["DELIVERED", "COMPLETED", "RETURNED", "RETURN_REQUESTED", "RETURN"].includes(orderStatus);
    return true; 
  });

  // Function to trigger the global Chatbot
  const handleOpenChatbot = (productId, productTitle) => {
    // Dispatch a custom event that your Chatbot component will listen for
    const event = new CustomEvent("open-chatbot", { 
      detail: { productId, productTitle } 
    });
    window.dispatchEvent(event);
  };

  if (loading) return <div className="container page"><p>Loading your orders…</p></div>;

  return (
    <div className="container page" style={{ maxWidth: "none", width: "100%", padding: "24px 32px 40px", boxSizing: "border-box" }}>
      <div>

        {/* HEADER */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "20px" }}>
          <BackButton to="/account" label="Back to account" />
          <h2 style={{ fontSize: "28px", fontWeight: "500", margin: 0 }}>Your Orders</h2>
        </div>

        {/* TABS */}
        <div style={{ display: "flex", borderBottom: "1px solid #e2e8f0", marginBottom: "20px", gap: "30px" }}>
          {["orders", "buy-again", "not-shipped"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                background: "none", border: "none", padding: "10px 0", fontSize: "16px", 
                fontWeight: activeTab === tab ? "600" : "400",
                color: activeTab === tab ? "#0f172a" : "#64748b", cursor: "pointer",
                borderBottom: activeTab === tab ? "3px solid #ea580c" : "3px solid transparent",
                marginBottom: "-1px", textTransform: "capitalize"
              }}
            >
              {tab.replace("-", " ")}
            </button>
          ))}
        </div>

        {/* FILTER ROW */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px", fontSize: "16px" }}>
          <strong>{filteredOrders.length} order{filteredOrders.length !== 1 ? "s" : ""}</strong> 
          <span>placed in</span>
          <select style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "15px", background: "#fff", cursor: "pointer" }}>
            <option>past 3 months</option>
            <option>past 6 months</option>
            <option>past year</option>
          </select>
        </div>

        {/* ORDERS LIST */}
        {filteredOrders.length === 0 ? (
          <p className="no-orders" style={{ marginTop: "20px", color: "#666" }}>No orders found in this section.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px", width: "100%" }}>
            {filteredOrders.map((order) => {
              const rawId = String(order.order_id || order.id || order._id || "");
              if (!rawId) return null;

              const orderItems = getOrderItems(order);
              const orderStatus = String(order.status || order.paymentStatus || "PENDING").toUpperCase();
              
              const rawTotal = order.totalAmount ?? order.totalPrice ?? order.grandTotal ?? 0;
              const total = Number(rawTotal).toLocaleString("en-IN");

              const addr = order.shippingAddress || order.address;
              const shipToName = addr?.name || order.customerName || "Customer";
              const shipToAddress = !addr ? "" : typeof addr === "string" ? addr : [addr.address, addr.street, addr.city, addr.pincode].filter(Boolean).join(",");
              
              const orderDate = order.createdAt && !isNaN(new Date(order.createdAt))
                ? new Date(order.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })
                : "Recent";

              const firstItem = orderItems[0];
              const firstProductId = firstItem?.id || firstItem?.productId || firstItem?._id;
              const productTitle = firstItem?.title || "";
              const productLink = firstProductId ? `/product/${firstProductId}` : "/shop";

              return (
                <div key={rawId} style={{ border: "1px solid #d5d9d9", borderRadius: "8px", background: "#fff", overflow: "hidden" }}>
                  
                  {/* TOP GREY BAR */}
                  <div style={{ background: "#f0f2f2", padding: "12px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #d5d9d9", flexWrap: "wrap", gap: "15px", fontSize: "13px", color: "#565959" }}>
                    <div style={{ display: "flex", gap: "40px", flexWrap: "wrap" }}>
                      <div>
                        <div style={{ textTransform: "uppercase", fontSize: "12px" }}>Order placed</div>
                        <div style={{ fontSize: "15px", color: "#0f172a", marginTop: "2px" }}>{orderDate}</div>
                      </div>
                      <div>
                        <div style={{ textTransform: "uppercase", fontSize: "12px" }}>Total</div>
                        <div style={{ fontSize: "15px", color: "#0f172a", marginTop: "2px" }}>₹{total}</div>
                      </div>
                      <div>
                        <div style={{ textTransform: "uppercase", fontSize: "12px" }}>Ship to</div>
                        <div style={{ fontSize: "15px", color: "#2563eb", marginTop: "2px", display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}>
                          {shipToName} <span style={{ fontSize: "10px" }}>▼</span>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                      <span>ORDER # {rawId}</span>
                      <Link 
                        to={`/orders/${rawId}`}
                        style={{ color: "#2563eb", textDecoration: "none", padding: 0, fontSize: "13px", fontWeight: "500" }}
                      >
                        View Full Tracking
                      </Link>
                    </div>
                  </div>

                  {/* MAIN BODY */}
                  <div style={{ padding: "20px" }}>
                    
                    {/* STATUS ROW */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px", flexWrap: "wrap", gap: "15px" }}>
                      <div>
                        <h3 style={{ margin: "0 0 4px 0", fontSize: "18px", color: "#0f172a", textTransform: "uppercase" }}>
                          {orderStatus.replaceAll("_", " ")}
                        </h3>
                        <p style={{ margin: 0, fontSize: "15px", color: "#565959" }}>
                          {orderStatus === "DELIVERED" ? "Package was handed to resident." : "Your package is on the way."}
                        </p>
                      </div>

                      {/* ACTION BUTTONS */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px", minWidth: "200px" }}>
                        
                        {/* 1. Ask Product Question -> Opens Floating Chatbot */}
                        <button 
                          onClick={() => handleOpenChatbot(firstProductId, productTitle)} 
                          style={{ padding: "8px 12px", background: "#fff", border: "1px solid #d5d9d9", borderRadius: "8px", fontSize: "13px", cursor: "pointer", boxShadow: "0 2px 5px rgba(213,217,217,0.5)", color: "#0f172a" }}
                        >
                          Ask Product Question
                        </button>

                        {/* 2. Leave Seller Feedback -> Goes to Product Page Reviews */}
                        <button 
                          onClick={() => navigate(`${productLink}#reviews`)}
                          style={{ padding: "8px 12px", background: "#fff", border: "1px solid #d5d9d9", borderRadius: "8px", fontSize: "13px", cursor: "pointer", boxShadow: "0 2px 5px rgba(213,217,217,0.5)", color: "#0f172a" }}
                        >
                          Leave seller feedback
                        </button>

                        {/* 3. Write a product review -> Goes to Product Page Reviews */}
                        <button 
                          onClick={() => navigate(`${productLink}#reviews`)}
                          style={{ padding: "8px 12px", background: "#fff", border: "1px solid #d5d9d9", borderRadius: "8px", fontSize: "13px", cursor: "pointer", boxShadow: "0 2px 5px rgba(213,217,217,0.5)", color: "#0f172a" }}
                        >
                          Write a product review
                        </button>

                      </div>
                    </div>

                    {/* PRODUCTS LIST */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                      {orderItems.map((item, idx) => {
                        const title = item.title;
                        const qty = item.qty;
                        const pId = item.id || item.productId || item._id;
                        const imgUrl = item.image || item.imageUrl || item.productImage || item.image_url || (pId && productImages[pId]) || null;

                        return (
                          <div key={idx} style={{ display: "flex", gap: "24px", alignItems: "flex-start", flexWrap: "wrap" }}>
                            {imgUrl ? (
                              <img src={imgUrl} alt={title} style={{ width: "140px", height: "180px", objectFit: "contain", borderRadius: "4px", border: "1px solid #f3f4f6" }} onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }} />
                            ) : null}
                            <div style={{ display: imgUrl ? 'none' : 'flex', width: "140px", height: "180px", background: "#f8fafc", borderRadius: "4px", border: "1px solid #e2e8f0", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
                              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                              <span style={{ fontSize: "12px", marginTop: "8px" }}>No Image</span>
                            </div>
                            
                            <div style={{ flex: 1, minWidth: "250px" }}>
                              <Link to={pId ? `/product/${pId}` : "/shop"} style={{ color: "#2563eb", fontSize: "18px", fontWeight: "400", textDecoration: "none", display: "block", marginBottom: "12px", lineHeight: 1.4 }}>
                                {title} {qty > 1 ? `(x${qty})` : ""}
                              </Link>
                              
                              <Link to={pId ? `/product/${pId}` : "/shop"} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 20px", background: "#ffd814", color: "#0f172a", border: "1px solid #fcd200", borderRadius: "20px", fontSize: "15px", fontWeight: "500", textDecoration: "none", boxShadow: "0 2px 5px rgba(213,217,217,0.5)" }}>
                                <span style={{ fontSize: "18px", lineHeight: 1 }}>↻</span> Buy It Again
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* SHIPPING DETAILS */}
                    <div style={{ marginTop: "24px", borderTop: "1px solid #eee", paddingTop: "16px" }}>
                       <span style={{ fontSize: "14px", color: "#0f172a" }}>
                         <span style={{ color: "#565959" }}>Ship to: </span> 
                         <strong>{shipToName}</strong> - {shipToAddress}
                       </span>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}