"use client"

export function HeaderBar() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        paddingBottom: 20,
        borderBottom: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {/* Brand wordmark lockup (V logo + "Vezta" text combined) */}
      <div style={{ display: "flex", alignItems: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/share-card/vezta-wordmark-lockup.png"
          alt="Vezta"
          style={{ height: 52, width: "auto", objectFit: "contain", display: "block" }}
        />
      </div>

      {/* Header meta: 𝕏 handle + globe icon + vezta.io */}
      <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* X (Twitter) icon */}
          <svg width={20} height={20} viewBox="0 0 24 24" fill="#FFFFFF">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          <span
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 500,
              fontSize: 19,
              color: "#FFFFFF",
              letterSpacing: "-0.02em",
            }}
          >
            vezta_io
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Globe icon (with meridian/equator) */}
          <svg
            width={20}
            height={20}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 500,
              fontSize: 19,
              color: "#FFFFFF",
              letterSpacing: "-0.02em",
            }}
          >
            vezta.io
          </span>
        </div>
      </div>
    </div>
  )
}
