import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CheckoutClient from "@/components/CheckoutClient";
import ViralReelsShowcase from "@/components/ViralReelsShowcase";
import AgentWorkflowTerminal from "@/components/AgentWorkflowTerminal";
import StoreViewTracker from "@/components/StoreViewTracker";
import { IgReelsLogo, YtShortsLogo } from "@/components/PlatformLogos";
import { getProductConfig } from "@/lib/razorpay";
import { getDynamicStorePricing } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Viral Reels Skill & Vault (20% Intro Offer) | IAMNAMANG",
  description:
    "1-click skill file + free ElevenLabs MCP + custom SFX + full viral workflow for Claude Code and coding agents. First 100 users get 20% off ₹999.",
};

export default async function StorePage() {
  const product = getProductConfig();
  const pricing = await getDynamicStorePricing();

  return (
    <main className="min-h-screen bg-background bg-grid-pattern flex flex-col justify-between selection:bg-primary-container selection:text-on-background">
      <StoreViewTracker path="/store" />
      <Navbar />

      <div className="pt-10 md:pt-14 pb-20 px-margin-mobile md:px-margin-desktop flex-1 max-w-[1360px] mx-auto w-full">
        {/* ─── 2-COLUMN SPLIT: HERO + CASCADE + BIG 1-CLICK SETUP ON LEFT, PRICE BOX + TERMINAL ON RIGHT ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-12 items-start">
          {/* LEFT COLUMN (8 COLS) */}
          <div className="lg:col-span-8 min-w-0">
            {/* Minimal Creative Hero */}
            <section className="mb-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-4">
                <h1 className="font-display-xl text-display-xl-mobile md:text-[72px] md:leading-[0.94] uppercase tracking-tighter text-on-background">
                  SHIP{" "}
                  <span className="bg-primary-container px-2 border-4 border-on-background inline-block -rotate-1">
                    VIRAL
                  </span>{" "}
                  REELS <br />
                  IN ONE CLICK.
                </h1>

                {/* Aesthetic Signature Platform Logos Cluster Right of Headline */}
                <div className="relative flex items-center self-start sm:self-center shrink-0 pr-2 py-2">
                  <div className="absolute -inset-2 bg-dots rounded-full border-2 border-on-background/30 opacity-60 pointer-events-none" />
                  <span className="material-symbols-outlined text-cobalt text-2xl rotate-12 absolute -top-2 right-0 z-30 select-none">
                    bolt
                  </span>
                  <IgReelsLogo
                    sizeClass="w-14 h-14 md:w-20 md:h-20"
                    rotate="-rotate-12 -translate-y-1.5"
                    className="relative z-10 shadow-[6px_6px_0_0_#1b1c15]"
                  />
                  <YtShortsLogo
                    sizeClass="w-14 h-14 md:w-20 md:h-20"
                    rotate="rotate-12 translate-y-2.5"
                    className="relative z-20 -ml-4 shadow-[6px_6px_0_0_#1b1c15]"
                  />
                </div>
              </div>

              <p className="font-body-lg text-on-surface-variant max-w-xl mb-5">
                My exact{" "}
                <strong className="text-on-background">
                  Skill File + Assets + SFX Vault + Scripting Workflow
                </strong>{" "}
                for coding agents. Plug in ElevenLabs MCP, generate 1M+ view edits, and earn on YouTube &amp; Instagram.
              </p>

              {/* Mobile-only jump button */}
              <div className="lg:hidden mb-6">
                <a
                  href="#checkout-section"
                  className="bg-primary-container text-on-background border-4 border-on-background px-6 py-3 font-headline-md text-xl uppercase neo-shadow inline-flex items-center gap-2"
                >
                  GET THE VAULT — ₹{pricing.finalPriceInRupees}
                  <span className="material-symbols-outlined text-xl">south</span>
                </a>
              </div>
            </section>

            {/* Aesthetic Proven Results Strip */}
            <section className="mb-10">
              <div className="flex items-center justify-between mb-3">
                <span className="font-label-mono text-[10px] uppercase text-on-surface-variant tracking-wider">
                  PROVEN RESULTS // REAL CAMPAIGN METRICS
                </span>
                <span className="font-label-mono text-[10px] uppercase text-cobalt">
                  VERIFIED OUTPUT
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="bg-primary-container border-4 border-on-background neo-shadow p-4 -rotate-1 hover:rotate-0 transition-transform">
                  <span className="font-display-xl text-4xl sm:text-5xl text-on-background leading-none block">
                    14M+
                  </span>
                  <span className="font-label-mono text-[10px] uppercase text-on-background/85 block mt-1.5">
                    REACH IN 48 HRS
                  </span>
                </div>

                <div className="bg-background border-4 border-on-background neo-shadow p-4 rotate-1 hover:rotate-0 transition-transform">
                  <span className="font-display-xl text-4xl sm:text-5xl text-secondary leading-none block">
                    10K+
                  </span>
                  <span className="font-label-mono text-[10px] uppercase text-on-surface-variant block mt-1.5">
                    FOLLOWERS GAINED
                  </span>
                </div>

                <div className="bg-cobalt text-white border-4 border-on-background neo-shadow p-4 -rotate-1 hover:rotate-0 transition-transform">
                  <span className="font-display-xl text-4xl sm:text-5xl leading-none block">
                    75%+
                  </span>
                  <span className="font-label-mono text-[10px] uppercase text-white/90 block mt-1.5">
                    AVG RETENTION
                  </span>
                </div>

                <div className="bg-background border-4 border-on-background neo-shadow p-4 rotate-1 hover:rotate-0 transition-transform">
                  <span className="font-display-xl text-4xl sm:text-5xl text-on-background leading-none block">
                    &lt;15M
                  </span>
                  <span className="font-label-mono text-[10px] uppercase text-on-surface-variant block mt-1.5">
                    BUILD TIME / REEL
                  </span>
                </div>
              </div>
            </section>

            {/* 3-Video Cascade Card (Opens on Scroll) */}
            <ViralReelsShowcase />

            {/* BIG 1-CLICK SETUP SECTION */}
            <section className="mb-14">
              <div className="mb-8">
                <span className="font-label-mono text-xs uppercase text-cobalt block mb-2">
                  ZERO TIMELINES // READY OUT OF THE BOX
                </span>
                <h2 className="font-display-xl text-5xl sm:text-6xl md:text-[76px] md:leading-[0.92] uppercase tracking-tighter text-on-background">
                  <span className="bg-primary-container border-4 border-on-background px-3 py-0.5 inline-block -rotate-1 neo-shadow mr-3">
                    1-CLICK
                  </span>
                  SETUP.
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-background border-4 border-on-background neo-shadow p-5 -rotate-1 hover:rotate-0 transition-transform">
                  <span className="font-display-xl text-5xl text-cobalt leading-none block mb-3">
                    01
                  </span>
                  <h3 className="font-headline-md text-xl uppercase text-on-background mb-1.5">
                    DROP SKILL FILE
                  </h3>
                  <p className="font-body-md text-xs text-on-surface-variant">
                    Paste <code className="font-label-mono text-[11px] text-on-background">viral-reels.skill.md</code> into Claude Code, Cursor, or any coding agent.
                  </p>
                </div>

                <div className="bg-background border-4 border-on-background neo-shadow p-5 rotate-1 hover:rotate-0 transition-transform">
                  <span className="font-display-xl text-5xl text-secondary leading-none block mb-3">
                    02
                  </span>
                  <h3 className="font-headline-md text-xl uppercase text-on-background mb-1.5">
                    LINK 11LABS MCP
                  </h3>
                  <p className="font-body-md text-xs text-on-surface-variant">
                    Add your key into <code className="font-label-mono text-[11px] text-on-background">elevenlabs-mcp.json</code>. Custom SFX &amp; voice profiles auto-wire.
                  </p>
                </div>

                <div className="bg-primary-container border-4 border-on-background neo-shadow p-5 -rotate-1 hover:rotate-0 transition-transform relative">
                  <div className="flex items-start justify-between mb-3">
                    <span className="font-display-xl text-5xl text-on-background leading-none block">
                      03
                    </span>
                    <div className="flex items-center gap-1.5">
                      <IgReelsLogo sizeClass="w-7 h-7" rotate="-rotate-6" />
                      <YtShortsLogo sizeClass="w-7 h-7" rotate="rotate-6" />
                    </div>
                  </div>
                  <h3 className="font-headline-md text-xl uppercase text-on-background mb-1.5">
                    SHIP &amp; EARN
                  </h3>
                  <p className="font-body-md text-xs text-on-background/80">
                    Run one prompt. Agent scripts hooks, voices, syncs SFX &amp; preps YT Shorts + IG Reels.
                  </p>
                </div>
              </div>
            </section>

            {/* Ultra-Minimal 3-Line Micro FAQ */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t-4 border-on-background pt-6">
              <div className="bg-surface-container-low border-2 border-on-background p-4">
                <h4 className="font-headline-md text-base uppercase text-on-background mb-1">
                  ANY CODING AGENT?
                </h4>
                <p className="font-body-md text-xs text-on-surface-variant">
                  Works with Claude Code, Cursor, or Antigravity via standard Markdown + MCP.
                </p>
              </div>

              <div className="bg-surface-container-low border-2 border-on-background p-4">
                <h4 className="font-headline-md text-base uppercase text-on-background mb-1">
                  NO EDITING SKILL?
                </h4>
                <p className="font-body-md text-xs text-on-surface-variant">
                  Zero timeline scrubbing. Agent scripts hooks, voices via ElevenLabs &amp; drops SFX.
                </p>
              </div>

              <div className="bg-surface-container-low border-2 border-on-background p-4">
                <h4 className="font-headline-md text-base uppercase text-on-background mb-1">
                  INSTANT UNLOCK?
                </h4>
                <p className="font-body-md text-xs text-on-surface-variant">
                  Pay ₹{pricing.finalPriceInRupees} via Razorpay and the ZIP link + password reveal right here + email.
                </p>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: CONSTANT PRICE BOX + WORKFLOW TERMINAL BELOW IT (4 COLS) */}
          <div id="checkout-section" className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <CheckoutClient product={product} pricing={pricing} />
            <AgentWorkflowTerminal />
          </div>
        </div>
      </div>

      {/* ── Sticky Mobile Buy Bar (hidden on lg+) ──────────────── */}
      <div className="fixed bottom-0 inset-x-0 z-50 lg:hidden border-t-4 border-on-background bg-background flex items-center justify-between gap-3 px-4 py-3 shadow-[0_-4px_0_0_#000]">
        <div className="flex flex-col leading-tight">
          <span className="font-display-xl text-2xl text-on-background leading-none">
            ₹{pricing.finalPriceInRupees}
            <span className="font-label-mono text-[10px] text-on-surface-variant ml-2 line-through">₹{pricing.basePriceInRupees}</span>
          </span>
          <span className="font-label-mono text-[9px] uppercase text-cobalt">
            {pricing.spotsRemaining} SPOTS LEFT · {pricing.discountPercent}% OFF
          </span>
        </div>
        <a
          href="#checkout-section"
          className="bg-primary-container text-on-background border-4 border-on-background px-5 py-2.5 font-headline-md text-lg uppercase neo-shadow flex items-center gap-1.5 shrink-0"
        >
          UNLOCK NOW
          <span className="material-symbols-outlined text-base">arrow_downward</span>
        </a>
      </div>

      {/* Bottom padding so sticky bar doesn't cover content */}
      <div className="lg:hidden h-20" />

      <Footer />
    </main>
  );
}
