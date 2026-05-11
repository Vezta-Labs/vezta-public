"use client"

import { QRCodeSVG } from "qrcode.react"
import { buildReferralLink } from "@/lib/referral"

interface FooterRightProps {
  handle?: string
  referralCode?: string
}

function AvatarSvg() {
  return (
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" width={32} height={32}>
      <defs>
        <radialGradient id="vezta-avatar-bg" cx="30%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#DFFF7E" />
          <stop offset="60%" stopColor="#86994C" />
          <stop offset="100%" stopColor="#1a1f0a" />
        </radialGradient>
      </defs>
      <rect width={32} height={32} fill="url(#vezta-avatar-bg)" />
      <circle cx={11} cy={14} r={2.3} fill="#0a0a0a" opacity={0.55} />
      <circle cx={23} cy={17} r={3} fill="#0a0a0a" opacity={0.4} />
      <path
        d="M0 23 Q9 17 18 21 T 32 20 L32 32 L0 32 Z"
        fill="#0a0a0a"
        opacity={0.55}
      />
    </svg>
  )
}

export function FooterRight({ handle, referralCode }: FooterRightProps) {
  // Always render the QR card + invite line — fall back to the bare vezta.io
  // landing when the user hasn't set up a referral code yet so the card never
  // looks half-empty.
  const hasRef = !!referralCode
  const referralLink = hasRef
    ? buildReferralLink(referralCode!)
    : "https://vezta.io"
  const referralLabel = hasRef ? `vezta.io/r/${referralCode}` : "vezta.io"

  return (
    <div
      style={{
        position: "absolute",
        right: 46,
        bottom: 40,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 10,
        zIndex: 2,
      }}
    >
      {/* User pill */}
      {handle && (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "6px 18px 6px 6px",
            background: "rgba(18,18,18,0.92)",
            border: "1px solid #2B2B2B",
            borderRadius: 999,
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: 19,
            fontWeight: 700,
            letterSpacing: "-0.03em",
            color: "#FFFFFF",
            lineHeight: 1,
          }}
        >
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              background: "#1e1e1e",
              border: "1px solid #2B2B2B",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            <AvatarSvg />
          </span>
          <span>{handle.startsWith("@") ? handle : `@${handle}`}</span>
        </div>
      )}

      {/* QR card — always visible, even when the user has no referral code
       *  yet (falls back to the plain vezta.io URL). */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "10px 18px 10px 10px",
          background: "rgba(18,18,18,0.92)",
          border: "1px solid #2B2B2B",
          borderRadius: 14,
        }}
      >
        <div
          style={{
            width: 95,
            height: 95,
            borderRadius: 8,
            background: "#FFFFFF",
            padding: 6,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <QRCodeSVG
            value={referralLink}
            size={83}
            bgColor="#FFFFFF"
            fgColor="#000000"
            level="M"
          />
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            lineHeight: 1.1,
          }}
        >
          <span
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 16,
              fontWeight: 500,
              color: "#737373",
              letterSpacing: "-0.02em",
            }}
          >
            Scan to join
          </span>
          <span
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 19,
              fontWeight: 700,
              color: "#DFFF2B",
              letterSpacing: "-0.03em",
            }}
          >
            {referralLabel}
          </span>
        </div>
      </div>

      {/* Invite line — only when the user actually has a code */}
      {hasRef && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: 16,
            fontWeight: 500,
            color: "#737373",
            letterSpacing: "-0.02em",
          }}
        >
          <span>Invite Code</span>
          <span style={{ color: "#DFFF2B", fontWeight: 700 }}>{referralCode}</span>
        </div>
      )}
    </div>
  )
}
