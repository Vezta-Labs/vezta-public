"use client"
import { forwardRef } from "react"
import GlobeGL from "react-globe.gl"
import { WebGLErrorBoundary } from "@/components/ui/webgl-error-boundary"

function GlobeFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="text-center space-y-2">
        <div className="h-[200px] w-[200px] mx-auto rounded-full bg-card/50 border border-border" />
        <p className="text-xs text-muted-foreground">3D globe unavailable</p>
      </div>
    </div>
  )
}

const GlobeWrapper = forwardRef((props: any, ref: any) => (
  <WebGLErrorBoundary fallback={<GlobeFallback />}>
    <GlobeGL {...props} ref={ref} />
  </WebGLErrorBoundary>
))
GlobeWrapper.displayName = "GlobeWrapper"
export default GlobeWrapper
