"use client"

interface PnlPillProps {
  value: string
  loss?: boolean
}

export function PnlPill({ value, loss = false }: PnlPillProps) {
  const accent = loss ? "#EF4444" : "#DFFF2B"
  const glowRgb = loss ? "239, 68, 68" : "223, 255, 43"
  /** Dark text on both pills — readable on lime/red fills */
  const textColor = "#0A0A0A"

  return (
    <span
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        padding: "20px 40px",
        background: accent,
        borderRadius: 14,
        color: textColor,
        boxShadow: `0 0 0 1px rgba(${glowRgb}, 1), 0 0 80px rgba(${glowRgb}, .45)`,
        width: "max-content",
        maxWidth: "100%",
      }}
    >
      <span
        style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontWeight: 700,
          fontSize: 95,
          letterSpacing: "-0.06em",
          lineHeight: 1,
          color: textColor,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {value}
      </span>
    </span>
  )
}
