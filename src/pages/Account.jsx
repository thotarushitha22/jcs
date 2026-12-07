import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  FileBarChart2,
  ShieldCheck,
  FileText,
  MapPin,
  Bell,
  Headphones,
  ClipboardList,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";
import "./Account.css";

const pill = {
  padding: "4px 12px",
  borderRadius: "999px",
  background: "#f1f5f9",
  color: "#475569",
  fontSize: "12px",
  fontWeight: 600,
  whiteSpace: "nowrap",
};

export default function Account() {
  const { user } = useAuth();
  const [orderCount, setOrderCount] = useState(null);

  // live order count for the "My Orders" card (card still works if this fails)
  useEffect(() => {
    let alive = true;
    api
      .get("/orders")
      .then((res) => {
        if (!alive) return;
        const list = Array.isArray(res.data) ? res.data : res.data?.orders || [];
        setOrderCount(list.length);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const kyc = String(user?.kycStatus || "").toLowerCase();
  const kycClass = kyc === "verified" ? "verified" : kyc === "rejected" ? "rejected" : "pending";

  // "meta" is the small info shown on the right side of each card
  const sections = [
    {
      icon: Package, title: "My Orders", text: "Your recent and past orders, all in one place",
      to: "/orders", tint: "amber",
      meta: orderCount !== null ? <span style={pill}>{orderCount} {orderCount === 1 ? "order" : "orders"}</span> : null,
    },
    {
      icon: FileBarChart2, title: "Order Reports", text: "Generate and export filtered order reports",
      to: "/account/order-reports", tint: "blue",
      meta: <span style={pill}>Export CSV</span>,
    },
    {
      icon: ShieldCheck, title: "Account Information", text: "Check your account information",
      to: "/account/info", tint: "rose",
      meta: user?.email ? <span style={{ ...pill, maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis" }}>{user.email}</span> : null,
    },
    {
      icon: FileText, title: "KYC Documents", text: "View or update your verification documents",
      to: "/account/kyc", tint: "violet",
      meta: kyc ? <span className={`badge badge-${kycClass}`} style={{ textTransform: "capitalize" }}>{kyc}</span> : null,
    },
    {
      icon: MapPin, title: "My Address", text: "Manage your saved delivery locations",
      to: "/account/address", tint: "rose",
      meta: <span style={pill}>Manage</span>,
    },
    {
      icon: Bell, title: "Notification Preferences", text: "Manage your communication preferences",
      to: "/account/notifications", tint: "green",
      meta: <span style={pill}>Manage</span>,
    },
    {
      icon: Headphones, title: "Help & Support", text: "Get answers or contact the support team",
      to: "/support", tint: "violet",
      meta: <span style={pill}>Contact us</span>,
    },
    {
      icon: ClipboardList, title: "Policies", text: "View all our policies and terms",
      to: "/account/policies", tint: "violet",
      meta: <span style={pill}>View</span>,
    },
  ];

  return (
    <div
      className="page container account"
      data-tour="account-page"
      // full page: same 32px side space as the header and the orders page
      style={{ maxWidth: "none", width: "100%", margin: 0, padding: "24px 32px 48px", boxSizing: "border-box" }}
    >
      <span className="account-crumb">My Account</span>
      <h1>My Account</h1>

      <div className="account-grid" style={{ maxWidth: "none", width: "100%" }}>
        {sections.map(({ icon: Icon, title, text, to, tint, meta }) => (
          <Link to={to} className="account-card card" key={title}>
            <div className={`account-icon account-icon-${tint}`}><Icon size={20} /></div>
            <div>
              <h4>{title}</h4>
              <p>{text}</p>
            </div>

            {/* right side: small live info + arrow */}
            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "12px", paddingLeft: "16px", flexShrink: 0 }}>
              {meta}
              <ChevronRight size={20} color="#94a3b8" aria-hidden="true" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}