// 임시 비밀번호를 한 번만 보여주는 패널. 값은 이 패널이 열려 있는 동안 부모 상태에만 있고,
// [확인했어요]로 닫으면 지운다. 저장소·로그·조회 캐시에 남기지 않는다.
import { css } from '@emotion/react';
import { useState } from 'react';
import AdminButton from './AdminButton';
import { codeCss, fieldCss, hintCss, panelCss } from './adminStyles';

export interface OneTimeSecret {
  title: string;
  address?: string;
  managerId: string;
  temporaryPassword: string;
}

interface TemporaryPasswordProps {
  secret: OneTimeSecret;
  onClose: () => void;
}

const TemporaryPassword = ({ secret, onClose }: TemporaryPasswordProps) => {
  const [copied, setCopied] = useState(false);
  return (
    <section
      aria-labelledby="one-time-title"
      css={[
        panelCss,
        css`
          display: flex;
          flex-direction: column;
          gap: var(--space_4);
        `,
      ]}
    >
      <h2
        id="one-time-title"
        css={css`
          margin: 0;
          font-size: var(--font_size_18);
          font-weight: var(--font_weight_bold);
          color: var(--color_06);
        `}
      >
        {secret.title}
      </h2>
      <p
        css={[
          hintCss,
          css`
            margin: 0;
            font-size: 15px;
          `,
        ]}
      >
        아래 아이디와 임시 비밀번호를 식당 관리자에게 전해 주세요.{' '}
        <b>이 창을 닫으면 비밀번호를 다시 볼 수 없어요.</b>
      </p>
      {secret.address && (
        <div css={fieldCss}>
          <label>주소</label>
          <p css={codeCss}>{secret.address}</p>
        </div>
      )}
      <div css={fieldCss}>
        <label>아이디</label>
        <p css={codeCss}>{secret.managerId}</p>
      </div>
      <div css={fieldCss}>
        <label>임시 비밀번호</label>
        <div
          css={css`
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: var(--space_3);
            height: 56px;
            padding: 0 8px 0 18px;
            border-radius: 12px;
            background: var(--color_06);
            color: var(--background_color_02);
          `}
        >
          <b
            css={css`
              font-family: ui-monospace, 'SFMono-Regular', Consolas, monospace;
              font-size: 20px;
              letter-spacing: 1px;
            `}
          >
            {secret.temporaryPassword}
          </b>
          <AdminButton
            type="button"
            small
            onClick={() =>
              navigator.clipboard
                .writeText(secret.temporaryPassword)
                .then(() => setCopied(true))
                .catch(() => setCopied(false))
            }
          >
            복사
          </AdminButton>
        </div>
        <p role="status" css={hintCss}>
          {copied ? '복사했어요.' : '첫 로그인 때 새 비밀번호로 바꿔야 쓸 수 있어요.'}
        </p>
      </div>
      <AdminButton
        type="button"
        primary
        onClick={onClose}
        css={css`
          align-self: flex-end;
        `}
      >
        확인했어요
      </AdminButton>
    </section>
  );
};

export default TemporaryPassword;
