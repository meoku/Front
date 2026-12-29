// SCR-COMMUNITY-0004 메뉴 제안. 주소 뒤의 번호는 이유를 펼친 제안이다 (BR-COMMUNITY-0016)
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { deletePost, Post, reportPost, SuggestionType } from '../../api/communityApi';
import { ConfirmDialog } from '../../components/community/CommunityDialog';
import CommunityLayout from '../../components/community/CommunityLayout';
import EncoreLine from '../../components/community/EncoreLine';
import LikeButton from '../../components/community/LikeButton';
import LoginPrompt from '../../components/community/LoginPrompt';
import MoreMenu from '../../components/community/MoreMenu';
import ReportDialog from '../../components/community/ReportDialog';
import RestaurantWriter from '../../components/community/RestaurantWriter';
import SortButtons from '../../components/community/SortButtons';
import SuggestionDialog from '../../components/community/SuggestionDialog';
import SuggestionTypeSelect from '../../components/community/SuggestionTypeSelect';
import {
  answerCss,
  buttonCss,
  emptyCss,
  metaCss,
  panelCss,
  primaryButtonCss,
  suggestionNameCss,
  suggestionReasonCss,
  tagCss,
  themeTagCss,
  toolCss,
} from '../../components/community/communityStyles';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import {
  isNotFound,
  useMemberAction,
  usePost,
  usePostLike,
  usePosts,
} from '../../hooks/useCommunity';
import { useDraft } from '../../hooks/useDraft';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import {
  ANSWER_STATUS,
  emptySuggestions,
  hiddenNotice,
  postDay,
  TYPE_PARAMS,
  typeOfParam,
  writerName,
} from '../../utils/postText';
import { useRestaurant } from '../Restaurant/RestaurantGate';

const PAGE_SIZE = 20;

interface ReasonProps {
  text: string;
  expanded: boolean;
  onToggle: () => void;
}

/** 길면 줄여 보이고, 누르면 그 자리에서 펼친다 */
const Reason = ({ text, expanded, onToggle }: ReasonProps) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);
  // shortcut: 처음 그릴 때와 접을 때만 잰다. 화면을 돌려 폭이 바뀌는 일이 문제가 되면 ResizeObserver 로 바꾼다
  useLayoutEffect(() => {
    const element = ref.current;
    if (element && !expanded) setCut(element.scrollHeight > element.clientHeight);
  }, [text, expanded]);

  const body = (
    <span
      ref={ref}
      css={css`
        white-space: pre-line;
        ${expanded
          ? 'display: block;'
          : `display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: ${isMobile ? 3 : 2};`}
      `}
    >
      {text}
    </span>
  );
  return cut || expanded ? (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={onToggle}
      css={[
        suggestionReasonCss,
        css`
          display: block;
          width: 100%;
          padding: 0;
          border: 0;
          background: none;
          font-family: inherit;
          text-align: left;
          word-break: inherit;
          cursor: pointer;
          &:focus-visible {
            outline: 2px solid var(--color_06);
            outline-offset: 2px;
          }
        `,
      ]}
    >
      {body}
    </button>
  ) : (
    <p css={suggestionReasonCss}>{body}</p>
  );
};

type Target = { action: 'edit' | 'delete' | 'report'; post: Post };

interface SuggestionsProps {
  /** 쓰거나 지우거나 좋아요를 누르는 사이에 로그인이 풀렸다 */
  onExpired: () => void;
  /** 회원이 제안하기나 수정 창을 열어 두었는지 */
  onWriting: (writing: boolean) => void;
}

