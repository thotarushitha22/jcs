// src/components/PromoCard.jsx
import React from "react";
import "./PromoCard.css";

export default function PromoCard({ title, imageUrl, bgColor = "#044336" }) {
  return (
    <div className="promo-card" style={{ backgroundColor: bgColor }}>
      <div className="promo-card-text">
        <h3>{title}</h3>
      </div>
      
      <div className="promo-card-image-wrapper">
        <img src={imageUrl} alt={title} className="promo-card-img" />
      </div>
    </div>
  );
}