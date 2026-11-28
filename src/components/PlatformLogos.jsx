export function IgReelsLogo({ sizeClass = "w-10 h-10", rotate = "-rotate-6", className = "" }) {
  return (
    <div
      title="Instagram Reels"
      className={`inline-flex items-center justify-center border-[3px] md:border-4 border-on-background shadow-[4px_4px_0_0_#1b1c15] transition-transform duration-200 hover:rotate-0 hover:-translate-y-1 ${sizeClass} ${rotate} ${className}`}
      style={{
        background: "linear-gradient(135deg, #f9ce34 0%, #ee2a7b 55%, #6228d7 100%)",
      }}
    >
      <svg viewBox="0 0 32 32" className="w-[68%] h-[68%]" fill="none" aria-label="Instagram Reels">
        {/* Reels outer rounded frame */}
        <rect
          x="3"
          y="3"
          width="26"
          height="26"
          rx="6"
          fill="#ffffff"
          fillOpacity="0.16"
          stroke="#1b1c15"
          strokeWidth="2.5"
        />
        {/* Clapper top line & diagonal ticks */}
        <line x1="3.5" y1="10.5" x2="28.5" y2="10.5" stroke="#1b1c15" strokeWidth="2.5" />
        <line x1="10.5" y1="3.5" x2="14" y2="10.5" stroke="#1b1c15" strokeWidth="2.5" />
        <line x1="18.5" y1="3.5" x2="22" y2="10.5" stroke="#1b1c15" strokeWidth="2.5" />
        {/* Bold centered play triangle */}
        <polygon
          points="13,14 22.5,19.2 13,24.4"
          fill="#ffffff"
          stroke="#1b1c15"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function YtShortsLogo({ sizeClass = "w-10 h-10", rotate = "rotate-6", className = "" }) {
  return (
    <div
      title="YouTube Shorts"
      className={`inline-flex items-center justify-center bg-background border-[3px] md:border-4 border-on-background shadow-[4px_4px_0_0_#1b1c15] transition-transform duration-200 hover:rotate-0 hover:-translate-y-1 ${sizeClass} ${rotate} ${className}`}
    >
      <svg viewBox="0 0 32 32" className="w-[72%] h-[72%]" fill="none" aria-label="YouTube Shorts">
        {/* Signature YouTube Shorts S-capsule silhouette with bold ink stroke */}
        <path
          d="M22.8 4.4c2.4 1.4 3.2 4.5 1.8 6.9l-1.4 2.3 1.2.7c2.3 1.4 3.1 4.4 1.8 6.8-.9 1.6-2.5 2.6-4.2 2.9l-10.3 4.2c-2.5 1-5.4-.2-6.5-2.7-.8-1.9-.3-4.1 1.2-5.4l1.7-1.4-1.3-.8c-2.4-1.4-3.2-4.5-1.8-6.9.8-1.4 2.1-2.3 3.6-2.6l10.2-4.3c1.3-.6 2.7-.4 3.9.3z"
          fill="#FF0033"
          stroke="#1b1c15"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {/* Crisp white play triangle */}
        <polygon
          points="13.5,11.8 21,16 13.5,20.2"
          fill="#ffffff"
          stroke="#1b1c15"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
