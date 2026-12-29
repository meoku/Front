// 식당 안내 탭의 카드: 식단표 카드와 같은 회색 머리 띠와 흰 바탕. 위는 이용자에게 보이는 모습, 아래는 적는 곳
import { css } from '@emotion/react';
import { ReactNode, useId } from 'react';
import { isMobile } from 'react-device-detect';

interface GuideCardProps {
  title: string;
  className?: string;
  children: ReactNode;
}

const GuideCard = ({ title, className, children }: GuideCardProps) => {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={className}
      css={css`
        box-sizing: border-box;
        border: var(--border_default);
        border-radius: var(${isMobile ? '--radius_mobile' : '--radius_card'});
        background: var(--background_color_02);
      `}
    >
      <div
        css={css`
          display: flex;
          align-items: center;
          height: 44px;
          padding: 0 ${isMobile ? 16 : 20}px;
          /* 날짜 고르기가 카드 밖으로 나가도 잘리지 않게 자르지 않고 머리 띠를 둥글린다 */
          border-radius: ${isMobile
            ? '9px 9px 0 0'
            : 'var(--radius_card_inner) var(--radius_card_inner) 0 0'};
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
      </div>
      <div
        css={css`
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: ${isMobile ? 16 : 20}px;
        `}
      >
        {children}
      </div>
    </section>
  );
};

export default GuideCard;
