-- Run before deploying the NAMAN25 promo: order queries read this column.
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "promoCode" text;
