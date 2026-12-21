import { css } from '@emotion/react';
import { Eye, EyeOff } from 'lucide-react';
import { InputHTMLAttributes, useState } from 'react';

const BUTTON_WIDTH = 48;

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** 화면 읽기에서 보기 버튼을 구분할 칸 이름. "새 비밀번호" → "새 비밀번호 보기" */
  label: string;
}

/**
 * 보기 버튼이 있는 비밀번호 칸 (BR-AUTH-0009). 처음엔 가려져 있고, 누를 때마다 이 칸만 보이거나 가려진다.
 * 넘긴 css 는 입력칸에 적용된다. 바깥 여백은 감싸는 쪽에서 준다.
 */
const PasswordInput = ({ label, className, ...inputProps }: PasswordInputProps) => {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <span
      css={css`
        position: relative;
        display: block;
      `}
    >
      <input
        spellCheck={false}
        autoCapitalize="none"
        {...inputProps}
        type={visible ? 'text' : 'password'}
        className={className}
        css={css`
          /* 넘겨받은 padding 보다 우선한다. 긴 글자가 버튼 밑으로 들어가지 않게 한다 */
          && {
            padding-right: ${BUTTON_WIDTH}px;
          }
          /* Edge 가 스스로 그리는 보기 버튼과 겹치지 않게 한다 */
          &::-ms-reveal {
            display: none;
          }
        `}
      />
      <button
        type="button"
        aria-label={`${label} ${visible ? '가리기' : '보기'}`}
        onClick={() => setVisible(!visible)}
        css={css`
          position: absolute;
          top: 0;
          right: 0;
          bottom: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          width: ${BUTTON_WIDTH}px;
          padding: 0;
          border: 0;
          border-radius: var(--radius_mobile);
          background: none;
          color: var(--color_05);
          cursor: pointer;
        `}
      >
        <Icon size={20} aria-hidden="true" />
      </button>
    </span>
  );
};

export default PasswordInput;
