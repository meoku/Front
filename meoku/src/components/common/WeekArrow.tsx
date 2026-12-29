import { css } from '@emotion/react';
import leftarrow from '../../assets/leftarrow.svg';
import rightarrow from '../../assets/rightarrow.svg';

interface WeekArrowProps {
  next?: boolean;
  onClick: () => void;
  className?: string;
}

/** 식단표의 지난 주·다음 주 버튼. 화살표는 34로 보이고 누르는 곳은 44다 */
const WeekArrow = ({ next = false, onClick, className }: WeekArrowProps) => (
  <button
    type="button"
    aria-label={next ? '다음 주' : '지난 주'}
    onClick={onClick}
    className={className}
    css={css`
      flex: none;
      width: 44px;
      height: 44px;
      margin: -5px;
      padding: 5px;
      border: 0;
      border-radius: 10px;
      background: none;
      cursor: pointer;
      &:focus-visible {
        outline: 2px solid var(--color_06);
        outline-offset: -2px;
      }
    `}
  >
    <img
      src={next ? rightarrow : leftarrow}
      alt=""
      css={css`
        display: block;
        width: 34px;
        height: 34px;
      `}
    />
  </button>
);

export default WeekArrow;
