import type { BgVariant } from "./card-background"

export interface PnlCardTemplateDef {
  id: BgVariant
  name: string
  /** Path to a still preview image used for the picker thumbnail. */
  backgroundImage: string
}

export const PNL_CARD_TEMPLATES: readonly PnlCardTemplateDef[] = [
  { id: "earth", name: "Earth", backgroundImage: "/share-card-bg/earth.png" },
  { id: "minimal", name: "Minimal", backgroundImage: "/share-card-bg/minimal-thumb.svg" },
  { id: "trump", name: "Trump", backgroundImage: "/share-card-bg/trump.png" },
  { id: "pepes", name: "Pepes", backgroundImage: "/share-card-bg/pepes.png" },
  { id: "pepe-game", name: "Pepe Game", backgroundImage: "/share-card-bg/pepe-game.jpg" },
  { id: "meme-collage", name: "Meme Wall", backgroundImage: "/share-card-bg/meme-collage.png" },
  { id: "feels-good", name: "Feels Good", backgroundImage: "/share-card-bg/feels-good.png" },
  { id: "its-over", name: "It's Over", backgroundImage: "/share-card-bg/its-over.png" },
  { id: "loop-1", name: "Loop 1", backgroundImage: "/share-card-bg/loop-1.gif" },
  { id: "loop-2", name: "Loop 2", backgroundImage: "/share-card-bg/loop-2.gif" },
] as const

export const DEFAULT_TEMPLATE_ID: BgVariant = "earth"
