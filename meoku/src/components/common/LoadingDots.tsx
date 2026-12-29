// 작은 자리의 불러오는 중 표시. 공통 로딩의 점은 10px 씩 튀어 작은 칸을 넘친다
import { css, keyframes } from '@emotion/react';

const hop = keyframes`
  30% { transform: translateY(-60%); }
  60%, 100% { transform: none; }
`;

const LoadingDots = ({ size = 7 }: { size?: number }) => (
  <span
    aria-hidden
    css={css`
      display: flex;
      gap: ${size / 2}px;
      & > i {
        width: ${size}px;
        height: ${size}px;
        border-radius: 50%;
        background: var(--color_01);
        animation: ${hop} 0.9s ease-in-out infinite;
      }
      & > i:nth-of-type(2) {
        animation-delay: 0.12s;
      }
      & > i:nth-of-type(3) {
        animation-delay: 0.24s;
      }
    `}
  >
    <i />
    <i />
    <i />
  </span>
);

export default LoadingDots;
