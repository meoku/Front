// 하트와 수. 글과 제안은 좋아요, 메뉴는 또 먹고 싶어요 (BR-COMMUNITY-0011, 0020)
import { css, keyframes } from '@emotion/react';
import { useState } from 'react';
import { isMobile } from 'react-device-detect';

const fly = keyframes`
  0% { transform: translate(26px, -34px) scale(0.45) rotate(24deg); opacity: 0; }
  20% { opacity: 1; }
  65% { transform: translate(5px, -15px) scale(0.8) rotate(-10deg); }
  100% { transform: none; opacity: 1; }
`;
const fill = keyframes`
  0%, 84% { fill: rgba(255, 64, 4, 0); stroke: #666666; }
  100% { fill: #ff4004; stroke: #ff4004; }
`;
const pop = keyframes`
  0%, 78% { transform: none; }
  88% { transform: scale(1.28); }
  100% { transform: none; }
`;

const likeCss = css`
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: var(--color_05);
`;

const pressCss = css`
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: 2px;
    border-radius: 8px;
  }
  /* 터치 화면은 누른 뒤에도 hover 가 남아 취소한 하트가 주황으로 보인다 */
  @media (hover: hover) {
    &:hover svg:first-of-type path {
      stroke: var(--color_01);
    }
  }
`;

const iconCss = css`
  position: relative;
  display: block;
  flex: none;
  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  path {
    fill: none;
    stroke: var(--color_05);
    stroke-width: 2;
    stroke-linejoin: round;
  }
`;

const likedCss = css`
  path {
    fill: var(--color_01);
    stroke: var(--color_01);
  }
`;

const flyingCss = css`
  svg + svg {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  @media (prefers-reduced-motion: no-preference) {
    animation: ${pop} 0.6s ease-out 1;
    svg:first-of-type path {
      animation: ${fill} 0.5s linear 1;
    }
    svg + svg {
      animation: ${fly} 0.46s cubic-bezier(0.3, 0.1, 0.3, 1) 1;
    }
  }
`;

const hoverCss = css`
  background: var(--background_color_02);
  @media (hover: hover) {
    &:hover {
      background: var(--background_color_01);
    }
  }
`;

const VARIANTS = {
  /** 글 보기 */
  post: {
    iconSize: 20,
    box: css`
      height: 44px;
      margin-top: ${isMobile ? 20 : 24}px;
      font-size: var(--font_size_14);
      font-weight: var(--font_weight_bold);
    `,
    button: css`
      padding: 0 18px;
      border: var(--border_default);
      border-radius: 22px;
      background: var(--background_color_02);
      &:focus-visible {
        border-radius: 22px;
      }
    `,
  },
  /** 메뉴 제안 오른쪽의 네모 */
  card: {
    iconSize: 20,
    box: css`
      flex: none;
      flex-direction: column;
      gap: 6px;
      width: 64px;
      height: 64px;
      font-size: var(--font_size_14);
      font-weight: var(--font_weight_bold);
      line-height: 1;
      & > span:last-of-type {
        text-align: center;
      }
    `,
    button: css`
      border: var(--border_default);
      border-radius: 12px;
      background: var(--background_color_02);
      &:focus-visible {
        border-radius: 12px;
      }
    `,
  },
  /** 메뉴 줄 오른쪽의 또 먹고 싶어요. 수가 0이면 하트만 */
  row: {
    iconSize: 20,
    box: css`
      justify-content: flex-start;
      width: 64px;
      height: 44px;
      padding: 0 8px;
      font-size: var(--font_size_14);
    `,
    button: null,
  },
  /** 메뉴 상세 맨 아래의 큰 버튼. 대표 메뉴의 하트 */
  main: {
    iconSize: 20,
    box: css`
      gap: 8px;
      width: 100%;
      height: ${isMobile ? 48 : 52}px;
      border: var(--border_default);
      border-radius: ${isMobile ? 'var(--radius_mobile)' : 'var(--radius_widget)'};
      font-size: var(--font_size_16);
      font-weight: var(--font_weight_bold);
      color: var(--color_06);
      &[aria-pressed='true'] {
        border-color: var(--color_01);
        color: var(--color_01);
      }
    `,
    button: css`
      ${hoverCss}
      &:focus-visible {
        border-radius: ${isMobile ? 'var(--radius_mobile)' : 'var(--radius_widget)'};
      }
    `,
  },
  /** 메뉴 상세의 함께 나오는 메뉴. 상자를 누른다 */
  side: {
    iconSize: 14,
    box: css`
      position: relative;
      gap: ${isMobile ? 4 : 5}px;
      min-height: ${isMobile ? 32 : 34}px;
      padding: 0 8px 0 ${isMobile ? 10 : 12}px;
      border: var(--border_default);
      border-radius: 8px;
      font-size: ${isMobile ? '13px' : 'var(--font_size_14)'};
      text-align: left;
      overflow-wrap: anywhere;
      & > span:first-of-type {
        color: var(--color_06);
      }
      & > span:last-of-type {
        min-width: 8px;
        font-size: var(--font_size_12);
      }
      /* 상자 사이의 틈까지 눌린다 */
      &::after {
        content: '';
        position: absolute;
        inset: -4px;
      }
    `,
    button: hoverCss,
  },
};

