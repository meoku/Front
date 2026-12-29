// SCR-COMMUNITY-0005 제안하기 창. 고칠 때도 쓴다. 적던 것은 지켜 두고 닫을 때 묻지 않는다 (REQ-0015)
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { FormEvent, useEffect, useId, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import {
  editPost,
  fetchPost,
  Post,
  ServedMenu,
  SuggestionType,
  writePost,
} from '../../api/communityApi';
import { postKey, useMemberAction, usePost, usePostLike } from '../../hooks/useCommunity';
import { useDraft } from '../../hooks/useDraft';
import { useRestaurant } from '../../pages/Restaurant/RestaurantGate';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import { FieldNote, noteInGapCss, overCss, overText } from '../common/LimitText';
import { mobileOnCss, mobileTabCss, pcOnCss, pcTabCss } from '../restaurant/RestaurantTabs';
import CommunityDialog, { dialogButtonsCss } from './CommunityDialog';
import EncoreLine from './EncoreLine';
import LikeButton from './LikeButton';
import MenuPicker from './MenuPicker';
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

const TYPES: { key: SuggestionType; label: string }[] = [
  { key: 'ENCORE', label: '앵콜 요청' },
  { key: 'NEW_MENU', label: '새 메뉴 제안' },
];

/** 화면 위쪽 탭과 같은 모양. 고른 탭의 주황 선이 회색 선에 겹친다 */
const typesCss = css`
  display: flex;
  gap: ${isMobile ? 22 : 32}px;
  height: ${isMobile ? 45 : 53}px;
  margin: 4px 0 -1px;
  box-shadow: inset 0 -1px 0 var(--color_03);
`;

const typeCss = css`
  position: relative;
  cursor: pointer;
  &:has(:focus-visible) {
    outline: 2px solid var(--color_06);
    outline-offset: 0;
  }
  /* 보이지 않지만 화살표 키로 고를 수 있다 */
  input {
    position: absolute;
    inset: 0;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }
`;

/** 위쪽 탭은 모바일에서 검정이지만 창에서는 테마 색이다 */
const mobileTypeOnCss = css`
  color: var(--color_01);
  box-shadow: inset 0 -2px 0 var(--color_01);
`;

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
  const { canTry, run } = useMemberAction();
  const toggleLike = usePostLike(addressCode, onExpired);
  const slot = `${writer}:${addressCode}:suggestion:${post?.postId ?? 'new'}`;
  // 종류가 없던 때의 제안은 새 메뉴 제안이다
  const oldEncore = post?.suggestionType === 'ENCORE';
  const [type, setType, clearType] = useDraft(
    `${slot}:type`,
    post && !oldEncore ? 'NEW_MENU' : 'ENCORE',
  );
  const encore = type === 'ENCORE';
  const [name, setName, clearName] = useDraft(`${slot}:name`, oldEncore ? '' : post?.title);
  const [word, setWord, clearWord] = useDraft(`${slot}:word`);
  const [menuText, setMenuText, clearMenu] = useDraft(
    `${slot}:menu`,
    oldEncore
      ? JSON.stringify({
          menuItemId: post.menuItemId,
          name: post.title,
          lastServed: post.lastServed,
        })
      : '',
  );
  const menu: ServedMenu | null = menuText ? JSON.parse(menuText) : null;
  const [reason, setReason, clearReason] = useDraft(`${slot}:reason`, post?.content ?? '');
  const [pending, setPending] = useState(false);
  // 먼저 있던 같은 메뉴의 제안 (BR-COMMUNITY-0012)
  const [sameId, setSameId] = useState<number>();
  // 새 메뉴로 적었는데 전에 나온 메뉴 (BR-COMMUNITY-0012)
  const [served, setServed] = useState<ServedMenu>();
  const retyping = useRef(false);
  // 종류를 눌러 바꿀 때는 누른 자리에 초점을 남긴다
  const focusField = useRef(true);
  // 창은 처음 열릴 때 맨 앞의 종류에 초점을 주므로 적는 칸으로 옮긴다
  const fieldId = `${id}-field`;
  useEffect(() => document.getElementById(fieldId)?.focus(), [fieldId]);
  const { data: same } = usePost(addressCode, sameId ?? NaN);
  const nameOver = overText(name.trim(), MAX_NAME);
  const reasonOver = overText(reason.trim(), MAX_REASON);
  const filled = encore ? menu !== null : name.trim() !== '' && !nameOver;
  const ready = filled && !reasonOver && !pending;

  const clear = () =>
    [clearType, clearName, clearWord, clearMenu, clearReason].forEach((clearOne) => clearOne());

  /** 고치던 것은 [취소]하면 버린다. 새 제안은 남는다 */
  const cancel = () => {
    if (post) clear();
    onClose();
  };

  /** 찾는 메뉴가 없었다. 적던 이름을 가져간다 */
  const toNewMenu = () => {
    focusField.current = true;
    setName(word.trim());
    setType('NEW_MENU');
  };

  const changeType = (next: SuggestionType) => {
    focusField.current = false;
    // 앵콜에서 적던 이름은 따라가고, 돌아오면 다시 적은 것이 따라가게 비운다. 직접 적은 이름은 남는다
    if (next === 'NEW_MENU' && !name && !menu) setName(word.trim());
    if (next === 'ENCORE' && name === word.trim()) setName('');
    setType(next);
  };

  /** [다른 메뉴 적기]: 앵콜은 빈 검색 칸, 새 메뉴는 적은 이름을 고른 채로 돌아온다 */
  const retype = () => {
    focusField.current = true;
    retyping.current = !encore;
    setSameId(undefined);
    setServed(undefined);
    if (encore) {
      setMenuText('');
      setWord('');
    }
  };

  /** asked 가 있으면 앵콜로 보낸다 */
  const save = async (asked: ServedMenu | null) => {
    if (pending) return;
    setPending(true);
    try {
      const content = reason.trim();
      const text = asked
        ? {
            title: asked.name,
            content,
            suggestionType: 'ENCORE' as const,
            menuItemId: asked.menuItemId,
          }
        : { title: name.trim(), content, suggestionType: 'NEW_MENU' as const };
      const saved = post
        ? await editPost(addressCode, post.postId, text)
        : await writePost(addressCode, 'SUGGESTION', text);
      clear();
      queryClient.setQueryData(postKey(addressCode, saved.postId, writer), saved);
      await onSaved(saved);
      onClose();
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409) {
        const { postId, servedMenu } = error.response.data as {
          postId: number;
          servedMenu: ServedMenu | null;
        };
        setServed(servedMenu ?? undefined);
        if (servedMenu) {
          setPending(false);
          return;
        }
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
            onToggle={canTry ? () => run(() => toggleLike(same)) : undefined}
            variant="card"
          />
        </div>
        <div data-bottom-bar css={dialogButtonsCss}>
          <button type="button" onClick={retype} css={buttonCss}>
            다른 메뉴 적기
          </button>
          <button type="button" onClick={onClose} css={buttonCss}>
            닫기
          </button>
        </div>
      </CommunityDialog>
    );
  }

  if (served) {
    return (
      <CommunityDialog title="전에 나온 메뉴예요" pending={pending} onClose={onClose}>
        <div
          css={css`
            margin-top: 20px;
            overflow-wrap: anywhere;
          `}
        >
          <p css={suggestionNameCss}>{served.name}</p>
          <EncoreLine served={served.lastServed} />
        </div>
        <div data-bottom-bar css={dialogButtonsCss}>
          <button type="button" disabled={pending} onClick={retype} css={buttonCss}>
            다른 메뉴 적기
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => save(served)}
            css={[buttonCss, primaryButtonCss]}
          >
            앵콜로 요청
          </button>
        </div>
      </CommunityDialog>
    );
  }

  const tabCss = isMobile ? mobileTabCss : pcTabCss;
  const onCss = isMobile ? [mobileOnCss, mobileTypeOnCss] : pcOnCss;
  return (
    <CommunityDialog
      title={post ? '제안 수정' : '메뉴 제안하기'}
      pending={pending}
      onClose={onClose}
    >
      <div role="radiogroup" aria-label="제안 종류" css={typesCss}>
        {TYPES.map(({ key, label }) => (
          <label key={key} css={[tabCss, typeCss, type === key && onCss]}>
            <input
              type="radio"
              name={`${id}-type`}
              checked={type === key}
              onChange={() => changeType(key)}
            />
            {label}
          </label>
        ))}
      </div>
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (ready) save(encore ? menu : null);
        }}
        css={css`
          margin-top: 20px;
        `}
      >
        {encore ? (
          <>
            <div css={fieldLabelCss}>
              <label id={`${id}-menu`} htmlFor={fieldId}>
                다시 나왔으면 하는 메뉴
              </label>
            </div>
            <MenuPicker
              id={fieldId}
              labelId={`${id}-menu`}
              addressCode={addressCode}
              picked={menu}
              word={word}
              autoFocus={focusField.current}
              onWord={setWord}
              onPick={(picked) => setMenuText(JSON.stringify(picked))}
              onClear={() => {
                focusField.current = true;
                setMenuText('');
                setWord('');
              }}
              onNewMenu={toNewMenu}
            />
          </>
        ) : (
          <>
            <div css={fieldLabelCss}>
              <label htmlFor={fieldId}>먹고 싶은 메뉴</label>
              {!nameOver && (
                <span>
                  {name.trim().length}/{MAX_NAME}
                </span>
              )}
            </div>
            <input
              id={fieldId}
              type="text"
              autoComplete="off"
              aria-invalid={Boolean(nameOver)}
              aria-describedby={`${id}-name-note`}
              autoFocus={focusField.current}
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
          </>
        )}
        <div
          css={[
            fieldLabelCss,
            css`
              margin-top: 24px;
            `,
          ]}
        >
          <label htmlFor={`${id}-reason`}>이유 (선택)</label>
          {!reasonOver && (
            <span>
              {reason.trim().length}/{MAX_REASON}
            </span>
          )}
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
        <div data-bottom-bar css={dialogButtonsCss}>
          {/* 모바일의 새 제안은 X로 닫는다 */}
          {(post || !isMobile) && (
            <button type="button" disabled={pending} onClick={cancel} css={buttonCss}>
              취소
            </button>
          )}
          <button type="submit" disabled={!ready} css={[buttonCss, primaryButtonCss]}>
            {post ? '수정' : '제안하기'}
          </button>
        </div>
      </form>
    </CommunityDialog>
  );
};

export default SuggestionDialog;
