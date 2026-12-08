import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, MessageSquare, Package, ClipboardList, ChevronDown, ArrowRight } from "lucide-react";
import BackButton from "../components/BackButton";
import { FAQS } from "../utils/faqData"; // same questions as the /faq page
import "./Support.css";
import "./Faq.css"; // reuse the question styles

// how many questions to show here; the rest are on the FAQ page
const PREVIEW_COUNT = 6;

export default function Support() {
  const preview = FAQS.slice(0, PREVIEW_COUNT);

  return (
    <div className="page container support">
      <div className="support-top">
        <BackButton to="/account" label="Back to account" />
        <div>
          <div className="support-crumb">
            <Link to="/account">My Account</Link> <span>›</span> <span>Help and Support</span>
          </div>
          <h1>Help and Support</h1>
        </div>
      </div>

      <div className="card support-card">
        <h3>Contact us</h3>

        <div className="support-grid">
          <div className="support-row">
            <span className="support-icon"><MessageSquare size={20} /></span>
            <div>
              <span className="support-label">Chat support</span>
              <span className="support-value">Available Mon–Sat, 9:00 AM – 7:00 PM</span>
            </div>
          </div>

          <div className="support-row">
            <span className="support-icon"><Mail size={20} /></span>
            <div>
              <span className="support-label">Email</span>
              <a className="support-value support-link" href="mailto:info@jcsglobal.example">info@jcsglobal.example</a>
            </div>
          </div>

          <div className="support-row">
            <span className="support-icon"><Phone size={20} /></span>
            <div>
              <span className="support-label">Phone</span>
              <a className="support-value support-link" href="tel:+918877007777">+91 88770 07777</a>
            </div>
          </div>

          <div className="support-row">
            <span className="support-icon"><MapPin size={20} /></span>
            <div>
              <span className="support-label">Address</span>
              <span className="support-value">2nd Floor, Office No. 203, Business Square, Pune, Maharashtra 411037</span>
            </div>
          </div>
        </div>
      </div>

      {/* quick links to the pages people usually need help with */}
      <div className="support-links">
        <Link to="/orders" className="support-linkcard">
          <span className="support-icon"><Package size={20} /></span>
          <div>
            <strong>Track an order</strong>
            <span>See where your order is and print the invoice</span>
          </div>
        </Link>
        <Link to="/account/policies" className="support-linkcard">
          <span className="support-icon"><ClipboardList size={20} /></span>
          <div>
            <strong>Policies and terms</strong>
            <span>Returns, warranty, shipping and payment terms</span>
          </div>
        </Link>
      </div>

      {/* FAQs */}
      <section className="support-faq">
        <div className="support-faq-head">
          <h2>Frequently asked questions</h2>
          <Link to="/faq" className="support-faq-all">
            View all FAQs <ArrowRight size={16} />
          </Link>
        </div>

        <div className="faq-list">
          {preview.map((f) => (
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
      </section>
    </div>
  );
}