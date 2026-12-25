// 날 카드(DayCard)와 메뉴 등록이 쓰는 확인 말풍선
import { css, keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import { ERROR } from './adminStyles';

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
  background: ${ERROR};
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
`;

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
