"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const SAVED_ACCESS_KEY = "iamnamang_vault_access";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      return resolve(true);
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutClient({ product, pricing }) {
  const effectivePricing = pricing || {
    basePriceInRupees: 999,
    finalPriceInRupees: 799,
    discountPercent: 20,
    promoLimit: 100,
    paidCount: 0,
    spotsRemaining: 100,
    isPromoActive: true,
  };
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [acceptedLicense, setAcceptedLicense] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmationUrl, setConfirmationUrl] = useState(null);

  // Saved purchase on this browser (survives Back/Forward navigation)
  const [savedOrder, setSavedOrder] = useState(null);

  // Self-service recovery mode (if buyer misplaced email / switched browsers)
  const [recoverMode, setRecoverMode] = useState(false);
  const [recoverEmail, setRecoverEmail] = useState("");
  const [recoverPaymentId, setRecoverPaymentId] = useState("");
  const [recoverLoading, setRecoverLoading] = useState(false);
  const [recoverMsg, setRecoverMsg] = useState("");
  const [recoverErr, setRecoverErr] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_ACCESS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed?.token) return;

      fetch(`/api/store/recover?token=${encodeURIComponent(parsed.token)}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.valid) {
            setSavedOrder({
              email: data.email,
              confirmationUrl: data.confirmationUrl,
            });
          } else {
            localStorage.removeItem(SAVED_ACCESS_KEY);
          }
        })
        .catch(() => {});
    } catch {
      // Ignore storage errors
    }
  }, []);

  const dismissSavedOrder = () => {
    try {
      localStorage.removeItem(SAVED_ACCESS_KEY);
    } catch {}
    setSavedOrder(null);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Enter a valid email — it becomes your ZIP file & password.");
      return;
    }

    if (!acceptedLicense) {
      setError("Please tick the box confirming you will not resell or redistribute these files.");
      return;
    }

    setLoading(true);

    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        throw new Error("Razorpay SDK failed to load.");
      }

      const orderRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, acceptedLicense }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.success) {
        throw new Error(orderData.error || "Failed to create order.");
      }

      if (!orderData.keyId) {
        throw new Error("Razorpay Key ID is not configured yet.");
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "IAMNAMANG",
        description: orderData.productName || product.name,
        order_id: orderData.orderId,
        prefill: { email: cleanEmail },
        theme: { color: "#0047FF" },
        modal: {
          ondismiss: () => setLoading(false),
        },
        handler: async function (response) {
          try {
            setLoading(true);
            const verifyRes = await fetch("/api/razorpay/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.success) {
              throw new Error(verifyData.error || "Verification failed.");
            }

            const targetUrl =
              verifyData.confirmationUrl ||
              `/store/confirmation?token=${verifyData.downloadToken}`;

            try {
              localStorage.setItem(
                SAVED_ACCESS_KEY,
                JSON.stringify({
                  token: verifyData.downloadToken,
                  email: cleanEmail,
                  confirmationUrl: targetUrl,
                })
              );
            } catch {}

            setConfirmationUrl(targetUrl);
            router.push(targetUrl);
          } catch (verifyErr) {
            setError(verifyErr.message || "Verification failed.");
            setLoading(false);
          }
        },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on("payment.failed", function (response) {
        setError(`Failed: ${response.error.description || response.error.reason}`);
        setLoading(false);
      });

      razorpayInstance.open();
    } catch (err) {
      setError(err.message || "Checkout error.");
      setLoading(false);
    }
  };

  const handleRecover = async (e) => {
    e.preventDefault();
    setRecoverErr("");
    setRecoverMsg("");
    setRecoverLoading(true);

    try {
      const res = await fetch("/api/store/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: recoverEmail.trim().toLowerCase(),
          paymentId: recoverPaymentId.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setRecoverErr(data.error || "Could not recover order.");
        setRecoverLoading(false);
        return;
      }

      if (data.instantRedirect && data.confirmationUrl) {
        try {
          const tok = new URLSearchParams(data.confirmationUrl.split("?")[1]).get("token");
          if (tok) {
            localStorage.setItem(
              SAVED_ACCESS_KEY,
              JSON.stringify({
                token: tok,
                email: recoverEmail.trim().toLowerCase(),
                confirmationUrl: data.confirmationUrl,
              })
            );
          }
        } catch {}
        router.push(data.confirmationUrl);
        return;
      }

      setRecoverMsg(data.message);
      setRecoverLoading(false);
    } catch {
      setRecoverErr("Network error. Please try again.");
      setRecoverLoading(false);
    }
  };

  return (
    <aside id="checkout-section" className="scroll-mt-28 w-full space-y-3">
      {/* Saved Session Banner (protects against browser Back / Forward navigation) */}
      {savedOrder && !confirmationUrl && (
        <div className="bg-primary-container border-4 border-on-background neo-shadow p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="font-label-mono text-[9px] uppercase text-on-background block">
              ALREADY PURCHASED
            </span>
            <Link
              href={savedOrder.confirmationUrl}
              className="font-headline-md text-base uppercase text-on-background hover:text-cobalt underline truncate block"
            >
              OPEN YOUR .ZIP VAULT →
            </Link>
          </div>
          <button
            type="button"
            onClick={dismissSavedOrder}
            title="Dismiss"
            className="w-6 h-6 shrink-0 bg-background border-2 border-on-background flex items-center justify-center font-label-mono text-xs cursor-pointer hover:bg-error hover:text-white"
          >
            ×
          </button>
        </div>
      )}

      {confirmationUrl ? (
        /* Fallback state while router navigates to /store/confirmation */
        <div className="bg-background border-4 border-on-background neo-shadow p-5 space-y-4">
          <div className="bg-primary-container border-2 border-on-background px-2.5 py-1 font-label-mono text-[10px] uppercase inline-block">
            PAYMENT VERIFIED ✓
          </div>
          <h2 className="font-display-xl text-3xl uppercase text-on-background leading-none">
            REDIRECTING TO VAULT...
          </h2>
          <Link
            href={confirmationUrl}
            className="inline-flex items-center justify-center gap-2 bg-cobalt text-white border-4 border-on-background px-4 py-3 font-headline-md text-xl uppercase neo-shadow w-full"
          >
            Open Confirmation Page
            <span className="material-symbols-outlined text-xl">arrow_forward</span>
          </Link>
        </div>
      ) : recoverMode ? (
        /* ─── COMPACT SELF-SERVICE RECOVERY CARD ──────────────── */
        <div className="bg-background border-4 border-on-background neo-shadow p-5 md:p-6">
          <div className="flex items-center justify-between border-b-4 border-on-background pb-3 mb-4">
            <div>
              <span className="font-label-mono text-[10px] uppercase text-cobalt block">
                LOST LINK OR EMAIL?
              </span>
              <h2 className="font-headline-md text-2xl uppercase text-on-background leading-none mt-0.5">
                RECOVER YOUR .ZIP
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setRecoverMode(false);
                setRecoverErr("");
                setRecoverMsg("");
              }}
              className="font-label-mono text-[10px] uppercase bg-surface-container-high border-2 border-on-background px-2 py-1 cursor-pointer hover:bg-primary-container"
            >
              ← BUY
            </button>
          </div>

          <form onSubmit={handleRecover} className="space-y-3">
            {recoverErr && (
              <div className="bg-error-container text-on-error-container border-2 border-on-background p-2 font-label-mono text-[10px]">
                {recoverErr}
              </div>
            )}
            {recoverMsg && (
              <div className="bg-primary-container text-on-background border-2 border-on-background p-2.5 font-body-md text-xs">
                {recoverMsg}
              </div>
            )}

            <div>
              <label className="block font-label-mono text-[10px] uppercase text-on-background mb-1">
                Email Used At Checkout *
              </label>
              <input
                type="email"
                required
                placeholder="you@email.com"
                value={recoverEmail}
                onChange={(e) => setRecoverEmail(e.target.value)}
                className="w-full bg-surface-container-lowest border-2 border-on-background px-3 py-2 font-body-md text-sm focus:outline-none focus:border-cobalt"
              />
            </div>

            <div>
              <label className="block font-label-mono text-[10px] uppercase text-on-surface-variant mb-1">
                Razorpay Payment ID (Optional, for instant open)
              </label>
              <input
                type="text"
                placeholder="pay_... (leave blank to email)"
                value={recoverPaymentId}
                onChange={(e) => setRecoverPaymentId(e.target.value)}
                className="w-full bg-surface-container-lowest border-2 border-on-background px-3 py-2 font-label-mono text-xs focus:outline-none focus:border-cobalt"
              />
            </div>

            <button
              type="submit"
              disabled={recoverLoading}
              className="w-full bg-cobalt hover:bg-on-background text-white border-4 border-on-background py-3 px-4 font-headline-md text-xl uppercase neo-shadow neo-shadow-hover transition-all cursor-pointer disabled:opacity-50"
            >
              {recoverLoading
                ? "CHECKING..."
                : recoverPaymentId.trim()
                ? "OPEN DOWNLOAD PAGE →"
                : "RE-SEND TO EMAIL →"}
            </button>
          </form>
        </div>
      ) : (
        /* ─── SMALL MINIMAL AESTHETIC SIDE BOX WITH BIG PRICE ── */
        <div className="bg-background border-4 border-on-background neo-shadow p-5 md:p-6 relative">
          {/* BIG PRICE HERO + FIRST 100 INTRODUCTORY OFFER COUNTER */}
          <div className="border-b-4 border-on-background pb-4 mb-4">
            <div className="flex items-end justify-between gap-2">
              <div>
                {effectivePricing.isPromoActive && (
                  <span className="font-label-mono text-xs line-through text-on-surface-variant block mb-0.5">
                    ₹{effectivePricing.basePriceInRupees}
                  </span>
                )}
                <div className="flex items-start leading-none">
                  <span className="font-headline-md text-3xl text-on-background mt-1 mr-0.5">₹</span>
                  <span className="font-display-xl text-[74px] xl:text-[84px] leading-[0.8] tracking-tighter text-on-background">
                    {effectivePricing.finalPriceInRupees}
                  </span>
                </div>
              </div>

              <div className="text-right pb-1">
                <span className="bg-primary-container border-2 border-on-background px-2.5 py-1 font-label-mono text-[10px] uppercase inline-block rotate-2 shadow-[2px_2px_0_0_#000]">
                  {effectivePricing.isPromoActive
                    ? `INTRO OFFER • ${effectivePricing.discountPercent}% OFF`
                    : "1-CLICK SETUP"}
                </span>
                <span className="font-label-mono text-[10px] text-on-surface-variant block mt-1.5 uppercase">
                  {effectivePricing.isPromoActive ? `FIRST ${effectivePricing.promoLimit} USERS` : "ONE-TIME"}
                </span>
              </div>
            </div>

            {effectivePricing.isPromoActive && (
              <div className="mt-3 pt-2.5 border-t-2 border-dashed border-on-background/25">
                <div className="flex items-center justify-between font-label-mono text-[10px] uppercase mb-1.5">
                  <span className="text-secondary font-bold">
                    {effectivePricing.spotsRemaining}/{effectivePricing.promoLimit} SPOTS LEFT
                  </span>
                  <span className="text-on-surface-variant">
                    {effectivePricing.paidCount} CLAIMED
                  </span>
                </div>
                <div className="w-full h-2.5 bg-surface-container-high border-2 border-on-background overflow-hidden">
                  <div
                    className="h-full bg-secondary-container transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(4, (effectivePricing.paidCount / effectivePricing.promoLimit) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Minimal Included List */}
          <ul className="space-y-2 mb-5 font-body-md text-xs text-on-surface-variant">
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-primary-container border border-on-background shrink-0" />
              <span>
                <strong className="text-on-background">Skill File</strong> (Claude / Cursor / Any)
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-[#38bdf8] border border-on-background shrink-0" />
              <span>
                <strong className="text-on-background">Free ElevenLabs MCP</strong> + Voice Config
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-[#ff99cc] border border-on-background shrink-0" />
              <span>
                <strong className="text-on-background">Custom SFX</strong> + Asset Pack
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-2 h-2 bg-secondary-container border border-on-background shrink-0" />
              <span>
                <strong className="text-on-background">Scripting Workflow</strong> (YT &amp; IG)
              </span>
            </li>
          </ul>

          {/* Ultra-Clean 1-Field Checkout */}
          <form onSubmit={handleCheckout} className="space-y-2.5">
            {error && (
              <div className="bg-error-container text-on-error-container border-2 border-on-background p-2 font-label-mono text-[10px]">
                {error}
              </div>
            )}

            <div>
              <input
                type="email"
                required
                aria-label="Email for receipt, ZIP file and password"
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-surface-container-lowest border-2 border-on-background px-3 py-2.5 font-body-md text-sm focus:outline-none focus:border-cobalt focus:shadow-[3px_3px_0_0_#0047FF] transition-all"
              />
              <span className="font-label-mono text-[9px] text-on-surface-variant block mt-1">
                RECEIPT + PROTECTED .ZIP SENT HERE (PASS = EMAIL)
              </span>
            </div>

            <div className="space-y-2">
              <label className="flex items-start gap-2.5 bg-surface-container-low border-2 border-on-background p-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  required
                  checked={acceptedLicense}
                  onChange={(e) => setAcceptedLicense(e.target.checked)}
                  className="mt-0.5 w-4 h-4 shrink-0 border-2 border-on-background text-cobalt focus:ring-0 cursor-pointer"
                />
                <span className="font-body-md text-[11px] leading-snug text-on-surface-variant">
                  I confirm this is for my own use — I will{" "}
                  <strong className="text-on-background">not resell, leak, or redistribute</strong>{" "}
                  these files, and I agree to the{" "}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setShowTerms((prev) => !prev);
                    }}
                    className="font-bold text-cobalt underline underline-offset-2 hover:text-on-background cursor-pointer"
                  >
                    Terms &amp; Conditions
                  </button>
                  .
                </span>
              </label>

              {showTerms && (
                <div className="bg-surface-container-lowest border-2 border-on-background p-3 font-body-md text-[11px] leading-relaxed text-on-surface-variant space-y-1.5">
                  <div className="flex items-center justify-between font-label-mono text-[10px] font-bold text-on-background uppercase border-b border-on-background/20 pb-1">
                    <span>Terms &amp; Conditions</span>
                    <button
                      type="button"
                      onClick={() => setShowTerms(false)}
                      className="text-cobalt hover:text-on-background cursor-pointer"
                    >
                      CLOSE
                    </button>
                  </div>
                  <p>
                    <strong className="text-on-background">1. Personal License:</strong> Single-user
                    license for your own content creation and client/personal projects.
                  </p>
                  <p>
                    <strong className="text-on-background">2. No Redistribution:</strong> You may
                    not resell, share, upload, leak, or redistribute the workflow files, skills, or
                    assets in any form.
                  </p>
                  <p>
                    <strong className="text-on-background">3. Digital Delivery:</strong> Instant
                    password-protected .zip delivery (password = your checkout email). Due to the
                    digital nature of the product, all sales are final and non-refundable.
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-container hover:bg-cobalt hover:text-white text-on-background border-4 border-on-background py-3 px-4 font-headline-md text-2xl uppercase neo-shadow neo-shadow-hover transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span className="font-label-mono text-xs">OPENING RAZORPAY...</span>
              ) : (
                <>
                  <span>UNLOCK NOW</span>
                  <span className="material-symbols-outlined text-xl">arrow_forward</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between font-label-mono text-[9px] text-on-surface-variant uppercase pt-1">
              <span>RAZORPAY • EMAIL DELIVERY</span>
              <button
                type="button"
                onClick={() => setRecoverMode(true)}
                className="text-cobalt hover:underline cursor-pointer uppercase"
              >
                Already bought?
              </button>
            </div>
          </form>
        </div>
      )}
    </aside>
  );
}
