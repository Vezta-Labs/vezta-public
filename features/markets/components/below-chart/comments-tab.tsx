"use client"

import { useState } from "react"
import Image from "next/image"
import { Heart, MessageCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { Comment } from "@/lib/types"
import { timeAgo, cn } from "@/lib/utils"
import { useGetComments, usePostComment, useLikeComment, getCommentsQueryKey } from "@/lib/api/gen/hooks/marketsController"
import { useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/providers/auth-provider"
import { useGravatarUrl } from "@/hooks/use-gravatar-url"

function CommentThread({
  comment,
  depth = 0,
  marketId,
  onLike,
}: {
  comment: Comment
  depth?: number
  marketId: string
  onLike: (commentId: string) => void
}) {
  return (
    <div className={cn("border-b border-border/50", depth > 0 && "ml-8 border-l border-border pl-4")}>
      <div className="flex gap-3 py-3 px-3">
        <Image
          src={comment.authorAvatar}
          alt=""
          width={28}
          height={28}
          className="h-7 w-7 rounded-full object-cover shrink-0 mt-0.5"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-foreground">{comment.author}</span>
            <span className="text-[10px] text-muted-foreground">{timeAgo(comment.timestamp)}</span>
          </div>
          <p className="text-xs text-foreground/90 leading-relaxed">{comment.content}</p>
          <div className="flex items-center gap-3 mt-1.5">
            <button
              className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => onLike(comment.id)}
            >
              <Heart className="h-3 w-3" />
              {comment.likes}
            </button>
            <button className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors">
              <MessageCircle className="h-3 w-3" />
              Reply
            </button>
          </div>
        </div>
      </div>
      {comment.replies.map((reply) => (
        <CommentThread key={reply.id} comment={reply} depth={depth + 1} marketId={marketId} onLike={onLike} />
      ))}
    </div>
  )
}

export function CommentsTab({ marketId }: { marketId: string }) {
  const [newComment, setNewComment] = useState("")
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const gravatarUrl = useGravatarUrl(user?.email)
  const userAvatarUrl = user?.avatarUrl ?? gravatarUrl
  const userInitials = (user?.displayName ?? user?.email ?? "A").slice(0, 2).toUpperCase()
  const { data: commentsData, isLoading } = useGetComments(marketId)
  const { mutateAsync: postComment, isPending: isPosting } = usePostComment()
  const { mutateAsync: likeComment } = useLikeComment()

  const comments: Comment[] = (commentsData?.comments ?? []).map((c: any) => ({
    id: c.id,
    author: c.author?.displayName ?? c.author?.walletAddress?.slice(0, 8) ?? 'Anon',
    authorAvatar: c.author?.avatarUrl ?? '/default-avatar.png',
    content: c.text ?? c.content ?? '',
    timestamp: c.createdAt,
    likes: c.likesCount ?? 0,
    replies: (c.replies ?? []).map((r: any) => ({
      id: r.id,
      author: r.author?.displayName ?? r.author?.walletAddress?.slice(0, 8) ?? 'Anon',
      authorAvatar: r.author?.avatarUrl ?? '/default-avatar.png',
      content: r.text ?? r.content ?? '',
      timestamp: r.createdAt,
      likes: r.likesCount ?? 0,
      replies: [],
    })),
  }))

  const handleLike = async (commentId: string) => {
    try {
      await likeComment({ id: marketId, commentId })
      queryClient.invalidateQueries({ queryKey: getCommentsQueryKey(marketId) })
    } catch {}
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Comment input */}
      <div className="flex items-start gap-3 px-3 py-3 border-b border-border shrink-0">
        <Avatar className="h-7 w-7 shrink-0">
          <AvatarImage src={userAvatarUrl ?? undefined} alt="" />
          <AvatarFallback className="bg-secondary text-xs font-bold text-muted-foreground">
            {userInitials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <textarea
            placeholder="Share your analysis..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="w-full h-14 bg-secondary border border-border rounded-sm p-2 text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:border-primary/50"
          />
        </div>
        <Button
          size="xs"
          className="bg-primary text-primary-foreground font-semibold mt-1"
          disabled={!newComment.trim() || isPosting}
          onClick={async () => {
            if (!newComment.trim()) return
            try {
              await postComment({ id: marketId, data: { content: newComment.trim() } })
              setNewComment("")
              queryClient.invalidateQueries({ queryKey: getCommentsQueryKey(marketId) })
            } catch {}
          }}
        >
          {isPosting ? 'Posting...' : 'Post'}
        </Button>
      </div>

      {/* Comments list */}
      <div className="flex-1 overflow-auto">
        {comments.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-xs text-muted-foreground">No comments yet. Be the first to share your analysis.</p>
          </div>
        ) : (
          comments.map((comment) => (
            <CommentThread key={comment.id} comment={comment} marketId={marketId} onLike={handleLike} />
          ))
        )}
      </div>
    </div>
  )
}
