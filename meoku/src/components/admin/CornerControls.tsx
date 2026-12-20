// 메뉴 등록(InputMenu)과 템플릿 화면이 같이 쓰는 날 카드 조작 부품
import { css, keyframes } from '@emotion/react';
import styled from '@emotion/styled';

export const DANGER = '#c62a00';

const bubbleIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: none;
  }
`;

// 확인 말풍선 (요일 삭제·칸 삭제 공용): 아래 내용을 밀지 않고 덮어 띄우며, 꼬리가 누른 버튼을 가리킨다
const bubbleCss = ({ top, side }: { top: number; side: 'left' | 'right' }) => css`
  position: absolute;
  top: ${top}px;
  left: 8px;
  right: 8px;
  z-index: 5;
  padding: 10px 12px 12px;
  border: 1px solid #f0c9bd;
  border-radius: 12px;
  background: var(--background_color_02);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
  transform-origin: ${side === 'left' ? '14px 0' : 'calc(100% - 14px) 0'};
  animation: ${bubbleIn} 140ms ease-out;
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
  &::before {
    content: '';
    position: absolute;
    top: -7px;
    ${side === 'left' ? 'left: 14px;' : 'right: 14px;'}
    width: 12px;
    height: 12px;
    border-top: 1px solid #f0c9bd;
    border-left: 1px solid #f0c9bd;
    background: var(--background_color_02);
    transform: rotate(45deg);
  }
`;

export const BarButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--color_03);
  border-radius: 8px;
  background: var(--background_color_02);
  cursor: pointer;
  &:disabled {
    background: transparent;
    border-color: #e2e2e2;
    cursor: not-allowed;
  }
`;
const ConfirmNo = styled.button`
  height: 26px;
  padding: 0 8px;
  border: 1px solid var(--color_03);
  border-radius: 7px;
  background: var(--background_color_02);
  color: var(--color_06);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
`;
const ConfirmYes = styled.button`
  height: 26px;
  padding: 0 8px;
  border: none;
  border-radius: 7px;
  background: ${DANGER};
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
`;
export const TrashIcon = ({ color }: { color: string }) => (
  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
    <path
      d="M4 6 H16 M8 6 V4.5 H12 V6 M6 6 L6.8 16 H13.2 L14 6 M8.6 9 V13.5 M11.4 9 V13.5"
      fill="none"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
export const AddBelowIcon = () => (
  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
    <path
      d="M10 3.5 V11 M6.25 7.25 H13.75 M4 15.5 H16"
      fill="none"
      stroke="#666666"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

interface ConfirmBubbleProps {
  label: string;
  title: string;
  description?: string;
  confirmText?: string;
  top: number;
  side: 'left' | 'right';
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmBubble = ({
  label,
  title,
  description,
  confirmText = '삭제',
  top,
  side,
  onCancel,
  onConfirm,
}: ConfirmBubbleProps) => (
  <div
    role="alertdialog"
    aria-label={label}
    onKeyDown={(e) => {
      if (e.key === 'Escape') onCancel();
    }}
    css={bubbleCss({ top, side })}
  >
    <p
      css={css`
        margin: 0;
        font-size: 13px;
        font-weight: 700;
        color: var(--color_06);
      `}
    >
      {title}
    </p>
    {description && (
      <p
        css={css`
          margin: 3px 0 0;
          font-size: 12px;
          color: var(--color_05);
        `}
      >
        {description}
      </p>
    )}
    <div
      css={css`
        display: flex;
        justify-content: flex-end;
        gap: 6px;
        margin-top: 10px;
      `}
    >
      <ConfirmNo type="button" autoFocus onClick={onCancel}>
        취소
      </ConfirmNo>
      <ConfirmYes type="button" onClick={onConfirm}>
        {confirmText}
      </ConfirmYes>
    </div>
  </div>
);

interface MainSideToggleProps {
  label: string;
  isMain: boolean;
  onChange: (mainMealYn: 'Y' | 'N') => void;
}

export const MainSideToggle = ({ label, isMain, onChange }: MainSideToggleProps) => (
  <div
    role="group"
    aria-label={label}
    css={css`
      display: inline-flex;
      padding: 2px;
      border-radius: 8px;
      background: var(--color_02);
    `}
  >
    {(['Y', 'N'] as const).map((yn) => {
      const selected = (yn === 'Y') === isMain;
      return (
        <button
          key={yn}
          type="button"
          aria-pressed={selected}
          onClick={() => onChange(yn)}
          css={css`
            height: 24px;
            padding: 0 10px;
            border: none;
            border-radius: 6px;
            background: ${selected ? 'var(--background_color_02)' : 'none'};
            box-shadow: ${selected ? '0 1px 2px rgba(0, 0, 0, 0.2)' : 'none'};
            font-size: 12px;
            font-weight: 700;
            color: ${selected ? 'var(--color_06)' : 'var(--color_05)'};
            cursor: pointer;
          `}
        >
          {yn === 'Y' ? '메인' : '사이드'}
        </button>
      );
    })}
  </div>
);
