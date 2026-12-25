// 관리 화면의 글: 왼쪽 목록, 오른쪽 고른 글. 숨긴 것도 모두 보인다 (BR-COMMUNITY-0006)
import { css } from '@emotion/react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  AdminPost,
  fetchAdminPost,
  fetchAdminPosts,
  setPostHidden,
} from '../../../api/communityAdminApi';
import { getErrorMessage, getErrorStatus } from '../../../utils/apiError';
import { postDay, postTime, writerName } from '../../../utils/postText';
import ErrorNotice from '../../common/ErrorNotice';
import Loading from '../../common/Loading';
import { darkTagCss, emptyCss, metaCss, tagCss } from '../../community/communityStyles';
import AdminButton from '../AdminButton';
import Toast from '../Toast';
import { panelCss } from '../adminStyles';
import AdminComments from './AdminComments';

const listItemCss = css`
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 76px;
  padding: 0 20px;
  border: 0;
  border-bottom: 1px solid var(--color_02);
  background: none;
  font-family: inherit;
  text-align: left;
  color: #000;
  cursor: pointer;
  &:last-child {
    border-bottom: 0;
  }
  &:hover {
    background: var(--background_color_01);
  }
  &[aria-current='true'] {
    background: var(--color_02);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -2px;
  }
  &:disabled {
    background: none;
    color: var(--color_05);
    cursor: default;
  }
`;

interface ListItemProps {
  post: AdminPost;
  selected: boolean;
  onSelect: () => void;
}

const ListItem = ({ post, selected, onSelect }: ListItemProps) => (
  <button
    type="button"
    aria-current={selected}
    disabled={post.locked}
    onClick={onSelect}
    css={listItemCss}
  >
    <span
      css={css`
        display: flex;
        align-items: center;
        gap: 8px;
        height: 24px;
      `}
    >
      <span
        css={css`
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: var(--font_size_16);
          font-weight: ${selected ? 'var(--font_weight_bold)' : 'var(--font_weight_regular)'};
        `}
      >
        {post.locked ? '운영자가 숨긴 글' : post.title}
      </span>
      {post.hiddenBy && !post.locked && <span css={darkTagCss}>숨김</span>}
      {post.restaurantAnswered && <span css={tagCss}>식당 답변</span>}
    </span>
    <span
      css={css`
        display: flex;
        gap: 10px;
        margin-top: 4px;
        font-size: var(--font_size_12);
        line-height: 18px;
        color: var(--color_05);
      `}
    >
      {!post.locked && <span>{writerName(post.nickname)}</span>}
      <span>{postDay(post.createdDate)}</span>
      {!post.locked && <span>좋아요 {post.likeCount}</span>}
      {!post.locked && <span>댓글 {post.commentCount}</span>}
    </span>
  </button>
);

interface PostDetailProps {
  restaurantId: number;
  restaurantName: string;
  writer: string;
  postId: number;
  /** 실패한 이유 */
  notify: (text: string) => void;
}

const PostDetail = ({ restaurantId, restaurantName, postId, notify, writer }: PostDetailProps) => {
  const queryClient = useQueryClient();
  const queryKey = ['adminCommunity', restaurantId, 'post', postId];
  const {
    data: post,
    error,
    refetch,
  } = useQuery({ queryKey, queryFn: () => fetchAdminPost(restaurantId, postId) });
  const [pending, setPending] = useState(false);
  // 그사이 지워졌거나 최고 관리자가 숨겼으면 왼쪽 목록도 다시 읽는다
  const lost = getErrorStatus(error) === 404 || post?.locked === true;
  useEffect(() => {
    if (lost)
      queryClient.invalidateQueries({ queryKey: ['adminCommunity', restaurantId, 'posts'] });
  }, [lost, queryClient, restaurantId]);

  if (getErrorStatus(error) === 404) return <p css={emptyCss}>쓴 사람이 지운 글이에요</p>;
  if (!post) return error ? <ErrorNotice onRetry={() => refetch()} /> : <Loading />;
  // 보는 사이에 최고 관리자가 숨겼다
  if (post.locked) return <p css={emptyCss}>운영자가 숨긴 글이에요</p>;

  const toggle = async () => {
    if (pending) return;
    setPending(true);
    try {
      // 저장하기 전에 읽던 옛 값이 늦게 와서 덮지 않게 한다
      await queryClient.cancelQueries({ queryKey });
      const saved = await setPostHidden(restaurantId, postId, !post.hiddenBy);
      queryClient.setQueryData(queryKey, saved);
    } catch (err) {
      notify(getErrorMessage(err, '저장하지 못했어요. 다시 시도해 주세요.'));
      refetch();
    } finally {
      setPending(false);
      queryClient.invalidateQueries({ queryKey: ['adminCommunity', restaurantId, 'posts'] });
    }
  };

  return (
    <>
      <div
        css={css`
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 4px 10px;
        `}
      >
        <h1
          css={css`
            font-size: var(--font_size_20);
            font-weight: var(--font_weight_bold);
            line-height: 1.4;
            color: ${post.hiddenBy ? 'var(--color_05)' : '#000'};
            overflow-wrap: anywhere;
          `}
        >
          {post.title}
        </h1>
        {post.hiddenBy && <span css={darkTagCss}>숨김</span>}
      </div>
      <div css={metaCss}>
        <b>{writerName(post.nickname)}</b>
        <span>{postTime(post.createdDate)}</span>
        {post.edited && <span>수정됨</span>}
        <span>좋아요 {post.likeCount}</span>
        <AdminButton
          type="button"
          small
          aria-disabled={pending}
          onClick={toggle}
          css={css`
            margin-left: auto;
          `}
        >
          {post.hiddenBy ? '되돌리기' : '숨기기'}
        </AdminButton>
      </div>
      <p
        css={css`
          max-width: 820px;
          margin-top: 12px;
          font-size: var(--font_size_16);
          line-height: 1.75;
          color: ${post.hiddenBy ? 'var(--color_05)' : '#000'};
          white-space: pre-line;
          overflow-wrap: anywhere;
        `}
      >
        {post.content}
      </p>
      <AdminComments
        restaurantId={restaurantId}
        restaurantName={restaurantName}
        writer={writer}
        postId={postId}
        notify={notify}
      />
    </>
  );
};

