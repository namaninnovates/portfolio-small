"use client";

import { createContext, useContext, useState } from "react";
import { applyDiscount } from "@/lib/discount";

const StorePricingContext = createContext(null);

export function formatRupees(amount) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function useStorePricing() {
  return useContext(StorePricingContext);
}

/**
 * Shares prices and the applied promo code across the store page, so the
 * checkout card, comparison table and FAQ always show the same price.
 */
export function StorePricingProvider({ pricing, children }) {
  // The code the buyer applied (advertised or not), as confirmed by the server.
  const [applied, setApplied] = useState(null);
  const [isPublicPromoExpired, setIsPublicPromoExpired] = useState(false);

  const promo = { ...pricing.promo, isActive: pricing.promo.isActive && !isPublicPromoExpired };

  // Resolves to an error message, or null when the code was applied.
  const applyPromo = async (code) => {
    try {
      const res = await fetch("/api/store/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) return data.error || "This promo code is not valid.";
      setApplied({ code: data.code, discountPercent: data.discountPercent });
      return null;
    } catch {
      return "Could not check this code. Please try again.";
    }
  };

  const value = {
    kits: pricing.kits,
    promo,
    applied,
    applyPromo,
    removePromo: () => setApplied(null),
    // Called when the server rejects the code, e.g. the last use was just taken.
    expirePromo: () => {
      if (applied?.code === pricing.promo.code) setIsPublicPromoExpired(true);
      setApplied(null);
    },
    priceOf: (kit) =>
      applied ? applyDiscount(kit.basePriceInRupees, applied.discountPercent) : kit.basePriceInRupees,
  };

  return <StorePricingContext.Provider value={value}>{children}</StorePricingContext.Provider>;
}

/** Live price of a kit, for use anywhere in the store page copy. */
export function KitPrice({ kitId }) {
  const { kits, priceOf } = useStorePricing();
  return formatRupees(priceOf(kits.find((kit) => kit.id === kitId)));
}
