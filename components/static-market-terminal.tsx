import Image from "next/image"

// Static SVG chart path mimicking the probability chart from the mock terminal
const CHART_PATH =
  "M0,65 L15,62 L30,68 L45,60 L60,64 L75,58 L90,62 L105,55 L120,59 L135,52 L150,56 L165,48 L180,53 L195,45 L210,50 L225,42 L240,46 L255,38 L270,44 L285,40 L300,36 L315,42 L330,35 L345,30 L360,38 L375,32 L390,28 L405,35 L420,25 L435,30 L450,22 L465,28 L480,18 L495,25 L510,15 L525,22 L540,18 L555,25 L570,20 L585,28 L600,22 L615,30 L630,25 L645,32 L660,28 L675,18 L690,12 L705,8 L720,15 L735,20 L740,22"

const CHART_AREA_PATH = CHART_PATH + " L740,100 L0,100 Z"

export function StaticMarketTerminal() {
  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-background text-foreground text-left select-none">
      {/* Market Header */}
      <div className="h-[52px] bg-background border-b border-border flex items-center px-4 gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <Image src="/logo/no-bg/1.svg" alt="Vezta" width={20} height={20} className="h-5 w-5" />
          <span className="text-sm font-bold text-foreground">Will Trump win the 2028 Presidential Election?</span>
        </div>
        <div className="flex items-center gap-2 ml-auto shrink-0">
          <div className="h-8 w-8 rounded-md flex items-center justify-center text-muted-foreground">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13"/></svg>
          </div>
          <div className="h-8 w-8 rounded-md flex items-center justify-center text-muted-foreground">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          </div>
          <div className="h-8 w-8 rounded-md flex items-center justify-center text-muted-foreground">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"/></svg>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar — 23% */}
        <div className="h-full overflow-hidden bg-background px-4 py-3" style={{ width: "23%" }}>
          <div className="flex items-center gap-4 mb-3">
            <div>
              <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">YES</div>
              <div className="text-2xl font-bold font-mono text-success">$0.42</div>
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">NO</div>
              <div className="text-2xl font-bold font-mono text-destructive">$0.58</div>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-success/20 bg-success/5 mb-4">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2"><path d="M23 6l-9.5 9.5-5-5L1 18"/></svg>
            <span className="text-xs font-bold font-mono text-success">320.00%</span>
            <span className="text-[10px] text-muted-foreground">24H</span>
          </div>

          <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-2">PERFORMANCE</div>
          <div className="flex items-center gap-4 mb-4 text-xs">
            <div><span className="text-muted-foreground">5m</span><br /><span className="text-success font-mono">+0.2%</span></div>
            <div><span className="text-muted-foreground">1h</span><br /><span className="text-success font-mono">+0.5%</span></div>
            <div><span className="text-muted-foreground">6h</span><br /><span className="text-success font-mono">+1.9%</span></div>
            <div><span className="text-muted-foreground">24h</span><br /><span className="text-success font-mono">+3.2%</span></div>
          </div>

          <div className="border-t border-border pt-3">
            <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-2">MARKET METRICS</div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Volume 24h</span><span className="font-mono font-bold">$2.4M</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Total Volume</span><span className="font-mono font-bold">$49M</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Liquidity</span><span className="font-mono font-bold">$8.3M</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Open Interest</span><span className="font-mono font-bold">$12M</span></div>
            </div>
          </div>
        </div>

        {/* Center Panel — 51% */}
        <div className="h-full flex flex-col overflow-hidden border-l border-border" style={{ width: "51%" }}>
          {/* Chart toolbar */}
          <div className="flex items-center gap-1 px-2 py-1.5 border-b border-border shrink-0">
            <div className="px-3 py-1 text-[11px] font-bold bg-primary text-primary-foreground rounded-sm">MARKET</div>
            <div className="px-3 py-1 text-[11px] text-muted-foreground flex items-center gap-1">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>
              EVENT
            </div>
            <div className="px-3 py-1 text-[11px] text-muted-foreground flex items-center gap-1">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
              DEPTH
            </div>
            <div className="ml-3 flex items-center gap-0.5">
              {["6H", "1D", "1W", "1M", "ALL"].map((tf, i) => (
                <div key={tf} className={`px-2 py-0.5 text-[11px] rounded-sm ${i === 1 ? "bg-card text-foreground font-bold border border-border" : "text-muted-foreground"}`}>{tf}</div>
              ))}
            </div>
            <div className="ml-auto flex items-center gap-1 text-[11px] text-muted-foreground">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
              Area
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
          </div>

          {/* Chart area */}
          <div className="flex-1 relative overflow-hidden" style={{ height: "45%" }}>
            {/* Y-axis labels */}
            <div className="absolute right-2 top-0 bottom-0 flex flex-col justify-between py-3 text-[10px] text-muted-foreground font-mono z-10">
              <span>46.0%</span>
              <span>44.0%</span>
              <span className="text-primary font-bold">42.0%</span>
              <span>40.0%</span>
              <span>38.0%</span>
            </div>
            {/* Drawing tools */}
            <div className="absolute left-1 top-2 flex flex-col gap-1 z-10">
              {[
                "M4 12l1.41 1.41L11 7.83V20h2V7.83l5.58 5.59L20 12l-8-8-8 8z",
                "M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z",
                "M23 6l-9.5 9.5-5-5L1 18",
                "M3 17l6-6 4 4L21 7",
              ].map((d, i) => (
                <div key={i} className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:bg-card">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d={d} /></svg>
                </div>
              ))}
            </div>
            {/* Chart SVG */}
            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 740 100" preserveAspectRatio="none">
              {/* Grid lines */}
              {[20, 40, 60, 80].map(y => (
                <line key={y} x1="0" y1={y} x2="740" y2={y} stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" />
              ))}
              {/* Dashed current price line */}
              <line x1="0" y1="22" x2="740" y2="22" stroke="#D4FF2B" strokeWidth="0.5" strokeDasharray="4 3" opacity="0.5" />
              {/* Area fill */}
              <path d={CHART_AREA_PATH} fill="url(#chartGradient)" opacity="0.3" />
              {/* Line */}
              <path d={CHART_PATH} fill="none" stroke="#D4FF2B" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D4FF2B" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#D4FF2B" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
            {/* TradingView watermark */}
            <div className="absolute bottom-3 left-8 flex items-center gap-1 opacity-40">
              <svg width="16" height="16" viewBox="0 0 36 28" fill="currentColor" className="text-muted-foreground"><path d="M14 22H7V11H0V4h21v7h-7v11zm18-18h-7v18h7V4zm-3.5 22c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5z"/></svg>
            </div>
            {/* X-axis labels */}
            <div className="absolute bottom-1 left-8 right-12 flex justify-between text-[10px] text-muted-foreground font-mono">
              <span>06:05</span>
              <span>12:05</span>
              <span>18:05</span>
              <span>14</span>
            </div>
          </div>

          {/* Below chart tabs */}
          <div className="overflow-hidden border-t border-border" style={{ height: "45%" }}>
            <div className="flex items-center gap-0 border-b border-border px-2 shrink-0">
              {[
                { label: "Activity", icon: "M13 10V3L4 14h7v7l9-11h-7z", active: true },
                { label: "Positions", icon: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z", active: false },
                { label: "Open Orders", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2", active: false },
                { label: "Order History", icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z", active: false },
              ].map(tab => (
                <div key={tab.label} className={`flex items-center gap-1.5 px-3 py-2 text-[11px] border-b-2 ${tab.active ? "border-primary text-foreground font-bold" : "border-transparent text-muted-foreground"}`}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={tab.icon} /></svg>
                  {tab.label}
                </div>
              ))}
            </div>
            {/* Activity table */}
            <div className="text-[11px]">
              <div className="flex items-center px-3 py-1.5 text-[10px] text-muted-foreground font-bold uppercase tracking-wider border-b border-border/50">
                <span style={{ width: "15%" }}>TIME</span>
                <span style={{ width: "12%" }}>TYPE</span>
                <span style={{ width: "10%" }}>SIDE</span>
                <span style={{ width: "18%" }}>AMOUNT</span>
                <span style={{ width: "15%" }}>PRICE</span>
                <span style={{ width: "30%" }}>TRADER</span>
              </div>
              {[
                { type: "Buy", side: "YES", sideColor: "text-success", amount: "$5.0K", price: "42.0¢", trader: "CryptoWhale" },
                { type: "Buy", side: "YES", sideColor: "text-success", amount: "$12.0K", price: "43.0¢", trader: "MAGAWhale" },
                { type: "Sell", side: "NO", sideColor: "text-destructive", amount: "$3.4K", price: "57.0¢", trader: "0x5e...7g8h" },
                { type: "Buy", side: "YES", sideColor: "text-success", amount: "$6.5K", price: "42.0¢", trader: "PoliticalEdge" },
                { type: "Buy", side: "NO", sideColor: "text-destructive", amount: "$8.9K", price: "58.0¢", trader: "BlueWaveDAO" },
                { type: "Sell", side: "YES", sideColor: "text-success", amount: "$2.2K", price: "41.0¢", trader: "0x7q...9s0t" },
              ].map((row, i) => (
                <div key={i} className="flex items-center px-3 py-1.5 border-b border-border/30 text-foreground">
                  <span style={{ width: "15%" }} className="text-muted-foreground">6d ago</span>
                  <span style={{ width: "12%" }} className="text-success font-medium">{row.type}</span>
                  <span style={{ width: "10%" }} className={row.sideColor}>{row.side}</span>
                  <span style={{ width: "18%" }} className="font-mono">{row.amount}</span>
                  <span style={{ width: "15%" }} className="font-mono">{row.price}</span>
                  <span style={{ width: "30%" }} className="text-muted-foreground truncate">{row.trader}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Trading Panel — 26% */}
        <div className="h-full overflow-hidden bg-background border-l border-border flex flex-col" style={{ width: "26%" }}>
          {/* Trade / Auto tabs */}
          <div className="flex border-b border-border shrink-0">
            <div className="flex-1 py-2.5 text-center text-xs font-bold border-b-2 border-primary">Trade</div>
            <div className="flex-1 py-2.5 text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
              Auto
              <span className="text-[9px] px-1 py-0.5 bg-primary/20 text-primary rounded font-bold">BETA</span>
            </div>
          </div>

          <div className="px-3 py-2.5 space-y-2.5 overflow-hidden flex-1">
            {/* Wallet */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded-full bg-destructive/80" />
                <span className="font-mono text-muted-foreground">0x7a...4f2E</span>
              </div>
              <span className="font-mono font-bold">$1,842.50</span>
            </div>

            {/* Position */}
            <div className="bg-card rounded-md p-2.5 border border-border/50">
              <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-1">YOUR POSITION</div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono">250 YES @ $0.42</span>
                <span className="font-mono font-bold">$107.50</span>
              </div>
              <div className="text-xs text-success font-mono mt-0.5">+$12.50 (+13.2%)</div>
            </div>

            {/* Buy / Sell */}
            <div className="flex gap-2">
              <div className="flex-1 py-2 text-center text-xs font-bold bg-success text-primary-foreground rounded-md">BUY</div>
              <div className="flex-1 py-2 text-center text-xs font-bold bg-card text-muted-foreground rounded-md border border-border">SELL</div>
            </div>

            {/* YES / NO */}
            <div className="flex gap-2">
              <div className="flex-1 py-1.5 text-center text-xs font-bold font-mono text-success border border-success/30 rounded-md bg-success/5">YES 42.0¢</div>
              <div className="flex-1 py-1.5 text-center text-xs font-bold font-mono text-muted-foreground border border-border rounded-md">NO 58.0¢</div>
            </div>

            {/* Order type tabs */}
            <div className="flex items-center gap-3 border-b border-border pb-1.5">
              <span className="text-xs font-bold border-b-2 border-primary pb-1.5">Market</span>
              <span className="text-xs text-muted-foreground pb-1.5">Limit</span>
              <span className="text-xs text-muted-foreground ml-auto flex items-center gap-0.5 pb-1.5">
                More
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
              </span>
            </div>

            {/* Amount input */}
            <div className="flex items-center bg-card border border-border rounded-md px-3 py-2">
              <span className="text-lg font-bold font-mono">$50.00</span>
              <span className="ml-auto text-xs text-muted-foreground">USD</span>
            </div>

            {/* Quick amounts */}
            <div className="flex gap-1.5">
              {["$10", "$25", "$50", "$100"].map((amt, i) => (
                <div key={amt} className={`flex-1 py-1 text-center text-[11px] font-mono rounded-md border ${i === 2 ? "bg-primary text-primary-foreground border-primary font-bold" : "border-border text-muted-foreground"}`}>{amt}</div>
              ))}
            </div>

            {/* Cash & details */}
            <div className="space-y-1.5 text-xs pt-1">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Cash:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold">$1,842.50</span>
                  <span className="text-[9px] px-1 py-0.5 bg-info/20 text-info rounded font-bold">POLYGON</span>
                </div>
              </div>
              <div className="flex justify-between"><span className="text-muted-foreground">Potential payout</span><span className="font-mono font-bold">$118.00</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Profit</span><span className="font-mono font-bold text-success">+$68.00 (+136%)</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Fee</span><span className="font-mono">$0.50</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
