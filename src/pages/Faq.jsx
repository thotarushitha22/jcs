import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ChevronDown } from "lucide-react";
import BackButton from "../components/BackButton";
import { FAQS } from "../utils/faqData"; // edit the questions in that file
import "./Faq.css";

const SUPPORT_EMAIL = "tech.support@jcsglobal.in";

const CATEGORIES = ["All", ...Array.from(new Set(FAQS.map((f) => f.category)))];

export default function Faq() {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase();
    return FAQS.filter((f) => {
      if (category !== "All" && f.category !== category) return false;
      return !text || f.q.toLowerCase().includes(text) || f.a.toLowerCase().includes(text);
    });
  }, [category, query]);

  return (
    <div className="page container faq">
      <div className="faq-top">
        <BackButton to="/support" label="Back to support" />
        <div>
          <div className="faq-crumb">
            <Link to="/account">My Account</Link> <span>›</span>{" "}
            <Link to="/support">Help and Support</Link> <span>›</span> <span>FAQ</span>
          </div>
          <h1>Frequently asked questions</h1>
        </div>
      </div>

      {/* search + category filter */}
      <div className="faq-tools">
        <label className="faq-search">
          <Search size={18} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions, for example returns or GST"
            aria-label="Search questions"
          />
        </label>

        <div className="faq-tabs" role="tablist" aria-label="Question categories">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={category === c}
              className={`faq-tab ${category === c ? "faq-tab-active" : ""}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* questions */}
      <div className="faq-list">
        {visible.length === 0 && (
          <p className="faq-empty">
            No questions match your search. Try another word, or <Link to="/support">contact support</Link>.
          </p>
        )}

        {visible.map((f) => (
          <details className="faq-item" key={f.q}>
            <summary>
              <span className="faq-tag">{f.category}</span>
              <span className="faq-q">{f.q}</span>
              <ChevronDown size={20} className="faq-chevron" aria-hidden="true" />
            </summary>
            <p className="faq-a">{f.a}</p>
          </details>
        ))}
      </div>

      <div className="faq-help">
        <div>
          <strong>Still need help?</strong>
          <span>Our support team replies Mon–Sat, 9:00 AM – 7:00 PM.</span>
        </div>
        <div className="faq-help-actions">
          <Link to="/support" className="faq-btn">Contact support</Link>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="faq-btn faq-btn-light">Email us</a>
        </div>
      </div>
    </div>
  );
}