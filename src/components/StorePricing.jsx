"use client";

import { createContext, useContext, useState } from "react";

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
  const [isPromoApplied, setIsPromoApplied] = useState(false);
  const [isPromoExpired, setIsPromoExpired] = useState(false);

  const promo = { ...pricing.promo, isActive: pricing.promo.isActive && !isPromoExpired };

  const applyPromo = (code) => {
    const matches = promo.isActive && code.trim().toUpperCase() === promo.code;
    setIsPromoApplied(matches);
    return matches;
  };

  const value = {
    kits: pricing.kits,
    promo,
    isPromoApplied,
    applyPromo,
    removePromo: () => setIsPromoApplied(false),
    // Called when the server rejects the code, e.g. the last use was just taken.
    expirePromo: () => {
      setIsPromoApplied(false);
      setIsPromoExpired(true);
    },
    priceOf: (kit) => (isPromoApplied ? kit.promoPriceInRupees : kit.basePriceInRupees),
  };

  return <StorePricingContext.Provider value={value}>{children}</StorePricingContext.Provider>;
}

/** Live price of a kit, for use anywhere in the store page copy. */
export function KitPrice({ kitId }) {
  const { kits, priceOf } = useStorePricing();
  return formatRupees(priceOf(kits.find((kit) => kit.id === kitId)));
}
