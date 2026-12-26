// 맨 아래 회색 배너 (피그마 메인페이지 25.07.13). 문의하기·공지사항(서비스 전체) 링크는 화면을 만들면 넣는다 (R-0136, R-0137). 날씨가 보일 때만 출처 (BR-WEATHER-0003)
import { css } from '@emotion/react';
import { ExternalLink } from 'lucide-react';
import LegalLinks from '../auth/LegalLinks';
import Dim from '../common/Dim';
import { srOnlyCss } from '../admin/guideStyles';

interface SiteFooterProps {
  mobile?: boolean;
  /** 메인 화면 고치기: 바탕은 그대로, 안의 글만 흐리고 눌리지 않게 (2-7) */
  dim?: boolean;
  /** 날씨가 보이면 저작권 줄 옆에 출처 */
  weatherSource?: boolean;
}

const SiteFooter = ({ mobile = false, dim = false, weatherSource = false }: SiteFooterProps) => {
  return (
    <footer
      css={css`
        box-sizing: border-box;
        background: var(--color_02);
        text-align: center;
        color: var(--color_05);
        ${mobile
          ? css`
              margin-top: 40px;
              /* 떠 있는 먹구·말풍선(MascotButton)과 아래에 붙은 칸이 글을 가리지 않게 */
              padding: 28px 24px calc(var(--mascot-space, 68px) + var(--bottom-bar, 0px));
            `
          : css`
              margin-top: 64px;
              padding: 48px 0;
            `}
      `}
    >
      <Dim on={dim}>
        <img
          src="/icMain.svg"
          alt=""
          css={css`
            display: block;
            width: 50px;
            height: 57px;
            margin: 0 auto;
            object-fit: contain;
          `}
        />
        <p
          css={css`
            margin: 6px 0 0;
            font-size: var(--font_size_18);
            font-weight: var(--font_weight_bold);
            line-height: 21px;
          `}
        >
          먹어요, 구내식당
        </p>
        <p
          css={css`
            margin: ${mobile ? 12 : 15}px 0 0;
            font-size: ${mobile ? 'var(--font_size_14)' : 'var(--font_size_16)'};
            line-height: ${mobile ? 22 : 24}px;
            word-break: keep-all;
            text-wrap: balance;
          `}
        >
          먹구(Meoku)는 사내 구내식당 메뉴를 알려주는 서비스입니다.
        </p>
        <LegalLinks
          css={css`
            margin-top: ${mobile ? 4 : 12}px;
          `}
        />
        <div
          css={
            mobile
              ? css`
                  margin-top: 12px;
                  font-size: var(--font_size_12);
                  line-height: 18px;
                `
              : css`
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  gap: 24px;
                  height: 24px;
                  margin-top: 20px;
                  font-size: var(--font_size_16);
                `
          }
        >
          <span
            css={css`
              display: ${mobile ? 'block' : 'inline'};
            `}
          >
            © 2024 Meoku. All Rights Reserved.
          </span>
          {weatherSource && (
            <a
              href="https://www.data.go.kr/data/15084084/openapi.do"
              target="_blank"
              rel="noopener noreferrer"
              css={css`
                display: inline-flex;
                align-items: center;
                gap: 4px;
                height: ${mobile ? 44 : 24}px;
                font-size: ${mobile ? 'var(--font_size_12)' : 'var(--font_size_14)'};
                color: var(--color_05);
                text-decoration: none;
                &:focus-visible {
                  outline: 2px solid var(--color_06);
                  outline-offset: 2px;
                }
              `}
            >
              날씨: 공공누리에 따라 기상청의 공공저작물 이용
              <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
              <span css={srOnlyCss}>(새 창)</span>
            </a>
          )}
        </div>
      </Dim>
    </footer>
  );
};

export default SiteFooter;
