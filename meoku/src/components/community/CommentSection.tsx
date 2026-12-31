// 글 아래의 댓글과 대댓글 (SCR-COMMUNITY-0002, BR-COMMUNITY-0004). 그 식당의 관리자는 "식당 관리자"로 단다
import { css, Global } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import {
  Comment,
  deleteComment,
  editComment,
  reportComment,
  ReportReason,
  writeComment,
} from '../../api/communityApi';
import {
  deleteRestaurantComment,
  editRestaurantComment,
  RESTAURANT_COMMENT_MAX,
  writeRestaurantComment,
} from '../../api/communityAdminApi';
import { useComments, useMemberAction } from '../../hooks/useCommunity';
import { savedDraft } from '../../hooks/useDraft';
import { useManagedRestaurant } from '../../hooks/useManagedRestaurant';
import { useMoreFocus } from '../../hooks/useMore';
import { useRestaurant } from '../../pages/Restaurant/RestaurantGate';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import { draftToOpen } from '../../utils/commentDraft';
import { hiddenNotice, postTime, RESTAURANT_WRITER, writerName } from '../../utils/postText';
import { useBottomBar } from '../../hooks/useBottomBar';
import ErrorNotice from '../common/ErrorNotice';
import Loading from '../common/Loading';
import CommentForm from './CommentForm';
import { ConfirmDialog } from './CommunityDialog';
import LoginPrompt from './LoginPrompt';
import MoreMenu from './MoreMenu';
import ReportDialog from './ReportDialog';
import RestaurantWriter from './RestaurantWriter';
import {
  busyButtonCss,
  buttonCss,
  commentCss,
  commentTextCss,
  goneCss,
  metaCss,
  panelCss,
  textareaCss,
  textButtonCss,
} from './communityStyles';

/** 쓰는 칸은 한 번에 하나만 연다 */
/** restored: 적던 글이 있어 저절로 연 칸. 초점을 주지 않는다 */
type Open = { kind: 'reply' | 'edit'; commentId: number; restored?: boolean } | null;

interface CommentSectionProps {
  postId: number;
  count: number;
  /** 숨겨진 내 글. 남이 볼 수 없으므로 새로 쓰지 않는다 */
  readOnly: boolean;
  /** 쓰는 사이에 로그인이 풀렸다 */
  onExpired: () => void;
}

