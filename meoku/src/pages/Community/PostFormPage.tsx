// SCR-COMMUNITY-0003 글쓰기와 고치기
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useId, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { editPost, Post, writePost } from '../../api/communityApi';
import { ConfirmDialog } from '../../components/community/CommunityDialog';
import CommunityLayout from '../../components/community/CommunityLayout';
import LoginPrompt from '../../components/community/LoginPrompt';
import {
  buttonCss,
  inputCss,
  panelCss,
  primaryButtonCss,
  textareaCss,
  toolCss,
} from '../../components/community/communityStyles';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import { isNotFound, useMemberAction, usePost } from '../../hooks/useCommunity';
import { useDraft } from '../../hooks/useDraft';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { useMember } from '../../hooks/useMember';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import { useRestaurant } from '../Restaurant/RestaurantGate';

const MAX_TITLE = 40;
const MAX_CONTENT = 1000;

/** 칸 이름과 글자 수. 글자 수는 이름에 섞이지 않게 label 밖에 둔다 */
const labelCss = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 20px;
  margin-bottom: 8px;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  line-height: 20px;
  color: var(--color_06);
  span {
    font-size: var(--font_size_12);
    font-weight: var(--font_weight_regular);
    font-variant-numeric: tabular-nums;
    color: var(--color_05);
  }
