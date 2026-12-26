// 식당 안내 탭의 카드: 식단표 카드와 같은 회색 머리 띠와 흰 바탕. 위는 이용자에게 보이는 모습, 아래는 적는 곳
import { css } from '@emotion/react';
import { ReactNode, useId } from 'react';

interface GuideCardProps {
  title: string;
  /** 머리 줄 오른쪽 끝 */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

const GuideCard = ({ title, action, className, children }: GuideCardProps) => {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={className}
      css={css`
        box-sizing: border-box;
        border: var(--border_default);
        border-radius: var(--radius_card);
        background: var(--background_color_02);
        overflow: hidden;
      `}
    >
      <div
        css={css`
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 44px;
          padding: 0 20px;
          background: var(--color_02);
        `}
      >
        <h2
          id={id}
          css={css`
            margin: 0;
            font-size: var(--font_size_16);
            font-weight: var(--font_weight_bold);
            color: #000;
          `}
        >
          {title}
        </h2>
        {action}
      </div>
      <div
        css={css`
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 20px;
        `}
      >
        {children}
      </div>
    </section>
  );
};

export default GuideCard;
