import { css } from '@emotion/react';
import { FormEvent, useId, useLayoutEffect, useRef, useState } from 'react';
import { withdraw } from '../../api/authApi';
import AdminButton from '../../components/admin/AdminButton';
import { dialogCss, dialogTitleCss } from '../../components/admin/AdminDialog';
import { fieldCss, inputCss, msgCss } from '../../components/admin/adminStyles';
import PasswordInput from '../../components/common/PasswordInput';
import { getErrorStatus } from '../../utils/apiError';

interface WithdrawDialogProps {
  /** 아이디 회원은 비밀번호를 한 번 더 확인한다 */
  needsPassword: boolean;
  onClose: () => void;
  onDone: () => void;
}

/** 탈퇴 확인 창 (BR-AUTH-0020). 쓴 글 안내 문단은 이용자 게시판(R-0141)을 내보낼 때 넣는다 */
const WithdrawDialog = ({ needsPassword, onClose, onDone }: WithdrawDialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if (needsPassword && !password) return setError('비밀번호를 적어 주세요.');
    setPending(true);
    try {
      await withdraw(needsPassword ? password : undefined);
      onDone();
    } catch (err) {
      setError(
        getErrorStatus(err) === 400
          ? '비밀번호가 맞지 않아요.'
          : '지금 탈퇴할 수 없어요. 잠시 후 다시 시도해 주세요.',
      );
      setPending(false);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onClose();
      }}
      css={dialogCss}
    >
      <form onSubmit={submit} noValidate>
        <h2 id={`${id}-title`} css={dialogTitleCss}>
          탈퇴할까요?
        </h2>
        <p
          id={`${id}-description`}
          css={css`
            margin: 6px 0 16px;
            line-height: 1.5;
            word-break: keep-all;
          `}
        >
          탈퇴하면 회원 정보가 바로 지워지고 되돌릴 수 없어요.
        </p>
        <div css={fieldCss}>
          {needsPassword && (
            <>
              <label htmlFor={`${id}-password`}>비밀번호</label>
              <PasswordInput
                id={`${id}-password`}
                label="비밀번호"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                aria-describedby={`${id}-error`}
                css={inputCss(error ? 'err' : undefined)}
              />
            </>
          )}
          <p id={`${id}-error`} role="alert" css={msgCss('err')}>
            {error}
          </p>
        </div>
        <div
          css={css`
            display: flex;
            justify-content: flex-end;
            gap: var(--space_2);
            margin-top: 10px;
          `}
        >
          <AdminButton type="button" aria-disabled={pending} onClick={() => !pending && onClose()}>
            취소
          </AdminButton>
          <AdminButton type="submit" dark danger aria-disabled={pending}>
            {pending ? '탈퇴하는 중...' : '탈퇴하기'}
          </AdminButton>
        </div>
      </form>
    </dialog>
  );
};

export default WithdrawDialog;
