import { css, keyframes } from '@emotion/react';
import Meoku from './Meoku';

const rise = keyframes`
  from { transform: translateY(120px); }
`;
const fall = keyframes`
  from { transform: translateY(-60px); opacity: 0; }
`;

const YELLOW = '#FFC83D';
const PEACH = '#FFD9CC';
const WHITE = '#fff';

/** 색종이 [x, y, 색, 기울기]. 기울기가 없으면 동그라미. narrowHide: 좁은 휴대폰에서 먹구에 걸린다 */
type Paper = { at: [number, number]; color: string; turn?: number; narrowHide?: boolean };
const LEFT: Paper[] = [
  { at: [26, 30], color: WHITE, turn: 25 },
  { at: [62, 66], color: YELLOW, turn: -35, narrowHide: true },
  { at: [24, 104], color: PEACH, turn: 60 },
  { at: [70, 20], color: PEACH },
  { at: [46, 150], color: WHITE, turn: -20 },
  { at: [60, 112], color: YELLOW },
  { at: [20, 186], color: PEACH, narrowHide: true },
  { at: [110, 20], color: WHITE, turn: 50 },
  { at: [152, 22], color: YELLOW, turn: -15 },
];
const RIGHT: Paper[] = [
  { at: [146, 96], color: YELLOW, turn: -40 },
  { at: [118, 128], color: WHITE, turn: 20 },
  { at: [148, 152], color: PEACH },
  { at: [104, 176], color: PEACH, turn: -60 },
  { at: [140, 196], color: WHITE, turn: 35 },
  { at: [152, 22], color: YELLOW },
  { at: [72, 186], color: YELLOW },
];

const NARROW = '@media (max-width: 359px)';
const MOTION = '@media (prefers-reduced-motion: no-preference)';

const Papers = ({ papers, side }: { papers: Paper[]; side: 'left' | 'right' }) => (
  <svg
    width="170"
    height="216"
    viewBox="0 0 170 216"
    css={css`
      position: absolute;
      top: 0;
      ${side}: 0;
      ${MOTION} {
        animation: ${fall} 0.6s ease-out both;
      }
      ${NARROW} {
        .narrow-hide {
          display: none;
        }
      }
    `}
  >
    {papers.map(({ at: [x, y], color, turn, narrowHide }) => {
      const className = narrowHide ? 'narrow-hide' : undefined;
      return turn === undefined ? (
        <circle key={`${x}-${y}`} className={className} cx={x} cy={y} r="4" fill={color} />
      ) : (
        <rect
          key={`${x}-${y}`}
          className={className}
          x={x - 7}
          y={y - 3}
          width="14"
          height="6"
          rx="3"
          fill={color}
          transform={`rotate(${turn} ${x} ${y})`}
        />
      );
    })}
  </svg>
);

/** 환영 창의 위쪽 그림 (시안 3-5). 먹구가 올라와 말을 건다. 뜻은 제목에 있어 읽어 주지 않는다 */
const WelcomeHero = () => (
  <div
    aria-hidden="true"
    css={css`
      position: relative;
      height: 216px;
      overflow: hidden;
      background: var(--color_01);
      svg {
        display: block;
      }
    `}
  >
    <Papers papers={LEFT} side="left" />
    <Papers papers={RIGHT} side="right" />
    <div
      css={css`
        position: absolute;
        bottom: -1px;
        left: calc(50% - 142px);
        transform-origin: left bottom;
        ${MOTION} {
          animation: ${rise} 0.5s cubic-bezier(0.2, 1.3, 0.4, 1) both;
        }
        ${NARROW} {
          left: 4px;
          scale: 0.85;
        }
      `}
    >
      {/* 올라오며 튀어도 아래가 비지 않게 몸을 그림 밖까지 이어 그린다 */}
      <svg width="186" height="198" viewBox="0 90 930 990" overflow="visible">
        <Meoku />
      </svg>
    </div>
    <div
      css={css`
        position: absolute;
        top: 32px;
        right: 24px;
        padding: 10px 16px;
        border-radius: 12px;
        background: #fff;
        font-size: var(--font_size_16);
        font-weight: var(--font_weight_bold);
        line-height: 22px;
        color: var(--color_06);
        svg {
          position: absolute;
          bottom: -10px;
          left: 14px;
        }
        ${NARROW} {
          right: 16px;
        }
      `}
    >
      반가워요!
      <svg width="16" height="12" viewBox="0 0 16 12">
        <path d="M2 0H16C13 6 8 10 0 12C2 8 3 4 2 0Z" fill="#fff" />
      </svg>
    </div>
  </div>
);

export default WelcomeHero;
