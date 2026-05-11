/**
 * PnL-card domain types — thin adapter over Kubb-generated DTOs.
 *
 * Kubb owns the wire contract (request/response shapes under `lib/api/gen/`).
 * This file re-exports those types under shorter UI-friendly names so
 * components don't have to import `GenerateShareCardDtoTypeEnumKey` etc.
 *
 * If the backend changes a field, regen Kubb (`pnpm generate`) and the
 * typechecker will flag every stale caller here.
 */

import type {
  GenerateShareCardDto,
  GenerateShareCardDtoTypeEnumKey,
  GenerateShareCardDtoTimeframeEnumKey,
  GenerateShareCardDtoTemplateEnumKey,
  GenerateShareCardDtoAspectRatioEnumKey,
} from "./gen/models/GenerateShareCardDto"
import type { GenerateShareCardResponseDto } from "./gen/models/GenerateShareCardResponseDto"
import type {
  ShareCardStatusResponseDto,
  ShareCardStatusResponseDtoStatusEnumKey,
} from "./gen/models/ShareCardStatusResponseDto"
import type {
  BackgroundResponseDto,
  BackgroundResponseDtoTypeEnumKey,
  BackgroundResponseDtoStatusEnumKey,
} from "./gen/models/BackgroundResponseDto"
import type { BackgroundListResponseDto } from "./gen/models/BackgroundListResponseDto"

// ─── Request ────────────────────────────────────────────────

export type PnlCardType = GenerateShareCardDtoTypeEnumKey
export type PnlCardTimeframe = GenerateShareCardDtoTimeframeEnumKey
export type PnlCardTemplate = GenerateShareCardDtoTemplateEnumKey
export type PnlCardAspect = GenerateShareCardDtoAspectRatioEnumKey

export type GeneratePnlCardRequest = GenerateShareCardDto

// ─── Response ───────────────────────────────────────────────

export type PnlCardJobStatus = ShareCardStatusResponseDtoStatusEnumKey
export type GeneratePnlCardResponse = GenerateShareCardResponseDto

// The generated `ShareCardStatusResponseDto` already carries optional
// imageUrl/imageData/publicSlug/error/expiresAt — re-export under the UI name.
export type PnlCardStatus = ShareCardStatusResponseDto

// ─── Backgrounds ────────────────────────────────────────────

export type BackgroundType = BackgroundResponseDtoTypeEnumKey
export type BackgroundStatus = BackgroundResponseDtoStatusEnumKey
export type Background = BackgroundResponseDto
export type BackgroundListResponse = BackgroundListResponseDto

// ─── Public share page ──────────────────────────────────────

export interface PublicCardMeta {
  slug: string
  imageUrl: string
  title?: string
  description?: string
  subjectAddress?: string
  createdAt: string
  tier?: string
}
