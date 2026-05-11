"use client"

export function FeaturePulseRadar() {
  return (
    <div className="relative w-full h-full min-h-[600px] flex items-center justify-center overflow-hidden">
      <svg
        viewBox="0 0 600 600"
        className="w-full h-full max-w-[640px] max-h-[640px]"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <radialGradient id="pulse-radar-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#D4FF2B" stopOpacity="0.32" />
            <stop offset="70%" stopColor="#D4FF2B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="pulse-radar-sweep" x1="0" x2="1">
            <stop offset="0%" stopColor="#D4FF2B" stopOpacity="0" />
            <stop offset="100%" stopColor="#D4FF2B" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        <g transform="translate(300,300)">
          {/* Soft glow */}
          <circle r="240" fill="url(#pulse-radar-glow)" />

          {/* Concentric rings */}
          <circle r="80" fill="none" stroke="#D4FF2B" strokeOpacity="0.25" />
          <circle r="160" fill="none" stroke="#D4FF2B" strokeOpacity="0.2" />
          <circle r="240" fill="none" stroke="#D4FF2B" strokeOpacity="0.15" />

          {/* Cross-hair */}
          <line x1="-240" y1="0" x2="240" y2="0" stroke="#D4FF2B" strokeOpacity="0.1" />
          <line x1="0" y1="-240" x2="0" y2="240" stroke="#D4FF2B" strokeOpacity="0.1" />

          {/* Rotating sweep */}
          <g
            style={{
              animation: "pulse-radar-spin 8s linear infinite",
              transformOrigin: "0 0",
            }}
          >
            <path
              d="M0,0 L240,-120 A240,240 0 0,1 240,120 Z"
              fill="url(#pulse-radar-sweep)"
            />
            <line x1="0" y1="0" x2="240" y2="0" stroke="#D4FF2B" />
          </g>

          {/* Detected signals */}
          <circle cx="160" cy="-50" r="4" fill="#D4FF2B" />
          <circle cx="-100" cy="120" r="4" fill="#D4FF2B" />
          <circle cx="50" cy="200" r="4" fill="#D4FF2B" />

          {/* Center dot + pinging ring */}
          <circle r="7" fill="#D4FF2B" />
          <circle
            r="7"
            fill="none"
            stroke="#D4FF2B"
            style={{
              animation: "pulse-radar-ping 2.4s ease-out infinite",
              transformOrigin: "0 0",
            }}
          />
        </g>
      </svg>

      <style>{`
        @keyframes pulse-radar-spin {
          to { transform: rotate(360deg); }
        }
        @keyframes pulse-radar-ping {
          0% { transform: scale(0.4); opacity: 1; }
          100% { transform: scale(2.6); opacity: 0; }
        }
      `}</style>
    </div>
  )
}
