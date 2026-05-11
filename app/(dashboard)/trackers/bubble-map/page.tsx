"use client"

import { useState } from "react"
import { Info, Search, Filter, Maximize2, ZoomIn, ZoomOut, Target } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function BubbleMapPage() {
  const [selectedNode, setSelectedNode] = useState<string | null>(null)

  return (
    <div className="h-full flex overflow-hidden bg-black relative">
      {/* Bubble Map Canvas (Mock) */}
      <div className="flex-1 relative overflow-hidden bg-[radial-gradient(circle_at_center,rgba(212,255,43,0.03)_0%,transparent_70%)]">
        {/* Grid Background */}
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#262626 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        
        {/* Mock Bubbles */}
        {[
          { id: "1", label: "Trump 2028", size: 180, x: "35%", y: "40%", color: "#22C55E", vol: "$44M" },
          { id: "2", label: "BTC $100K", size: 140, x: "55%", y: "30%", color: "#22C55E", vol: "$28M" },
          { id: "3", label: "Fed Cut", size: 110, x: "45%", y: "60%", color: "#EF4444", vol: "$12M" },
          { id: "4", label: "Solana ATH", size: 90, x: "65%", y: "55%", color: "#22C55E", vol: "$8M" },
          { id: "5", label: "GPT-5", size: 70, x: "25%", y: "25%", color: "#8C8C8C", vol: "$4M" },
        ].map((node) => (
          <div 
            key={node.id}
            onClick={() => setSelectedNode(node.id)}
            className={cn(
              "absolute rounded-full flex flex-col items-center justify-center text-center p-4 cursor-pointer transition-all duration-500 hover:scale-110 border-2",
              selectedNode === node.id ? "border-primary shadow-[0_0_30px_rgba(212,255,43,0.3)] z-10" : "border-white/10"
            )}
            style={{ 
              width: node.size, 
              height: node.size, 
              left: node.x, 
              top: node.y,
              backgroundColor: `${node.color}15`,
            }}
          >
            <span className="text-[10px] font-bold uppercase tracking-tighter text-white/60 mb-1">{node.vol}</span>
            <span className="text-xs font-bold text-white leading-tight">{node.label}</span>
            <div className="mt-2 h-1 w-8 rounded-full" style={{ backgroundColor: node.color }} />
          </div>
        ))}

        {/* Floating Controls */}
        <div className="absolute bottom-8 left-8 flex flex-col gap-2">
          <Button variant="secondary" size="icon" className="h-10 w-10 rounded-sm bg-card/80 backdrop-blur-md border-border"><ZoomIn className="h-4 w-4" /></Button>
          <Button variant="secondary" size="icon" className="h-10 w-10 rounded-sm bg-card/80 backdrop-blur-md border-border"><ZoomOut className="h-4 w-4" /></Button>
          <Button variant="secondary" size="icon" className="h-10 w-10 rounded-sm bg-card/80 backdrop-blur-md border-border"><Maximize2 className="h-4 w-4" /></Button>
        </div>

        <div className="absolute top-8 left-8 flex items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search markets..." className="h-10 pl-10 bg-card/80 backdrop-blur-md border-border text-xs" />
          </div>
          <Button variant="secondary" size="sm" className="h-10 bg-card/80 backdrop-blur-md border-border gap-2 text-xs font-bold uppercase tracking-widest">
            <Filter className="h-3.5 w-3.5" />
            Filter
          </Button>
        </div>
      </div>

      {/* Info Panel (340px) */}
      <div className="w-[340px] shrink-0 bg-card border-l border-border flex flex-col z-20">
        <div className="p-6 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-2 mb-2">
            <Info className="h-4 w-4 text-primary" />
            <h2 className="text-lg font-bold uppercase tracking-wider italic">Market Intel</h2>
          </div>
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest leading-relaxed">
            Visualizing market relationships and volume clusters.
          </p>
        </div>

        <div className="flex-1 overflow-auto p-6 space-y-8">
          {selectedNode ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-foreground leading-tight">Will Trump win the 2028 Presidential Election?</h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-success uppercase tracking-widest">68% YES</span>
                  <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Vol: $44.2M</span>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Correlated Markets</h4>
                <div className="space-y-2">
                  {[
                    { label: "GOP Majority 2028", corr: "0.92" },
                    { label: "Vance VP Nominee", corr: "0.84" },
                    { label: "US Recession 2026", corr: "-0.45" },
                  ].map((m, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-secondary/50 border border-border rounded-sm">
                      <span className="text-xs font-bold">{m.label}</span>
                      <span className={cn(
                        "text-[10px] font-mono font-bold",
                        m.corr.startsWith('-') ? "text-destructive" : "text-success"
                      )}>{m.corr}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Button className="w-full bg-primary text-primary-foreground font-bold uppercase tracking-widest h-12 gap-2">
                <Target className="h-4 w-4 fill-current" />
                Trade Market
              </Button>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center gap-4 opacity-50">
              <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center border border-border">
                <Target className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Select a bubble to view market intelligence</p>
            </div>
          )}
        </div>

        <div className="p-6 bg-secondary/20 border-t border-border">
          <div className="flex items-center justify-between text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
            <span>Total Nodes: 1,704</span>
            <span>Update: Real-time</span>
          </div>
        </div>
      </div>
    </div>
  )
}
