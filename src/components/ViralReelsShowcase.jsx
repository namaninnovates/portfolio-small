"use client";

import { memo, useState, useRef, useEffect, useCallback } from "react";
import { IgReelsLogo, YtShortsLogo } from "@/components/PlatformLogos";

const ALL_REELS = [
  {
    id: "jensen-story",
    title: "The Nvidia Story",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/jensen-story.mp4?v=3",
    accent: "bg-secondary-container text-white",
  },
  {
    id: "croc-heart",
    title: "Wo Bewakoof Nahi Tha",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/croc-heart.mp4?v=3",
    accent: "bg-primary-container text-on-background",
  },
  {
    id: "har-salaam",
    title: "Har Salaam Hamla",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/har-salaam.mp4?v=3",
    accent: "bg-cobalt text-white",
  },
  {
    id: "galti-sapna",
    title: "Galti Sapna Nahi Thi",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/galti-sapna.mp4?v=3",
    accent: "bg-primary-container text-on-background",
  },
  {
    id: "shravan-kumar",
    title: "Ek Galat Teer",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/shravan-kumar.mp4?v=3",
    accent: "bg-secondary-container text-white",
  },
];

const ReelVideo = memo(function ReelVideo({ id, src, registerVideo }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    registerVideo(id, el);
    el.defaultMuted = true;
    el.muted = true;

    const tryPlay = () => {
      if (el.paused) {
        el.play().catch(() => { });
      }
    };

    tryPlay();
    el.addEventListener("loadeddata", tryPlay);
    el.addEventListener("canplay", tryPlay);

    return () => {
      el.removeEventListener("loadeddata", tryPlay);
      el.removeEventListener("canplay", tryPlay);
    };
  }, [id, registerVideo]);

  return (
    <video
      ref={videoRef}
      src={src}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      className="w-full h-full object-cover pointer-events-none"
    />
  );
});

export default function ViralReelsShowcase() {
  const [activeAudioId, setActiveAudioId] = useState(null);
  const [scrollOpen, setScrollOpen] = useState(0);
  const [isDesktopGrid, setIsDesktopGrid] = useState(true);
  const videoRefs = useRef({});

  const registerVideo = useCallback((id, el) => {
    videoRefs.current[id] = el;
  }, []);

  // ── Responsive check ────────────────────────────────────
  useEffect(() => {
    const checkWidth = () => setIsDesktopGrid(window.innerWidth >= 640);
    checkWidth();
    window.addEventListener("resize", checkWidth);
    return () => window.removeEventListener("resize", checkWidth);
  }, []);

  // ── Scroll-driven spread animation ─────────────────────
  useEffect(() => {
    let rafId = null;
    const updateProgress = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      setScrollOpen(Math.min(1, Math.max(0, y / 240)));
      rafId = null;
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // ── Audio toggle ────────────────────────────────────────
  const toggleAudio = (id) => {
    Object.values(videoRefs.current).forEach((el) => {
      if (el) el.muted = true;
    });
    if (activeAudioId === id) {
      setActiveAudioId(null);
      return;
    }
    const target = videoRefs.current[id];
    if (target) {
      target.muted = false;
      target.volume = 1.0;
      target.play().catch(() => { });
    }
    setActiveAudioId(id);
  };

  const p = scrollOpen;

  const getCardStyle = (idx) => {
    if (!isDesktopGrid) {
      const tilts = [-3, 2, -2, 3, -1];
      return { transform: `rotate(${(1 - p) * tilts[idx]}deg)`, zIndex: idx === 2 ? 20 : 10 };
    }
    const configs = [
      { tx: 140, ty: 16, r0: -14, r1: -2, s0: 0.88, z: 10 },
      { tx: 70, ty: 6, r0: -7, r1: 1, s0: 0.94, z: 20 },
      { tx: 0, ty: -8, r0: 1.5, r1: 0, s0: 1.06, z: 30, invert: true },
      { tx: -70, ty: 6, r0: 7, r1: -1, s0: 0.94, z: 20 },
      { tx: -140, ty: 16, r0: 14, r1: 2, s0: 0.88, z: 10 },
    ];
    const c = configs[idx];
    const tx = c.invert ? 0 : (1 - p) * c.tx;
    const ty = (1 - p) * c.ty;
    const rot = c.r0 + p * (c.r1 - c.r0);
    const sc = c.invert ? c.s0 - p * (c.s0 - 1) : c.s0 + p * (1 - c.s0);
    return { transform: `translate3d(${tx}%, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`, zIndex: c.z };
  };

  return (
    <section className="mb-14">
      <div className="bg-surface-container-low bg-dots border-4 border-on-background neo-shadow p-4 sm:p-6 relative overflow-hidden">
        {/* Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-error animate-pulse inline-block" />
            <span className="font-label-mono text-[11px] uppercase text-on-background">
              {p > 0.65
                ? "MADE WITH THIS EXACT PIPELINE // TAP FOR AUDIO"
                : "MADE WITH THIS EXACT PIPELINE // SCROLL TO OPEN"}
            </span>
          </div>
        </div>

        {/* 5-Video Cascade Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-3.5 py-4 sm:py-7">
          {ALL_REELS.map((reel, idx) => {
            const isUnmuted = activeAudioId === reel.id;
            const style = getCardStyle(idx);
            return (
              <div
                key={reel.id}
                onClick={() => toggleAudio(reel.id)}
                style={{
                  transform: isUnmuted
                    ? "translate3d(0, -10px, 0) rotate(0deg) scale(1.06)"
                    : style.transform,
                  zIndex: isUnmuted ? 40 : style.zIndex,
                  transition: "transform 160ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className={`relative aspect-[9/16] w-full border-[3px] border-on-background bg-on-background neo-shadow select-none ${idx === 4 ? "col-span-2 sm:col-span-1 max-w-[160px] sm:max-w-none mx-auto" : ""
                  } ${isUnmuted ? "ring-4 ring-primary-container" : ""}`}
              >
                <ReelVideo
                  id={reel.id}
                  src={reel.videoUrl}
                  registerVideo={registerVideo}
                />

                {/* Bottom Overlay: Title + Sound Icon */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2 flex items-end justify-between gap-1 pointer-events-none">
                  <span className="font-headline-md text-[11px] sm:text-xs uppercase text-white tracking-wide truncate">
                    {reel.title}
                  </span>
                  <span
                    className={`w-6 h-6 shrink-0 border border-on-background flex items-center justify-center ${isUnmuted ? "bg-primary-container text-on-background" : "bg-background/90 text-on-background"
                      }`}
                  >
                    <span className="material-symbols-outlined text-xs">
                      {isUnmuted ? "volume_up" : "volume_off"}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Meta Strip */}
        <div className="mt-2 pt-3 border-t-2 border-dashed border-on-background/25 flex flex-wrap items-center justify-between gap-2">
          <span className="font-label-mono text-[10px] uppercase text-on-background">
            ALL 5 REELS BUILT END-TO-END USING THIS EXACT PIPELINE
          </span>
          <div className="flex items-center gap-2">
            <IgReelsLogo sizeClass="w-6 h-6" rotate="-rotate-6" />
            <YtShortsLogo sizeClass="w-6 h-6" rotate="rotate-6" />
            <span className="font-label-mono text-[9px] uppercase text-on-surface-variant ml-0.5">
              READY TO SHIP
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
