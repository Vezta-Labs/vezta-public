"use client"

import { useRef } from "react"
import { Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/toast"
import type { PnlCardTemplateDef } from "./template/pnl-card-templates"

interface TemplatePickerProps {
  templates: readonly PnlCardTemplateDef[]
  activeTemplateId: string
  onSelect: (id: string) => void
  /**
   * 'image' → accept PNG/JPG (≤0.5MB), 'video' → accept MP4 (≤3MB).
   * The picker fires `onUpload` with a blob URL the parent can register as a
   * new template variant. `null` to hide the upload tile entirely.
   */
  uploadKind?: "image" | "video" | null
  onUpload?: (file: File, blobUrl: string) => void
}

const IMAGE_MAX_BYTES = 500 * 1024 // 0.5 MB
const VIDEO_MAX_BYTES = 3 * 1024 * 1024 // 3 MB

/**
 * Horizontal row of fixed-width 100px-tall template background thumbnails. The
 * row scrolls horizontally when templates overflow the modal width — the upload
 * button is a sibling that stays anchored to the right of the row.
 */
export function TemplatePicker({
  templates,
  activeTemplateId,
  onSelect,
  uploadKind = "image",
  onUpload,
}: TemplatePickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const accept =
    uploadKind === "video" ? "video/mp4,video/webm" : "image/png,image/jpeg,image/jpg,image/webp"
  const maxBytes = uploadKind === "video" ? VIDEO_MAX_BYTES : IMAGE_MAX_BYTES
  const maxLabel = uploadKind === "video" ? "max 3MB" : "max 0.5MB"
  const label = uploadKind === "video" ? "Upload video" : "Upload image"

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > maxBytes) {
      toast.error(`File too large — ${maxLabel}`)
      e.target.value = ""
      return
    }
    if (uploadKind === "video" && !file.type.startsWith("video/")) {
      toast.error("Pick a video file (MP4 or WebM)")
      e.target.value = ""
      return
    }
    if (uploadKind === "image" && !file.type.startsWith("image/")) {
      toast.error("Pick an image file (PNG / JPG / WebP)")
      e.target.value = ""
      return
    }
    const blobUrl = URL.createObjectURL(file)
    onUpload?.(file, blobUrl)
    // Reset so picking the same file twice still fires onChange.
    e.target.value = ""
  }

  return (
    <div className="flex items-stretch gap-3">
      <div
        className="flex min-w-0 flex-1 gap-3 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {templates.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => onSelect(tpl.id)}
            className={cn(
              "group relative h-[100px] w-[100px] shrink-0 overflow-hidden rounded-lg transition-all",
              tpl.id === activeTemplateId
                ? "ring-[4px] ring-inset ring-[#D4FF2B]"
                : "ring-1 ring-inset ring-white/10 hover:ring-white/30",
            )}
            title={tpl.name}
          >
            <img
              src={tpl.backgroundImage}
              alt={tpl.name}
              className="h-full w-full object-cover"
            />
            {tpl.id === activeTemplateId && (
              <span
                aria-hidden
                className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#D4FF2B] text-[11px] font-bold text-black"
              >
                ✓
              </span>
            )}
          </button>
        ))}
      </div>
      {uploadKind && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            onChange={handleFile}
            className="hidden"
            aria-hidden
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-[100px] w-[100px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/15 bg-white/[0.02] text-white/45 transition-colors hover:border-white/30 hover:bg-white/[0.04] hover:text-white/70"
            aria-label={`Upload custom ${uploadKind} background`}
          >
            <Plus className="h-5 w-5" strokeWidth={1.5} />
            <span className="text-[10px] font-semibold">{label}</span>
            <span className="text-[9px] text-white/35">{maxLabel}</span>
          </button>
        </>
      )}
    </div>
  )
}
