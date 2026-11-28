"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function ConfirmationClient({ order, productName, zipFilename, isPreview = false }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isPreview) return;
    try {
      localStorage.setItem(
        "iamnamang_vault_access",
        JSON.stringify({
          token: order.downloadToken,
          email: order.customerEmail,
          confirmationUrl: `/store/confirmation?token=${order.downloadToken}`,
        })
      );
    } catch {}
  }, [order.downloadToken, order.customerEmail, isPreview]);

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(order.customerEmail);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const downloadHref = `/api/download?token=${order.downloadToken}`;

  return (
    <div className="max-w-xl mx-auto w-full">
      <div className="bg-background border-4 border-on-background neo-shadow p-7 sm:p-10 text-center">
        {/* Big Green Tick */}
        <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-emerald-500 border-4 border-on-background shadow-[4px_4px_0_0_#1b1c15] flex items-center justify-center">
          <span className="material-symbols-outlined text-white text-5xl font-bold select-none">
            check
          </span>
        </div>

        <span className="inline-block bg-primary-container border-2 border-on-background px-3 py-0.5 font-label-mono text-[10px] uppercase mb-3">
          PAYMENT CONFIRMED
        </span>

        <h1 className="font-display-xl text-4xl sm:text-5xl uppercase tracking-tight text-on-background leading-none mb-3">
          YOU&apos;RE IN!
        </h1>

        <p className="font-body-md text-sm text-on-surface-variant mb-7">
          Receipt &amp; protected <strong className="text-on-background">{zipFilename}</strong> sent to{" "}
          <strong className="text-on-background">{order.customerEmail}</strong>.
        </p>

        {/* Primary Download Button */}
        <a
          href={downloadHref}
          className="inline-flex items-center justify-center gap-2.5 bg-cobalt hover:bg-on-background text-white border-4 border-on-background px-6 py-4 font-headline-md text-2xl uppercase neo-shadow neo-shadow-hover transition-all w-full mb-6"
        >
          <span className="material-symbols-outlined text-2xl">download</span>
          Download .ZIP
        </a>

        {/* Simple Password Box */}
        <div className="bg-surface-container-low border-2 border-on-background p-4 text-left mb-6">
          <span className="font-label-mono text-[10px] uppercase text-secondary block mb-1.5">
            ZIP PASSWORD (YOUR EMAIL ID)
          </span>
          <div className="flex gap-2">
            <div className="flex-1 bg-background border-2 border-dashed border-on-background px-3 py-2 font-label-mono text-xs sm:text-sm text-on-background select-all truncate">
              {order.customerEmail}
            </div>
            <button
              type="button"
              onClick={handleCopyPassword}
              className="bg-primary-container hover:bg-cobalt hover:text-white text-on-background border-2 border-on-background px-3.5 py-2 font-label-mono text-[10px] uppercase shadow-[2px_2px_0_0_#000] cursor-pointer transition-colors shrink-0"
            >
              {copied ? "COPIED ✓" : "COPY"}
            </button>
          </div>
        </div>

        {/* Minimal Receipt Strip */}
        <div className="border-t-2 border-dashed border-on-background/25 pt-4 text-left font-label-mono text-[10px] text-on-surface-variant space-y-1">
          <div className="flex justify-between">
            <span>ITEM</span>
            <span className="text-on-background truncate max-w-[240px]">{productName}</span>
          </div>
          <div className="flex justify-between">
            <span>PAID</span>
            <span className="text-on-background">₹{Math.round(order.amount / 100)} INR</span>
          </div>
          <div className="flex justify-between">
            <span>ORDER</span>
            <span className="text-on-background select-all">{order.razorpayOrderId}</span>
          </div>
          <div className="flex justify-between">
            <span>PAYMENT</span>
            <span className="text-on-background select-all">{order.razorpayPaymentId || "Verified"}</span>
          </div>
        </div>
      </div>

      <div className="text-center mt-6">
        <Link
          href="/store"
          className="inline-flex items-center gap-1.5 font-label-mono text-xs uppercase text-on-background hover:text-cobalt underline"
        >
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          Back to Store
        </Link>
      </div>
    </div>
  );
}
