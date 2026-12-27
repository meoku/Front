// 코너의 맛있어요. 식단표 코너 이름 오른쪽의 엄지와 수 (REQ-0001)
import { css, keyframes } from '@emotion/react';
import { useState } from 'react';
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
  width: number;
  height: number;
  className?: string;
}

/** 수가 0이면 엄지만. 수가 생겨도 엄지가 밀리지 않게 자리를 비워 둔다. 좁으면 수가 엄지 아래로 간다 */
const ThumbButton = ({
  corner,
  like: { count, liked, onToggle, readOnly },
  width,
  height,
  className,
}: ThumbButtonProps) => {
  // 눌러서 켤 때만 움직인다
  const [pressed, setPressed] = useState(false);
  const narrow = width < 44;
  const boxCss = css`
    box-sizing: border-box;
    display: flex;
    flex-direction: ${narrow ? 'column' : 'row'};
    align-items: center;
    justify-content: ${narrow ? 'center' : 'flex-start'};
    gap: ${narrow ? 0 : 3}px;
    width: ${width}px;
    height: ${height}px;
    padding: ${narrow ? 0 : `0 0 0 ${height / 2 - 10}px`};
    border: 0;
    border-radius: ${narrow ? 10 : height / 2}px;
    background: none;
    font-family: inherit;
    font-size: var(--font_size_12);
    font-variant-numeric: tabular-nums;
    line-height: 14px;
    color: ${liked ? 'var(--color_06)' : 'var(--color_05)'};
  `;
  const label = `${cornerLabel(corner)} 맛있어요${count > 0 ? ` ${count}명` : ''}`;
  const content = (
    <>
      <Thumb liked={liked} popping={pressed && liked} size={18} />
      <span
        css={css`
          min-height: 14px;
          white-space: nowrap;
        `}
      >
        {count > 999 ? '999+' : count > 0 && count}
      </span>
    </>
  );
  if (readOnly)
    return (
      <span role="img" aria-label={label} className={className} css={boxCss}>
        {content}
      </span>
    );
  return (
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
      className={className}
      css={[
        boxCss,
        css`
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          /* 터치 화면은 누른 뒤에도 hover 가 남는다 */
          @media (hover: hover) {
            &:hover {
              background: var(--color_02);
            }
          }
          &:focus-visible {
            outline: 2px solid var(--color_06);
            outline-offset: 1px;
          }
        `,
      ]}
    >
      {content}
    </button>
  );
};

export default ThumbButton;