`;

interface PostFormProps {
  /** 쓰는 사람의 아이디. 쓰던 글을 사람마다 따로 지킨다 */
  writer: string;
  /** 고칠 글. 없으면 새 글 */
  post?: Post;
}

const PostForm = ({ writer, post }: PostFormProps) => {
  const id = useId();
  const { restaurant, notify } = useRestaurant();
  const { addressCode } = restaurant;
  const navigate = useNavigate();
  const { state } = useLocation();
  const queryClient = useQueryClient();
  const { status } = useMember();
  const slot = `${writer}:${addressCode}:${post?.postId ?? 'new'}`;
  const [title, setTitle, clearTitle] = useDraft(`${slot}:title`, post?.title);
  const [content, setContent, clearContent] = useDraft(`${slot}:content`, post?.content ?? '');
  const [pending, setPending] = useState(false);
  const [loginNeeded, setLoginNeeded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [savedId, setSavedId] = useState<number | null>(null);
  const changed = title !== (post?.title ?? '') || content !== (post?.content ?? '');
  const ready = title.trim() !== '' && content.trim() !== '' && !pending;
  // 쓰던 글은 useDraft 가 지키므로 새로고침은 막지 않는다
  const blocker = useLeaveGuard(changed && savedId === null, { warnUnload: false });
  const clear = () => {
    clearTitle();
    clearContent();
  };

  // 떠나기 막기가 풀린 다음에 옮긴다
  useEffect(() => {
    if (savedId === null) return;
    if (post && state?.fromPost) navigate(-1);
    else {
      navigate(`/restaurants/${addressCode}/board/${savedId}`, {
        replace: true,
        state: { fromList: state?.fromList },
      });
    }
  }, [savedId]);

  // 401 이 아닌 답으로 로그인이 풀려도 로그인 안내를 띄운다
  useEffect(() => {
    if (failed && status === 'guest') setLoginNeeded(true);
  }, [failed, status]);

  const leave = () => {
    if (state?.fromPost || state?.fromList) navigate(-1);
    else {
      navigate(`/restaurants/${addressCode}/board${post ? `/${post.postId}` : ''}`, {
        replace: true,
      });
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    if (status === 'guest') {
      setLoginNeeded(true);
      return;
    }
    setPending(true);
    try {
      const text = { title: title.trim(), content: content.trim() };
      const saved = post
        ? await editPost(addressCode, post.postId, text)
        : await writePost(addressCode, 'BOARD', text);
      clear();
      queryClient.setQueryData(['community', addressCode, 'post', saved.postId, writer], saved);
      queryClient.invalidateQueries({ queryKey: ['community', addressCode, 'posts'] });
      notify(post ? '수정했어요' : '등록했어요', true);
      setSavedId(saved.postId);
    } catch (error) {
      setPending(false);
      // 쓰는 사이에 로그인이 풀렸다. 적은 내용은 그대로 두고 로그인하게 한다
      if (getErrorStatus(error) === 401) setLoginNeeded(true);
      else {
        setFailed(true);
        notify(getErrorMessage(error, '저장하지 못했어요. 다시 시도해 주세요.'));
      }
    }
  };

  const buttons = (
    <>
      <button type="button" onClick={leave} css={buttonCss}>
        취소
      </button>
      <button type="submit" disabled={!ready} css={[buttonCss, primaryButtonCss]}>
        {post ? '수정' : '등록'}
      </button>
    </>
  );

  return (
    <>
      <form onSubmit={save}>
        {/* 모바일은 키보드에 가려지지 않게 버튼이 맨 위에 있다 */}
        {isMobile && <div css={toolCss}>{buttons}</div>}
        <div
          css={[
            panelCss,
            css`
              padding: ${isMobile ? '18px 16px' : '32px 40px'};
            `,
          ]}
        >
          <div css={labelCss}>
            <label htmlFor={`${id}-title`}>제목</label>
            <span>
              {title.length}/{MAX_TITLE}
            </span>
          </div>
          <input
            id={`${id}-title`}
            type="text"
            maxLength={MAX_TITLE}
            value={title}
            // Enter 로 덜 쓴 글이 등록되지 않게 한다
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            onChange={(e) => setTitle(e.target.value)}
            css={inputCss}
          />
          <div
            css={[
              labelCss,
              css`
                margin-top: 24px;
              `,
            ]}
          >
            <label htmlFor={`${id}-content`}>내용</label>
            <span>{content.length.toLocaleString()}/1,000</span>
          </div>
          <textarea
            id={`${id}-content`}
            maxLength={MAX_CONTENT}
            placeholder="이름·연락처는 쓰지 마세요"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            css={[
              textareaCss,
              css`
                height: ${isMobile ? 360 : 320}px;
                line-height: 1.7;
              `,
            ]}
          />
          {!isMobile && (
            <div
              css={css`
                display: flex;
                justify-content: flex-end;
                gap: 8px;
                margin-top: 20px;
              `}
            >
              {buttons}
            </div>
          )}
        </div>
      </form>
      {loginNeeded && <LoginPrompt replace onClose={() => setLoginNeeded(false)} />}
      {blocker.state === 'blocked' && (
        <ConfirmDialog
          title="쓰던 글이 사라져요"
          description="저장하지 않고 나갈까요?"
          cancelText="계속 쓰기"
          confirmText="나가기"
          onCancel={() => blocker.reset()}
          onConfirm={() => {
            clear();
            blocker.proceed();
          }}
        />
      )}
    </>
  );
};

/** 고칠 글을 불러온 뒤 칸을 채운다 */
const EditForm = ({ writer, postId }: { writer: string; postId: number }) => {
  const { addressCode } = useRestaurant().restaurant;
  const { data: post, error, isLoading, refetch } = usePost(addressCode, postId);
  // 쓰는 동안 로그인이 풀리거나 다시 불러와도 처음 연 글로 이어 쓴다
  const [opened, setOpened] = useState<Post | null>(null);
  useEffect(() => {
    if (post && !opened) setOpened(post);
  }, [post, opened]);

  if (opened) {
    if (!opened.mine || opened.hidden) {
      return <Navigate to={`/restaurants/${addressCode}/board/${postId}`} replace />;
    }
    return <PostForm writer={writer} post={opened} />;
  }
  if (isLoading || post) return <Loading />;
  if (!Number.isInteger(postId) || isNotFound(error)) {
    // 글 보기가 안내와 [목록]을 보인다
    return <Navigate to={`/restaurants/${addressCode}/board/${postId}`} replace />;
  }
  return <ErrorNotice onRetry={() => refetch()} />;
};

const FormGate = () => {
  const { postId } = useParams();
  const { addressCode } = useRestaurant().restaurant;
  const board = `/restaurants/${addressCode}/board`;
  const navigate = useNavigate();
  const { status, me, isMyRestaurant } = useMember();
  const { canTry } = useMemberAction();
  // 쓰는 동안 로그인이 풀려도 누가 쓰던 글인지 기억한다
  const [writer, setWriter] = useState<string | null>(null);
  useEffect(() => {
    if (status === 'member' && me) setWriter(me.id);
  }, [status, me]);

  if (status === 'loading') return <Loading />;
  // 다른 계정으로 바뀌면 새로 그린다
  if (writer) {
    // 내 식당이 아니어도 전에 쓴 글은 고칠 수 있다 (BR-COMMUNITY-0010)
    if (postId !== undefined) {
      return <EditForm key={writer} writer={writer} postId={Number(postId)} />;
    }
    if (status === 'guest' || isMyRestaurant(addressCode)) {
      return <PostForm key={writer} writer={writer} />;
    }
  }
  if (status === 'member' && !writer) return <Loading />;
  if (status === 'guest' && canTry) {
    return <LoginPrompt replace onClose={() => navigate(board, { replace: true })} />;
  }
  return <Navigate to={board} replace />;
};

const PostFormPage = () => (
  <CommunityLayout tab="board">
    <FormGate />
  </CommunityLayout>
);

export default PostFormPage;
