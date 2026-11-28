"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { IgReelsLogo, YtShortsLogo } from "@/components/PlatformLogos";

const ALL_REELS = [
  {
    id: "jensen-story",
    title: "The Nvidia Story",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/jensen-story.webm?v=2",
    accent: "bg-secondary-container text-white",
  },
  {
    id: "croc-heart",
    title: "Wo Bewakoof Nahi Tha",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/croc-heart.webm?v=2",
    accent: "bg-primary-container text-on-background",
  },
  {
    id: "har-salaam",
    title: "Har Salaam Hamla",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/har-salaam.webm?v=2",
    accent: "bg-cobalt text-white",
  },
  {
    id: "galti-sapna",
    title: "Galti Sapna Nahi Thi",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/galti-sapna.webm?v=2",
    accent: "bg-primary-container text-on-background",
  },
  {
    id: "shravan-kumar",
    title: "Ek Galat Teer",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/shravan-kumar.webm?v=2",
    accent: "bg-secondary-container text-white",
  },
];

function ReelVideo({ id, src, isUnmuted, registerVideo }) {
  const videoRef = useRef(null);
  const isUnmutedRef = useRef(isUnmuted);
  const isVisibleRef = useRef(true);

  useEffect(() => {
    isUnmutedRef.current = isUnmuted;
    const el = videoRef.current;
    if (!el) return;
    el.defaultMuted = !isUnmuted;
    el.muted = !isUnmuted;
  }, [isUnmuted]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    registerVideo(id, el);

    let playPromise = null;
    const safePlay = () => {
      if (!el || !isVisibleRef.current || !el.paused) return;
      el.defaultMuted = !isUnmutedRef.current;
      el.muted = !isUnmutedRef.current;
      const p = el.play();
      if (p && typeof p.catch === "function") {
        playPromise = p;
        p.catch((err) => {
          if (err?.name === "NotAllowedError") {
            el.muted = true;
            el.defaultMuted = true;
            el.play().catch(() => {});
          }
        }).finally(() => {
          if (playPromise === p) playPromise = null;
        });
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          safePlay();
        } else if (!el.paused) {
          el.pause();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);

    el.addEventListener("canplay", safePlay);
    safePlay();

    return () => {
      observer.disconnect();
      el.removeEventListener("canplay", safePlay);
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
      onEnded={(e) => {
        e.currentTarget.currentTime = 0;
        e.currentTarget.play().catch(() => {});
      }}
      className="w-full h-full object-cover"
    />
  );
}

export default function ViralReelsShowcase() {
  const [activeAudioId, setActiveAudioId] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [scrollOpen, setScrollOpen] = useState(0);
  const [isDesktopGrid, setIsDesktopGrid] = useState(true);
  const videoRefs = useRef({});

  const registerVideo = useCallback((id, el) => {
    videoRefs.current[id] = el;
  }, []);

  // Track screen width for clean 5-card horizontal cascade on sm+ and clean wrap on mobile
  useEffect(() => {
    const checkWidth = () => setIsDesktopGrid(window.innerWidth >= 640);
    checkWidth();
    window.addEventListener("resize", checkWidth);
    return () => window.removeEventListener("resize", checkWidth);
  }, []);

  // Scroll-driven spread animation: tight 5-card fan (0) -> spread open side-by-side (1)
  useEffect(() => {
    let rafId = null;

    const updateProgress = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      const progress = Math.min(1, Math.max(0, y / 240));
      setScrollOpen(progress);
      rafId = null;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const toggleAudio = (id) => {
    if (activeAudioId === id) {
      if (videoRefs.current[id]) {
        videoRefs.current[id].muted = true;
      }
      setActiveAudioId(null);
      return;
    }

    Object.keys(videoRefs.current).forEach((key) => {
      if (videoRefs.current[key]) {
        videoRefs.current[key].muted = true;
      }
    });

    const target = videoRefs.current[id];
    if (target) {
      target.muted = false;
      target.volume = 1.0;
      target.play().catch(() => {});
    }
    setActiveAudioId(id);
  };

  const p = manualOpen ? 1 : scrollOpen;

  const getCardStyle = (idx) => {
    if (!isDesktopGrid) {
      const tilts = [-3, 2, -2, 3, -1];
      return {
        transform: `rotate(${(1 - p) * tilts[idx]}deg)`,
        zIndex: idx === 2 ? 20 : 10,
      };
    }

    if (idx === 0) {
      const tx = (1 - p) * 140;
      const ty = (1 - p) * 16;
      const rot = (1 - p) * -14 + p * -2;
      const sc = 0.88 + p * 0.12;
      return {
        transform: `translate3d(${tx}%, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`,
        zIndex: 10,
      };
    }
    if (idx === 1) {
      const tx = (1 - p) * 70;
      const ty = (1 - p) * 6;
      const rot = (1 - p) * -7 + p * 1;
      const sc = 0.94 + p * 0.06;
      return {
        transform: `translate3d(${tx}%, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`,
        zIndex: 20,
      };
    }
    if (idx === 2) {
      const ty = (1 - p) * -8;
      const rot = (1 - p) * 1.5;
      const sc = 1.06 - p * 0.06;
      return {
        transform: `translate3d(0, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`,
        zIndex: 30,
      };
    }
    if (idx === 3) {
      const tx = (1 - p) * -70;
      const ty = (1 - p) * 6;
      const rot = (1 - p) * 7 + p * -1;
      const sc = 0.94 + p * 0.06;
      return {
        transform: `translate3d(${tx}%, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`,
        zIndex: 20,
      };
    }
    const tx = (1 - p) * -140;
    const ty = (1 - p) * 16;
    const rot = (1 - p) * 14 + p * 2;
    const sc = 0.88 + p * 0.12;
    return {
      transform: `translate3d(${tx}%, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`,
      zIndex: 10,
    };
  };

  return (
    <section className="mb-14">
      <div className="bg-surface-container-low bg-dots border-4 border-on-background neo-shadow p-4 sm:p-6 relative overflow-hidden">
        {/* Card Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-error animate-pulse inline-block" />
            <span className="font-label-mono text-[11px] uppercase text-on-background">
              {p > 0.65
                ? "MADE WITH THIS EXACT PIPELINE // TAP FOR AUDIO"
                : "MADE WITH THIS EXACT PIPELINE // SCROLL TO OPEN"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setManualOpen((prev) => !prev)}
            className="bg-primary-container hover:bg-cobalt hover:text-white border-2 border-on-background px-2.5 py-0.5 font-label-mono text-[10px] uppercase shadow-[2px_2px_0_0_#000] cursor-pointer transition-colors"
          >
            {p > 0.8 ? "STACK" : "OPEN ALL"}
          </button>
        </div>

        {/* 5-Video Cascade Grid: All 5 Playing Non-Stop */}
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
                className={`relative aspect-[9/16] w-full border-[3px] border-on-background bg-on-background neo-shadow cursor-pointer group hover:!z-40 ${
                  idx === 4 ? "col-span-2 sm:col-span-1 max-w-[160px] sm:max-w-none mx-auto" : ""
                } ${isUnmuted ? "ring-4 ring-primary-container" : ""}`}
              >
                <ReelVideo
                  id={reel.id}
                  src={reel.videoUrl}
                  isUnmuted={isUnmuted}
                  registerVideo={registerVideo}
                />

                {/* Minimal Bottom Overlay: Title + Sound Icon */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2 flex items-end justify-between gap-1">
                  <span className="font-headline-md text-[11px] sm:text-xs uppercase text-white tracking-wide truncate">
                    {reel.title}
                  </span>
                  <span
                    className={`w-6 h-6 shrink-0 border border-on-background flex items-center justify-center transition-colors ${
                      isUnmuted
                        ? "bg-primary-container text-on-background"
                        : "bg-background/90 text-on-background group-hover:bg-primary-container"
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

        {/* Clean Bottom Meta Strip with Signature Platform Logos */}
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
