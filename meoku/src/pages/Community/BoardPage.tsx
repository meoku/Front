// SCR-COMMUNITY-0001 게시판 목록
import { css } from '@emotion/react';
import { Heart, MessageSquare } from 'lucide-react';
import { isMobile } from 'react-device-detect';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Post } from '../../api/communityApi';
import CommunityLayout from '../../components/community/CommunityLayout';
import SortButtons from '../../components/community/SortButtons';
import {
  busyButtonCss,
  buttonCss,
  emptyCss,
  panelCss,
  primaryButtonCss,
  tagCss,
  themeTagCss,
  toolCss,
} from '../../components/community/communityStyles';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import { isNotFound, useMemberAction, usePosts } from '../../hooks/useCommunity';
import { useMoreFocus } from '../../hooks/useMore';
import { joinPosts } from '../../utils/list';
import { postDay, writerName } from '../../utils/postText';
import { useRestaurant } from '../Restaurant/RestaurantGate';

const rowCss = css`
  box-sizing: border-box;
  align-items: center;
  width: 100%;
  border-bottom: 1px solid var(--color_02);
  color: var(--color_05);
  ${isMobile
    ? css`
        display: flex;
        flex-wrap: wrap;
        align-content: center;
        gap: 4px 10px;
        height: 80px;
        padding: 0 16px;
        font-size: var(--font_size_12);
      `
    : css`
        display: grid;
        grid-template-columns: minmax(0, 1fr) 140px 72px 54px 48px;
        column-gap: 20px;
        height: 60px;
        padding: 0 28px;
        font-size: var(--font_size_14);
      `}
  &:first-of-type {
    border-top-left-radius: inherit;
    border-top-right-radius: inherit;
  }
  &:last-of-type {
    border-bottom: 0;
    border-bottom-left-radius: inherit;
    border-bottom-right-radius: inherit;
  }
  &:hover {
    background: var(--background_color_01);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -2px;
  }
`;

const ellipsisCss = css`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const countCss = css`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;

const PostRow = ({ post, to }: { post: Post; to: string }) => (
  <Link to={to} state={{ fromList: true }} data-post css={rowCss}>
    <span
      css={css`
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        ${isMobile && 'flex: 0 0 100%;'}
      `}
    >
      <span
        css={[
          ellipsisCss,
          css`
            min-width: 0;
            font-size: var(--font_size_16);
            color: #000;
          `,
        ]}
      >
        {post.title}
      </span>
      {post.hidden && <span css={tagCss}>숨김</span>}
      {post.restaurantAnswered && <span css={themeTagCss}>식당 답변</span>}
    </span>
    <span
      css={[
        ellipsisCss,
        isMobile &&
          css`
            max-width: 120px;
          `,
      ]}
    >
      {writerName(post.nickname)}
    </span>
    <span
      css={
        isMobile &&
        css`
          margin-right: auto;
        `
      }
    >
      {postDay(post.createdDate)}
    </span>
    <span role="img" aria-label={`좋아요 ${post.likeCount}개`} css={countCss}>
      <Heart size={isMobile ? 14 : 16} aria-hidden="true" />
      {post.likeCount}
    </span>
    <span role="img" aria-label={`댓글 ${post.commentCount}개`} css={countCss}>
      <MessageSquare size={isMobile ? 14 : 16} aria-hidden="true" />
      {post.commentCount}
    </span>
  </Link>
);

const BoardList = ({ popular }: { popular: boolean }) => {
  const { addressCode } = useRestaurant().restaurant;
  const {
    data,
    error,
    isPending,
    isPlaceholderData,
    refetch,
    hasNextPage,
    fetchMore,
    isFetchingNextPage,
    isFetchNextPageError,
  } = usePosts(addressCode, 'BOARD', popular);
  const keepFocus = useMoreFocus('[data-post]', Boolean(hasNextPage));

  if (isPending) return <Loading clickThrough />;
  if (!data) {
    // 보는 사이에 식당이 게시판을 껐다
    if (isNotFound(error)) return <Navigate to={`/restaurants/${addressCode}`} replace />;
    return <ErrorNotice onRetry={() => refetch()} />;
  }

  // 새 순서를 기다리는 동안은 옛 목록의 첫 쪽만 둔다
  const posts = joinPosts(isPlaceholderData ? data.pages.slice(0, 1) : data.pages);
  return (
    <>
      <div css={panelCss}>
        {posts.length === 0 ? (
          <p css={emptyCss}>아직 글이 없어요.</p>
        ) : (
          posts.map((post) => (
            <PostRow
              key={post.postId}
              post={post}
              to={`/restaurants/${addressCode}/board/${post.postId}`}
            />
          ))
        )}
      </div>
      {hasNextPage && (
        <div
          css={css`
            display: flex;
            justify-content: center;
            margin-top: 16px;
          `}
        >
          <button
            type="button"
            aria-disabled={isFetchingNextPage}
            onClick={() => {
              if (isFetchingNextPage) return;
              keepFocus();
              fetchMore();
            }}
            css={[
              buttonCss,
              busyButtonCss,
              css`
                width: ${isMobile ? '100%' : '200px'};
              `,
            ]}
          >
            {isFetchNextPageError ? '다시 시도' : '더보기'}
          </button>
        </div>
      )}
      {(isFetchingNextPage || isPlaceholderData) && <Loading clickThrough />}
    </>
  );
};

const WriteButton = () => {
  const { addressCode } = useRestaurant().restaurant;
  const navigate = useNavigate();
  const { canTry, noRestaurant, pickRestaurant } = useMemberAction();
  if (!canTry) return null;
  // 비로그인이면 글쓰기 화면이 안내 없이 로그인으로 보낸다 (REQ-0007)
  const write = () =>
    navigate(`/restaurants/${addressCode}/board/new`, { state: { fromList: true } });
  return (
    <button
      type="button"
      onClick={() => (noRestaurant ? pickRestaurant(write) : write())}
      css={[buttonCss, primaryButtonCss]}
    >
      글쓰기
    </button>
  );
};

const BoardPage = () => {
  const [params, setParams] = useSearchParams();
  const popular = params.get('sort') === 'popular';
  return (
    <CommunityLayout tab="board">
      <div css={toolCss}>
        <div
          css={css`
            display: flex;
            gap: ${isMobile ? 4 : 8}px;
          `}
        >
          <SortButtons
            popular={popular}
            onChange={(next) =>
              setParams(next ? { sort: 'popular' } : {}, {
                replace: true,
                preventScrollReset: true,
              })
            }
          />
        </div>
        <WriteButton />
      </div>
      <BoardList popular={popular} />
    </CommunityLayout>
  );
};

export default BoardPage;
