// 코너 추천. 코너 이름 오른쪽의 엄지와 수, 메뉴 상세 맨 아래의 큰 버튼 (REQ-0001)
import { css, keyframes } from '@emotion/react';
import { useState } from 'react';
import { isMobile } from 'react-device-detect';
import { CornerKey } from '../../api/communityApi';
import { CornerLike } from '../../hooks/useCornerLikes';

/** 화면 읽기 프로그램이 읽는 코너 이름. 한 주에 같은 이름이 여럿이라 날짜와 식사까지 */
export const cornerLabel = ({ menuDate, mealName, cornerName }: CornerKey) =>
  `${menuDate.slice(5).replace('-', '.')} ${mealName} ${cornerName}`;

const pop = keyframes`
  40% { transform: scale(1.3) rotate(-10deg); }
`;

const Thumb = ({ liked, popping, size }: { liked: boolean; popping: boolean; size: number }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    aria-hidden="true"
    css={css`
      flex: none;
      fill: ${liked ? 'var(--color_01)' : 'none'};
      stroke: ${liked ? 'var(--color_01)' : 'var(--color_05)'};
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      @media (prefers-reduced-motion: no-preference) {
        animation: ${popping ? pop : 'none'} 0.3s ease-out 1;
      }
    `}
  >
    <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    <path d="M7 10.5v11" stroke={liked ? '#fff' : undefined} />
  </svg>
);

interface ThumbButtonProps {
  corner: CornerKey;
  like: CornerLike;
  /** 식단표의 자리마다 다르다. 없으면 메뉴 상세 맨 아래의 큰 버튼 */
  size?: { width: number; height: number };
  className?: string;
}

const bigCss = css`
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: ${isMobile ? 48 : 52}px;
  padding: 0;
  border: var(--border_default);
  border-radius: ${isMobile ? 'var(--radius_mobile)' : 'var(--radius_widget)'};
  background: var(--background_color_02);
  font-family: inherit;
  font-size: var(--font_size_16);
  font-weight: var(--font_weight_bold);
  font-variant-numeric: tabular-nums;
  line-height: 1;
  color: var(--color_06);
  &[aria-pressed='true'] {
    border-color: var(--color_01);
    color: var(--color_01);
  }
  ${isMobile && "&[aria-disabled='false']:active { background: var(--background_color_01); }"}
  /* 터치 화면은 누른 뒤에도 hover 가 남는다 */
  @media (hover: hover) {
    &[aria-disabled='false']:hover {
      background: var(--background_color_01);
      svg {
        stroke: var(--color_01);
      }
    }
  }
`;

const sizeCss = (width: number, height: number, narrow: boolean) => css`
  box-sizing: border-box;
  display: flex;
  flex-direction: ${narrow ? 'column' : 'row'};
  align-items: center;
  justify-content: ${narrow ? 'center' : 'flex-start'};
  gap: ${narrow ? 0 : 4}px;
  width: ${width}px;
  height: ${height}px;
  padding: ${narrow ? 0 : `0 0 0 ${height / 2 - 14}px`};
  font-size: ${narrow ? 'var(--font_size_12)' : 'var(--font_size_14)'};
  font-weight: var(--font_weight_bold);
  font-variant-numeric: tabular-nums;
  line-height: 14px;
  color: var(--color_06);
`;

/** 엄지 그림만 눌린다. 보이는 것보다 넓게 받되 수는 덮지 않는다. 수와 빈자리는 뒤의 코너가 받는다 */
const thumbOnlyCss = (narrow: boolean) => css`
  position: relative;
  display: flex;
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: none;
  pointer-events: auto;
  &::after {
    content: '';
    position: absolute;
    inset: ${narrow ? '-10px -5px 0' : isMobile ? '-12px -4px -12px -20px' : '-4px'};
  }
  @media (hover: hover) {
    &[aria-disabled='false']:hover svg {
      stroke: var(--color_01);
    }
  }
`;

/** 엄지와 누른 사람 수. 0도 적는다. 좁으면 수가 엄지 아래로 간다 */
const ThumbButton = ({
  corner,
  like: { count, liked, onToggle },
  size,
  className,
}: ThumbButtonProps) => {
  // 눌러서 켤 때만 움직인다
  const [pressed, setPressed] = useState(false);
  const narrow = size !== undefined && size.width < 44;
  const label = `${cornerLabel(corner)} 코너 추천${count === undefined ? '' : ` ${count}명`}`;
  const thumb = <Thumb liked={liked} popping={pressed && liked} size={narrow ? 18 : 20} />;
  const number = (
    <span
      aria-hidden="true"
      css={css`
        min-height: 14px;
        white-space: nowrap;
      `}
    >
      {count !== undefined && (count > 999 ? '999+' : count)}
    </span>
  );
  const button = (
    <button
      type="button"
      aria-label={label}
      aria-pressed={liked}
      aria-disabled={!onToggle}
      onClick={() => {
        if (!onToggle) return;
        setPressed(!liked);
        onToggle();
      }}
      css={[
        size ? thumbOnlyCss(narrow) : bigCss,
        css`
          cursor: ${onToggle ? 'pointer' : 'default'};
          -webkit-tap-highlight-color: transparent;
          &:focus-visible {
            outline: 2px solid var(--color_06);
            outline-offset: 2px;
          }
        `,
      ]}
    >
      {thumb}
      {!size && '이 코너 추천'}
      {!size && number}
    </button>
  );
  if (!size) return button;
  return (
    <div className={className} css={sizeCss(size.width, size.height, narrow)}>
      {button}
      {number}
    </div>
  );
};

export default ThumbButton;
