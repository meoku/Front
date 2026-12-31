// 휴대폰에서 쓸 수 없는 관리 화면의 안내
import { css } from '@emotion/react';
import { ReactNode } from 'react';
import { contentCss } from './mobileStyles';

interface PcNoticeProps {
  title: string;
  text: string;
  /** 아래에 두는 버튼 */
  children?: ReactNode;
}

const PcNotice = ({ title, text, children }: PcNoticeProps) => (
  <div
    css={[
      contentCss,
      css`
        padding-top: 56px;
        text-align: center;
        word-break: keep-all;
      `,
    ]}
  >
    <h2
      css={css`
        margin: 0;
        font-size: var(--font_size_18);
        font-weight: var(--font_weight_bold);
        line-height: 1.4;
        color: var(--color_06);
      `}
    >
      {title}
    </h2>
    <p
      css={css`
        margin: 8px 0 0;
        font-size: 15px;
        line-height: 1.5;
        color: var(--color_05);
      `}
    >
      {text}
    </p>
    {children}
  </div>
);

export default PcNotice;
