/** Discounted price in whole rupees. Shared by the server and the browser so both agree. */
export function applyDiscount(priceInRupees, discountPercent) {
  // Whole-number maths first, so e.g. ₹665 at 30% off is exactly 465.5 and rounds to 466.
  return Math.round((priceInRupees * (100 - discountPercent)) / 100);
}
