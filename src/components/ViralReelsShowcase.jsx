"use client";

import { memo, useState, useRef, useEffect, useCallback } from "react";
import { IgReelsLogo, YtShortsLogo } from "@/components/PlatformLogos";

const ALL_REELS = [
  {
    id: "kachua-khargosh",
    title: "Kachua Khargosh",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/kachua-khargosh.mp4?v=3",
    accent: "bg-secondary-container text-white",
  },
  {
    id: "croc-heart",
    title: "Wo Bewakoof Nahi Tha",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/croc-heart.mp4?v=3",
    accent: "bg-primary-container text-on-background",
  },
  {
    id: "oggy-1",
    title: "Oggy",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/oggy-1.mp4?v=3",
    accent: "bg-cobalt text-white",
  },
  {
    id: "masao-shinchan",
    title: "Masao",
    videoUrl: "https://pub-29dd5871a0e141ccb0aa09cd412eff3a.r2.dev/store/masao-shinchan.mp4?v=3",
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

    const startAfterPaint = () => {
      el.preload = "auto";
      if (el.paused) {
        el.play().catch(() => {});
      }
    };

    const timer = setTimeout(startAfterPaint, 150);
    el.addEventListener("loadeddata", startAfterPaint);
    el.addEventListener("canplay", startAfterPaint);

    return () => {
      clearTimeout(timer);
      el.removeEventListener("loadeddata", startAfterPaint);
      el.removeEventListener("canplay", startAfterPaint);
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
      preload="none"
      className="w-full h-full object-cover pointer-events-none"
    />
  );
});

export default function ViralReelsShowcase() {
  const [activeAudioId, setActiveAudioId] = useState(null);
  const videoRefs = useRef({});
  const carouselRef = useRef(null);
  const isPausedRef = useRef(false);

  const registerVideo = useCallback((id, el) => {
    videoRefs.current[id] = el;
  }, []);

  // Continuous horizontal auto-scroll on mobile carousel
  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;

    let rafId = null;
    let lastTime = 0;
    const SPEED_PX_PER_SEC = 34;

    const step = (time) => {
      if (!lastTime) lastTime = time;
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      if (!isPausedRef.current && !activeAudioId && el.scrollWidth > el.clientWidth) {
        el.scrollLeft += SPEED_PX_PER_SEC * dt;
        if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 1) {
          el.scrollLeft = 0;
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [activeAudioId]);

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
      target.play().catch(() => {});
    }
    setActiveAudioId(id);
  };

  return (
    <section className="mb-14">
      <style>{`
        @keyframes reelSlideIn {
          0%   { opacity: 0; transform: translateX(28px); }
          100% { opacity: 1; transform: translateX(0); }
        }
      `}</style>

      <div className="bg-surface-container-low bg-dots border-4 border-on-background neo-shadow p-4 sm:p-6 relative overflow-hidden">
        {/* Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-error animate-pulse inline-block" />
            <span className="font-label-mono text-[11px] uppercase text-on-background">
              MADE WITH THIS EXACT PIPELINE // TAP FOR AUDIO
            </span>
          </div>
        </div>

        {/* 5-Video Horizontal Carousel on Mobile, 5-Col Row on Desktop */}
        <div
          ref={carouselRef}
          onTouchStart={() => { isPausedRef.current = true; }}
          onTouchEnd={() => { setTimeout(() => { isPausedRef.current = false; }, 1500); }}
          className="flex sm:grid sm:grid-cols-5 gap-3 sm:gap-3.5 py-2 sm:py-4 overflow-x-auto sm:overflow-visible [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
        >
          {ALL_REELS.map((reel, idx) => {
            const isUnmuted = activeAudioId === reel.id;
            return (
              <div
                key={reel.id}
                onClick={() => toggleAudio(reel.id)}
                style={{
                  animation: `reelSlideIn 450ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 70}ms both`,
                }}
                className={`relative aspect-[9/16] w-[155px] sm:w-full shrink-0 snap-start border-[3px] border-on-background bg-on-background neo-shadow select-none transition-transform duration-150 ${
                  isUnmuted ? "ring-4 ring-primary-container -translate-y-1.5 scale-[1.03] z-20" : ""
                }`}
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
                    className={`w-6 h-6 shrink-0 border border-on-background flex items-center justify-center ${
                      isUnmuted ? "bg-primary-container text-on-background" : "bg-background/90 text-on-background"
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
