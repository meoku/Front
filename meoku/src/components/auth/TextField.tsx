import { css } from '@emotion/react';
import { Eye, EyeOff } from 'lucide-react';
import { InputHTMLAttributes, ReactNode, useId, useState } from 'react';
import { ERROR, msgCss } from '../admin/adminStyles';
import { inputRowCss } from './authStyles';

/** 칸의 높이. 칸 옆 버튼도 같은 높이로 맞춘다 */
export const FIELD_HEIGHT = 56;

/** 떠오른 이름: 칸 안 위쪽의 작은 글자 */
export const floatedCss = css`
  top: 8px;
  font-size: var(--font_size_12);
  line-height: 16px;
  color: var(--color_05);
`;

export const boxCss = (error: boolean) => css`
  box-sizing: border-box;
  width: 100%;
  height: ${FIELD_HEIGHT}px;
  padding: 24px var(--space_4) 6px;
  border: 1px solid ${error ? ERROR : 'var(--color_03)'};
  border-radius: var(--radius_mobile);
  background: var(--background_color_02);
  font-family: inherit;
  font-size: var(--font_size_16);
  line-height: 24px;
  color: #000;
  &[readonly],
  &:disabled {
    background: var(--color_02);
  }
  &:focus-visible {
    outline: 2px solid ${error ? ERROR : 'var(--color_06)'};
    outline-offset: -1px;
  }
`;

export const labelCss = css`
  position: absolute;
  top: 16px;
  left: 17px;
  max-width: calc(100% - 34px);
  overflow: hidden;
  font-size: var(--font_size_16);
  line-height: 24px;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color_04);
  pointer-events: none;
`;

export const iconButtonCss = css`
  position: absolute;
  top: 6px;
  right: 3px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--color_05);
  cursor: pointer;
`;

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  /** 비어 있을 때는 칸 안에, 누르거나 적으면 칸 안 위쪽에 작게 올라가 남는다 */
  label: string;
  /** 조건 안내. 알릴 것(message)이 없는 동안 칸 아래에 보인다 */
  hint?: string;
  message?: ReactNode;
  /** 칸 아래 안내 줄을 두지 않는다. 안내를 다른 곳에 보이는 화면만 */
  noMessage?: boolean;
  state?: 'err' | 'good';
  /** 칸 옆의 버튼. 안내 글은 둘 아래에 이어진다 */
  beside?: ReactNode;
  /** 칸 안 오른쪽의 버튼. 비밀번호 칸은 보기 버튼이 저절로 붙는다 */
  icon?: ReactNode;
}

/** 이용자 화면의 글자 입력 칸. 어떤 상태든 높이가 같다 */
const TextField = ({
  label,
  hint,
  message,
  noMessage = false,
  state,
  beside,
  icon,
  type = 'text',
  ...inputProps
}: TextFieldProps) => {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const VisibleIcon = visible ? EyeOff : Eye;

  return (
    <div>
      <div css={inputRowCss}>
        <div
          css={css`
            position: relative;
            flex: 1;
            min-width: 0;
          `}
        >
          <input
            id={id}
            aria-invalid={state === 'err'}
            aria-describedby={noMessage ? undefined : `${id}-msg`}
            spellCheck={false}
            autoCapitalize="none"
            {...inputProps}
            type={visible ? 'text' : type}
            // 이름이 올라갈지는 빈칸인지로 정한다(:placeholder-shown)
            placeholder=" "
            css={[
              boxCss(state === 'err'),
              css`
                ${(icon || isPassword) && 'padding-right: 54px;'}
                &::-ms-reveal {
                  display: none;
                }
                &:focus + label,
                &:not(:placeholder-shown) + label {
                  ${floatedCss}
                }
                /* 브라우저가 저절로 채운 값은 위 조건에 늦게 걸릴 수 있다. 모르는 브라우저가 위까지 버리지 않게 따로 쓴다 */
                &:autofill + label {
                  ${floatedCss}
                }
                @media (prefers-reduced-motion: no-preference) {
                  & + label {
                    transition:
                      top 0.12s,
                      font-size 0.12s;
                  }
                }
              `,
            ]}
          />
          <label htmlFor={id} css={labelCss}>
            {label}
          </label>
          {isPassword ? (
            <button
              type="button"
              aria-label={`${label} 보기`}
              aria-pressed={visible}
              onClick={() => setVisible(!visible)}
              css={iconButtonCss}
            >
              <VisibleIcon size={22} aria-hidden="true" />
            </button>
          ) : (
            icon
          )}
        </div>
        {beside}
      </div>
      {!noMessage && (
        <p
          id={`${id}-msg`}
          aria-live="polite"
          css={[
            msgCss(state),
            css`
              height: auto;
              min-height: 18px;
              margin-top: 3px;
              line-height: 18px;
              white-space: normal;
              word-break: keep-all;
            `,
          ]}
        >
          {message || hint}
        </p>
      )}
    </div>
  );
};

export default TextField;
