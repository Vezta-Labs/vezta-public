import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { CommentsTab } from '../comments-tab'
import { useGetComments, useLikeComment, usePostComment } from '@/lib/api/gen/hooks/marketsController'

vi.mock('@/lib/api/gen/hooks/marketsController', () => ({
  useGetComments: vi.fn(),
  usePostComment: vi.fn(),
  useLikeComment: vi.fn(),
  getCommentsQueryKey: vi.fn(() => ['comments', 'mkt-001']),
}))

describe('CommentsTab', () => {
  const mockMutateAsync = vi.fn()

  vi.mocked(usePostComment).mockReturnValue({
    mutateAsync: mockMutateAsync,
    isPending: false,
  } as any)

  vi.mocked(useLikeComment).mockReturnValue({
    mutateAsync: mockMutateAsync,
  } as any)

  function renderComponent(props = {}) {
    const { wrapper } = createQueryWrapper()
    return render(
      <CommentsTab marketId="mkt-001" {...props} />,
      { wrapper },
    )
  }

  describe('loading state', () => {
    it('shows loading spinner when isLoading is true', () => {
      vi.mocked(useGetComments).mockReturnValue({
        data: undefined,
        isLoading: true,
      } as any)
      const { wrapper } = createQueryWrapper()
      render(<CommentsTab marketId="mkt-001" />, { wrapper })
      expect(document.querySelector('.animate-spin')).toBeInTheDocument()
    })
  })

  describe('empty state', () => {
    it('shows empty message when no comments', () => {
      vi.mocked(useGetComments).mockReturnValue({
        data: { comments: [] },
        isLoading: false,
      } as any)
      const { wrapper } = createQueryWrapper()
      render(<CommentsTab marketId="mkt-001" />, { wrapper })
      expect(screen.getByText('No comments yet. Be the first to share your analysis.')).toBeInTheDocument()
    })
  })
})