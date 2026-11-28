import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ConfirmationClient from "@/components/ConfirmationClient";
import { db } from "@/lib/db";
import { orders } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getProductConfig } from "@/lib/razorpay";
import { getZipFilenameForEmail } from "@/lib/zipVault";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Order Confirmed & Vault Download | IAMNAMANG",
  description: "Download your password-protected Viral Reels Vault archive.",
};

export default async function ConfirmationPage({ searchParams }) {
  const { token } = await searchParams;
  const product = getProductConfig();

  const isDevDemo = process.env.NODE_ENV === "development" && token === "demo_preview";

  let order = null;
  if (isDevDemo) {
    order = {
      customerEmail: "demo@iamnamang.in",
      amount: product.amountInPaise,
      razorpayOrderId: "order_DemoPreview199",
      razorpayPaymentId: "pay_DemoPreview199",
      downloadToken: "demo_preview",
      status: "paid",
    };
  } else if (token) {
    try {
      const rows = await db
        .select()
        .from(orders)
        .where(eq(orders.downloadToken, String(token)))
        .limit(1);
      order = rows[0] || null;
    } catch (err) {
      console.error("[ConfirmationPage] DB lookup error:", err.message);
    }
  }

  const isPaid = order && order.status === "paid";

  return (
    <main className="min-h-screen bg-background bg-grid-pattern flex flex-col justify-between selection:bg-primary-container selection:text-on-background">
      <Navbar />

      <div className="pt-12 md:pt-16 pb-20 px-margin-mobile md:px-margin-desktop flex-1 w-full">
        {isDevDemo && (
          <div className="max-w-4xl mx-auto mb-4 bg-primary-container border-2 border-on-background px-4 py-2 font-label-mono text-xs uppercase text-on-background flex items-center justify-between">
            <span>LOCAL DEV PREVIEW MODE (SIMULATED PAID ORDER)</span>
            <span>PASS: demo@iamnamang.in</span>
          </div>
        )}
        {isPaid ? (
          <ConfirmationClient
            order={{
              customerEmail: order.customerEmail,
              amount: order.amount,
              razorpayOrderId: order.razorpayOrderId,
              razorpayPaymentId: order.razorpayPaymentId,
              downloadToken: order.downloadToken,
            }}
            productName={product.name}
            zipFilename={getZipFilenameForEmail(order.customerEmail)}
            isPreview={isDevDemo}
          />
        ) : (
          <div className="max-w-xl mx-auto bg-background border-4 border-on-background neo-shadow p-8 text-center">
            <span className="inline-block bg-error-container text-on-error-container border-2 border-on-background px-3 py-1 font-label-mono text-xs uppercase mb-4">
              ORDER NOT FOUND OR PENDING
            </span>
            <h1 className="font-display-xl text-4xl uppercase text-on-background mb-3">
              INVALID ACCESS LINK
            </h1>
            <p className="font-body-md text-sm text-on-surface-variant mb-6">
              We couldn&apos;t verify a completed purchase for this confirmation link. If you just completed payment, check your email inbox or contact support with your Razorpay Payment ID.
            </p>
            <Link
              href="/store"
              className="inline-flex items-center gap-2 bg-primary-container hover:bg-cobalt hover:text-white text-on-background border-4 border-on-background px-6 py-3 font-headline-md text-xl uppercase neo-shadow neo-shadow-hover transition-all"
            >
              Return to Store
            </Link>
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