const Suggestions = ({ onExpired, onWriting }: SuggestionsProps) => {
  const { restaurant, notify } = useRestaurant();
  const { addressCode } = restaurant;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { writer, memberId, canTry, run: act, loginNeeded, closeLogin } = useMemberAction();
  const toggleLike = usePostLike(addressCode, onExpired);
  const param = useParams().postId;
  const openedId = param === undefined ? undefined : Number(param);
  const [params] = useSearchParams();
  const recent = params.get('sort') === 'recent';
  const type = typeOfParam(params.get('type'));

  const {
    data,
    error,
    isPending,
    isPlaceholderData,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = usePosts(addressCode, 'SUGGESTION', !recent, type);
  // 인기순은 한 번에 받아 나눠 보인다
  const [count, setCount] = useState(PAGE_SIZE);
  // 순서와 상관없이 맨 위에 두는 제안: 방금 쓴 것, 주소로 열었는데 첫 목록에 없는 것
  const [topId, setTopId] = useState<number>();
  const top = usePost(addressCode, topId ?? NaN);
  const topMissing =
    topId !== undefined &&
    (!Number.isInteger(topId) ||
      isNotFound(top.error) ||
      (top.data !== undefined && top.data.kind !== 'SUGGESTION'));

  // 창을 연 채 새로고침하거나 로그인이 풀렸다 돌아오면 다시 연다 (REQ-0015)
  const [writing, setWriting] = useDraft(`${memberId}:${addressCode}:suggestion:open`);
  const [target, setTarget] = useState<Target | null>(null);
  const editing = target?.action === 'edit' ? target.post : undefined;
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (memberId) onWriting(Boolean(editing || writing));
  }, [memberId, editing, writing, onWriting]);

  const others = data?.pages
    .flatMap(({ items }) => items)
    .filter(({ postId }) => topMissing || postId !== top.data?.postId);
  const listed = recent && !isPlaceholderData ? others : others?.slice(0, count);

  const arrivedAt = useRef(openedId);
  useEffect(() => {
    const id = arrivedAt.current;
    if (!listed || id === undefined) return;
    arrivedAt.current = undefined;
    if (listed.some(({ postId }) => postId === id)) {
      document.getElementById(`suggestion-${id}`)?.scrollIntoView({ block: 'center' });
    } else setTopId(id);
  }, [listed]);

  /** 펼친 제안, 순서, 종류는 주소에 둔다. 보던 자리는 그대로다 */
  const show = (
    postId?: number,
    {
      byRecent = recent,
      ofType = type,
    }: { byRecent?: boolean; ofType?: SuggestionType | null } = {},
  ) => {
    // 볼 수 없다는 안내는 다른 것을 누르면 없앤다
    if (topMissing) setTopId(undefined);
    const query = new URLSearchParams();
    if (byRecent) query.set('sort', 'recent');
    if (ofType) query.set('type', TYPE_PARAMS[ofType]);
    const search = query.toString();
    navigate(
      `/restaurants/${addressCode}/suggestions${postId === undefined ? '' : `/${postId}`}${search && `?${search}`}`,
      { replace: true, preventScrollReset: true },
    );
  };

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['community', addressCode, 'posts'] });

  /** 지우기와 신고. 실패해도 그사이 지워졌거나 숨었을 수 있어 다시 읽는다 */
  const run = async (postId: number, task: () => Promise<void>, failed: string) => {
    setPending(true);
    try {
      await task();
    } catch (err) {
      if (getErrorStatus(err) === 401) onExpired();
      else notify(getErrorMessage(err, failed));
    }
    queryClient.invalidateQueries({ queryKey: ['community', addressCode, 'post', postId] });
    await refresh();
    setPending(false);
    setTarget(null);
  };

  const renderItem = (post: Post) => {
    const { postId } = post;
    // 좋아요나 답이 달리면 고칠 수 없다 (BR-COMMUNITY-0005)
    const locked = post.answerStatus ? '답이 달려 수정 불가' : '좋아요가 달려 수정 불가';
    const editable = post.likeCount === 0 && !post.answerStatus;
    const pick = (action: Target['action']) => () => setTarget({ action, post });
    return (
      <li
        key={postId}
        id={`suggestion-${postId}`}
        css={css`
          display: flex;
          align-items: flex-start;
          gap: ${isMobile ? 12 : 24}px;
          padding: ${isMobile ? '16px' : '22px 28px 20px'};
          border-bottom: 1px solid var(--color_02);
          &:last-of-type {
            border-bottom: 0;
          }
        `}
      >
        <div
          css={css`
            flex: 1;
            min-width: 0;
          `}
        >
          <div
            css={css`
              display: flex;
              align-items: baseline;
              flex-wrap: wrap;
              gap: 4px 10px;
            `}
          >
            <h2 css={suggestionNameCss}>{post.title}</h2>
            {post.answerStatus && (
              <span css={post.answerStatus === 'PLANNED' ? themeTagCss : tagCss}>
                {ANSWER_STATUS[post.answerStatus]}
              </span>
            )}
          </div>
          {post.suggestionType === 'ENCORE' && <EncoreLine served={post.lastServed} label />}
          {post.content && (
            <Reason
              text={post.content}
              expanded={postId === openedId}
              onToggle={() => show(postId === openedId ? undefined : postId)}
            />
          )}
          {post.answerText && (
            <p css={answerCss}>
              <RestaurantWriter />
              {post.answerText}
            </p>
          )}
          {post.hidden && <p css={answerCss}>{hiddenNotice(post.hidden, '제안')}</p>}
          <div
            css={[
              metaCss,
              css`
                margin-top: ${isMobile ? 2 : 6}px;
              `,
            ]}
          >
            <span>{writerName(post.nickname)}</span>
            <span>{postDay(post.createdDate)}</span>
            {post.edited && <span>수정됨</span>}
            {post.mine && (
              <MoreMenu
                items={[
                  // 숨겨진 것은 고칠 수 없고 지울 수만 있다
                  ...(post.hidden
                    ? []
                    : [
                        {
                          label: editable ? '수정' : locked,
                          disabled: !editable,
                          onClick: pick('edit'),
                        },
                      ]),
                  { label: '삭제', onClick: pick('delete') },
                ]}
              />
            )}
            {!post.mine && canTry && (
              <MoreMenu
                items={[
                  {
                    label: post.reported ? '신고 완료' : '신고하기',
                    disabled: post.reported,
                    onClick: () => act(pick('report')),
                  },
                ]}
              />
            )}
          </div>
        </div>
        <LikeButton
          name={post.title}
          count={post.likeCount}
          liked={post.liked}
          // 새 목록을 기다리는 동안 보이는 옛 목록은 눌러도 바뀌지 않는다
          onToggle={
            canTry && !post.hidden
              ? () => !isPlaceholderData && act(() => toggleLike(post))
              : undefined
          }
          variant="card"
        />
      </li>
    );
  };

  const renderList = () => {
    if (isPending) return <Loading clickThrough />;
    if (!listed || !others) {
      // 보는 사이에 식당이 메뉴 제안을 껐다
      if (isNotFound(error)) return <Navigate to={`/restaurants/${addressCode}`} replace />;
      return <ErrorNotice onRetry={() => refetch()} />;
    }
    const shown = top.data && !topMissing ? [top.data, ...listed] : listed;
    const hasMore = recent ? hasNextPage : others.length > count;
    return (
      <>
        {topMissing && (
          <div
            css={[
              panelCss,
              css`
                margin-bottom: ${isMobile ? 12 : 16}px;
              `,
            ]}
          >
            <p css={emptyCss}>삭제되었거나 볼 수 없는 글이에요</p>
          </div>
        )}
        {top.isError && !top.data && !topMissing && <ErrorNotice onRetry={() => top.refetch()} />}
        <div css={panelCss}>
          {shown.length === 0 ? (
            <p css={emptyCss}>{emptySuggestions(type)}</p>
          ) : (
            <ul
              css={css`
                margin: 0;
                padding: 0;
                list-style: none;
              `}
            >
              {shown.map(renderItem)}
            </ul>
          )}
        </div>
        {hasMore && (
          <div
            css={css`
              display: flex;
              justify-content: center;
              margin-top: 16px;
            `}
          >
            {isFetchNextPageError ? (
              <ErrorNotice onRetry={() => fetchNextPage()} />
            ) : (
              <button
                type="button"
                disabled={isFetchingNextPage}
                onClick={() => (recent ? fetchNextPage() : setCount(count + PAGE_SIZE))}
                css={[
                  buttonCss,
                  css`
                    width: ${isMobile ? '100%' : '200px'};
                  `,
                ]}
              >
                더보기
              </button>
            )}
          </div>
        )}
        {(isFetchingNextPage || isPlaceholderData) && <Loading clickThrough />}
      </>
    );
  };

  return (
    <>
      <div css={toolCss}>
        <div
          css={css`
            display: flex;
            gap: ${isMobile ? 4 : 8}px;
          `}
        >
          <SortButtons
            popular={!recent}
            onChange={(popular) => show(undefined, { byRecent: !popular })}
          />
          <SuggestionTypeSelect
            type={type}
            onChange={(next) => {
              // 맨 위에 따로 둔 제안이 다른 종류의 목록에 남지 않게 한다
              setTopId(undefined);
              setCount(PAGE_SIZE);
              show(undefined, { ofType: next ?? null });
            }}
            css={css`
              margin-left: ${isMobile ? 0 : 8}px;
            `}
          />
        </div>
        {canTry && (
          <button
            type="button"
            onClick={() => act(() => setWriting('Y'))}
            css={[buttonCss, primaryButtonCss]}
          >
            제안하기
          </button>
        )}
      </div>
      {renderList()}
      {memberId && (editing || (writing && writer)) && (
        <SuggestionDialog
          writer={memberId}
          post={editing}
          onClose={() => {
            setTarget(null);
            setWriting('');
          }}
          onSaved={async (saved) => {
            // 고른 종류가 아니면 전체로 바꿔 방금 쓰거나 고친 것이 보이게 한다
            const otherType = type !== undefined && saved.suggestionType !== type;
            if (otherType) setCount(PAGE_SIZE);
            if (!editing || otherType) {
              setTopId(saved.postId);
              show(undefined, { ofType: otherType ? null : type });
            }
            await refresh();
          }}
          onExpired={onExpired}
        />
      )}
      {target?.action === 'delete' && (
        <ConfirmDialog
          title="제안을 삭제할까요?"
          description="삭제하면 되돌릴 수 없어요."
          confirmText="삭제"
          pending={pending}
          onCancel={() => setTarget(null)}
          onConfirm={() => {
            const { postId } = target.post;
            run(
              postId,
              async () => {
                await deletePost(addressCode, postId);
                if (postId === topId) setTopId(undefined);
                if (postId === openedId) show();
              },
              '삭제하지 못했어요. 다시 시도해 주세요.',
            );
          }}
        />
      )}
      {target?.action === 'report' && (
        <ReportDialog
          pending={pending}
          onCancel={() => setTarget(null)}
          onReport={(reason) =>
            run(
              target.post.postId,
              async () => {
                await reportPost(addressCode, target.post.postId, reason);
                // ⋯ 안의 [신고 완료]는 접혀 있어 알림으로 알린다
                notify('신고했어요', true);
              },
              '신고하지 못했어요. 다시 시도해 주세요.',
            )
          }
        />
      )}
      {loginNeeded && <LoginPrompt onClose={closeLogin} />}
    </>
  );
};

const SuggestionPage = () => {
  const { status, memberId } = useMemberAction();
  // 로그인이 풀리면 목록을 비로그인으로 새로 그리므로 안내는 여기서 띄운다
  const [expired, setExpired] = useState(false);
  // 창을 연 채 로그인이 풀리면 창이 말없이 닫히지 않게 알린다
  const writing = useRef(false);
  const setWriting = useCallback((open: boolean) => {
    writing.current = open;
  }, []);
  useEffect(() => {
    if (status !== 'guest' || !writing.current) return;
    writing.current = false;
    setExpired(true);
  }, [status]);
  return (
    <CommunityLayout tab="suggestion">
      <Suggestions
        key={memberId ?? 'guest'}
        onExpired={() => setExpired(true)}
        onWriting={setWriting}
      />
      {expired && <LoginPrompt onClose={() => setExpired(false)} />}
    </CommunityLayout>
  );
};

export default SuggestionPage;