interface PostManagerProps {
  restaurantId: number;
  restaurantName: string;
  /** 쓰는 관리자의 아이디 */
  writer: string;
}

const PostManager = ({ restaurantId, restaurantName, writer }: PostManagerProps) => {
  const [picked, setPicked] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);
  const {
    data,
    refetch,
    isError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteQuery({
    queryKey: ['adminCommunity', restaurantId, 'posts', 'BOARD'],
    queryFn: ({ pageParam }) => fetchAdminPosts(restaurantId, 'BOARD', pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: ({ items, hasMore }) =>
      hasMore ? items[items.length - 1]?.postId : undefined,
  });

  const posts = data?.pages.flatMap(({ items }) => items);
  // 처음에는 볼 수 있는 첫 글을 연다. 새 글이 올라와도 보던 글이 바뀌지 않게 한 번만 고른다
  const first = posts?.find(({ locked }) => !locked)?.postId;
  useEffect(() => {
    if (first !== undefined) setPicked((prev) => prev ?? first);
  }, [first]);

  return (
    <main
      css={css`
        display: flex;
        align-items: flex-start;
        gap: 20px;
        padding: 28px 40px 56px;
      `}
    >
      {!posts ? (
        isError ? (
          <ErrorNotice onRetry={() => refetch()} />
        ) : (
          <Loading />
        )
      ) : (
        <>
          <section
            aria-label="글 목록"
            css={[
              panelCss,
              css`
                flex: none;
                width: 420px;
                padding: 0;
                overflow: hidden;
              `,
            ]}
          >
            {posts.length === 0 && <p css={emptyCss}>아직 글이 없어요.</p>}
            {posts.map((post) => (
              <ListItem
                key={post.postId}
                post={post}
                selected={post.postId === picked}
                onSelect={() => setPicked(post.postId)}
              />
            ))}
            {hasNextPage && (
              <div
                css={css`
                  display: flex;
                  justify-content: center;
                  padding: 12px;
                `}
              >
                <AdminButton
                  type="button"
                  aria-disabled={isFetchingNextPage}
                  onClick={() => !isFetchingNextPage && fetchNextPage()}
                >
                  {isFetchNextPageError ? '다시 시도' : '더보기'}
                </AdminButton>
              </div>
            )}
            {isFetchingNextPage && <Loading />}
          </section>
          {picked !== null && (
            <section
              aria-label="고른 글"
              css={[
                panelCss,
                css`
                  flex: 1;
                  min-width: 0;
                  padding: 28px 32px;
                `,
              ]}
            >
              <PostDetail
                key={picked}
                restaurantId={restaurantId}
                restaurantName={restaurantName}
                writer={writer}
                postId={picked}
                notify={(text) => setNotice({ id: Date.now(), text })}
              />
            </section>
          )}
        </>
      )}
      {notice && (
        <Toast key={notice.id} onClose={() => setNotice(null)}>
          {notice.text}
        </Toast>
      )}
    </main>
  );
};

export default PostManager;
