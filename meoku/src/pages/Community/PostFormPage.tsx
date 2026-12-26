// SCR-COMMUNITY-0003 글쓰기와 고치기
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { FormEvent, useEffect, useId, useState } from 'react';
import { flushSync } from 'react-dom';
import { isMobile } from 'react-device-detect';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { logout } from '../../api/authApi';
import { editPost, Post, writePost } from '../../api/communityApi';
import CommunityLayout from '../../components/community/CommunityLayout';
import LoginPrompt from '../../components/community/LoginPrompt';
import {
  buttonCss,
  fieldLabelCss,
  inputCss,
  panelCss,
  primaryButtonCss,
  textareaCss,
  toolCss,
} from '../../components/community/communityStyles';
import ErrorNotice from '../../components/common/ErrorNotice';
import { FieldNote, noteInGapCss, overCss, overText } from '../../components/common/LimitText';
import Loading from '../../components/common/Loading';
import { isNotFound, useMemberAction, usePost } from '../../hooks/useCommunity';
import { useDraft } from '../../hooks/useDraft';
import { useMember } from '../../hooks/useMember';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import { rememberReturnTo } from '../../utils/returnTo';
import { useRestaurant } from '../Restaurant/RestaurantGate';

const MAX_TITLE = 40;
const MAX_CONTENT = 1000;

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
  const titleOver = overText(title.trim(), MAX_TITLE);
  const contentOver = overText(content.trim(), MAX_CONTENT);
  const ready =
    title.trim() !== '' && content.trim() !== '' && !titleOver && !contentOver && !pending;

  // 401 이 아닌 답으로 로그인이 풀려도 로그인 안내를 띄운다
  useEffect(() => {
    if (failed && status === 'guest') setLoginNeeded(true);
  }, [failed, status]);

  // 적던 글은 useDraft 가 지키므로 묻지 않고 나간다. 다시 오면 이어 쓴다
  const leave = () => {
    if (state?.fromPost || state?.fromList) navigate(-1);
    else {
      navigate(`/restaurants/${addressCode}/board${post ? `/${post.postId}` : ''}`, {
        replace: true,
      });
    }
  };

  /** 고치던 것은 [취소]하면 버린다. 뒤로 가기와 새로고침은 지켜 둔다. 새 글은 [취소]해도 남는다 */
  const cancel = () => {
    if (post) {
      clearTitle();
      clearContent();
    }
    leave();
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
      clearTitle();
      clearContent();
      queryClient.setQueryData(['community', addressCode, 'post', saved.postId, writer], saved);
      queryClient.invalidateQueries({ queryKey: ['community', addressCode, 'posts'] });
      if (post && state?.fromPost) navigate(-1);
      else {
        navigate(`/restaurants/${addressCode}/board/${saved.postId}`, {
          replace: true,
          state: { fromList: state?.fromList },
        });
      }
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
      <button type="button" onClick={cancel} css={buttonCss}>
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
              padding: ${isMobile ? '18px 16px 28px' : '32px 40px'};
            `,
          ]}
        >
          <div css={fieldLabelCss}>
            <label htmlFor={`${id}-title`}>제목</label>
            <span>
              {title.trim().length}/{MAX_TITLE}
            </span>
          </div>
          <input
            id={`${id}-title`}
            type="text"
            aria-invalid={Boolean(titleOver)}
            aria-describedby={`${id}-title-note`}
            value={title}
            // Enter 로 덜 쓴 글이 등록되지 않게 한다
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            onChange={(e) => setTitle(e.target.value)}
            css={[inputCss, titleOver && overCss]}
          />
          <FieldNote id={`${id}-title-note`} error={titleOver} css={noteInGapCss} />
          <div
            css={[
              fieldLabelCss,
              css`
                margin-top: 24px;
              `,
            ]}
          >
            <label htmlFor={`${id}-content`}>내용</label>
            <span>{content.trim().length.toLocaleString()}/1,000</span>
          </div>
          <textarea
            id={`${id}-content`}
            aria-invalid={Boolean(contentOver)}
            aria-describedby={`${id}-content-note`}
            placeholder="이름·연락처는 쓰지 마세요"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            css={[
              textareaCss,
              css`
                height: ${isMobile ? 360 : 320}px;
                line-height: 1.7;
              `,
              contentOver && overCss,
            ]}
          />
          <FieldNote id={`${id}-content-note`} error={contentOver} css={noteInGapCss} />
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
    </>
  );
};

/** 고칠 글을 불러온 뒤 칸을 채운다 */
const EditForm = ({ writer, postId }: { writer: string; postId: number }) => {
  const { addressCode } = useRestaurant().restaurant;
  const { data: post, error, isPending, refetch } = usePost(addressCode, postId);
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
  if (!Number.isInteger(postId) || isNotFound(error)) {
    // 글 보기가 안내와 [목록]을 보인다
    return <Navigate to={`/restaurants/${addressCode}/board/${postId}`} replace />;
  }
  if (isPending || post) return <Loading />;
  return <ErrorNotice onRetry={() => refetch()} />;
};

/** 비로그인이 글쓰기에 오면 바로 로그인 화면으로. 로그인하면 이 화면으로 돌아온다 */
const ToLogin = () => {
  const navigate = useNavigate();
  useEffect(() => {
    rememberReturnTo();
    navigate('/login', { replace: true });
  }, [navigate]);
  return null;
};

/** 내 식당이 없으면 여기서 고르고 이어 쓴다. 그만두면 게시판으로 */
const PickFirst = ({ board }: { board: string }) => {
  const { pickRestaurant } = useRestaurant();
  const navigate = useNavigate();
  useEffect(() => pickRestaurant(undefined, () => navigate(board, { replace: true })), []);
  return null;
};

const FormGate = () => {
  const { postId } = useParams();
  const { addressCode } = useRestaurant().restaurant;
  const board = `/restaurants/${addressCode}/board`;
  const { status, me, isMyRestaurant } = useMember();
  const { canTry, noRestaurant } = useMemberAction();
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
      return <EditForm key={`${writer}:${postId}`} writer={writer} postId={Number(postId)} />;
    }
    if (status === 'guest' || isMyRestaurant(addressCode)) {
      return <PostForm key={writer} writer={writer} />;
    }
  }
  if (status === 'member' && !writer) return <Loading />;
  if (status === 'guest' && canTry) {
    return <ToLogin />;
  }
  if (noRestaurant && postId === undefined) return <PickFirst board={board} />;
  return <Navigate to={board} replace />;
};

const PostFormPage = () => {
  const { addressCode } = useRestaurant().restaurant;
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);

  // 직접 로그아웃하면 쓰던 글을 화면에서도 치운다. 로그인이 저절로 풀린 때는 이어 쓰게 남긴다
  const leave = () => {
    flushSync(() => setLeaving(true));
    navigate(`/restaurants/${addressCode}/board`, { replace: true });
    logout();
  };

  return (
    <CommunityLayout tab="board" onLogout={leave}>
      {!leaving && <FormGate />}
    </CommunityLayout>
  );
};

export default PostFormPage;
