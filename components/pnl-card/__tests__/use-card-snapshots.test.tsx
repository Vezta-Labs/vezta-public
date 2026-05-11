import { render, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCardSnapshots, clearSnapshotCache } from '../use-card-snapshots'
import { VARIANTS_BY_TYPE, type MetricVariant } from '@/lib/share-card/variants'
import type { ShareCardDataResponseDto } from '@/lib/api/gen/models/ShareCardDataResponseDto'

// Mock html-to-image's toBlob to return unique blobs quickly.
const toBlobMock = vi.fn(async () => new Blob(['png'], { type: 'image/png' }))
vi.mock('html-to-image', () => ({
  toBlob: (...args: unknown[]) => toBlobMock(...args),
}))

function makePayload(): ShareCardDataResponseDto {
  return {
    variant: 'POSITION',
    data: { pnl: 100 },
    tierCopy: {},
    tierAccentColor: '#D4FF2B',
    isOtherSubject: false,
  }
}

interface HarnessProps {
  payload: ShareCardDataResponseDto | undefined
  variants: readonly MetricVariant[]
  mountVariantIds?: string[]
  onUpdate: (result: ReturnType<typeof useCardSnapshots>) => void
}

function Harness({ payload, variants, mountVariantIds, onUpdate }: HarnessProps) {
  const result = useCardSnapshots(payload, variants)
  onUpdate(result)
  const idsToMount = mountVariantIds ?? variants.map((v) => v.id)
  return (
    <div ref={result.containerRef}>
      {idsToMount.map((id) => (
        <div key={id} data-variant-id={id} />
      ))}
    </div>
  )
}

describe('useCardSnapshots', () => {
  beforeEach(() => {
    clearSnapshotCache()
    toBlobMock.mockClear()
    if (!globalThis.URL.createObjectURL) {
      globalThis.URL.createObjectURL = vi.fn(() => 'blob:test')
    }
    if (!globalThis.URL.revokeObjectURL) {
      globalThis.URL.revokeObjectURL = vi.fn()
    }
  })

  it('produces a blob entry for each variant in parallel', async () => {
    const payload = makePayload()
    const variants = VARIANTS_BY_TYPE.POSITION
    let latest: ReturnType<typeof useCardSnapshots> | null = null

    render(
      <Harness
        payload={payload}
        variants={variants}
        onUpdate={(r) => {
          latest = r
        }}
      />,
    )

    await waitFor(
      () => {
        expect(latest?.isReady).toBe(true)
      },
      { timeout: 3000 },
    )

    expect(toBlobMock).toHaveBeenCalledTimes(variants.length)
    for (const v of variants) {
      expect(latest?.snapshots.get(v.id)?.blob).toBeInstanceOf(Blob)
    }
  })

  it('records errors for variants whose templates are not mounted', async () => {
    const payload = makePayload()
    const variants = VARIANTS_BY_TYPE.POSITION
    let latest: ReturnType<typeof useCardSnapshots> | null = null

    render(
      <Harness
        payload={payload}
        variants={variants}
        mountVariantIds={[variants[0].id]}
        onUpdate={(r) => {
          latest = r
        }}
      />,
    )

    await waitFor(() => expect(latest?.isReady).toBe(true), { timeout: 3000 })

    expect(latest?.snapshots.has(variants[0].id)).toBe(true)
    expect(latest?.errors.get(variants[1].id)).toBe('Template not mounted')
  })

  it('returns not-ready when payload is undefined', () => {
    let latest: ReturnType<typeof useCardSnapshots> | null = null
    render(
      <Harness
        payload={undefined}
        variants={VARIANTS_BY_TYPE.POSITION}
        onUpdate={(r) => {
          latest = r
        }}
      />,
    )
    expect(latest?.isReady).toBe(false)
    expect(latest?.snapshots.size).toBe(0)
  })
})
