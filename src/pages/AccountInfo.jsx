import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchMe } from "../api/auth";
import api from "../api/api";
import BackButton from "../components/BackButton";
import "./AccountInfo.css";

/* ---------- helpers ---------- */

const show = (value) => {
  if (value === undefined || value === null) return "";
  const text = String(value).trim();
  return /^(n\/?a|none|null|undefined|-+)$/i.test(text) ? "" : text;
};

const formatDate = (value) => {
  const d = new Date(value);
  return value && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })
    : "";
};

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const orderStatus = (o) =>
  String(o.status || o.orderStatus || "PENDING").trim().toUpperCase().replace(/[\s-]+/g, "_");

const orderTotal = (o) =>
  Number(o.totalAmount ?? o.total_amount ?? o.totalPrice ?? o.grandTotal ?? o.total ?? 0);

const formatAddress = (u) => {
  const a = u?.address;
  if (a && typeof a === "object") {
    return [a.address, a.street, a.city, a.state, a.pincode].filter(Boolean).join(", ");
  }
  return show(a) || [u?.city, u?.state, u?.pincode].filter(Boolean).join(", ");
};

function Row({ label, children }) {
  return (
    <div className="acc-info-row">
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  );
}

/* ---------- page ---------- */

export default function AccountInfo() {
  const { user: cachedUser } = useAuth();
  const [user, setUser] = useState(cachedUser);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState(null); // null = not loaded / unavailable

  useEffect(() => {
    fetchMe().then(setUser).catch(() => {}).finally(() => setLoading(false));

    // order summary is a bonus: if it fails, that section is just hidden
    api
      .get("/orders")
      .then((res) => setOrders(Array.isArray(res.data) ? res.data : res.data?.orders || []))
      .catch(() => setOrders(null));
  }, []);

  const stats = useMemo(() => {
    if (!orders) return null;
    let delivered = 0, cancelled = 0, spent = 0;
    orders.forEach((o) => {
      const s = orderStatus(o);
      if (s === "CANCELLED") cancelled += 1;
      else {
        spent += orderTotal(o);
        if (s === "DELIVERED" || s === "COMPLETED") delivered += 1;
      }
    });
    return {
      total: orders.length,
      delivered,
      cancelled,
      active: orders.length - delivered - cancelled,
      spent,
    };
  }, [orders]);

  if (loading) {
    return <div className="page container acc-info"><p>Loading…</p></div>;
  }

  const kyc = show(user?.kycStatus) || "pending";
  const kycClass = kyc === "verified" ? "verified" : kyc === "rejected" ? "rejected" : "pending";

  const phone = show(user?.phone || user?.mobile || user?.phoneNumber);
  const pan = show(user?.panNumber || user?.pan);
  const businessType = show(user?.businessType || user?.business_type);
  const address = formatAddress(user);
  const customerId = show(user?.id || user?._id);
  const memberSince = formatDate(user?.createdAt);
  const lastLogin = formatDate(user?.lastLogin || user?.lastLoginAt);

  return (
    <div className="page container acc-info">
      <div className="acc-info-top">
        <BackButton to="/account" label="Back to account" />
        <div>
          <div className="acc-info-crumb">
            <Link to="/account">My Account</Link> <span>›</span> <span>Account Information</span>
          </div>
          <h1>Account Information</h1>
        </div>
      </div>

      {/* PROFILE HEADER */}
      <div className="card acc-info-hero">
        <div className="acc-info-avatar" aria-hidden="true">
          {(show(user?.name) || show(user?.email) || "?").charAt(0).toUpperCase()}
        </div>
        <div className="acc-info-hero-text">
          <h2>{show(user?.name) || "Your account"}</h2>
          <p>{show(user?.email)}</p>
        </div>
        <span className={`badge badge-${kycClass}`}>KYC {kyc}</span>
      </div>

      {/* ORDER SUMMARY */}
      {stats && (
        <div className="acc-info-stats">
          <div className="acc-info-stat"><span>Total orders</span><b>{stats.total}</b></div>
          <div className="acc-info-stat"><span>In progress</span><b>{stats.active}</b></div>
          <div className="acc-info-stat"><span>Delivered</span><b>{stats.delivered}</b></div>
          <div className="acc-info-stat"><span>Cancelled</span><b>{stats.cancelled}</b></div>
          <div className="acc-info-stat"><span>Total spent</span><b>{money(stats.spent)}</b></div>
        </div>
      )}

      {/* DETAILS */}
      <div className="acc-info-columns">
        <div className="card acc-info-card">
          <h3>Business details</h3>
          <Row label="Business name">{show(user?.name) || "Not provided"}</Row>
          <Row label="Email">{show(user?.email) || "Not provided"}</Row>
          {phone && <Row label="Phone">{phone}</Row>}
          <Row label="GSTIN">{show(user?.gstNumber) || "Not provided"}</Row>
          {pan && <Row label="PAN">{pan}</Row>}
          {businessType && <Row label="Business type">{businessType}</Row>}
          {address && <Row label="Address">{address}</Row>}
        </div>

        <div className="card acc-info-card">
          <h3>Account &amp; verification</h3>
          <Row label="Account type">
            <span className="acc-info-capitalize">{show(user?.role) || "Customer"}</span>
          </Row>
          <div className="acc-info-row">
            <span>KYC status</span>
            <span className={`badge badge-${kycClass}`}>{kyc}</span>
          </div>
          {customerId && <Row label="Customer ID">{customerId}</Row>}
          {memberSince && <Row label="Member since">{memberSince}</Row>}
          {lastLogin && <Row label="Last login">{lastLogin}</Row>}
          {kyc !== "verified" && (
            <p className="acc-info-hint">
              Your KYC is not verified yet. <Link to="/account/kyc">Upload or update your documents</Link>.
            </p>
          )}
        </div>
      </div>

      {/* QUICK LINKS */}
      <div className="acc-info-links">
        <Link to="/orders" className="acc-info-link">My orders</Link>
        <Link to="/account/kyc" className="acc-info-link">KYC documents</Link>
        <Link to="/account/address" className="acc-info-link">My address</Link>
        <Link to="/support" className="acc-info-link">Help &amp; support</Link>
      </div>

      <p className="acc-info-note">
        Need to update these details? Contact <a href="mailto:info@jcsglobal.example">support</a> —
        profile edits go through verification to keep your GST details accurate.
      </p>
    </div>
  );
}