import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, User, Store, Loader2, ShieldCheck, Zap, Truck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Put the white logo file in the /public folder with exactly this name
const LOGO_SRC = "/jcs-global-logo-white.png";

// "Remember me" only remembers the email address, never the password
const REMEMBER_KEY = "jcs_remember_email";

const POINTS = [
  { icon: ShieldCheck, text: "GST-verified buyers and sellers" },
  { icon: Zap, text: "Orders dispatched within 24 hours" },
  { icon: Truck, text: "Every shipment tracked, stop by stop" },
];

export default function Login() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const justRegistered = location.state?.justRegistered;
  const infoMessage = location.state?.message; // e.g. "Please sign in to continue."
  const initialRole = location.state?.accountType || "customer";

  const [selectedRole, setSelectedRole] = useState(
    initialRole === "merchant" || initialRole === "seller"
      ? "merchant"
      : "customer"
  );

  const savedEmail = localStorage.getItem(REMEMBER_KEY) || "";

  const [email, setEmail] = useState(savedEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(Boolean(savedEmail));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const roleConfig = {
    customer: {
      title: "Welcome Back!",
      subtitle: "Access wholesale pricing as a verified retailer.",
      placeholder: "you@business.com",
      buttonText: "Login as Customer",
    },

    merchant: {
      title: "Merchant Portal",
      subtitle: "Login to manage your JCSGlobal store",
      placeholder: "merchant@jcsglobal.com",
      buttonText: "Login as Merchant",
    },
  };

  const currentConfig = roleConfig[selectedRole];

  const validate = () => {
    if (!email.trim()) {
      return "Please enter your email address.";
    }

    if (!EMAIL_RE.test(email.trim())) {
      return "That doesn't look like a valid email address.";
    }

    if (!password) {
      return "Please enter your password.";
    }

    return null;
  };

  const switchRole = (role) => {
    setSelectedRole(role);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      const res = await login({
        email: email.trim(),
        password,
      });

      const loggedInUser =
        res?.user ||
        res?.data?.user ||
        res ||
        JSON.parse(localStorage.getItem("user") || "{}");

      const userRole = String(loggedInUser?.role || "").toLowerCase();

      const userEmail = String(loggedInUser?.email || email).toLowerCase();

      const isMerchant = [
        "merchant",
        "seller",
        "vendor",
        "business",
        "store",
      ].includes(userRole);

      const isAdmin =
        userEmail === "thotarushitha22@gmail.com" || userRole === "admin";

      /* CUSTOMER LOGIN VALIDATION */

      if (selectedRole === "customer") {
        if (isAdmin) {
          logout();

          throw new Error(
            "Admin accounts cannot log in through the customer portal."
          );
        }

        if (isMerchant) {
          logout();

          throw new Error(
            "You have a Merchant account. Please use the Merchant tab to log in."
          );
        }
      }

      /* MERCHANT LOGIN VALIDATION */

      if (selectedRole === "merchant") {
        if (isAdmin) {
          logout();

          throw new Error(
            "Admin accounts cannot log in through the merchant portal."
          );
        }

        if (!isMerchant) {
          logout();

          throw new Error(
            "This account is not registered as a merchant. Please use the Customer tab."
          );
        }
      }

      /* REMEMBER ME (email only) */

      if (remember) {
        localStorage.setItem(REMEMBER_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }

      /* REDIRECT */

      // customers go back to the page they came from (for example the mobiles list)
      const from = location.state?.from;
      const safeFrom =
        typeof from === "string" && from.startsWith("/") && !from.startsWith("//")
          ? from
          : "/";

      if (selectedRole === "merchant") {
        navigate("/merchant");
      } else {
        navigate(safeFrom, { replace: true });
      }
    } catch (err) {
      console.error("Login error:", err);

      logout();

      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Something went wrong signing in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-container">

      {/* =================================================
          LEFT SIDE
      ================================================= */}

      <div className="auth-left-pane">

        <div className="brand-header-area">
          <img src={LOGO_SRC} alt="JCS Global" className="brand-logo-img" />
        </div>

        <div className="brand-center-area">

          <span className="brand-eyebrow">
            Access Made Effortless
          </span>

          <h1 className="brand-title">
            Secure Access.
            <br />
            Smarter Control.
          </h1>

          <div className="brand-divider"></div>

          <p className="brand-desc">
            Your trusted partner for global wholesale
            trade, electronics, and bulk distribution.
          </p>

          <ul className="brand-points">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text}>
                <Icon size={14} aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>

        </div>

        <div className="brand-footer">
          © {new Date().getFullYear()} JCSGlobal. All prices exclude GST.
        </div>

        <div className="floating-arrow-bubble">
          <span>→</span>
        </div>

      </div>


      {/* =================================================
          RIGHT SIDE
      ================================================= */}

      <div className="auth-right-pane">

        <div className="auth-card-wrapper">

          <div className="auth-top-nav">

            <span className="portal-tag">
              SECURE PORTAL
            </span>

            <Link to="/" className="back-home-link">
              <ArrowLeft size={16} aria-hidden="true" /> Back to store
            </Link>

          </div>


          <form
            className="auth-card-form"
            onSubmit={handleSubmit}
            noValidate
          >

            {/* ROLE SWITCHER */}

            <div className="role-switcher-container">

              <span className="role-label-text">
                Login as
              </span>

              <div className="role-buttons-group">

                <button
                  type="button"
                  onClick={() => switchRole("customer")}
                  aria-pressed={selectedRole === "customer"}
                  className={`role-btn ${selectedRole === "customer" ? "active" : ""}`}
                >
                  <User size={16} aria-hidden="true" /> Customer
                </button>

                <button
                  type="button"
                  onClick={() => switchRole("merchant")}
                  aria-pressed={selectedRole === "merchant"}
                  className={`role-btn ${selectedRole === "merchant" ? "active" : ""}`}
                >
                  <Store size={16} aria-hidden="true" /> Merchant
                </button>

              </div>

            </div>


            {/* TITLE */}

            <h2 className="form-main-heading">
              {currentConfig.title}
            </h2>

            <p className="form-sub-heading">
              {currentConfig.subtitle}
            </p>


            {/* REGISTER SUCCESS */}

            {justRegistered && !error && (
              <p className="auth-success-alert">
                Account created successfully! Please sign in.
              </p>
            )}


            {/* "please sign in" notice from a protected page */}

            {infoMessage && !justRegistered && !error && (
              <p className="auth-info-alert">{infoMessage}</p>
            )}


            {/* ERROR */}

            {error && (
              <p className="auth-error-alert" role="alert">
                {error}
              </p>
            )}


            {/* EMAIL */}

            <div className="field-block">

              <label htmlFor="login-email">
                Email Address
              </label>

              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={currentConfig.placeholder}
                autoComplete="email"
              />

            </div>


            {/* PASSWORD */}

            <div className="field-block">

              <label htmlFor="login-password">
                Password
              </label>

              <div className="password-wrap">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

            </div>


            {/* REMEMBER ME + FORGOT PASSWORD */}

            <div className="login-options-row">

              <label className="remember-me">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Remember my email
              </label>

              <Link to="/forgot-password" className="forgot-link">
                Forgot Password?
              </Link>

            </div>


            {/* LOGIN */}

            <button
              type="submit"
              className="btn-primary-action"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="login-spin" aria-hidden="true" /> Signing in…
                </>
              ) : (
                currentConfig.buttonText
              )}
            </button>


            {/* REGISTER */}

            <p className="auth-switch-prompt">

              {selectedRole === "merchant" ? (
                <>
                  Don't have a merchant account?{" "}

                  <Link
                    to="/register"
                    state={{ defaultRole: "merchant" }}
                  >
                    Register as Merchant
                  </Link>
                </>
              ) : (
                <>
                  New to JCSGlobal?{" "}

                  <Link
                    to="/register"
                    state={{ defaultRole: "buyer" }}
                  >
                    Create an account
                  </Link>
                </>
              )}

            </p>

          </form>

        </div>

      </div>

    </div>
  );
}