const CommentSection = ({ postId, count, readOnly, onExpired }: CommentSectionProps) => {
  const { restaurant, notify } = useRestaurant();
  const { addressCode } = restaurant;
  const queryClient = useQueryClient();
  const { writer, memberId, run: act, loginNeeded, closeLogin, ...action } = useMemberAction();
  const manager = useManagedRestaurant(addressCode);
  const canTry = action.canTry && !readOnly;
  // 답글과 새 댓글을 쓸 수 있다. 신고는 회원만 한다
  const canWrite = canTry || manager !== undefined;
  const {
    data,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isPending,
    isFetching,
  } = useComments(addressCode, postId);
  const [open, setOpen] = useState<Open>(null);
  const [deleting, setDeleting] = useState<Comment | null>(null);
  const [reporting, setReporting] = useState<Comment | null>(null);
  const [pending, setPending] = useState(false);
  // 새로 단 댓글은 맨 끝에 있다. 붙은 칸이나 화면 밖에 가려지지 않게 그 자리를 보인다
  const endRef = useRef<HTMLDivElement>(null);
  const { barRef, inset, bottom, show } = useBottomBar();
  const [written, setWritten] = useState(0);
  useEffect(() => {
    if (written && endRef.current) show(endRef.current);
  }, [written]);
  const comments = data?.pages.flatMap(({ items }) => items) ?? [];
  const keepFocus = useMoreFocus('[data-thread]', Boolean(hasNextPage));

  const slot = `${manager?.managerId ?? memberId}:${addressCode}:${postId}:comment`;
  // 다녀왔을 때 적던 답글·고치기 칸을 한 번만 다시 연다. 지워진 댓글은 새로 읽은 뒤에 가린다
  const restored = useRef(false);
  useEffect(() => {
    if (open) restored.current = true;
    if (restored.current || isFetching || (!manager && !memberId)) return;
    const found = draftToOpen(comments, {
      canReply: Boolean(manager || (writer && canTry)),
      isMine: (comment) => (manager ? comment.restaurant : comment.mine),
      draft: (suffix) => savedDraft(`${slot}:${suffix}`),
    });
    if (!found) return;
    restored.current = true;
    setOpen({ ...found, restored: true });
  }, [open, data, isFetching, slot, writer, canTry]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['community', addressCode, 'post', postId] });
    queryClient.invalidateQueries({ queryKey: ['community', addressCode, 'posts'] });
  };

  /** 저장하고 성공했는지 돌려준다. 결과는 화면에 바로 보이므로 실패만 알린다 */
  const run = async (task: () => Promise<void>, failed: string) => {
    try {
      await task();
    } catch (error) {
      // 쓰는 사이에 로그인이 풀렸다. 적은 내용은 지켜 두므로 로그인하면 이어 쓴다
      if (getErrorStatus(error) === 401) onExpired();
      else {
        notify(getErrorMessage(error, failed));
        // 그사이 지워졌거나 숨은 것이 있으면 지금 모습으로
        refresh();
        refetch();
      }
      return false;
    }
    refresh();
    return true;
  };
  const SAVE_FAILED = '저장하지 못했어요. 다시 시도해 주세요.';

  /** 새 댓글은 맨 끝에 달리므로 끝까지 불러와 보인다 */
  const showNewest = async () => {
    let more = (await refetch()).data?.pages.at(-1)?.hasMore;
    while (more) {
      // 이어서 두 개를 쓰면 이 반복이 둘이 된다. 서로 취소하며 끝없이 요청하지 않게 도는 조회를 기다린다
      const next = await fetchNextPage({ cancelRefetch: false });
      more = !next.isError && next.hasNextPage;
    }
    setWritten((n) => n + 1);
  };

  const write = async (content: string, parentId?: number) => {
    const saved = await run(
      () =>
        manager
          ? writeRestaurantComment(manager.restaurantId, postId, content, parentId)
          : writeComment(addressCode, postId, content, parentId),
      SAVE_FAILED,
    );
    if (!saved) return false;
    // 불러오기를 기다리지 않는다. 쓰는 칸을 바로 비워야 그사이 적은 다음 댓글이 지워지지 않는다
    if (parentId !== undefined) {
      setOpen(null);
      refetch();
    } else showNewest();
    return true;
  };

  const remove = async () => {
    if (!deleting) return;
    setPending(true);
    const deleted = await run(
      () =>
        manager
          ? deleteRestaurantComment(manager.restaurantId, deleting.commentId)
          : deleteComment(addressCode, deleting.commentId),
      '삭제하지 못했어요. 다시 시도해 주세요.',
    );
    if (deleted) await refetch();
    setPending(false);
    setDeleting(null);
  };

  const report = async (reason: ReportReason) => {
    if (!reporting) return;
    setPending(true);
    const reported = await run(
      () => reportComment(addressCode, reporting.commentId, reason),
      '신고하지 못했어요. 다시 시도해 주세요.',
    );
    if (reported) {
      // ⋯ 안의 [신고 완료]는 접혀 있어 알림으로 알린다
      notify('신고했어요', true);
      refetch();
    }
    setPending(false);
    setReporting(null);
  };

  // 비로그인이거나 내 식당을 다시 골라야 하는 회원: 누르면 안내가 뜬다
  const writeBox =
    writer || manager ? (
      <CommentForm
        key={slot}
        slot={slot}
        label={manager ? `${RESTAURANT_WRITER}로 댓글 달기` : '댓글 쓰기'}
        submitText={manager && !isMobile ? '식당 댓글 달기' : '등록'}
        maxLength={manager && RESTAURANT_COMMENT_MAX}
        bar={isMobile}
        onSubmit={(content) => write(content)}
      />
    ) : (
      <button
        type="button"
        onClick={() => act(() => undefined)}
        css={[
          textareaCss,
          css`
            height: ${isMobile ? 44 : 88}px;
            padding: ${isMobile ? '0 12px' : '11px 14px'};
            text-align: left;
            color: var(--color_05);
            cursor: text;
            ${!isMobile &&
            css`
              display: flex;
              align-items: flex-start;
              margin-top: 12px;
            `}
          `,
        ]}
      >
        댓글 쓰기
      </button>
    );

  // 모바일은 댓글 아래에 쓰는 칸이 없어 마지막 줄에 선을 긋지 않는다
  const last = isMobile && !hasNextPage && comments.at(-1);
  const lastLineId = last ? (last.replies.at(-1) ?? last).commentId : undefined;

  const renderComment = (comment: Comment, reply: boolean) => {
    const name = comment.restaurant ? RESTAURANT_WRITER : writerName(comment.nickname);
    // 식당 댓글은 누가 달았든 그 식당의 관리자가 고치고 지운다 (관리 화면과 같다)
    const mine = manager ? comment.restaurant : comment.mine;
    const isOpen = (kind: 'reply' | 'edit') =>
      open?.kind === kind && open.commentId === comment.commentId;
    return (
      <div key={comment.commentId} data-thread>
        <div
          css={[
            commentCss(reply),
            comment.commentId === lastLineId &&
              css`
                border-bottom: 0;
              `,
          ]}
        >
          {comment.gone ? (
            <p css={goneCss}>삭제되었거나 숨겨진 댓글이에요</p>
          ) : (
            <>
              <div css={metaCss}>
                {comment.restaurant ? <RestaurantWriter /> : <b>{name}</b>}
                <span>{postTime(comment.createdDate as string)}</span>
                {comment.edited && <span>수정됨</span>}
                {mine && (
                  <MoreMenu
                    items={[
                      // 숨겨진 댓글은 고칠 수 없고 지울 수만 있다
                      ...(comment.hidden
                        ? []
                        : [
                            {
                              label: '수정',
                              onClick: () =>
                                setOpen({ kind: 'edit', commentId: comment.commentId }),
                            },
                          ]),
                      { label: '삭제', danger: true, onClick: () => setDeleting(comment) },
                    ]}
                  />
                )}
                {!comment.mine && !comment.restaurant && canTry && (
                  <MoreMenu
                    items={[
                      {
                        label: comment.reported ? '신고 완료' : '신고하기',
                        disabled: comment.reported,
                        onClick: () => act(() => setReporting(comment)),
                      },
                    ]}
                  />
                )}
              </div>
              {comment.hidden && (
                <p
                  css={css`
                    margin-bottom: 4px;
                    font-size: var(--font_size_14);
                    color: var(--color_05);
                  `}
                >
                  {hiddenNotice(comment.hidden, '댓글')}
                </p>
              )}
              {isOpen('edit') && (memberId || manager) ? (
                <CommentForm
                  slot={`${slot}:edit:${comment.commentId}`}
                  label={manager ? '식당 댓글 수정' : '댓글 수정'}
                  initial={comment.content ?? ''}
                  maxLength={manager && RESTAURANT_COMMENT_MAX}
                  submitText="수정"
                  autoFocus={!open?.restored}
                  onCancel={() => setOpen(null)}
                  onSubmit={async (content) => {
                    const saved = await run(
                      () =>
                        manager
                          ? editRestaurantComment(manager.restaurantId, comment.commentId, content)
                          : editComment(addressCode, comment.commentId, content),
                      SAVE_FAILED,
                    );
                    if (saved) {
                      await refetch();
                      setOpen(null);
                    }
                    return saved;
                  }}
                />
              ) : (
                <p css={commentTextCss}>{comment.content}</p>
              )}
              {!reply && !comment.hidden && canWrite && !isOpen('edit') && (
                <button
                  type="button"
                  onClick={() => {
                    const reply = () => setOpen({ kind: 'reply', commentId: comment.commentId });
                    if (manager) reply();
                    else act(reply);
                  }}
                  css={textButtonCss}
                >
                  답글
                </button>
              )}
            </>
          )}
        </div>
        {comment.replies.map((child) => renderComment(child, true))}
        {isOpen('reply') && (manager || (writer && canTry)) && (
          <div css={commentCss(true)}>
            <CommentForm
              slot={`${slot}:reply:${comment.commentId}`}
              label={manager ? `${name}님에게 ${RESTAURANT_WRITER}로 답글` : `${name}님에게 답글`}
              maxLength={manager && RESTAURANT_COMMENT_MAX}
              submitText="등록"
              autoFocus={!open?.restored}
              onCancel={() => setOpen(null)}
              onSubmit={(content) => write(content, comment.commentId)}
            />
          </div>
        )}
      </div>
    );
  };

  const empty = !!data && count === 0 && comments.length === 0;

  return (
    <section
      aria-label="댓글"
      css={[
        panelCss,
        css`
          margin-top: ${isMobile ? 12 : 16}px;
          padding: ${isMobile ? `18px 16px ${empty ? 18 : 4}px` : '24px 40px 28px'};
        `,
      ]}
    >
      <h2
        css={css`
          font-size: var(--font_size_16);
          font-weight: var(--font_weight_bold);
          color: #000;
        `}
      >
        댓글 {count}
      </h2>
      {isPending && <Loading clickThrough />}
      {!data && !isPending ? (
        <div
          css={css`
            margin: 12px 0;
          `}
        >
          <ErrorNotice plain onRetry={() => refetch()} />
        </div>
      ) : (
        comments.map((comment) => renderComment(comment, false))
      )}
      {empty && (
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
      {hasNextPage && (
        <div
          css={css`
            display: flex;
            justify-content: center;
            padding: 16px 0;
          `}
        >
          <button
            type="button"
            aria-disabled={isFetchingNextPage}
            onClick={() => {
              if (isFetchingNextPage) return;
              keepFocus();
              fetchNextPage();
            }}
            css={[buttonCss, busyButtonCss]}
          >
            {isFetchNextPageError ? '다시 시도' : '댓글 더보기'}
          </button>
        </div>
      )}
      {canWrite &&
        (isMobile
          ? // 답글을 쓰거나 고치는 동안은 숨는다
            !open && (
              <div
                ref={barRef}
                data-bottom-bar
                style={{ bottom }}
                css={css`
                  position: fixed;
                  z-index: 15;
                  right: 0;
                  left: 0;
                  box-sizing: border-box;
                  padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
                  border-top: var(--border_default);
                  background: var(--background_color_02);
                `}
              >
                {writeBox}
              </div>
            )
          : writeBox)}
      {/* 맨 아래까지 내리면 마지막 댓글이 이만큼 위에 온다 (CommunityLayout) */}
      {isMobile && <Global styles={{ ':root': { '--bottom-bar': `${inset}px` } }} />}
      {reporting && (
        <ReportDialog pending={pending} onCancel={() => setReporting(null)} onReport={report} />
      )}
      {deleting && (
        <ConfirmDialog
          title="댓글을 삭제할까요?"
          description="삭제하면 되돌릴 수 없어요."
          confirmText="삭제"
          pending={pending}
          onCancel={() => setDeleting(null)}
          onConfirm={remove}
        />
      )}
      {loginNeeded && <LoginPrompt onClose={closeLogin} />}
    </section>
  );
};

export default CommentSection;
