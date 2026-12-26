// 관리 화면의 댓글: 식당 이름으로 달고 고치고 지우며, 회원 댓글은 숨기기만 한다 (BR-COMMUNITY-0004·0006)
import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  AdminComment,
  clearCommentReports,
  deleteRestaurantComment,
  editRestaurantComment,
  fetchAdminComments,
  RESTAURANT_COMMENT_MAX,
  setCommentHidden,
  writeRestaurantComment,
} from '../../../api/communityAdminApi';
import { getErrorMessage } from '../../../utils/apiError';
import { postTime, writerName } from '../../../utils/postText';
import ErrorNotice from '../../common/ErrorNotice';
import Loading from '../../common/Loading';
import CommentForm from '../../community/CommentForm';
import {
  commentCss,
  commentTextCss,
  restaurantNameCss,
  tagCss,
  themeTagCss,
  goneCss,
  metaCss,
  textButtonCss,
} from '../../community/communityStyles';
import AdminButton from '../AdminButton';
import AdminDialog from '../AdminDialog';
import ReportStrip from './ReportStrip';

const SAVE_FAILED = '저장하지 못했어요. 다시 시도해 주세요.';

interface AdminCommentsProps {
  restaurantId: number;
  restaurantName: string;
  /** 쓰는 관리자의 아이디. 쓰던 답을 지켜 둘 때 쓴다 */
  writer: string;
  postId: number;
  notify: (text: string) => void;
  /** 신고 목록에서 고른 댓글. 그 자리로 내려간다 */
  focusId: number | null;
  /** 신고를 처리했다 */
  onHandled: () => void;
}

