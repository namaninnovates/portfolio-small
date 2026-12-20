import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import OfferBar from "@/components/OfferBar";
import CheckoutClient from "@/components/CheckoutClient";
import ViralReelsShowcase from "@/components/ViralReelsShowcase";
import AgentWorkflowTerminal from "@/components/AgentWorkflowTerminal";
import StoreViewTracker from "@/components/StoreViewTracker";
import { IgReelsLogo, YtShortsLogo } from "@/components/PlatformLogos";
import { getProductConfig } from "@/lib/razorpay";
import { KitPrice, StorePricingProvider } from "@/components/StorePricing";
import { getStorePricing } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { kits, promo } = await getStorePricing();
  const fromPrice = Math.min(...kits.map((kit) => kit.basePriceInRupees));
  const offer = `${promo.discountPercent}% off with code ${promo.code}`;

  return {
    title: `Viral Reels Skill & Vault${promo.isActive ? ` (${offer})` : ""} | IAMNAMANG`,
    description:
      "1-click skill file + free ElevenLabs MCP + custom SFX + full viral workflow for Claude Code and coding agents. " +
      `Kits from ₹${fromPrice}${promo.isActive ? `, ${offer}` : ""}.`,
  };
}

export default async function StorePage() {
  const product = getProductConfig();
  const pricing = await getStorePricing();

  return (
    <StorePricingProvider pricing={pricing}>
    <main className="min-h-screen bg-background bg-grid-pattern flex flex-col justify-between selection:bg-primary-container selection:text-on-background">
      <StoreViewTracker path="/store" />
      <Navbar />
      <OfferBar />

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

              {/* Mobile-only Tier Selector & Checkout right below Hero */}
              <div id="mobile-checkout-section" className="lg:hidden mt-6 mb-4 scroll-mt-24">
                <CheckoutClient product={product} />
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

              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
                <div className="bg-primary-container border-4 border-on-background neo-shadow p-4 -rotate-1 hover:rotate-0 transition-transform">
                  <span className="font-display-xl text-4xl sm:text-5xl text-on-background leading-none block">
                    200M+
                  </span>
                  <span className="font-label-mono text-[10px] uppercase text-on-background/85 block mt-1.5">
                    VIEWS IN 3 WEEKS
                  </span>
                </div>

                <div className="bg-background border-4 border-on-background neo-shadow p-4 rotate-1 hover:rotate-0 transition-transform">
                  <span className="font-display-xl text-4xl sm:text-5xl text-secondary leading-none block">
                    180K+
                  </span>
                  <span className="font-label-mono text-[10px] uppercase text-on-surface-variant block mt-1.5">
                    COMBINED FOLLOWERS + SUBS
                  </span>
                </div>

                <div className="bg-cobalt text-white border-4 border-on-background neo-shadow p-4 -rotate-1 hover:rotate-0 transition-transform">
                  <span className="font-display-xl text-4xl sm:text-5xl leading-none block">
                    80%
                  </span>
                  <span className="font-label-mono text-[10px] uppercase text-white/90 block mt-1.5">
                    AVG RETENTION RATE
                  </span>
                </div>

                <div className="bg-background border-4 border-on-background neo-shadow p-4 rotate-1 hover:rotate-0 transition-transform">
                  <span className="font-display-xl text-4xl sm:text-5xl text-on-background leading-none block">
                    &lt;20<span className="text-2xl"> MIN</span>
                  </span>
                  <span className="font-label-mono text-[10px] uppercase text-on-surface-variant block mt-1.5">
                    BUILD TIME / REEL
                  </span>
                </div>
              </div>
            </section>

            {/* 3-Video Cascade Card (Opens on Scroll) */}
            <ViralReelsShowcase />

            {/* Important Notes Block */}
            <section id="important-notes" className="mb-12 scroll-mt-24">
              <div className="bg-primary-container/25 border-4 border-on-background neo-shadow p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b-2 border-on-background">
                  <span className="font-headline-md text-base sm:text-lg uppercase text-on-background flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary text-xl">gavel</span>
                    IMPORTANT NOTES — READ BEFORE BUYING
                  </span>
                  <span className="bg-secondary-container text-white border-2 border-on-background px-2.5 py-0.5 font-label-mono text-[10px] uppercase shadow-[2px_2px_0_0_#000]">
                    REQUIRED
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div className="bg-background border-2 border-on-background p-4">
                    <span className="inline-block bg-secondary-container text-white font-label-mono text-[10px] uppercase px-2 py-0.5 mb-2">
                      01 · COPYRIGHT POLICY
                    </span>
                    <p className="font-body-md text-xs text-on-surface-variant leading-relaxed">
                      Copyrighted / third-party IP characters (like cartoons) cannot be created or included in the kit. Original &amp; public-domain fable characters are fully supported.
                    </p>
                  </div>

                  <div className="bg-background border-2 border-on-background p-4">
                    <span className="inline-block bg-cobalt text-white font-label-mono text-[10px] uppercase px-2 py-0.5 mb-2">
                      02 · CLOUD SESSIONS
                    </span>
                    <p className="font-body-md text-xs text-on-surface-variant leading-relaxed">
                      If you don&apos;t have a laptop or desktop, you will need a <strong className="text-on-background">Codex</strong> or <strong className="text-on-background">Claude Code</strong> subscription for cloud sessions on mobile.
                    </p>
                  </div>

                  <div className="bg-background border-2 border-on-background p-4">
                    <span className="inline-block bg-primary-container text-on-background border border-on-background font-label-mono text-[10px] uppercase px-2 py-0.5 mb-2">
                      03 · ELEVENLABS MCP
                    </span>
                    <p className="font-body-md text-xs text-on-surface-variant leading-relaxed">
                      You will need <strong className="text-on-background">ElevenLabs MCP</strong> (free tier works to start) for voiceover generation.
                    </p>
                  </div>
                </div>
              </div>
            </section>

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

            {/* 3-Tier Kit Comparison Chart */}
            <section className="mb-14 border-t-4 border-on-background pt-8">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <span className="font-label-mono text-[10px] uppercase text-cobalt block mb-1">
                    COMPARE TIERS // PICK YOUR ENGINE
                  </span>
                  <h3 className="font-display-xl text-3xl sm:text-4xl uppercase tracking-tight text-on-background">
                    KIT COMPARISON.
                  </h3>
                </div>
                <span className="bg-secondary-container text-white border-2 border-on-background px-2.5 py-1 font-label-mono text-[10px] uppercase shadow-[2px_2px_0_0_#000]">
                  ONE-TIME PURCHASE
                </span>
              </div>

              <div className="border-4 border-on-background neo-shadow bg-background">
                <table className="w-full text-left border-collapse table-fixed sm:table-auto">
                  <thead>
                    <tr className="border-b-4 border-on-background bg-surface-container-low font-label-mono text-[9px] sm:text-[11px] uppercase">
                      <th className="p-2 sm:p-3.5 text-on-surface-variant w-[28%] sm:w-auto">FEATURE</th>
                      <th className="p-2 sm:p-3.5 border-l-2 border-on-background text-on-background">
                        BASIC <span className="block font-headline-md text-sm sm:text-base"><KitPrice kitId="viral-reels-basic" /></span>
                      </th>
                      <th className="p-2 sm:p-3.5 border-l-2 border-on-background bg-primary-container text-on-background">
                        INTER ★ <span className="block font-headline-md text-sm sm:text-base"><KitPrice kitId="viral-reels-intermediate" /></span>
                      </th>
                      <th className="p-2 sm:p-3.5 border-l-2 border-on-background bg-cobalt text-white">
                        PRO <span className="block font-headline-md text-sm sm:text-base"><KitPrice kitId="viral-reels-pro" /></span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="font-body-md text-[10px] sm:text-xs divide-y-2 divide-on-background/20 break-words">
                    <tr>
                      <td className="p-3 font-bold text-on-background">Best For</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-surface-variant">Trying it out cheaply</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 font-medium text-on-background">Posting regularly with variety</td>
                      <td className="p-3 border-l-2 border-on-background/20 font-medium text-on-background">Growing a viral fable channel</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">1-Click Setup (Mac &amp; Win)</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-background">✅ Included</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 text-on-background">✅ Included</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-background">✅ Included</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">PDF Setup Guide + CLI (<code className="font-label-mono text-[10px]">op</code>)</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-background">✅ Included</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 text-on-background">✅ Included</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-background">✅ Included</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">Claude / Cursor / Antigravity</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-background">✅ SKILL.md + AGENTS.md</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 text-on-background">✅ SKILL.md + AGENTS.md</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-background">✅ SKILL.md + AGENTS.md</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">Voice + Auto-Captions + Force Align</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-background">✅ Full pipeline</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 text-on-background">✅ Full pipeline</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-background">✅ Full pipeline</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">Post Copy Generator (<code className="font-label-mono text-[10px]">post.md</code>)</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-background">✅ YT Shorts + IG Reels</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 text-on-background">✅ YT Shorts + IG Reels</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-background">✅ YT Shorts + IG Reels</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">Scene Worlds</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-surface-variant">2 (india, fable)</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 font-medium text-on-background">7 Worlds</td>
                      <td className="p-3 border-l-2 border-on-background/20 font-medium text-on-background">7 + 6 Animal-Fable</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">Example Scripts</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-surface-variant">1 (nvidia-story)</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 text-on-background">2 (nvidia + fable)</td>
                      <td className="p-3 border-l-2 border-on-background/20 font-medium text-on-background">2 + 5-Part Series Template</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">Voice Emotion (11Labs)</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-surface-variant">Plain voice</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 font-medium text-on-background">✅ Audio tags + expressive</td>
                      <td className="p-3 border-l-2 border-on-background/20 font-medium text-on-background">✅ Audio tags + expressive</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">Facial Expressions</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-surface-variant">6 fixed presets</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 text-on-background">6 fixed presets</td>
                      <td className="p-3 border-l-2 border-on-background/20 font-medium text-on-background">21 Emotion Engine + Tears</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">Look &amp; Font</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-surface-variant">Daylight + Oswald</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 text-on-background">Daylight + Oswald</td>
                      <td className="p-3 border-l-2 border-on-background/20 font-medium text-on-background">4 Grades + 4 Styles (Anton)</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">Transitions</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-surface-variant">Slides</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 text-on-background">Slides + Zoom dissolve</td>
                      <td className="p-3 border-l-2 border-on-background/20 font-medium text-on-background">+ Match cut &amp; Paper tear</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">Quality Checks &amp; Infographics</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-surface-variant">—</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 text-on-background">op sheet, framing, hook_gaps</td>
                      <td className="p-3 border-l-2 border-on-background/20 font-medium text-on-background">+ promo.js infographics</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-on-background">Setup Support</td>
                      <td className="p-3 border-l-2 border-on-background/20 text-on-surface-variant">✅ Email support</td>
                      <td className="p-3 border-l-2 border-on-background/20 bg-primary-container/20 text-on-background">✅ Email support</td>
                      <td className="p-3 border-l-2 border-on-background/20 font-bold text-cobalt">✅ 20-min 1-on-1 Call + Email</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Expanded FAQ Section */}
            <section className="border-t-4 border-on-background pt-8">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <span className="font-label-mono text-[10px] uppercase text-cobalt block mb-1">
                    GOT QUESTIONS? // EVERYTHING YOU NEED TO KNOW
                  </span>
                  <h3 className="font-display-xl text-3xl sm:text-4xl uppercase tracking-tight text-on-background">
                    FREQUENTLY ASKED.
                  </h3>
                </div>
                <span className="bg-primary-container border-2 border-on-background px-2.5 py-1 font-label-mono text-[10px] uppercase shadow-[2px_2px_0_0_#000]">
                  8 ANSWERS
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-surface-container-low border-2 border-on-background p-4">
                  <h4 className="font-headline-md text-base uppercase text-on-background mb-1">
                    ANY CODING AGENT?
                  </h4>
                  <p className="font-body-md text-xs text-on-surface-variant leading-relaxed">
                    Works with Claude Code, Cursor, Antigravity, or any agent supporting standard Markdown + MCP.
                  </p>
                </div>

                <div className="bg-surface-container-low border-2 border-on-background p-4">
                  <h4 className="font-headline-md text-base uppercase text-on-background mb-1">
                    NO EDITING SKILL?
                  </h4>
                  <p className="font-body-md text-xs text-on-surface-variant leading-relaxed">
                    Zero timeline scrubbing. Agent scripts hooks, voices via free ElevenLabs MCP &amp; syncs SFX automatically.
                  </p>
                </div>

                <div className="bg-surface-container-low border-2 border-on-background p-4">
                  <h4 className="font-headline-md text-base uppercase text-on-background mb-1">
                    WHICH KIT SHOULD I PICK?
                  </h4>
                  <p className="font-body-md text-xs text-on-surface-variant leading-relaxed">
                    Basic (<KitPrice kitId="viral-reels-basic" />) gives Skill + Guide. Intermediate (<KitPrice kitId="viral-reels-intermediate" />, Popular) adds 7 Worlds, ElevenLabs Voice Emotion &amp; Quality Checks. Pro (<KitPrice kitId="viral-reels-pro" />) unlocks the Animal-Fable Pack, Emotion Engine &amp; 1-on-1 setup call.
                  </p>
                </div>

                <div className="bg-surface-container-low border-2 border-on-background p-4">
                  <h4 className="font-headline-md text-base uppercase text-on-background mb-1">
                    FREE ELEVENLABS MCP?
                  </h4>
                  <p className="font-body-md text-xs text-on-surface-variant leading-relaxed">
                    Yes — wired for the free ElevenLabs MCP tier. No paid ElevenLabs plan is required to start generating.
                  </p>
                </div>

                <div className="bg-surface-container-low border-2 border-on-background p-4">
                  <h4 className="font-headline-md text-base uppercase text-on-background mb-1">
                    HOW FAST TO BUILD A REEL?
                  </h4>
                  <p className="font-body-md text-xs text-on-surface-variant leading-relaxed">
                    Under 20 minutes end-to-end per 9:16 reel, exported and ready to ship on YouTube Shorts &amp; Instagram Reels.
                  </p>
                </div>

                <div className="bg-surface-container-low border-2 border-on-background p-4">
                  <h4 className="font-headline-md text-base uppercase text-on-background mb-1">
                    MAC, WINDOWS &amp; MOBILE?
                  </h4>
                  <p className="font-body-md text-xs text-on-surface-variant leading-relaxed">
                    Desktop includes 1-click setup for macOS (<code className="font-label-mono text-[11px]">Setup.command</code>) and Windows (<code className="font-label-mono text-[11px]">Setup.bat</code>). If you don&apos;t have a laptop/desktop and use mobile, you&apos;ll need a <strong className="text-on-background">Codex</strong> or <strong className="text-on-background">Claude Code</strong> subscription for cloud sessions.
                  </p>
                </div>

                <div className="bg-surface-container-low border-2 border-on-background p-4">
                  <h4 className="font-headline-md text-base uppercase text-on-background mb-1">
                    INSTANT UNLOCK &amp; PASSWORD?
                  </h4>
                  <p className="font-body-md text-xs text-on-surface-variant leading-relaxed">
                    Pay via Razorpay and your .ZIP download + email receipt arrive immediately. Your .ZIP password is your checkout email.
                  </p>
                </div>

                <div className="bg-surface-container-low border-2 border-on-background p-4">
                  <h4 className="font-headline-md text-base uppercase text-on-background mb-1">
                    LOST MY LINK OR EMAIL?
                  </h4>
                  <p className="font-body-md text-xs text-on-surface-variant leading-relaxed">
                    Click <strong className="text-on-background">Already bought? Recover .zip</strong> in the checkout card with your email (and optional Razorpay Payment ID) anytime.
                  </p>
                </div>
              </div>
            </section>

            {/* Terms, Conditions & Disclaimers */}
            <section className="mt-8 border-t-4 border-on-background pt-6">
              <div className="bg-surface-container-low border-2 border-on-background p-4 sm:p-5 space-y-2.5">
                <span className="font-label-mono text-[10px] uppercase text-cobalt block">
                  TERMS, CONDITIONS &amp; DISCLAIMERS
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-body-md text-[11px] leading-relaxed text-on-surface-variant">
                  <p>
                    <strong className="text-on-background">1. Personal &amp; Client Use License:</strong> Single-user license for your own content creation and client projects. You may not resell, share, leak, or redistribute the kit files, skills, or assets.
                  </p>
                  <p>
                    <strong className="text-on-background">2. Digital Delivery &amp; Refunds:</strong> Instant password-protected .ZIP delivery (password = checkout email). Due to the digital nature of this product, all sales are final and non-refundable.
                  </p>
                  <p>
                    <strong className="text-on-background">3. Results Disclaimer:</strong> Metrics shown (200M+ views in 3 weeks, 180K+ combined followers and subscribers, 80% retention) are real results from our own campaigns. Individual reach and earnings depend on your niche, consistency, and execution.
                  </p>
                  <p>
                    <strong className="text-on-background">4. Third-Party Tools:</strong> Compatible with coding agents (Claude Code, Cursor, Antigravity) and ElevenLabs MCP. Third-party APIs or free-tier limits are subject to their respective providers.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: CONSTANT PRICE BOX + WORKFLOW TERMINAL BELOW IT (4 COLS) */}
          <div id="checkout-section" className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="hidden lg:block">
              <CheckoutClient product={product} />
            </div>
            <AgentWorkflowTerminal />
          </div>
        </div>
      </div>

      {/* Bottom padding so sticky bar doesn't cover content */}
      <div className="lg:hidden h-20" />

      <Footer />
    </main>
    </StorePricingProvider>
  );
}
