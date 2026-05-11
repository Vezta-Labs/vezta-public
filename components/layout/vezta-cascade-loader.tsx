"use client"

type Props = { size?: number; className?: string }

export function VeztaCascadeLoader({ size = 88, className }: Props) {
  const height = size / 1.132
  return (
    <div
      className={`vz-cascade relative text-primary ${className ?? ""}`}
      style={{ width: size, height }}
      role="status"
      aria-label="Loading"
    >
      <svg
        className="vz-cascade__shard vz-cascade__c"
        viewBox="0 0 550 486"
        fill="currentColor"
        aria-hidden="true"
      >
        <polygon points="370,188 374,191 375,195 376,239 277,423 254,463 246,466 238,463 235,459 155,331 153,327 154,319 157,315 217,270 325,191 337,189 369,189" />
      </svg>
      <svg
        className="vz-cascade__shard vz-cascade__a"
        viewBox="0 0 550 486"
        fill="currentColor"
        aria-hidden="true"
      >
        <polygon points="27,89 251,90 253,94 252,98 188,143 184,151 184,179 186,187 190,189 254,190 257,193 257,197 141,282 129,282 119,271 24,111 20,103 20,99 21,95 26,90" />
      </svg>
      <svg
        className="vz-cascade__shard vz-cascade__b"
        viewBox="0 0 550 486"
        fill="currentColor"
        aria-hidden="true"
      >
        <polygon points="516,20 526,21 529,26 530,31 527,41 429,276 424,278 420,275 419,270 414,150 409,146 404,145 269,150 264,148 264,143 284,132 515,21" />
      </svg>
    </div>
  )
}
