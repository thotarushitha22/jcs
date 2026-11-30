import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import "./BackButton.css";

/**
 * Round "back" button with a proper arrow icon.
 * - Goes back one page in history.
 * - If the visitor opened this page directly (no history inside the site),
 *   it goes to `fallback` instead of leaving the website.
 *
 * Usage:  <BackButton />        or   <BackButton fallback="/products" />
 */
export default function BackButton({ fallback = "/", label = "Go back" }) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleClick = () => {
    // "default" is the key React Router gives the very first page of a visit
    if (location.key === "default") {
      navigate(fallback);
    } else {
      navigate(-1);
    }
  };

  return (
    <button
      type="button"
      className="back-btn"
      onClick={handleClick}
      aria-label={label}
      title={label}
    >
      <ArrowLeft size={20} strokeWidth={2.4} aria-hidden="true" />
    </button>
  );
}