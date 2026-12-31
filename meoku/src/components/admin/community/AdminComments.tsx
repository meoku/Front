// 관리 화면의 댓글: "식당 관리자"로 달고 고치고 지우며, 회원 댓글은 숨기기만 한다 (BR-COMMUNITY-0004·0006)
import { css, Global } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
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
import { useBottomBar } from '../../../hooks/useBottomBar';
import { useMoreFocus, useShown } from '../../../hooks/useMore';
import { failOffline } from '../../../hooks/useCommunity';
import { getErrorMessage } from '../../../utils/apiError';
import { postTime, RESTAURANT_WRITER, writerName } from '../../../utils/postText';
import ErrorNotice from '../../common/ErrorNotice';
import Loading from '../../common/Loading';
import CommentForm from '../../community/CommentForm';
import RestaurantWriter from '../../community/RestaurantWriter';
import {
  commentCss,
  commentTextCss,
  tagCss,
  goneCss,
  metaCss,
  textButtonCss,
} from '../../community/communityStyles';
import AdminButton from '../AdminButton';
import AdminDialog from '../AdminDialog';
import AdminMore from '../AdminMore';
import { ERROR } from '../adminStyles';
import ReportStrip from './ReportStrip';

const SAVE_FAILED = '저장하지 못했어요. 다시 시도해 주세요.';

/** 휴대폰 화면 아래에 붙은 댓글 칸 */
const barCss = css`
  position: fixed;
  z-index: 15;
  right: 0;
  left: 0;
  box-sizing: border-box;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
  border-top: var(--border_default);
  background: var(--background_color_02);
  textarea {
    min-height: 48px;
    padding: 11px 12px;
  }
  button {
    min-width: 64px;
    height: 48px;
  }
`;

interface AdminCommentsProps {
  restaurantId: number;
  /** 쓰는 관리자의 아이디. 쓰던 답을 지켜 둘 때 쓴다 */
  writer: string;
  postId: number;
  notify: (text: string) => void;
  /** 신고 목록에서 고른 댓글. 그 자리로 내려간다 */
  focusId: number | null;
  /** 신고를 처리했다. 알릴 말 */
  onHandled: (done: string) => void;
}

