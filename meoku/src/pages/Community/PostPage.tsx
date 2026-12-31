// SCR-COMMUNITY-0002 글 보기
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { isMobile } from 'react-device-detect';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { deletePost, reportPost, ReportReason } from '../../api/communityApi';
import { ConfirmDialog } from '../../components/community/CommunityDialog';
import CommunityLayout from '../../components/community/CommunityLayout';
import CommentSection from '../../components/community/CommentSection';
import LikeButton from '../../components/community/LikeButton';
import LoginPrompt from '../../components/community/LoginPrompt';
import MoreMenu from '../../components/community/MoreMenu';
import ReportDialog from '../../components/community/ReportDialog';
import {
  buttonCss,
  emptyCss,
  metaCss,
  panelCss,
  themeTagCss,
  toolCss,
} from '../../components/community/communityStyles';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import { isNotFound, useMemberAction, usePost, usePostLike } from '../../hooks/useCommunity';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import { hiddenNotice, postTime, writerName } from '../../utils/postText';
import { useManagedRestaurant } from '../../hooks/useManagedRestaurant';
import { useRestaurant } from '../Restaurant/RestaurantGate';

/** onExpired: 쓰거나 지우거나 좋아요를 누르는 사이에 로그인이 풀렸다 */
const PostView = ({ onExpired }: { onExpired: () => void }) => {
  const { restaurant, notify } = useRestaurant();
  const { addressCode } = restaurant;
  const navigate = useNavigate();
  const { state } = useLocation();
  const queryClient = useQueryClient();
  const { canTry, run, loginNeeded, closeLogin } = useMemberAction();
  const [deleting, setDeleting] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [pending, setPending] = useState(false);
  const postId = Number(useParams().postId);
  const { data: post, error, isPending, refetch } = usePost(addressCode, postId);
  const toggleLike = usePostLike(addressCode, onExpired);
  const missing = !Number.isInteger(postId) || isNotFound(error) || post?.kind === 'SUGGESTION';

  // 로그인을 확인하느라 아직 읽지 않는 동안에도 로딩이 끊기지 않는다
  if (isPending && !missing) return <Loading clickThrough />;
  if (missing) {
    return (
      <div css={panelCss}>
        <p css={emptyCss}>삭제되었거나 볼 수 없는 글이에요</p>
      </div>
    );
  }
  if (!post) return <ErrorNotice onRetry={() => refetch()} />;

  const board = `/restaurants/${addressCode}/board`;
  const remove = async () => {
    setPending(true);
    try {
      await deletePost(addressCode, postId);
      if (state?.fromList) navigate(-1);
      else navigate(board, { replace: true });
      queryClient.invalidateQueries({ queryKey: ['community', addressCode, 'posts'] });
    } catch (err) {
      if (getErrorStatus(err) === 401) onExpired();
      else notify(getErrorMessage(err, '삭제하지 못했어요. 다시 시도해 주세요.'));
      setPending(false);
      setDeleting(false);
    }
  };

  const report = async (reason: ReportReason) => {
    setPending(true);
    try {
      await reportPost(addressCode, postId, reason);
      // ⋯ 안의 [신고 완료]는 접혀 있어 알림으로 알린다
      notify('신고했어요', true);
    } catch (err) {
      if (getErrorStatus(err) === 401) onExpired();
      else notify(getErrorMessage(err, '신고하지 못했어요. 다시 시도해 주세요.'));
    }
    setPending(false);
    setReporting(false);
    // 세 번째 신고면 글이 숨어 볼 수 없게 된다
    refetch();
    queryClient.invalidateQueries({ queryKey: ['community', addressCode, 'posts'] });
  };

  return (
    <>
      <article
        css={[
          panelCss,
          css`
            padding: ${isMobile ? '20px 16px 16px' : '32px 40px 24px'};
          `,
        ]}
      >
        <h1
          css={css`
            font-size: ${isMobile ? 'var(--font_size_18)' : 'var(--font_size_24)'};
            font-weight: var(--font_weight_bold);
            line-height: 1.4;
            color: #000;
          `}
        >
          {post.title}
        </h1>
        <div css={metaCss}>
          <b>{writerName(post.nickname)}</b>
          <span>{postTime(post.createdDate)}</span>
          {post.edited && <span>수정됨</span>}
          {post.mine && (
            <MoreMenu
              items={[
                // 숨겨진 글은 고칠 수 없고 지울 수만 있다
                ...(post.hidden
                  ? []
                  : [
                      {
                        label: '수정',
                        onClick: () =>
                          navigate(`${board}/${postId}/edit`, { state: { fromPost: true } }),
                      },
                    ]),
                { label: '삭제', danger: true, onClick: () => setDeleting(true) },
              ]}
            />
          )}
          {!post.mine && canTry && (
            <MoreMenu
              items={[
                {
                  label: post.reported ? '신고 완료' : '신고하기',
                  disabled: post.reported,
                  onClick: () => run(() => setReporting(true)),
                },
              ]}
            />
          )}
        </div>
        {post.hidden && (
          <p
            css={css`
              margin-top: 12px;
              padding: 12px 14px;
              border-radius: 10px;
              background: var(--background_color_01);
              font-size: var(--font_size_14);
            `}
          >
            {hiddenNotice(post.hidden, '글')}
          </p>
        )}
        <p
          css={css`
            max-width: 820px;
            margin-top: ${isMobile ? 4 : 20}px;
            font-size: var(--font_size_16);
            line-height: 1.75;
            color: #000;
            white-space: pre-line;
          `}
        >
          {post.content}
        </p>
        <LikeButton
          count={post.likeCount}
          liked={post.liked}
          // 숨겨진 내 글은 좋아요를 받지 않는다
          onToggle={canTry && !post.hidden ? () => run(() => toggleLike(post)) : undefined}
          variant="post"
        />
        {reporting && (
          <ReportDialog pending={pending} onCancel={() => setReporting(false)} onReport={report} />
        )}
        {loginNeeded && <LoginPrompt onClose={closeLogin} />}
        {deleting && (
          <ConfirmDialog
            title="글을 삭제할까요?"
            description="댓글도 함께 삭제돼요."
            confirmText="삭제"
            pending={pending}
            onCancel={() => setDeleting(false)}
            onConfirm={remove}
          />
        )}
      </article>
      <CommentSection
        postId={postId}
        count={post.commentCount}
        readOnly={post.hidden !== null}
        onExpired={onExpired}
      />
    </>
  );
};

