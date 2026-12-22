// 임시 비밀번호를 한 번만 보여주는 창. 값은 이 창이 열려 있는 동안 부모 상태에만 있고,
// [전달했어요]로 닫으면 지운다. 저장소·로그·조회 캐시에 남기지 않는다.
import { css } from '@emotion/react';
import { Copy } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import AdminButton from './AdminButton';
import { dialogCss, dialogTitleCss } from './AdminDialog';

export interface OneTimeSecret {
  title: string;
  managerId: string;
  temporaryPassword: string;
}

interface TemporaryPasswordProps {
  secret: OneTimeSecret;
  /** 비공개 식당이면 공개하는 방법을 같이 알린다 */
  isPrivate: boolean;
  onClose: () => void;
}

const rowCss = css`
  display: flex;
  align-items: center;
  gap: var(--space_4);
  height: 48px;
  & > span {
    flex: none;
    width: 104px;
    font-size: var(--font_size_14);
  }
  & > b {
    flex: 1;
    overflow: hidden;
    font-family: ui-monospace, 'SFMono-Regular', Consolas, monospace;
    font-weight: var(--font_weight_regular);
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color_06);
  }
`;

const TemporaryPassword = ({ secret, isPrivate, onClose }: TemporaryPasswordProps) => {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState('');

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      // 실수로 닫혀 비밀번호를 잃지 않게 한다. cancel 만 막으면 Esc 를 두 번 누를 때 닫힌다
      onKeyDown={(e) => e.key === 'Escape' && e.preventDefault()}
      onCancel={(e) => e.preventDefault()}
      css={dialogCss}
    >
      <h2 id={`${id}-title`} css={dialogTitleCss}>
        {secret.title}
      </h2>
      <p
        css={css`
          margin: 6px 0 14px;
        `}
      >
        아이디와 임시 비밀번호를 식당에 전해 주세요.
      </p>
      <div css={rowCss}>
        <span>아이디</span>
        <b>{secret.managerId}</b>
      </div>
      <div css={rowCss}>
        <span>임시 비밀번호</span>
        <b>{secret.temporaryPassword}</b>
        {/* 버튼 글자만 바뀌고 폭은 그대로다 */}
        <AdminButton
          type="button"
          small
          onClick={() =>
            navigator.clipboard
              .writeText(secret.temporaryPassword)
              .then(() => setCopied('복사했어요'))
              .catch(() => setCopied('복사 못 함'))
          }
          css={css`
            min-width: 100px;
          `}
        >
          <Copy size={16} aria-hidden="true" />
          <span aria-live="polite">{copied || '복사'}</span>
        </AdminButton>
      </div>
      <p
        css={css`
          margin: 14px 0 20px;
          font-size: var(--font_size_14);
          line-height: 22px;
          color: var(--color_06);
          word-break: keep-all;
          b {
            font-weight: var(--font_weight_bold);
          }
        `}
      >
        이 창을 닫으면 비밀번호를 다시 볼 수 없어요.
        {isPrivate && (
          <>
            <br />
            <b>지금은 비공개라 이용자가 검색할 수 없어요.</b> 식당에서 템플릿과 메뉴를 올린 뒤
            [공개하기]를 눌러 주세요.
          </>
        )}
      </p>
      <div
        css={css`
          display: flex;
          justify-content: flex-end;
        `}
      >
        <AdminButton type="button" dark onClick={onClose}>
          전달했어요
        </AdminButton>
      </div>
    </dialog>
  );
};

export default TemporaryPassword;