const AdminComments = ({
  restaurantId,
  restaurantName,
  writer,
  postId,
  notify,
  focusId,
  onHandled,
}: AdminCommentsProps) => {
  const queryClient = useQueryClient();
  const {
    data: comments,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['adminCommunity', restaurantId, 'comments', postId],
    queryFn: () => fetchAdminComments(restaurantId, postId),
  });
  const slot = `${writer}:${restaurantId}:${postId}:admin`;
  // 답글이나 수정 칸은 한 번에 하나만 연다
  const [open, setOpen] = useState<{ kind: 'reply' | 'edit'; commentId: number } | null>(null);
  const [deleting, setDeleting] = useState<AdminComment | null>(null);
  const [pending, setPending] = useState(false);

  /** 저장하고 다시 불러온다. 결과는 화면에 바로 보이므로 실패만 알린다 */
  const run = async (task: () => Promise<void>, failed = SAVE_FAILED) => {
    if (pending) return false;
    setPending(true);
    try {
      await task();
      queryClient.invalidateQueries({ queryKey: ['adminCommunity', restaurantId, 'posts'] });
      refetch();
      return true;
    } catch (error) {
      notify(getErrorMessage(error, failed));
      refetch();
      queryClient.invalidateQueries({ queryKey: ['adminCommunity', restaurantId, 'reports'] });
      return false;
    } finally {
      setPending(false);
    }
  };

  const close = () => setOpen(null);

  const loaded = comments !== undefined;
  useEffect(() => {
    if (loaded && focusId !== null)
      document.getElementById(`comment-${focusId}`)?.scrollIntoView({ block: 'center' });
  }, [loaded, focusId]);

  /** 숨기기·되돌리기·[문제없음] */
  const change = (comment: AdminComment, task: () => Promise<void>) =>
    run(async () => {
      await task();
      await refetch();
    }).then((saved) => {
      if (saved && comment.reports.length > 0) onHandled();
    });

  if (!comments)
    return isError ? <ErrorNotice onRetry={() => refetch()} /> : <Loading clickThrough />;

  const shown = comments
    .flatMap((comment) => [comment, ...comment.replies])
    .filter(({ gone }) => !gone).length;

  const renderComment = (comment: AdminComment, reply: boolean) => {
    const { commentId, restaurant, hiddenBy } = comment;
    const name = restaurant ? restaurantName : writerName(comment.nickname);
    const isOpen = (kind: 'reply' | 'edit') => open?.kind === kind && open.commentId === commentId;
    const placeholder = comment.gone
      ? '삭제된 댓글이에요'
      : comment.locked
        ? '운영자가 숨긴 댓글이에요'
        : null;
    return (
      <div key={commentId}>
        <div id={`comment-${commentId}`} css={commentCss(reply)}>
          {placeholder ? (
            <p css={goneCss}>{placeholder}</p>
          ) : (
            <>
              <div css={metaCss}>
                <b css={restaurant && restaurantNameCss}>{name}</b>
                {restaurant && <span css={themeTagCss}>식당 답변</span>}
                <span>{postTime(comment.createdDate)}</span>
                {comment.edited && <span>수정됨</span>}
                {hiddenBy && <span css={tagCss}>숨김</span>}
                <span
                  css={css`
                    display: flex;
                    gap: 8px;
                    margin-left: auto;
                  `}
                >
                  {restaurant ? (
                    <>
                      <AdminButton
                        type="button"
                        small
                        onClick={() => setOpen({ kind: 'edit', commentId })}
                      >
                        수정
                      </AdminButton>
                      <AdminButton type="button" small onClick={() => setDeleting(comment)}>
                        삭제
                      </AdminButton>
                    </>
                  ) : (
                    comment.reports.length === 0 && (
                      <AdminButton
                        type="button"
                        small
                        aria-disabled={pending}
                        onClick={() =>
                          change(comment, () =>
                            setCommentHidden(restaurantId, commentId, !hiddenBy),
                          )
                        }
                      >
                        {hiddenBy ? '되돌리기' : '숨기기'}
                      </AdminButton>
                    )
                  )}
                </span>
              </div>
              {isOpen('edit') ? (
                <CommentForm
                  slot={`${slot}:edit:${commentId}`}
                  label="식당 댓글 수정"
                  initial={comment.content ?? ''}
                  maxLength={RESTAURANT_COMMENT_MAX}
                  submitText="수정"
                  autoFocus
                  onCancel={close}
                  onSubmit={async (content) => {
                    const saved = await run(() =>
                      editRestaurantComment(restaurantId, commentId, content),
                    );
                    if (saved) {
                      await refetch();
                      close();
                    }
                    return saved;
                  }}
                />
              ) : (
                <p
                  css={[
                    commentTextCss,
                    hiddenBy &&
                      css`
                        color: var(--color_05);
                      `,
                  ]}
                >
                  {comment.content}
                </p>
              )}
              {comment.reports.length > 0 && (
                <ReportStrip
                  reports={comment.reports}
                  hidden={hiddenBy !== null}
                  pending={pending}
                  onHide={() =>
                    change(comment, () => setCommentHidden(restaurantId, commentId, true))
                  }
                  onClear={() => change(comment, () => clearCommentReports(restaurantId, comment))}
                />
              )}
              {!reply && !hiddenBy && !isOpen('edit') && (
                <button
                  type="button"
                  onClick={() => setOpen({ kind: 'reply', commentId })}
                  css={textButtonCss}
                >
                  답글
                </button>
              )}
            </>
          )}
        </div>
        {comment.replies.map((child) => renderComment(child, true))}
        {isOpen('reply') && (
          <div css={commentCss(true)}>
            <CommentForm
              slot={`${slot}:reply:${commentId}`}
              label={`${name}님에게 식당 이름으로 답글`}
              maxLength={RESTAURANT_COMMENT_MAX}
              submitText="등록"
              autoFocus
              onCancel={close}
              onSubmit={async (content) => {
                const saved = await run(() =>
                  writeRestaurantComment(restaurantId, postId, content, commentId),
                );
                if (saved) close();
                return saved;
              }}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      aria-label="댓글"
      css={css`
        margin-top: 24px;
        padding-top: 20px;
        border-top: var(--border_default);
        textarea {
          height: 72px;
        }
        & > form {
          margin-top: 20px;
        }
      `}
    >
      <h2
        css={css`
          font-size: var(--font_size_16);
          font-weight: var(--font_weight_bold);
          color: #000;
        `}
      >
        댓글 {shown}
      </h2>
      {comments.map((comment) => renderComment(comment, false))}
      <CommentForm
        slot={slot}
        label={`${restaurantName} 이름으로 댓글 달기`}
        maxLength={RESTAURANT_COMMENT_MAX}
        submitText="식당 댓글 달기"
        onSubmit={(content) => run(() => writeRestaurantComment(restaurantId, postId, content))}
      />
      {deleting && (
        <AdminDialog
          title="댓글을 삭제할까요?"
          description="삭제하면 되돌릴 수 없어요."
          confirmText="삭제"
          danger
          pending={pending}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            await run(async () => {
              await deleteRestaurantComment(restaurantId, deleting.commentId);
              await refetch();
            }, '삭제하지 못했어요. 다시 시도해 주세요.');
            // 고치던 댓글을 지웠으면 그 칸도 닫는다
            if (open?.commentId === deleting.commentId) close();
            setDeleting(null);
          }}
        />
      )}
    </section>
  );
};

export default AdminComments;
