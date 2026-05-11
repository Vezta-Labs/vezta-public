"use client"

import { Search, BookOpen, MessageCircle, PlayCircle, ChevronRight, HelpCircle } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

export default function HelpPage() {
  return (
    <div className="max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-8 space-y-8 sm:space-y-10 lg:space-y-12">
      {/* Hero Search */}
      <div className="flex flex-col items-center text-center gap-6 py-12">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold uppercase italic tracking-tighter">How can we help?</h1>
        <div className="relative w-full max-w-2xl">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            placeholder="Search for guides, tutorials, or FAQs..." 
            className="h-12 sm:h-14 pl-12 bg-secondary border-border text-base sm:text-lg rounded-sm focus-visible:ring-primary/50"
          />
        </div>
      </div>

      {/* Quick Start Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {[
          { icon: BookOpen, title: "Getting Started", desc: "New to prediction markets? Learn the basics of how Vezta works." },
          { icon: PlayCircle, title: "Video Tutorials", desc: "Watch step-by-step guides on advanced trading features." },
          { icon: MessageCircle, title: "Community Support", desc: "Join our Discord to get help from the community and team." },
        ].map((card, i) => (
          <div key={i} className="bg-card border border-border rounded-sm p-8 space-y-4 hover:border-primary/50 transition-all cursor-pointer group">
            <div className="h-12 w-12 rounded-sm bg-primary/10 flex items-center justify-center border border-primary/20 group-hover:bg-primary group-hover:text-primary-foreground transition-all">
              <card.icon className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold uppercase tracking-wider italic">{card.title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed font-medium">{card.desc}</p>
            <div className="flex items-center gap-2 text-[10px] font-bold text-primary uppercase tracking-widest pt-2">
              Learn More <ChevronRight className="h-3 w-3" />
            </div>
          </div>
        ))}
      </div>

      {/* FAQ Section */}
      <div className="max-w-3xl mx-auto space-y-8">
        <h2 className="text-2xl font-bold uppercase italic tracking-tighter text-center">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {[
            "How are market outcomes resolved?",
            "What are the trading fees on Vezta?",
            "How does the ZK privacy shield work?",
            "Can I cancel a limit order?",
            "What is the difference between Lite and Pro?",
          ].map((q, i) => (
            <div key={i} className="bg-secondary/30 border border-border rounded-sm p-5 flex items-center justify-between hover:bg-secondary/50 transition-colors cursor-pointer group">
              <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">{q}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </div>
          ))}
        </div>
      </div>

      {/* Contact Section */}
      <div className="bg-primary/5 border border-primary/20 rounded-sm p-6 sm:p-8 lg:p-12 flex flex-col items-center text-center gap-6">
        <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30">
          <HelpCircle className="h-6 w-6 text-primary" />
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl font-bold uppercase italic tracking-tighter">Still have questions?</h3>
          <p className="text-sm text-muted-foreground font-medium max-w-md">
            Our support team is available 24/7 to help you with any issues or questions you might have.
          </p>
        </div>
        <Button className="bg-primary text-primary-foreground font-bold uppercase tracking-widest h-12 px-12 shadow-[0_0_20px_rgba(212,255,43,0.15)]">
          Contact Support
        </Button>
      </div>
    </div>
  )
}
