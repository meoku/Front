// 글자 수 제한 안내. maxLength 로 막으면 붙여 넣은 글이 말없이 잘리므로, 넘게 두고 칸 아래에 알린 뒤 저장을 막는다
import { css } from '@emotion/react';
import { ERROR, msgCss } from '../admin/adminStyles';

/** 넘었으면 안내 문장, 아니면 undefined */
export const overText = (value: string, max: number) =>
  value.length > max
    ? `${max.toLocaleString()}자까지 쓸 수 있어요. ${(value.length - max).toLocaleString()}자를 줄여 주세요.`
    : undefined;

/** 넘은 칸의 빨간 테두리 */
export const overCss = css`
  border-color: ${ERROR};
  &:focus-visible {
    outline-color: ${ERROR};
  }
`;

interface FieldNoteProps {
  id?: string;
  error?: string;
  /** 오류가 없을 때 보이는 안내 */
  hint?: string;
  className?: string;
}

/** 칸 바로 아래 한 줄. 글자가 없어도 자리를 차지한다 (BR-UX-0002) */
export const FieldNote = ({ id, error, hint, className }: FieldNoteProps) => (
  <p id={id} css={msgCss(error ? 'err' : undefined)} className={className}>
    {error ?? hint}
  </p>
);

/** 아래 여백 안에 들어가 상자 크기를 바꾸지 않는다 */
export const noteInGapCss = css`
  margin: 2px 0 -22px;
  padding: 0 14px;
`;

/** 칸이 차 가면 보이는 글자 수. 넘으면 빨강 */
export const NearCount = ({ value, max }: { value: string; max: number }) =>
  value.length >= max * 0.9 ? (
    <span
      css={css`
        align-self: center;
        font-size: var(--font_size_12);
        font-variant-numeric: tabular-nums;
        color: ${value.length > max ? ERROR : 'var(--color_05)'};
      `}
    >
      {value.length}/{max}
    </span>
  ) : null;
