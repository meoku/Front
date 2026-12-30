import type { Comment } from '../api/communityApi';

interface DraftContext {
  canReply: boolean;
  isMine: (comment: Comment) => boolean;
  /** 지켜 둔 글. `reply:번호`, `edit:번호`. 없으면 null */
  draft: (suffix: string) => string | null;
}

/** 적던 글이 남아 있는 첫 칸. 지워졌거나 숨은 댓글은 열지 않는다. 답글 칸은 댓글에만 있어 대댓글에는 적던 글이 없다 */
export const draftToOpen = (comments: Comment[], { canReply, isMine, draft }: DraftContext) => {
  for (const comment of comments.flatMap((top) => [top, ...top.replies])) {
    const { commentId, gone, hidden } = comment;
    if (gone || hidden) continue;
    if (isMine(comment) && draft(`edit:${commentId}`)?.trim()) {
      return { kind: 'edit' as const, commentId };
    }
    if (canReply && draft(`reply:${commentId}`)?.trim()) {
      return { kind: 'reply' as const, commentId };
    }
  }
  return null;
};