const AdminComments = ({
  restaurantId,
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
    ...failOffline,
  });
  const slot = `${writer}:${restaurantId}:${postId}:admin`;
  // 답글이나 수정 칸은 한 번에 하나만 연다
  const [open, setOpen] = useState<{ kind: 'reply' | 'edit'; commentId: number } | null>(null);
  const [deleting, setDeleting] = useState<AdminComment | null>(null);
  const [pending, setPending] = useState(false);
  // 휴대폰: 아래에 붙은 댓글 칸. 새로 단 댓글은 그 위에 보인다
  const endRef = useRef<HTMLDivElement>(null);
  const { barRef, inset, bottom, show } = useBottomBar();
  const [written, setWritten] = useState(0);
  useEffect(() => {
    if (written && endRef.current) show(endRef.current);
  }, [written]);

  // 첫 댓글 20개씩. 신고로 연 댓글이 밖이면 거기까지
  const {
    shown: visible,
    showMore,
    showTo,
  } = useShown(
    comments?.findIndex(
      (c) => c.commentId === focusId || c.replies.some((r) => r.commentId === focusId),
    ),
  );
  const hasMore = (comments?.length ?? 0) > visible;
  const keepFocus = useMoreFocus('[id^="comment-"]', hasMore);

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

  /** 새 첫 댓글은 맨 끝에 달리므로 거기까지 보인다 */
  const writeTop = async (content: string) => {
    const saved = await run(() => writeRestaurantComment(restaurantId, postId, content));
    if (saved)
      refetch().then(({ data }) => {
        showTo((data?.length ?? 0) - 1);
        setWritten((n) => n + 1);
      });
    return saved;
  };

  const loaded = comments !== undefined;
  useEffect(() => {
    if (loaded && focusId !== null)
      document.getElementById(`comment-${focusId}`)?.scrollIntoView({ block: 'center' });
  }, [loaded, focusId]);

  /** 숨기기·숨김 해제·[문제없음] */
  const change = (comment: AdminComment, task: () => Promise<void>, done?: string) =>
    run(async () => {
      await task();
      await refetch();
    }).then((saved) => {
      if (saved && done && comment.reports.length > 0) onHandled(done);
    });

  if (!comments)
    return isError ? <ErrorNotice onRetry={() => refetch()} /> : <Loading clickThrough />;

  const shown = comments
    .flatMap((comment) => [comment, ...comment.replies])
    .filter(({ gone }) => !gone).length;

  const renderComment = (comment: AdminComment, reply: boolean) => {
    const { commentId, restaurant, hiddenBy } = comment;
    const name = restaurant ? RESTAURANT_WRITER : writerName(comment.nickname);
    const isOpen = (kind: 'reply' | 'edit') => open?.kind === kind && open.commentId === commentId;
    const placeholder = comment.gone
      ? '삭제된 댓글이에요'
      : comment.locked
        ? '운영자가 숨긴 댓글이에요'
        : null;
    const actions = restaurant ? (
      <>
        <AdminButton type="button" small onClick={() => setOpen({ kind: 'edit', commentId })}>
          수정
        </AdminButton>
        <AdminButton
          type="button"
          small
          onClick={() => setDeleting(comment)}
          css={css`
            color: ${ERROR};
          `}
        >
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
            change(comment, () => setCommentHidden(restaurantId, commentId, !hiddenBy))
          }
        >
          {hiddenBy ? '숨김 해제' : '숨기기'}
        </AdminButton>
      )
    );
    const replyButton = !reply && !hiddenBy && !isOpen('edit') && (
      <button
        type="button"
        onClick={() => setOpen({ kind: 'reply', commentId })}
        css={[
          textButtonCss,
          isMobile &&
            css`
              min-width: 48px;
            `,
        ]}
      >
        답글
      </button>
    );
    return (
      <div key={commentId}>
        <div
          id={`comment-${commentId}`}
          css={[
            commentCss(reply),
            // 휴대폰의 좁은 아래 여백은 [답글] 줄이 있을 때의 값이다
            isMobile &&
              !placeholder &&
              !replyButton &&
              css`
                padding-bottom: 14px;
              `,
          ]}
        >
          {placeholder ? (
            <p css={goneCss}>{placeholder}</p>
          ) : (
            <>
              <div css={metaCss}>
                {/* 휴대폰: 긴 별명은 이 칸 안에서 줄을 바꾸고 버튼은 늘 오른쪽에 있다 */}
                <span
                  css={
                    isMobile
                      ? css`
                          display: flex;
                          flex: 1;
                          flex-wrap: wrap;
                          align-items: center;
                          gap: 0 8px;
                          min-width: 0;
                          overflow-wrap: anywhere;
                        `
                      : css`
                          display: contents;
                        `
                  }
                >
                  {restaurant ? <RestaurantWriter /> : <b>{name}</b>}
                  <span>{postTime(comment.createdDate)}</span>
                  {comment.edited && <span>수정됨</span>}
                  {hiddenBy && <span css={tagCss}>숨김</span>}
                </span>
                {!(isMobile && isOpen('edit')) && (
                  <span
                    css={css`
                      display: flex;
                      flex: none;
                      gap: 8px;
                      margin-left: auto;
                    `}
                  >
                    {actions}
                  </span>
                )}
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
                    change(
                      comment,
                      () => setCommentHidden(restaurantId, commentId, true),
                      '숨겼어요',
                    )
                  }
                  onClear={() =>
                    change(
                      comment,
                      () => clearCommentReports(restaurantId, comment),
                      '문제없음으로 처리했어요',
                    )
                  }
                />
              )}
              {replyButton}
            </>
          )}
        </div>
        {comment.replies.map((child) => renderComment(child, true))}
        {isOpen('reply') && (
          <div css={commentCss(true)}>
            <CommentForm
              slot={`${slot}:reply:${commentId}`}
              label={`${name}님에게 ${RESTAURANT_WRITER}로 답글`}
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
      {comments.slice(0, visible).map((comment) => renderComment(comment, false))}
      {hasMore && (
        <AdminMore
          label="댓글 더보기"
          onClick={() => {
            keepFocus();
            showMore();
          }}
        />
      )}
      {isMobile && comments.length === 0 && (
        <p
          css={css`
            margin-top: 12px;
            font-size: var(--font_size_14);
            color: var(--color_05);
          `}
        >
          아직 댓글이 없어요.
        </p>
      )}
      <div ref={endRef} />
      {isMobile ? (
        <>
          {/* 답글을 쓰거나 고치는 동안은 숨는다 */}
          {!open && (
            <div data-bottom-bar ref={barRef} style={{ bottom }} css={barCss}>
              <CommentForm
                slot={slot}
                label={`${RESTAURANT_WRITER}로 댓글 달기`}
                maxLength={RESTAURANT_COMMENT_MAX}
                submitText="등록"
                bar
                onSubmit={writeTop}
              />
            </div>
          )}
          {/* 마지막 댓글이 칸과 키보드 위로 올라올 자리 */}
          <Global styles={{ body: { paddingBottom: inset } }} />
        </>
      ) : (
        <CommentForm
          slot={slot}
          label={`${RESTAURANT_WRITER}로 댓글 달기`}
          maxLength={RESTAURANT_COMMENT_MAX}
          submitText="식당 댓글 달기"
          onSubmit={writeTop}
        />
      )}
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
