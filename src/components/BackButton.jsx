import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import "./BackButton.css";

/**
 * Round back button with an arrow icon.
 *
 * Usage:
 *   <BackButton fallback="/products" label="Back" />   // history back, else fallback
 *   <BackButton to="/account" label="Back to account" /> // always go to /account
 *
 * - `to`: always navigates to this path (ignores history).
 * - Without `to`: goes back one page in history when there is one;
 *   if the page was opened directly, goes to `fallback`.
 * - `label` is used for screen readers and the hover tooltip.
 */
export default function BackButton({ to, fallback = "/", label = "Back" }) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (to) {
      navigate(to);
      return;
    }
    // React Router stores the position in history.state.idx
    const hasHistory = (window.history.state?.idx ?? 0) > 0;
    if (hasHistory) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };

  return (
    <button
      type="button"
      className="bb-btn"
      onClick={handleBack}
      aria-label={label}
      title={label}
    >
      <ArrowLeft size={20} strokeWidth={2.4} aria-hidden="true" />
    </button>
  );
}