import { pgTable, text, timestamp, integer, boolean, index } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';

export const works = pgTable('Work', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  title: text('title').notNull(),
  description: text('description').notNull(),
  imageUrl: text('imageUrl').notNull(),
  mediaType: text('mediaType').notNull().default('image'),
  tags: text('tags').notNull(),
  projectUrl: text('projectUrl'),
  liveUrl: text('liveUrl'),
  tools: text('tools').notNull(),
  order: integer('order').notNull().default(0),
  createdAt: timestamp('createdAt', { precision: 3, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { precision: 3, mode: 'date' }).notNull().$onUpdate(() => new Date()),
});

export const enquiries = pgTable('Enquiry', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  projectType: text('projectType').notNull(),
  budget: text('budget').notNull(),
  description: text('description').notNull(),
  createdAt: timestamp('createdAt', { precision: 3, mode: 'date' }).notNull().defaultNow(),
});

export const orders = pgTable('Order', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  razorpayOrderId: text('razorpayOrderId').notNull().unique(),
  razorpayPaymentId: text('razorpayPaymentId'),
  razorpaySignature: text('razorpaySignature'),
  status: text('status').notNull().default('created'), // 'created' | 'paid' | 'failed'
  amount: integer('amount').notNull(), // in paise (e.g. 49900 = ₹499.00)
  currency: text('currency').notNull().default('INR'),
  customerName: text('customerName'),
  customerEmail: text('customerEmail').notNull(),
  customerPhone: text('customerPhone'),
  productId: text('productId').notNull().default('default-product'),
  promoCode: text('promoCode'),
  downloadToken: text('downloadToken').unique(),
  downloadCount: integer('downloadCount').notNull().default(0),
  emailStatus: text('emailStatus').notNull().default('pending'), // 'pending' | 'sent' | 'sent_link_only' | 'failed' | 'skipped'
  emailMessageId: text('emailMessageId'),
  emailSentAt: timestamp('emailSentAt', { precision: 3, mode: 'date' }),
  emailError: text('emailError'),
  attachedZip: boolean('attachedZip').notNull().default(false),
  createdAt: timestamp('createdAt', { precision: 3, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { precision: 3, mode: 'date' }).notNull().$onUpdate(() => new Date()),
});

export const storeViews = pgTable('StoreView', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  visitorId: text('visitorId').notNull(),
  path: text('path').notNull().default('/store'),
  referrer: text('referrer'),
  device: text('device').notNull().default('Desktop'),
  userAgent: text('userAgent'),
  country: text('country'),
  ipHash: text('ipHash'),
  createdAt: timestamp('createdAt', { precision: 3, mode: 'date' }).notNull().defaultNow(),
});

export const qrCodes = pgTable('qr_codes', {
  code: text('code').primaryKey(),
  label: text('label').notNull(),
  destination: text('destination').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { precision: 3, withTimezone: true, mode: 'date' }).notNull().defaultNow(),
});

// No foreign key to qr_codes: scans of unknown codes are saved too.
export const qrScans = pgTable('qr_scans', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  code: text('code').notNull(),
  scannedAt: timestamp('scanned_at', { precision: 3, withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  visitorId: text('visitor_id').notNull(),
  device: text('device').notNull(), // 'iPhone' | 'Android' | 'desktop' | 'other'
  browser: text('browser').notNull(),
  country: text('country'),
  isBot: boolean('is_bot').notNull().default(false),
  isPrefetch: boolean('is_prefetch').notNull().default(false),
  userAgent: text('user_agent'),
}, (table) => [
  index('qr_scans_code_scanned_at_idx').on(table.code, table.scannedAt),
]);