const Heart = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7 4.5c2 0 3.5 1.1 5 2.9 1.5-1.8 3-2.9 5-2.9 3.4 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" />
  </svg>
);

const MainText = ({ count }: { count?: number }) => (
  <>
    좋아요
    <span
      css={css`
        margin-left: 8px;
      `}
    >
      {count}
    </span>
  </>
);

interface LikeButtonProps {
  /** 아직 모르면 없다 */
  count?: number;
  liked: boolean;
  /** 한 화면에 여럿이면 무엇의 좋아요인지. 화면 읽기 프로그램이 읽는다 */
  name?: string;
  /** 없으면 누를 수 없고 하트와 수만 보인다. 상세 창은 불러오는 중에만 없다 */
  onToggle?: () => void;
  variant: keyof typeof VARIANTS;
}

const LikeButton = ({ name, count, liked, onToggle, variant }: LikeButtonProps) => {
  // 눌러서 켤 때만 움직인다. 불러온 값이 켜져 있거나 다른 자리에서 켠 것은 색만 바뀐다
  const [pressed, setPressed] = useState(false);
  const flying = pressed && liked;
  const inDetail = variant === 'main' || variant === 'side';
  const isMenu = inDetail || variant === 'row';
  const { iconSize, box, button } = VARIANTS[variant];

  const content = (
    <>
      {variant === 'side' && <span>{name}</span>}
      <span
        // 안쪽 하트의 움직임이 먼저 끝나므로 가장 긴 이 칸의 것만 본다
        onAnimationEnd={(e) => e.target === e.currentTarget && setPressed(false)}
        css={[
          iconCss,
          css`
            width: ${iconSize}px;
            height: ${iconSize}px;
          `,
          liked && likedCss,
          flying && flyingCss,
        ]}
      >
        <Heart />
        {flying && <Heart />}
      </span>
      <span
        css={css`
          min-width: 16px;
          text-align: left;
          font-variant-numeric: tabular-nums;
          ${liked && variant !== 'main' && 'color: var(--color_06);'}
        `}
      >
        {variant === 'main' ? (
          <MainText count={count} />
        ) : variant === 'row' && count === 0 ? (
          ''
        ) : (
          count
        )}
      </span>
    </>
  );
  const label = `${name ? `${name} ` : ''}${isMenu ? `${inDetail ? '좋아요' : '또 먹고 싶어요'}${count === undefined ? '' : ` ${count}명`}` : `좋아요 ${count}개`}`;

  return onToggle ? (
    <button
      type="button"
      aria-pressed={liked}
      aria-label={label}
      onClick={() => {
        setPressed(!liked);
        onToggle();
      }}
      css={[likeCss, pressCss, box, button]}
    >
      {content}
    </button>
  ) : (
    <span role="img" aria-label={label} css={[likeCss, box]}>
      {content}
    </span>
  );
};

export default LikeButton;
