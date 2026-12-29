// ToggleSwitch.tsx
import styled from '@emotion/styled';
import { InputHTMLAttributes } from 'react';
import { isMobile } from 'react-device-detect';

interface ToggleSwitchProps {
  checked: boolean;
  onToggle: (state: boolean) => void;
  label?: string;
  /** 옆 글자의 label htmlFor 로 이을 때 */
  id?: string;
  disabled?: boolean;
  /** 오류 설명·찾기용 속성 (aria-describedby, data-*) */
  inputProps?: InputHTMLAttributes<HTMLInputElement> & Record<`data-${string}`, string>;
}

const SwitchContainer = styled.label`
  position: relative;
  display: inline-block;
  width: 40px;
  height: 20px;
  /* 휴대폰에서 누르는 곳은 48 */
  ${isMobile && `&::after { content: ''; position: absolute; inset: -14px -4px; }`}
`;

const SwitchInput = styled.input`
  opacity: 0;
  width: 0;
  height: 0;

  &:checked + span {
    background-color: var(--color_01); /* ON일 때 배경색 */
  }
  &:checked + span:before {
    transform: translateX(20px);
  }
  &:disabled + span {
    cursor: not-allowed;
    opacity: 0.5;
  }
  &:focus-visible + span {
    outline: 2px solid var(--color_06);
    outline-offset: 2px;
  }
`;

const Slider = styled.span`
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ccc; /* OFF일 때 배경색 */
  transition: 0.4s;
  border-radius: 34px;

  &:before {
    position: absolute;
    content: '';
    height: 14px;
    width: 14px;
    left: 3px;
    bottom: 3px;
    background-color: white;
    transition: 0.4s;
    border-radius: 50%;
  }
`;

function ToggleSwitch({ checked, onToggle, label, id, disabled, inputProps }: ToggleSwitchProps) {
  const handleToggle = () => {
    onToggle(!checked);
  };

  return (
    <SwitchContainer>
      <SwitchInput
        {...inputProps}
        id={id}
        type="checkbox"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={handleToggle}
      />
      <Slider />
    </SwitchContainer>
  );
}

export default ToggleSwitch;
