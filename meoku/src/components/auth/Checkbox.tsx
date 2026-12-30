import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { ReactNode } from 'react';
import { MOBILE } from './authStyles';

/** 칸 안의 체크박스 모양. 원산지 칸(guideStyles.ts)도 같이 쓴다 */
export const checkboxCss = css`
  input {
    appearance: none;
    display: grid;
    flex: none;
    place-content: center;
    width: 24px;
    height: 24px;
    margin: 0;
    border-radius: 6px;
    cursor: pointer;
  }
  input::before {
    content: '';
    grid-area: 1 / 1;
    box-sizing: border-box;
    width: 18px;
    height: 18px;
    border: 1px solid var(--color_04);
    border-radius: 6px;
    background: var(--background_color_02);
  }
  input:checked::before {
    border-color: var(--color_01);
    background: var(--color_01);
  }
  input:checked::after {
    content: '';
    grid-area: 1 / 1;
    place-self: center;
    width: 9px;
    height: 5px;
    margin-top: -2px;
    border-bottom: 2px solid #fff;
    border-left: 2px solid #fff;
    transform: rotate(-45deg);
  }
  input:focus-visible {
    outline: 2px solid var(--color_06);
  }
`;

// 누르는 칸은 PC 24, 모바일 44이고 보이는 상자는 18이다 (시안 3-1, M3-1)
const Label = styled.label`
  display: flex;
  align-items: center;
  align-self: flex-start;
  gap: 8px;
  min-height: 24px;
  margin-left: -3px;
  font-size: 14px;
  line-height: 20px;
  color: var(--color_05);
  cursor: pointer;
  ${checkboxCss};
  ${MOBILE} {
    min-height: 44px;
    margin-left: 0;
    input {
      width: 44px;
      height: 44px;
      margin: 0 -8px 0 -13px;
    }
  }
`;

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  /** 이 체크를 설명하는 글의 id */
  describedBy?: string;
}

const Checkbox = ({ checked, onChange, children, describedBy }: CheckboxProps) => (
  <Label>
    <input
      type="checkbox"
      aria-describedby={describedBy}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
    {children}
  </Label>
);

export default Checkbox;
