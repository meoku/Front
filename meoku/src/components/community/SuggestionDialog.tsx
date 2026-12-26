// SCR-COMMUNITY-0005 제안하기 창. 고칠 때도 쓴다. 적던 것은 지켜 두고 닫을 때 묻지 않는다 (REQ-0015)
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { FormEvent, useId, useRef, useState } from 'react';
import { editPost, fetchPost, Post, writePost } from '../../api/communityApi';
import { postKey, useMemberAction, usePost, usePostLike } from '../../hooks/useCommunity';
import { useDraft } from '../../hooks/useDraft';
import { useRestaurant } from '../../pages/Restaurant/RestaurantGate';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import { FieldNote, noteInGapCss, overCss, overText } from '../common/LimitText';
import CommunityDialog, { dialogButtonsCss } from './CommunityDialog';
import LikeButton from './LikeButton';
import {
  buttonCss,
  fieldLabelCss,
  inputCss,
  primaryButtonCss,
  suggestionNameCss,
  suggestionReasonCss,
  textareaCss,
} from './communityStyles';

const MAX_NAME = 20;
const MAX_REASON = 100;

interface SuggestionDialogProps {
  /** 쓰는 사람의 아이디. 적던 것을 사람마다 따로 지킨다 */
  writer: string;
  /** 고칠 제안. 없으면 새 제안 */
  post?: Post;
  onClose: () => void;
  /** 목록에 넣는다. 끝나면 창이 닫힌다 */
  onSaved: (saved: Post) => Promise<void>;
  /** 쓰는 사이에 로그인이 풀렸다 */
  onExpired: () => void;
}

const SuggestionDialog = ({ writer, post, onClose, onSaved, onExpired }: SuggestionDialogProps) => {
  const id = useId();
  const { restaurant, notify } = useRestaurant();
  const { addressCode } = restaurant;
  const queryClient = useQueryClient();
  const { canTry, check } = useMemberAction();
  const toggleLike = usePostLike(addressCode, onExpired);
  const slot = `${writer}:${addressCode}:suggestion:${post?.postId ?? 'new'}`;
  const [name, setName, clearName] = useDraft(`${slot}:name`, post?.title);
  const [reason, setReason, clearReason] = useDraft(`${slot}:reason`, post?.content ?? '');
  const [pending, setPending] = useState(false);
  // 먼저 있던 같은 메뉴의 제안 (BR-COMMUNITY-0012)
  const [sameId, setSameId] = useState<number>();
  const retyping = useRef(false);
  const { data: same } = usePost(addressCode, sameId ?? NaN);
  const nameOver = overText(name.trim(), MAX_NAME);
  const reasonOver = overText(reason.trim(), MAX_REASON);
  const ready = name.trim() !== '' && !nameOver && !reasonOver && !pending;

  /** 고치던 것은 [취소]하면 버린다. 새 제안은 남는다 */
  const cancel = () => {
    if (post) {
      clearName();
      clearReason();
    }
    onClose();
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setPending(true);
    try {
      const text = { title: name.trim(), content: reason.trim() };
      const saved = post
        ? await editPost(addressCode, post.postId, text)
        : await writePost(addressCode, 'SUGGESTION', text);
      clearName();
      clearReason();
      queryClient.setQueryData(postKey(addressCode, saved.postId, writer), saved);
      await onSaved(saved);
      onClose();
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409) {
        const { postId } = error.response.data as { postId: number };
        try {
          await queryClient.fetchQuery({
            queryKey: postKey(addressCode, postId, writer),
            queryFn: () => fetchPost(addressCode, true, postId),
          });
          setSameId(postId);
        } catch {
          notify('이미 제안된 메뉴예요');
        }
      } else if (getErrorStatus(error) === 401) onExpired();
      else notify(getErrorMessage(error, '저장하지 못했어요. 다시 시도해 주세요.'));
      setPending(false);
    }
  };

  if (sameId !== undefined && same) {
    return (
      <CommunityDialog title="이미 제안된 메뉴예요" onClose={onClose}>
        <div
          css={css`
            display: flex;
            align-items: center;
            gap: 16px;
            margin-top: 20px;
            padding: 18px;
            border: var(--border_default);
            border-radius: 12px;
          `}
        >
          <div
            css={css`
              flex: 1;
              min-width: 0;
              overflow-wrap: anywhere;
            `}
          >
            <p css={suggestionNameCss}>{same.title}</p>
            {same.content && <p css={suggestionReasonCss}>{same.content}</p>}
          </div>
          <LikeButton
            name={same.title}
            count={same.likeCount}
            liked={same.liked}
            onToggle={canTry ? () => check() && toggleLike(same) : undefined}
            variant="card"
          />
        </div>
        <div css={dialogButtonsCss}>
          <button
            type="button"
            onClick={() => {
              retyping.current = true;
              setSameId(undefined);
            }}
            css={buttonCss}
          >
            다른 메뉴 적기
          </button>
          <button type="button" onClick={onClose} css={buttonCss}>
            닫기
          </button>
        </div>
      </CommunityDialog>
    );
  }

  return (
    <CommunityDialog
      title={post ? '제안 수정' : '메뉴 제안하기'}
      onClose={() => !pending && onClose()}
    >
      <form
        onSubmit={save}
        css={css`
          margin-top: 20px;
        `}
      >
        <div css={fieldLabelCss}>
          <label htmlFor={`${id}-name`}>먹고 싶은 메뉴</label>
          <span>
            {name.trim().length}/{MAX_NAME}
          </span>
        </div>
        <input
          id={`${id}-name`}
          type="text"
          aria-invalid={Boolean(nameOver)}
          aria-describedby={`${id}-name-note`}
          autoFocus
          // [다른 메뉴 적기]로 돌아오면 겹친 이름을 바로 바꿔 적게 한다
          onFocus={(e) => {
            if (retyping.current) e.target.select();
            retyping.current = false;
          }}
          value={name}
          // Enter 로 덜 쓴 제안이 등록되지 않게 한다
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          onChange={(e) => setName(e.target.value)}
          css={[inputCss, nameOver && overCss]}
        />
        <FieldNote id={`${id}-name-note`} error={nameOver} css={noteInGapCss} />
        <div
          css={[
            fieldLabelCss,
            css`
              margin-top: 24px;
            `,
          ]}
        >
          <label htmlFor={`${id}-reason`}>이유 (선택)</label>
          <span>
            {reason.trim().length}/{MAX_REASON}
          </span>
        </div>
        <textarea
          id={`${id}-reason`}
          aria-invalid={Boolean(reasonOver)}
          aria-describedby={`${id}-reason-note`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          css={[
            textareaCss,
            css`
              height: 96px;
            `,
            reasonOver && overCss,
          ]}
        />
        <FieldNote id={`${id}-reason-note`} error={reasonOver} css={noteInGapCss} />
        <div css={dialogButtonsCss}>
          <button type="button" disabled={pending} onClick={cancel} css={buttonCss}>
            취소
          </button>
          <button type="submit" disabled={!ready} css={[buttonCss, primaryButtonCss]}>
            {post ? '수정' : '제안하기'}
          </button>
        </div>
      </form>
    </CommunityDialog>
  );
};

export default SuggestionDialog;
