"use client";

import { useStorePricing } from "@/components/StorePricing";

// Each half must be wider than the screen for the loop to be seamless.
const REPEATS_PER_HALF = 8;

/** Scrolling promo bar. Disappears on its own when the promo runs out. */
export default function OfferBar() {
  const { promo } = useStorePricing();
  if (!promo.isActive) return null;

  const messages = [
    `${promo.discountPercent}% off all kits`,
    `Use code ${promo.code}`,
    `${promo.usesRemaining} of ${promo.maxUses} uses left`,
  ];

  return (
    <div className="marquee group mt-8 md:mt-10 bg-secondary-container text-white border-y-4 border-on-background py-2">
      <p className="sr-only">{messages.join(". ")}.</p>
      <div
        aria-hidden="true"
        className="marquee-content shrink-0 font-display-xl text-lg md:text-xl leading-none uppercase tracking-wider group-hover:[animation-play-state:paused] motion-reduce:[animation-play-state:paused]"
        style={{ animationDuration: "60s" }}
      >
        {Array.from({ length: REPEATS_PER_HALF * 2 }, (_, i) =>
          messages.map((message, j) => (
            <span key={`${i}-${j}`} className="flex items-center">
              <span className={j === 1 ? "text-primary-container" : undefined}>{message}</span>
              <span className="mx-4">{"//"}</span>
            </span>
          ))
        )}
      </div>
    </div>
  );
}