const PostPage = () => {
  const { restaurant } = useRestaurant();
  const manager = useManagedRestaurant(restaurant.addressCode);
  const navigate = useNavigate();
  const { state } = useLocation();
  // 로그인이 풀리면 글을 비로그인으로 다시 읽어 PostView 가 새로 그려지므로 안내는 여기서 띄운다
  const [expired, setExpired] = useState(false);

  return (
    <CommunityLayout tab="board" bottomBar>
      <div css={toolCss}>
        <button
          type="button"
          // 목록에서 왔으면 뒤로 가서 보던 자리로 돌아간다
          onClick={() =>
            state?.fromList
              ? navigate(-1)
              : navigate(`/restaurants/${restaurant.addressCode}/board`)
          }
          css={[
            buttonCss,
            css`
              padding-left: 10px;
            `,
          ]}
        >
          <ChevronLeft size={18} aria-hidden="true" />
          목록
        </button>
        {manager && <span css={themeTagCss}>{manager.role}</span>}
      </div>
      {/* 관리자는 로그인이 풀려도 글을 다시 읽지 않으므로 열린 답글 칸이 남지 않게 새로 그린다 */}
      <PostView key={manager?.managerId} onExpired={() => setExpired(true)} />
      {expired && <LoginPrompt onClose={() => setExpired(false)} />}
    </CommunityLayout>
  );
};

export default PostPage;
